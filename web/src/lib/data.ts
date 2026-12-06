// Data access: every query the app makes against the committed parquet files.
import { dataUrl, sql, type Db } from "./db";
import { methodOf, type Method } from "./format";
import { variablesOf, type GeoType, type Indicator } from "./indicators";

export interface Ref {
  type: GeoType | string;
  id: string;
}

export interface Geography {
  geo_id: string;
  geo_type: GeoType;
  geo_name: string;
  kind: string;
  organization: string | null;
  notes: string | null;
}

export interface IndicatorValue {
  value: number | null;
  moe: number | null;
  method: Method;
  flag: string | null;
  num?: number | null;
  den?: number | null;
}

const lit = (s: unknown) => `'${String(s).replace(/'/g, "''")}'`;
const list = (xs: unknown[]) => xs.map(lit).join(", ");
const groupByType = (refs: Ref[]) => {
  const g = new Map<string, string[]>();
  for (const r of refs) g.set(r.type, [...(g.get(r.type) ?? []), r.id]);
  return g;
};

// ---- lookups ---------------------------------------------------------------------------------------------

export const registry = (h: Db) =>
  sql<Geography>(h, `SELECT geo_id, geo_type, geo_name, kind, organization, notes
                     FROM read_parquet('${dataUrl("meta/geographies.parquet")}') ORDER BY geo_name`);

export async function acsVintages(h: Db): Promise<number[]> {
  const rows = await sql(h, `SELECT DISTINCT vintage FROM read_parquet('${dataUrl("meta/variables.parquet")}') ORDER BY vintage`);
  return rows.map((r) => r.vintage);
}

// Table, table title and label of ACS variables in one vintage (the latest published at or before it), for the source sheet.
export async function variableInfo(h: Db, vars: string[], vintage: number) {
  if (!vars.length) return { vintage, rows: [] as { variable: string; table: string; concept: string; label: string }[] };
  const src = `read_parquet('${dataUrl("meta/variables.parquet")}')`;
  const rows = await sql<{ variable: string; table: string; concept: string; label: string; vintage: number }>(h, `
    SELECT variable, "table", concept, label, vintage FROM ${src}
    WHERE variable IN (${list(vars)}) AND vintage = (SELECT max(vintage) FROM ${src} WHERE vintage <= ${+vintage})`);
  return { vintage: rows[0]?.vintage ?? vintage, rows };
}

export const acsLabels = (h: Db, vintage: number, table: string) =>
  sql<{ variable: string; label: string }>(h, `SELECT variable, label FROM read_parquet('${dataUrl("meta/variables.parquet")}')
                                               WHERE vintage = ${+vintage} AND "table" = ${lit(table)} ORDER BY variable`);

// ---- ACS -------------------------------------------------------------------------------------------------

export interface AcsRow {
  geo_id: string;
  variable: string;
  estimate: number | null;
  moe: number | null;
  method: string;
  flag: string | null;
}

// Raw ACS variables for some areas in one vintage: Map("id|variable") -> row.
export async function acsVariables(h: Db, topic: string, refs: Ref[], vintage: number, variables: string[]) {
  const out = new Map<string, AcsRow>();
  await Promise.all([...groupByType(refs)].map(async ([type, ids]) => {
    const rows = await sql<AcsRow>(h, `
      SELECT geo_id, variable, estimate::DOUBLE AS estimate, moe::DOUBLE AS moe, method, flag
      FROM read_parquet('${dataUrl(`acs/${topic}/${type}.parquet`)}')
      WHERE vintage = ${+vintage} AND geo_id IN (${list(ids)}) AND variable IN (${list(variables)})`);
    for (const r of rows) out.set(`${r.geo_id}|${r.variable}`, r);
  }));
  return out;
}

