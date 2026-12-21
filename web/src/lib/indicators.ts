// Every headline indicator in one list. It drives the value tiles, the map metrics and the Indicators table, so a
// number is defined once. `num`/`den` are ACS variable codes (summed); a median uses `num` alone.
//
//   type  count  one variable, a count
//         median one variable, a median (WFRC areas interpolate it from brackets; its margin of error is built from the bracket margins)
//         share  sum(num) / sum(den)
// `map: true` marks indicators that can color the map (one topic, available for tracts).
import type { FormatId } from "./format";

export interface Indicator {
  id: string;
  label: string;
  topic: string;
  type: "count" | "median" | "share";
  num: string[];
  den?: string[];
  minus?: string[];
  format: FormatId;
  map: boolean;
  group: string;
  ratio?: boolean;  // a share whose numerator is not part of its denominator (average household size, mean travel time)
  since?: number;   // first vintage whose table layout the codes describe; earlier vintages have no value
  short?: string;   // a shorter label for narrow key figures in the PDF, used only where the full label does not fit
}

const v = (table: string, ...n: number[]) => n.map((i) => `${table}_${String(i).padStart(3, "0")}`);
const range = (table: string, a: number, b: number) => v(table, ...Array.from({ length: b - a + 1 }, (_, i) => a + i));

const P = "Population";
const H = "Households and housing";
const I = "Income and education";
const C = "Commuting";

