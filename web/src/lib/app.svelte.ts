// Application state: the chosen area, comparison and year, the lookups loaded once, and the URL hash that mirrors them.
import { tick } from "svelte";
import { geojson, lodesYears, qcewYears, registry, acsVintages, type Geography } from "./data";
import { openDb, type Db } from "./db";
import { formatHash, parseHash } from "./hash";
import { peersOf, type Spread } from "./spread";
import { GEO_TYPES, type GeoType } from "./indicators";
import { loadSite, site } from "./site";
import type { AreaRef } from "./specs";

export const TABS = [
  { id: "overview", label: "Overview", icon: "layout" },
  { id: "people", label: "People", icon: "users" },
  { id: "housing", label: "Housing", icon: "house" },
  { id: "economy", label: "Economy", icon: "briefcase" },
  { id: "around", label: "Getting around", icon: "route" },
  { id: "indicators", label: "Indicators", icon: "table" },
  { id: "map", label: "Map", icon: "map" },
] as const;

// Links made before the rail was regrouped (December 2026) still open the same page: [old tab, old sub-tab] -> [tab, sub-tab].
const LEGACY: Record<string, (sub: string) => [string, string]> = {
  people: (s) => ["people", s === "race" ? "diversity" : s],
  households: (s) => (s === "cars" ? ["around", "cars"] : ["people", "households"]),
  housing: (s) => ["housing", ({ stock: "supply", prices: "cost", burden: "affordability" } as Record<string, string>)[s] ?? s],
  income: (s) => ["economy", s === "poverty" ? "poverty" : "income"],
  education: () => ["economy", "workforce"],
  jobs: (s) => ["economy", s === "economy" ? "business" : s === "industries" ? "industries" : "jobs"],
  commute: (s) => ["around", s],
};
export const legacyTab = (tab: string, sub: string): [string, string] => LEGACY[tab]?.(sub) ?? [tab, sub];

export const displayName = (g: Geography) => (g.geo_type === "state" ? site.state.name : site.region_labels[g.geo_id] ?? g.geo_name);

class App {
  db = $state.raw<Db>();
  geos = $state.raw<Geography[]>([]);
  vintages = $state.raw<number[]>([]);
  lodesYears = $state.raw<number[]>([]);
  qcewYears = $state.raw<number[]>([]);
  error = $state("");
  type = $state<GeoType>("state");
  id = $state("");
  cmp = $state("");
  // The year: what the topic tabs show is the one chosen on the year control (kept in the address); Overview has no year control
  // and always shows the latest year, so `v` reads the latest there while the chosen year waits for the next topic tab.
  chosen = $state(0);
  get v(): number { return this.tab === "overview" ? (this.years.at(-1) ?? this.chosen) : this.chosen; }
  set v(y: number) { this.chosen = y; }
  tab = $state("overview");
  sub = $state(""); // the sub-tab inside the current tab; empty means its first
  page = $state("");
  picker = $state<null | "area" | "compare">(null);
  // The "across the region" pop-up: one ACS indicator or Wasatch Choice measure, or closed.
  spread = $state<null | Spread>(null);
  // The source sheet: the tables, variables and formula behind one chart, or closed.
  source = $state.raw<import("./sources").Source | null>(null);

  byId = $derived(new Map(this.geos.map((g) => [g.geo_id, g])));
  selectedGeo = $derived(this.byId.get(this.id));
  compareGeo = $derived(this.cmp ? this.byId.get(this.cmp) : undefined);
  selected = $derived<AreaRef | undefined>(this.selectedGeo && { id: this.selectedGeo.geo_id, type: this.selectedGeo.geo_type, label: displayName(this.selectedGeo) });
  compare = $derived<AreaRef | undefined>(this.compareGeo && { id: this.compareGeo.geo_id, type: this.compareGeo.geo_type, label: displayName(this.compareGeo) });
  refs = $derived<AreaRef[]>([this.selected, this.compare].filter((r): r is AreaRef => !!r));
  typeInfo = $derived(GEO_TYPES.find((t) => t.id === this.type)!);
  // Custom areas are built from block groups, which the Census publishes from the 2013 vintage (site.custom_since).
  years = $derived(this.vintages.filter((v) => !this.refs.some((r) => site.custom_types.includes(r.type)) || v >= site.custom_since));
  latestVintage = $derived(this.vintages.at(-1) ?? 0);
  lodesLatest = $derived(this.lodesYears.at(-1) ?? 0);
  qcewLatest = $derived(this.qcewYears.at(-1) ?? 0);
  /** The year a chart over time marks: the year shown, capped at a source's own years (`y`); but when the year shown is the latest,
   *  every line marks its own latest point (QCEW and GPI run a year past the ACS, BEA ends earlier), so the newest data is marked. */
  mark(y: number = this.v): number { return this.v >= this.latestVintage ? Infinity : y; }
  ready = $derived(!!this.db && this.geos.length > 0 && this.chosen > 0);
  // The ACS 5-year estimate behind the year shown, worded for source lines.
  acs = $derived(`${this.v - 4}–${this.v} American Community Survey`);
  names = $derived(new Map(this.geos.map((g) => [g.geo_id, g.geo_name])));

