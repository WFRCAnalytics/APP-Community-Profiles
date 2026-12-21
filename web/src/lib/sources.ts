// What a chart is made of, for the source sheet: the dataset and, for ACS charts, every variable and how they combine. Each card
// builds one from the definitions it already draws from (an indicator, a share spec, a rate spec), so the sheet cannot drift from
// the chart.
import type { Indicator } from "./indicators";
import type { RateSpec, Spec, Category } from "./specs";

export interface Part { label: string; num: string[]; den?: string[]; minus?: string[] }
export interface Source {
  title: string;
  kind: "acs" | "lodes" | "qcew" | "wfrc" | "pep" | "hui" | "bea" | "gpi"; // pep: annual population estimates, GPI from 2020 and the Census before; gpi: GPI's projections
  fields?: string[];  // WFRC progress-measure fields behind the figure
  parts?: Part[] | (() => Promise<Part[]>);
  formula?: string;   // how the parts become the figure, in words
  note?: string;
  projection?: "pop" | "hh" | "jobs"; // also drawn: a projection of this measure
  projectionBy?: "gpi" | "wfrc" | "both"; // whose: GPI for the state, counties and whole-county areas, WFRC's travel model elsewhere
  // Variables the app's ACS metadata does not hold (subject tables): their labels and table titles, as published, given here.
  fixed?: { labels: Record<string, string>; tables: [string, string][] };
}

export function fromIndicator(ind: Indicator, title = ind.label): Source {
  const formula = ind.type === "count" ? "The estimate itself; for WFRC areas, the sum over the block groups or tracts that make up the area."
    : ind.type === "median" ? "The published median; for WFRC areas, interpolated from the bracket counts, with a margin of error built from the bracket margins."
    : ind.ratio ? "The sum of the first group divided by the sum of the second."
    : "The sum of the first group divided by the sum of the second (the total it is a share of).";
  return { title, kind: "acs", parts: [{ label: ind.label, num: ind.num, den: ind.den, minus: ind.minus }], formula };
}

const specParts = (s: Spec): Part[] => s.categories.map((c: Category) => ({ label: c.label, num: c.vars, minus: c.less, den: s.den }));
export function fromSpec(title: string, spec: Spec | (() => Promise<{ spec: Spec }>)): Source {
  return { title, kind: "acs", parts: typeof spec === "function" ? async () => specParts((await spec()).spec) : specParts(spec),
    formula: "Each category is the sum of its variables, divided by the total." };
}

export function fromRate(title: string, spec: RateSpec): Source {
  return { title, kind: "acs", parts: spec.rates.map((r) => ({ label: r.label, num: r.num, den: r.den })),
    formula: "Each group's rate is the sum of its first variables divided by the sum of its second (everyone in that group)." };
}

/** What LODES leaves out, for the "LODES8*" marks and the sources sheet. */
export const LODES_COVERAGE = "LODES counts jobs covered by state unemployment insurance. It leaves out military, the self-employed and informal work, and some federal and farm jobs, so Hill Air Force Base and similar sites are greatly undercounted.";
export const LODES_COVERAGE_URL = "https://lehd.ces.census.gov/doc/help/onthemap/FederalEmploymentInOnTheMap.pdf";
/** The line under an area's name on the PDF report, the poster and the report pop-up: names the main source and says there are others, so it holds for every figure in them. */
export const profileBasis = (v: number) => `Regional metrics from the Census ACS (${v - 4}–${String(v).slice(2)}) and other sources`;
export const LODES = (title: string, note?: string): Source => ({ title, kind: "lodes", note });
export const QCEW = (title: string, note?: string): Source => ({ title, kind: "qcew", note });
export const BEA = (title: string, note?: string): Source => ({ title, kind: "bea", note });
export const HUI = (title: string, note?: string): Source => ({ title, kind: "hui", note });
export const PEP = (title: string, note?: string): Source => ({ title, kind: "pep", note });
export const GPI = (title: string, measure: "pop" | "hh" | "jobs", note?: string): Source => ({ title, kind: "gpi", note, projection: measure, projectionBy: "gpi" });
export const WFRC = (title: string, fields: string[], note?: string): Source => ({ title, kind: "wfrc", fields, note });

/** The ACS tables a source draws on, when its parts are known up front (async parts give none). */
export const tablesOf = (s: Source): string[] =>
  Array.isArray(s.parts) ? [...new Set(s.parts.flatMap((x) => [...x.num, ...(x.den ?? []), ...(x.minus ?? [])]).map((v) => v.split("_")[0]))] : [];
