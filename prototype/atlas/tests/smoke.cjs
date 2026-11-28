const { chromium } = require(require('path').join(__dirname, '../../../web/node_modules/playwright'));
const path = require('path');
(async () => {
  const dir = require('path').join(__dirname, 'out'), shots = process.argv[2] === 'shots', errs = [];
  const browser = await chromium.launch({ channel: 'msedge' });
  async function open(w, h, scheme, hash = '') {
    const p = await browser.newPage({ viewport: { width: w, height: h }, colorScheme: scheme || 'light' });
    p.on('pageerror', e => errs.push('pageerror: ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/404|fonts/.test(m.text())) errs.push('console: ' + m.text()); });
    await p.goto((process.env.ATLAS_URL || 'http://127.0.0.1:8765/index.html') + '' + hash);
    await p.waitForSelector('.d-head', { timeout: 30000 }); await p.evaluate(() => { const t = document.querySelector('#tips'); if (t) t.hidden = true; });
    return p;
  }
  const page = await open(1600, 1000);
  const town = await page.evaluate(() => Object.values(DATA.areas).find(a => a.kind === 'Town').id);
  const places = ['4943660', '4967000', '4972720', '4947290', '49011', '4976680', town];
  for (const pl of places) for (const v of ['compare', 'inside', 'commute', 'grow', 'scatter']) for (const tp of (v==='compare'?['overview','growth','housing','economy','access','people','sources']:['overview'])) {
    await page.evaluate(h => { location.hash = h; }, `${pl}-${v}-inc-${tp}`); await page.waitForTimeout(250);
    const txt = await page.evaluate(() => document.body.innerText);
    const m = txt.match(/.{0,50}(NaN|undefined|Infinity|\[object).{0,30}/); if (m) errs.push(`${pl}/${v}/${tp}: ${m[0].replace(/\n/g, ' ')}`);
    const bad = await page.evaluate(() => [...document.querySelectorAll('svg [d], svg [cx], svg [x]')].filter(e => /NaN|undefined/.test((e.getAttribute('d') || '') + (e.getAttribute('cx') || '') + (e.getAttribute('x') || ''))).length);
    if (bad) errs.push(`${pl}/${v}/${tp}: ${bad} svg attrs with NaN`);
    const ov = await page.evaluate(() => { const p = document.querySelector('.panel'); return p.scrollHeight - p.clientHeight; }); if (ov > 4 && tp !== 'overview' && tp !== 'sources') errs.push(`${pl}/${tp}: panel scrolls ${ov}px`); const sw = await page.evaluate(() => document.documentElement.scrollWidth); if (sw > 1600) errs.push(`${pl}/${v}/${tp}: overflow ${sw}`);
  }
  // interactions
  await page.evaluate(() => { location.hash = '4943660-compare-inc'; }); await page.waitForTimeout(300);
  await page.click('#q'); await page.keyboard.type('Ogd'); await page.waitForTimeout(150); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
  if (!/Ogden/.test(await page.textContent('h1'))) errs.push('search failed');
  await page.fill('#pq', 'Roy'); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
  if (!(await page.evaluate(() => S.peers.length))) errs.push('peer failed');
  await page.click('[data-topic="housing"]'); await page.waitForTimeout(300); await page.click('.tmain[data-m="rent"]'); await page.waitForTimeout(300);
  if ((await page.evaluate(() => S.m)) !== 'rent') errs.push('row->measure failed');
  await page.click('#mbtn'); await page.click('.menu [data-m="age"]'); await page.waitForTimeout(300);
  if ((await page.evaluate(() => S.m)) !== 'age') errs.push('menu failed');
  await page.click('[data-view="grow"]'); await page.waitForTimeout(900); await page.click('#play'); await page.waitForTimeout(1500);
  if ((await page.evaluate(() => S.year)) <= 2024) errs.push('play failed');
  await page.evaluate(() => { location.hash = '4943660-compare-inc-housing'; }); await page.waitForTimeout(300);
  await page.click('.info[data-src="burdenR"]'); await page.waitForTimeout(300);
  const sh = await page.evaluate(() => document.querySelector('#srcsheet').innerText); if (!/B25070_007E/.test(sh) || !/data.census.gov/.test(sh)) errs.push('source sheet missing content');
  await page.keyboard.press('Escape'); if (!(await page.evaluate(() => document.querySelector('#srcsheet').hidden))) errs.push('sheet did not close');
  await page.evaluate(() => openSource('index')); { const t = await page.evaluate(() => document.querySelector('#srcsheet').innerText); if (!/B19013/.test(t)) errs.push('index missing'); } await page.evaluate(() => closeSource());
  for (const k of ['f:pop','f:pop50','f:jobs','f:inc','c:pop','c:growIdx','c:idx','c:jobs','c:ato','c:pyramid','c:sectors','c:htype','c:mode','c:race','c:commute','c:plan', ...Object.keys(await page.evaluate(()=>X))]) { await page.evaluate(k => openSource(k), k); const t = await page.evaluate(() => document.querySelector('#srcsheet').innerText); if (/undefined|NaN/.test(t)) errs.push('sheet '+k+': '+t.match(/.{0,40}(undefined|NaN).{0,20}/)[0]); }
  await page.evaluate(() => closeSource());
  if (shots) {
    const shot = async (p, n) => { await p.evaluate(()=>{ if(!window.__keep) document.querySelector('#dossier').scrollTop=0; }); await p.waitForTimeout(1300); await p.screenshot({ path: path.join(dir, `a-${n}.png`) }); };
    for (const [h, n] of [['4943660-compare-inc-sources','t-sources'],['4943660-compare-val-housing','t-housing'],['4943660-compare-inc-economy','t-econ'],['4943660-compare-popg-growth','t-growth'],['4943660-compare-ato-access','t-access'],['4943660-compare-age-people','t-people'],['4943660-compare-inc', 'compare'], ['4943660-inside-inc', 'inside'], ['4943660-commute-inc', 'commute'], ['4943660-grow-inc', 'grow'], ['4943660-scatter-inc-val', 'scatter']]) {
      await page.evaluate(() => { S.peers = ['4940360', '4913850']; });
      await page.evaluate(h => { location.hash = h; }, h); await shot(page, n);
    }
    await page.evaluate(() => { location.hash = '4943660-compare-inc'; window.__keep=1; }); await page.waitForTimeout(500); await page.evaluate(()=>{document.querySelector('#dossier').scrollTop = 1100;}); await shot(page, 'dossier2');
    await page.evaluate(() => { document.querySelector('#dossier').scrollTop = 2300; }); await shot(page, 'dossier3'); await page.evaluate(()=>{window.__keep=0;});
    const dark = await open(1440, 900, 'dark', '#4967000-commute-inc'); await shot(dark, 'dark');
    const mob = await open(390, 860, 'light', '#4943660-compare-inc'); await shot(mob, 'mob');
    const sw = await mob.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('mobile overflow ' + sw);
  }
  console.log(errs.length ? [...new Set(errs)].join('\n') : 'no errors');
  await browser.close();
})();
