import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const ready = async (page: Page) => {
  await page.waitForSelector(".tile-number", { timeout: 60_000 });
  await expect(page.locator(".tile-number").first()).not.toHaveText("–", { timeout: 30_000 });
};

// The guided tour offers itself on the homepage; every test but the tour's own opts out, as a returning visitor would.
test.beforeEach(async ({ page }, info) => {
  if (info.title.startsWith("tour")) return;
  await page.addInitScript(() => localStorage.setItem("wfrc-profiles-tour-off", "1"));
});

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // A blocked basemap (offline CI) is not an app error; everything else is.
  page.on("console", (m) => m.type() === "error" && !/tiles\.openfreemap|Failed to load resource|net::ERR/.test(m.text()) && errors.push(m.text()));
  return errors;
}

test("loads the overview for the default area with no errors", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await ready(page);
  await expect(page.getByRole("heading", { level: 2 })).toContainText("WFRC region (AOG)");
  await expect(page.getByRole("heading", { name: "Residents to 2065" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("the URL hash restores the area, view, year and tab", async ({ page }) => {
  await page.goto("/#type=county&id=49035&cmp=49&v=2022&tab=people");
  await ready(page);
  await expect(page.getByRole("heading", { level: 2 })).toContainText("Salt Lake County");
  await expect(page.locator("output")).toHaveText("2022");
  await expect(page.getByRole("tab", { name: "People" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("heading", { name: "Age and sex, 2022" })).toBeVisible();
  await page.getByRole("tab", { name: "Economy" }).click();
  await expect(page).toHaveURL(/tab=economy/);
  expect(page.url()).toContain("cmp=49");
});

test("search picks an area and the compare picker suggests areas of the same kind first", async ({ page }) => {
  await page.goto("/#type=county&id=49035");
  await ready(page);
  await page.getByRole("button", { name: /Search or browse areas/ }).click();
  // Places the list rules (config app.listed) leave out are not listed, but open from their address; Utah County's places are listed except Genola and Goshen.
  await page.getByRole("combobox", { name: "Search for an area" }).fill("logan");
  await expect(page.locator("#picker-list").getByRole("option")).toHaveCount(0);
  // The list rules: Utah County's places (Provo), single places added by id (Brigham City, Willard, Perry), and Genola and Goshen left out.
  const search = page.getByRole("combobox", { name: "Search for an area" });
  for (const [q, n] of [["provo", 1], ["brigham", 1], ["willard", 1], ["perry", 1], ["genola", 0], ["goshen", 0]] as const) {
    await search.fill(q);
    await expect(page.locator("#picker-list").getByRole("option")).toHaveCount(n);
  }
  await page.getByRole("combobox", { name: "Search for an area" }).fill("layton");
  await page.getByRole("option", { name: /^Layton/ }).first().click();
  await expect(page.getByRole("heading", { level: 2 })).toContainText("Layton");
  await page.goto("/#type=place&id=4962470");
  await ready(page);
  await expect(page.getByRole("heading", { level: 2 })).toContainText("Provo");
  await page.goto("/#type=county&id=49035");
  await ready(page);
  await page.getByRole("button", { name: /Compare with another area/ }).click();
  const first = page.locator("#picker-list").getByRole("option").first();
  await expect(page.getByText("Counties like Salt Lake County")).toBeVisible();
  await expect(first).toContainText("County");
  await page.getByRole("option", { name: /^Utah State/ }).click();
  await expect(page).toHaveURL(/cmp=49/);
});

test("a panel with a history can switch from the chosen year to every year", async ({ page }) => {
  await page.goto("/#type=county&id=49035&tab=people&sub=race");
  await ready(page);
  await page.getByRole("region", { name: "Race and Hispanic origin" }).getByRole("tab", { name: "Race", exact: true }).click();
  const race = page.getByRole("region", { name: "Race", exact: true });
  await race.getByRole("button", { name: "Trend" }).click();
  await expect(page.getByRole("region", { name: "Race over time" })).toBeVisible();
  await page.getByRole("region", { name: "Race over time" }).getByRole("button", { name: "Snapshot" }).click();
  await expect(page.getByRole("region", { name: "Race", exact: true })).toBeVisible();
});

test("every chart has a table view, and the indicators table downloads as CSV", async ({ page }) => {
  await page.goto("/#type=county&id=49035&tab=people&sub=race");
  await ready(page);
  const card = page.getByRole("region", { name: "Race and Hispanic origin" });
  await card.getByRole("button", { name: "More for Race and Hispanic origin" }).click();
  await card.getByRole("menuitem", { name: "Show as a table" }).click();
  await expect(card.getByRole("table")).toBeVisible();
  await page.getByRole("tab", { name: "Indicators" }).click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download CSV" }).click()]);
  expect(download.suggestedFilename()).toMatch(/salt-lake-county-2024-profile\.csv/);
});

test("the documentation page renders in the app", async ({ page }) => {
  await page.goto("/#page=methods");
  await expect(page.getByRole("heading", { level: 2, name: /documentation/i })).toBeVisible({ timeout: 60_000 });
});

test("Overview has the full plate; other tabs have the compact bar, and Overview pins it on scroll", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await expect(page.locator(".plate")).toBeVisible();
  await expect(page.locator(".ctx-bar")).toHaveAttribute("inert", "");
  await page.mouse.wheel(0, 900);
  await expect(page.locator(".ctx-bar.show")).toBeVisible();
  await expect(page.locator(".ctx-bar")).not.toHaveAttribute("inert", "");
  await page.getByRole("tab", { name: "People" }).click();
  await expect(page.locator(".plate")).toHaveCount(0);
  await expect(page.locator(".ctx-bar h2")).toHaveText("WFRC region (AOG)");
});

test("the / key opens the area search", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.keyboard.press("/");
  await expect(page.getByRole("dialog").locator('input[type="search"]')).toBeFocused();
});

test("the Sources panel says how each key figure was made", async ({ page }) => {
  // No chips on the figures: the panel lists each one with its source and method. The WFRC region's figures are sums of blocks.
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Help" }).click();
  await page.getByRole("menuitem", { name: "Sources for this page" }).click();
  const panel = page.getByRole("complementary", { name: "Sources for this page" });
  await expect(panel).toBeVisible();
  const entry = panel.locator(".ent-btn").filter({ hasText: "Households" }).first();
  await expect(entry).toContainText("WFRC aggregate");
  await entry.click();
  await expect(panel.locator(".how").first()).toContainText("sum of whole Census blocks");
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
});

for (const scheme of ["light", "dark"] as const) {
  for (const tab of ["overview", "people", "economy"]) {
    test(`no axe violations on ${tab} in ${scheme} mode`, async ({ browser }) => {
      const context = await browser.newContext({ colorScheme: scheme, viewport: { width: 1440, height: 900 } });
      await context.addInitScript(() => localStorage.setItem("wfrc-profiles-tour-off", "1")); // beforeEach does not reach its own context
      const page = await context.newPage();
      const errors = watchErrors(page);
      await page.goto(`/#type=county&id=49035&cmp=49&tab=${tab}`);
      await ready(page);
      await page.waitForFunction(() => !document.querySelector(".loading"));
      const result = await new AxeBuilder({ page }).disableRules(["scrollable-region-focusable"]).analyze();
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([]);
      expect(errors).toEqual([]);
      await context.close();
    });
  }
}

// The area plate sits above the sheet and the page scrolls; the panels below it keep about one screen of height, so no chart is squeezed.
test("every tab's panels fit the 1440 by 900 window (Overview keeps its tall sheet), without sideways overflow", async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const tab of ["overview", "people", "housing", "economy", "around", "indicators", "map"]) {
    await page.goto(`/#type=county&id=49035&cmp=49&tab=${tab}`);
    await ready(page).catch(() => page.waitForSelector(".screen"));
    await page.waitForFunction(() => !document.querySelector(".loading"));
    const measure = () => page.evaluate(() => { const b = (document.querySelector(".tab > .g, .tab > .pn, .screen > .pn") as HTMLElement).getBoundingClientRect(); return { h: b.height, bottom: b.bottom + scrollY }; });
    // Overview keeps a tall sheet; the other tabs take the rest of the window (at least 520px, or 360px for a single panel: the map and
    // the indicators) and fit on one 900px screen. The cards are sized once the figures above them have loaded, so this waits for the
    // layout to settle.
    const floor = tab === "map" || tab === "indicators" ? 360 : 520;
    if (tab === "overview") expect((await measure()).h, tab).toBeGreaterThanOrEqual(620);
    else await expect.poll(async () => { const r = await measure(); return r.h >= floor && (r.bottom <= 901 || r.h < floor + 1); }, { message: `${tab}: fits, or stops at the ${floor}px floor` }).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), tab).toBe(true);
  }
});

