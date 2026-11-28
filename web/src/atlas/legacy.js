/* The Wasatch Front Atlas, carried over from prototype/atlas/app.js while it is rebuilt as Svelte components.
   main.ts sets the d3 and JSZip globals and writes the #cp-data and #cp-geo blocks before importing this module. */

/* ---------- helpers carried over from the v3 data book ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fInt = v => v == null ? "–" : Math.round(v).toLocaleString("en-US");
const fK = v => v == null ? "–" : v >= 1e6 ? (v / 1e6).toFixed(2) + "M" : v >= 1e4 ? Math.round(v / 1e3) + "K" : v >= 1e3 ? (v / 1e3).toFixed(1).replace(/\.0$/, "") + "K" : Math.round(v).toString();
const fUsd = v => v == null ? "–" : "$" + Math.round(v).toLocaleString("en-US");
const fUsdK = v => v == null ? "–" : v >= 1e9 ? "$" + (v / 1e9).toFixed(2) + "B" : v >= 1e6 ? "$" + (v / 1e6).toFixed(1) + "M" : v >= 1e3 ? "$" + Math.round(v / 1e3) + "K" : "$" + Math.round(v);
const fP = (v, d = 1) => v == null ? "–" : v.toFixed(d) + "%";
const fS = (v, d = 1) => v == null ? "–" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(d) + "%";
const fPts = v => v == null ? "–" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1) + " pts";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let DATA, GEO, S;
const PLACE_KINDS = ["City", "Town", "Metro township", "CDP"];
const CPI = { 2014: 236.736, 2015: 237.017, 2016: 240.007, 2017: 245.12, 2018: 251.107, 2019: 255.657, 2020: 258.811, 2021: 270.97, 2022: 292.655, 2023: 304.702, 2024: 313.689, 2025: 322.0 };
const COUNTY = { "49003": "Box Elder", "49011": "Davis", "49029": "Morgan", "49035": "Salt Lake", "49045": "Tooele", "49057": "Weber" };
const WFEDD = ["49011", "49029", "49035", "49045", "49057"];
const CTR_ORDER = ["Metropolitan Center", "Urban Center", "City Center", "Neighborhood Center"];
const CTR_FILL = { "Metropolitan Center": "var(--map-5)", "Urban Center": "var(--map-4)", "City Center": "var(--map-3)", "Neighborhood Center": "var(--map-2)" };
const A = id => DATA.areas[id];
const acs = (a, v = 2024) => (a && a.acs && a.acs[v]) || {};
const est = x => Array.isArray(x) ? x[0] : x ?? null;
const cvOf = x => Array.isArray(x) ? x[1] : null;
const growth = (o, a, b) => o && o[a] && o[b] ? 100 * (o[b] / o[a] - 1) : null;
const isPlace = a => PLACE_KINDS.includes(a.kind);
const short = a => a.kind === "County" ? a.name.replace(" County", " Co.") : a.name;

/* ---------- metric registry: every label, unit, source and rule ---------- */
const M = {
  pop: { label: "Population", unit: "residents, 2024", src: "Census population estimates", v: a => a.pop && a.pop[2024], fmt: fInt, cmp: a => growth(a.pop, 2019, 2024), cfmt: fS, cnote: "growth since 2019", chg: a => growth(a.pop, 2014, 2024), chgLbl: "since 2014" },
  hh: { label: "Households", unit: "2020–24", src: "ACS B25003", v: a => acs(a).hh, fmt: fInt, cmp: a => acs(a).hh && acs(a, 2019).hh ? 100 * (acs(a).hh / acs(a, 2019).hh - 1) : null, cfmt: fS, cnote: "change from 2015–19", chg: a => acs(a).hh && acs(a, 2014).hh ? 100 * (acs(a).hh / acs(a, 2014).hh - 1) : null, chgLbl: "vs 2010–14" },
  units: { label: "Housing units", unit: "all units, 2020–24", src: "ACS B25002", v: a => acs(a).units, fmt: fInt, cmp: a => acs(a).units && acs(a, 2019).units ? 100 * (acs(a).units / acs(a, 2019).units - 1) : null, cfmt: fS, cnote: "change from 2015–19", chg: a => acs(a).units && acs(a, 2019).units ? 100 * (acs(a).units / acs(a, 2019).units - 1) : null, chgLbl: "vs 2015–19" },
  hhsize: { label: "Average household size", unit: "people per household", src: "Census estimates; ACS B25003", v: a => a.pop && acs(a).hh ? a.pop[2024] / acs(a).hh : null, fmt: v => v == null ? "–" : v.toFixed(2) },
  age: { label: "Median age", unit: "years, 2020–24", src: "ACS B01002", v: a => est(acs(a).age), cv: a => cvOf(acs(a).age), fmt: v => v == null ? "–" : v.toFixed(1), chg: a => est(acs(a).age) && est(acs(a, 2014).age) ? est(acs(a).age) - est(acs(a, 2014).age) : null, chgLbl: "years vs 2010–14", chgFmt: v => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1) },
  u18: { label: "Residents under 18", unit: "share, 2020–24", src: "ACS B01001", v: a => a.acs.u18, fmt: v => fP(v) },
  o65: { label: "Residents 65 and over", unit: "share, 2020–24", src: "ACS B01001", v: a => a.acs.o65, fmt: v => fP(v) },
  own: { label: "Homes owner-occupied", unit: "share, 2020–24", src: "ACS B25003", v: a => est(acs(a).own), cv: a => cvOf(acs(a).own), fmt: v => fP(v), chg: a => est(acs(a).own) != null && est(acs(a, 2014).own) != null ? est(acs(a).own) - est(acs(a, 2014).own) : null, chgLbl: "vs 2010–14", chgFmt: fPts },
  vac: { label: "Housing units vacant", unit: "share, 2020–24", src: "ACS B25002", v: a => est(acs(a).vac), cv: a => cvOf(acs(a).vac), fmt: v => fP(v) },
  val: { label: "Median home value", unit: "owner-occupied, 2020–24", src: "ACS B25077", v: a => est(acs(a).val), cv: a => cvOf(acs(a).val), fmt: fUsd, chg: a => est(acs(a).val) && est(acs(a, 2014).val) ? 100 * (est(acs(a).val) / est(acs(a, 2014).val) - 1) : null, chgLbl: "vs 2010–14, nominal" },
  rent: { label: "Median gross rent", unit: "per month, 2020–24", src: "ACS B25064", v: a => est(acs(a).rent), cv: a => cvOf(acs(a).rent), fmt: fUsd, chg: a => est(acs(a).rent) && est(acs(a, 2014).rent) ? 100 * (est(acs(a).rent) / est(acs(a, 2014).rent) - 1) : null, chgLbl: "vs 2010–14, nominal" },
  valinc: { label: "Home value to income", unit: "median value ÷ median income", src: "ACS B25077, B19013", v: a => est(acs(a).val) && est(acs(a).inc) ? est(acs(a).val) / est(acs(a).inc) : null, fmt: v => v == null ? "–" : v.toFixed(1) },
  burden: { label: "Households paying 30%+ for housing", unit: "renters and owners, 2020–24", src: "ACS B25070, B25091", v: a => est(acs(a).burden), cv: a => cvOf(acs(a).burden), fmt: v => fP(v), chg: a => est(acs(a).burden) != null && est(acs(a, 2019).burden) != null ? est(acs(a).burden) - est(acs(a, 2019).burden) : null, chgLbl: "vs 2015–19", chgFmt: fPts },
  burdenR: { label: "Renters paying 30%+", unit: "share of renter households", src: "ACS B25070", v: a => est(acs(a).burdenR), cv: a => cvOf(acs(a).burdenR), fmt: v => fP(v) },
  burdenO: { label: "Owners paying 30%+", unit: "share of owner households", src: "ACS B25091", v: a => est(acs(a).burdenO), cv: a => cvOf(acs(a).burdenO), fmt: v => fP(v) },
  inc: { label: "Median household income", unit: "2024 dollars", src: "ACS B19013", v: a => est(acs(a).inc), cv: a => cvOf(acs(a).inc), fmt: fUsd, chg: a => { const n = est(acs(a).inc), o = est(acs(a, 2014).inc); return n && o ? 100 * (n / (o * CPI[2024] / CPI[2014]) - 1) : null; }, chgLbl: "vs 2010–14, after inflation" },
  jobs: { label: "Jobs located here", unit: "primary jobs, 2023", src: "LEHD LODES", v: a => a.jobs && a.jobs[2023], fmt: fInt, cmp: a => growth(a.jobs, 2018, 2023), cfmt: fS, cnote: "growth since 2018", chg: a => growth(a.jobs, 2013, 2023), chgLbl: "since 2013" },
  res: { label: "Employed residents", unit: "primary jobs held, 2023", src: "LEHD LODES", v: a => a.res && a.res[2023], fmt: fInt, cmp: a => growth(a.res, 2018, 2023), cfmt: fS, cnote: "growth since 2018", chg: a => growth(a.res, 2013, 2023), chgLbl: "since 2013" },
  jph: { label: "Jobs per household", unit: "above 1 means more jobs than households", src: "LODES; ACS", v: a => a.jobs && a.jobs[2023] && acs(a).hh ? a.jobs[2023] / acs(a).hh : null, fmt: v => v == null ? "–" : v.toFixed(2) },
  tax: { label: "Taxable sales per resident", unit: "FY2025", src: "Utah State Tax Commission via WFRC", v: a => a.tax && a.tax[2025] && a.pop && a.pop[2024] ? a.tax[2025] / a.pop[2024] : null, fmt: fUsd, wfrc: 1, chg: a => a.tax && a.tax[2015] ? 100 * (a.tax[2025] / CPI[2025] / (a.tax[2015] / CPI[2015]) - 1) : null, chgLbl: "total since FY2015, after inflation" },
  lfpr: { label: "Labor force participation", unit: "residents 16+, 2020–24", src: "ACS B23025", v: a => est(acs(a).lfpr), cv: a => cvOf(acs(a).lfpr), fmt: v => fP(v) },
  unemp: { label: "Unemployment rate", unit: "2020–24", src: "ACS B23025", v: a => est(acs(a).unemp), cv: a => cvOf(acs(a).unemp), fmt: v => fP(v) },
  bach: { label: "Bachelor's degree or higher", unit: "adults 25+, 2020–24", src: "ACS B15003", v: a => est(acs(a).bach), cv: a => cvOf(acs(a).bach), fmt: v => fP(v), chg: a => est(acs(a).bach) != null && est(acs(a, 2014).bach) != null ? est(acs(a).bach) - est(acs(a, 2014).bach) : null, chgLbl: "vs 2010–14", chgFmt: fPts },
  assoc: { label: "Associate's degree", unit: "adults 25+, highest degree", src: "ACS B15003", v: a => est(acs(a).assoc), cv: a => cvOf(acs(a).assoc), fmt: v => fP(v) },
  pov: { label: "Residents below poverty", unit: "2020–24", src: "ACS B17001", v: a => est(acs(a).pov), cv: a => cvOf(acs(a).pov), fmt: v => fP(v) },
  travel: { label: "Mean commute", unit: "minutes, 2020–24", src: "ACS B08013, B08301", v: a => acs(a).travel, fmt: v => v == null ? "–" : v.toFixed(1) },
  transitShare: { label: "Workers commuting by transit", unit: "2020–24", src: "ACS B08301", v: a => est(acs(a).transit), cv: a => cvOf(acs(a).transit), fmt: v => fP(v) },
  noveh: { label: "Households with no vehicle", unit: "2020–24", src: "ACS B25044", v: a => a.acs.noveh, fmt: v => fP(v) },
  lang: { label: "Speak another language at home", unit: "residents 5+, 2020–24", src: "ACS C16001", v: a => a.acs.lang, fmt: v => fP(v) },
  disab: { label: "Residents with a disability", unit: "2020–24", src: "ACS B18101", v: a => a.acs.disab, fmt: v => fP(v) },
  bband: { label: "Households with broadband", unit: "2020–24", src: "ACS B28002", v: a => a.acs.bband, fmt: v => fP(v) },
  ato: { label: "Jobs reachable by car", unit: "typical commute, 2023", src: "WFRC access to opportunities", v: a => a.wfrc && a.wfrc.ato[0] || null, fmt: fK, wfrc: 1, chg: a => a.wfrc && a.wfrc.ato[0] ? 100 * (a.wfrc.ato[3] / a.wfrc.ato[0] - 1) : null, chgLbl: "by 2050 in the RTP" },
  atoT: { label: "Jobs reachable by transit", unit: "typical commute, 2023", src: "WFRC access to opportunities", v: a => a.wfrc && a.wfrc.atoT[0] || null, fmt: fK, wfrc: 1, chg: a => a.wfrc && a.wfrc.atoT[0] ? 100 * (a.wfrc.atoT[3] / a.wfrc.atoT[0] - 1) : null, chgLbl: "by 2050 in the RTP" },
  wTransit: { label: "Households near transit", unit: "within a 20-minute walk, 2025", src: "WFRC progress measures", v: a => a.wfrc ? a.wfrc.transit : null, fmt: v => fP(v), wfrc: 1 },
  wParks: { label: "Households near a park", unit: "within a 10-minute walk, 2025", src: "WFRC progress measures", v: a => a.wfrc ? a.wfrc.parks : null, fmt: v => fP(v), wfrc: 1 },
  wTrails: { label: "Households near a trail", unit: "within a 10-minute walk, 2025", src: "WFRC progress measures", v: a => a.wfrc ? a.wfrc.trails : null, fmt: v => fP(v), wfrc: 1 },
  wCtr: { label: "Residents living in centers", unit: "Wasatch Choice centers, 2025", src: "WFRC progress measures", v: a => a.wfrc ? a.wfrc.ctr : null, fmt: v => fP(v), wfrc: 1, chg: a => a.wfrc && a.wfrc.ctr && a.wfrc.ctr50 ? a.wfrc.ctr50 - a.wfrc.ctr : null, chgLbl: "by 2050, projected", chgFmt: fPts },
  ht: { label: "Housing + transportation cost", unit: "share of income, 2024", src: "WFRC progress measures", v: a => a.wfrc && a.wfrc.ht ? a.wfrc.ht[2024] : null, fmt: v => fP(v), wfrc: 1, chg: a => a.wfrc && a.wfrc.ht && a.wfrc.ht[2019] ? a.wfrc.ht[2024] - a.wfrc.ht[2019] : null, chgLbl: "vs 2019", chgFmt: fPts },
  pop50: { label: "Residents projected in 2050", unit: "WFRC city-area projection", src: "WFRC progress measures", v: a => a.wfrc && a.wfrc.pop[2050] || null, fmt: fInt, wfrc: 1, cmp: a => a.wfrc && a.wfrc.pop[2024] && a.wfrc.pop[2050] ? 100 * (a.wfrc.pop[2050] / a.wfrc.pop[2024] - 1) : null, cfmt: fS, cnote: "projected growth, 2024–2050", chg: a => a.wfrc && a.wfrc.pop[2024] ? 100 * (a.wfrc.pop[2050] / a.wfrc.pop[2024] - 1) : null, chgLbl: "from 2024, projected" },
};
for (const k in M) M[k].key = k;
const val = (k, a) => { if (!a) return null; const x = M[k].v(a); return x == null || Number.isNaN(x) || (x === 0 && M[k].wfrc) ? null : x; };
const low = (k, a) => { const c = M[k].cv && M[k].cv(a); return c != null && c > 0.3; };
const why = (k, a) => M[k].wfrc ? (a.kind === "CDP" ? "Not published for unincorporated places" : "Not in WFRC's table for this place") : "Not published";

/* ================= Wasatch Front Atlas ================= */
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const DUR = RM ? 0 : 750;
const tipEl = $("#tip");
function showTip(html, x, y) { tipEl.innerHTML = html; tipEl.style.opacity = 1; const r = tipEl.getBoundingClientRect(); tipEl.style.left = clamp(x + 16, 8, innerWidth - r.width - 8) + "px"; tipEl.style.top = clamp(y - r.height - 14, 8, innerHeight - r.height - 8) + "px"; }
function hideTip() { tipEl.style.opacity = 0; }

/* ---------- measures you can map ---------- */
const GROUPS = ["People", "Housing", "Economy", "Getting around", "Growth"];
const X = {};
function add(k, g, sh, o = {}) { const m = M[k] || {}; X[k] = Object.assign({ key: k, g, short: sh, label: m.label, unit: m.unit, src: m.src, fmt: m.fmt, wfrc: m.wfrc, cv: m.cv, v: a => val(k, a) }, o); }
const tdmG = (a, k) => { const t = a && a.tdm && a.tdm[k]; return t && t[2024] && t[2050] ? 100 * (t[2050] / t[2024] - 1) : null; };
add("popg", "Growth", "Growth 2019–24", { label: "Population growth", unit: "2015–19 to 2020–24 ACS", src: "ACS 5-year estimates", fmt: fS, v: a => { const s_ = acsSer(a, "pop"); return s_[2019] && s_[2024] ? 100 * (s_[2024] / s_[2019] - 1) : null; } });
add("pop50g", "Growth", "Growth to 2050", { label: "Projected population growth", unit: "2024 to 2050, WFRC travel model", src: "WFRC travel demand model", fmt: fS, wfrc: 1, v: a => tdmG(a, "pop") });
add("hh50g", "Growth", "Households to 2050", { label: "Projected household growth", unit: "2024 to 2050, WFRC travel model", src: "WFRC travel demand model", fmt: fS, wfrc: 1, v: a => tdmG(a, "hh") });
add("job50g", "Growth", "Jobs to 2050", { label: "Projected job growth", unit: "2024 to 2050, WFRC travel model", src: "WFRC travel demand model", fmt: fS, wfrc: 1, v: a => tdmG(a, "emp") });
add("hhsize", "Growth", "Household size");
add("wCtr", "Growth", "Living in centers");
add("units", "Housing", "Housing units", { unit: "all units, 2020–24" });
add("hh", "Housing", "Households", { unit: "occupied housing units, 2020–24" });
add("val", "Housing", "Home value");
add("rent", "Housing", "Rent");
add("valinc", "Housing", "Value to income");
add("own", "Housing", "Owners");
add("burden", "Housing", "Cost burdened");
add("burdenR", "Housing", "Renters burdened");
add("ht", "Housing", "H+T cost");
add("vac", "Housing", "Vacant");
add("inc", "Economy", "Income");
add("jobg", "Economy", "Job growth", { label: "Job growth", unit: "jobs located here, 2018 to 2023", src: "LEHD LODES", fmt: fS, v: a => growth(a.jobs, 2018, 2023) });
add("jph", "Economy", "Jobs per household");
add("tax", "Economy", "Sales per resident");
add("bach", "Economy", "Degree");
add("assoc", "Economy", "Associate's degree");
add("lfpr", "Economy", "In labor force");
add("unemp", "Economy", "Unemployed");
add("ato", "Getting around", "Jobs by car");
add("atoT", "Getting around", "Jobs by transit");
add("wTransit", "Getting around", "Near transit");
add("wParks", "Getting around", "Near a park");
add("wTrails", "Getting around", "Near a trail");
add("travel", "Getting around", "Commute time");
add("transitShare", "Getting around", "Ride transit");
add("noveh", "Getting around", "No vehicle");
add("age", "People", "Median age");
add("u18", "People", "Under 18");
add("o65", "People", "65 and over");
add("lang", "People", "Other language");
add("pov", "People", "Poverty");
add("disab", "People", "Disability");
add("bband", "People", "Broadband");
Object.keys(X).forEach(k => {
  const m = M[k]; if (!m || !m.chg) return; const x = X[k];
  X["c_" + k] = { key: "c_" + k, base: k, g: x.g, short: x.short + " change", label: `Change in ${x.label.charAt(0).toLowerCase() + x.label.slice(1)}`, unit: m.chgLbl, src: x.src, fmt: m.chgFmt || fS, wfrc: x.wfrc, v: a => { if (!a) return null; const c = m.chg(a); return c == null || !Number.isFinite(c) ? null : c; } };
});
const baseOf = k => (X[k] && X[k].base) || k;
const ROSE = ["age", "u18", "lang", "val", "rent", "own", "burden", "inc", "jobg", "jph", "bach", "ato", "wTransit", "wParks", "popg", "pop50g", "hhsize", "wCtr"];
const ROWS = { Growth: ["popg", "pop50g", "hh50g", "job50g", "hhsize", "wCtr"], Housing: ["units", "hh", "val", "rent", "valinc", "own", "burden", "burdenR", "ht"], Economy: ["inc", "jobg", "jph", "tax", "bach", "assoc", "lfpr", "unemp"], "Getting around": ["ato", "atoT", "wTransit", "wParks", "wTrails", "travel", "transitShare", "noveh"], People: ["age", "u18", "o65", "lang", "pov", "disab", "bband"] };

const whyX = (k, a) => M[k] ? why(k, a) : X[k].wfrc ? (a.kind === "CDP" ? "Not published for unincorporated places" : "Not in WFRC's table for this place") : "Not published";
const pop24 = a => (a && a.pop && a.pop[2024]) || 0;
/* ---------- state ---------- */
const VIEWS = [["compare", "Compare places"], ["inside", "Look inside"], ["commute", "Commutes"], ["grow", "Growth to 2050"], ["scatter", "Plot two measures"]];
const TRACT = { inc: ["Median household income", fUsdK], rent: ["Households renting", v => fP(v, 0)], burdenR: ["Renters paying 30%+", v => fP(v, 0)], dens: ["Residents per km²", fInt], age: ["Median age", v => v.toFixed(0)] };
S = { alt: {}, tables: new Set(), filter: null, place: "4943660", topic: "overview", view: "compare", m: "inc", x: "inc", y: "val", tract: "inc", year: 2024, dir: "both", routes: 25, peers: [], ctr: true, rtp: true };
let PLACES, PL_IDS, W = 900, H = 600, proj, path, T = d3.zoomIdentity, C = {}, zoom, playing = null, menuOpen = false;
const svg = d3.select("#map");

/* ---------- value caches ---------- */
const VC = {};
function vals(k) { if (!VC[k]) VC[k] = PLACES.map(a => ({ id: a.id, v: X[k].v(a) })).filter(d => d.v != null && Number.isFinite(d.v)).sort((p, q) => p.v - q.v); return VC[k]; }
function pct(k, v) { const s = vals(k).map(d => d.v), lo = d3.bisectLeft(s, v), hi = d3.bisectRight(s, v); return s.length > 1 ? 100 * ((lo + hi) / 2) / s.length : 50; }
function breaks(k) { const s = vals(k).map(d => d.v); return [1, 2, 3, 4, 5, 6].map(i => d3.quantileSorted(s, i / 7)); }
const cls = (br, v) => v == null ? 0 : d3.bisectRight(br, v) + 1;
const fill = c => c ? `var(--seq-${c})` : "var(--neutral)";
const above = (k, v) => { const s = vals(k).map(d => d.v); return { n: d3.bisectLeft(s, v), of: s.length }; };

/* ---------- similarity ---------- */
let Z = null;
function similar(a, n = 6) {
  if (!Z) { Z = {}; ROSE.forEach(k => { const s = vals(k).map(d => d.v); Z[k] = [d3.mean(s), d3.deviation(s) || 1]; }); }
  const z = (x, k) => { const v = X[k].v(x); return v == null ? null : (v - Z[k][0]) / Z[k][1]; };
  const me = ROSE.map(k => z(a, k));
  return PLACES.filter(b => b.id !== a.id).map(b => { let s = 0, c = 0; ROSE.forEach((k, i) => { const q = z(b, k); if (me[i] != null && q != null) { s += (me[i] - q) ** 2; c++; } }); return { a: b, d: c >= 12 ? Math.sqrt(s / c) : Infinity }; }).filter(d => Number.isFinite(d.d)).sort((p, q) => p.d - q.d).slice(0, n);
}

/* ---------- geography ---------- */
function setupProjection() {
  const box = $("#canvas").getBoundingClientRect(); W = Math.max(320, Math.round(box.width)); H = Math.max(280, Math.round(box.height));
  const k = Math.cos(41 * Math.PI / 180); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const walk = c => { if (typeof c[0] === "number") { const X_ = c[0] * k, Y_ = -c[1]; x0 = Math.min(x0, X_); x1 = Math.max(x1, X_); y0 = Math.min(y0, Y_); y1 = Math.max(y1, Y_); } else c.forEach(walk); };
  PLACES.filter(a => { const c = d3.geoPath().centroid(GEO.places[a.id]); return c[0] > -112.6; }).forEach(a => walk(GEO.places[a.id].coordinates));
  const pad = 24, sc = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (y1 - y0)), ox = (W - sc * (x1 - x0)) / 2, oy = (H - sc * (y1 - y0)) / 2;
  proj = (lon, lat) => [ox + (lon * k - x0) * sc, oy + (-lat - y0) * sc];
  path = d3.geoPath(d3.geoTransform({ point(lon, lat) { const p = proj(lon, lat); this.stream.point(p[0], p[1]); } }));
  C = {}; PLACES.forEach(a => { C[a.id] = path.centroid(GEO.places[a.id]); });
  Object.keys(GEO.counties).forEach(id => { C[id] = path.centroid(GEO.counties[id]); });
}
const geoOf = id => GEO.places[id] || GEO.counties[id];

function buildStage() {
  setupProjection();
  svg.attr("viewBox", `0 0 ${W} ${H}`).selectAll("*").remove();
  const defs = svg.append("defs");
  defs.append("pattern").attr("id", "hatch").attr("patternUnits", "userSpaceOnUse").attr("width", 6).attr("height", 6).attr("patternTransform", "rotate(45)")
    .append("line").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 6).style("stroke", "var(--ink)").style("stroke-width", 1.4).style("opacity", 0.55);
  defs.append("clipPath").attr("id", "clipme").append("path").attr("id", "clipme-p");
  svg.append("rect").attr("width", W).attr("height", H).style("fill", "var(--bg)").attr("class", "bgr");
  const gz = svg.append("g").attr("id", "gz");
  gz.append("g").attr("id", "g-cty").selectAll("path").data(Object.entries(GEO.counties)).join("path").attr("class", "cty").attr("d", d => path(d[1]));
  gz.append("g").attr("id", "g-pl").selectAll("path").data(PLACES).join("path").attr("class", "pl").attr("data-id", d => d.id).attr("d", d => path(GEO.places[d.id]));
  gz.append("g").attr("id", "g-in");
  gz.append("g").attr("id", "g-sel");
  svg.append("g").attr("id", "g-ax");
  svg.append("g").attr("id", "g-arc");
  svg.append("g").attr("id", "g-bub").selectAll("circle").data(PLACES, d => d.id).join("circle").attr("class", "bub").attr("data-id", d => d.id).attr("r", 0).attr("cx", d => C[d.id][0]).attr("cy", d => C[d.id][1]).style("fill", "var(--seq-4)");
  svg.append("g").attr("id", "g-lab");
  zoom = d3.zoom().scaleExtent([1, 60]).translateExtent([[-W * 0.5, -H * 0.5], [W * 1.5, H * 1.5]]).on("zoom", e => { T = e.transform; d3.select("#gz").attr("transform", T); place(); });
  svg.call(zoom).on("dblclick.zoom", null);
  T = d3.zoomIdentity;
  wireStage();
}

/* positions of things drawn in screen space */
const scr = id => T.apply(C[id] || [0, 0]);
function place() {
  if (S.view === "scatter") return;
  d3.select("#g-bub").selectAll("circle").attr("cx", d => scr(d.id)[0]).attr("cy", d => scr(d.id)[1]);
  d3.select("#g-lab").selectAll("text").attr("x", d => scr(d.id)[0] + (d.dx || 0)).attr("y", d => scr(d.id)[1] + (d.dy || 0));
  if (S.view === "commute") drawArcs();
}

/* ---------- labels on the map ---------- */
function mapLabels(ids) {
  const sel = new Set(ids);
  d3.select("#g-lab").selectAll("text").data([...sel].filter(id => C[id]).map(id => ({ id, me: id === S.place })), d => d.id)
    .join("text").attr("class", d => "lab" + (d.me ? " me" : "")).attr("text-anchor", "middle").attr("dy", "0.35em")
    .text(d => A(d.id).name).attr("x", d => scr(d.id)[0]).attr("y", d => scr(d.id)[1]);
}
const bigPlaces = n => PLACES.slice().sort((p, q) => (q.pop[2024] || 0) - (p.pop[2024] || 0)).slice(0, n).map(a => a.id);

/* ---------- selection outlines ---------- */
function outlines() {
  const items = [];
  const a = A(S.place);
  if (a) items.push({ id: a.id, c: (a.kind === "County" ? "sel cty-sel" : "sel") + (S.view === "commute" ? " flowsel" : "") });
  S.peers.forEach((id, i) => items.push({ id, c: "sel p" + (i + 1) }));
  d3.select("#g-sel").selectAll("path").data(items.filter(d => geoOf(d.id)), d => d.id + d.c).join("path").attr("class", d => d.c).attr("d", d => path(geoOf(d.id))).style("opacity", S.view === "scatter" ? 0 : 1);
  d3.select("#g-bub").selectAll("circle").classed("me", d => d.id === S.place).classed("p1", d => d.id === S.peers[0]).classed("p2", d => d.id === S.peers[1]);
}

/* ---------- the five views ---------- */
function tr() { return d3.transition().duration(DUR).ease(d3.easeCubicInOut); }
function zoomTo(geoms, padFrac = 0.12, maxK = 40) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  geoms.forEach(g => { const b = path.bounds(g); x0 = Math.min(x0, b[0][0]); y0 = Math.min(y0, b[0][1]); x1 = Math.max(x1, b[1][0]); y1 = Math.max(y1, b[1][1]); });
  const k = Math.min(maxK, (1 - 2 * padFrac) / Math.max((x1 - x0) / W, (y1 - y0) / H));
  const t = d3.zoomIdentity.translate(W / 2, H / 2).scale(k).translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
  svg.transition().duration(DUR).ease(d3.easeCubicInOut).call(zoom.transform, t);
}
function zoomFit() { svg.transition().duration(DUR).ease(d3.easeCubicInOut).call(zoom.transform, d3.zoomIdentity); }

function clearLayers(keep = {}) {
  if (!keep.inside) d3.select("#g-in").selectAll("*").remove();
  if (!keep.arcs) d3.select("#g-arc").selectAll("*").remove();
  if (!keep.axes) d3.select("#g-ax").selectAll("*").transition(tr()).style("opacity", 0).remove();
  $("#year").classList.toggle("on", S.view === "grow");
}

