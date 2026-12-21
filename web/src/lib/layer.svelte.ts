// The sources layer: every key figure and chart on screen registers what it is made of here, and the Sources panel lists them in page
// order. Nothing about sources is drawn on the dashboard itself; the panel opens from the Help menu or from a chart's menu.
import { tick, untrack } from "svelte";
import { app } from "./app.svelte";
import type { Source } from "./sources";
import type { Method } from "./format";
import { tablesOf } from "./sources";

// `method`: how a key figure was made (published, WFRC aggregate, WFRC estimate), shown in the panel instead of a chip on the figure.
// note: the chart's own notes (definitions, breaks in the series), shown first in its Sources entry.
export interface Entry { id: number; title: string; group: "figure" | "chart"; source: Source; el: () => HTMLElement | undefined; method?: Method | null; note?: string }

const still = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

class Layer {
  entries = $state.raw<Entry[]>([]);
  open = $state(false);
  want = $state<string | null>(null); // a chart switch position a key figure has asked for
  focus = $state<number | null>(null);
  #n = 0;

  add(e: Omit<Entry, "id">) {
    // Called from components' effects: reading the list here must not make those effects depend on it.
    const entry = { ...e, id: ++this.#n };
    untrack(() => { this.entries = [...this.entries, entry]; });
    return { id: entry.id, remove: () => untrack(() => { this.entries = this.entries.filter((x) => x !== entry); if (this.focus === entry.id) this.focus = null; }) };
  }
  show(id: number | null = null) { this.open = true; this.focus = id; }
  toggle() { this.open = !this.open; if (this.open) this.focus = null; }

  /** The chart on this page that draws the same ACS table as a figure, if there is one. */
  chartFor(s: Source): Entry | undefined {
    if (s.kind === "wfrc") return this.entries.find((e) => e.group === "chart" && e.source.kind === "wfrc");
    // Several charts can share a table: prefer the one with the figure's name, then the one drawing the same variables.
    const want = tablesOf(s);
    if (!want.length) return undefined;
    const vars = (x: Source) => (Array.isArray(x.parts) ? x.parts.flatMap((p) => p.num) : []);
    const mine = vars(s).join();
    const score = (e: Entry) => !tablesOf(e.source).some((t) => want.includes(t)) ? 0
      : 1 + (e.title === s.title ? 4 : 0) + (vars(e.source).some((_, i, a) => a.slice(i, i + vars(s).length).join() === mine) ? 2 : 0);
    let best: Entry | undefined, top = 0;
    for (const e of this.entries) if (e.group === "chart") { const n = score(e); if (n > top) { top = n; best = e; } }
    return best;
  }
  /** Goes to a key figure's chart, on another tab if need be: switches tab, sub-tab and the chart's switch, waits for the chart to
   * appear, then brings it into view. */
  async goTo(t: Target) {
    this.want = t.sw ?? null;
    app.go(t.tab, t.sub ?? "");
    const titles = Array.isArray(t.title) ? t.title : [t.title];
    const found = () => this.entries.find((e) => e.group === "chart" && titles.some((x) => e.title.startsWith(x)));
    for (let i = 0; i < 60 && !found(); i++) { await tick(); await new Promise((r) => setTimeout(r, 50)); }
    const e = found();
    this.want = null;
    if (e) setTimeout(() => this.reveal(e), 60);
  }

  /** Brings a chart into view and has it answer with a short ring. */
  reveal(e: Entry) {
    const el = e.el();
    if (!el) return;
    el.scrollIntoView({ behavior: still() ? "auto" : "smooth", block: "center" });
    el.classList.remove("arrive");
    void el.offsetWidth;
    el.classList.add("arrive");
    setTimeout(() => el.classList.remove("arrive"), 1300);
  }
}
export const layer = new Layer();

/** Where a key figure leads: its chart's tab, sub-tab, the position of the switch it sits behind, and the start of its title. */
export interface Target { tab: string; sub?: string; sw?: string; title: string | string[] }
const T = (tab: string, sub: string | undefined, sw: string | undefined, title: string | string[]): Target => ({ tab, sub, sw, title });
export const TARGETS: Record<string, Target> = {
  pop: T("people", "age", "growth", "Residents to"),
  households: T("people", "households", "households", "Households to"),
  median_age: T("people", "age", "age", "Median age"),
  under18: T("people", "age", "ages", "Age groups"),
  age65: T("people", "age", "ages", "Age groups"),
  age18_64: T("people", "age", "ages", "Age groups"),
  "gpi:pop": T("people", "age", "growth", "Residents to"),
  "gpi:hh": T("people", "households", "households", "Households to"),
  female: T("people", "age", "sex", "Men and women"),
  hispanic: T("people", "diversity", "both", "Race and Hispanic origin"),
  nh_white: T("people", "diversity", "both", "Race and Hispanic origin"),
  race_asian: T("people", "diversity", "race", "Race"),
  foreign_born: T("people", "diversity", undefined, "Foreign-born residents"),
  movers: T("people", "diversity", "moved", "Where people lived a year ago"),
  lep: T("people", "language", "eng", "English proficiency"),
  disability: T("people", "language", "dis", "Disability by age"),
  uninsured: T("people", "language", "ins", "No health insurance"),
  veterans: T("people", "language", "vet", "Veterans by age"),
  spanish_home: T("people", "language", "lang", "Language spoken at home"),
  median_income: T("economy", "income", undefined, "Median household income"),
  low_income: T("economy", "income", "low", "Households under $25,000"),
  high_income: T("economy", "income", "high", "Households at $100,000"),
  avg_hh_size: T("people", "households", "avg_hh_size", "Avg household size"),
  living_alone: T("people", "households", "living_alone", "One-person households"),
  married: T("people", "households", "types", "Household types"),
  renters: T("people", "households", undefined, "Own or rent"),
  no_vehicle: T("around", "cars", "veh", "Households with no vehicle"),
  no_internet: T("around", "cars", "net", "Households with no internet access"),
  fewer_vehicles: T("around", "cars", "fewer", "Households with fewer vehicles than workers"),
  walk_bike: T("around", "travel", "walk", "Workers who walk or bike"),
  "lodes:stay": T("around", "flows", undefined, "Commute flow map"),
  housing_units: T("housing", "supply", undefined, "Housing units"),
  vacant: T("housing", "supply", "occ", "Occupied and vacant"),
  rental_vacancy: T("housing", "supply", "vac", "Why homes are vacant"),
  owner_vacancy: T("housing", "supply", "vac", "Why homes are vacant"),
  crowded: T("housing", "supply", "crowd", "People per room"),
  single_family: T("housing", "supply", "structure", ["Units in structure", "Homes by type"]),
  multifamily: T("housing", "supply", "structure", ["Units in structure", "Homes by type"]),
  median_rent: T("housing", "cost", "rent", "Median gross rent"),
  median_value: T("housing", "cost", "value", "Median home value"),
  rent_burden: T("housing", "affordability", "rent", "Renters paying 30 percent"),
  owner_burden: T("housing", "affordability", "own", "Owners paying 30 percent"),
  severe_rent_burden: T("housing", "affordability", "severe", "Renters paying 50 percent"),
  unemployment: T("economy", "jobs", "unemp", "Unemployment rate"),
  // Wasatch Choice measures all lead to the summary on Overview.
  ...Object.fromEntries(["wc:pop", "wc:hh", "wc:ht_share", "wc:h_cost", "wc:t_cost", "wc:jobs_auto", "wc:jobs_transit", "wc:walk_transit"].map((k) => [k, T("overview", undefined, undefined, "Wasatch Choice progress")])),
  "lodes:jobs": T("economy", "jobs", "jobs", "Jobs over time"),
  "bea:jobs": T("economy", "jobs", "proj", "Jobs to"),
  "lodes:workers": T("economy", "jobs", "workers", "Worker population"),
};
