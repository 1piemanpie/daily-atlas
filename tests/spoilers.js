// Global content check across every week: run `node tests/spoilers.js` with the site served on http://localhost:8765/
// (python3 -m http.server 8765 in the repo, after `python3 build.py`). Builds every day many times and checks that no
// question gives away a later one, that ids are unique, and that every flag, map answer, fact card and topic exists.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errors = [];
  p.on('pageerror', e => errors.push(String(e)));
  await p.goto(process.env.URL || 'http://localhost:8765/', { waitUntil: 'load' });
  const r = await p.evaluate(() => {
    const bad = [], warn = [], sizes = [], seen = {};
    let n = 0;
    WEEKS.forEach((w, wi) => w.days.forEach((d, k) => {
      for (const q of d.qs || []) {
        if (seen[q.id]) bad.push(`duplicate id ${q.id}`); seen[q.id] = 1;
        if (!TOPICS[q.t]) bad.push(`${q.id}: topic ${q.t}`);
        if (!FX[q.id]) bad.push(`${q.id}: no fact card`);
        const f = FX[q.id] || {};
        (f.f || []).forEach(c => { if (!FLAGS[c] || !FLAG_NAMES[c]) bad.push(`${q.id}: card flag ${c}`); });
        if (q.type === 'map') { if (!MAPS[w.map].shapes[q.ans]) bad.push(`${q.id}: map answer ${q.ans}`); }
        else if (q.type === 'flag') { if (q.opts.length !== 4) bad.push(`${q.id}: flag options`); q.opts.forEach(c => { if (!FLAGS[c] || !FLAG_NAMES[c]) bad.push(`${q.id}: flag ${c}`); }); }
        else if (!q.a || q.a.length !== 4) bad.push(`${q.id}: options`);
        if (q.a && q.a.some(o => o.toLowerCase().includes(d.name.toLowerCase()))) warn.push(`${q.id}: an option names ${d.name}`); // worth a look, not always a giveaway
        if (q.type === 'map' && q.ans === d.st) bad.push(`${q.id}: map answer is the day's own place`);
      }
      const N = wi * 7 + k;
      selectDay(N);
      for (let t = 0; t < 100; t++) {
        const qs = buildDay(d, N); n++; sizes.push(qs.length);
        qs.forEach((a, i) => qs.slice(i + 1).forEach(c => { if (reveals(a, c)) bad.push(`${d.id}: ${a.id} reveals ${c.id}`); }));
      }
    }));
    selectDay(TODAY);
    return { n, bad: [...new Set(bad)], warn, min: Math.min(...sizes), max: Math.max(...sizes) };
  });
  console.log(JSON.stringify(r), errors);
  await b.close();
  process.exit(r.bad.length || errors.length ? 1 : 0);
})();
