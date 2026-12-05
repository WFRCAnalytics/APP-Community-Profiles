const { chromium } = require("D:/GitHub/APP-Community-Profiles/web/node_modules/playwright");
(async () => {
  const b = await chromium.launch({ channel: "msedge" });
  const url = require("url").pathToFileURL(require("path").join(__dirname, "index.html")).href;
  const errs = [];
  const shot = async (name, w, h, theme, fn) => {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on("pageerror", (e) => errs.push(name + ": " + e.message)); p.on("console", (m) => m.type() === "error" && errs.push(name + ": " + m.text()));
    await p.goto(url); if (theme) await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await p.waitForTimeout(1200); if (fn) await fn(p); await p.waitForTimeout(500);
    await p.screenshot({ path: require("path").join(__dirname, `shot-${name}.png`) }); await p.close();
  };
  await shot("overview", 1440, 900, "light");
  await shot("housing", 1440, 900, "light", async (p) => { await p.click('[data-tab="housing"]'); });
  await shot("income-dark", 1440, 900, "dark", async (p) => { await p.click('[data-tab="income"]'); });
  await shot("pins", 1440, 900, "light", async (p) => { await p.click("#pinsBtn"); });
  await shot("phone", 390, 844, "light");
  await shot("proposal", 1280, 900, "light", async (p) => { await p.click("#v-doc"); });
  await shot("spread", 1440, 900, "light", async (p) => { await p.click('[data-strip="inc"]'); });
  console.log("errors:", errs); await b.close();
})();