function draw(prev) {
  stopPlay(); stopTPlay(); pvK = null; if (!SERK[S.m] || S.view !== "compare") YR = null;
  const v = S.view;
  $("#zoomctl").style.display = v === "scatter" ? "none" : "";
  svg.on(".zoom", null); if (v !== "scatter") svg.call(zoom).on("dblclick.zoom", null);
  if (v === "scatter" && !T.k !== 1) { T = d3.zoomIdentity; d3.select("#gz").transition(tr()).attr("transform", T); svg.property("__zoom", T); }
  clearLayers({ axes: v === "scatter" && prev === "scatter" });
  d3.select("#g-cty").selectAll("path").style("opacity", v === "scatter" ? 0 : 1);
  ({ compare: drawCompare, inside: drawInside, commute: drawCommute, grow: drawGrow, scatter: drawScatter })[v](prev);
  outlines();
  renderHead(); renderFoot(); applyFilter();
  glSync(true);
}

/* ---------- the MapLibre stage (stage.ts) draws every view but the plot; this hands it the current view ---------- */
function glSync(frame) {
  const gl = window.ATLAS_GL; if (!gl) return;
  const v = S.view, a = A(S.place);
  if (v === "scatter") { gl.sync({ visible: false, places: [], sel: S.place, peers: S.peers, inside: null, bubbles: null, flows: null, frame: null }); return; }
  let col, op;
  if (v === "compare") { const k = S.m, br = stageBreaks(k), on = S.filter && S.filter.k === S.m; col = d => fill(cls(br, stageV(k, d))); op = d => (!on || inRange(d)) ? 0.82 : 0.08; }
  else if (v === "inside") { col = () => "var(--neutral)"; op = d => d.id === S.place ? 0 : 0.22; }
  else if (v === "commute") { col = d => d.id === S.place ? (FLOWSTYLE().sel) : "var(--neutral)"; op = d => d.id === S.place ? 0.16 : 0.12; }
  else { col = () => "var(--neutral)"; op = () => 0.18; }
  const places = PLACES.map(d => ({ id: d.id, color: col(d), op: op(d) }));
  let inside = null, bubbles = null, flows = null, fr = frame ? { region: true } : null;
  if (v === "inside") {
    const pl = a.plan, key = S.tract, br = S._tractBr || [];
    inside = { place: a.id,
      tracts: ((pl && pl.tracts) || []).filter(t => GEO.tracts[t]).map(t => { const val = DATA.tracts[t] && DATA.tracts[t][key]; return { id: t, g: GEO.tracts[t], color: val == null ? "var(--neutral)" : fill(cls(br, val)), tip: `<b>${val == null ? "Not published" : esc(TRACT[key][1](val))}</b><br><span class="dim">${esc(TRACT[key][0])}, tract ${t.slice(5)}</span>` }; }),
      centers: pl && S.ctr ? pl.centers.map(c => ({ ...c, g: GEO.centers[c.i] && GEO.centers[c.i].g })).filter(c => c.g).map(c => ({ g: c.g, color: ctrCol(c.type), dist: !/Center/.test(c.type), tip: `<b>${esc(c.name || "Unnamed")}</b><br><span class="dim">${esc(c.type)}, Wasatch Choice</span>` })) : [],
      rtp: pl && S.rtp ? pl.rtpIds.map(i => GEO.rtp[i]).filter(r => r && r.g).map(r => ({ g: r.g, mode: r.mode, tip: `<b>${esc(r.name)}</b><br><span class="dim">${esc(r.mode)}, phase ${r.phase}${r.cost ? ", " + fUsdK(r.cost) : ""}</span>` })) : [] };
    fr = { geoms: [geoOf(a.id)], pad: 28 };
  }
  if (v === "grow") bubbles = growBubbles();
  if (v === "commute" && a.commute && geoOf(a.id)) {
    const fl = commuteFlows(a), c0 = d3.geoCentroid(geoOf(a.id));
    const seen = new Map(); fl.forEach(f => { if (!seen.has(f.id)) seen.set(f.id, { id: f.id, name: f.name, lon: f.xy[0], lat: f.xy[1] }); });
    flows = { place: a.id, places: [{ id: a.id, name: a.name, lon: c0[0], lat: c0[1] }, ...seen.values()], flows: fl.map(f => ({ origin: f.origin, dest: f.dest, count: f.n, name: "" })) };
    fr = { geoms: [geoOf(a.id), ...fl.map(f => ({ type: "Point", coordinates: f.xy }))], pad: 56, maxZoom: 11 };
  }
  gl.sync({ visible: true, places, sel: S.place, peers: S.peers, inside, bubbles, flows, frame: fr });
}
function growBubbles() {
  const r = rScale(), y = S.year;
  return PLACES.map(d => { const c = d3.geoCentroid(GEO.places[d.id]), p = popAt(d, y), b = a2010(d), held = y > 2024 && p == null;
    return { id: d.id, lon: c[0], lat: c[1], r: Math.max(1.5, r(p ?? popAt(d, 2024) ?? 0)), color: d.id === S.place ? "var(--accent)" : p && b ? fill(cls(GBR, 100 * (p / b - 1))) : "var(--neutral)",
      op: held ? 0.35 : 0.9, ring: d.id === S.place ? "var(--ink)" : d.id === S.peers[0] ? "var(--peer-1)" : d.id === S.peers[1] ? "var(--peer-2)" : "var(--halo)" }; });
}
window.__atlasHover = (hit, e) => { if (!hit) { hot(null); return hideTip(); } if (hit.tip) { hot(null); return showTip(hit.tip, e.clientX, e.clientY); } hot(hit.id); showTip(tipFor(hit.id), e.clientX, e.clientY); };


function drawCompare(prev) {
  const k = S.m, br = stageBreaks(k);
  d3.select("#g-pl").selectAll("path").style("opacity", 1).style("fill", d => fill(cls(br, stageV(k, d))));
  d3.select("#g-bub").selectAll("circle").transition(tr()).attr("r", 0).attr("cx", d => scr(d.id)[0]).attr("cy", d => scr(d.id)[1]);
  if (prev === "inside" || prev === "commute" || prev === "scatter") zoomFit();
  mapLabels([...bigPlaces(10), S.place]);
}

function drawInside(prev) {
  const a = A(S.place), g = geoOf(a.id), pl = a.plan;
  d3.select("#g-pl").selectAll("path").style("fill", "var(--neutral)").style("opacity", d => d.id === a.id ? 1 : 0.55);
  d3.select("#g-bub").selectAll("circle").attr("r", 0);
  d3.select("#clipme-p").attr("d", path(g) || "");
  const gi = d3.select("#g-in"); gi.selectAll("*").remove();
  const ids = (pl && pl.tracts) || [], key = S.tract, all = Object.values(DATA.tracts).map(t => t[key]).filter(v => v != null).sort((p, q) => p - q);
  const br = [1, 2, 3, 4, 5, 6].map(i => d3.quantileSorted(all, i / 7));
  const gt = gi.append("g").attr("clip-path", "url(#clipme)");
  gt.selectAll("path").data(ids.filter(t => GEO.tracts[t])).join("path").attr("class", "tract").attr("d", t => (path(GEO.tracts[t]) || ""))
    .style("fill", t => { const v = DATA.tracts[t] && DATA.tracts[t][key]; return v == null ? "var(--neutral)" : fill(cls(br, v)); })
    .attr("data-tip", t => { const v = DATA.tracts[t] && DATA.tracts[t][key]; return `<b>${v == null ? "Not published" : esc(TRACT[key][1](v))}</b><br><span class="dim">${esc(TRACT[key][0])}, tract ${t.slice(5)}</span>`; });
  S._tractBr = br;
  if (pl && S.ctr) gi.append("g").selectAll("path").data(pl.centers.map(c => ({ ...c, g: GEO.centers[c.i] && GEO.centers[c.i].g })).filter(c => c.g)).join("path")
    .attr("class", c => "ctr" + (/Center/.test(c.type) ? "" : " dist")).style("fill", c => ctrCol(c.type)).attr("d", c => path(c.g) || "").attr("data-tip", c => `<b>${esc(c.name || "Unnamed")}</b><br><span class="dim">${esc(c.type)}, Wasatch Choice</span>`);
  if (pl && S.rtp) gi.append("g").selectAll("path").data(pl.rtpIds.map(i => GEO.rtp[i]).filter(r => r && r.g)).join("path")
    .attr("class", r => "rtp " + r.mode.split(" ")[0]).attr("d", r => path(r.g) || "").attr("data-tip", r => `<b>${esc(r.name)}</b><br><span class="dim">${esc(r.mode)}, phase ${r.phase}${r.cost ? ", " + fUsdK(r.cost) : ""}</span>`);
  zoomTo([g], 0.08);
  mapLabels([]);
}

function drawCommute() {
  const a = A(S.place);
  d3.select("#g-pl").selectAll("path").style("opacity", 1).style("fill", d => d.id === a.id ? "var(--bg-2)" : "var(--neutral)");
  d3.select("#g-bub").selectAll("circle").attr("r", 0);
  const c = a.commute;
  if (c) { const fl = commuteFlows(a); zoomTo([geoOf(a.id), ...fl.map(f => ({ type: "Point", coordinates: f.xy }))], 0.1, 6); }
  drawArcs();
  mapLabels([]);
}
/* The flow look of the current app (Flowmap.gl, and report/maps.tsx for print): straight flows drawn smallest first, one ramp for
   the number of jobs, a half arrowhead at the job end that grows with the line, a pale outline round each flow, and circles sized by the
   jobs at each place. main.ts supplies the app's ramps as window.ATLAS_FLOW. */
function FLOWSTYLE() {
  const dark = document.documentElement.dataset.theme ? document.documentElement.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches, m = dark ? "dark" : "light";
  const F = window.ATLAS_FLOW || { ramps: { light: ["#d1eeea", "#a8dbd9", "#85c4c9", "#68abb8", "#4f90a6", "#3b738f", "#2a5674"], dark: ["#2a5674", "#3b738f", "#4f90a6", "#68abb8", "#85c4c9", "#a8dbd9", "#d1eeea"] }, sel: { light: "#1B2A47", dark: "#C9D6F2" } };
  return { ramp: F.ramps[m], sel: F.sel[m], halo: dark ? "#0A1F2E" : "#ffffff", node: dark ? "#a3b8c6" : "#5b6577" };
}
function rampAt(stops, t) {
  const x = Math.min(1, Math.max(0, t)) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(x)), f = x - i, hx = (c, k) => parseInt(c.slice(1 + 2 * k, 3 + 2 * k), 16);
  return "#" + [0, 1, 2].map(k => Math.round(hx(stops[i], k) + (hx(stops[i + 1], k) - hx(stops[i], k)) * f).toString(16).padStart(2, "0")).join("");
}
function drawArcs() {
  const a = A(S.place), c = a.commute, g = d3.select("#g-arc"); g.selectAll("*").remove();
  if (!c || !geoOf(a.id)) return;
  const st = FLOWSTYLE(), fl = commuteFlows(a), o = T.apply(C[a.id] || path.centroid(geoOf(a.id)));
  const flows = fl.map(f => ({ ...f, p: T.apply(proj(f.xy[0], f.xy[1])) })).map(f => f.dirn === "to" ? { ...f, A: o, B: f.p, oid: a.id, did: f.id } : { ...f, A: f.p, B: o, oid: f.id, did: a.id });
  const peak = Math.max(1, ...flows.map(f => f.n)), floor = Math.min(...flows.map(f => f.n), peak);
  const widthOf = n => 0.6 + 14 * Math.pow(n / peak, 0.7), colourOf = n => rampAt(st.ramp, Math.pow((n - floor) / Math.max(1, peak - floor), 0.5));
  const peakNode = Math.max(1, ...flows.map(f => f.n)), nodeR = (id, n) => id === a.id ? 6 : 2.4 + 4.6 * Math.sqrt(n / peakNode);
  const shapes = [...flows].sort((p, q) => p.n - q.n).map(f => {
    const P = f.A, Q = f.B, dx = Q[0] - P[0], dy = Q[1] - P[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, rx = -uy, ry = ux;
    const wd = widthOf(f.n), ra = nodeR(f.oid, f.n), rb = nodeR(f.did, f.n) + 0.8, gap = 0.8, ah = Math.min(len * 0.45, 5 + wd * 1.7), hw = wd * 0.9 + 3;
    const pt = (al, ac) => `${(P[0] + ux * al + rx * (gap + ac)).toFixed(1)},${(P[1] + uy * al + ry * (gap + ac)).toFixed(1)}`, tip = len - rb;
    return { f, d: `M${pt(ra, 0)}L${pt(tip, 0)}L${pt(tip - ah, wd + hw)}L${pt(tip - ah, wd)}L${pt(ra, wd)}Z`, col: colourOf(f.n) };
  });
  const tip = f => flowTip(f.origin, f.dest);
  g.selectAll("path.fhalo").data(shapes).join("path").attr("class", "fhalo").attr("d", d => d.d).style("fill", st.halo).style("fill-opacity", 0.55).style("stroke", st.halo).style("stroke-width", 1.6).style("stroke-opacity", 0.55).style("stroke-linejoin", "round").style("pointer-events", "none");
  g.selectAll("path.farrow").data(shapes).join("path").attr("class", "farrow").attr("d", d => d.d).style("fill", d => d.col).style("fill-opacity", 0.93).attr("data-tip", d => tip(d.f));
  const nodes = [...d3.rollup(flows, v => ({ ...v[0], n: d3.sum(v, f => f.n), out: d3.sum(v.filter(f => f.dirn === "to"), f => f.n), inn: d3.sum(v.filter(f => f.dirn === "from"), f => f.n) }), f => f.id).values()];
  g.selectAll("circle.node").data(nodes).join("circle").attr("class", "node").attr("cx", f => f.p[0]).attr("cy", f => f.p[1]).attr("r", f => nodeR(f.id, f.n)).style("fill", st.halo).style("fill-opacity", 0.85).style("stroke", st.node).style("stroke-width", 0.8);
  g.append("circle").attr("cx", o[0]).attr("cy", o[1]).attr("r", 6).style("fill", st.sel).style("fill-opacity", 0.9).style("stroke", st.halo).style("stroke-width", 1.4);
  // Labels in order of size; one that would overlap a label already placed is left off (the tooltip and CSV name every place).
  const placed = [], labs = [];
  for (const f of [...nodes].sort((p, q) => q.n - p.n).slice(0, 8)) {
    const t = `${f.name} ${f.out && f.inn ? `${fK(f.out)} out, ${fK(f.inn)} in` : fK(f.n)}`, x = f.p[0] + nodeR(f.id, f.n) + 4, y = f.p[1] + 4, w = t.length * 6.6, box = [x, y - 11, w, 14];
    if (placed.some(b => box[0] < b[0] + b[2] && b[0] < box[0] + box[2] && box[1] < b[1] + b[3] && b[1] < box[1] + box[3])) continue;
    placed.push(box); labs.push({ t, x, y });
  }
  g.selectAll("text").data(labs).join("text").attr("class", "lab").attr("x", d => d.x).attr("y", d => d.y).text(d => d.t);
}

/* ---------- commute flows for the chosen direction: residents' workplaces, workers' homes, or both ---------- */
function commuteFlows(a) {
  const c = a.commute; if (!c) return [];
  const n = S.routes || 25;
  const out = S.dir !== "from" ? c.to.filter(f => f.xy).slice(0, n).map(f => ({ ...f, dirn: "to", origin: a.id, dest: f.id })) : [];
  const inn = S.dir !== "to" ? c.from.filter(f => f.xy).slice(0, n).map(f => ({ ...f, dirn: "from", origin: f.id, dest: a.id })) : [];
  return [...out, ...inn];
}
/* Hover tooltips for the commute map: a flow, or a place with both directions, each with a share bar. */
function tipBar(n, of, col) { const pc = of ? Math.min(100, 100 * n / of) : 0; return `<span class="tbar"><i style="width:${pc.toFixed(1)}%;background:${col}"></i></span>`; }
function flowTip(origin, dest) {
  const a = A(S.place), c = a.commute; if (!c) return "";
  const f = commuteFlows(a).find(x => x.origin === origin && x.dest === dest); if (!f) return "";
  const ramp = FLOWSTYLE().ramp, col = ramp[ramp.length - 1];
  if (f.dirn === "to") { const rank = c.to.findIndex(x => x.id === f.id) + 1;
    return `<b>${esc(a.name)} → ${esc(f.name)}</b><div class="tnum">${fInt(f.n)} <span class="dim">residents of ${esc(a.name)} work here</span></div>${tipBar(f.n, c.outC, col)}<span class="dim">${fP(100 * f.n / c.outC, 1)} of the ${fInt(c.outC)} who commute out, ${rank === 1 ? "largest" : "#" + rank} destination</span>`; }
  const rank = c.from.findIndex(x => x.id === f.id) + 1;
  return `<b>${esc(f.name)} → ${esc(a.name)}</b><div class="tnum">${fInt(f.n)} <span class="dim">people who work in ${esc(a.name)} live here</span></div>${tipBar(f.n, c.inC, col)}<span class="dim">${fP(100 * f.n / c.inC, 1)} of the ${fInt(c.inC)} who commute in, ${rank === 1 ? "largest" : "#" + rank} source</span>`;
}
function placeFlowTip(id) {
  const a = A(S.place), c = a.commute; if (!c) return tipFor(id);
  const ramp = FLOWSTYLE().ramp, col = ramp[ramp.length - 1];
  if (id === a.id) return `<b>${esc(a.name)}</b><div class="trow"><span>Live and work here</span><b>${fInt(c.live)}</b></div>${tipBar(c.live, c.live + c.inC, "var(--accent)")}<div class="trow"><span>Commute in</span><b>${fInt(c.inC)}</b></div>${tipBar(c.inC, c.live + c.inC, col)}<div class="trow"><span>Commute out</span><b>${fInt(c.outC)}</b></div>${tipBar(c.outC, c.live + c.outC, col)}<span class="dim">Primary jobs, 2023. Click a place to open it.</span>`;
  const to = c.to.find(x => x.id === id), fr = c.from.find(x => x.id === id), nm = (to || fr || {}).name || (A(id) || {}).name || "";
  return `<b>${esc(nm)}</b>${to ? `<div class="trow"><span>${esc(a.name)} residents working here</span><b>${fInt(to.n)}</b></div>${tipBar(to.n, c.outC, col)}` : ""}${fr ? `<div class="trow"><span>Residents here working in ${esc(a.name)}</span><b>${fInt(fr.n)}</b></div>${tipBar(fr.n, c.inC, col)}` : ""}${to && fr ? `<span class="dim">Net ${to.n >= fr.n ? "outflow" : "inflow"} of ${fInt(Math.abs(to.n - fr.n))} workers</span>` : ""}${A(id) ? `<span class="dim">Click to open ${esc(nm)}.</span>` : ""}`;
}
window.__flowTip = flowTip; window.__placeFlowTip = placeFlowTip;

/* Growth over time: ACS 5-year estimates (each release's end year) to 2024, then WFRC travel-model (SE) projections, both as published. */
const acsSer = (a, k) => (a && a.acs && a.acs.series && a.acs.series[k]) || {};
const tdmSer = (a, k) => (a && a.tdm && a.tdm[k]) || {};
function popAt(a, y) {
  if (y <= 2024) { const v = acsSer(a, "pop")[y]; return v > 0 ? v : null; }
  const v = tdmSer(a, "pop")[y]; return v > 0 ? v : null;
}
const GBR = [0, 10, 25, 50, 100, 200];
function drawGrow(prev) {
  if (prev === "inside" || prev === "commute" || prev === "scatter") zoomFit();
  d3.select("#g-pl").selectAll("path").style("opacity", 1).style("fill", "var(--neutral)");
  setYear(S.year, true);
  mapLabels([...bigPlaces(8), S.place]);
}
function rScale() { const mx = d3.max(PLACES, a => popAt(a, 2050) || a.pop[2024]); return d3.scaleSqrt().domain([0, mx]).range([0, Math.min(W, H) * 0.058]); }
function setYear(y, animate) {
  S.year = y; const r = rScale();
  $("#year").innerHTML = `${y}<small>${y <= 2024 ? "ACS estimate" : "WFRC projection"}</small>`;
  const sel = d3.select("#g-bub").selectAll("circle").sort((p, q) => (popAt(q, 2024) || 0) - (popAt(p, 2024) || 0));
  const t = animate ? sel.transition(tr()) : sel.transition().duration(RM ? 0 : 200).ease(d3.easeLinear);
  sel.classed("held", d => y > 2024 && popAt(d, y) == null).style("fill", d => { const p = popAt(d, y) ?? (y > 2024 ? null : null), b = a2010(d); return p && b ? fill(cls(GBR, 100 * (p / b - 1))) : "var(--neutral)"; })
    .style("opacity", d => y > 2024 && popAt(d, y) == null ? 0.35 : 0.92);
  t.attr("cx", d => scr(d.id)[0]).attr("cy", d => scr(d.id)[1]).attr("r", d => r(popAt(d, y) ?? popAt(d, 2024) ?? 0));
  const yi = $("#yr-in"); if (yi) { yi.value = y; $("#yr-v").textContent = y; }
  if (S.view === "grow") glSync(false);
}
const a2010 = a => { const s_ = acsSer(a, "pop"); return s_[2010] || s_[2011] || s_[2013] || null; };
function stopPlay() { if (playing) { playing.stop(); playing = null; const b = $("#play"); if (b) b.innerHTML = PLAY; } }
const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2l10 6-10 6z"/></svg>', PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2h4v12H3zM9 2h4v12H9z"/></svg>';
function togglePlay() {
  if (playing) return stopPlay();
  if (S.year >= 2050) setYear(2010, false);
  $("#play").innerHTML = PAUSE; $("#play").setAttribute("aria-label", "Pause");
  playing = d3.interval(() => { if (S.year >= 2050) return stopPlay(); setYear(S.year + 1, false); }, RM ? 400 : 210);
}

/* scatter: the same circles leave the map for two axes */
const LOGK = new Set(["ato", "atoT", "tax", "jph"]);
function drawScatter() {
  const xs = X[S.x], ys = X[S.y], m = { l: 64, r: 28, t: 18, b: 52 };
  const pts = PLACES.map(a => ({ a, x: xs.v(a), y: ys.v(a) })).filter(d => d.x != null && d.y != null);
  const sx = (LOGK.has(S.x) ? d3.scaleLog() : d3.scaleLinear()).domain(d3.extent(pts, d => d.x)).nice().range([m.l, W - m.r]);
  const sy = (LOGK.has(S.y) ? d3.scaleLog() : d3.scaleLinear()).domain(d3.extent(pts, d => d.y)).nice().range([H - m.b, m.t]);
  const r = d3.scaleSqrt().domain([0, d3.max(PLACES, a => a.pop[2024])]).range([2.5, Math.min(W, H) * 0.045]);
  const has = new Map(pts.map(d => [d.a.id, d]));
  d3.select("#g-pl").selectAll("path").style("opacity", 0);
  d3.select("#g-sel").selectAll("path").style("opacity", 0);
  d3.select("#g-bub").selectAll("circle").classed("held", false).style("opacity", d => has.has(d.id) ? 0.9 : 0).style("fill", d => d.id === S.place ? "var(--accent)" : "var(--dot)")
    .transition(tr()).delay((d, i) => RM ? 0 : (i % 30) * 8).attr("cx", d => has.has(d.id) ? sx(has.get(d.id).x) : scr(d.id)[0]).attr("cy", d => has.has(d.id) ? sy(has.get(d.id).y) : scr(d.id)[1]).attr("r", d => has.has(d.id) ? r(pop24(d)) : 0);
  const ga = d3.select("#g-ax"); ga.selectAll("*").remove(); ga.style("opacity", 1);
  const fx = v => xs.fmt(v), fy = v => ys.fmt(v);
  const ax = ga.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.b})`).call(d3.axisBottom(sx).ticks(Math.max(3, W / 120), LOGK.has(S.x) ? 4 : undefined).tickFormat(fx).tickSizeOuter(0));
  const ay = ga.append("g").attr("class", "axis").attr("transform", `translate(${m.l},0)`).call(d3.axisLeft(sy).ticks(Math.max(3, H / 90)).tickFormat(fy).tickSize(-(W - m.l - m.r)).tickSizeOuter(0));
  ay.selectAll(".tick line").attr("class", "gl-line"); ay.select(".domain").remove();
  ga.append("text").attr("class", "axlab").attr("x", W - m.r).attr("y", H - 12).attr("text-anchor", "end").text(`${xs.label}, ${xs.unit}`);
  ga.append("text").attr("class", "axlab").attr("x", m.l).attr("y", m.t - 4).text(`${ys.label}, ${ys.unit}`);
  const R = A("aog-wfrc"), rx = xs.v(R), ry = ys.v(R);
  if (rx != null && sx(rx) > m.l) { ga.append("line").attr("class", "refl").attr("x1", sx(rx)).attr("x2", sx(rx)).attr("y1", m.t).attr("y2", H - m.b); ga.append("text").attr("class", "tx").attr("x", sx(rx) + 4).attr("y", m.t + 12).text("Region"); }
  if (ry != null) { ga.append("line").attr("class", "refl").attr("x1", m.l).attr("x2", W - m.r).attr("y1", sy(ry)).attr("y2", sy(ry)); ga.append("text").attr("class", "tx").attr("x", W - m.r - 4).attr("y", sy(ry) - 5).attr("text-anchor", "end").text("Region"); }
  ga.style("opacity", 0).transition(tr()).style("opacity", 1);
  const lab = [...new Set([S.place, ...S.peers, ...bigPlaces(6)])].filter(id => has.has(id));
  d3.select("#g-lab").selectAll("text").data(lab.map(id => ({ id, me: id === S.place })), d => d.id).join("text").attr("class", d => "lab" + (d.me ? " me" : "")).attr("text-anchor", "start").text(d => A(d.id).name)
    .transition(tr()).attr("x", d => sx(has.get(d.id).x) + r(pop24(A(d.id))) + 4).attr("y", d => sy(has.get(d.id).y) + 4);
  d3.select("#g-bub").selectAll("circle").attr("data-tip", d => has.has(d.id) ? `<b>${esc(d.name)}</b><br>${esc(xs.short)} ${esc(fx(has.get(d.id).x))}<br>${esc(ys.short)} ${esc(fy(has.get(d.id).y))}` : null);
}

/* ---------- preview: hovering a figure repaints the map until the pointer leaves ---------- */
let pvT = null, pvK = null;
function preview(k) {
  if (S.view !== "compare" || !X[k] || k === pvK) return;
  if (k === S.m) { if (pvK) unpreview(); return; }
  pvK = k; const keep = S.m; S.m = k; drawCompare("compare"); renderHead(); renderFoot(); S.m = keep;
}
function unpreview() { if (!pvK) return; pvK = null; if (S.view === "compare") { drawCompare("compare"); renderHead(); renderFoot(); } }

/* ---------- years: measures with annual history can be mapped year by year ---------- */
const SERK = { inc: "inc", val: "val", rent: "rent", units: "units", tax: "tax" };
const SERY = k => k === "tax" ? [2014, 2025] : [2010, 2024];
let YR = null, TPLAY = null;
function serV(k, a, y) {
  if (!a) return null;
  if (k === "tax") { const p = a.pop && a.pop[Math.min(y, 2024)]; return a.tax && a.tax[y] && p ? a.tax[y] / p : null; }
  const s_ = a.acs && a.acs.series && a.acs.series[SERK[k]]; const v = s_ && s_[y]; return v == null || !(v > 0) ? null : v;
}
const yrOn = k => YR != null && SERK[k];
const stageV = (k, a) => yrOn(k) ? serV(k, a, YR) : X[k].v(a);
const SVC = {};
function stageVals(k) { if (!yrOn(k)) return vals(k); const key = k + "@" + YR; if (!SVC[key]) SVC[key] = PLACES.map(a => ({ id: a.id, v: serV(k, a, YR) })).filter(d => d.v != null).sort((p, q) => p.v - q.v); return SVC[key]; }
const PBC = {};
function stageBreaks(k) {
  if (!SERK[k]) return breaks(k);
  if (!PBC[k]) { const [y0, y1] = SERY(k), all = []; for (let y = y0; y <= y1; y++) PLACES.forEach(a => { const v = serV(k, a, y); if (v != null) all.push(v); }); all.sort((p, q) => p - q); PBC[k] = [1, 2, 3, 4, 5, 6].map(i => d3.quantileSorted(all, i / 7)); }
  return PBC[k];
}
function stopTPlay() { if (TPLAY) { clearInterval(TPLAY); TPLAY = null; const b = $("#tplay"); if (b) { b.innerHTML = PLAY; b.setAttribute("aria-label", "Play through the years"); } } }
function setYR(y) { YR = y; drawCompare("compare"); renderHead(); swarm(); applyFilter(); const v = $("#tyv"); if (v) v.textContent = y; const r = $("#ty"); if (r) r.value = y; }
function toggleTPlay() {
  if (TPLAY) return stopTPlay();
  const [y0, y1] = SERY(S.m); if (YR == null || YR >= y1) setYR(y0);
  $("#tplay").innerHTML = PAUSE; $("#tplay").setAttribute("aria-label", "Pause");
  TPLAY = setInterval(() => { if (YR >= y1) return stopTPlay(); setYR(YR + 1); }, RM ? 1200 : 750);
}

/* ---------- range filter: drag under the dots to pick every place in a range ---------- */
function inRange(a) { const f = S.filter, v = stageV(f.k, a); return v != null && v >= f.lo && v <= f.hi; }
function applyFilter() {
  const on = S.filter && S.filter.k === S.m && S.view === "compare" && !pvK, st = $("#fstat");
  if (S.view === "compare") d3.select("#g-pl").selectAll("path").style("opacity", d => !on || inRange(d) ? 1 : 0.12);
  d3.selectAll("#swarm .sd").classed("dim", function () { return on && !inRange(A(this.dataset.id)); });
  if (!st) return;
  glSync(false);
  if (!on) { st.hidden = true; st.innerHTML = ""; return; }
  const x = X[S.filter.k], list = PLACES.filter(inRange).sort((p, q) => stageV(S.filter.k, q) - stageV(S.filter.k, p));
  st.hidden = false;
  st.innerHTML = `<p><b>${list.length} ${list.length === 1 ? "place" : "places"}</b> with ${esc(x.label.charAt(0).toLowerCase() + x.label.slice(1))} from ${esc(x.fmt(S.filter.lo))} to ${esc(x.fmt(S.filter.hi))}</p><div class="fnames">${list.slice(0, 10).map(a => `<button type="button" class="fname" data-place="${a.id}">${esc(a.name)}</button>`).join("")}${list.length > 10 ? `<span>and ${list.length - 10} more</span>` : ""}</div><button type="button" class="link" id="fclear">Clear the range</button>`;
}

/* ---------- stage head and foot ---------- */
const caret = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>';
function renderHead() {
  $("#views").innerHTML = VIEWS.map(([k, l]) => `<button type="button" role="tab" data-view="${k}" aria-selected="${S.view === k}" tabindex="${S.view === k ? 0 : -1}">${l}</button>`).join("");
  const a = A(S.place), x = X[S.m]; let h;
  if (S.view === "compare") { const b = baseOf(S.m), hasC = !!X["c_" + b];
    h = `<div class="mrow">${pvK && pvK === S.m ? `<span class="pvb">Preview</span>` : ""}<button type="button" class="mbtn" id="mbtn" aria-haspopup="true" aria-expanded="${menuOpen}">${esc(x.label)}${yrOn(S.m) ? `, ${YR}` : ""}${caret}</button>${hasC ? `<span class="lens" role="group" aria-label="Show the level or the change"><button type="button" data-lens="lvl" aria-pressed="${S.m === b}">Level</button><button type="button" data-lens="chg" aria-pressed="${S.m !== b}">Change</button></span>` : ""}</div><p>${yrOn(S.m) ? (S.m === "tax" ? `Fiscal year ${YR}, nominal dollars per resident` : `5-year ACS estimate ending ${YR}${S.m === "units" ? "" : ", nominal dollars"}`) + ". Colors use one scale across all years" : esc(x.unit) + ". Each place is shaded by its seventh of the 90"}. ${info(S.m, x.label)}<button type="button" class="xbtn" data-mexport aria-label="Export this map">${DLI}</button></p>${menuOpen ? menuHtml() : ""}`; }
  else if (S.view === "inside") h = `<div class="mrow"><button type="button" class="mbtn" id="mbtn" aria-haspopup="true" aria-expanded="${menuOpen}">${esc(TRACT[S.tract][0])}${caret}</button></div><p>By Census tract inside ${esc(a.name)}, 2020–24, with Wasatch Choice centers and 2023 RTP projects. <button type="button" class="xbtn" data-mexport aria-label="Export this map">${DLI}</button></p>${menuOpen ? `<div class="menu tmenu" role="menu"><div><h3>Census tracts, 2020–24</h3>${Object.entries(TRACT).map(([k, [l]]) => `<button type="button" role="menuitem" data-tract="${k}" aria-current="${S.tract === k}">${esc(l)}</button>`).join("")}</div></div>` : ""}`;
  else if (S.view === "commute") h = `<h2>${S.dir === "to" ? `Where ${esc(a.name)} residents work` : S.dir === "from" ? `Where people who work in ${esc(a.name)} live` : `Commutes to and from ${esc(a.name)}`}</h2><p>The ${S.routes || 25} largest flows${S.dir === "both" ? " each way" : ""}, 2023. Color and width show workers; arrows point to the job. LEHD LODES origin–destination. <button type="button" class="xbtn" data-mexport aria-label="Export this map">${DLI}</button></p>`;
  else if (S.view === "grow") h = `<h2>From 2010 to 2050</h2><p>Circles sized by residents, shaded by growth since 2010. ACS estimates to 2024; WFRC travel-model projections after. <button type="button" class="xbtn" data-mexport aria-label="Export this map">${DLI}</button></p>`;
  else h = `<h2>${esc(X[S.y].label)} against ${esc(X[S.x].label.toLowerCase())}</h2><p>Each circle is a place, sized by residents. Dashed lines mark the WFRC region.</p>`;
  $("#mtitle").innerHTML = h;
}
function menuHtml() {
  return `<div class="menu" role="menu">${GROUPS.map(g => `<div><h3>${g}</h3>${Object.values(X).filter(x => x.g === g && !x.base).map(x => `<button type="button" role="menuitem" data-m="${x.key}" aria-current="${S.m === x.key}">${esc(x.label)}</button>`).join("")}</div>`).join("")}</div>`;
}
function opts(sel) { const o = x => `<option value="${x.key}"${x.key === sel ? " selected" : ""}>${esc(x.label)}</option>`; return GROUPS.map(g => `<optgroup label="${g}">${Object.values(X).filter(x => x.g === g && !x.base).map(o).join("")}</optgroup>`).join("") + `<optgroup label="Change over time">${Object.values(X).filter(x => x.base).map(o).join("")}</optgroup>`; }

function renderFoot() {
  const f = $("#foot"), a = A(S.place);
  if (S.view === "compare") { const yr = SERK[S.m] ? SERY(S.m) : null;
    f.innerHTML = (yr ? `<div class="tslide"><button type="button" class="play small" id="tplay" aria-label="Play through the years">${PLAY}</button><span class="tyv" id="tyv">${YR ?? "Latest"}</span><input type="range" id="ty" min="${yr[0]}" max="${yr[1]}" step="1" value="${YR ?? yr[1]}" aria-label="Year to map"><button type="button" class="link" id="tlatest"${YR == null ? " hidden" : ""}>Latest</button></div>` : "") + `<svg class="swarm" id="swarm" role="img" aria-label="All places by ${esc(X[S.m].label)}"></svg>`; swarm(); return; }
  if (S.view === "inside") {
    const br = S._tractBr || [];
    f.innerHTML = `<div class="foot-row"><div class="chips"><button type="button" class="chip" data-tog="ctr" aria-pressed="${S.ctr}">Centers</button><button type="button" class="chip" data-tog="rtp" aria-pressed="${S.rtp}">RTP projects</button></div></div>
      <div class="foot-row" style="margin-top:10px"><span class="ramp">${esc(TRACT[S.tract][1](br[0] ?? 0))} or less ${[1, 2, 3, 4, 5, 6, 7].map(c => `<i style="background:var(--seq-${c})"></i>`).join("")} ${esc(TRACT[S.tract][1](br[5] ?? 0))} or more</span>
      ${S.ctr && a.plan ? Object.keys(CTR_COL).filter(t => a.plan.centers.some(c => c.type === t)).map(t => `<span class="key"><i style="background:${CTR_COL[t]}"></i>${esc(t)}</span>`).join("") : ""}
      ${S.rtp ? `<span class="key"><span class="swatch" style="color:var(--ink);border-top-width:3px"></span>Highway</span><span class="key"><span class="swatch" style="color:var(--accent);border-top-width:3px"></span>Transit</span><span class="key"><span class="swatch dash" style="color:var(--ink-2)"></span>Active transportation</span>` : ""}</div>
      <p class="foot-note">Tract classes are sevenths of all 407 tracts in the six counties, so maps of different places compare. Tract estimates carry wide margins; read the pattern, not one tract.</p>`;
    return;
  }
  if (S.view === "commute") {
    const c = a.commute;
    f.innerHTML = c ? `<div class="foot-row"><div class="chips" role="group" aria-label="Direction"><button type="button" class="chip" data-dir="both" aria-pressed="${S.dir === "both"}">Both</button><button type="button" class="chip" data-dir="to" aria-pressed="${S.dir === "to"}">Where residents work</button><button type="button" class="chip" data-dir="from" aria-pressed="${S.dir === "from"}">Where workers live</button></div><div class="chips" role="group" aria-label="Routes">${[10, 25, 50].map(n => `<button type="button" class="chip" data-routes="${n}" aria-pressed="${(S.routes || 25) === n}">Top ${n}</button>`).join("")}</div>
      <div class="kv"><div><b>${fInt(c.live)}</b><span>live and work here</span></div><div><b>${fInt(c.inC)}</b><span>commute in</span></div><div><b>${fInt(c.outC)}</b><span>commute out</span></div></div></div>
      <div class="stack" aria-hidden="true"><div style="flex:${c.inC};background:var(--seq-4)"></div><div style="flex:${c.live};background:var(--accent)"></div><div style="flex:${c.outC};background:var(--seq-6)"></div></div>
      <p class="foot-note">Jobs here are commute in plus live and work here; working residents are live and work here plus commute out. Primary jobs, 2023.</p>` : `<p class="foot-note">No commute flows are published for ${esc(a.name)}.</p>`;
    return;
  }
  if (S.view === "grow") {
    const held = PLACES.filter(p => !tdmSer(p, "pop")[2050]).length;
    f.innerHTML = `<div class="foot-row"><div class="slider"><button type="button" class="play" id="play" aria-label="Play 2010 to 2050">${PLAY}</button><span class="yr" id="yr-v">${S.year}</span><input type="range" id="yr-in" min="2010" max="2050" step="1" value="${S.year}" aria-label="Year"></div>
      <span class="ramp">Growth since 2010: below 0 ${[1, 2, 3, 4, 5, 6, 7].map(c => `<i style="background:var(--seq-${c})"></i>`).join("")} 200% or more</span></div>
      <p class="foot-note">After 2024, ${held} places without a WFRC projection hold their 2024 size and fade, outlined in dashes. Projections are WFRC city-area values, so a place can step up or down at 2025.</p>`;
    return;
  }
  f.innerHTML = `<div class="foot-row"><label class="sel-ctl">Across <select id="sx">${opts(S.x)}</select></label><label class="sel-ctl">Up <select id="sy">${opts(S.y)}</select></label><button type="button" class="btn" id="swap">Swap axes</button></div>
    <p class="foot-note">Measures with a long tail (job access, sales, jobs per household) use a log scale. Places missing either measure are left off.</p>`;
}

function swarm() {
  const el = $("#swarm"); if (!el) return;
  const w = Math.max(280, el.getBoundingClientRect().width), h = 132, k = S.m, x = X[k], data = stageVals(k), br = stageBreaks(k), r = w < 600 ? 3.6 : 4.6;
  if (!data.length) { el.innerHTML = ""; return; }
  const sx = d3.scaleLinear().domain(d3.extent(data, d => d.v)).range([10, w - 10]);
  const pts = data.map(d => ({ ...d, x: sx(d.v) })), placed = [], mid = 46;
  for (const p of pts) { let y = 0; for (let i = 0; i < 80; i++) { y = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * r * 0.9; if (placed.every(q => Math.abs(q.x - p.x) >= 2 * r || (q.x - p.x) ** 2 + (q.y - y) ** 2 >= (2 * r) ** 2)) break; } p.y = clamp(y, -mid + r, mid - r); placed.push(p); }
  const a = A(S.place), cty = a.county ? A(a.county) : a.kind === "County" ? a : null, R = A("aog-wfrc");
  const ticks = [cty && cty.id !== a.id && { n: short(cty), v: stageV(k, cty) }, { n: "Region", v: stageV(k, R) }].filter(t => t && t.v != null && t.v >= data[0].v && t.v <= data[data.length - 1].v);
  let s = `<line class="base" x1="0" x2="${w}" y1="${mid}" y2="${mid}"/>`;
  ticks.sort((p, q) => p.v - q.v).forEach((t, i) => { const tx = sx(t.v), right = tx < w * 0.6; s += `<line class="tk" x1="${tx}" x2="${tx}" y1="${mid - 44 + i * 13}" y2="${mid + 44}"/><text class="tl" x="${right ? tx + 4 : tx - 4}" y="${mid - 36 + i * 13}" text-anchor="${right ? "start" : "end"}">${esc(t.n)} ${esc(x.fmt(t.v))}</text>`; });
  s += pts.map(p => `<circle class="sd${p.id === S.place ? " me" : ""}${p.id === S.peers[0] ? " p1" : ""}${p.id === S.peers[1] ? " p2" : ""}" data-id="${p.id}" cx="${p.x.toFixed(1)}" cy="${(mid + p.y).toFixed(1)}" r="${p.id === S.place ? r + 2 : r}" style="fill:${p.id === S.place ? "var(--accent)" : fill(cls(br, p.v))}"/>`).join("");
  const me = pts.find(p => p.id === S.place);
  if (me) s += `<text class="tl" x="${clamp(me.x, 40, w - 40)}" y="104" text-anchor="middle" style="font-weight:800;fill:var(--ink)">${esc(a.name)} ${esc(x.fmt(me.v))}</text>`;
  s += `<text class="ax" x="0" y="104">${esc(x.fmt(data[0].v))}</text><text class="ax" x="${w}" y="104" text-anchor="end">${esc(x.fmt(data[data.length - 1].v))}</text>`;
  s += `<rect class="bandbg" x="0" y="112" width="${w}" height="18" rx="3"/><text class="bandtx" x="${w / 2}" y="125" text-anchor="middle">Drag along this bar to pick a range of places</text>`;
  el.setAttribute("viewBox", `0 0 ${w} ${h}`); el.innerHTML = s;
  const br_ = d3.brushX().extent([[0, 110], [w, 132]]).on("brush end", ev => {
    if (!ev.sourceEvent) return;
    if (!ev.selection || ev.selection[1] - ev.selection[0] < 2) S.filter = null;
    else { const [v0, v1] = ev.selection.map(sx.invert); S.filter = { k, lo: v0, hi: v1 }; }
    applyFilter();
  });
  const bg = d3.select(el).append("g").attr("class", "brush").call(br_);
  if (S.filter && S.filter.k === k && !pvK) bg.call(br_.move, [sx(S.filter.lo), sx(S.filter.hi)]);
  applyFilter();
}

/* ---------- the dossier ---------- */
function roseSvg(a, { mini = false, comps = [] } = {}) {
  const n = ROSE.length, step = 2 * Math.PI / n, size = mini ? 80 : 480, Hh = mini ? 80 : 400, cx = size / 2, cy = Hh / 2, R = mini ? 37 : 132, r0 = mini ? 3 : 20;
  const rad = p => r0 + (R - r0) * Math.max(0.03, p / 100), arc = d3.arc(), pad = mini ? 0.02 : 0.035;
  const pos = (r, t) => [r * Math.sin(t), -r * Math.cos(t)];
  let s = `<svg viewBox="0 0 ${size} ${Hh}" class="rose${mini ? " mini" : ""}" ${mini ? 'aria-hidden="true"' : `role="img" aria-label="Profile shape of ${esc(a.name)}: rank among the 90 places on ${n} measures"`}><g transform="translate(${cx},${cy})">`;
  if (!mini) { [25, 75, 100].forEach(p => s += `<circle class="ring" r="${rad(p)}"/>`); }
  s += `<circle class="mid" r="${rad(50)}"/>`;
  if (!mini) { let i0 = 0; GROUPS.forEach(g => { const t = i0 * step, [x2, y2] = pos(R + 4, t); s += `<line class="sep" x1="${pos(r0, t)[0]}" y1="${pos(r0, t)[1]}" x2="${x2}" y2="${y2}"/>`; i0 += ROSE.filter(k => X[k].g === g).length; }); }
  ROSE.forEach((k, i) => {
    const v = X[k].v(a), a0 = i * step + pad, a1 = (i + 1) * step - pad;
    if (v == null) { if (!mini) s += `<path class="pet na" d="${arc({ innerRadius: r0, outerRadius: r0 + 5, startAngle: a0, endAngle: a1 })}" data-m="${k}" data-tip="<b>${esc(X[k].label)}</b><br><span class='dim'>${esc(whyX(k, a))}</span>"/>`; return; }
    const p = pct(k, v), ab = above(k, v);
    s += `<path class="pet" d="${arc({ innerRadius: r0, outerRadius: rad(p), startAngle: a0, endAngle: a1 })}" ${mini ? "" : `data-m="${k}" data-tip="<b>${esc(X[k].label)}: ${esc(X[k].fmt(v))}</b><br>Higher than ${ab.n} of ${ab.of - 1} other places<br><span class='dim'>${esc(X[k].unit)}. Click to map it.</span>"`}/>`;
  });
  comps.forEach(({ b, c }) => {
    let d = ""; ROSE.forEach((k, i) => { const v = X[k].v(b), rr = v == null ? r0 : rad(pct(k, v)), t0 = i * step, t1 = (i + 1) * step, p0 = pos(rr, t0), p1 = pos(rr, t1); d += `${i ? "L" : "M"}${p0[0].toFixed(1)},${p0[1].toFixed(1)}A${rr.toFixed(1)},${rr.toFixed(1)} 0 0 1 ${p1[0].toFixed(1)},${p1[1].toFixed(1)}`; });
    s += `<path class="ol ${c}" d="${d}Z"/>`;
  });
  if (!mini) ROSE.forEach((k, i) => { const t = (i + 0.5) * step, [x, y] = pos(R + 12, t), sn = Math.sin(t), anc = sn > 0.15 ? "start" : sn < -0.15 ? "end" : "middle", dy = Math.cos(t) > 0.5 ? 0 : Math.cos(t) < -0.5 ? 9 : 4; s += `<text class="rl" x="${x.toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${anc}">${esc(X[k].short)}</text>`; });
  return s + "</g></svg>";
}

const SWC = {};
function swarmLayout(k, w, h, r) {
  const key = `${k}|${w}|${h}|${r}`; if (SWC[key]) return SWC[key];
  const d = vals(k), br = breaks(k), mid = h / 2;
  const sv = d.map(q => q.v), sx = d3.scaleLinear().domain([d3.quantileSorted(sv, 0.03), d3.quantileSorted(sv, 0.97)]).range([r + 1, w - r - 1]).clamp(true);
  const pts = d.map(q => ({ id: q.id, v: q.v, x: sx(q.v), c: cls(br, q.v), y: 0 })), placed = [];
  for (const p of pts) {
    for (let i = 0; i < 60; i++) {
      const y = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * r * 0.9;
      if (Math.abs(y) > mid - r) { p.y = clamp(y, r - mid, mid - r); break; }
      if (placed.every(q => Math.abs(q.x - p.x) >= 2 * r || (q.x - p.x) ** 2 + (q.y - y) ** 2 >= (1.9 * r) ** 2)) { p.y = y; break; }
    }
    placed.push(p);
  }
  return (SWC[key] = { pts, sx, byId: new Map(pts.map(p => [p.id, p])) });
}
function swarmMarks(k, a, w, h, r) {
  const L = swarmLayout(k, w, h, r), mid = h / 2, x = X[k];
  const cty = a.county ? A(a.county) : null, cv = cty ? x.v(cty) : null, rv = x.v(A("aog-wfrc"));
  const cx = v => clamp(L.sx(v), 2, w - 2);
  let s = L.pts.map(p => `<circle class="sw-d" cx="${p.x.toFixed(1)}" cy="${(mid + p.y).toFixed(1)}" r="${r}" style="fill:var(--seq-${p.c})"/>`).join("");
  if (rv != null) s += `<line class="sw-r" x1="${cx(rv)}" x2="${cx(rv)}" y1="0" y2="${h}"/>`;
  if (cv != null) s += `<path class="sw-c" d="M${cx(cv)},${mid - 5}l4,5-4,5-4-5z"/>`;
  S.peers.forEach((id, i) => { const p = L.byId.get(id); if (p) s += `<circle cx="${p.x}" cy="${mid + p.y}" r="${r + 2}" style="fill:none;stroke:var(--peer-${i + 1});stroke-width:2"/>`; });
  const me = L.byId.get(a.id); if (me) s += `<circle class="sw-me" cx="${me.x}" cy="${mid + me.y}" r="${r + 2.4}"/>`;
  return s;
}
function strip(k, a) {
  if (!vals(k).length) return "";
  const w = 220, h = 24;
  return `<svg class="strip" viewBox="0 0 ${w} ${h}" aria-hidden="true">${swarmMarks(k, a, w, h, 2.4)}</svg>`;
}
function row(k, a) {
  const x = X[k], v = x.v(a), cty = a.county ? A(a.county) : null, R = a.kind === "County" ? A("49") : A("aog-wfrc");
  const cv = cty ? x.v(cty) : null, rv = x.v(R), lowr = x.cv && x.cv(a) != null && x.cv(a) > 0.3;
  return `<button type="button" class="row" data-m="${k}" aria-pressed="${S.view === "compare" && S.m === k}"><span class="l">${esc(x.label)}<span>${esc(x.unit)}</span></span>
    <span class="v${v == null ? " na" : ""}">${v == null ? esc(whyX(k, a)) : esc(x.fmt(v))}</span>
    <span class="b">${strip(k, a)}<span class="bt">${cv != null ? `<span>${esc(short(cty))} <em>${esc(x.fmt(cv))}</em></span>` : ""}${rv != null ? `<span>${esc(R.kind === "State" ? "Utah" : "Region")} <em>${esc(x.fmt(rv))}</em></span>` : ""}${lowr ? `<span class="lowrel">Low reliability</span>` : ""}</span></span></button>`;
}

/* ---------- dossier: topic pages that fit the screen ---------- */
const TOPICS = [["overview", "Overview"], ["people", "People"], ["housing", "Housing"], ["economy", "Economy"], ["access", "Getting around"], ["growth", "Growth"]];
const TOPIC_GROUP = { growth: "Growth", housing: "Housing", economy: "Economy", access: "Getting around", people: "People" };
const GROUP_TOPIC = Object.fromEntries(Object.entries(TOPIC_GROUP).map(([k, v]) => [v, k]));
const BENCH_COL = { me: "var(--accent)", cty: "var(--ink)", reg: "var(--muted)", p1: "var(--peer-1)", p2: "var(--peer-2)" };
function benchSeries(a) {
  const out = [{ b: a, k: "me", n: a.name }];
  if (a.county) out.push({ b: A(a.county), k: "cty", n: A(a.county).name });
  out.push({ b: A("aog-wfrc"), k: "reg", n: "WFRC region" });
  S.peers.forEach((id, i) => out.push({ b: A(id), k: "p" + (i + 1), n: A(id).name }));
  return out;
}
const svgOpen = (w, h, label) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}">`;
function endLabels(items, minGap = 14) { items.sort((p, q) => p.y - q.y); for (let i = 1; i < items.length; i++) items[i].y = Math.max(items[i].y, items[i - 1].y + minGap); return items; }

