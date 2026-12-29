// בדיקת עשן: סימולטור הגרסאות (שלב 1F1B בהרצאה) מצייר בלי שגיאה, עם DOM מזויף
const test = require('node:test'), assert = require('node:assert'), path = require('node:path');
test('versionsSim draws the schedule without throwing', () => {
  globalThis.window = globalThis;
  globalThis.Versions = require(path.join(__dirname, '../lesson/js/sims/versions.js'));
  require(path.join(__dirname, '../lesson/js/versions-view.js'));
  const nodes = [];
  const mk = () => { const n = { children: [], setAttribute() {}, append(...c) { this.children.push(...c); }, querySelector() { return { scrollWidth: 2000, clientWidth: 500, scrollLeft: 0 }; }, clientWidth: 900, innerHTML: '' }; nodes.push(n); return n; };
  window.versionsSim(mk(), { make: mk, choice() {} });
  const svg = nodes.map(n => n.innerHTML).find(h => h.includes('class="full"'));
  assert.ok(svg && svg.includes('class="idle"'), 'schedule svg is drawn');
  assert.ok(nodes.some(n => n.innerHTML.includes('Device 4')), 'device labels are drawn');
});
