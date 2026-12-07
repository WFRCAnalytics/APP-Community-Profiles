// The curated contents of the report. The dashboard lets a reader pick any chart and any map; the report is a fixed document, so
// each page here names the tiles and the charts it carries; each chart takes the app's form for its data (model.ts share). A new chart
// reaches the PDF by being added to a page below.
import { SPECS, yearBuiltCategories } from "../lib/specs";
import {
  growth, jobsBy, languages, lodesTrend, pyramid, qcew, rate, share, trend, vehicleBars,
  type Ctx, type Loader, type Orientation,
} from "./model";

export type Source = "acs" | "lodes" | "qcew" | "pep" | "growth"; // growth: the loader's note names its sources

export interface PanelDef {
  title: string;
  note?: string;
  source?: Source;
  span?: Record<Orientation, [number, number]>;
  load: Loader;
  /** Used in this panel's place when `load` finds nothing (a table the Census does not publish for this kind of area). */
  instead?: PanelDef;
}

export interface GridPageDef {
  id: string;
  section: string;
  kicker: string;
  title: string;
  tiles?: { ids: string[]; jobs?: boolean };
  panels: PanelDef[];
}

/** Two rows tall in either orientation. */
const TALL: PanelDef["span"] = { portrait: [1, 2], landscape: [1, 2] };

const builtCategories = async (ctx: Ctx) => {
  const categories = await yearBuiltCategories(ctx.db, ctx.v);
  return { spec: { topic: "housing", den: ["B25034_001"], categories }, categories };
};