// The sum of some variables in a Map from acsVariables, with its margin of error. A term with an estimate but no margin is a
// Census-controlled count (its margin is zero, as in the Census handbook); the sum has no margin only when no term has one.
// The same rule is applied in SQL by AGG_COLUMNS, so a figure reads the same on every card.
export function sumOf(map: Map<string, AcsRow>, id: string, variables: string[]) {
  let total: number | null = null, sq = 0, rank = 0, any = false, anyMoe = false;
  for (const variable of variables) {
    const r = map.get(`${id}|${variable}`);
    if (!r || r.estimate == null) continue;
    any = true;
    total = (total ?? 0) + r.estimate;
    if (r.moe != null) { anyMoe = true; sq += r.moe ** 2; }
    rank = Math.max(rank, r.method === "direct" ? 0 : r.method === "aggregated" ? 1 : 2);
  }
  return { value: total, moe: any && anyMoe ? Math.sqrt(sq) : null, rank, any };
}

// Margin of error of a proportion num/den (Census handbook formula).
export function shareMoe(num: number | null, den: number | null, numMoe: number | null, denMoe: number | null) {
  if (num == null || !den || numMoe == null) return null;
  const p = num / den;
  const inner = numMoe ** 2 - (denMoe == null ? 0 : p ** 2 * denMoe ** 2);
  const radicand = inner > 0 ? inner : numMoe ** 2 + (denMoe == null ? 0 : p ** 2 * denMoe ** 2);
  return Math.sqrt(radicand) / den;
}

// Margin of error of a ratio num/den where the numerator is not part of the denominator (average household size, mean travel
// time): the Census handbook's ratio formula, which has no cap on the numerator's share the way the proportion formula does.
export function ratioMoe(num: number | null, den: number | null, numMoe: number | null, denMoe: number | null) {
  if (num == null || !den || numMoe == null) return null;
  const r = num / den;
  return Math.sqrt(numMoe ** 2 + (denMoe == null ? 0 : r ** 2 * denMoe ** 2)) / den;
}

interface AggRow {
  num: number | null; num_moe: number | null;
  den: number | null; den_moe: number | null;
  minus_: number | null; minus_moe: number | null;
  rank: number; flag: string | null;
}

export function summarize(ind: Indicator, row: AggRow): IndicatorValue {
  const num = row.num;
  if (ind.type !== "share") {
    return { value: num, moe: row.num_moe ?? null, method: methodOf(row.rank ?? 0), flag: row.flag ?? null };
  }
  const den = (row.den ?? 0) - (row.minus_ ?? 0);
  const denMoe = row.den_moe == null ? null : Math.sqrt(row.den_moe ** 2 + (row.minus_moe ?? 0) ** 2);
  return {
    value: den > 0 && num != null ? num / den : null,
    moe: (ind.ratio ? ratioMoe : shareMoe)(num, den, row.num_moe, denMoe),
    method: methodOf(row.rank ?? 0), flag: row.flag ?? null, num, den,
  };
}

export const AGG_COLUMNS = (ind: Indicator) => {
  const num = list(ind.num), den = list(ind.den ?? []), minus = list(ind.minus ?? []);
  const part = (name: string, vars: string | null) => vars
    ? `sum(estimate) FILTER (WHERE variable IN (${vars}))::DOUBLE AS ${name},
       CASE WHEN count(moe) FILTER (WHERE variable IN (${vars})) = 0 THEN NULL
            ELSE sqrt(sum(power(coalesce(moe, 0), 2)) FILTER (WHERE variable IN (${vars}))) END::DOUBLE AS ${name}_moe`
    : `NULL::DOUBLE AS ${name}, NULL::DOUBLE AS ${name}_moe`;
  return [part("num", num), part("den", den || null), part("minus_", minus || null)].join(",\n");
};

// Vintages before an indicator's layout existed are left out, so no wrong share is computed from re-used variable ids.
const since = (ind: Indicator) => (ind.since ? `AND vintage >= ${+ind.since}` : "");

const METHOD_RANK = `max(CASE method WHEN 'direct' THEN 0 WHEN 'aggregated' THEN 1 ELSE 2 END)::INTEGER AS rank`;

