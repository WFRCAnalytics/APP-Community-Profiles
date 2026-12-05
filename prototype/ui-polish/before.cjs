// Screenshots of the current app (the dev server on 5173) for the proposal's before-and-after sliders.
const { chromium } = require("D:/GitHub/APP-Community-Profiles/web/node_modules/playwright");
const path = require("path");
(async () => {
  const b = await chromium.launch({ channel: "msedge" });
  const cases = [["overview", 1440, 900], ["housing", 1440, 900], ["income", 1440, 900], ["overview", 390, 844, "phone"]];
  for (const [tab, w, h, tag] of cases) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.addInitScript(() => { localStorage.setItem("wfrc-profiles-tour-off", "1"); localStorage.setItem("wfrc-profiles-theme", "light"); });
    await p.goto(`http://localhost:5173/#type=place&id=4943660${tag ? "" : "&cmp=4940360"}&tab=${tab}`); await p.waitForSelector(".ctx"); await p.waitForTimeout(4000);
    await p.screenshot({ path: path.join(__dirname, "ba", `before-${tag ?? tab}.jpg`), type: "jpeg", quality: 62 });
    await p.close();
  }
  await b.close();
})();
