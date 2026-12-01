// Full browser playthrough of one week: `node tests/playthrough.js <week key>`. Turns on test mode (five taps on the logo),
// opens that week, then plays all seven days for real: the press-and-hold warm-up pins, the sure/not-sure gate, map, flag
// and multiple-choice answers, and the results screen. Prints each day's score and any page or console errors.
// Screenshots of each day's results go to $SHOTS (default /tmp).
const { chromium } = require('playwright');
const key = process.argv[2];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 400, height: 800 } }), errors = [];
  p.on('pageerror', e => errors.push(String(e)));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_|net::|Failed to load resource/i.test(m.text())) errors.push(m.text()); });
  await p.goto(process.env.URL || 'http://localhost:8765/', { waitUntil: 'load' });
  if (await p.$('#skip')) await p.click('#skip');
  for (let i = 0; i < 5; i++) await p.click('#logo h1');
  const wi = await p.evaluate(key => WEEKS.findIndex(w => w.key === key), key);
  if (wi < 0) throw new Error('no week ' + key);
  const res = [];
  for (let k = 0; k < 7; k++) {
    await p.evaluate(n => { selectDay(n); home(); }, wi * 7 + k);
    await p.click('#play');
    for (let c = 0; c < 3; c++) {
      await p.waitForSelector('#pinworld', { timeout: 30000 });
      await p.waitForTimeout(1500);
      const box = await (await p.$('#pinworld')).boundingBox();
      for (let tries = 0; tries < 15 && !(await p.$('#next')); tries++) {
        await p.mouse.move(box.x + box.width * (0.3 + Math.random() * 0.4), box.y + box.height * (0.3 + Math.random() * 0.4));
        await p.mouse.down(); await p.waitForTimeout(1100); await p.mouse.up(); await p.waitForTimeout(900);
      }
      await p.waitForSelector('#next', { timeout: 10000 });
      await p.waitForTimeout(700); await p.click('#next');
    }
    for (let q = 0; q < 20; q++) {
      await p.waitForSelector('#sure, .scorebubble', { timeout: 15000 });
      if (await p.$('.scorebubble')) break;
      await p.waitForTimeout(500); await p.click(Math.random() < 0.5 ? '#sure' : '#guess'); await p.waitForTimeout(900);
      if (await p.$('#qmap')) await p.evaluate(() => { const t = [...document.querySelectorAll('#qmap [data-st]')]; t[Math.floor(Math.random() * t.length)].dispatchEvent(new MouseEvent('click', { bubbles: true })); });
      else { const o = await p.$$('#opts button'); await o[Math.floor(Math.random() * o.length)].click(); }
      await p.waitForSelector('#next', { timeout: 10000 }); await p.waitForTimeout(700); await p.click('#next');
    }
    await p.waitForSelector('.scorebubble', { timeout: 15000 });
    res.push(await p.evaluate(() => ({ date: ymd(dateOf(G.n)), day: G.day.id, score: G.log.filter(l => l.ok).length, total: G.qs.length })));
    await p.screenshot({ path: `${process.env.SHOTS || '/tmp'}/play-${k}.png` });
  }
  console.log('errors:', JSON.stringify(errors));
  res.forEach(r => console.log(r.date, r.day, `${r.score}/${r.total}`));
  await b.close();
  process.exit(errors.length ? 1 : 0);
})();