export const INDICATORS: Indicator[] = [
  { id: "pop", label: "Population", topic: "population", type: "count", num: v("B01001", 1), format: "int", map: true, group: P },
  { id: "median_age", label: "Median age", topic: "population", type: "median", num: v("B01002", 1), format: "one", map: true, group: P },
  { id: "under18", label: "Under 18", topic: "population", type: "share", num: [...v("B01001", 3, 4, 5, 6), ...v("B01001", 27, 28, 29, 30)], den: v("B01001", 1), format: "pct", map: true, group: P },
  { id: "age18_64", label: "Ages 18 to 64", topic: "population", type: "share", num: [...range("B01001", 7, 19), ...range("B01001", 31, 43)], den: v("B01001", 1), format: "pct", map: true, group: P },
  { id: "age65", label: "Age 65 and over", topic: "population", type: "share", num: [...range("B01001", 20, 25), ...range("B01001", 44, 49)], den: v("B01001", 1), format: "pct", map: true, group: P },
  { id: "nh_white", label: "White, not Hispanic", short: "White, not Hispanic", topic: "population", type: "share", num: v("B03002", 3), den: v("B03002", 1), format: "pct", map: true, group: P },
  { id: "foreign_born", label: "Foreign-born residents", short: "Foreign-born", topic: "population", type: "share", num: v("B05002", 13), den: v("B05002", 1), format: "pct", map: true, group: P },
  { id: "movers", label: "Moved in the past year", topic: "population", type: "share", num: v("B07003", 7, 10, 13, 16), den: v("B07003", 1), format: "pct", map: true, group: P },
  { id: "veterans", label: "Veterans", topic: "population", type: "share", since: 2010, num: v("B21001", 2), den: v("B21001", 1), format: "pct", map: true, group: P },
  { id: "never_married", label: "Never married (15 and over)", topic: "population", type: "share", num: v("B12001", 3, 12), den: v("B12001", 1), format: "pct", map: true, group: P },
  { id: "uninsured", label: "People without health insurance", short: "No health insurance", topic: "social", type: "share", num: v("B27001", 5, 8, 11, 14, 17, 20, 23, 26, 29, 33, 36, 39, 42, 45, 48, 51, 54, 57), den: v("B27001", 1), format: "pct", map: true, group: P },
  { id: "female", label: "Women", topic: "population", type: "share", num: v("B01001", 26), den: v("B01001", 1), format: "pct", map: true, group: P },
  { id: "hispanic", label: "Hispanic or Latino", topic: "population", type: "share", num: v("B03003", 3), den: v("B03003", 1), format: "pct", map: true, group: P },
  { id: "disability", label: "People with a disability", short: "With a disability", topic: "social", type: "share", num: v("B18101", 4, 7, 10, 13, 16, 19, 23, 26, 29, 32, 35, 38), den: v("B18101", 1), format: "pct", map: true, group: P },
  { id: "lep", label: "Speak English less than very well", short: "Limited English", topic: "social", type: "share", num: v("C16001", ...Array.from({ length: 12 }, (_, k) => 5 + 3 * k)), den: v("C16001", 1), format: "pct", map: true, group: P },
  { id: "race_white", label: "White alone", topic: "population", type: "share", num: v("B02001", 2), den: v("B02001", 1), format: "pct", map: true, group: P },
  { id: "race_black", label: "Black or African American", topic: "population", type: "share", num: v("B02001", 3), den: v("B02001", 1), format: "pct", map: true, group: P },
  { id: "race_asian", label: "Asian", topic: "population", type: "share", num: v("B02001", 5), den: v("B02001", 1), format: "pct", map: true, group: P },
  { id: "race_two", label: "Two or more races", topic: "population", type: "share", num: v("B02001", 8), den: v("B02001", 1), format: "pct", map: true, group: P },
  { id: "spanish_home", label: "Speak Spanish at home", short: "Spanish at home", topic: "social", type: "share", num: v("C16001", 3), den: v("C16001", 1), format: "pct", map: true, group: P },
  { id: "households", label: "Households", topic: "households", type: "count", num: v("B25003", 1), format: "int", map: true, group: H },
  { id: "married", label: "Married-couple households", topic: "households", type: "share", since: 2019, num: v("B11012", 2), den: v("B11012", 1), format: "pct", map: true, group: H },
  { id: "avg_hh_size", label: "Avg household size", short: "Avg household size", topic: "households", type: "share", ratio: true, num: v("B25008", 1), den: v("B25003", 1), format: "one", map: true, group: H },
  { id: "living_alone", label: "One-person households", short: "Living alone", topic: "households", type: "share", since: 2019, num: v("B11012", 9, 14), den: v("B11012", 1), format: "pct", map: true, group: H },
  { id: "renters", label: "Renter households", topic: "households", type: "share", num: v("B25003", 3), den: v("B25003", 1), format: "pct", map: true, group: H },
  // Households with at least one worker and fewer vehicles than workers (B08203): 1 worker and none; 2 workers and 0 or 1; 3 or more
  // workers and 0 to 2. The top band is "3 or more workers", so 3 or more workers with 3 vehicles are left out: a slight undercount.
  { id: "fewer_vehicles", label: "Households with fewer vehicles than workers", short: "Fewer vehicles than workers", topic: "households", type: "share", since: 2010, num: v("B08203", 14, 20, 21, 26, 27, 28), den: v("B08203", 13, 19, 25), format: "pct", map: true, group: H },
  { id: "no_vehicle", label: "Households with no vehicle", short: "No-vehicle households", topic: "households", type: "share", num: [...v("B25044", 3), ...v("B25044", 10)], den: v("B25044", 1), format: "pct", map: true, group: H },
  { id: "no_internet", label: "Households with no internet access", short: "No internet access", topic: "social", type: "share", num: v("B28002", 13), den: v("B28002", 1), format: "pct", map: true, group: H },
  { id: "housing_units", label: "Housing units", topic: "housing", type: "count", num: v("B25002", 1), format: "int", map: true, group: H },
  { id: "single_family", label: "Single-family detached homes", short: "Single-family detached", topic: "housing", type: "share", num: v("B25024", 2), den: v("B25024", 1), format: "pct", map: true, group: H },
  { id: "multifamily", label: "Homes in buildings of 2+ units", short: "Homes in 2+ unit buildings", topic: "housing", type: "share", num: range("B25024", 4, 9), den: v("B25024", 1), format: "pct", map: true, group: H },
  { id: "mobile_home", label: "Mobile homes", topic: "housing", type: "share", num: v("B25024", 10), den: v("B25024", 1), format: "pct", map: true, group: H },
  { id: "crowded", label: "Homes with more than 1 person per room", short: "Over 1 person per room", topic: "housing", type: "share", num: v("B25014", 5, 6, 7, 11, 12, 13), den: v("B25014", 1), format: "pct", map: true, group: H },
  // The Census's vacancy rates (as published in DP04): for rent over renter-occupied plus for rent plus rented, not occupied; for sale
  // over owner-occupied plus for sale plus sold, not occupied. The occupied counts by tenure come from B25106 (its totals equal B25003).
  { id: "rental_vacancy", label: "Rental vacancy rate", short: "Rental vacancy", topic: "housing", type: "share", since: 2010, num: v("B25004", 2), den: [...v("B25106", 24), ...v("B25004", 2, 3)], format: "pct", map: true, group: H },
  { id: "owner_vacancy", label: "Homeowner vacancy rate", short: "Homeowner vacancy", topic: "housing", type: "share", since: 2010, num: v("B25004", 4), den: [...v("B25106", 2), ...v("B25004", 4, 5)], format: "pct", map: true, group: H },
  { id: "vacant", label: "Vacant housing units", topic: "housing", type: "share", num: v("B25002", 3), den: v("B25002", 1), format: "pct", map: true, group: H },
  { id: "median_rent", label: "Median gross rent", topic: "housing", type: "median", num: v("B25064", 1), format: "money", map: true, group: H },
  { id: "median_value", label: "Median home value", topic: "housing", type: "median", num: v("B25077", 1), format: "money", map: true, group: H },
  { id: "severe_rent_burden", label: "Renters paying 50%+ of income", short: "Renters paying 50%+", topic: "housing", type: "share", num: v("B25070", 10), den: v("B25070", 1), minus: v("B25070", 11), format: "pct", map: true, group: H },
  { id: "rent_burden", label: "Renters paying 30%+ of income", short: "Renters paying 30%+", topic: "housing", type: "share", num: range("B25070", 7, 10), den: v("B25070", 1), minus: v("B25070", 11), format: "pct", map: true, group: H },
  { id: "owner_burden", label: "Owners paying 30%+ of income", short: "Owners paying 30%+", topic: "housing", type: "share", num: [...v("B25091", 8, 9, 10, 11), ...v("B25091", 19, 20, 21, 22)], den: v("B25091", 1), minus: v("B25091", 12, 23), format: "pct", map: true, group: H },
  { id: "median_income", label: "Median household income", short: "Median income", topic: "income", type: "median", num: v("B19013", 1), format: "money", map: true, group: I },
  { id: "low_income", label: "Households under $25,000", short: "Income under $25,000", topic: "income", type: "share", num: range("B19001", 2, 5), den: v("B19001", 1), format: "pct", map: true, group: I },
  { id: "high_income", label: "Households at $100,000 or more", short: "Income $100,000+", topic: "income", type: "share", num: range("B19001", 14, 17), den: v("B19001", 1), format: "pct", map: true, group: I },
  { id: "snap", label: "Households on SNAP or public assistance", short: "On SNAP or public assistance", topic: "income", type: "share", num: v("B19058", 2), den: v("B19058", 1), format: "pct", map: true, group: I },
  { id: "poverty", label: "People below poverty", topic: "income", type: "share", num: v("B17001", 2), den: v("B17001", 1), format: "pct", map: true, group: I },
  { id: "bachelors", label: "Adults with a bachelor's degree or more", short: "Bachelor's or more", topic: "education", type: "share", num: range("B15003", 22, 25), den: v("B15003", 1), format: "pct", map: true, group: I },
  { id: "no_hs", label: "Adults without a high school diploma", short: "No high school diploma", topic: "education", type: "share", num: range("B15003", 2, 16), den: v("B15003", 1), format: "pct", map: true, group: I },
  { id: "grad", label: "Adults with a graduate degree", topic: "education", type: "share", num: v("B15003", 23, 24, 25), den: v("B15003", 1), format: "pct", map: true, group: I },
  { id: "college", label: "People in college or graduate school", topic: "education", type: "share", num: v("B14001", 8, 9), den: v("B14001", 1), format: "pct", map: true, group: I },
  { id: "enrolled", label: "People enrolled in school", topic: "education", type: "share", num: range("B14001", 3, 9), den: v("B14001", 1), format: "pct", map: true, group: I },
  { id: "unemployment", label: "Unemployment rate", topic: "employment", type: "share", num: v("B23025", 5), den: v("B23025", 3), format: "pct", map: true, group: I },
  { id: "labor_force", label: "In the labor force", topic: "employment", type: "share", num: v("B23025", 2), den: v("B23025", 1), format: "pct", map: true, group: I },
  { id: "mean_travel", label: "Avg commute time (min)", topic: "commute", type: "share", ratio: true, num: v("B08013", 1), den: v("B08301", 1), minus: v("B08301", 21), format: "one", map: true, group: C },
  { id: "drive_alone", label: "Workers who drive alone", topic: "commute", type: "share", num: v("B08301", 3), den: v("B08301", 1), format: "pct", map: true, group: C },
  { id: "transit", label: "Workers who take transit", topic: "commute", type: "share", num: v("B08301", 10), den: v("B08301", 1), format: "pct", map: true, group: C },
  { id: "wfh", label: "Workers who work at home", topic: "commute", type: "share", num: v("B08301", 21), den: v("B08301", 1), format: "pct", map: true, group: C },
  { id: "long_commute", label: "Workers commuting 45+ minutes", short: "Commuting 45+ min", topic: "commute", type: "share", num: v("B08303", 11, 12, 13), den: v("B08303", 1), format: "pct", map: true, group: C },
  { id: "walk_bike", label: "Workers who walk or bike", topic: "commute", type: "share", num: v("B08301", 18, 19), den: v("B08301", 1), format: "pct", map: true, group: C },
];

