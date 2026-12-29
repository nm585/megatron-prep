// המילון של שני האתרים (js/glossary-data.js, lesson/js/glossary-data.js)
const test = require('node:test'), assert = require('node:assert/strict');
const load = p => { delete globalThis.GLOSSARY; delete require.cache[require.resolve(p)]; return require(p); };
const home = load('../js/glossary-data.js'), cls = load('../lesson/js/glossary-data.js');
const terms = g => g.sections.flatMap(s => s.items);

test('every entry has a term and a short explanation, in both dictionaries', () => {
  for (const g of [home, cls]) for (const it of terms(g)) { assert.ok(it.term.trim()); assert.ok(it.html.trim().length > 10, it.term); }
});
test('the class dictionary includes every term of the home dictionary', () => {
  const c = new Set(terms(cls).map(it => it.term));
  for (const it of terms(home)) assert.ok(c.has(it.term), it.term);
});
test('the home dictionary keeps the teaching boundary: no schedules, no bubble formula, no collectives other than all-reduce', () => {
  const text = JSON.stringify(home);
  for (const w of [/gpipe/i, /1f1b/i, /interleav/i, /all-gather/i, /scatter/i, /point-to-point/i, /p − 1/, /broadcast/i]) assert.ok(!w.test(text), String(w));
});