test("on a phone the page scrolls as one column without sideways overflow", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(() => localStorage.setItem("wfrc-profiles-tour-off", "1")); // beforeEach does not reach its own context
  const page = await context.newPage();
  await page.goto("/");
  await ready(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await context.close();
});

test("each tab has topic sub-tabs, kept in the address, and the Commute flow map has its place", async ({ page }) => {
  await page.goto("/#type=county&id=49035&tab=people");
  await ready(page);
  await page.getByRole("tab", { name: "Diversity" }).click();
  await expect(page).toHaveURL(/sub=diversity/);
  const race = page.getByRole("region", { name: "Race", exact: true });
  await page.getByRole("tab", { name: "Getting around" }).click();
  await page.getByRole("tab", { name: "Where they go" }).click();
  await expect(page.getByRole("region", { name: "Commute flow map" })).toBeVisible();
});

test("links made before the rail was regrouped open the same page", async ({ page }) => {
  await page.goto("/#type=county&id=49035&tab=income&sub=poverty");
  await ready(page);
  await expect(page.getByRole("tab", { name: "Economy" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tab", { name: "Poverty", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/tab=economy&sub=poverty/);
});

test("the Commute flow map shows live-and-work, commute in and out, draws the lines and has a table", async ({ page }) => {
  // A 900px-tall window: in a shorter one the figures drop their small print (see FlowMap.svelte), which is checked by the next test.
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors = watchErrors(page);
  await page.goto("/#type=county&id=49035&tab=commute&sub=flows");
  await ready(page);
  const panel = page.getByRole("region", { name: "Commute flow map" });
  for (const label of ["Live and work here", "Commute in", "Commute out", "Net commuters"]) await expect(panel.getByText(label, { exact: true })).toBeVisible();
  await expect(panel.getByText(/of resident workers/).first()).toBeVisible();
  // MapLibre draws one canvas and deck.gl (Flowmap.gl) a second one on top.
  await expect(panel.locator("canvas")).toHaveCount(2, { timeout: 30_000 });
  // Which lines to draw: two joined toggles, both on to start; the one left on stays on.
  const work = panel.getByRole("button", { name: "Where residents work" }), live = panel.getByRole("button", { name: "Where workers live" });
  await expect(work).toHaveAttribute("aria-pressed", "true");
  await expect(live).toHaveAttribute("aria-pressed", "true");
  await live.click();
  await expect(live).toHaveAttribute("aria-pressed", "false");
  await work.click();
  await expect(work).toHaveAttribute("aria-pressed", "true");
  await panel.getByRole("button", { name: "Table", exact: true }).click();
  const table = panel.getByRole("table");
  await expect(table.getByRole("columnheader", { name: "Lives in" })).toBeVisible();
  await expect(table.getByRole("row", { name: /Utah County/ }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("the Commute flow map says so for areas without commute flows", async ({ page }) => {
  await page.goto("/#type=state&id=49&tab=commute&sub=flows");
  await ready(page);
  await expect(page.getByRole("region", { name: "Commute flow map" }).getByText(/Commute flows are published for/)).toBeVisible();
});

for (const scheme of ["light", "dark"] as const) {
  test(`no axe violations on the Commute flow map in ${scheme} mode`, async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: scheme, viewport: { width: 1440, height: 900 } });
    await context.addInitScript(() => localStorage.setItem("wfrc-profiles-tour-off", "1")); // beforeEach does not reach its own context
    const page = await context.newPage();
    const errors = watchErrors(page);
    await page.goto("/#type=county&id=49035&tab=commute&sub=flows");
    await ready(page);
    await expect(page.getByRole("region", { name: "Commute flow map" }).locator("canvas")).toHaveCount(2, { timeout: 30_000 });
    const result = await new AxeBuilder({ page }).disableRules(["scrollable-region-focusable"]).analyze();
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([]);
    expect(errors).toEqual([]);
    await context.close();
  });
}

// The PDF report: built in the browser from the same data, in both orientations, with a comparison. Portrait builds the full
// profile (every section); landscape builds the default, the two-page brief.
for (const [orientation, box, preset] of [["portrait", "[0 0 612 792]", "Full profile"], ["landscape", "[0 0 792 612]", "Two-page brief"]] as const) {
  test(`downloads a ${orientation} PDF report: ${preset}`, async ({ page }) => {
    test.setTimeout(180_000);
    const errors = watchErrors(page);
    await page.goto("/#type=county&id=49035&cmp=49049&v=2024");
    await ready(page);
    await page.getByRole("button", { name: /PDF report/ }).click();
    await page.getByRole("button", { name: new RegExp(`^${preset}`) }).click();
    await page.getByRole("button", { name: new RegExp(orientation, "i") }).click();
    const [download] = await Promise.all([page.waitForEvent("download", { timeout: 150_000 }), page.getByRole("button", { name: "Download PDF" }).click()]);
    expect(download.suggestedFilename()).toBe(`WFRC-Community-Profile_salt-lake-county-vs-utah-county_2024_${orientation}.pdf`);
    const bytes = await (await import("node:fs/promises")).readFile((await download.path())!);
    const text = bytes.toString("latin1");
    expect(text.startsWith("%PDF")).toBe(true);
    expect(text).toContain(`/MediaBox ${box}`);
    const pages = (text.match(/\/Type\s*\/Page(?!s)/g) ?? []).length;
    if (preset === "Two-page brief") expect(pages).toBe(2);
    else { expect(pages).toBeGreaterThan(15); expect(bytes.length).toBeGreaterThan(200_000); }
    expect(errors).toEqual([]);
  });
}

test("the report panel adds, removes and reorders sections", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: /PDF report/ }).click();
  await page.getByRole("button", { name: /^Two-page brief/ }).click();
  const chosen = page.getByRole("list", { name: "Sections in the report" });
  await page.locator("#sec-education").check();
  await expect(chosen.getByRole("listitem")).toHaveCount(3);
  await page.getByRole("button", { name: "Move Education earlier" }).click();
  await expect(chosen.getByRole("listitem").nth(1)).toContainText("Education");
  await expect(page.getByRole("button", { name: /^Two-page brief/ })).toHaveAttribute("aria-pressed", "false");
  await page.locator("#sec-education").uncheck();
  await expect(page.getByRole("button", { name: /^Two-page brief/ })).toHaveAttribute("aria-pressed", "true");
});

for (const scheme of ["light", "dark"] as const) {
  test(`no axe violations on the PDF report panel in ${scheme} mode`, async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: scheme, viewport: { width: 1440, height: 900 } });
    // Its own context, so the opt-out in beforeEach does not reach it: without this the tour can open mid-test on a slow run.
    await context.addInitScript(() => localStorage.setItem("wfrc-profiles-tour-off", "1"));
    const page = await context.newPage();
    await page.goto("/#type=county&id=49035");
    await ready(page);
    await page.getByRole("button", { name: /PDF report/ }).click();
    await expect(page.getByRole("dialog", { name: "Download a PDF report" })).toBeVisible();
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([]);
    await context.close();
  });
}