  // The areas the picker lists (site.listed): the listed counties, the places inside them and every area that is not a county or
  // a place. Others are built and open from their address only. Null until the places' counties are known.
  listed = $state.raw<Set<string> | null>(null);
  isListed(id: string): boolean {
    const g = this.byId.get(id);
    if (!g) return false;
    if (g.geo_type !== "place" && g.geo_type !== "county") return true;
    return this.listed?.has(id) ?? false;
  }
  private async loadListed() {
    const db = this.db!, counties = new Set(site.listed?.counties ?? []), all = !counties.size;
    const kindOf = (id: string) => this.byId.get(id)?.kind;
    const [cities, cdps] = await Promise.all([peersOf(db, "place", false, kindOf), peersOf(db, "place", true, kindOf)]);
    const out = new Set<string>();
    for (const g of this.geos) {
      if (g.geo_type === "county" && (all || counties.has(g.geo_id))) out.add(g.geo_id);
      if (g.geo_type === "place") { const c = cities.countyOf.get(g.geo_id) ?? cdps.countyOf.get(g.geo_id); if (c && (all || counties.has(c))) out.add(g.geo_id); }
    }
    this.listed = out;
  }

  // Load steps finished so far, shown on the splash screen.
  loaded = $state<string[]>([]);

  async init() {
    const done = <T,>(step: string) => (x: T) => { this.loaded = [...this.loaded, step]; return x; };
    try {
      this.db = await openDb();
      this.loaded = ["engine"];
      await loadSite();
      this.loaded = [...this.loaded, "site"];
      const [geos, vintages, ly, qy] = await Promise.all([
        registry(this.db).then(done("areas")),
        acsVintages(this.db).then(done("census")),
        lodesYears(this.db).then(done("jobs")),
        qcewYears(this.db).then(done("wages")),
      ]);
      this.geos = geos;
      this.vintages = vintages;
      this.lodesYears = ly;
      this.qcewYears = qy;
      this.readHash();
      window.addEventListener("hashchange", () => this.readHash());
      geojson("state"); // warm the cache for the area map in the context bar
      this.loadListed().catch((e) => console.error("Could not work out which areas to list:", e));
    } catch (e) {
      this.error = e instanceof Error ? e.message : String(e);
    }
  }

  readHash() {
    const h = parseHash(location.hash);
    const geo = h.id ? this.byId.get(h.id) : undefined;
    const type = (geo?.geo_type ?? (GEO_TYPES.some((t) => t.id === h.type) ? h.type : site.default_type)) as GeoType;
    this.type = type;
    this.id = geo?.geo_id ?? this.byId.get(site.defaults[type] ?? "")?.geo_id ?? this.geos.find((g) => g.geo_type === type)?.geo_id ?? "";
    this.cmp = h.cmp && h.cmp !== this.id && this.byId.has(h.cmp) ? h.cmp : "";
    const [tab, sub] = h.tab ? legacyTab(h.tab, h.sub ?? "") : ["", ""];
    this.tab = TABS.some((t) => t.id === tab) ? tab : "overview";
    this.sub = sub;
    this.page = h.page ?? "";
    this.chosen = this.years.includes(h.v ?? 0) ? h.v! : this.years.at(-1) ?? this.latestVintage;
  }

  writeHash() {
    const next = formatHash({ type: this.type, id: this.id, cmp: this.cmp, v: this.chosen, tab: this.tab, sub: this.sub, page: this.page });
    if (next !== location.hash) history.replaceState(null, "", next);
  }

  // Switch the main tab; each tab opens on its first sub-tab unless one is named.
  go(tab: string, sub = "") {
    this.page = ""; // a tab always leads back to the data, also from the documentation
    if (tab === this.tab) { if (sub) this.sub = sub; return; }
    const run = () => { this.tab = tab; this.sub = sub; };
    // To or from Overview the header changes between the plate and the compact bar: a view transition lets the name, the mark
    // and the year glide from one to the other.
    const doc = typeof document !== "undefined" ? (document as Document & { startViewTransition?: (cb: () => Promise<void>) => unknown }) : null;
    const still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (doc?.startViewTransition && !still && (tab === "overview") !== (this.tab === "overview")) doc.startViewTransition(async () => { run(); await tick(); });
    else run();
  }

  select(id: string) {
    const geo = this.byId.get(id);
    if (!geo) return;
    this.type = geo.geo_type;
    this.id = id;
    if (this.cmp === id) this.cmp = "";
    if (!this.years.includes(this.chosen)) this.chosen = this.years.at(-1) ?? this.chosen;
  }

  setCompare(id: string) {
    this.cmp = id === this.id ? "" : id;
    if (!this.years.includes(this.chosen)) this.chosen = this.years.at(-1) ?? this.chosen;
  }
}

export const app = new App();
