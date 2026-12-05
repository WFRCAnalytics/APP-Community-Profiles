// Screenshots of the prototype: review shots (shot-*.png, gitignored) and the proposal's after shots (ba/after-*.jpg).
const { chromium } = require("D:/GitHub/APP-Community-Profiles/web/node_modules/playwright");
const path = require("path");
(async () => {
  const b = await chromium.launch({ channel: "msedge" });
  const url = require("url").pathToFileURL(path.join(__dirname, "index.html")).href;
  const errs = [];
  const shot = async (name, w, h, theme, fn, after) => {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on("pageerror", (e) => errs.push(name + ": " + e.message)); p.on("console", (m) => m.type() === "error" && errs.push(name + ": " + m.text()));
    await p.goto(url); await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await p.waitForTimeout(1400); if (fn) await fn(p); await p.waitForTimeout(900);
    await p.screenshot({ path: path.join(__dirname, `shot-${name}.png`) });
    if (after) await p.screenshot({ path: path.join(__dirname, "ba", `after-${after}.jpg`), type: "jpeg", quality: 62 });
    await p.close();
  };
  const tab = (t) => async (p) => { await p.click(`[data-tab="${t}"]`); };
  await shot("overview", 1440, 900, "light", tab("overview"), "overview");
  await shot("housing", 1440, 900, "light", tab("housing"), "housing");
  await shot("income", 1440, 900, "light", tab("income"), "income");
  await shot("income-dark", 1440, 900, "dark", tab("income"));
  await shot("overview-1024", 1024, 800, "light");
  await shot("phone", 390, 844, "light", null, "phone");
  await shot("phone-scroll", 390, 844, "light", async (p) => { await p.evaluate(() => scrollTo(0, 700)); });
  await shot("spread", 1440, 900, "light", async (p) => { await p.click('[data-strip="inc"]'); });
  await shot("proposal", 1280, 900, "light", async (p) => { await p.click(".goto"); });
  await shot("full", 1440, 900, "light", async (p) => { await p.setViewportSize({ width: 1440, height: 1900 }); });
  console.log("errors:", errs); await b.close();
})();