// The poster is one fixed 24 by 36 inch page.
for (const [orientation, box] of [["portrait", "[0 0 1728 2592]"], ["landscape", "[0 0 2592 1728]"]] as const) {
  test(`downloads a ${orientation} poster`, async ({ page }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    await page.goto("/#type=county&id=49035&cmp=49049&v=2024");
    await ready(page);
    await page.getByRole("button", { name: /PDF report/ }).click();
    await page.getByRole("button", { name: "Poster", exact: true }).click();
    await page.getByRole("button", { name: new RegExp(orientation, "i") }).click();
    const [download] = await Promise.all([page.waitForEvent("download", { timeout: 90_000 }), page.getByRole("button", { name: "Download PDF" }).click()]);
    expect(download.suggestedFilename()).toBe(`WFRC-Community-Profile_salt-lake-county-vs-utah-county_2024_poster_${orientation}.pdf`);
    const text = (await (await import("node:fs/promises")).readFile((await download.path())!)).toString("latin1");
    expect(text.startsWith("%PDF")).toBe(true);
    expect(text).toContain(`/MediaBox ${box}`);
    expect(errors).toEqual([]);
  });
}

test("tour: Skip only closes it for the visit, Don't show this again is remembered, Tour replays it", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  const pop = page.locator(".driver-popover");
  await expect(pop).toBeVisible({ timeout: 10_000 });
  await expect(pop).toContainText("Pick an area");
  await pop.getByRole("button", { name: "Next" }).click();
  await expect(pop).toContainText("Categories");
  await pop.getByRole("button", { name: "Skip tour" }).click();
  await expect(pop).toHaveCount(0);
  // Skip does not opt out: it comes back on the next visit.
  await page.reload();
  await ready(page);
  await expect(pop).toBeVisible({ timeout: 10_000 });
  // Walk to the topic tabs (this opens People), then on to the end; the tour returns to the overview.
  for (let i = 0; i < 2; i++) await pop.getByRole("button", { name: "Next" }).click(); // search and rail on the overview
  await expect(pop).toContainText("Topics within a category");
  await expect(page.getByRole("tab", { name: "People" })).toHaveAttribute("aria-selected", "true");
  await pop.getByRole("button", { name: "Don't show this again" }).click();
  await expect(pop).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Overview" })).toHaveAttribute("aria-selected", "true");
  await page.reload();
  await ready(page);
  await page.waitForTimeout(2000);
  await expect(pop).toHaveCount(0);
  // Help, Take the tour clears the choice and starts it again.
  await page.getByRole("button", { name: "Help" }).click();
  await page.getByRole("menuitem", { name: "Take the tour" }).click();
  await expect(pop).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("wfrc-profiles-tour-off"))).toBeNull();
  await page.keyboard.press("Escape");
  await expect(pop).toHaveCount(0);
});

