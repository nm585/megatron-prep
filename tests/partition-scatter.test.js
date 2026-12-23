const { test } = require('node:test'); const assert = require('node:assert/strict');
const P = require('../lesson/js/sims/partition'), S = require('../lesson/js/sims/scatter'), PTDP = require('../lesson/js/sims/ptdp');
test('every GPU is in exactly one TP group and one DP group, and numbering matches PTDP', () => {
  for (const c of [{ p: 4, t: 2, d: 2 }, { p: 2, t: 4, d: 3 }, { p: 1, t: 1, d: 1 }]) {
    const cl = PTDP.cluster(c), seen = new Set(), tp = new Set(), dp = new Set();
    for (let k = 0; k < c.d; k++) for (let s = 0; s < c.p; s++) for (let r = 0; r < c.t; r++) {
      const g = P.groups(c, k, s, r); assert.equal(g.gpu, PTDP.holds(cl, s, r, k).gpu); seen.add(g.gpu); tp.add(g.tp.join()); dp.add(g.dp.join());
      assert.ok(g.tp.includes(g.gpu) && g.dp.includes(g.gpu)); if (g.next) assert.equal(P.groups(c, k, s + 1, r).prev, g.gpu);
    }
    assert.equal(seen.size, c.p * c.t * c.d); assert.equal(tp.size, c.p * c.d); assert.equal(dp.size, c.p * c.t);
  }
});
test('scatter/gather sends 1/t per link, the whole tensor once in total, and every piece arrives', () => {
  for (const t of [2, 4, 8]) {
    const a = S.plan(t, false), b = S.plan(t, true);
    assert.equal(a.perLink, S.BYTES); assert.equal(a.total, t * S.BYTES); assert.equal(b.perLink, S.BYTES / t); assert.equal(b.total, S.BYTES);
    assert.ok(Math.abs(a.ms / b.ms - t) < 1e-9); assert.equal(S.arrived(a, 0, t).length, t); assert.equal(S.arrived(a, 0, 1).length, 1);
    assert.deepEqual([...new Set(Array.from({ length: t }, (_, r) => S.arrived(b, r, 1)).flat())].length, t);
  }
});