// Indicator values for areas in one vintage: Map(id) -> value. `refs` null means every area of `type` (map layers).
export async function indicatorValues(h: Db, ind: Indicator, refs: Ref[] | null, vintage: number, type: string | null = null) {
  const out = new Map<string, IndicatorValue>();
  const targets: [string | null, string[] | null][] = refs ? [...groupByType(refs)] : [[type, null]];
  await Promise.all(targets.map(async ([t, ids]) => {
    const rows = await sql<AggRow & { geo_id: string }>(h, `
      SELECT geo_id, ${AGG_COLUMNS(ind)}, ${METHOD_RANK}, max(flag) AS flag
      FROM read_parquet('${dataUrl(`acs/${ind.topic}/${t}.parquet`)}')
      WHERE vintage = ${+vintage} ${ids ? `AND geo_id IN (${list(ids)})` : ""} AND variable IN (${list(variablesOf(ind))}) ${since(ind)}
      GROUP BY geo_id`);
    for (const r of rows) out.set(r.geo_id, summarize(ind, r));
  }));
  return out;
}

// An indicator's value in every vintage for every area of one type: Map(id) -> points, oldest first. It feeds the trend line in
// the map's hover tooltip.
export async function indicatorHistory(h: Db, ind: Indicator, type: string) {
  const rows = await sql<AggRow & { geo_id: string; vintage: number }>(h, `
    SELECT geo_id, vintage, ${AGG_COLUMNS(ind)}, ${METHOD_RANK}, max(flag) AS flag
    FROM read_parquet('${dataUrl(`acs/${ind.topic}/${type}.parquet`)}')
    WHERE variable IN (${list(variablesOf(ind))}) ${since(ind)}
    GROUP BY geo_id, vintage ORDER BY vintage`);
  const out = new Map<string, { x: number; y: number }[]>();
  for (const r of rows) {
    const v = summarize(ind, r).value;
    if (v == null) continue;
    (out.get(r.geo_id) ?? out.set(r.geo_id, []).get(r.geo_id)!).push({ x: r.vintage, y: v });
  }
  return out;
}

// Indicator history across vintages: [{id, vintage, value, moe, method}].
export async function indicatorSeries(h: Db, ind: Indicator, refs: Ref[]) {
  const out: (IndicatorValue & { id: string; vintage: number })[] = [];
  await Promise.all([...groupByType(refs)].map(async ([t, ids]) => {
    const rows = await sql<AggRow & { geo_id: string; vintage: number }>(h, `
      SELECT geo_id, vintage, ${AGG_COLUMNS(ind)}, ${METHOD_RANK}, max(flag) AS flag
      FROM read_parquet('${dataUrl(`acs/${ind.topic}/${t}.parquet`)}')
      WHERE geo_id IN (${list(ids)}) AND variable IN (${list(variablesOf(ind))}) ${since(ind)}
      GROUP BY geo_id, vintage`);
    for (const r of rows) out.push({ id: r.geo_id, vintage: r.vintage, ...summarize(ind, r) });
  }));
  return out.filter((r) => r.value != null).sort((a, b) => a.vintage - b.vintage);
}

// ---- population estimates --------------------------------------------------------------------------------

// Areas with annual population estimates: GPI's (Utah Population Committee) from 2020 and the Census Bureau's before, blended in
// pipeline/pep.py; WFRC areas only where they are whole counties (the AOG, the RPOs). The MPO and workshop areas have none.
const PEP_FILE: Record<string, string> = { state: "state", county: "county", place: "place", aog: "areas", rpo: "areas" };

// Annual population estimates [{id, year, value, vintage, source}] for the areas that have them (others return none).
export async function pepSeries(h: Db, refs: Ref[]) {
  const out: { id: string; year: number; value: number; vintage: number; source: string }[] = [];
  const byFile = new Map<string, string[]>();
  for (const r of refs) if (PEP_FILE[r.type]) byFile.set(PEP_FILE[r.type], [...(byFile.get(PEP_FILE[r.type]) ?? []), r.id]);
  await Promise.all([...byFile].map(async ([file, ids]) => {
    out.push(...await sql<(typeof out)[number]>(h, `SELECT geo_id AS id, year, estimate::DOUBLE AS value, vintage, source
                              FROM read_parquet('${dataUrl(`pep/${file}.parquet`)}')
                              WHERE geo_id IN (${list(ids)}) ORDER BY year`));
  }));
  return out;
}