// On the map, a click picks an area and a Shift-click compares it with the open one (MapLibre's Shift-drag zoom box once swallowed
// the Shift-click). Tooele County sits at the left of the Wasatch Front frame when Salt Lake County is open.
test("on the map a click selects an area and a Shift-click compares it", async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 950 });
  await page.goto("/#type=county&id=49035&tab=map");
  const canvas = page.locator("canvas.maplibregl-canvas").first();
  await expect(canvas).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(4000); // the shapes are drawn and the first fit has settled
  const box = (await canvas.boundingBox())!;
  const at = { x: box.width * 0.15, y: box.height * 0.3 };
  await canvas.click({ position: at, modifiers: ["Shift"] });
  await expect(page).toHaveURL(/id=49035&cmp=49045/);
  await page.goto("/#type=county&id=49035&tab=map");
  await page.waitForTimeout(1500);
  await canvas.click({ position: at });
  await expect(page).toHaveURL(/id=49045/);
  expect(page.url()).not.toContain("cmp=");
});

// The compass faces north and levels the tilt; it does not move the zoom (the button below it zooms to the selected area).
test("the map's compass leaves the zoom alone", async ({ page }) => {
  await page.goto("/#type=county&id=49035&tab=map");
  const scale = page.locator(".maplibregl-ctrl-scale").first();
  await expect(scale).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(4000);
  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.waitForTimeout(1200);
  const zoomed = await scale.textContent();
  await page.getByRole("button", { name: "Face north and level the tilt" }).click();
  await page.waitForTimeout(1200);
  expect(await scale.textContent()).toBe(zoomed);
  await page.getByRole("button", { name: "Zoom to the selected area" }).click();
  await page.waitForTimeout(1200);
  expect(await scale.textContent()).not.toBe(zoomed);
});