const CH = {
  pop(a, w, h, el) { return histProj(a, w, h, el, "pop"); },
  growIdx(a, w, h, el) {
    // Indexed to the 2009–13 ACS = 100: the first release published for every area, the WFRC region included.
    const ser = benchSeries(a).map(d => { const s_ = acsSer(d.b, "pop"), b0 = s_[2013]; return { ...d, pts: b0 ? d3.range(2013, 2025).filter(y => s_[y]).map(y => [y, 100 * s_[y] / b0]) : [] }; }).filter(d => d.pts.length > 1);
    if (!ser.length) return `<p class="empty">No population series to compare.</p>`;
    const m = { l: 36, r: 118, t: 10, b: 24 }, sx = d3.scaleLinear().domain([2013, 2024]).range([m.l, w - m.r]);
    const sy = d3.scaleLinear().domain([Math.min(95, d3.min(ser, d => d3.min(d.pts, p => p[1]))), d3.max(ser, d => d3.max(d.pts, p => p[1]))]).nice(4).range([h - m.b, m.t]), ln = d3.line().x(d => sx(d[0])).y(d => sy(d[1]));
    let s = svgOpen(w, h, "Population indexed to 2009–13");
    sy.ticks(4).forEach(t => s += `<line class="gl-line" x1="${m.l}" x2="${w - m.r}" y1="${sy(t)}" y2="${sy(t)}"/><text class="tx" x="${m.l - 6}" y="${sy(t) + 4}" text-anchor="end">${t}</text>`);
    [2013, 2018, 2024].forEach(y => s += `<text class="tx" x="${sx(y)}" y="${h - 6}" text-anchor="middle">${y}</text>`);
    ser.slice().reverse().forEach(d => s += `<path d="${ln(d.pts)}" class="draw" pathLength="1" style="fill:none;stroke:${BENCH_COL[d.k]};stroke-width:${d.k === "me" ? 3 : 1.8}"/>`);
    if (el) el._hv = { sx, sy, top: m.t, bot: h - m.b, x0: 2013, x1: 2024, fmt: v => v.toFixed(1), label: y => `ACS ending ${y}, index 2009–13 = 100`, series: ser.map(d => ({ n: d.k === "reg" ? "WFRC region" : d.n, c: BENCH_COL[d.k], pts: d.pts })) };
    endLabels(ser.map(d => ({ d, y: sy(d.pts[d.pts.length - 1][1]) }))).forEach(({ d, y }) => s += `<text class="tx" x="${w - m.r + 6}" y="${y + 4}"><tspan style="font-weight:800;fill:var(--ink)">${Math.round(d.pts[d.pts.length - 1][1])}</tspan> <tspan style="fill:${d.k === "me" ? "var(--accent-ink)" : "var(--ink-2)"}">${esc(d.k === "cty" ? short(d.b) : d.k === "reg" ? "Region" : d.n)}</tspan></text>`);
    return s + "</svg>";
  },
  idx(a, w, h, el) {
    const ser = [["val", "Home value", "var(--accent)"], ["rent", "Rent", "var(--peer-1)"], ["inc", "Income", "var(--muted)"]].map(([k, l, c]) => { const s = (a.acs.series || {})[k] || {}, b = s[2014]; return { l, c, pts: b ? Object.entries(s).filter(([y]) => +y >= 2014).map(([y, v]) => [+y, 100 * v / b]) : [] }; }).filter(s => s.pts.length > 1);
    if (!ser.length) return `<p class="empty">No price series published for ${esc(a.name)}.</p>`;
    const m = { l: 40, r: 120, t: 12, b: 24 }, sx = d3.scaleLinear().domain([2014, 2024]).range([m.l, w - m.r]);
    const sy = d3.scaleLinear().domain([Math.min(90, d3.min(ser, s => d3.min(s.pts, p => p[1]))), d3.max(ser, s => d3.max(s.pts, p => p[1]))]).nice(4).range([h - m.b, m.t]), ln = d3.line().x(d => sx(d[0])).y(d => sy(d[1]));
    let s = svgOpen(w, h, "Home value, rent and income indexed to 2010 to 2014");
    sy.ticks(4).forEach(t => s += `<line class="gl-line" x1="${m.l}" x2="${w - m.r}" y1="${sy(t)}" y2="${sy(t)}"/><text class="tx" x="${m.l - 6}" y="${sy(t) + 4}" text-anchor="end">${t}</text>`);
    [2014, 2016, 2018, 2020, 2022, 2024].forEach(y => s += `<text class="tx" x="${sx(y)}" y="${h - 6}" text-anchor="middle">${y}</text>`);
    s += `<line class="refl" x1="${m.l}" x2="${w - m.r}" y1="${sy(100)}" y2="${sy(100)}"/>`;
    if (el) el._hv = { sx, sy, top: m.t, bot: h - m.b, x0: 2014, x1: 2024, fmt: v => v.toFixed(0), label: y => `5-year estimate ending ${y}, index 2010–14 = 100`, series: ser.map(q => ({ n: q.l, c: q.c, pts: q.pts })) };
    ser.forEach(q => s += `<path d="${ln(q.pts)}" class="draw" pathLength="1" style="fill:none;stroke:${q.c};stroke-width:3;stroke-linejoin:round"/><circle cx="${sx(q.pts[q.pts.length - 1][0])}" cy="${sy(q.pts[q.pts.length - 1][1])}" r="4" style="fill:${q.c}"/>`);
    endLabels(ser.map(q => ({ q, y: sy(q.pts[q.pts.length - 1][1]) })), 16).forEach(({ q, y }) => s += `<text class="tx" x="${w - m.r + 10}" y="${y + 4}"><tspan style="font-weight:800;fill:var(--ink);font-size:14px">${Math.round(q.pts[q.pts.length - 1][1])}</tspan> <tspan style="fill:var(--ink-2)">${q.l}</tspan></text>`);
    return s + "</svg>";
  },
  jobs(a, w, h, el) {
    const j = Object.entries(a.jobs || {}).map(([y, v]) => [+y, v]).filter(d => d[1]), r = Object.entries(a.res || {}).map(([y, v]) => [+y, v]).filter(d => d[1]);
    if (j.length < 2) return `<p class="empty">No job counts published for ${esc(a.name)}.</p>`;
    const m = { l: 46, r: 110, t: 12, b: 24 }, sx = d3.scaleLinear().domain([2013, 2023]).range([m.l, w - m.r]);
    const sy = d3.scaleLinear().domain([0, d3.max([...j, ...r], d => d[1]) * 1.08]).nice(4).range([h - m.b, m.t]), ln = d3.line().x(d => sx(d[0])).y(d => sy(d[1]));
    let s = svgOpen(w, h, "Jobs located here and employed residents, 2013 to 2023");
    sy.ticks(4).forEach(t => s += `<line class="gl-line" x1="${m.l}" x2="${w - m.r}" y1="${sy(t)}" y2="${sy(t)}"/><text class="tx" x="${m.l - 6}" y="${sy(t) + 4}" text-anchor="end">${fK(t)}</text>`);
    [2013, 2018, 2023].forEach(y => s += `<text class="tx" x="${sx(y)}" y="${h - 6}" text-anchor="middle">${y}</text>`);
    if (el) el._hv = { sx, sy, top: m.t, bot: h - m.b, x0: 2013, x1: 2023, fmt: fInt, label: y => `${y}`, series: [{ n: "Jobs located here", c: "var(--accent)", pts: j }, { n: "Working residents", c: "var(--seq-6)", pts: r }] };
    s += `<path d="${ln(j)}" class="ln-me draw" pathLength="1"/>` + (r.length > 1 ? `<path d="${ln(r)}" class="draw" pathLength="1" style="fill:none;stroke:var(--seq-6);stroke-width:2.5"/>` + r.map(d => `<circle cx="${sx(d[0])}" cy="${sy(d[1])}" r="3.5" style="fill:var(--seq-6)"/>`).join("") : "");
    const ends = [{ y: sy(j[j.length - 1][1]), t: `${fK(j[j.length - 1][1])}`, l: "jobs here", c: "var(--accent-ink)" }]; if (r.length) ends.push({ y: sy(r[r.length - 1][1]), t: fK(r[r.length - 1][1]), l: "working residents", c: "var(--seq-6)" });
    endLabels(ends, 28).forEach(e => s += `<text class="tx" x="${w - m.r + 8}" y="${e.y}"><tspan style="font-weight:800;fill:var(--ink);font-size:14px">${e.t}</tspan><tspan x="${w - m.r + 8}" dy="13" style="fill:${e.c}">${e.l}</tspan></text>`);
    return s + "</svg>";
  },
  ato(a, w, h) {
    const w_ = a.wfrc; if (!w_ || !w_.ato || !w_.ato[0]) return `<p class="empty">${esc(whyX("ato", a))}. WFRC's model covers cities and counties in its model area.</p>`;
    const yrs = ["2023", "2032", "2042", "2050"], R = A("aog-wfrc").wfrc, gap = 32, half = (w - gap) / 2;
    const block = (arr, ref, x0, label) => {
      const mx = d3.max([...arr, ...(ref || [])]) || 1, bw = Math.min(64, half / 4 - 14), top = 34, bot = h - 26, sc = v => (bot - top) * v / mx;
      let s = `<text class="tx" x="${x0}" y="14" style="fill:var(--ink);font-weight:800;font-size:13px">${label}</text>`;
      arr.forEach((v, i) => { const x = x0 + i * (half / 4) + 4, bh = sc(v); s += `<rect class="gy" x="${x}" y="${bot - bh}" width="${bw}" height="${bh}" rx="3" style="fill:${i ? "var(--seq-4)" : "var(--accent)"}"/><text class="tx" x="${x + bw / 2}" y="${bot - bh - 6}" text-anchor="middle" style="fill:var(--ink);font-weight:600">${fK(v)}</text><text class="tx" x="${x + bw / 2}" y="${h - 6}" text-anchor="middle">${yrs[i]}</text>`;
        if (ref && ref[i]) s += `<line class="ck-line" x1="${x - 3}" x2="${x + bw + 3}" y1="${bot - sc(ref[i])}" y2="${bot - sc(ref[i])}"/>` + (i === 0 ? `<text class="tx" x="${x}" y="${bot - sc(ref[i]) - 6}">Region ${fK(ref[i])}</text>` : ""); });
      return s;
    };
    return svgOpen(w, h, "Jobs reachable by car and by transit, 2023 to 2050") + block(w_.ato, R && R.ato, 0, "By car") + block(w_.atoT, R && R.atoT, half + gap, "By transit") + "</svg>";
  },
  pyramid(a, w, h) {
    const p = a.acs.pyr; if (!p) return `<p class="empty">Not published.</p>`;
    const rh = (h - 24) / p.length, mid = w / 2, mx = d3.max(p, r => Math.max(r.m, r.f, r.mp || 0, r.fp || 0)) || 1, sc = v => (mid - 44) * v / mx, bh = Math.max(6, rh - 4);
    let s = svgOpen(w, h, "Residents by age and sex");
    p.slice().reverse().forEach((r, i) => { const y = 2 + i * rh; s += `<rect class="gxl" x="${mid - 24 - sc(r.m)}" y="${y}" width="${sc(r.m)}" height="${bh}" rx="2" style="fill:var(--seq-6)"/><rect class="gxr" x="${mid + 24}" y="${y}" width="${sc(r.f)}" height="${bh}" rx="2" style="fill:var(--seq-4)"/><text class="tx" x="${mid}" y="${y + bh / 2 + 4}" text-anchor="middle">${esc(r.b)}</text>`;
      if (r.mp != null) s += `<line class="ck-line" x1="${mid - 24 - sc(r.mp)}" x2="${mid - 24 - sc(r.mp)}" y1="${y - 1}" y2="${y + bh + 1}"/><line class="ck-line" x1="${mid + 24 + sc(r.fp)}" x2="${mid + 24 + sc(r.fp)}" y1="${y - 1}" y2="${y + bh + 1}"/>`; });
    s += `<text class="tx" x="${mid - 24}" y="${h - 4}" text-anchor="end" style="font-weight:600;fill:var(--ink-2)">Male</text><text class="tx" x="${mid + 24}" y="${h - 4}" style="font-weight:600;fill:var(--ink-2)">Female</text>`;
    return s + "</svg>";
  },
};
const CAP = {
  pop: a => `Residents. Solid: ACS 5-year estimates, each at its end year. Dashed: WFRC travel-model projections (RTP 2023)${tdmSer(a, "pop")[2050] ? "" : "; none for this place"}. The two are shown as published, so they need not meet in 2024.`,
  growIdx: () => "Residents indexed to the 2009–13 ACS = 100, ACS 5-year estimates.",
  idx: () => "Each indexed to 2010–14 = 100. Nominal dollars, ACS 5-year estimates ending each year.",
  jobs: () => "Primary jobs located here each year, and employed residents in 2013, 2018 and 2023. LEHD LODES.",
  ato: () => "Jobs within a typical commute, WFRC access to opportunities. Later years assume the 2023 RTP is built. Ink rules mark the WFRC region.",
  pyramid: () => "Share of residents by age, 2020–24. Ink ticks mark 2010–14.",
};
function hbarList(rows, fmt, note) {
  const mx = d3.max(rows, r => Math.max(r[1] || 0, r[2] || 0)) || 1;
  return `<div class="hbars fillh">${rows.map(([k, v, c]) => `<span class="hl" title="${esc(k)}">${esc(k)}</span><span class="tr"><span class="fl" style="width:${(100 * (v || 0) / mx).toFixed(1)}%"></span>${c != null ? `<span class="ck" style="left:${(100 * c / mx).toFixed(1)}%"></span>` : ""}</span><span class="n">${v == null ? "–" : fmt(v)}</span>`).join("")}</div>`;
}
function shareRows(a, key) {
  const cty = a.county ? A(a.county) : null, list = (a.acs && a.acs[key]) || [];
  return list.map(([l, v], i) => [l, v, cty && cty.acs && cty.acs[key] && cty.acs[key][i] ? cty.acs[key][i][1] : null]);
}
function sectorRows(a) {
  if (!a.sectors) return [];
  const tot = d3.sum(Object.values(a.sectors)) || 1, cty = a.county ? A(a.county) : null, ct = cty && cty.sectors ? d3.sum(Object.values(cty.sectors)) : 0;
  return Object.entries(a.sectors).filter(([k]) => k !== "Other").map(([k, v]) => [k, 100 * v / tot, ct ? 100 * cty.sectors[k] / ct : null]).sort((p, q) => q[1] - p[1]).slice(0, 7);
}
function commuteBlock(a) {
  const c = a.commute; if (!c) return `<p class="empty">No commute flows published.</p>`;
  return `<div class="kv"><div><b>${fInt(c.live)}</b><span>live and work here</span></div><div><b>${fInt(c.inC)}</b><span>commute in</span></div><div><b>${fInt(c.outC)}</b><span>commute out</span></div></div>
    <div class="stack tall"><div style="flex:${c.inC};background:var(--seq-4)" data-tip="<b>${fInt(c.inC)}</b> commute in"></div><div style="flex:${c.live};background:var(--accent)" data-tip="<b>${fInt(c.live)}</b> live and work here"></div><div style="flex:${c.outC};background:var(--seq-6)" data-tip="<b>${fInt(c.outC)}</b> commute out"></div></div>
    <button type="button" class="link" data-go="commute">Map the flows</button>`;
}
/* Wasatch Choice colors, as WFRC's own center layer draws them (renderer on CenterType) */
const CTR_COL = { "Metropolitan Center": "var(--wc-metro)", "Urban Center": "var(--wc-urban)", "City Center": "var(--wc-city)", "Neighborhood Center": "var(--wc-neighborhood)",
  "Employment District": "var(--wc-employment)", "Retail District": "var(--wc-retail)", "Industrial District": "var(--wc-industrial)", "Education District": "var(--wc-education)", "Special District": "var(--wc-special)" };
