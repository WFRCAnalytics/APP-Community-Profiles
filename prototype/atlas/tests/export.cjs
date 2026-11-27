const { chromium } = require(require('path').join(__dirname, '../../../web/node_modules/playwright'));
(async () => {
  const b = await chromium.launch({ channel: 'msedge' }); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1600, height: 1000 }, acceptDownloads: true, colorScheme: 'dark' }); const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto((process.env.ATLAS_URL || 'http://127.0.0.1:8765/index.html') + '#4943660-compare-inc-housing'); await p.waitForSelector('.d-head'); await p.evaluate(() => { document.querySelector('#tips').hidden = true; S.peers = ['4940360']; update(); }); await p.waitForTimeout(1300);
  await p.click('.card.lead [data-export]'); await p.waitForTimeout(400); await p.screenshot({ path: require('path').join(__dirname, 'out', 'i-dlg.png') });
  await p.click('[data-xopt="fmt|csv"]'); await p.waitForTimeout(200); await p.screenshot({ path: require('path').join(__dirname, 'out', 'i-dlg-csv.png') });
  await p.click('[data-xopt="fmt|png"]'); await p.click('[data-xopt="size|slide"]'); await p.waitForTimeout(200);
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }).catch(() => null), p.click('#xsave')]); if (d) { await d.saveAs(require('path').join(__dirname, 'out', 'x-slide.png')); } else errs.push('no png');
  await p.keyboard.press('Escape');
  await p.click('[data-mexport]'); await p.waitForTimeout(500); await p.screenshot({ path: require('path').join(__dirname, 'out', 'i-map.png') });
  const [d2] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }).catch(() => null), p.click('#xsave')]); if (d2) await d2.saveAs(require('path').join(__dirname, 'out', 'x-map.png')); else errs.push('no map png');
  await p.keyboard.press('Escape');
  await p.click('[data-pexport]'); await p.waitForTimeout(200); await p.screenshot({ path: require('path').join(__dirname, 'out', 'i-page.png') });
  const [d3] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }).catch(() => null), p.click('[data-pexp="zip"]')]); if (d3) { await d3.saveAs(require('path').join(__dirname, 'out', 'x-page.zip')); console.log(d3.suggestedFilename()); } else errs.push('no zip');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
