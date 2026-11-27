const { chromium } = require(require('path').join(__dirname, '../../../web/node_modules/playwright'));
(async () => {
  const b = await chromium.launch({ channel: 'msedge' }); const out = [];
  for (const [w, h] of [[1440, 900], [1600, 1000], [1920, 1080], [1280, 800]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto((process.env.ATLAS_URL || 'http://127.0.0.1:8765/index.html') + '#4943660-compare-inc-overview'); await p.waitForSelector('.d-head');
    for (const pl of ['4943660', '4967000', '4972720']) for (const t of ['overview', 'growth', 'housing', 'economy', 'access', 'people']) {
      await p.evaluate(h => { location.hash = h; }, `${pl}-compare-inc-${t}`); await p.waitForTimeout(250);
      const o = await p.evaluate(() => { const q = document.querySelector('.panel'); return q.scrollHeight - q.clientHeight; }); if (o > 2) out.push(`${w}x${h} ${pl} ${t}: ${o}`);
    }
  }
  console.log(out.join('\n') || 'all fit'); await b.close();
})();