const ctrCol = t => CTR_COL[t] || "var(--wc-special)";
function planBlock(a) {
  const pl = a.plan; if (!pl || !pl.ctrLand || !Object.keys(pl.ctrLand).length) return `<p class="empty">No Wasatch Choice centers or districts inside ${esc(a.name)}.</p>`;
  const land = Object.entries(pl.ctrLand).sort((p, q) => q[1] - p[1]), out = Math.max(0, 100 - d3.sum(land, d => d[1])), col = ctrCol;
  const modes = d3.rollups(pl.rtp || [], v => d3.sum(v, d => d.n), d => d.mode);
  return `<div class="stack tall">${land.map(([t, v]) => `<div style="flex:${v};background:${col(t)}" data-tip="<b>${fP(v)}</b> ${esc(t)}"></div>`).join("")}<div style="flex:${out};background:var(--bg-2)" data-tip="<b>${fP(out)}</b> outside centers and districts"></div></div>
    <div class="legend">${land.slice(0, 6).map(([t, v]) => `<span class="key"><i style="background:${col(t)}"></i>${esc(t)} ${fP(v, 1)}</span>`).join("")}</div>
    ${modes.length ? `<p class="small">2023 RTP projects here: ${modes.map(([m, n]) => `<b>${n}</b> ${esc(m.toLowerCase())}`).join(", ")}. <button type="button" class="link" data-go="inside">See them on the map</button></p>` : ""}`;
}

/* one topic page: a lead chart, a side panel, then measure tiles */
const PAGES = {
  growth: a => ({ lead: ["Residents, 2010 to 2050", "pop"], side: [["Growth compared since 2010", "growIdx"], ["Land in Wasatch Choice centers", null, planBlock(a)]], tiles: ROWS.Growth }),
  housing: a => ({ lead: ["Have housing costs outpaced income?", "idx"], side: [["Types of homes", null, hbarList(shareRows(a, "htype"), v => fP(v, 0))]], tiles: ROWS.Housing }),
  economy: a => ({ lead: ["Jobs and working residents", "jobs"], side: [["Jobs by sector, 2023", null, hbarList(sectorRows(a), v => fP(v, 0))]], tiles: ROWS.Economy }),
  access: a => ({ lead: ["Jobs reachable, now and with the RTP", "ato"], side: [["How residents get to work", null, hbarList(shareRows(a, "mode"), v => fP(v, 1))], ["Who fills the jobs", null, commuteBlock(a)]], tiles: ROWS["Getting around"] }),
  people: a => ({ lead: ["Age and sex", "pyramid"], side: [["Race and ethnicity", null, hbarList(shareRows(a, "race"), v => fP(v, 1))]], tiles: ROWS.People }),
};
const SIDECAP = { "Jobs by sector, 2023": a => `Share of primary jobs located here.${a.county ? " Ink ticks: " + esc(A(a.county).name) + "." : ""}`, "Types of homes": a => `Share of housing units, 2020–24.${a.county ? " Ink ticks: " + esc(A(a.county).name) + "." : ""}`, "How residents get to work": a => `Share of workers, 2020–24.${a.county ? " Ink ticks: " + esc(A(a.county).name) + "." : ""}`, "Race and ethnicity": a => `Share of residents; Hispanic or Latino residents may be of any race.${a.county ? " Ink ticks: " + esc(A(a.county).name) + "." : ""}`, "Who fills the jobs": () => "Primary jobs, 2023. Jobs here are commute in plus live and work here.", "Land in Wasatch Choice centers": () => "Share of land inside the boundary.", "Growth compared since 2010": () => CAP.growIdx() };

