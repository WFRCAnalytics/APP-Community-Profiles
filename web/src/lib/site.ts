// Names and defaults from data/meta/app.json (written by the pipeline's export step from config/config.yml), so nothing here is
// specific to one state or organization. The values below are only what shows before that file loads.
import { dataUrl } from "./db";

export interface Site {
  title: string;
  organization: string;
  default_type: string;
  defaults: Record<string, string>;
  benchmarks: string[];
  region_labels: Record<string, string>;
  custom_types: string[];
  custom_since: number;
  outside_id: string;
  state: { abbr: string; fips: string; name: string };
  peers: { counties: string[]; label: string };
  listed: { counties: string[]; places: string[] };
}

export const site: Site = {
  title: "Community Profiles", organization: "", default_type: "state", defaults: {}, benchmarks: [], region_labels: {},
  custom_types: [], custom_since: 0, outside_id: "other", state: { abbr: "", fips: "", name: "" }, peers: { counties: [], label: "" },
  listed: { counties: [], places: [] },
};

export async function loadSite(): Promise<void> {
  Object.assign(site, await (await fetch(dataUrl("meta/app.json"))).json());
}