// ---- WFRC projections ------------------------------------------------------------------------------------

// WFRC travel-model residents (household population), households or jobs, 2019-2050: [{id, year, value}] for the areas that have
// them (places, counties, the AOG and MPO, the state; see pipeline/projections.py).
export async function projectionSeries(h: Db, measure: "pop" | "hh" | "jobs", refs: Ref[]) {
  if (!refs.length) return [];
  return sql<{ id: string; year: number; value: number }>(h, `SELECT geo_id AS id, year::INTEGER AS year, value
    FROM read_parquet('${dataUrl("wfrc/projections.parquet")}') WHERE measure = ${lit(measure)} AND geo_id IN (${list(refs.map((r) => r.id))}) ORDER BY year`);
}

// ---- BEA county employment -----------------------------------------------------------------------------------

// Total jobs (BEA line 10, including the self-employed, farm and military), 2001-2022, for the areas GPI projects: [{id, year, value}].
export async function beaJobsSeries(h: Db, refs: Ref[]) {
  const ids = refs.filter((r) => GPI_TYPES.has(r.type)).map((r) => r.id);
  if (!ids.length) return [];
  return sql<{ id: string; year: number; value: number }>(h, `SELECT geo_id AS id, year::INTEGER AS year, value::DOUBLE AS value
    FROM read_parquet('${dataUrl("bea/employment.parquet")}') WHERE line = 10 AND geo_id IN (${list(ids)}) ORDER BY year`);
}

// Every BEA line for one area: all years ([{line, year, value}]), for the industry chart. Lines BEA withholds are absent.
export async function beaLines(h: Db, id: string) {
  return sql<{ line: number; year: number; value: number }>(h, `SELECT line::INTEGER AS line, year::INTEGER AS year, value::DOUBLE AS value
    FROM read_parquet('${dataUrl("bea/employment.parquet")}') WHERE geo_id = ${lit(id)} ORDER BY line, year`);
}

// LODES jobs located here (WAC) and workers who live here (RAC), all jobs, for many areas of any types, in one year: id -> count.
// The place file leaves out areas with no jobs, so a missing area has no value rather than zero.
export async function lodesTotals(h: Db, refs: Ref[], year: number) {
  const [wac, rac] = await Promise.all([lodesValues(h, "wac", refs, year), lodesValues(h, "rac", refs, year)]);
  const pick = (m: Map<string, number>) => new Map(refs.flatMap((r) => { const x = m.get(`${r.id}|C000`); return x == null ? [] : [[r.id, x] as const]; }));
  return { jobs: pick(wac), workers: pick(rac) };
}

// Jobs for many areas of one type, as the jobs figure counts them: BEA total employment (latest year up to the one shown) for the
// areas BEA covers, LODES jobs located here (WAC, all jobs) for the rest. For the jobs figure's peer strip and its pop-up.
export async function jobsAt(h: Db, type: string, ids: string[], v: number, lodesLatest: number): Promise<{ year: number; source: "bea" | "lodes"; vals: Map<string, number> }> {
  const refs = ids.map((id) => ({ id, type }));
  const vals = new Map<string, number>();
  if (GPI_TYPES.has(type)) {
    const rows = await beaJobsSeries(h, refs);
    const year = Math.max(...rows.filter((r) => r.year <= v).map((r) => r.year));
    for (const r of rows) if (r.year === year) vals.set(r.id, r.value);
    return { year, source: "bea", vals };
  }
  const year = Math.min(v, lodesLatest);
  const m = await lodesValues(h, "wac", refs, year);
  for (const id of ids) { const x = m.get(`${id}|C000`); if (x != null) vals.set(id, x); }
  return { year, source: "lodes", vals };
}

// ---- WFRC housing unit inventory ---------------------------------------------------------------------------