function chgOf(k, a) { const m = M[k]; if (!m || !m.chg) return null; const c = m.chg(a); return c == null || !Number.isFinite(c) ? null : { v: c, t: `${(m.chgFmt || fS)(c)} ${m.chgLbl.split(",")[0]}`, full: `${(m.chgFmt || fS)(c)} ${m.chgLbl}` }; }
function tsub(k, a, moe, lowr) {
  const c = chgOf(k, a), bits = [];
  if (moe != null) bits.push(`<span class="moe" title="90% margin of error, approximate">${esc(fmtMoe(k, moe))}</span>`);
  if (c) bits.push(`<span class="chg" title="${esc(c.full)}">${esc(c.t)}</span>`);
  if (lowr) bits.push(`<span class="lowrel">low reliability</span>`);
  return bits.length ? `<span class="tsub">${bits.join("")}</span>` : "";
}
const INFO = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5"/><path d="M8 7.2v4.2"/><circle cx="8" cy="4.9" r="0.4"/></svg>';
const info = (k, label) => PROV[k] ? `<button type="button" class="info" data-src="${k}" data-tip="${esc(`<b>${srcShort(k)}</b><br><span class='dim'>Table, calculation, links and citation</span>`)}" aria-label="Source for ${esc(label)}: ${esc(srcShort(k))}">${INFO}</button>` : "";
function tile(k, a) {
  const x = X[k], v = x.v(a), cty = a.county ? A(a.county) : null, R = a.kind === "County" ? A("49") : A("aog-wfrc");
  const cv = cty ? x.v(cty) : null, rv = x.v(R), lowr = x.cv && x.cv(a) != null && x.cv(a) > 0.3, moe = moeOf(k, a);
  return `<div class="tile${S.view === "compare" && baseOf(S.m) === k ? " on" : ""}"><button type="button" class="tmain" data-m="${k}" aria-pressed="${S.view === "compare" && S.m === k}" aria-label="${esc(x.label)}: ${v == null ? esc(whyX(k, a)) : esc(x.fmt(v))}. Map it.">
    <span class="tl">${esc(x.label)}<span>${esc(x.unit)}</span></span>
    <span class="tv${v == null ? " na" : ""}">${v == null ? esc(whyX(k, a)) : esc(x.fmt(v))}${lowr ? `<span class="lowflag" title="Coefficient of variation above 30%. Treat this estimate with caution.">low reliability</span>` : ""}</span></button>
    ${info(k, x.label)}</div>`;
}
const CKEY = { "Types of homes": "c:htype", "Jobs by sector, 2023": "c:sectors", "How residents get to work": "c:mode", "Race and ethnicity": "c:race", "Who fills the jobs": "c:commute", "Land in Wasatch Choice centers": "c:plan", "Growth compared since 2010": "c:growIdx" };
function card(title, chartKey, html, a, cls = "") {
  const cap = chartKey ? CAP[chartKey](a) : SIDECAP[title] ? SIDECAP[title](a) : "";
  const pk = chartKey ? "c:" + chartKey : CKEY[title];
  const tg = chartKey ? `<button type="button" class="dtog" data-table="${chartKey}" aria-pressed="${S.tables.has(chartKey)}" aria-label="${S.tables.has(chartKey) ? "Show the chart" : "Show the numbers as a table"}">${S.tables.has(chartKey) ? "Chart" : "Data"}</button>` : "";
  return `<figure class="card ${cls}"><figcaption class="ct"><span>${esc(title)}</span>${tg}${pk ? info(pk, title) : ""}</figcaption>${chartKey ? `<div class="chart" data-chart="${chartKey}"></div>` : `<div class="cbody">${html}</div>`}${cap ? `<p class="cap">${cap}</p>` : ""}</figure>`;
}
function topicPage(a, t) {
  const p = PAGES[t](a);
  return `<div class="tp"><div class="tp-charts">${card(p.lead[0], p.lead[1], null, a, "lead")}<div class="tp-side">${p.side.map(([ti, ck, html]) => card(ti, ck, html, a)).join("")}</div></div>
    <div class="tiles-wrap"><p class="thint">Click a measure to map all 90 places and see where ${esc(a.name)} sits.</p>
    <div class="tiles">${p.tiles.map(k => tile(k, a)).join("")}</div></div></div>`;
}
const kindLine = a => a.kind === "County" ? "County" : `${a.kind === "CDP" ? "Unincorporated Census place" : a.kind} in ${A(a.county).name}`;
function renderDossier() {
  const a = A(S.place), p50 = popAt(a, 2050);
  $("#dossier").innerHTML = `
  <header class="d-head${S._anim ? " enter" : ""}"><div class="d-id"><div class="d-name"><h1>${esc(a.name)}</h1><p class="kind">${esc(kindLine(a))}</p></div>
    <div class="figs"><button type="button" data-src="f:pop"><b>${fK(acsSer(a, "pop")[2024])}</b><span>residents, 2020–24</span></button><button type="button" data-src="f:pop50"><b>${p50 ? fK(p50) : "–"}</b><span>${p50 ? "by 2050, WFRC projection" : "no WFRC projection"}</span></button><button type="button" data-src="f:jobs"><b>${fK(a.jobs && a.jobs[2023])}</b><span>jobs here, 2023</span></button><button type="button" data-src="f:inc"><b>${a.acs && est(acs(a).inc) ? fUsdK(est(acs(a).inc)) : "–"}</b><span>median household income</span></button></div></div>${silhouette(a)}</header>
  <nav class="topics" role="tablist" aria-label="Topics">${TOPICS.map(([k, l]) => `<button type="button" role="tab" data-topic="${k}" aria-selected="${S.topic === k}" tabindex="${S.topic === k ? 0 : -1}">${l}</button>`).join("")}<span class="spacer"></span><span class="pxwrap"><button type="button" class="tlink" data-pexport aria-haspopup="true">${DLI}Export</button></span><button type="button" class="tlink" data-src="index">${INFO}Sources</button></nav>
  <div class="panel${S._anim ? " enter" : ""}" role="tabpanel" aria-label="${esc(TOPICS.find(t => t[0] === S.topic)[1])}">${S.topic === "overview" ? overviewPage(a) : topicPage2(a, S.topic)}</div>
  <section class="print-notes"><p>Sources: Census population estimates (Vintage 2024); ACS 5-year 2010–14, 2015–19, 2020–24; LEHD LODES 8; WFRC regional progress measures, Wasatch Choice centers and the Final 2023 RTP; Utah State Tax Commission via WFRC. Ranks compare a place with the other 89.</p></section>`;
  if ($("#pq")) wireCombo($("#pq"), $("#pq-list"), id => addPeer(id), () => [S.place, ...S.peers]);
  fillCharts();
  if (S._anim) { S._anim = false; const pn = $("#dossier .panel"); setTimeout(() => pn && pn.classList.remove("enter"), 1400); }
}
function silhouette(a) {
  const g = geoOf(a.id); if (!g) return "";
  const W = 300, H = 170, k = Math.cos(41 * Math.PI / 180); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const walk = c => { if (typeof c[0] === "number") { x0 = Math.min(x0, c[0] * k); x1 = Math.max(x1, c[0] * k); y0 = Math.min(y0, -c[1]); y1 = Math.max(y1, -c[1]); } else c.forEach(walk); };
  walk(g.coordinates);
  const pad = 8, sc = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (y1 - y0)), ox = W - pad - sc * (x1 - x0), oy = (H - sc * (y1 - y0)) / 2;
  const pj = d3.geoPath(d3.geoTransform({ point(lon, lat) { this.stream.point(ox + (lon * k - x0) * sc, oy + (-lat - y0) * sc); } }));
  const pl = a.plan, ctr = pl ? pl.centers.map(c => ({ ...c, g: GEO.centers[c.i] && GEO.centers[c.i].g })).filter(c => c.g) : [];
  const tr = pl ? pl.rtpIds.map(i => GEO.rtp[i]).filter(r => r && r.g && r.mode === "Transit") : [];
  // a locator: the six counties with this place marked
  const LW = 54, LH = 70; let lx0 = Infinity, ly0 = Infinity, lx1 = -Infinity, ly1 = -Infinity;
  Object.values(GEO.counties).forEach(cg => { const w2 = c => { if (typeof c[0] === "number") { lx0 = Math.min(lx0, c[0] * k); lx1 = Math.max(lx1, c[0] * k); ly0 = Math.min(ly0, -c[1]); ly1 = Math.max(ly1, -c[1]); } else c.forEach(w2); }; w2(cg.coordinates); });
  const lsc = Math.min(LW / (lx1 - lx0), LH / (ly1 - ly0)), lp = d3.geoPath(d3.geoTransform({ point(lon, lat) { this.stream.point((lon * k - lx0) * lsc, (-lat - ly0) * lsc); } }));
  const c0 = d3.geoPath().centroid(g), lc = [(c0[0] * k - lx0) * lsc, (-c0[1] - ly0) * lsc];
  return `<button type="button" class="sil" data-go="inside" aria-label="Look inside ${esc(a.name)} on the map" data-tip="<b>Look inside ${esc(a.name)}</b><br><span class='dim'>Boundary with Wasatch Choice centers${tr.length ? " and RTP transit projects" : ""}</span>">
    <svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <path class="sil-shape" d="${pj(g) || ""}"/>
      <defs><clipPath id="silclip"><path d="${pj(g) || ""}"/></clipPath></defs>
      <g clip-path="url(#silclip)">${ctr.map(c => `<path class="sil-ctr${/Center/.test(c.type) ? "" : " dist"}" style="fill:${ctrCol(c.type)}" d="${pj(c.g) || ""}"/>`).join("")}
      ${tr.map(r => `<path class="sil-rtp" d="${pj(r.g) || ""}"/>`).join("")}</g>
      <path class="sil-edge draw" pathLength="1" d="${pj(g) || ""}"/>
    </svg></button>`;
}
function wireHover(el) {
  const hv = el._hv, sv = el.querySelector("svg"); if (!hv || !sv) return;
  const g = d3.select(sv).append("g").attr("class", "hv").style("display", "none");
  el.onpointermove = e => {
    const r = sv.getBoundingClientRect(), mx = (e.clientX - r.left) * (sv.viewBox.baseVal.width / r.width);
    const yr = clamp(Math.round(hv.sx.invert(mx)), hv.x0, hv.x1), rows = hv.series.map(s => ({ s, p: s.pts.find(p => p[0] === yr) })).filter(d => d.p);
    if (!rows.length) { g.style("display", "none"); hideTip(); return; }
    const x = hv.sx(yr);
    g.style("display", null).html(`<line class="hv-l" x1="${x}" x2="${x}" y1="${hv.top}" y2="${hv.bot}"/>` + rows.map(d => `<circle cx="${x}" cy="${hv.sy(d.p[1])}" r="4.5" style="fill:${d.s.c};stroke:var(--panel);stroke-width:2"/>`).join(""));
    showTip(`<b>${esc(hv.label(yr))}</b>` + rows.sort((p, q) => q.p[1] - p.p[1]).map(d => `<div class="tr-row"><i style="background:${d.s.c}"></i>${esc(d.s.n)} <b>${esc(hv.fmt(d.p[1]))}</b></div>`).join(""), e.clientX, e.clientY);
  };
  el.onpointerleave = () => { g.style("display", "none"); hideTip(); };
}
const tbl = (head, rows) => `<div class="dt"><table><thead><tr>${head.map(x => `<th scope="col">${esc(x)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`).join("")}</tr>`).join("")}</tbody></table></div>`;
function tableFor(key, a, w, h) {
  if (key === "ato") { const w_ = a.wfrc; if (!w_ || !w_.ato || !w_.ato[0]) return ""; return tbl(["Year", "Jobs by car", "Jobs by transit"], ["2023", "2032", "2042", "2050"].map((y, i) => [y, fInt(w_.ato[i]), fInt(w_.atoT[i])])); }
  if (key === "pyramid") { if (!a.acs.pyr) return ""; return tbl(["Age", "Male 2020–24", "Female 2020–24", "Male 2010–14", "Female 2010–14"], a.acs.pyr.map(r => [r.b, fP(r.m), fP(r.f), r.mp == null ? "–" : fP(r.mp), r.fp == null ? "–" : fP(r.fp)])); }
  if (key === "ranks") return tbl(["Measure", "Value", "Rank from the top"], ROSE.map(k => { const v = X[k].v(a); if (v == null) return [X[k].label, "–", "–"]; const s_ = vals(k).map(d => d.v); return [X[k].label, X[k].fmt(v), `${s_.length - d3.bisectRight(s_, v) + 1} of ${s_.length}`]; }));
  const fake = {}; CH[key](a, w, h, fake); const hv = fake._hv; if (!hv) return "";
  const yrs = [...new Set(hv.series.flatMap(s_ => s_.pts.map(p => p[0])))].sort((p, q) => p - q);
  return tbl(["Year", ...hv.series.map(s_ => s_.n)], yrs.map(y => [y + (key === "pop" && y > 2024 ? " (projected)" : ""), ...hv.series.map(s_ => { const p = s_.pts.find(q => q[0] === y); return p ? hv.fmt(p[1]) : "–"; })]));
}
function addPeer(id) { if (!S.peers.includes(id) && id !== S.place && S.peers.length < 2) S.peers.push(id); update(); }
function fillCharts() {
  const a = A(S.place);
  document.querySelectorAll("#dossier [data-chart]").forEach(el => {
    const r = el.getBoundingClientRect(), k = el.dataset.chart, w = Math.max(260, Math.floor(r.width)), h = Math.max(80, Math.floor(r.height));
    el._hv = null; el.onpointermove = null;
    el.innerHTML = CH[k](a, w, h, el); wireHover(el);
    const sv = el.querySelector("svg"); if (sv) sv.setAttribute("aria-describedby", "dt-" + k);
    el.insertAdjacentHTML("beforeend", `<div class="sr-only" id="dt-${k}">${tableFor2(k, a)}</div>`);
  });
}


/* ---------- rank board: where a place stands, topic by topic ---------- */
CH.ranks = function (a, w, h) {
  const groups = GROUPS.map(g => [g, ROSE.filter(k => X[k].g === g)]);
  const nRows = ROSE.length, nHead = groups.length, axisH = 26;
  const unit = (h - axisH - 4) / (nRows + nHead * 1.15), rowH = Math.max(18, Math.min(34, unit)), headH = rowH * 1.15;
  const lw = Math.min(150, w * 0.3), vw = 78, x0 = lw + 10, x1 = w - vw - 8, sx = p => x0 + (x1 - x0) * p / 100;
  const cty = a.county ? A(a.county) : null, R = A("aog-wfrc");
  let s = svgOpen(w, h, `Where ${a.name} ranks among the 90 places, by topic`), y = axisH;
  s += `<text class="tx" x="${x0}" y="14">Lowest value</text><text class="tx" x="${x1}" y="14" text-anchor="end">Highest value</text>`;
  groups.forEach(([g, ks]) => {
    s += `<text class="rk-g" x="0" y="${y + headH * 0.72}">${esc(g)}</text>`;
    y += headH;
    ks.forEach(k => {
      const x = X[k], v = x.v(a), cy = y + rowH / 2;
      s += `<g class="rk" data-m="${k}" data-tip="${esc(v == null ? `<b>${x.label}</b><br>${whyX(k, a)}` : `<b>${x.label}: ${x.fmt(v)}</b><br>Higher than ${above(k, v).n} of ${above(k, v).of - 1} other places<br><span class='dim'>${x.unit}. ${srcShort(k)}. Click to map it.</span>`)}">`;
      s += `<rect class="rk-hit" x="0" y="${y}" width="${w}" height="${rowH}"/>`;
      s += `<text class="rk-l" x="0" y="${cy + 4}">${esc(x.short)}</text>`;
      const sw = Math.round(x1 - x0), shh = Math.round(rowH - 2);
      if (vals(k).length) s += `<g class="rk-sw" transform="translate(${x0},${y + 1})">${swarmMarks(k, a, sw, shh, Math.max(1.8, Math.min(2.6, shh / 9)))}</g>`;
      s += `<text class="rk-v${v == null ? " na" : ""}" x="${w}" y="${cy + 4}" text-anchor="end">${v == null ? "n/a" : esc(x.fmt(v))}</text></g>`;
      y += rowH;
    });
  });
  return s + "</svg>";
};
CAP.ranks = a => `Each row is all 90 places on one measure, from lowest to highest value (the extreme few are pinned to the ends), shaded as the map would shade them. Higher is not better or worse; it is only more. Click a row to map it.`;

function miniProfile(b, a) {
  const w = 132, h = 34, gw = 4, bw = (w - gw * (GROUPS.length - 1)) / ROSE.length;
  let s = `<svg viewBox="0 0 ${w} ${h}" class="mprof" aria-hidden="true">`, x = 0, last = null;
  ROSE.forEach(k => {
    if (last && X[k].g !== last) x += gw; last = X[k].g;
    const v = X[k].v(b), va = X[k].v(a), bh = v == null ? 0 : Math.max(1.5, (h - 2) * pct(k, v) / 100);
    s += `<rect x="${x + 0.5}" y="${h - bh}" width="${bw - 1}" height="${bh}" class="mp-b"/>`;
    if (va != null) { const y = h - Math.max(1.5, (h - 2) * pct(k, va) / 100); s += `<line x1="${x}" x2="${x + bw}" y1="${y}" y2="${y}" class="mp-a"/>`; }
    x += bw;
  });
  return s + "</svg>";
}

function overviewPage(a) {
  const isC = a.kind === "County", like = isC ? [] : similar(a, 4);
  return `<div class="ov">
    ${card2("overview:ranks", [[`Where ${a.name} stands among the 90 places`, "ranks"]], a, "rankcard")}
    <div class="ovside">
      ${isC ? "" : extremes(a)}
      ${like.length ? `<figure class="card"><figcaption class="ct">Places most like ${esc(a.name)}</figcaption>
        <div class="likes2">${like.map(({ a: b }) => `<div class="like2"><button type="button" class="lk" data-place="${b.id}"><span class="lkn"><b>${esc(b.name)}</b> <span>${esc(short(A(b.county)))}</span></span>${miniProfile(b, a)}</button>${S.peers.includes(b.id) || S.peers.length >= 2 ? `<span class="addpeer off">${S.peers.includes(b.id) ? "Comparing" : ""}</span>` : `<button type="button" class="addpeer" data-peer="${b.id}" aria-label="Compare with ${esc(b.name)}">Compare</button>`}</div>`).join("")}</div>
        <p class="cap">Closest across the 18 measures on the left. Bars show each place's rank on those measures, in the same topic order; the ink line marks ${esc(a.name)}.</p></figure>` : ""}
      <figure class="card"><figcaption class="ct">Compare with</figcaption>
        <div class="cmp">${S.peers.map((id, i) => `<span class="pchip" style="border-color:var(--peer-${i + 1})">${esc(A(id).name)}<button type="button" data-unpeer="${id}" aria-label="Stop comparing ${esc(A(id).name)}">×</button></span>`).join("")}
        ${S.peers.length < 2 ? `<div class="search"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5"/><path d="M11 11l3.5 3.5"/></svg><input id="pq" type="search" placeholder="Add up to two places" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="pq-list" aria-autocomplete="list" aria-label="Add a place to compare"><ul id="pq-list" class="list" role="listbox" hidden></ul></div>` : ""}</div>
        <div class="tkey">${keyItems(a)}</div>
        <p class="cap">Compared places are marked on every track, every strip and the map.</p></figure>
    </div></div>`;
}
function extremes(a) {
  const all = GROUPS.flatMap(g => ROWS[g]).map(k => { const v = X[k].v(a); if (v == null) return null; const s = vals(k).map(d => d.v), hi = s.length - d3.bisectRight(s, v), lo = d3.bisectLeft(s, v); return { k, n: s.length, hi: hi + 1, lo: lo + 1 }; }).filter(Boolean);
  const top = all.filter(d => d.hi <= 9).sort((p, q) => p.hi - q.hi).slice(0, 2), bot = all.filter(d => d.lo <= 9).sort((p, q) => p.lo - q.lo).slice(0, 2);
  if (!top.length && !bot.length) return "";
  const ord = n => n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th");
  const chip = (d, hi) => `<button type="button" class="xrow" data-m="${d.k}"><b>${hi ? (d.hi === 1 ? "Highest" : ord(d.hi) + " highest") : (d.lo === 1 ? "Lowest" : ord(d.lo) + " lowest")}</b><span class="xn">of ${d.n}</span><span class="xm">${esc(X[d.k].label)} <em>${esc(X[d.k].fmt(X[d.k].v(a)))}</em></span></button>`;
  return `<figure class="card"><figcaption class="ct"><span>Near the top or bottom</span></figcaption><div class="xrows">${top.map(d => chip(d, true)).join("")}${bot.map(d => chip(d, false)).join("")}</div><p class="cap">Measures where ${esc(a.name)} ranks in the top or bottom ten, among the places that have the measure. Click one to map it.</p></figure>`;
}
function keyItems(a) {
  return `<span class="key"><svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="4.5" class="c-me-f" style="stroke:var(--ink)"/></svg>${esc(a.name)}</span>${a.county ? `<span class="key"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6,1l4,5-4,5-4-5z" style="fill:var(--ink)"/></svg>${esc(short(A(a.county)))}</span>` : ""}<span class="key"><svg viewBox="0 0 12 12" aria-hidden="true"><line x1="6" x2="6" y1="0" y2="12" style="stroke:var(--ink);stroke-width:2"/></svg>Region</span>${S.peers.map((id, i) => `<span class="key"><svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="3.6" style="fill:none;stroke:var(--peer-${i + 1});stroke-width:2"/></svg>${esc(A(id).name)}</span>`).join("")}`;
}


/* ---------- provenance: the exact table, fields and calculation behind every figure ---------- */
const ACS_T = {
  B01001: ["Sex by Age", "Total population"], B01002: ["Median Age by Sex", "Total population"],
  B03002: ["Hispanic or Latino Origin by Race", "Total population"],
  B08013: ["Aggregate Travel Time to Work (in Minutes) of Workers by Sex", "Workers 16 years and over who did not work from home"],
  B08301: ["Means of Transportation to Work", "Workers 16 years and over"], B11012: ["Households by Type", "Households"],
  B15003: ["Educational Attainment for the Population 25 Years and Over", "Population 25 years and over"],
  B17001: ["Poverty Status in the Past 12 Months by Sex by Age", "Population for whom poverty status is determined"],
  B18101: ["Sex by Age by Disability Status", "Civilian noninstitutionalized population"],
  B19013: ["Median Household Income in the Past 12 Months (in 2024 Inflation-Adjusted Dollars)", "Households"],
  B23025: ["Employment Status for the Population 16 Years and Over", "Population 16 years and over"],
  B25002: ["Occupancy Status", "Housing units"], B25003: ["Tenure", "Occupied housing units"],
  B25024: ["Units in Structure", "Housing units"], B25034: ["Year Structure Built", "Housing units"],
  B25044: ["Tenure by Vehicles Available", "Occupied housing units"],
  B25064: ["Median Gross Rent (Dollars)", "Renter-occupied housing units paying cash rent"],
  B25070: ["Gross Rent as a Percentage of Household Income in the Past 12 Months", "Renter-occupied housing units"],
  B25077: ["Median Value (Dollars)", "Owner-occupied housing units"],
  B25091: ["Mortgage Status by Selected Monthly Owner Costs as a Percentage of Household Income in the Past 12 Months", "Owner-occupied housing units"],
  B28002: ["Presence and Types of Internet Subscriptions in Household", "Households"],
  C16001: ["Language Spoken at Home for the Population 5 Years and Over", "Population 5 years and over"],
};
const ARC = "https://services1.arcgis.com/taguadKoI1XFwivx/arcgis/rest/services";
const PEP_BASE = "https://www2.census.gov/programs-surveys/popest/datasets";
const LODES_BASE = "https://lehd.ces.census.gov/data/lodes/LODES8/ut";
const DS = {
  acs: "U.S. Census Bureau, American Community Survey 5-year estimates, 2020–2024",
  pep: "U.S. Census Bureau, Population Estimates Program, Vintage 2024 (2020–2024) and Vintage 2019 (2010–2019)",
  lodes: "U.S. Census Bureau, LEHD Origin-Destination Employment Statistics (LODES8), all jobs (JT00)",
  wfrc: "Wasatch Front Regional Council, regional progress measures (open data feature service a7274c, layer 0)",
  tax: "Utah State Tax Commission taxable sales by city, published by WFRC (feature service Taxable_Sales, layer 0)",
  wcv: "WFRC, Wasatch Choice centers and regional land uses (feature service WCV_Centers_and_Regional_Land_Uses, layer 0)",
  rtp: "WFRC, Final 2023–2050 Regional Transportation Plan projects (feature service Final_2023_RTP_Projects, layer 1)",
  tdm: "WFRC Wasatch Front travel demand model, city-area projections for the 2023 RTP (model release 9.0.0)",
};
const v_ = (t, ...n) => n.map(i => `${t}_${String(i).padStart(3, "0")}E`);
const sumOf = xs => xs.length > 3 ? `${xs[0]} + … + ${xs[xs.length - 1]} (${xs.length} lines)` : xs.join(" + ");
const PROV = {
  popg: { src: ["acs"], t: ["B01001"], calc: "B01001_001E (2020–2024) ÷ B01001_001E (2015–2019) − 1", note: "Two 5-year releases that do not overlap." },
  pop50g: { src: ["tdm"], fields: ["SECategory population", "YEAR2024", "YEAR2050"], calc: "YEAR2050 ÷ YEAR2024 − 1, population for the city area", note: "WFRC projects city areas, which can differ from Census place boundaries." },
  units: { src: ["acs"], t: ["B25002"], calc: "B25002_001E, all housing units" },
  hh: { src: ["acs"], t: ["B25003"], calc: "B25003_001E, occupied housing units (one household each)" },
  hhsize: { src: ["pep", "acs"], t: ["B25003"], calc: "POPESTIMATE2024 ÷ B25003_001E (occupied housing units = households)", note: "Total residents include people in group quarters, so this runs slightly high where many live in dorms or care homes." },
  wCtr: { src: ["wfrc"], fields: ["pop_within_centers_2025", "pop_proj_2025"], calc: "pop_within_centers_2025 ÷ pop_proj_2025" },
  val: { src: ["acs"], t: ["B25077"], calc: "B25077_001E, the published median", chg: "Change compares with B25077_001E from the 2010–2014 ACS, nominal dollars." },
  rent: { src: ["acs"], t: ["B25064"], calc: "B25064_001E, the published median", chg: "Change compares with the 2010–2014 ACS, nominal dollars." },
  valinc: { src: ["acs"], t: ["B25077", "B19013"], calc: "B25077_001E ÷ B19013_001E" },
  own: { src: ["acs"], t: ["B25003"], calc: "B25003_002E (owner occupied) ÷ B25003_001E" },
  vac: { src: ["acs"], t: ["B25002"], calc: "B25002_003E (vacant) ÷ B25002_001E" },
  burden: { src: ["acs"], t: ["B25070", "B25091"], calc: `(${sumOf(v_("B25070", 7, 8, 9, 10))} + ${sumOf(v_("B25091", 8, 9, 10, 11, 19, 20, 21, 22))}) ÷ (B25070_001E + B25091_001E − B25070_011E − B25091_012E − B25091_023E)`, note: "Households whose costs are 30% of income or more. Households for whom the share is not computed are left out of the denominator." },
  burdenR: { src: ["acs"], t: ["B25070"], calc: `(${v_("B25070", 7, 8, 9, 10).join(" + ")}) ÷ (B25070_001E − B25070_011E)`, note: "Renters paying 30% of income or more for gross rent; renters for whom the share is not computed are left out." },
  burdenO: { src: ["acs"], t: ["B25091"], calc: `(${v_("B25091", 8, 9, 10, 11, 19, 20, 21, 22).join(" + ")}) ÷ (B25091_001E − B25091_012E − B25091_023E)` },
  ht: { src: ["wfrc"], fields: ["HPLUST_2024"], calc: "HPLUST_2024 × 100", note: "Housing plus transportation cost for a typical household, as a share of income." },
  inc: { src: ["acs"], t: ["B19013"], calc: "B19013_001E, the published median", chg: "Change compares with the 2010–2014 ACS after adjusting with the CPI-U annual average (2014: 236.736; 2024: 313.689)." },
  jobg: { src: ["lodes"], lodes: ["wac"], calc: "WAC C000, 2023 ÷ WAC C000, 2018 − 1", note: "Primary and secondary jobs counted at the workplace block, summed to the place on 2020 blocks." },
  jph: { src: ["lodes", "acs"], lodes: ["wac"], t: ["B25003"], calc: "WAC C000 (2023) ÷ B25003_001E (2020–2024 households)" },
  tax: { src: ["tax", "pep"], fields: ["City", "Supersector", "v (sales, dollars)"], calc: "Sum of taxable sales for the city in fiscal year 2025 ÷ POPESTIMATE2024", chg: "Change compares total sales in FY2015 and FY2025, deflated with the CPI-U." },
  assoc: { src: ["acs"], t: ["B15003"], calc: "B15003_021E (associate's degree as the highest) ÷ B15003_001E" },
  bach: { src: ["acs"], t: ["B15003"], calc: `(${v_("B15003", 22, 23, 24, 25).join(" + ")}) ÷ B15003_001E`, note: "Bachelor's, master's, professional and doctorate degrees." },
  lfpr: { src: ["acs"], t: ["B23025"], calc: "B23025_002E (in labor force) ÷ B23025_001E" },
  unemp: { src: ["acs"], t: ["B23025"], calc: "B23025_005E (civilian unemployed) ÷ B23025_003E (civilian labor force)" },
  ato: { src: ["wfrc"], fields: ["weighted_ato_jobauto_CY", "weighted_ato_jobauto_FY1", "weighted_ato_jobauto_FY2", "weighted_ato_jobauto_FY3"], calc: "weighted_ato_jobauto_CY (current year, 2023)", note: "Jobs reachable within a typical commute, weighted so nearer jobs count more. FY1 to FY3 are the RTP phase years 2032, 2042 and 2050." },
  atoT: { src: ["wfrc"], fields: ["weighted_ato_jobtransit_CY", "weighted_ato_jobtransit_FY1", "weighted_ato_jobtransit_FY2", "weighted_ato_jobtransit_FY3"], calc: "weighted_ato_jobtransit_CY (current year, 2023)" },
  wTransit: { src: ["wfrc"], fields: ["hh_20min_walk_transit_2025", "hh_proj_2025"], calc: "hh_20min_walk_transit_2025 ÷ hh_proj_2025" },
  wParks: { src: ["wfrc"], fields: ["hh_10min_walk_parks_2025", "hh_proj_2025"], calc: "hh_10min_walk_parks_2025 ÷ hh_proj_2025" },
  wTrails: { src: ["wfrc"], fields: ["hh_10min_walk_trail_2025", "hh_proj_2025"], calc: "hh_10min_walk_trail_2025 ÷ hh_proj_2025" },
  travel: { src: ["acs"], t: ["B08013", "B08301"], calc: "B08013_001E (aggregate minutes) ÷ (B08301_001E − B08301_021E, workers who did not work from home)" },
  transitShare: { src: ["acs"], t: ["B08301"], calc: "B08301_010E (public transportation, excluding taxicab) ÷ B08301_001E" },
  noveh: { src: ["acs"], t: ["B25044"], calc: "(B25044_003E + B25044_010E, owner and renter households with no vehicle) ÷ B25044_001E" },
  age: { src: ["acs"], t: ["B01002"], calc: "B01002_001E, the published median" },
  u18: { src: ["acs"], t: ["B01001"], calc: `(${v_("B01001", 3, 4, 5, 6).join(" + ")} + ${v_("B01001", 27, 28, 29, 30).join(" + ")}) ÷ B01001_001E` },
  o65: { src: ["acs"], t: ["B01001"], calc: `(${sumOf(v_("B01001", 20, 21, 22, 23, 24, 25))} + ${sumOf(v_("B01001", 44, 45, 46, 47, 48, 49))}) ÷ B01001_001E` },
  lang: { src: ["acs"], t: ["C16001"], calc: "1 − C16001_002E (speak only English) ÷ C16001_001E" },
  pov: { src: ["acs"], t: ["B17001"], calc: "B17001_002E (income below poverty level) ÷ B17001_001E" },
  disab: { src: ["acs"], t: ["B18101"], calc: `${sumOf(v_("B18101", 4, 7, 10, 13, 16, 19, 23, 26, 29, 32, 35, 38))}, the "with a disability" lines, ÷ B18101_001E` },
  bband: { src: ["acs"], t: ["B28002"], calc: "B28002_004E (broadband of any type) ÷ B28002_001E" },
  /* charts */
  "c:pop": { title: "Residents, 2010 to 2050", src: ["acs", "tdm"], t: ["B01001"], fields: ["Population_Projections_City_Area_RTP_2023: YEAR2024 … YEAR2050"], calc: "Solid: B01001_001E for each 5-year release, at its end year (2006–2010 to 2020–2024). Dashed: the WFRC city-area projection for each year, as published" },
  "c:growIdx": { title: "Growth compared since 2009–13", src: ["acs"], t: ["B01001"], calc: "B01001_001E for each release ÷ B01001_001E (2009–2013) × 100, for each area" },
  "c:idx": { title: "Housing costs and income", src: ["acs"], t: ["B25077", "B25064", "B19013"], years: "2010–2014 to 2020–2024, one 5-year release per year", calc: "B25077_001E, B25064_001E and B19013_001E each ÷ their 2010–2014 value × 100" },
  "c:jobs": { title: "Jobs and working residents", src: ["lodes"], lodes: ["wac", "rac"], calc: "WAC C000 for 2013 to 2023; RAC C000 for 2013, 2018 and 2023" },
  "c:ato": { title: "Jobs reachable", src: ["wfrc"], fields: ["weighted_ato_jobauto_CY … FY3", "weighted_ato_jobtransit_CY … FY3"], calc: "CY = 2023; FY1, FY2 and FY3 = 2032, 2042 and 2050 with the RTP built" },
  "c:pyramid": { title: "Age and sex", src: ["acs"], t: ["B01001"], calc: "Each age band of B01001 (male lines 003–025, female 027–049) ÷ B01001_001E; ticks use the 2010–2014 release" },
  "c:sectors": { title: "Jobs by sector", src: ["lodes"], lodes: ["wac"], calc: "WAC CNS01 to CNS20 (NAICS sectors) for 2023 ÷ C000; professional and management joins CNS12 and CNS13, finance and real estate CNS10 and CNS11" },
  "c:htype": { title: "Types of homes", src: ["acs"], t: ["B25024"], calc: "B25024_002E (detached), _003E (attached), _004E–_005E (2–4), _006E–_007E (5–19), _008E–_009E (20+), _010E–_011E (mobile home, other), each ÷ B25024_001E" },
  "c:mode": { title: "How residents get to work", src: ["acs"], t: ["B08301"], calc: "B08301_003E (drove alone), _004E (carpool), _010E (transit), _018E + _019E (bike, walk), _021E (home), _016E + _017E + _020E (other), each ÷ B08301_001E" },
  "c:race": { title: "Race and ethnicity", src: ["acs"], t: ["B03002"], calc: "B03002_003E (White), _012E (Hispanic or Latino), _006E (Asian), _007E (Pacific Islander), _004E (Black), _005E + _008E + _009E (other), each ÷ B03002_001E" },
  "c:commute": { title: "Who fills the jobs", src: ["lodes"], lodes: ["od"], calc: "OD S000, 2023: live and work here = home and work block both inside; commute in = work inside, home outside; commute out = home inside, work outside" },
  "c:plan": { title: "Land in Wasatch Choice centers", src: ["wcv", "rtp"], calc: "Area of each center or district polygon inside the place boundary ÷ the place's area; RTP projects counted when at least 10% of their length is inside" },
  "f:pop": { title: "Residents, 2020–24", src: ["acs"], t: ["B01001"], calc: "B01001_001E, 2020–2024 ACS 5-year estimate" },
  "f:pop50": { title: "Residents by 2050", src: ["tdm"], fields: ["Population_Projections_City_Area_RTP_2023: YEAR2050"], calc: "YEAR2050, population for the city area" },
  "f:jobs": { title: "Jobs located here, 2023", src: ["lodes"], lodes: ["wac"], calc: "WAC C000, 2023" },
};
PROV["f:inc"] = Object.assign({ title: "Median household income" }, PROV.inc);
Object.assign(PROV, {
  hh50g: { src: ["tdm"], fields: ["SECategory TOTHH", "YEAR2024", "YEAR2050"], calc: "YEAR2050 ÷ YEAR2024 − 1, households (TOTHH) for the city area", note: "WFRC models city areas, which can differ from Census place boundaries. County and region totals sum every city area inside them." },
  job50g: { src: ["tdm"], fields: ["SECategory ALLEMP", "YEAR2024", "YEAR2050"], calc: "YEAR2050 ÷ YEAR2024 − 1, all jobs (ALLEMP) for the city area", note: "The model counts all jobs, including self-employed and other jobs LEHD does not, so its totals run higher than the LODES job counts elsewhere in the atlas." },
  "c:tdmhh": { title: "Households, 2010 to 2050", src: ["acs", "tdm"], t: ["B25003"], fields: ["Household_Projections_City_Area_RTP_2023: TOTHH YEAR2024 … YEAR2050"], calc: "Solid: B25003_001E (occupied units = households) for each release, at its end year. Dashed: WFRC city-area households, as published" },
  "c:tdmemp": { title: "Jobs, 2013 to 2050", src: ["lodes", "tdm"], lodes: ["wac"], fields: ["All_Jobs_Projections_City_Area_RTP_2023: ALLEMP YEAR2024 … YEAR2050"], calc: "Solid: WAC C000 (primary jobs) for each year. Dashed: WFRC city-area all jobs, as published. ACS has no count of jobs by workplace for places in the local data" },
  "c:proj": { title: "Projected growth, 2024 to 2050", src: ["tdm"], fields: ["population YEAR2024, YEAR2050", "TOTHH YEAR2024, YEAR2050", "ALLEMP YEAR2024, YEAR2050"], calc: "Each measure's 2050 value ÷ its 2024 value − 1, for each area" },
});
Object.values(X).filter(x => x.base).forEach(x => { const p = PROV[x.base]; if (p) PROV[x.key] = Object.assign({}, p, { title: x.label, calc: p.chg || p.calc, chg: null }); });
const pTitle = k => PROV[k].title || (X[k] && X[k].label) || k;

/* geography codes for links */
const isCountyId = id => /^49\d{3}$/.test(id);
function geoCodes(a) {
  if (isPlace(a)) return { g: `1600000US${a.id}`, api: `for=place:${a.id.slice(2)}&in=state:49`, pep: "sub-est", ok: true };
  if (isCountyId(a.id)) return { g: `0500000US${a.id}`, api: `for=county:${a.id.slice(2)}&in=state:49`, pep: "co-est", ok: true };
  if (a.id === "49") return { g: "0400000US49", api: "for=state:49", pep: "co-est", ok: true };
  return { ok: false };
}
function links(k, a) {
  const p = PROV[k], gc = geoCodes(a), out = [];
  (p.t || []).forEach(t => { if (gc.ok) { out.push([`${t} for ${a.name} on data.census.gov`, `https://data.census.gov/table/ACSDT5Y2024.${t}?g=${gc.g}`]); out.push([`${t} from the Census API`, `https://api.census.gov/data/2024/acs/acs5?get=NAME,group(${t})&${gc.api}`]); } });
  if (p.src.includes("pep")) { const cty = !isPlace(a); out.push([`Vintage 2024 file (${cty ? "co-est2024-alldata.csv" : "sub-est2024_49.csv"})`, `${PEP_BASE}/2020-2024/${cty ? "counties/totals/co-est2024-alldata.csv" : "cities/totals/sub-est2024_49.csv"}`]); out.push([`Vintage 2019 file (${cty ? "co-est2019-alldata.csv" : "sub-est2019_49.csv"})`, `${PEP_BASE}/2010-2019/${cty ? "counties/totals/co-est2019-alldata.csv" : "cities/totals/sub-est2019_49.csv"}`]); }
  (p.lodes || []).forEach(f => { if (f === "od") { out.push(["OD main file, 2023 (ut_od_main_JT00_2023)", `${LODES_BASE}/od/ut_od_main_JT00_2023.csv.gz`]); out.push(["OD aux file, 2023 (ut_od_aux_JT00_2023)", `${LODES_BASE}/od/ut_od_aux_JT00_2023.csv.gz`]); } else out.push([`${f.toUpperCase()} file, 2023 (ut_${f}_S000_JT00_2023)`, `${LODES_BASE}/${f}/ut_${f}_S000_JT00_2023.csv.gz`]); });
  if ((p.lodes || []).length) out.push(["Block to place crosswalk (ut_xwalk)", `${LODES_BASE}/ut_xwalk.csv.gz`]);
  if (p.src.includes("wfrc")) { const geoType = a.kind === "County" ? "County" : a.kind === "Region" ? "Region" : "City", nm = a.kind === "Region" ? "Wasatch Front Regional Council Region" : a.kind === "County" ? a.name.replace(" County", "") : a.name; out.push([`This place's row in the progress measures`, `${ARC}/a7274c/FeatureServer/0/query?where=${encodeURIComponent(`GeoType='${geoType}' AND GeoName='${nm}'`)}&outFields=*&f=html`]); out.push(["Progress measures layer", `${ARC}/a7274c/FeatureServer/0`]); }
  if (p.src.includes("tax")) out.push(["Taxable sales layer", `${ARC}/Taxable_Sales/FeatureServer/0`]);
  if (p.src.includes("wcv")) out.push(["Wasatch Choice centers layer", `${ARC}/WCV_Centers_and_Regional_Land_Uses/FeatureServer/0`]);
  if (p.src.includes("rtp")) out.push(["2023 RTP project lines layer", `${ARC}/Final_2023_RTP_Projects/FeatureServer/1`]);
  if (p.src.includes("tdm")) { out.push(["Household projections by city area", `${ARC}/Household_Projections_City_Area_RTP_2023/FeatureServer/0`]); out.push(["Job projections by city area", `${ARC}/All_Jobs_Projections_City_Area_RTP_2023/FeatureServer/0`]); out.push(["About WFRC's models and forecasts", "https://wfrc.org/programs/models-forecasting/"]); }
  return out;
}
function srcShort(k) {
  const p = PROV[k]; if (!p) return "Source";
  return p.src.map(s => s === "acs" ? `ACS 2020–24 ${(p.t || []).join(", ")}` : s === "pep" ? "Census PEP V2024" : s === "lodes" ? `LODES8 ${(p.lodes || ["wac"]).map(x => x.toUpperCase()).join(", ")}` : s === "wfrc" ? "WFRC progress measures" : s === "tdm" ? "WFRC travel model, RTP 2023" : s === "tax" ? "Tax Commission" : s === "wcv" ? "Wasatch Choice" : "2023 RTP").join(" and ");
}
function moeOf(k, a) {
  const x = X[k]; if (!x || !x.cv) return null; const v = x.v(a), cv = x.cv(a);
  return v == null || cv == null ? null : 1.645 * cv * Math.abs(v);
}
function fmtMoe(k, m) { if (m == null) return ""; const r = m === 0 ? 0 : +m.toPrecision(2); let t = X[k].fmt(r).replace(/^[+−-]/, ""); if (/%$/.test(t)) t = t.replace("%", " pts"); return "±" + t; }
const geoName = a => isPlace(a) ? `${a.name}${a.kind === "CDP" ? " CDP" : a.kind === "Town" ? " town" : a.kind === "Metro township" ? " metro township" : " city"}, Utah` : a.kind === "County" ? `${a.name}, Utah` : a.name;
function citation(k, a) {
  const p = PROV[k], parts = [];
  p.src.forEach(s => {
    if (s === "acs") parts.push(`U.S. Census Bureau, American Community Survey 5-Year Estimates, 2020–2024, Table${(p.t || []).length > 1 ? "s" : ""} ${(p.t || []).map(t => `${t} (${ACS_T[t][0]})`).join("; ")}`);
    if (s === "pep") parts.push("U.S. Census Bureau, Population Estimates Program, Vintage 2024 (sub-est2024 and co-est2024 files) and Vintage 2019");
    if (s === "lodes") parts.push(`U.S. Census Bureau, LEHD Origin-Destination Employment Statistics (LODES8), Utah ${(p.lodes || []).map(x => x.toUpperCase()).join(" and ")} files, JT00`);
    if (s === "wfrc") parts.push(`Wasatch Front Regional Council, regional progress measures, fields ${(p.fields || []).join(", ")}`);
    if (s === "tax") parts.push("Utah State Tax Commission, taxable sales by city, via Wasatch Front Regional Council");
    if (s === "wcv") parts.push("Wasatch Front Regional Council, Wasatch Choice centers and regional land uses");
    if (s === "rtp") parts.push("Wasatch Front Regional Council, 2023–2050 Regional Transportation Plan projects");
    if (s === "tdm") parts.push(`Wasatch Front Regional Council, travel demand model city-area projections for the 2023 RTP (release 9.0.0)${(p.fields || []).length ? ", " + p.fields.join(", ") : ""}`);
  });
  return `${pTitle(k)}, ${geoName(a)}. ${parts.join(". ")}. Calculation: ${p.calc}. Retrieved November 2026.`;
}
function benchNote(a) {
  const R = A("aog-wfrc");
  return `Region figures cover Davis, Morgan, Salt Lake, Tooele and Weber counties${R ? "" : ""}. ACS counts for the region are the sum of the counties' published values, with margins combined as the root sum of squares; regional medians are interpolated by WFRC from the summed brackets, so they are WFRC estimates rather than Census figures.`;
}