export const PAGES: GridPageDef[] = [
  {
    id: "overview", section: "Overview", kicker: "Overview", title: "At a glance",
    tiles: { ids: ["pop", "households", "housing_units", "jobs", "median_age", "median_income"] },
    panels: [
      { title: "Age and sex", span: TALL, note: "Share of the population in each 5-year age group.", load: pyramid() },
      { title: "Residents to 2065", source: "growth", load: growth("pop") },
      { title: "Median household income", load: trend("median_income") },
      { title: "Own or rent", load: share(SPECS.tenure) },
      { title: "Race and Hispanic origin", note: "Hispanic or Latino people of any race are one group.", load: share(SPECS.raceEthnicity, { sort: true, top: 6 }) },
    ],
  },
  {
    id: "people-age", section: "People", kicker: "People", title: "Age, sex and marital status",
    tiles: { ids: ["pop", "proj:pop", "median_age", "age18_64", "female"] },
    panels: [
      { title: "Age groups", load: share(SPECS.ageBands) },
      { title: "Sex", load: share(SPECS.sex) },
      { title: "Median age", load: trend("median_age") },
      { title: "Marital status (15 and over)", load: share(SPECS.marital) },
      { title: "Ages 18 to 64", load: trend("age18_64") },
      { title: "Residents to 2065", source: "growth", load: growth("pop") },
    ],
  },
  {
    id: "people-race", section: "People", kicker: "People", title: "Race, origin and moves",
    tiles: { ids: ["hispanic", "nh_white", "race_asian", "foreign_born", "movers"] },
    panels: [
      { title: "Race", load: share(SPECS.race, { sort: true }) },
      { title: "Hispanic or Latino origin", load: share(SPECS.ethnicity) },
      { title: "Where people were born", load: share(SPECS.nativity) },
      { title: "Where people lived a year ago", load: share(SPECS.mobility) },
      { title: "Foreign-born residents", load: trend("foreign_born") },
      { title: "Hispanic or Latino", load: trend("hispanic") },
    ],
  },
  {
    id: "people-language", section: "People", kicker: "People", title: "Language and health",
    tiles: { ids: ["disability", "uninsured", "veterans", "lep", "spanish_home"] },
    panels: [
      { title: "Languages spoken at home", note: "Languages other than English, share of people 5 and over.", load: languages() },
      { title: "English proficiency", note: "People who speak a language other than English at home.", load: share(SPECS.english) },
      { title: "Disability by age", note: "Share of each age group with a disability.", load: rate("disabilityByAge") },
      { title: "No health insurance by age", note: "Share of each age group without coverage.", load: rate("uninsuredByAge") },
      { title: "Veterans by age", note: "Share of civilians 18 and over who served.", load: rate("veteransByAge") },
      { title: "Speak English less than very well", load: trend("lep") },
    ],
  },
  {
    id: "households", section: "Households", kicker: "Households", title: "Households and cars",
    tiles: { ids: ["households", "proj:hh", "avg_hh_size", "living_alone", "renters", "fewer_vehicles"] },
    panels: [
      { title: "Household types", note: "Published from 2019.", load: share(SPECS.householdType) },
      { title: "Own or rent", load: share(SPECS.tenure) },
      { title: "Vehicles available", note: "Share of all households.", load: vehicleBars() },
      { title: "Internet access", note: "Published from 2017.", load: share(SPECS.internet) },
      { title: "Households to 2065", source: "growth", load: growth("hh") },
      { title: "Average household size", load: trend("avg_hh_size") },
    ],
  },
  {
    id: "housing-stock", section: "Housing", kicker: "Housing", title: "Homes",
    tiles: { ids: ["housing_units", "rental_vacancy", "owner_vacancy", "single_family", "multifamily", "crowded"] },
    panels: [
      { title: "Units in structure", load: share(SPECS.structure) },
      { title: "When homes were built", note: "Categories follow the Census definitions for this year.", load: share(builtCategories, { upright: true }) },
      { title: "Occupied and vacant", load: share(SPECS.occupancy) },
      { title: "Why homes are vacant", note: "Vacant units only.", load: share(SPECS.vacancyStatus) },
      { title: "People per room", note: "Occupied homes; more than 1.0 is usually called crowded.", load: share(SPECS.crowding) },
      { title: "Housing units", load: trend("housing_units") },
    ],
  },
  {
    id: "housing-prices", section: "Housing", kicker: "Housing", title: "Rents, values and cost burden",
    tiles: { ids: ["median_rent", "median_value", "median_income", "rent_burden", "severe_rent_burden", "owner_burden"] },
    panels: [
      { title: "Monthly gross rent", note: "Renter households paying cash rent. Published from 2015.", load: share(SPECS.rentBands) },
      { title: "Home value", note: "Owner-occupied homes, as the owner estimates it.", load: share(SPECS.valueBands) },
      { title: "Paying 30% or more of income, by household income", note: "Owners and renters; households with no income and renters paying no cash rent are left out. Published from 2010.", load: rate("costBurdenByIncome") },
      { title: "Median gross rent", load: trend("median_rent") },
      { title: "Median home value", load: trend("median_value") },
      { title: "Renters paying 30% or more", load: trend("rent_burden") },
    ],
  },
  {
    id: "income", section: "Income and poverty", kicker: "Income and poverty", title: "Income and poverty",
    tiles: { ids: ["median_income", "low_income", "high_income", "poverty", "snap"] },
    panels: [
      { title: "Household income", span: TALL, note: "Dollars of each year, not adjusted for inflation.", load: share(SPECS.income) },
      { title: "Median household income", load: trend("median_income") },
      { title: "Poverty status", load: share(SPECS.poverty) },
      { title: "Poverty by age", note: "Share of each age group below the poverty level.", load: rate("povertyByAge") },
      { title: "People below the poverty level", load: trend("poverty") },
    ],
  },
  {
    id: "education", section: "Education", kicker: "Education", title: "Education",
    tiles: { ids: ["bachelors", "grad", "no_hs", "enrolled", "college"] },
    panels: [
      { title: "Educational attainment (25 and over)", note: "Published from 2012.", load: share(SPECS.education) },
      { title: "School enrollment (3 and over)", load: share(SPECS.enrollment) },
      { title: "Bachelor's degree or more", load: trend("bachelors") },
      { title: "Graduate degree", load: trend("grad") },
      { title: "No high school diploma", load: trend("no_hs") },
      { title: "In college or graduate school", load: trend("college") },
    ],
  },
  {
    id: "jobs-workforce", section: "Jobs and economy", kicker: "Jobs and economy", title: "Workforce",
    tiles: { ids: ["unemployment", "labor_force"], jobs: true },
    panels: [
      { title: "Jobs by industry", source: "lodes", span: TALL, note: "Share of jobs located here.", load: jobsBy("industry", { sort: true, top: 12 }) },
      { title: "Jobs to 2065", source: "growth", load: growth("jobs") },
      { title: "Workers who live here over time", source: "lodes", note: "Workers by place of residence, all jobs.", load: lodesTrend("rac") },
      { title: "Employment status (16 and over)", note: "Published from 2011.", load: share(SPECS.employment) },
      { title: "Jobs by monthly earnings", source: "lodes", load: jobsBy("earnings") },
    ],
  },
  {
    id: "jobs-industries", section: "Jobs and economy", kicker: "Jobs and economy", title: "Workers and employers",
    panels: [
      { title: "Jobs by worker age", source: "lodes", load: jobsBy("age") },
      { title: "Jobs by worker education", source: "lodes", note: "Workers 30 and older.", load: jobsBy("education") },
      { title: "Industry of employed residents", span: TALL, note: "Where residents work, wherever the job is.", load: share(SPECS.residentIndustry, { sort: true, top: 12 }) },
      { title: "Establishments by industry", source: "qcew", note: "Private sector, each worksite counted once; the eight industries with the most.", load: qcew("estabs") },
      { title: "Average annual pay by industry", source: "qcew", note: "Private sector; the eight best-paid industries.", load: qcew("avg_annual_pay") },
    ],
  },
  {
    id: "commute", section: "Commute", kicker: "Commute", title: "How people travel to work",
    tiles: { ids: ["drive_alone", "transit", "walk_bike", "wfh", "mean_travel"] },
    panels: [
      { title: "How workers get to work, from here", note: "Workers who live in the area, wherever they work.", load: share(SPECS.commuteMode) },
      { title: "How workers get to work, to here", note: "Workers whose job is in the area, wherever they live; published for the state, counties and cities.", load: share(SPECS.commuteModeWork),
        instead: { title: "Workers who take transit", load: trend("transit") } },
      { title: "Travel time to work, from here", note: "Workers who live in the area, wherever they work.", load: share(SPECS.travelTime) },
      { title: "Travel time to work, to here", note: "Workers whose job is in the area, wherever they live; published for the state, counties and cities.", load: share(SPECS.travelTimeWork),
        instead: { title: "Commuting 45 minutes or more", load: trend("long_commute") } },
      { title: "Average commute (minutes)", load: trend("mean_travel") },
      { title: "When workers leave home", note: "Workers who live in the area and do not work from home, by the hour they leave.", load: share(SPECS.leaveTime, { upright: true }) },
    ],
  },
];

export const SOURCES: Record<Source, (ctx: Ctx) => string> = {
  acs: (ctx) => `Source: ${ctx.acs}.`,
  pep: () => "Source: Utah Population Committee estimates (Kem C. Gardner Policy Institute) from 2020, Census Population Estimates Program before 2020; the American Community Survey where neither is published.",
  lodes: (ctx) => `Source: LEHD LODES8, ${ctx.lodes}.`,
  qcew: (ctx) => `Source: BLS QCEW, ${ctx.qcew}.`,
  growth: () => "",
};