export const BY_ID: Record<string, Indicator> = Object.fromEntries(INDICATORS.map((i) => [i.id, i]));

// Every ACS variable an indicator reads, as a flat list.
export const variablesOf = (ind: Indicator): string[] => [...ind.num, ...(ind.den ?? []), ...(ind.minus ?? [])];

export type GeoType = "aog" | "mpo" | "tdm" | "rpo" | "fws" | "county" | "place" | "state";

// The geography types a reader can pick, in menu order.
export const GEO_TYPES: { id: GeoType; label: string; plural: string; custom: boolean }[] = [
  { id: "aog", label: "WFRC region (Association of Governments)", plural: "regions", custom: true },
  { id: "mpo", label: "Metropolitan Planning Organization", plural: "MPOs", custom: true },
  { id: "tdm", label: "TDM", plural: "boundaries", custom: true },
  { id: "rpo", label: "Rural Planning Organization", plural: "RPOs", custom: true },
  { id: "fws", label: "Workshop area", plural: "workshop areas", custom: true },
  { id: "county", label: "County", plural: "counties", custom: false },
  { id: "place", label: "City or town", plural: "places", custom: false },
  { id: "state", label: "State", plural: "states", custom: false },
];
export const TYPE_LABEL: Record<string, string> = Object.fromEntries(GEO_TYPES.map((t) => [t.id, t.label]));

/** The change in an indicator since the last 5-year estimate that does not overlap the one shown (2015–19 for 2020–24), as the
 * Census Bureau advises: points for a share, the difference for an average or median age, otherwise percent. */
export function changeSince(id: string, now: number | null | undefined, then: number | null | undefined, v: number): { text: string; since: string } | undefined {
  const ind = BY_ID[id];
  if (!ind || now == null || then == null) return undefined;
  const d = now - then, sign = d >= 0 ? "+" : "−", since = `since ${v - 9}–${String(v - 5).slice(2)}`;
  if (ind.format === "pct") return { text: `${sign}${Math.abs(d * 100).toFixed(1)} points`, since };
  if (ind.format === "one") return { text: `${sign}${Math.abs(d).toFixed(1)}${id === "median_age" ? " years" : ""}`, since };
  if (!then) return undefined;
  return { text: `${sign}${Math.abs((d / then) * 100).toFixed(1)}%`, since };
}