/* the source sheet */
let srcOpen = null, srcReturn = null;
function openSource(k, from) {
  if (k === "index") return openIndex(from);
  const a = A(S.place), p = PROV[k]; if (!p) return;
  if (!srcOpen) srcReturn = from || document.activeElement; srcOpen = k;
  const x = X[k], v = x ? x.v(a) : null, moe = moeOf(k, a), cv = x && x.cv ? x.cv(a) : null;
  const rows = [];
  if (x) {
    const cty = a.county ? A(a.county) : null, R = A("aog-wfrc");
    rows.push([a.name, v == null ? whyX(k, a) : x.fmt(v), fmtMoe(k, moe)]);
    if (cty) { const cv_ = x.v(cty), cm = moeOf(k, cty); rows.push([cty.name, cv_ == null ? "–" : x.fmt(cv_), fmtMoe(k, cm)]); }
    const rv = x.v(R); rows.push(["WFRC region", rv == null ? "–" : x.fmt(rv), ""]);
    S.peers.forEach(id => { const b = A(id), pv = x.v(b), pm = moeOf(k, b); rows.push([b.name, pv == null ? "–" : x.fmt(pv), fmtMoe(k, pm)]); });
  }
  const sh = $("#srcsheet");
  sh.innerHTML = `<div class="ss-in" role="dialog" aria-modal="false" aria-labelledby="ss-h">
    <button type="button" class="ss-back" data-src="index">All sources for ${esc(a.name)}</button>
    <header class="ss-head"><div><p class="ss-k">Source for</p><h2 id="ss-h">${esc(pTitle(k))}</h2>${x ? `<p class="ss-u">${esc(x.unit)}</p>` : ""}</div><button type="button" class="ss-x" id="ss-close" aria-label="Close source">×</button></header>
    ${rows.length ? `<table class="ss-t"><thead><tr><th scope="col">Area</th><th scope="col">Value</th><th scope="col">90% margin</th></tr></thead><tbody>${rows.map((r, i) => `<tr${i ? "" : ' class="me"'}><td>${esc(r[0])}</td><td class="n">${esc(r[1])}</td><td class="n">${esc(r[2])}</td></tr>`).join("")}</tbody></table>
      ${cv != null ? `<p class="ss-note">${cv > 0.3 ? "<b>Low reliability.</b> " : ""}Coefficient of variation ${(cv * 100).toFixed(1)}%. Margins shown here are rebuilt from a rounded coefficient of variation${p.calc.includes("÷") ? " (for shares, from the numerator's margin, in percentage points)" : ""}, so they are approximate; the linked table carries the published margin.</p>` : ""}` : ""}
    <section><h3>Dataset</h3>${p.src.map(s => `<p>${esc(DS[s])}${s === "acs" && p.years ? `, ${esc(p.years)}` : ""}.</p>`).join("")}</section>
    ${(p.t || []).length ? `<section><h3>Table${p.t.length > 1 ? "s" : ""}</h3>${p.t.map(t => `<div class="ss-tab"><b>${t}</b><span>${esc(ACS_T[t][0])}</span><span class="ss-uv">Universe: ${esc(ACS_T[t][1])}</span></div>`).join("")}</section>` : ""}
    ${(p.fields || []).length ? `<section><h3>Fields</h3><p class="ss-code">${p.fields.map(esc).join("<br>")}</p></section>` : ""}
    ${(p.lodes || []).length ? `<section><h3>Files and variables</h3><p class="ss-code">${p.lodes.map(f => f === "od" ? "ut_od_main_JT00_2023, ut_od_aux_JT00_2023: S000" : `ut_${f}_S000_JT00_year: ${k === "c:sectors" ? "C000, CNS01–CNS20" : "C000"}`).join("<br>")}</p></section>` : ""}
    <section><h3>Calculation</h3><p class="ss-code">${esc(p.calc)}</p>${p.note ? `<p class="ss-note">${esc(p.note)}</p>` : ""}${p.chg ? `<p class="ss-note">${esc(p.chg)}</p>` : ""}</section>
    ${x ? `<section><h3>Comparison values</h3><p class="ss-note">${esc(benchNote(a))}</p></section>` : ""}
    <section><h3>Open the source</h3>${links(k, a).length ? `<ul class="ss-links">${links(k, a).map(([l, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a></li>`).join("")}</ul>` : `<p class="ss-note">No direct link for this area: WFRC builds the region's values from the county files above.</p>`}</section>
    <section><h3>Citation</h3><p class="ss-cite" id="ss-cite">${esc(citation(k, a))}</p><button type="button" class="btn" id="ss-copy">Copy citation</button> <span class="ss-msg" id="ss-msg" role="status"></span></section>
  </div>`;
  sh.hidden = false; requestAnimationFrame(() => sh.classList.add("on"));
  $("#ss-close").focus();
}
function closeSource() { const sh = $("#srcsheet"); if (!sh || sh.hidden) return; sh.classList.remove("on"); sh.hidden = true; srcOpen = null; if (srcReturn && srcReturn.isConnected) srcReturn.focus(); }
async function copyText(text, msgEl, ok) {
  let done = false;
  try { await navigator.clipboard.writeText(text); done = true; } catch (e) {
    try { const ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); done = document.execCommand("copy"); ta.remove(); } catch (e2) {}
  }
  if (msgEl) msgEl.textContent = done ? ok : "Copying is blocked here. Select the text and copy it.";
}

/* the source index: every figure for this place, then each chart */
const CHART_KEYS = ["c:pop", "c:growIdx", "c:plan", "c:idx", "c:htype", "c:jobs", "c:sectors", "c:commute", "c:ato", "c:mode", "c:pyramid", "c:race"];
function openIndex(from) {
  const a = A(S.place); if (!srcOpen) srcReturn = from || document.activeElement; srcOpen = "index";
  const sh = $("#srcsheet");
  sh.innerHTML = `<div class="ss-in" role="dialog" aria-modal="false" aria-labelledby="ss-h">
    <header class="ss-head"><div><p class="ss-k">Every figure, its table and its calculation</p><h2 id="ss-h">Sources for ${esc(a.name)}</h2></div><button type="button" class="ss-x" id="ss-close" aria-label="Close sources">×</button></header>
    <div class="sp-acts"><button type="button" class="btn" id="copy-csv">Copy as CSV</button><button type="button" class="btn" id="copy-cites">Copy all citations</button><span class="ss-msg" id="sp-msg" role="status"></span></div>
    ${GROUPS.map(g => `<section><h3>${esc(g)}</h3><div class="ix">${ROWS[g].map(k => { const x = X[k], v = x.v(a), m = moeOf(k, a); return `<button type="button" class="ix-r" data-src="${k}"><span class="ix-l">${esc(x.label)}</span><span class="ix-v">${v == null ? "–" : esc(x.fmt(v))}${m != null ? ` <small>${esc(fmtMoe(k, m))}</small>` : ""}</span><span class="ix-s">${esc(srcShort(k))}</span></button>`; }).join("")}</div></section>`).join("")}
    <section><h3>Charts</h3><div class="ix">${CHART_KEYS.map(k => `<button type="button" class="ix-r" data-src="${k}"><span class="ix-l">${esc(pTitle(k))}</span><span class="ix-v"></span><span class="ix-s">${esc(srcShort(k))}</span></button>`).join("")}</div></section>
  </div>`;
  sh.hidden = false; requestAnimationFrame(() => sh.classList.add("on"));
  $("#ss-close").focus();
}
function csvFor(a) {
  const q = s => `"${String(s ?? "").replace(/"/g, '""')}"`;
  const lines = [["topic", "measure", "unit", "value", "moe_90", "source", "tables_or_fields", "calculation"].join(",")];
  GROUPS.forEach(g => ROWS[g].forEach(k => { const x = X[k], v = x.v(a), m = moeOf(k, a), p = PROV[k]; lines.push([g, x.label, x.unit, v == null ? "" : +v.toFixed(4), m == null ? "" : +m.toFixed(4), DS[p.src[0]], (p.t || p.fields || p.lodes || []).join(" "), p.calc].map(q).join(",")); }));
  return lines.join("\n");
}


/* ---------- v11 charts: comparisons, alternatives, all drawn in SVG so they export ---------- */
const AREAS_FOR = a => benchSeries(a);
const lblOf = d => d.k === "cty" ? short(d.b) : d.k === "reg" ? "Region" : d.n;
function lineChart2(a, w, h, el, ser, { x0, x1, yfmt, tipfmt, label, ylo, refY, xt }) {
  ser = ser.filter(s => s.pts.length > 1);
  if (!ser.length) return null;
  const m = { l: 46, r: 124, t: 12, b: 24 }, sx = d3.scaleLinear().domain([x0, x1]).range([m.l, w - m.r]);
  const all = ser.flatMap(s => s.pts.map(p => p[1]));
  const sy = d3.scaleLinear().domain([ylo != null ? Math.min(ylo, d3.min(all)) : d3.min(all) * 0.92, d3.max(all) * 1.04]).nice(4).range([h - m.b, m.t]), ln = d3.line().x(d => sx(d[0])).y(d => sy(d[1]));
  let s = svgOpen(w, h, label);
  sy.ticks(4).forEach(t => s += `<line class="gl-line" x1="${m.l}" x2="${w - m.r}" y1="${sy(t)}" y2="${sy(t)}"/><text class="tx" x="${m.l - 6}" y="${sy(t) + 4}" text-anchor="end">${esc(yfmt(t))}</text>`);
  (xt || [x0, Math.round((x0 + x1) / 2), x1]).forEach(y => s += `<text class="tx" x="${sx(y)}" y="${h - 6}" text-anchor="middle">${y}</text>`);
  if (refY != null) s += `<line class="refl" x1="${m.l}" x2="${w - m.r}" y1="${sy(refY)}" y2="${sy(refY)}"/>`;
  ser.slice().reverse().forEach(d => s += `<path d="${ln(d.pts)}" class="draw" pathLength="1" style="fill:none;stroke:${d.c};stroke-width:${d.me ? 3 : 1.8};stroke-linejoin:round"/>`);
  const last = d => d.pts[d.pts.length - 1];
  ser.forEach(d => { if (d.me) s += `<circle cx="${sx(last(d)[0])}" cy="${sy(last(d)[1])}" r="4" style="fill:${d.c}"/>`; });
  endLabels(ser.map(d => ({ d, y: sy(last(d)[1]) })), 14).forEach(({ d, y }) => s += `<text class="tx" x="${w - m.r + 8}" y="${y + 4}"><tspan style="font-weight:800;fill:var(--ink)">${esc(yfmt(last(d)[1]))}</tspan> <tspan style="fill:${d.me ? "var(--accent-ink)" : "var(--ink-2)"}">${esc(d.n)}</tspan></text>`);
  if (el) el._hv = { sx, sy, top: m.t, bot: h - m.b, x0, x1, fmt: tipfmt || yfmt, label: y => `${y}`, series: ser.map(d => ({ n: d.n, c: d.c, pts: d.pts })) };
  return s + "</svg>";
}
CH.afford = function (a, w, h, el) {
  const ser = AREAS_FOR(a).map(d => { const sr = (d.b.acs && d.b.acs.series) || {}, v = sr.val || {}, i = sr.inc || {}; return { n: lblOf(d), c: BENCH_COL[d.k], me: d.k === "me", pts: d3.range(2010, 2025).filter(y => v[y] && i[y]).map(y => [y, v[y] / i[y]]) }; });
  return lineChart2(a, w, h, el, ser, { x0: 2010, x1: 2024, yfmt: v => v.toFixed(1), label: "Years of income to buy the median home", ylo: 0, xt: [2010, 2017, 2024] }) || `<p class="empty">No price series published for ${esc(a.name)}.</p>`;
};
CH.tax = function (a, w, h, el) {
  if (!a.tax) return `<p class="empty">${esc(whyX("tax", a))}. The Tax Commission reports taxable sales by city; WFRC's table covers 43 areas.</p>`;
  const real = b => b.tax && b.pop ? Object.entries(b.tax).map(([y, v]) => { const p = b.pop[Math.min(+y, 2024)]; return p && CPI[+y] ? [+y, v / p * CPI[2024] / CPI[+y]] : null; }).filter(Boolean) : [];
  const ser = AREAS_FOR(a).map(d => ({ n: lblOf(d), c: BENCH_COL[d.k], me: d.k === "me", pts: real(d.b) }));
  return lineChart2(a, w, h, el, ser, { x0: 2014, x1: 2025, yfmt: v => "$" + fK(v), tipfmt: fUsd, label: "Taxable sales per resident, 2024 dollars", ylo: 0, xt: [2014, 2019, 2025] });
};
/* ordered categories: 100% stacked bars, one per area, on the lake ramp */
function stack100(a, w, h, el, key, label) {
  const rows = AREAS_FOR(a).filter(d => d.b.acs && d.b.acs[key]).map(d => ({ n: lblOf(d), me: d.k === "me", vals: d.b.acs[key].map(x => x[1]) }));
  if (!rows.length) return `<p class="empty">Not published.</p>`;
  const cats = a.acs[key].map(x => x[0]), nC = cats.length, col = i => `var(--seq-${2 + Math.round(i * 5 / Math.max(1, nC - 1))})`, ink = i => 2 + Math.round(i * 5 / Math.max(1, nC - 1)) >= 5 ? "var(--panel)" : "var(--ink)";
  const SH = { "Single-family detached": "Single-family", "Townhome or attached": "Attached", "2 to 4 units": "2–4", "5 to 19 units": "5–19", "20 or more units": "20+", "Mobile home or other": "Mobile, other" };
  let s = svgOpen(w, h, label), lx = 0, ly = 11;
  cats.forEach((c, i) => { const t = SH[c] || c, tw = 22 + t.length * 6.2; if (lx + tw > w) { lx = 0; ly += 15; } s += `<rect x="${lx}" y="${ly - 8}" width="10" height="9" rx="2" style="fill:${col(i)}"/><text class="tx" x="${lx + 14}" y="${ly}" style="font-size:11px">${esc(t)}</text>`; lx += tw; });
  const top = ly + 9, lw = Math.min(110, w * 0.24), bw = w - lw - 4, rh = Math.max(11, Math.min(34, (h - top) / rows.length)), bh = Math.max(7, rh - 5);
  rows.forEach((r, j) => {
    const y = top + j * rh, tot = d3.sum(r.vals) || 100; let x = lw;
    s += `<text class="tx" x="${lw - 8}" y="${y + bh / 2 + 4}" text-anchor="end" style="${r.me ? "font-weight:800;fill:var(--ink)" : ""}">${esc(r.n)}</text>`;
    r.vals.forEach((v, i) => { const sw = bw * v / tot; s += `<rect class="gxr" x="${x}" y="${y}" width="${Math.max(0, sw - 1.5)}" height="${bh}" style="fill:${col(i)}" data-tip="<b>${esc(r.n)}</b><br>${esc(cats[i])} ${fP(v)}"/>`; if (sw > 30 && bh >= 12) s += `<text class="tx" x="${x + sw / 2}" y="${y + bh / 2 + 4}" text-anchor="middle" style="fill:${ink(i)};font-weight:600;pointer-events:none">${Math.round(v)}%</text>`; x += sw; });
    if (r.me) s += `<rect x="${lw - 3}" y="${y - 2}" width="3" height="${bh + 4}" style="fill:var(--accent)"/>`;
  });
  if (el) el._csv = { head: ["Area", ...cats], rows: rows.map(r => [r.n, ...r.vals.map(v => v.toFixed(2))]) };
  return s + "</svg>";
}
CH.htype = (a, w, h, el) => stack100(a, w, h, el, "htype", "Types of homes");
CH.built = (a, w, h, el) => stack100(a, w, h, el, "built", "Age of homes");
/* unordered categories: bars for the place, marks for the county, region and compared places */
function catBars(a, w, h, el, label, cats, getter, fmt = v => fP(v, 0)) {
  const areas = AREAS_FOR(a), rows = cats.map((c, i) => ({ c, v: getter(a, i, c), marks: areas.filter(d => d.k !== "me").map(d => ({ k: d.k, n: lblOf(d), v: getter(d.b, i, c) })) })).filter(r => r.v != null);
  if (!rows.length) return `<p class="empty">Not published for ${esc(a.name)}.</p>`;
  const lw = Math.min(170, w * 0.4), vw = 48, x0 = lw + 8, x1 = w - vw, mx = d3.max(rows, r => Math.max(r.v, ...r.marks.map(m => m.v || 0))) || 1, sx = v => x0 + (x1 - x0) * v / mx;
  const rh = Math.max(15, Math.min(32, (h - 4) / rows.length)), bh = Math.max(6, Math.min(14, rh - 7));
  let s = svgOpen(w, h, label);
  rows.forEach((r, j) => {
    const y = 3 + j * rh, cy = y + rh / 2;
    s += `<text class="tx" x="${lw}" y="${cy + 4}" text-anchor="end" style="fill:var(--ink-2)">${esc(r.c.length > 28 ? r.c.slice(0, 27) + "…" : r.c)}</text><rect x="${x0}" y="${cy - bh / 2}" width="${x1 - x0}" height="${bh}" rx="2" style="fill:var(--bg-2)"/><rect class="gxr" x="${x0}" y="${cy - bh / 2}" width="${Math.max(1, sx(r.v) - x0)}" height="${bh}" rx="2" style="fill:var(--seq-5)"/>`;
    r.marks.forEach(m => { if (m.v == null) return; const x = sx(m.v); if (m.k === "cty") s += `<path d="M${x},${cy - bh / 2 - 3}l4,${bh / 2 + 3}-4,${bh / 2 + 3}-4,-${bh / 2 + 3}z" style="fill:var(--ink)"/>`; else if (m.k === "reg") s += `<line x1="${x}" x2="${x}" y1="${cy - bh / 2 - 3}" y2="${cy + bh / 2 + 3}" style="stroke:var(--ink);stroke-width:2"/>`; else s += `<circle cx="${x}" cy="${cy}" r="4.5" style="fill:none;stroke:${BENCH_COL[m.k]};stroke-width:2"/>`; });
    s += `<text class="tx" x="${w}" y="${cy + 4}" text-anchor="end" style="font-weight:800;fill:var(--ink)">${esc(fmt(r.v))}</text>`;
    s += `<rect x="0" y="${y}" width="${w}" height="${rh}" style="fill:transparent" data-tip="<b>${esc(r.c)}</b><br>${esc(a.name)} ${esc(fmt(r.v))}${r.marks.filter(m => m.v != null).map(m => `<br>${esc(m.n)} ${esc(fmt(m.v))}`).join("")}"/>`;
  });
  if (el) el._csv = { head: ["Category", a.name, ...rows[0].marks.map(m => m.n)], rows: rows.map(r => [r.c, r.v.toFixed(2), ...r.marks.map(m => m.v == null ? "" : m.v.toFixed(2))]) };
  return s + "</svg>";
}
const acsShare = key => (b, i) => b && b.acs && b.acs[key] && b.acs[key][i] ? b.acs[key][i][1] : null;
CH.mode = (a, w, h, el) => catBars(a, w, h, el, "How residents get to work", (a.acs.mode || []).map(x => x[0]), acsShare("mode"), v => fP(v, 1));
CH.race = (a, w, h, el) => catBars(a, w, h, el, "Race and ethnicity", (a.acs.race || []).map(x => x[0]), acsShare("race"), v => fP(v, 1));
CH.hhtype = (a, w, h, el) => catBars(a, w, h, el, "Household types", (a.acs.hhtype || []).map(x => x[0]), acsShare("hhtype"), v => fP(v, 1));
CH.sectors = (a, w, h, el) => {
  if (!a.sectors) return `<p class="empty">No job counts published for ${esc(a.name)}.</p>`;
  const sh = (b, i, c) => { if (!b || !b.sectors) return null; const t = d3.sum(Object.values(b.sectors)); return t ? 100 * (b.sectors[c] || 0) / t : null; };
  const tot = d3.sum(Object.values(a.sectors)) || 1, cats = Object.entries(a.sectors).filter(([k]) => k !== "Other").sort((p, q) => q[1] - p[1]).slice(0, 8).map(([k]) => k);
  return catBars(a, w, h, el, "Jobs by sector, 2023", cats, sh);
};
CH.commute = function (a, w, h, el) {
  const c = a.commute; if (!c) return `<p class="empty">No commute flows published for ${esc(a.name)}.</p>`;
  const parts = [["Commute in", c.inC, "var(--seq-4)", "var(--ink)"], ["Live and work here", c.live, "var(--accent)", "var(--on-accent)"], ["Commute out", c.outC, "var(--seq-6)", "var(--panel)"]], tot = c.inC + c.live + c.outC;
  const bh = Math.max(12, Math.min(40, h - 84)), y = 34; let x = 0, s = svgOpen(w, h, "Who fills the jobs");
  parts.forEach(([l, v, col, ink], i) => { const sw = w * v / tot, last = i === parts.length - 1, tx = last ? w - 2 : x + 2, an = last ? "end" : "start"; s += `<text class="tx" x="${tx}" y="12" text-anchor="${an}" style="font-weight:800;fill:var(--ink);font-size:14px">${fInt(v)}</text><text class="tx" x="${tx}" y="27" text-anchor="${an}">${esc(l)}</text><rect class="gxr" x="${x}" y="${y}" width="${Math.max(1, sw - 2)}" height="${bh}" style="fill:${col}" data-tip="<b>${fInt(v)}</b> ${esc(l.toLowerCase())}"/>`; x += sw; });
  s += `<line x1="0" x2="${w * (c.inC + c.live) / tot - 2}" y1="${y + bh + 8}" y2="${y + bh + 8}" style="stroke:var(--ink-2);stroke-width:1.5"/><text class="tx" x="0" y="${y + bh + 22}">Jobs here ${fInt(c.inC + c.live)}</text>`;
  s += `<line x1="${w * c.inC / tot}" x2="${w}" y1="${y + bh + 30}" y2="${y + bh + 30}" style="stroke:var(--ink-2);stroke-width:1.5"/><text class="tx" x="${w}" y="${y + bh + 44}" text-anchor="end">Working residents ${fInt(c.live + c.outC)}</text>`;
  if (el) el._csv = { head: ["Flow", "Workers, 2023"], rows: parts.map(p => [p[0], p[1]]) };
  return s + "</svg>";
};
CH.plan = function (a, w, h, el) {
  const pl = a.plan; if (!pl || !pl.ctrLand || !Object.keys(pl.ctrLand).length) return `<p class="empty">No Wasatch Choice centers or districts inside ${esc(a.name)}.</p>`;
  const land = Object.entries(pl.ctrLand).sort((p, q) => q[1] - p[1]), out = Math.max(0, 100 - d3.sum(land, d => d[1])), col = ctrCol;
  const items = [...land, ["Outside centers and districts", out]], bh = 26; let x = 0, s = svgOpen(w, h, "Land in Wasatch Choice centers");
  items.forEach(([t, v], i) => { const sw = w * v / 100; s += `<rect class="gxr" x="${x}" y="0" width="${Math.max(0, sw - 1.5)}" height="${bh}" style="fill:${i === items.length - 1 ? "var(--bg-2)" : col(t)}" data-tip="<b>${fP(v)}</b> ${esc(t)}"/>`; x += sw; });
  let lx = 0, ly = bh + 18; land.forEach(([t, v]) => { const lab = `${t} ${fP(v, 1)}`, tw = 20 + lab.length * 6.3; if (lx + tw > w) { lx = 0; ly += 17; } s += `<rect x="${lx}" y="${ly - 9}" width="11" height="10" rx="2" style="fill:${col(t)}"/><text class="tx" x="${lx + 15}" y="${ly}">${esc(lab)}</text>`; lx += tw; });
  const modes = d3.rollups(pl.rtp || [], v => d3.sum(v, d => d.n), d => d.mode);
  if (modes.length) s += `<text class="tx" x="0" y="${ly + 22}" style="fill:var(--ink-2)">2023 RTP projects here:</text><text class="tx" x="0" y="${ly + 37}" style="fill:var(--ink-2)">${modes.map(([m, n]) => `${n} ${esc(m.toLowerCase())}`).join(", ")}</text>`;
  if (el) el._csv = { head: ["Type", "Share of land (%)"], rows: items.map(([t, v]) => [t, v.toFixed(2)]) };
  return s + "</svg>";
};
Object.assign(CAP, {
  afford: () => "Median home value ÷ median household income for each 5-year ACS release. Dollars cancel, so no inflation adjustment is needed.",
  tax: () => "Taxable sales at businesses here per resident, fiscal years, in 2024 dollars (CPI-U). Sales, not tax revenue.",
  htype: () => "Share of housing units, 2020–24, from detached homes to mobile homes.",
  built: () => "Share of housing units by the decade they were built, 2020–24.",
  mode: a => `Share of workers, 2020–24. Bars: ${esc(a.name)}. Marks: county, region and compared places.`,
  race: () => "Share of residents, 2020–24. Hispanic or Latino residents may be of any race.",
  hhtype: () => "Share of households, 2020–24.",
  sectors: a => `Share of primary jobs located here, 2023. Bars: ${esc(a.name)}. Marks: county, region and compared places.`,
  commute: () => "Primary jobs, 2023. Jobs here are commute in plus live and work here.",
  plan: () => "Share of land inside the boundary.",
});
Object.assign(PROV, {
  "c:afford": { title: "Years of income to buy the median home", src: ["acs"], t: ["B25077", "B19013"], years: "2010–2014 to 2020–2024, one 5-year release per year", calc: "B25077_001E ÷ B19013_001E for each release and each area" },
  "c:tax": { title: "Taxable sales per resident", src: ["tax", "pep"], fields: ["City", "v (sales, dollars)", "fiscal year"], calc: "Sum of taxable sales for the fiscal year ÷ POPESTIMATE (2024 for FY2025) × CPI-U 2024 ÷ CPI-U of that year" },
  "c:built": { title: "Age of homes", src: ["acs"], t: ["B25034"], calc: "B25034_009E–_011E (before 1960), _007E–_008E (1960s–70s), _005E–_006E (1980s–90s), _004E (2000s), _003E (2010s), _002E (2020 or later), each ÷ B25034_001E" },
  "c:hhtype": { title: "Household types", src: ["acs"], t: ["B11012"], calc: "B11012_002E (married), _005E (cohabiting), _009E + _014E (living alone), _010E + _015E (single parent), _011E + _012E + _016E + _017E (other), each ÷ B11012_001E" },
});
CHART_KEYS.push("c:afford", "c:tax", "c:built", "c:hhtype");

/* History then projection, each as published: a solid line for the estimates and a dashed one for WFRC's projection, with no splice
   where they meet (WFRC's city areas and base data differ a little from the Census place). */
const HP = {
  pop: { hist: a => acsSer(a, "pop"), histName: "ACS estimate", unit: "Residents", x0: 2010, label: "Residents, 2010 to 2050" },
  hh: { hist: a => acsSer(a, "hh"), histName: "ACS estimate", unit: "Households", x0: 2010, label: "Households, 2010 to 2050" },
  emp: { hist: a => a.jobs || {}, histName: "LEHD jobs", unit: "Jobs", x0: 2013, label: "Jobs, 2013 to 2050" },
};
function histProj(a, w, h, el, key) {
  const c = HP[key], H_ = Object.entries(c.hist(a)).map(([y, v]) => [+y, +v]).filter(d => d[1] > 0 && d[0] >= c.x0 && d[0] <= 2024).sort((p, q) => p[0] - q[0]);
  const P_ = Object.entries(tdmSer(a, key)).map(([y, v]) => [+y, +v]).filter(d => d[1] > 0 && d[0] >= 2024).sort((p, q) => p[0] - q[0]);
  if (H_.length < 2 && P_.length < 2) return `<p class="empty">No ${c.unit.toLowerCase()} series is published for ${esc(a.name)}.</p>`;
  const m = { l: 52, r: 64, t: 16, b: 26 }, sx = d3.scaleLinear().domain([c.x0, 2050]).range([m.l, w - m.r]);
  const sy = d3.scaleLinear().domain([0, d3.max([...H_, ...P_], d => d[1]) * 1.1]).nice(4).range([h - m.b, m.t]), ln = d3.line().x(d => sx(d[0])).y(d => sy(d[1])), ar = d3.area().x(d => sx(d[0])).y0(sy(0)).y1(d => sy(d[1]));
  let s = svgOpen(w, h, `${c.label}, ${a.name}`);
  s += `<rect x="${sx(2024)}" y="${m.t}" width="${sx(2050) - sx(2024)}" height="${h - m.b - m.t}" class="proj-bg"/><text class="tx" x="${sx(2024) + 8}" y="${m.t + 14}">WFRC projection</text>`;
  sy.ticks(4).forEach(v => s += `<line class="gl-line" x1="${m.l}" x2="${w - m.r}" y1="${sy(v)}" y2="${sy(v)}"/><text class="tx" x="${m.l - 8}" y="${sy(v) + 4}" text-anchor="end">${fK(v)}</text>`);
  [c.x0, 2024, 2050].forEach(y => s += `<text class="tx" x="${sx(y)}" y="${h - 6}" text-anchor="middle">${y}</text>`);
  if (H_.length > 1) s += `<path d="${ar(H_)}" class="area-me"/><path d="${ln(H_)}" class="ln-me draw" pathLength="1"/>`;
  if (P_.length > 1) s += `<path d="${ar(P_)}" class="area-me proj"/><path d="${ln(P_)}" class="ln-me" style="stroke-dasharray:6 5"/>`;
  const marks = [H_[0], H_[H_.length - 1], P_[P_.length - 1]].filter(Boolean);
  marks.forEach((p, i) => { const last = p === P_[P_.length - 1]; s += `<circle cx="${sx(p[0])}" cy="${sy(p[1])}" r="4.5" class="c-me-f"/><text class="tx big" x="${sx(p[0]) + (last ? 8 : 0)}" y="${sy(p[1]) - 12}" text-anchor="${last ? "start" : "middle"}">${fK(p[1])}</text>`; });
  if (el) el._hv = { sx, sy, top: m.t, bot: h - m.b, x0: c.x0, x1: 2050, fmt: fInt, label: y => `${y}`, series: [{ n: c.histName, c: "var(--accent)", pts: H_ }, { n: "WFRC projection", c: "var(--ink-2)", pts: P_ }] };
  return s + "</svg>";
}
CH.tdmhh = (a, w, h, el) => histProj(a, w, h, el, "hh");
CH.tdmemp = (a, w, h, el) => histProj(a, w, h, el, "emp");
CH.proj = (a, w, h, el) => {
  const g = { Residents: b => tdmG(b, "pop"), Households: b => tdmG(b, "hh"), Jobs: b => tdmG(b, "emp") };
  return catBars(a, w, h, el, "Projected growth, 2024 to 2050", Object.keys(g), (b, i, c) => g[c](b), v => fS(v, 0));
};
Object.assign(CAP, {
  tdmhh: () => "Households. Solid: ACS 5-year estimates (occupied units). Dashed: WFRC travel-model projections (RTP 2023), shown as published.",
  tdmemp: () => "Jobs located here. Solid: LEHD LODES primary jobs (ACS does not count jobs by workplace). Dashed: WFRC travel-model projections of all jobs, including the self-employed, so they run higher.",
  proj: a => `Growth from 2024 to 2050, WFRC travel-model projections (RTP 2023). Bars: ${esc(a.name)}. Marks: county, region and compared places.`,
});
CHART_KEYS.push("c:tdmhh", "c:tdmemp", "c:proj");

CH.stock = function (a, w, h, el) {
  const s_ = acs(a), units = s_.units, hh = s_.hh; if (!units || !hh) return `<p class="empty">Not published for ${esc(a.name)}.</p>`;
  const own = est(s_.own) != null ? Math.round(hh * est(s_.own) / 100) : null, SHT = { "Single-family detached": "Single-family", "Townhome or attached": "Attached", "2 to 4 units": "2 to 4 units", "5 to 19 units": "5 to 19 units", "20 or more units": "20+ units", "Mobile home or other": "Mobile, other" }, ty = (a.acs.htype || []).map(([l, v]) => [SHT[l] || l, Math.round(units * v / 100)]);
  const groups = [["Occupancy", [["Housing units", units], ["Occupied", hh], ["Vacant", units - hh]]], ["Tenure", own != null ? [["Owners", own], ["Renters", hh - own]] : []], ["Type of structure", ty], ["Year built", (a.acs.built || []).map(([l, v]) => [l, Math.round(units * v / 100)])]].filter(g => g[1].length);
  const n = groups.reduce((t, g) => t + g[1].length + 0.8, 0), rh = Math.max(11, Math.min(24, (h - 4) / n)), bh = Math.max(5, Math.min(12, rh - 5)), lw = Math.min(120, w * 0.36), vw = 62, x0 = lw + 8, x1 = w - vw, sx = v => x0 + (x1 - x0) * v / units;
  let s = svgOpen(w, h, "Housing stock"), y = 2; const rows = [];
  groups.forEach(([g, items]) => {
    s += `<text class="tx" x="0" y="${y + rh * 0.62}" style="font-weight:800;fill:var(--ink)">${esc(g)}</text>`; y += rh * 0.8;
    items.forEach(([l, v]) => { const cy = y + rh / 2; s += `<text class="tx" x="${lw}" y="${cy + 4}" text-anchor="end" style="fill:var(--ink-2)">${esc(l)}</text><rect x="${x0}" y="${cy - bh / 2}" width="${x1 - x0}" height="${bh}" rx="2" style="fill:var(--bg-2)"/><rect class="gxr" x="${x0}" y="${cy - bh / 2}" width="${Math.max(1, sx(v) - x0)}" height="${bh}" rx="2" style="fill:var(--seq-5)"/><text class="tx" x="${w}" y="${cy + 4}" text-anchor="end" style="font-weight:800;fill:var(--ink)">${fInt(v)}</text>`; rows.push([g, l, v]); y += rh; });
  });
  if (el) el._csv = { head: ["Group", "Measure", a.name + " (count)"], rows };
  return s + "</svg>";
};
CAP.stock = () => "Counts, 2020–24. Tenure, structure-type and year-built counts are each share × the total, rounded. Bars share one scale: all housing units.";
PROV["c:stock"] = { title: "Housing stock", src: ["acs"], t: ["B25002", "B25003", "B25024", "B25034"], calc: "B25002_001E (units); B25003_001E (occupied = households); units − households (vacant); B25003_002E share × households (owner); B25024 shares × units (type); B25034 shares × units (year built)" };
CHART_KEYS.push("c:stock");

/* ---------- county economy: shown only when a county is selected ---------- */
const WFRC5 = ["49011", "49029", "49035", "49045", "49057"];
function qser(b, f) {
  if (b && b.id === "aog-wfrc") { const out = {}; for (let y = 2014; y <= 2025; y++) { const vs = WFRC5.map(c => A(c).qcew && A(c).qcew[`${f}_${y}`]); if (vs.every(v => v != null)) out[y] = d3.sum(vs); } return out; }
  const q = b && b.qcew; if (!q) return {}; const out = {}; for (let y = 2014; y <= 2025; y++) if (q[`${f}_${y}`] != null) out[y] = q[`${f}_${y}`]; return out;
}
function qpay(b) { const w_ = qser(b, "wages"), e = qser(b, "employment"), out = {}; Object.keys(w_).forEach(y => { if (e[y]) out[y] = w_[y] / e[y]; }); return Object.keys(out).length ? out : qser(b, "avg_annual_pay"); }
const toPts = o => Object.entries(o).map(([y, v]) => [+y, v]).sort((p, q) => p[0] - q[0]);
CH.qemp = (a, w, h, el) => lineChart2(a, w, h, el, [{ n: a.name, c: "var(--accent)", me: true, pts: toPts(qser(a, "employment")) }], { x0: 2014, x1: 2025, yfmt: fK, tipfmt: fInt, label: "Jobs covered by unemployment insurance", ylo: 0, xt: [2014, 2019, 2025] }) || `<p class="empty">No QCEW series.</p>`;
CH.qest = (a, w, h, el) => lineChart2(a, w, h, el, [{ n: a.name, c: "var(--accent)", me: true, pts: toPts(qser(a, "estabs")) }], { x0: 2014, x1: 2025, yfmt: fK, tipfmt: fInt, label: "Establishments", ylo: 0, xt: [2014, 2019, 2025] }) || `<p class="empty">No QCEW series.</p>`;
CH.qpay = (a, w, h, el) => {
  const ser = [{ b: a, k: "me", n: a.name }, { b: A("aog-wfrc"), k: "reg", n: "Region" }, ...S.peers.map((id, i) => ({ b: A(id), k: "p" + (i + 1), n: A(id).name }))].map(d => ({ n: d.n, c: BENCH_COL[d.k], me: d.k === "me", pts: toPts(qpay(d.b)) }));
  return lineChart2(a, w, h, el, ser, { x0: 2014, x1: 2025, yfmt: v => "$" + fK(v), tipfmt: fUsd, label: "Average annual pay", xt: [2014, 2019, 2025] }) || `<p class="empty">No QCEW series.</p>`;
};
CH.ctymx = function (a, w, h, el) {
  const e = qser(a, "employment"), es = qser(a, "estabs"), p = qpay(a), c = a.cty || {}, last = o => { const ks = Object.keys(o || {}).map(Number).filter(y => o[y] != null); return ks.length ? Math.max(...ks) : null; };
  const rows = [
    ["Jobs (QCEW annual average)", e, fInt, "BLS QCEW", "agglvl 70"],
    ["Establishments", es, fInt, "BLS QCEW", "agglvl 70"],
    ["Net new establishments", Object.fromEntries(Object.keys(es).map(Number).filter(y => es[y - 1] != null).map(y => [y, es[y] - es[y - 1]])), v => (v > 0 ? "+" : "") + fInt(v), "BLS QCEW", "agglvl 70"],
    ["Average annual pay", p, fUsd, "BLS QCEW", "agglvl 70"],
    ["Population 20 to 64", c.pop2064, fInt, "ACS 5-year", "S2301"],
    ["Labor force participation, 20 to 64", c.lfpr2064, v => fP(v), "ACS 5-year", "S2301"],
    ["Part-time share of workers", c.parttime, v => fP(v), "ACS 5-year", "S2303"],
    ["Gini index", c.gini, v => v.toFixed(3), "ACS 5-year", "B19083"],
  ].filter(r => r[1] && Object.keys(r[1]).length);
  const rh = Math.max(18, Math.min(30, (h - 4) / rows.length)), lw = Math.min(230, w * 0.48), sw = Math.max(60, w - lw - 96), x0 = lw + 8;
  let s = svgOpen(w, h, "County economic measures"); const csv = [];
  rows.forEach(([l, o, f, src, tid], i) => {
    const y = 2 + i * rh, cy = y + rh / 2, pts = toPts(o).filter(d => d[1] != null), ly = last(o);
    const sx = d3.scaleLinear().domain(d3.extent(pts, d => d[0])).range([x0, x0 + sw]), sy = d3.scaleLinear().domain(d3.extent(pts, d => d[1])).range([cy + rh * 0.3, cy - rh * 0.3]);
    s += `<text class="tx" x="0" y="${cy + 4}" style="fill:var(--ink-2)">${esc(l)}</text>`;
    if (pts.length > 1) s += `<path d="${d3.line().x(d => sx(d[0])).y(d => sy(d[1]))(pts)}" style="fill:none;stroke:var(--seq-5);stroke-width:1.6"/><circle cx="${sx(ly)}" cy="${sy(o[ly])}" r="2.8" style="fill:var(--accent)"/>`;
    s += `<text class="tx" x="${w}" y="${cy + 4}" text-anchor="end" style="font-weight:800;fill:var(--ink)">${esc(f(o[ly]))}</text><text class="tx" x="${x0 + sw + 6}" y="${cy + 4}">${ly}</text>`;
    s += `<rect x="0" y="${y}" width="${w}" height="${rh}" style="fill:transparent" data-tip="<b>${esc(l)}</b><br>${pts.map(d => `${d[0]}: ${esc(f(d[1]))}`).join("<br>")}<br><span class='dim'>${src}, ${tid}</span>"/>`;
    pts.forEach(d => csv.push([d[0], a.name.replace(" County", ""), l, +(+d[1]).toFixed(4), src, tid]));
  });
  if (el) el._csv = { head: ["Date", "County", "Label", "Value", "Source", "Table ID"], rows: csv };
  return s + "</svg>";
};
Object.assign(CAP, {
  qemp: () => "Annual average jobs covered by unemployment insurance, all ownerships. County level only.",
  qest: () => "Annual average number of establishments, all ownerships. County level only.",
  qpay: () => "Total wages ÷ annual average employment. The region sums Davis, Morgan, Salt Lake, Tooele and Weber.",
  ctymx: a => `${a.cty ? "" : "The ACS county measures (labor force ages 20 to 64, part-time work, Gini) load with the next data update. "}Hover a row for every year. The CSV uses the WFEDD workbook's columns: Date, County, Label, Value, Source, Table ID.`,
});
DS.qcew = "U.S. Bureau of Labor Statistics, Quarterly Census of Employment and Wages, county annual averages, all ownerships (aggregation level 70)";
Object.assign(PROV, {
  "c:qemp": { title: "Jobs (QCEW)", src: ["qcew"], calc: "Annual average employment, county total, all ownerships" },
  "c:qest": { title: "Establishments (QCEW)", src: ["qcew"], calc: "Annual average establishment count, county total, all ownerships" },
  "c:qpay": { title: "Average annual pay", src: ["qcew"], calc: "Total annual wages ÷ annual average employment; the region sums the five WFRC counties first" },
  "c:ctymx": { title: "County economic measures", src: ["qcew", "acs"], t: ["S2301", "S2303", "B19083"], calc: "QCEW: employment, establishments, the year-over-year change in establishments, wages ÷ employment. ACS: S2301_C01_021E (population 20–64), S2301_C02_021E (labor force participation 20–64), (S2303_C01_016E + S2303_C01_023E) ÷ (S2303_C01_009E + _016E + _023E) (part-time share), B19083_001E (Gini)" },
});
ACS_T.S2301 = ["Employment Status (subject table)", "Population 16 years and over"];
ACS_T.S2303 = ["Work Status in the Past 12 Months (subject table)", "Population 16 to 64 years"];
ACS_T.B19083 = ["Gini Index of Income Inequality", "Households"];
CHART_KEYS.push("c:qemp", "c:qest", "c:qpay", "c:ctymx");
const PAGES_COUNTY = {
  economy: { lead: [["Jobs (QCEW), 2014 to 2025", "qemp", "Jobs"], ["Establishments (QCEW)", "qest", "Establishments"], ["Average annual pay", "qpay", "Pay"], ["Taxable sales per resident", "tax", "Sales"]], side: [[["County economic measures", "ctymx"]], [["Jobs by sector, 2023", "sectors"]]] },
};

/* topic pages: a lead card and side cards, any of which may offer alternative charts */
const PAGES2 = {
  growth: { lead: [["Residents, 2010 to 2050", "pop", "Residents"], ["Households, 2010 to 2050", "tdmhh", "Households"], ["Jobs, 2013 to 2050", "tdmemp", "Jobs"]], side: [[["Projected growth, 2024 to 2050", "proj", "To 2050"], ["Growth since 2009–13", "growIdx", "Since 2013"]], [["Land in Wasatch Choice centers", "plan"]]] },
  housing: { lead: [["Have housing costs outpaced income?", "idx", "Costs vs income"], ["Years of income to buy the median home", "afford", "Years to buy"]], sides: { shares: [[["Types of homes", "htype"]], [["Age of homes", "built"]]], counts: [[["Housing stock", "stock"]]] }, sideLabels: { shares: "Shares", counts: "Counts" } },
  economy: { lead: [["Jobs and working residents", "jobs", "Jobs"], ["Taxable sales per resident", "tax", "Sales"]], side: [[["Jobs by sector, 2023", "sectors"]]] },
  access: { lead: [["Jobs reachable, now and with the RTP", "ato"]], side: [[["How residents get to work", "mode"]], [["Who fills the jobs", "commute"]]] },
  people: { lead: [["Age and sex", "pyramid"]], side: [[["Race and ethnicity", "race"]], [["Household types", "hhtype"]]] },
};
const DLI = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v8M4.5 7.5 8 11l3.5-3.5M3 13.5h10"/></svg>';
function card2(slot, options, a, cls = "", extra = "") {
  const key = S.alt[slot] && options.some(o => o[1] === S.alt[slot]) ? S.alt[slot] : options[0][1], title = options.find(o => o[1] === key)[0];
  const sw = `<span class="ctitle">${esc(title)}</span>` + extra + (options.length > 1 ? `<span class="alts" role="group" aria-label="Other views of this chart">${options.map(([t, k, sh]) => `<button type="button" data-alt="${slot}|${k}" aria-pressed="${k === key}" title="${esc(t)}">${esc(sh || t)}</button>`).join("")}</span>` : "");
  const cap = CAP[key] ? CAP[key](a) : "";
  return `<figure class="card ${cls}" data-key="${key}" data-title="${esc(title)}"><figcaption class="ct">${sw}<span class="cacts"><button type="button" class="xbtn" data-export="${key}" aria-haspopup="true" aria-label="Export ${esc(title)}">${DLI}</button>${info("c:" + key, title)}</span></figcaption><div class="chart" data-chart="${key}"></div>${cap ? `<p class="cap">${cap}</p>` : ""}</figure>`;
}
function topicPage2(a, t) {
  const p = (a.kind === "County" && PAGES_COUNTY[t]) || PAGES2[t];
  let side = p.side, extra = "";
  if (p.sides) { const ks = Object.keys(p.sides), mode = ks.includes(S.alt[t + ":sides"]) ? S.alt[t + ":sides"] : ks[0]; side = p.sides[mode];
    extra = `<span class="alts" role="group" aria-label="Shares or counts">${ks.map(k => `<button type="button" data-alt="${t}:sides|${k}" aria-pressed="${k === mode}">${esc(p.sideLabels[k])}</button>`).join("")}</span>`; }
  return `<div class="tp"><div class="tp-charts">${card2(t + ":lead", p.lead, a, "lead")}<div class="tp-side">${side.map((opts, i) => card2(t + ":side" + i, opts, a, "", i === 0 ? extra : "")).join("")}</div></div>
    <div class="tiles-wrap"><p class="thint">Click a measure to map all 90 places and see where ${esc(a.name)} sits.</p>
    <div class="tiles">${ROWS[TOPIC_GROUP[t]].map(k => tile(k, a)).join("")}</div></div></div>`;
}

/* exports: PNG, SVG and CSV of any chart, with its title, place and source */
let DLNS;
async function downloadsNs() { if (DLNS !== undefined) return DLNS; try { DLNS = window.claude && claude.use ? await claude.use("downloads") : null; } catch (e) { DLNS = null; } return DLNS; }
async function saveFile(filename, data, mime, msg) {
  const ns = await downloadsNs();
  if (ns) {
    try { await ns.save({ filename, data }); msg(`Saved ${filename}.`); }
    catch (e) { msg(e && e.code === "declined" ? "Not saved." : e && e.code === "rate_limited" ? "Another save is waiting. Try again in a moment." : "Saving files is not available in this view."); }
    return;
  }
  if (window.claude) { msg("Saving files is not available in this view."); return; }
  const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: mime })), l = document.createElement("a");
  l.href = url; l.download = filename; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); msg(`Downloaded ${filename}.`);
}
const RGB = {};
function toRgb(c) {
  if (!c || c === "none" || c === "transparent" || c.startsWith("url(")) return c;
  if (RGB[c]) return RGB[c];
  const cv = document.createElement("canvas"); cv.width = cv.height = 1; const x = cv.getContext("2d");
  x.clearRect(0, 0, 1, 1); x.fillStyle = c; x.fillRect(0, 0, 1, 1); const [r, g, b, al] = x.getImageData(0, 0, 1, 1).data;
  return (RGB[c] = al < 255 ? `rgba(${r},${g},${b},${(al / 255).toFixed(3)})` : `rgb(${r},${g},${b})`);
}
const PROPS = ["vector-effect", "fill", "fill-opacity", "stroke", "stroke-width", "stroke-dasharray", "stroke-opacity", "stroke-linecap", "stroke-linejoin", "opacity", "font-size", "font-weight", "paint-order", "text-anchor"];
function chartSvg(card) {
  const sv = card.querySelector(".chart svg"); if (!sv) return null;
  const W = sv.viewBox.baseVal.width, clone = sv.cloneNode(true);
  // Crop to what is drawn: a chart that fills less than its box leaves no empty band above the notes.
  let H = sv.viewBox.baseVal.height; try { const bb = sv.getBBox(); if (bb.height > 0) H = Math.min(H, Math.ceil(bb.y + bb.height + 6)); } catch (e) {}
  clone.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const src = sv.querySelectorAll("*"), dst = clone.querySelectorAll("*");
  src.forEach((n, i) => { const cs = getComputedStyle(n); dst[i].setAttribute("style", PROPS.map(p => { let v = cs.getPropertyValue(p); if (p === "fill" || p === "stroke") v = toRgb(v); if (p === "stroke-dasharray" && n.getAttribute("pathLength")) v = "none"; return v ? `${p}:${v}` : ""; }).filter(Boolean).join(";") + ";font-family:Overpass,Arial,sans-serif"); dst[i].removeAttribute("class"); dst[i].removeAttribute("data-tip"); dst[i].removeAttribute("pathLength"); });
  clone.querySelectorAll("g").forEach(g => { if (!g.children.length) g.remove(); });
  const a = A(S.place), key = card.dataset.key, cs = getComputedStyle(document.body), bg = toRgb(getComputedStyle(document.querySelector(".dossier")).backgroundColor), ink = toRgb(cs.color), mut = toRgb(getComputedStyle(card.querySelector(".cap") || card).color);
  const pad = 24, top = 64, foot = 52, OW = W + pad * 2, OH = H + top + foot;
  clone.setAttribute("x", pad); clone.setAttribute("y", top); clone.setAttribute("width", W); clone.setAttribute("height", H); clone.removeAttribute("role");
  const inner = new XMLSerializer().serializeToString(clone), src_ = PROV["c:" + key] ? srcShort("c:" + key) : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${OW}" height="${OH}" viewBox="0 0 ${OW} ${OH}"><rect width="${OW}" height="${OH}" fill="${bg}"/><text x="${pad}" y="32" font-family="Overpass,Arial,sans-serif" font-size="19" font-weight="800" fill="${ink}">${esc(card.dataset.title)}</text><text x="${pad}" y="52" font-family="Overpass,Arial,sans-serif" font-size="13" fill="${mut}">${esc(a.name)}, ${esc(kindLine(a))}</text>${inner}<text x="${pad}" y="${OH - 28}" font-family="Overpass,Arial,sans-serif" font-size="11" fill="${mut}">Source: ${esc(src_)}. Full calculation in the atlas's source panel.</text><text x="${pad}" y="${OH - 12}" font-family="Overpass,Arial,sans-serif" font-size="11" fill="${mut}">Wasatch Front Atlas, Wasatch Front Regional Council</text></svg>`;
}
function chartRows(key, a) {
  const f = {}; CH[key](a, 640, 320, f);
  if (f._csv) return f._csv;
  if (f._hv) { const hv = f._hv, yrs = [...new Set(hv.series.flatMap(s_ => s_.pts.map(p => p[0])))].sort((p, q) => p - q); return { head: ["Year", ...hv.series.map(s_ => s_.n)], rows: yrs.map(y => [y, ...hv.series.map(s_ => { const p = s_.pts.find(q => q[0] === y); return p ? +p[1].toFixed(4) : ""; })]) }; }
  if (key === "ato" && a.wfrc && a.wfrc.ato) return { head: ["Year", "Jobs by car", "Jobs by transit"], rows: ["2023", "2032", "2042", "2050"].map((y, i) => [y, Math.round(a.wfrc.ato[i]), Math.round(a.wfrc.atoT[i])]) };
  if (key === "pyramid" && a.acs.pyr) return { head: ["Age", "Male 2020-24 (%)", "Female 2020-24 (%)", "Male 2010-14 (%)", "Female 2010-14 (%)"], rows: a.acs.pyr.map(r => [r.b, r.m, r.f, r.mp ?? "", r.fp ?? ""]) };
  if (key === "ranks") return { head: ["Measure", "Value", "Rank from the top", "Places with data"], rows: ROSE.map(k => { const v = X[k].v(a); if (v == null) return [X[k].label, "", "", ""]; const s_ = vals(k).map(d => d.v); return [X[k].label, +v.toFixed(4), s_.length - d3.bisectRight(s_, v) + 1, s_.length]; }) };
  return null;
}
const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
async function doExport(card, fmt, msg) {
  const a = A(S.place), key = card.dataset.key, base = `${slug(a.name)}-${slug(card.dataset.title)}`;
  if (fmt === "csv") {
    const d = chartRows(key, a); if (!d) return msg("No table for this chart.");
    const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`, src_ = PROV["c:" + key] ? srcShort("c:" + key) : "";
    const text = [d.head.map(q).join(","), ...d.rows.map(r => r.map(q).join(","))].join("\n") + `\n\n${q("Source: " + src_)}\n${q(a.name + ", Wasatch Front Atlas, WFRC")}`;
    return saveFile(base + ".csv", text, "text/csv", msg);
  }
  const svgText = chartSvg(card); if (!svgText) return msg("Nothing to export.");
  if (fmt === "svg") return saveFile(base + ".svg", svgText, "image/svg+xml", msg);
  const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgText);
  try { await img.decode(); } catch (e) { return msg("Could not draw the picture."); }
  const k = 2, cv = document.createElement("canvas"); cv.width = img.width * k; cv.height = img.height * k;
  const x = cv.getContext("2d"); x.scale(k, k); x.drawImage(img, 0, 0);
  const blob = await new Promise(r => cv.toBlob(r, "image/png"));
  return saveFile(base + ".png", blob, "image/png", msg);
}
function exportMenu(btn) {
  document.querySelectorAll(".xmenu").forEach(m => m.remove());
  const card = btn.closest(".card"), m = document.createElement("div");
  m.className = "xmenu"; m.setAttribute("role", "menu");
  m.innerHTML = `<p>Export this chart</p><button type="button" role="menuitem" data-xfmt="png">PNG picture</button><button type="button" role="menuitem" data-xfmt="svg">SVG, editable</button><button type="button" role="menuitem" data-xfmt="csv">CSV data</button><span class="xmsg" role="status"></span>`;
  card.appendChild(m); m.querySelector("button").focus();
}

function tableFor2(k, a) { const d = chartRows(k, a); if (!d) return ""; const f = v => typeof v === "number" ? v.toLocaleString("en-US", { maximumFractionDigits: Math.abs(v) < 100 ? 1 : 0 }) : String(v); return tbl(d.head, d.rows.map(r => r.map(f))); }

/* ---------- export panel: preview, format, size, colors, frame; per chart, for the map and per page ---------- */
const XS = { fmt: "png", theme: "light", frame: true };
const DPI = 300, PX = DPI / 96; /* PNG exports at 300 dpi: one CSS pixel is 1/96 inch */
function frameSvg(sv, { title, sub, src, frame, scope }) {
  const W = sv.viewBox.baseVal.width, H = sv.viewBox.baseVal.height, clone = sv.cloneNode(true), a = sv.querySelectorAll("*"), b = clone.querySelectorAll("*");
  a.forEach((n, i) => { const cs = getComputedStyle(n); b[i].setAttribute("style", PROPS.map(p => { let v = cs.getPropertyValue(p); if (p === "fill" || p === "stroke") v = toRgb(v); if (p === "stroke-dasharray" && n.getAttribute("pathLength")) v = "none"; return v ? `${p}:${v}` : ""; }).filter(Boolean).join(";") + ";font-family:Overpass,Arial,sans-serif"); ["class", "data-tip", "data-id", "pathLength", "data-m"].forEach(x => b[i].removeAttribute(x)); });
  clone.querySelectorAll(".hv, g:empty").forEach(g => g.remove());
  const sc = getComputedStyle(scope), bg = toRgb(sc.getPropertyValue("--panel").trim()), ink = toRgb(sc.getPropertyValue("--ink").trim()), mut = toRgb(sc.getPropertyValue("--muted").trim());
  const pad = frame ? 28 : 12, top = frame ? 72 : 12, foot = frame ? 56 : 12, OW = W + pad * 2, OH = H + top + foot;
  ["x", "y", "width", "height"].forEach((k, i) => clone.setAttribute(k, [pad, top, W, H][i])); clone.removeAttribute("role");
  const f = 'font-family="Overpass,Arial,sans-serif"';
  return { w: OW, h: OH, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${OW}" height="${OH}" viewBox="0 0 ${OW} ${OH}"><rect width="${OW}" height="${OH}" fill="${bg}"/>${frame ? `<text x="${pad}" y="36" ${f} font-size="21" font-weight="800" fill="${ink}">${esc(title)}</text><text x="${pad}" y="58" ${f} font-size="14" fill="${mut}">${esc(sub)}</text>` : ""}${new XMLSerializer().serializeToString(clone)}${frame ? `<text x="${pad}" y="${OH - 30}" ${f} font-size="12" fill="${mut}">Source: ${esc(src)}</text><text x="${pad}" y="${OH - 13}" ${f} font-size="12" fill="${mut}">Wasatch Front Atlas, Wasatch Front Regional Council</text>` : ""}</svg>` };
}
function chartExport(key, title, opt) {
  // The chart at the size it has on screen (its card), so the export matches what the reader sees.
  const a = A(S.place), el = document.querySelector(`#dossier .chart[data-chart="${key}"]`), r = el ? el.getBoundingClientRect() : null;
  const w = Math.max(320, Math.round(r && r.width || 640)), hh = Math.max(160, Math.round(r && r.height || 320)), host = document.createElement("div");
  host.className = "xoff" + (opt.theme === "light" ? " export-light" : ""); document.body.appendChild(host);
  host.innerHTML = CH[key](a, w, hh, {});
  const sv = host.querySelector("svg"); let out = null;
  if (sv) out = frameSvg(sv, { title, sub: `${a.name}, ${kindLine(a)}`, src: PROV["c:" + key] ? srcShort("c:" + key) : "", frame: opt.frame, scope: host });
  host.remove(); return out;
}
/* Title and subtitle of a map export: the variable, place, year and scope actually shown in the view. */
function mapTitles() {
  const a = A(S.place);
  if (S.view === "inside") {
    const parts = [S.ctr && "Wasatch Choice centers", S.rtp && "2023 RTP projects"].filter(Boolean);
    return { title: `${TRACT[S.tract][0]} by Census tract`, sub: `${a.name}, ACS 2020–24${parts.length ? ", with " + parts.join(" and ") : ""}` };
  }
  if (S.view === "commute") {
    const n = S.routes || 25, who = S.dir === "to" ? `Where ${a.name} residents work` : S.dir === "from" ? `Where people who work in ${a.name} live` : `Commutes to and from ${a.name}`;
    return { title: who, sub: `The ${n} largest flows${S.dir === "both" ? " each way" : ""}, primary jobs, 2023` };
  }
  if (S.view === "grow") return { title: `Residents, ${S.year}${S.year > 2024 ? " (projected)" : ""}`, sub: `All places, sized by residents and shaded by growth since 2006–10. ${S.year <= 2024 ? `ACS 5-year estimate ending ${S.year}` : "WFRC travel-model projection"}` };
  const x = X[S.m], yr = yrOn(S.m) ? YR : null;
  return { title: `${x.label}${yr ? `, ${yr}` : ""}`, sub: `All 90 places, ${yr ? (S.m === "tax" ? `fiscal year ${yr}` : `ACS 5-year ending ${yr}`) : x.unit}${S.filter && S.filter.k === S.m ? `; ${x.fmt(S.filter.lo)} to ${x.fmt(S.filter.hi)} highlighted` : ""}` };
}
function mapExport(opt) {
  const sv = $("#map"); if (!sv) return null;
  const t = mapTitles();
  return frameSvg(sv, { title: t.title, sub: t.sub, src: mapMeta().src, frame: opt.frame, scope: document.body });
}
/* The map's table: what the current view shows, not always the Compare places measure. */
function mapRows() {
  const a = A(S.place);
  if (S.view === "commute") {
    const c = a.commute; if (!c) return null;
    return { head: ["Direction", "From (home)", "To (job)", "Workers, 2023", "Share of direction (%)", "Rank"], rows: commuteFlows(a).map(f => {
      const to = f.dirn === "to", list = to ? c.to : c.from, tot = to ? c.outC : c.inC;
      return [to ? "Commute out" : "Commute in", to ? a.name : f.name, to ? f.name : a.name, f.n, tot ? +(100 * f.n / tot).toFixed(2) : "", list.findIndex(x => x.id === f.id) + 1]; }) };
  }
  if (S.view === "inside") {
    const key = S.tract, ids = (a.plan && a.plan.tracts) || [];
    return { head: ["Census tract (GEOID)", `${TRACT[key][0]}, 2020-24`], rows: ids.map(t => { const v = DATA.tracts[t] && DATA.tracts[t][key]; return [t, v == null ? "" : +(+v).toFixed(2)]; }) };
  }
  if (S.view === "grow") {
    const y = S.year;
    return { head: ["Place", "County", `Residents, ${y}${y > 2024 ? " (projected)" : ""}`, "Residents, 2010", "Growth since 2010 (%)"], rows: PLACES.map(d => { const p = popAt(d, y), b = a2010(d); return [d.name, d.county ? A(d.county).name : "", p == null ? "" : Math.round(p), b || "", p && b ? +(100 * (p / b - 1)).toFixed(2) : ""]; }).sort((p, q) => (q[2] || 0) - (p[2] || 0)) };
  }
  const x = X[S.m], yr = yrOn(S.m) ? ` (${YR})` : "";
  return { head: ["Place", "County", "Kind", `${x.label}${yr} (${x.unit})`, "Rank from the top", "Places with data"], rows: stageVals(S.m).slice().reverse().map((d, i, arr) => { const p = A(d.id); return [p.name, p.county ? A(p.county).name : "", p.kind, +d.v.toFixed(4), i + 1, arr.length]; }) };
}
/* File name and source line for the map export, by view */
function mapMeta() {
  const a = A(S.place);
  if (S.view === "commute") return { base: `${slug(a.name)}-commutes-${S.dir}-top-${S.routes || 25}`, src: "LEHD LODES8 origin-destination (JT00), 2023" };
  if (S.view === "inside") return { base: `${slug(a.name)}-tracts-${slug(TRACT[S.tract][0])}`, src: "ACS 5-year 2020-24, by Census tract" };
  if (S.view === "grow") return { base: `wasatch-front-residents-${S.year}`, src: "ACS 5-year (B01001) to 2024; WFRC travel-model projections after" };
  return { base: `wasatch-front-${slug(X[S.m].label)}${yrOn(S.m) ? "-" + YR : ""}`, src: yrOn(S.m) ? (S.m === "tax" ? `Utah State Tax Commission via WFRC, fiscal year ${YR}; Census PEP` : srcShort(S.m).replace("2020–24", `${YR - 4}–${String(YR).slice(2)}`)) : srcShort(S.m) };
}
async function rasterize(svgText, w, h, scale) {
  const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgText); await img.decode();
  const cv = document.createElement("canvas"); cv.width = Math.round(w * scale); cv.height = Math.round(h * scale);
  const c = cv.getContext("2d"); c.scale(scale, scale); c.drawImage(img, 0, 0);
  return new Promise(r => cv.toBlob(r, "image/png"));
}
const csvText = (d, foot) => { const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`; return [d.head.map(q).join(","), ...d.rows.map(r => r.map(q).join(","))].join("\n") + (foot ? "\n\n" + foot.map(q).join("\n") : ""); };

let XT = null; /* what the open panel exports: {kind:"chart", key, title} or {kind:"map"} */
function xPreview() { const o = XT.kind === "map" ? mapExport(XS) : chartExport(XT.key, XT.title, XS); return o; }
const XICO = {
  png: `<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="4" width="14" height="12" rx="2"/><circle cx="7.5" cy="8.5" r="1.4"/><path d="M3.5 14l4-3.5 3 2.5 2.5-2 3.5 3"/></svg>`,
  svg: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 15.5 9 4.5l3 6.5 4-3.5"/><circle cx="4" cy="15.5" r="1.6"/><circle cx="9" cy="4.5" r="1.6"/><circle cx="16" cy="7.5" r="1.6"/></svg>`,
  csv: `<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="4" width="14" height="12" rx="2"/><path d="M3 8h14M3 12h14M8 4v12"/></svg>`,
  pdf: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 2.5h7l3.5 3.5v11.5H5z"/><path d="M12 2.5V6h3.5"/><path d="M7.5 11h5M7.5 14h5"/></svg>`,
  zip: `<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="3" width="11" height="9" rx="1.5"/><rect x="6" y="8" width="11" height="9" rx="1.5"/></svg>`
};
/* The CSV preview: the first rows, or for commutes in both directions the first rows of each, so the preview shows both. */
function csvSample(rows) {
  if (XT && XT.kind === "map" && S.view === "commute" && S.dir === "both") {
    const out = rows.rows.filter(r => r[0] === "Commute out"), inn = rows.rows.filter(r => r[0] === "Commute in");
    return [...out.slice(0, 3), ...inn.slice(0, 3)];
  }
  return rows.rows.slice(0, 6);
}
function xRender() {
  const d = $("#xdlg"); if (!d || !XT) return;
  const isCsv = XS.fmt === "csv", o = isCsv ? null : xPreview(), a = A(S.place);
  const rows = isCsv ? (XT.kind === "map" ? mapRows() : chartRows(XT.key, a)) : null;
  const fmts = [["png", "PNG", "Picture"], ["svg", "SVG", "Editable"], ["csv", "CSV", "Data"]];
  const shown = rows ? csvSample(rows).length : 0;
  const size = isCsv ? (rows ? (shown < rows.rows.length ? `Preview of ${shown} of ${rows.rows.length} rows` : `${rows.rows.length} rows, ${rows.head.length} columns`) : "") : o ? (XS.fmt === "png" ? `${Math.round(o.w * PX).toLocaleString("en-US")} × ${Math.round(o.h * PX).toLocaleString("en-US")} px at ${DPI} dpi` : "Vector, sharp at any size") : "";
  d.querySelector(".xbody").innerHTML = `
    <div class="xprev${isCsv ? " is-csv" : ""}">${isCsv ? (rows ? `<div class="xcsv">${tbl(rows.head, csvSample(rows).map(r => r.map(v => String(v))))}</div>` : `<p class="empty">No table for this chart.</p>`) : o ? `<img alt="Preview of the export" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(o.svg)}">` : `<p class="empty">Nothing to draw for this place.</p>`}</div>
    <p class="xsize">${esc(size)}</p>
    <div class="xfmt" role="radiogroup" aria-label="Format">${fmts.map(([v, l, n]) => `<button type="button" role="radio" data-xopt="fmt|${v}" aria-checked="${XS.fmt === v}">${XICO[v]}<b>${l}</b><small>${n}</small></button>`).join("")}</div>
    ${!isCsv ? `<div class="xopt-row">${XT.kind !== "map" ? `<div class="xseg sm" role="radiogroup" aria-label="Colors"><button type="button" role="radio" data-xopt="theme|light" aria-checked="${XS.theme === "light"}">Light</button><button type="button" role="radio" data-xopt="theme|shown" aria-checked="${XS.theme === "shown"}">As shown</button></div>` : ""}
      <label class="minisw"><input type="checkbox" role="switch" id="xframe" ${XS.frame ? "checked" : ""}><span class="ms-track" aria-hidden="true"></span>Title and source</label></div>` : `<p class="xnote">The last lines name the source and the place.</p>`}`;
  d.querySelector("#xsave").innerHTML = `Save ${XS.fmt.toUpperCase()}`;
  // The preview's size is known only once it loads: place the panel again then, so Save stays on screen.
  const im = d.querySelector(".xprev img"); if (im && XT.btn) im.onload = () => { if (XT && XT.btn) placeDlg(XT.btn); };
}
function openExport(target, anchor) {
  closeExport(); XT = target;
  const d = document.createElement("div"); d.id = "xdlg"; d.className = "xdlg"; d.setAttribute("role", "dialog"); d.setAttribute("aria-labelledby", "xdlg-h");
  d.innerHTML = `<header class="xh"><div><b id="xdlg-h">${target.kind === "map" ? "Export map" : "Export chart"}</b><span>${esc(target.kind === "map" ? mapTitles().title : target.title)}</span></div><button type="button" class="xclose" id="xclose" aria-label="Close export"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></header><div class="xbody"></div><footer><button type="button" class="btn primary xgo" id="xsave">Save</button><span class="xmsg" id="xmsg" role="status"></span></footer>`;
  anchor.appendChild(d); xRender(); $("#xsave").focus(); XT.returnTo = target.btn;
}
function placeDlg(btn) {
  const d = $("#xdlg"); if (!d) return; const r = btn.getBoundingClientRect(), dw = Math.min(420, innerWidth - 24);
  d.style.width = dw + "px"; d.style.left = clamp(r.right - dw, 12, innerWidth - dw - 12) + "px";
  const dh = d.getBoundingClientRect().height, below = r.bottom + 8, above = r.top - dh - 8;
  d.style.top = clamp(below + dh < innerHeight - 8 ? below : above, 8, Math.max(8, innerHeight - dh - 8)) + "px";
}
function closeExport() { const d = $("#xdlg"); if (d) { d.remove(); if (XT && XT.returnTo && XT.returnTo.isConnected) XT.returnTo.focus(); } XT = null; }
async function xSave() {
  const a = A(S.place), msg = t => { const m = $("#xmsg"); if (m) m.textContent = t; };
  const base = XT.kind === "map" ? mapMeta().base : `${slug(a.name)}-${slug(XT.title)}`;
  msg("Preparing…");
  if (XS.fmt === "csv") { const d = XT.kind === "map" ? mapRows() : chartRows(XT.key, a); if (!d) return msg("No table for this chart."); return saveFile(base + ".csv", csvText(d, [`Source: ${XT.kind === "map" ? mapMeta().src : srcShort("c:" + XT.key)}`, "Wasatch Front Atlas, WFRC"]), "text/csv", msg); }
  const o = xPreview(); if (!o) return msg("Nothing to export.");
  if (XS.fmt === "svg") return saveFile(base + ".svg", o.svg, "image/svg+xml", msg);
  const blob = await rasterize(o.svg, o.w, o.h, PX); return saveFile(base + ".png", blob, "image/png", msg);
}
/* page export: every chart on this page as PNG in one ZIP, or every figure as CSV */
/* Page export: the PDF profile (the main app's document and poster, built by report.ts through window.ATLAS_PDF), every chart on the
   page as PNGs in a ZIP, or every figure as CSV. The menu is placed on the page, under its button, so the tab row cannot clip it. */
const PDF = { orientation: "portrait", format: "document" };
try { const o = localStorage.getItem("wfrc-profiles-report-orientation"), f = localStorage.getItem("wfrc-profiles-report-format"); if (o === "landscape") PDF.orientation = o; if (f === "poster") PDF.format = f; } catch (e) {}
let pdfAbort = null;
function pdfSeg(name, opts) { return `<div class="xseg" role="radiogroup" aria-label="${name}">${opts.map(([v, l]) => `<button type="button" role="radio" data-pdfopt="${name}|${v}" aria-checked="${PDF[name] === v}">${l}</button>`).join("")}</div>`; }
function pageExportMenu(btn) {
  document.querySelectorAll(".pxmenu").forEach(m => m.remove());
  const a = A(S.place), m = document.createElement("div"); m.className = "xmenu pxmenu"; m.setAttribute("role", "dialog"); m.setAttribute("aria-labelledby", "px-h");
  const t = TOPICS.find(x => x[0] === S.topic)[1], cmp = S.peers[0] ? A(S.peers[0]).name : null;
  m.innerHTML = `<header class="xh"><div><b id="px-h">Export</b><span>${esc(a.name)}${cmp ? ` with ${esc(cmp)}` : ""}</span></div></header>
    <section class="pxpdf"><div class="pxt">${XICO.pdf}<div><b>PDF profile</b><small>The full community profile, every topic</small></div></div>
      <div class="xseg sm" role="radiogroup" aria-label="Format">${[["document", "Document"], ["poster", "Poster"]].map(([v, l]) => `<button type="button" role="radio" data-pdfopt="format|${v}" aria-checked="${PDF.format === v}">${l}</button>`).join("")}</div>
      <div class="xseg sm" role="radiogroup" aria-label="Orientation">${[["portrait", "Portrait"], ["landscape", "Landscape"]].map(([v, l]) => `<button type="button" role="radio" data-pdfopt="orientation|${v}" aria-checked="${PDF.orientation === v}">${l}</button>`).join("")}</div>
      <button type="button" class="btn primary xgo" data-pexp="pdf">Download PDF</button><div class="pxbar" hidden><i></i></div></section>
    <p class="pxh">This page: ${esc(t)}</p>
    <button type="button" class="pxitem" data-pexp="zip">${XICO.zip}<span><b>Every chart</b><small>PNG pictures at 300 dpi, in one ZIP</small></span></button>
    <button type="button" class="pxitem" data-pexp="csv">${XICO.csv}<span><b>Every figure</b><small>One CSV with tables and calculations</small></span></button>
    <span class="xmsg" role="status"></span>`;
  document.body.appendChild(m);
  const r = btn.getBoundingClientRect(), w = Math.min(340, innerWidth - 24);
  m.style.width = w + "px"; m.style.left = clamp(r.right - w, 12, innerWidth - w - 12) + "px"; m.style.top = (r.bottom + 6) + "px";
  m._btn = btn; m.querySelector("[data-pexp]").focus();
}
async function pagePdf(menu) {
  const msg = t => { const el = menu.querySelector(".xmsg"); if (el) el.textContent = t; }, bar = menu.querySelector(".pxbar"), go = menu.querySelector('[data-pexp="pdf"]');
  if (pdfAbort) { pdfAbort.abort(); return; }
  if (!window.ATLAS_PDF) return msg("The PDF builder did not load. Reload the page and try again.");
  pdfAbort = new AbortController(); go.textContent = "Cancel"; bar.hidden = false;
  try {
    const { blob, filename } = await window.ATLAS_PDF({ id: S.place, cmp: S.peers[0], orientation: PDF.orientation, format: PDF.format, signal: pdfAbort.signal,
      progress: (d, n, l) => { msg(l || "Building"); bar.firstElementChild.style.width = Math.round(100 * d / Math.max(1, n)) + "%"; } });
    await saveFile(filename, blob, "application/pdf", msg);
  } catch (e) { msg(e && e.name === "AbortError" ? "Cancelled." : "The PDF could not be built: " + (e && e.message || e)); console.error(e); }
  finally { pdfAbort = null; if (go.isConnected) { go.textContent = "Download PDF"; bar.hidden = true; } }
}
async function pageExport(kind, menu) {
  const a = A(S.place), msg = t => { const el = menu.querySelector(".xmsg"); if (el) el.textContent = t; };
  if (kind === "csv") return saveFile(`${slug(a.name)}-all-figures.csv`, csvFor(a), "text/csv", msg);
  if (!window.JSZip) return msg("The ZIP library did not load. Save charts one at a time.");
  const zip = new JSZip(), cards = [...document.querySelectorAll("#dossier .panel .card[data-key]")]; let n = 0;
  for (const c of cards) { msg(`Drawing ${++n} of ${cards.length}…`); const o = chartExport(c.dataset.key, c.dataset.title, { theme: "light", frame: true }); if (!o) continue; zip.file(`${String(n).padStart(2, "0")}-${slug(c.dataset.title)}.png`, await rasterize(o.svg, o.w, o.h, PX)); }
  zip.file("sources.csv", csvFor(a));
  msg("Packing…"); const blob = await zip.generateAsync({ type: "blob" });
  return saveFile(`${slug(a.name)}-${slug(TOPICS.find(x => x[0] === S.topic)[1])}-charts.zip`, blob, "application/zip", msg);
}

/* ---------- search ---------- */
const SEARCHABLE = () => Object.values(DATA.areas).filter(a => isPlace(a) || a.kind === "County").filter(a => geoOf(a.id));
function matches(q, exclude) {
  q = q.trim().toLowerCase(); const ex = new Set(exclude);
  const all = SEARCHABLE().filter(a => !ex.has(a.id));
  const r = q ? all.filter(a => a.name.toLowerCase().includes(q)).sort((p, x) => (x.name.toLowerCase().startsWith(q) - p.name.toLowerCase().startsWith(q)) || (x.pop[2024] - p.pop[2024])) : all.sort((p, x) => x.pop[2024] - p.pop[2024]);
  return r.slice(0, 9);
}
function wireCombo(input, list, onPick, exclude) {
  let items = [], act = -1;
  const paint = () => { list.innerHTML = items.map((a, i) => `<li role="option" id="${list.id}-${i}" data-id="${a.id}" aria-selected="${i === act}">${esc(a.name)}<span>${a.kind === "County" ? "County" : esc(short(A(a.county)))}</span></li>`).join(""); list.hidden = !items.length; input.setAttribute("aria-expanded", String(!list.hidden)); if (act >= 0) input.setAttribute("aria-activedescendant", `${list.id}-${act}`); else input.removeAttribute("aria-activedescendant"); };
  const open = () => { items = matches(input.value, exclude ? exclude() : []); act = items.length ? 0 : -1; paint(); };
  const pick = a => { if (!a) return; input.value = ""; list.hidden = true; input.setAttribute("aria-expanded", "false"); onPick(a.id); };
  input.addEventListener("input", open); input.addEventListener("focus", open);
  input.addEventListener("keydown", e => { if (e.key === "ArrowDown") { e.preventDefault(); if (list.hidden) open(); act = Math.min(items.length - 1, act + 1); paint(); } else if (e.key === "ArrowUp") { e.preventDefault(); act = Math.max(0, act - 1); paint(); } else if (e.key === "Enter") { e.preventDefault(); pick(items[act]); } else if (e.key === "Escape") { list.hidden = true; input.setAttribute("aria-expanded", "false"); } });
  input.addEventListener("blur", () => setTimeout(() => { list.hidden = true; input.setAttribute("aria-expanded", "false"); }, 150));
  list.addEventListener("pointerdown", e => { const li = e.target.closest("li"); if (li) { e.preventDefault(); pick(A(li.dataset.id)); } });
}

/* ---------- interaction ---------- */
function hot(id) { if (window.ATLAS_GL) window.ATLAS_GL.setHot(id || null); d3.selectAll(".pl.hot, .bub.hot, .sd.hot").classed("hot", false); if (id) d3.selectAll(`[data-id="${id}"]`).filter(".pl, .bub, .sd").classed("hot", true); }
function tipFor(id) {
  const a = A(id); if (!a) return "";
  if (S.view === "grow") { const p = popAt(a, S.year); return `<b>${esc(a.name)}</b><br>${p ? fInt(p) + " residents in " + S.year : "No WFRC projection"}<br><span class="dim">${fInt(a2010(a))} in the 2006–10 ACS</span>`; }
  const k = S.view === "compare" ? S.m : null;
  if (k) { const v = stageV(k, a); if (v == null) return `<b>${esc(a.name)}</b><br><span class="dim">${yrOn(k) ? "Not published for " + YR : esc(whyX(k, a))}</span>`; const sv_ = stageVals(k).map(d => d.v), ab = { n: d3.bisectLeft(sv_, v), of: sv_.length }; return `<b>${esc(a.name)}</b><br>${esc(X[k].fmt(v))} <span class="dim">${esc(X[k].short.toLowerCase())}</span><br><span class="dim">Higher than ${ab.n} of ${ab.of - 1} other places</span>`; }
  return `<b>${esc(a.name)}</b><br><span class="dim">${esc(kindLine(a))}</span>`;
}
function wireStage() {
  const c = $("#canvas");
  c.addEventListener("pointermove", e => { if (e.target.closest("#mapgl")) return; const t = e.target.closest("[data-id], [data-tip]"); if (!t) { hot(null); return hideTip(); } if (t.dataset.tip) { hot(null); return showTip(t.dataset.tip, e.clientX, e.clientY); } hot(t.dataset.id); showTip(tipFor(t.dataset.id), e.clientX, e.clientY); });
  c.addEventListener("pointerleave", () => { if (S.view !== "scatter" && window.ATLAS_GL) return; hot(null); hideTip(); });
  let down = null;
  c.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; });
  c.addEventListener("click", e => { if (e.target.closest("#mapgl")) return; if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return; const t = e.target.closest("[data-id]"); if (t && A(t.dataset.id)) select(t.dataset.id); });
}
function select(id) {
  if (!A(id) || id === S.place) return;
  S.place = id; S.peers = S.peers.filter(p => p !== id); S._anim = true;
  if ((S.view === "inside" || S.view === "commute") && A(id).kind === "County") S.view = "compare";
  update(S.view);
}
function update(prev) { pvK = null; if (srcOpen) closeSource(); draw(prev ?? S.view); renderDossier(); writeHash(); }

document.addEventListener("click", e => {
  const t = e.target;
  const v = t.closest("[data-view]"); if (v) { const prev = S.view; if (v.dataset.view === prev) return; if ((v.dataset.view === "inside" || v.dataset.view === "commute") && A(S.place).kind === "County") return; S.view = v.dataset.view; menuOpen = false; update(prev); return; }
  const go = t.closest("[data-go]"); if (go) { const prev = S.view; S.view = go.dataset.go; if ((S.view === "inside" || S.view === "commute") && A(S.place).kind === "County") S.view = "compare"; update(prev); $("#canvas").scrollIntoView({ block: "nearest", behavior: RM ? "auto" : "smooth" }); return; }
  if (t.closest("#mbtn")) { menuOpen = !menuOpen; renderHead(); return; }
  const ln = t.closest("[data-lens]"); if (ln) { const b = baseOf(S.m), nk = ln.dataset.lens === "chg" ? "c_" + b : b; if (X[nk] && nk !== S.m) { S.m = nk; update("compare"); } return; }
  if (t.closest("#fclear")) { S.filter = null; swarm(); applyFilter(); return; }
  const dtg = t.closest("[data-table]"); if (dtg) { const k = dtg.dataset.table; S.tables.has(k) ? S.tables.delete(k) : S.tables.add(k); renderDossier(); const nb = $(`[data-table="${k}"]`); if (nb) nb.focus(); return; }
  if (t.closest("#q")) { ckOpen(); return; }
  const alt = t.closest("[data-alt]"); if (alt) { const [slot, k] = alt.dataset.alt.split("|"); if (S.alt[slot] !== k) { S.alt[slot] = k; S._anim = true; renderDossier(); const nb = document.querySelector(`[data-alt="${slot}|${k}"]`); if (nb) nb.focus(); } return; }
  const xb = t.closest("[data-export]"); if (xb) { if ($("#xdlg") && XT && XT.btn === xb) { closeExport(); return; } const c_ = xb.closest(".card"); openExport({ kind: "chart", key: c_.dataset.key, title: c_.dataset.title, btn: xb }, document.body); placeDlg(xb); return; }
  const mx = t.closest("[data-mexport]"); if (mx) { if ($("#xdlg") && XT && XT.kind === "map") { closeExport(); return; } openExport({ kind: "map", btn: mx }, document.body); placeDlg(mx); return; }
  const xo = t.closest("[data-xopt]"); if (xo) { const [k, v] = xo.dataset.xopt.split("|"); XS[k] = v; xRender(); const nb = document.querySelector(`[data-xopt="${k}|${v}"]`); if (nb) nb.focus(); return; }
  if (t.closest("#xsave")) { xSave(); return; }
  if (t.closest("#xclose")) { closeExport(); return; }
  const pxb = t.closest("[data-pexport]"); if (pxb) { const o_ = document.querySelector(".pxmenu"); if (o_) o_.remove(); else pageExportMenu(pxb); return; }
  const pe = t.closest("[data-pexp]"); if (pe) { if (pe.dataset.pexp === "pdf") pagePdf(pe.closest(".pxmenu")); else pageExport(pe.dataset.pexp, pe.closest(".pxmenu")); return; }
  const po = t.closest("[data-pdfopt]"); if (po) { const [k, v] = po.dataset.pdfopt.split("|"); PDF[k] = v; try { localStorage.setItem(k === "format" ? "wfrc-profiles-report-format" : "wfrc-profiles-report-orientation", v); } catch (err) {} po.parentElement.querySelectorAll("[data-pdfopt]").forEach(b => b.setAttribute("aria-checked", String(b === po))); return; }
  if (!t.closest("#xdlg") && $("#xdlg")) closeExport();
  if (!t.closest(".pxmenu") && !pdfAbort) document.querySelectorAll(".pxmenu").forEach(m_ => m_.remove());
  if (t.closest("#tips-ok")) { $("#tips").hidden = true; try { localStorage.setItem("atlas-tips", "1"); } catch (err) {} return; }
  if (t.closest("#ss-close")) { closeSource(); return; }
  if (t.closest("#ss-copy")) { copyText($("#ss-cite").textContent, $("#ss-msg"), "Citation copied."); return; }
  if (t.closest("#copy-csv")) { copyText(csvFor(A(S.place)), $("#sp-msg"), "Copied the table as CSV."); return; }
  if (t.closest("#copy-cites")) { const a_ = A(S.place); copyText(GROUPS.flatMap(g => ROWS[g]).map(k => citation(k, a_)).join("\n\n"), $("#sp-msg"), "Copied every citation."); return; }
  const sb = t.closest("[data-src]"); if (sb) { openSource(sb.dataset.src, sb); return; }
  if (srcOpen && !t.closest("#srcsheet")) closeSource();
  const tp = t.closest("[data-topic]"); if (tp) { if (tp.dataset.topic === S.topic) return; S.topic = tp.dataset.topic; S._anim = true; const g = TOPIC_GROUP[S.topic]; if (g && S.view === "compare" && X[S.m].g !== g) { S.m = ROWS[g][0]; draw("compare"); } renderDossier(); writeHash(); const f = $('#dossier [data-topic][aria-selected="true"]'); if (f) f.focus(); return; }
  const ap = t.closest("[data-peer]"); if (ap) { addPeer(ap.dataset.peer); return; }
  const mm = t.closest("[data-m]"); if (mm) { const prev = S.view; YR = null; S.m = mm.dataset.m; if (mm.closest(".menu") && S.topic !== "overview") S.topic = GROUP_TOPIC[X[S.m].g]; S.view = "compare"; menuOpen = false; update(prev); return; }
  const pl = t.closest("[data-place]"); if (pl) { select(pl.dataset.place); return; }
  const up = t.closest("[data-unpeer]"); if (up) { S.peers = S.peers.filter(p => p !== up.dataset.unpeer); update(); return; }
  const tc = t.closest("[data-tract]"); if (tc) { S.tract = tc.dataset.tract; menuOpen = false; draw("inside"); const mb = $("#mbtn"); if (mb) mb.focus(); return; }
  const tg = t.closest("[data-tog]"); if (tg) { S[tg.dataset.tog] = !S[tg.dataset.tog]; draw("inside"); return; }
  const dr = t.closest("[data-dir]"); if (dr) { S.dir = dr.dataset.dir; draw("commute"); return; }
  const rt = t.closest("[data-routes]"); if (rt) { S.routes = +rt.dataset.routes; draw("commute"); return; }
  if (t.closest("#play")) { togglePlay(); return; }
  if (t.closest("#tplay")) { toggleTPlay(); return; }
  if (t.closest("#tlatest")) { stopTPlay(); YR = null; drawCompare("compare"); renderHead(); renderFoot(); applyFilter(); return; }
  if (t.closest("#swap")) { [S.x, S.y] = [S.y, S.x]; draw("scatter"); writeHash(); return; }
  if (t.closest("#print")) { try { window.print(); } catch (err) {} return; }
  if (t.closest("#theme")) { setTheme(!isDark()); return; }
  if (t.closest("#zin")) { svg.transition().duration(RM ? 0 : 300).call(zoom.scaleBy, 1.6); return; }
  if (t.closest("#zout")) { svg.transition().duration(RM ? 0 : 300).call(zoom.scaleBy, 1 / 1.6); return; }
  if (t.closest("#zfit")) { zoomFit(); return; }
  if (t.closest("#home")) { e.preventDefault(); return; }
  if (menuOpen && !t.closest(".menu")) { menuOpen = false; renderHead(); }
});
document.addEventListener("keydown", e => {
  const tab = e.target.closest && e.target.closest('[role="tab"]');
  if (tab && (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "Home" || e.key === "End")) {
    const list = [...tab.parentElement.querySelectorAll('[role="tab"]')], i = list.indexOf(tab);
    const j = e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + list.length) % list.length;
    e.preventDefault(); const attr = list[j].dataset.topic ? "data-topic" : "data-view", val = list[j].getAttribute(attr); list[j].click();
    const nx = document.querySelector(`[${attr}="${val}"]`); if (nx) nx.focus(); return;
  }
  if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); ckOpen(); return; }
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && $("#xdlg")) { closeExport(); return; } if (e.key === "Escape" && document.querySelector(".pxmenu")) { document.querySelector(".pxmenu").remove(); return; } if (e.key === "Escape" && document.querySelector(".xmenu")) { const m_ = document.querySelector(".xmenu"), b_ = m_.closest(".card").querySelector("[data-export]"); m_.remove(); if (b_) b_.focus(); return; } if (e.key === "Escape" && S.filter && !srcOpen && !menuOpen) { S.filter = null; swarm(); applyFilter(); } if (e.key === "Escape" && srcOpen) { closeSource(); return; } if (e.key === "Escape" && menuOpen) { menuOpen = false; renderHead(); $("#mbtn") && $("#mbtn").focus(); } });
document.addEventListener("input", e => { if (e.target.id === "yr-in") { stopPlay(); setYear(+e.target.value, false); } if (e.target.id === "ty") { stopTPlay(); setYR(+e.target.value); const l = $("#tlatest"); if (l) l.hidden = false; } });
document.addEventListener("change", e => { if (e.target.id === "xframe") { XS.frame = e.target.checked; xRender(); return; } if (e.target.id === "sx") { S.x = e.target.value; draw("scatter"); writeHash(); } if (e.target.id === "sy") { S.y = e.target.value; draw("scatter"); writeHash(); } });
document.addEventListener("pointermove", e => { if (e.target.closest("#dossier .chart")) { const t0 = e.target.closest("[data-tip]"); if (t0) showTip(t0.dataset.tip, e.clientX, e.clientY); return; } const t = e.target.closest("#dossier [data-tip], #foot [data-tip], #swarm [data-id]"); if (!t) { if (!e.target.closest("#canvas")) hideTip(); if (e.target.closest("#foot")) hot(null); return; } if (t.dataset.id) { hot(t.dataset.id); showTip(tipFor(t.dataset.id), e.clientX, e.clientY); } else showTip(t.dataset.tip, e.clientX, e.clientY); });
document.addEventListener("click", e => { const t = e.target.closest("#swarm [data-id]"); if (t) select(t.dataset.id); });
/* Theme: follow the system until the reader picks one; a pick is remembered, and picking the system's own theme follows the system again. */
const sysDark = matchMedia("(prefers-color-scheme: dark)");
const isDark = () => { const r = document.documentElement; return r.dataset.theme ? r.dataset.theme === "dark" : sysDark.matches; };
function applyTheme() { themeLabel(); if (window.ATLAS_GL) window.ATLAS_GL.setMode(isDark() ? "dark" : "light"); if (DATA) update(); }
function setTheme(dark) {
  const r = document.documentElement;
  if (dark === sysDark.matches) { delete r.dataset.theme; try { localStorage.removeItem("atlas-theme"); } catch (e) {} }
  else { r.dataset.theme = dark ? "dark" : "light"; try { localStorage.setItem("atlas-theme", r.dataset.theme); } catch (e) {} }
  applyTheme();
}
sysDark.addEventListener("change", () => { if (!document.documentElement.dataset.theme) applyTheme(); });
function themeLabel() { const b = $("#theme"); if (!b) return; const dark = isDark(), sys = !document.documentElement.dataset.theme; b.setAttribute("aria-checked", String(dark)); b.title = `${dark ? "Dark" : "Light"} theme${sys ? ", following your system" : ""}. Click to switch.`; }

/* ---------- command palette: every place, measure, view and topic from the keyboard ---------- */
let ckItems = [], ckAct = 0, ckReturn = null;
function ckAll() {
  const out = [];
  SEARCHABLE().forEach(a => out.push({ g: "Place", l: a.name, sub: a.kind === "County" ? "County" : short(A(a.county)), w: a.pop[2024] || 0, run: () => select(a.id) }));
  Object.values(X).forEach(x => out.push({ g: "Map a measure", l: x.label, sub: x.base ? "Change over time" : x.g, w: 0, run: () => { const prev = S.view; S.m = x.key; S.view = "compare"; update(prev); } }));
  VIEWS.forEach(([k, l]) => out.push({ g: "View", l, sub: "Right side", w: 0, run: () => { const prev = S.view; if ((k === "inside" || k === "commute") && A(S.place).kind === "County") return; S.view = k; update(prev); } }));
  TOPICS.forEach(([k, l]) => out.push({ g: "Topic", l, sub: "Left side", w: 0, run: () => { S.topic = k; S._anim = true; renderDossier(); writeHash(); } }));
  out.push({ g: "Action", l: "Sources and citations", sub: "Every table and calculation", w: 0, run: () => openSource("index") });
  out.push({ g: "Action", l: "Switch light or dark", sub: "Theme", w: 0, run: () => $("#theme").click() });
  if (S.peers.length) out.push({ g: "Action", l: "Stop comparing", sub: S.peers.map(id => A(id).name).join(" and "), w: 0, run: () => { S.peers = []; update(); } });
  return out;
}
function ckFilter(q) {
  const t = q.trim().toLowerCase().split(/\s+/).filter(Boolean), all = ckAll();
  if (!t.length) return all.filter(i => i.g !== "Place").slice(0, 6).concat(all.filter(i => i.g === "Place").sort((p, q2) => q2.w - p.w).slice(0, 6));
  return all.map(i => { const hay = (i.l + " " + i.sub + " " + i.g).toLowerCase(); if (!t.every(w => hay.includes(w))) return null; const st = i.l.toLowerCase().startsWith(t[0]) ? 2 : i.l.toLowerCase().includes(t[0]) ? 1 : 0; return { i, sc: st * 1e7 + i.w }; }).filter(Boolean).sort((p, q2) => q2.sc - p.sc).slice(0, 12).map(d => d.i);
}
function ckPaint() {
  $("#ck-list").innerHTML = ckItems.map((i, n) => `<li role="option" id="ck-${n}" data-ck="${n}" aria-selected="${n === ckAct}"><span class="ck-g">${esc(i.g)}</span><b>${esc(i.l)}</b><span class="ck-s">${esc(i.sub)}</span></li>`).join("") || `<li class="ck-none">Nothing matches. Try a place name or a measure such as rent.</li>`;
  $("#ck-q").setAttribute("aria-activedescendant", ckItems.length ? `ck-${ckAct}` : "");
  const el = $(`#ck-${ckAct}`); if (el) el.scrollIntoView({ block: "nearest" });
}
function ckOpen() { ckReturn = document.activeElement; const c = $("#cmdk"); c.hidden = false; $("#ck-q").value = ""; ckItems = ckFilter(""); ckAct = 0; ckPaint(); $("#ck-q").focus(); }
function ckClose() { const c = $("#cmdk"); if (c.hidden) return; c.hidden = true; if (ckReturn && ckReturn.isConnected) ckReturn.focus(); }
function ckRun(n) { const i = ckItems[n]; if (!i) return; ckClose(); i.run(); }
document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); $("#cmdk").hidden ? ckOpen() : ckClose(); return; }
  if ($("#cmdk").hidden) return;
  if (e.key === "Escape") { e.preventDefault(); ckClose(); }
  else if (e.key === "ArrowDown") { e.preventDefault(); ckAct = Math.min(ckItems.length - 1, ckAct + 1); ckPaint(); }
  else if (e.key === "ArrowUp") { e.preventDefault(); ckAct = Math.max(0, ckAct - 1); ckPaint(); }
  else if (e.key === "Enter") { e.preventDefault(); ckRun(ckAct); }
}, true);
document.addEventListener("input", e => { if (e.target.id === "ck-q") { ckItems = ckFilter(e.target.value); ckAct = 0; ckPaint(); } });
document.addEventListener("pointerdown", e => { if (!$("#cmdk").hidden) { const li = e.target.closest("[data-ck]"); if (li) { e.preventDefault(); ckRun(+li.dataset.ck); } else if (!e.target.closest(".ck-in")) ckClose(); } });