// A Shift-drag on the map zooms to the box that was drawn.
test("on the map a Shift-drag zooms to the box", async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 950 });
  await page.goto("/#type=county&id=49035&tab=map");
  const canvas = page.locator("canvas.maplibregl-canvas").first();
  const scale = page.locator(".maplibregl-ctrl-scale").first();
  await expect(canvas).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(4000);
  const before = await scale.textContent();
  const box = (await canvas.boundingBox())!;
  await page.keyboard.down("Shift");
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.4);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.6, { steps: 8 });
  await page.mouse.up();
  await page.keyboard.up("Shift");
  await page.waitForTimeout(1500);
  expect(await scale.textContent()).not.toBe(before);
  expect(page.url()).not.toContain("cmp=");
});

// The legend box has a Transparency slider that fades the shading so the basemap beneath can be read; it starts at 0%.
test("the map legend's Transparency slider fades the shading", async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 950 });
  await page.goto("/#type=county&id=49035&tab=map");
  await expect(page.locator("canvas.maplibregl-canvas").first()).toBeVisible({ timeout: 60_000 });
  const slider = page.getByRole("slider", { name: "Transparency" });
  await expect(slider).toHaveValue("0");
  await slider.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveValue("20");
  await expect(page.locator(".mapcard output")).toHaveText("20%");
});