// Housing units by subtype and decade built (data/wfrc/housing_units.parquet, from pipeline/hui.py) for the areas given.
export async function huiRows(h: Db, refs: Ref[]) {
  if (!refs.length) return [];
  return sql<{ id: string; subtype: string; decade: string; units: number }>(h, `SELECT geo_id AS id, subtype, decade, units::DOUBLE AS units
    FROM read_parquet('${dataUrl("wfrc/housing_units.parquet")}') WHERE geo_id IN (${list(refs.map((r) => r.id))})`);
}

// ---- Gardner Policy Institute projections ---------------------------------------------------------------

/** Area types GPI projects: the state and counties, and the WFRC areas made of whole counties (summed in pipeline/gpi.py). */
export const GPI_TYPES = new Set(["state", "county", "aog", "rpo"]);

// GPI's baseline projection with its low and high scenarios (from 2030), 2025-2065: [{id, year, value, lo, hi}].
export async function gpiProjectionSeries(h: Db, measure: "pop" | "hh" | "jobs", refs: Ref[]) {
  const ids = refs.filter((r) => GPI_TYPES.has(r.type)).map((r) => r.id);
  if (!ids.length) return [];
  return sql<{ id: string; year: number; value: number; lo: number | null; hi: number | null }>(h, `SELECT geo_id AS id, year::INTEGER AS year,
      max(value) FILTER (WHERE scenario = 'baseline') AS value, max(value) FILTER (WHERE scenario = 'low') AS lo, max(value) FILTER (WHERE scenario = 'high') AS hi
    FROM read_parquet('${dataUrl("gpi/projections.parquet")}') WHERE measure = ${lit(measure)} AND geo_id IN (${list(ids)})
    GROUP BY 1, 2 HAVING max(value) FILTER (WHERE scenario = 'baseline') IS NOT NULL ORDER BY year`);
}

// Every area of one type with GPI's baseline projection over the years, for the map: Map(id -> [{x: year, y: value}]).
export async function gpiProjectionsByType(h: Db, measure: "pop" | "hh" | "jobs", type: string) {
  const rows = await sql<{ id: string; year: number; value: number }>(h, `SELECT geo_id AS id, year::INTEGER AS year, value
    FROM read_parquet('${dataUrl("gpi/projections.parquet")}') WHERE scenario = 'baseline' AND measure = ${lit(measure)} AND geo_type = ${lit(type)} ORDER BY id, year`);
  const out = new Map<string, { x: number; y: number }[]>();
  for (const r of rows) (out.get(r.id) ?? out.set(r.id, []).get(r.id)!).push({ x: r.year, y: r.value });
  return out;
}

// Every area of one type with its projected values over the years, for the map: Map(id -> [{x: year, y: value}]).
export async function projectionsByType(h: Db, measure: "pop" | "hh" | "jobs", type: string) {
  const rows = await sql<{ id: string; year: number; value: number }>(h, `SELECT geo_id AS id, year::INTEGER AS year, value
    FROM read_parquet('${dataUrl("wfrc/projections.parquet")}') WHERE measure = ${lit(measure)} AND geo_type = ${lit(type)} ORDER BY id, year`);
  const out = new Map<string, { x: number; y: number }[]>();
  for (const r of rows) (out.get(r.id) ?? out.set(r.id, []).get(r.id)!).push({ x: r.year, y: r.value });
  return out;
}

// ---- LODES -----------------------------------------------------------------------------------------------

export async function lodesYears(h: Db): Promise<number[]> {
  const rows = await sql(h, `SELECT DISTINCT year FROM read_parquet('${dataUrl("lodes/wac/county.parquet")}') ORDER BY year`);
  return rows.map((r) => r.year);
}

// Jobs (kind "wac") or workers (kind "rac") by variable for one year: Map("id|variable") -> number.
export async function lodesValues(h: Db, kind: "wac" | "rac", refs: Ref[], year: number) {
  const out = new Map<string, number>();
  await Promise.all([...groupByType(refs)].map(async ([type, ids]) => {
    const rows = await sql(h, `SELECT geo_id, variable, jobs::DOUBLE AS jobs
                               FROM read_parquet('${dataUrl(`lodes/${kind}/${type}.parquet`)}')
                               WHERE year = ${+year} AND geo_id IN (${list(ids)})`);
    for (const r of rows) out.set(`${r.geo_id}|${r.variable}`, r.jobs);
  }));
  return out;
}