/* ---------- first visit: three things to try ---------- */
function tips() {
  let seen = false; try { seen = localStorage.getItem("atlas-tips") === "1"; } catch (e) {}
  const t = $("#tips"); if (seen || !t) return; t.hidden = false;
}

/* ---------- address ---------- */
function writeHash() { const h = `#${S.place}-${S.view}-${S.view === "scatter" ? S.x + "-" + S.y : S.m}-${S.topic}`; if (location.hash !== h) history.replaceState(null, "", h); }
function readHash() {
  const p = location.hash.slice(1).split("-"); if (!p[0]) return;
  if (A(p[0]) && geoOf(p[0])) S.place = p[0];
  if (VIEWS.some(v => v[0] === p[1])) S.view = p[1];
  if (S.view === "scatter") { if (X[p[2]]) S.x = p[2]; if (X[p[3]]) S.y = p[3]; } else if (X[p[2]]) S.m = p[2];
  const tpc = p.find(x => TOPICS.some(t => t[0] === x)); if (tpc) S.topic = tpc; if (p.includes("sources")) S.topic = "overview";
  if ((S.view === "inside" || S.view === "commute") && A(S.place).kind === "County") S.view = "compare";
}
addEventListener("hashchange", () => { const prev = S.view, pl = S.place; readHash(); if (prev !== S.view || pl !== S.place || true) update(prev); });

