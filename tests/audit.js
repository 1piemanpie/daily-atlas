// One week's reveal audit: `node tests/audit.js <week key>` (e.g. ita). Lists every same-day pair where one question's
// text, options or fact card names another's answer, then every mutual clash anywhere in the week (those can't share the recap).
const { chromium } = require('playwright');
const key = process.argv[2];
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errors = [];
  p.on('pageerror', e => errors.push(String(e)));
  await p.goto(process.env.URL || 'http://localhost:8765/', { waitUntil: 'load' });
  const out = await p.evaluate(key => {
    const w = WEEKS.find(w => w.key === key); if (!w) return ['no week ' + key];
    const lines = [], all = w.days.flatMap(d => (d.qs || []).map(q => allQs[q.id]));
    w.days.forEach(d => (d.qs || []).forEach(a => d.qs.forEach(c => { if (a !== c && reveals(allQs[a.id], allQs[c.id])) lines.push(`${d.id}: ${a.id} reveals ${c.id} (${answerOf(allQs[c.id])})`); })));
    lines.push('recap mutual: ' + all.flatMap((a, i) => all.slice(i + 1).filter(c => reveals(a, c) && reveals(c, a)).map(c => a.id + '/' + c.id)).join(' '));
    lines.push(w.days.filter(d => !d.recap).map(d => { const m = d.qs.find(q => q.type === 'map'); return m.id + '=' + answerOf(allQs[m.id]); }).join(', '));
    return lines;
  }, key);
  console.log(out.join('\n')); console.log('errors', errors);
  await b.close();
})();