// Total jobs/workers over the years: [{id, year, value}]. The place and tract files omit rows of zero jobs (config lodes.drop_zero), so a year
// in which an area has no row is a year with none: it is filled in as 0 for an area that has rows in other years.
const ZERO_OMITTED = ["place", "tract"];
export async function lodesSeries(h: Db, kind: "wac" | "rac", refs: Ref[]) {
  const out: { id: string; year: number; value: number }[] = [];
  const years = await lodesYears(h);
  await Promise.all([...groupByType(refs)].map(async ([type, ids]) => {
    const rows = await sql<(typeof out)[number]>(h, `SELECT geo_id AS id, year, jobs::DOUBLE AS value
                              FROM read_parquet('${dataUrl(`lodes/${kind}/${type}.parquet`)}')
                              WHERE variable = 'C000' AND geo_id IN (${list(ids)}) ORDER BY year`);
    out.push(...(ZERO_OMITTED.includes(type) ? fillZeroYears(rows, years) : rows));
  }));
  return out;
}

export function fillZeroYears(rows: { id: string; year: number; value: number }[], years: number[]) {
  const have = new Set(rows.map((r) => `${r.id}|${r.year}`));
  const filled = [...rows];
  for (const id of new Set(rows.map((r) => r.id))) for (const year of years) if (!have.has(`${id}|${year}`)) filled.push({ id, year, value: 0 });
  return filled.sort((a, b) => a.year - b.year);
}

// One LODES breakdown over the years for one area: [{year, variable, jobs}] including the total (C000).
export async function lodesGroupSeries(h: Db, kind: "wac" | "rac", ref: Ref, variables: string[]) {
  return sql<{ year: number; variable: string; jobs: number }>(h, `
    SELECT year, variable, jobs::DOUBLE AS jobs FROM read_parquet('${dataUrl(`lodes/${kind}/${ref.type}.parquet`)}')
    WHERE geo_id = ${lit(ref.id)} AND variable IN (${list([...variables, "C000"])}) ORDER BY year`);
}

export const lodesVariables = (h: Db) =>
  sql<{ source: string; variable: string; group: string; label: string }>(
    h, `SELECT source, variable, "group", label FROM read_parquet('${dataUrl("meta/lodes_variables.parquet")}')`);

// Flows into and out of an area for one year, from the OD file of its own geography type.
export const odFlows = (h: Db, type: string, id: string, year: number) =>
  sql<{ origin_id: string; dest_id: string; jobs: number }>(h, `
    SELECT origin_id, dest_id, S000::DOUBLE AS jobs FROM read_parquet('${dataUrl(`lodes/od/${type}.parquet`)}')
    WHERE year = ${+year} AND (origin_id = ${lit(id)} OR dest_id = ${lit(id)})`);

// The whole counties an area is made of (the WFRC region, Morgan RPO); none for an area that cuts across counties.
export const areaCounties = (h: Db, id: string) =>
  sql<{ county: string }>(h, `SELECT county FROM read_parquet('${dataUrl("meta/area_counties.parquet")}') WHERE geo_id = ${lit(id)}`).then((r) => r.map((x) => x.county));

// Flows between a set of counties and everywhere else, for one year, from the county OD file.
export const odCountyFlows = (h: Db, ids: string[], year: number) =>
  sql<{ origin_id: string; dest_id: string; jobs: number }>(h, `
    SELECT origin_id, dest_id, S000::DOUBLE AS jobs FROM read_parquet('${dataUrl("lodes/od/county.parquet")}')
    WHERE year = ${+year} AND (origin_id IN (${list(ids)}) OR dest_id IN (${list(ids)}))`);