/* ---------- start ---------- */
(function start() {
  DATA = JSON.parse(document.getElementById("cp-data").textContent);
  GEO = JSON.parse(document.getElementById("cp-geo").textContent);
  PLACES = Object.values(DATA.areas).filter(a => isPlace(a) && GEO.places[a.id]);
  readHash(); themeLabel(); tips();
  buildStage();
  { const k = $("#qkey"); if (k && /Mac|iPhone|iPad/.test(navigator.platform)) k.title = "Press / to search (⌘K also works)"; }
  const v0 = S.view; S.view = v0; draw("compare"); renderDossier(); writeHash();
  let rt; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { const box = $("#canvas").getBoundingClientRect(); if (Math.abs(box.width - W) > 2 || Math.abs(box.height - H) > 2) { buildStage(); draw(S.view); } else if (S.view === "compare") swarm(); }, 120); }).observe($("#canvas"));
  let dt; new ResizeObserver(() => { clearTimeout(dt); dt = setTimeout(fillCharts, 120); }).observe($("#dossier"));
})();


/* ---------- test hook: the Playwright checks read and drive the atlas through these names ---------- */
for (const [k, get] of Object.entries({ S: () => S, X: () => X, DATA: () => DATA, GEO: () => GEO, YR: () => YR, pvK: () => pvK, srcOpen: () => srcOpen }))
  Object.defineProperty(window, k, { get, configurable: true });
Object.assign(window, { update, renderDossier, openSource, closeSource, setYR, select, draw, glSync });