// Flows of one area with the LEHD breakdowns of each flow: age (SA), monthly earnings (SE) and industry class (SI), three groups each.
export const odFlowsBy = (h: Db, type: string, id: string, year: number) =>
  sql<Record<string, any>>(h, `
    SELECT origin_id, dest_id, S000::DOUBLE AS S000, SA01::DOUBLE AS SA01, SA02::DOUBLE AS SA02, SA03::DOUBLE AS SA03,
           SE01::DOUBLE AS SE01, SE02::DOUBLE AS SE02, SE03::DOUBLE AS SE03, SI01::DOUBLE AS SI01, SI02::DOUBLE AS SI02, SI03::DOUBLE AS SI03
    FROM read_parquet('${dataUrl(`lodes/od/${type}.parquet`)}')
    WHERE year = ${+year} AND (origin_id = ${lit(id)} OR dest_id = ${lit(id)})`);

// A point inside each area of a type that has commute flows (computed by the pipeline's export step), keyed by geo_id.
export async function centroids(h: Db, type: string) {
  const rows = await sql<{ geo_id: string; lon: number; lat: number }>(h, `
    SELECT geo_id, lon, lat FROM read_parquet('${dataUrl("meta/centroids.parquet")}') WHERE geo_type = ${lit(type)}`);
  return new Map(rows.map((r) => [r.geo_id, { lon: r.lon, lat: r.lat }]));
}

// Where an area's workers live (origins) or where its residents work (destinations), top N, same type.
export function odTop(h: Db, type: string, id: string, year: number, direction: "origins" | "destinations", limit = 10) {
  const [near, far] = direction === "origins" ? ["dest_id", "origin_id"] : ["origin_id", "dest_id"];
  return sql<{ other: string; jobs: number }>(h, `
    SELECT ${far} AS other, S000::DOUBLE AS jobs FROM read_parquet('${dataUrl(`lodes/od/${type}.parquet`)}')
    WHERE year = ${+year} AND ${near} = ${lit(id)} ORDER BY S000 DESC LIMIT ${+limit}`);
}

// ---- QCEW ------------------------------------------------------------------------------------------------

const QCEW_FILE: Record<string, string> = { state: "state", county: "county", aog: "areas", rpo: "areas", mpo: "areas", fws: "areas" };

export async function qcewYears(h: Db): Promise<number[]> {
  const rows = await sql(h, `SELECT DISTINCT year FROM read_parquet('${dataUrl("qcew/county.parquet")}') ORDER BY year`);
  return rows.map((r) => r.year);
}

export interface QcewIndustry {
  industry: string;
  flag?: string;
  [variable: string]: string | number | undefined;
}

// Private-sector employment, establishments and pay by industry sector for one area and year.
// Returns [] when BLS publishes nothing for this kind of area (QCEW stops at the county).
export async function qcewIndustries(h: Db, ref: Ref, year: number): Promise<QcewIndustry[]> {
  if (!(ref.type in QCEW_FILE)) return [];
  const rows = await sql(h, `
    SELECT industry, variable, value::DOUBLE AS value, flag
    FROM read_parquet('${dataUrl(`qcew/${QCEW_FILE[ref.type]}.parquet`)}')
    WHERE geo_id = ${lit(ref.id)} AND year = ${+year} AND ownership = '5'`);
  const by = new Map<string, QcewIndustry>();
  for (const r of rows) {
    const o: QcewIndustry = by.get(r.industry) ?? { industry: r.industry };
    o[r.variable] = r.value;
    if (r.flag) o.flag = r.flag;
    by.set(r.industry, o);
  }
  return [...by.values()];
}

// One QCEW measure (employment, avg_annual_pay, ...) by industry over the years: [{year, industry, value, flag}]. A flag is
// `suppressed` (BLS withholds the value, which is null) or `partial` (an area sum missing a withheld county, a lower bound).
export async function qcewSeries(h: Db, ref: Ref, variable: string) {
  if (!(ref.type in QCEW_FILE)) return [];
  return sql<{ year: number; industry: string; value: number | null; flag: string | null }>(h, `
    SELECT year, industry, value::DOUBLE AS value, flag FROM read_parquet('${dataUrl(`qcew/${QCEW_FILE[ref.type]}.parquet`)}')
    WHERE geo_id = ${lit(ref.id)} AND ownership = '5' AND variable = ${lit(variable)} ORDER BY year`);
}

// All covered jobs (ownership 0, industry 10: private and government together) for each area over the years: [{id, year, value, flag}].
export async function qcewTotals(h: Db, refs: Ref[], variable: string) {
  const out: { id: string; year: number; value: number | null; flag: string | null }[] = [];
  const byFile = new Map<string, string[]>();
  for (const r of refs) if (QCEW_FILE[r.type]) byFile.set(QCEW_FILE[r.type], [...(byFile.get(QCEW_FILE[r.type]) ?? []), r.id]);
  await Promise.all([...byFile].map(async ([file, ids]) => {
    out.push(...await sql<(typeof out)[number]>(h, `SELECT geo_id AS id, year::INTEGER AS year, value::DOUBLE AS value, flag
      FROM read_parquet('${dataUrl(`qcew/${file}.parquet`)}')
      WHERE geo_id IN (${list(ids)}) AND ownership = '0' AND industry = '10' AND variable = ${lit(variable)} ORDER BY year`));
  }));
  return out;
}

// ACS county economic measures (labor force participation 20-64, part-time share, Gini) for counties and the state:
// [{id, vintage, value, moe}]. See pipeline/county_measures.py.
export async function countyMeasureSeries(h: Db, measure: string, refs: Ref[]) {
  const ids = refs.filter((r) => r.type === "county" || r.type === "state").map((r) => r.id);
  if (!ids.length) return [];
  return sql<{ id: string; vintage: number; value: number; moe: number | null }>(h, `SELECT geo_id AS id, vintage::INTEGER AS vintage, value, moe
    FROM read_parquet('${dataUrl("acs/county_measures.parquet")}') WHERE measure = ${lit(measure)} AND geo_id IN (${list(ids)}) ORDER BY vintage`);
}

export const qcewCodes = (h: Db) =>
  sql<{ kind: string; code: string; label: string }>(h, `SELECT kind, code, label FROM read_parquet('${dataUrl("meta/qcew_codes.parquet")}')`);

export const hasQcew = (type: string) => type in QCEW_FILE;
export const hasPep = (type: string) => type in PEP_FILE;

// Every area of one type's annual estimate in the given years: Map("id|year" -> value), for the key figure and its peer strip.
export async function pepByType(h: Db, type: string, years: number[]) {
  const file = PEP_FILE[type];
  const out = new Map<string, number>();
  if (!file || !years.length) return out;
  const rows = await sql<{ id: string; year: number; value: number }>(h, `SELECT geo_id AS id, year::INTEGER AS year, estimate::DOUBLE AS value
    FROM read_parquet('${dataUrl(`pep/${file}.parquet`)}') WHERE year IN (${years.join(", ")})${file === "areas" ? ` AND geo_type = ${lit(type)}` : ""}`);
  for (const r of rows) out.set(`${r.id}|${r.year}`, r.value);
  return out;
}

// ---- map geometry ----------------------------------------------------------------------------------------

const geoCache = new Map<string, Promise<any>>();
// The part of the state outside every area of a type (the "Rest of Utah" of the flow map), one feature; empty when the areas cover the state.
const EMPTY_SHAPES: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };
const restCache = new Map<string, Promise<GeoJSON.FeatureCollection>>();
export function restShape(type: string): Promise<GeoJSON.FeatureCollection> {
  if (!restCache.has(type)) restCache.set(type, fetch(dataUrl(`web/rest-${type}.geojson`)).then((r) => (r.ok ? r.json() : EMPTY_SHAPES)).catch(() => EMPTY_SHAPES));
  return restCache.get(type)!;
}

export function geojson(type: string) {
  if (!geoCache.has(type)) geoCache.set(type, fetch(dataUrl(`web/${type}.geojson`)).then((r) => {
    if (!r.ok) throw new Error(`No map for ${type}`);
    return r.json();
  }));
  return geoCache.get(type)!;
}
