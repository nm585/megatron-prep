'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const Traffic = require('../lesson/js/sims/traffic.js'), Versions = require('../lesson/js/sims/versions.js');

test('traffic follows the formulas of sections 3.2 and 3.3', () => {
  const { l, h, s, params } = Traffic.GPT3, bsh = s * h, B = 2;
  for (const p of [1, 4, 12]) for (const t of [1, 2, 4, 8]) for (const d of [1, 2, 8]) for (const m of [8, 32]) {
    const x = Traffic.plan({ p, t, d, m }), near = (a, b) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, b), `${a} ${b}`);
    near(x.tp.total, 8 * bsh * (t - 1) / t * (l / p) * m * B);
    near(x.pp.total, p > 1 ? 2 * bsh * m * B : 0);
    near(x.dp.total, 2 * params / (p * t) * (d - 1) / d * B);
    assert.equal(x.dp.times, d > 1 ? 1 : 0); assert.equal(x.gpus, p * t * d);
  }
});

test('without a flush a microbatch sees different weights; with a flush it never does (the 1F1B schedule of Figure 4)', () => {
  globalThis.Schedule = globalThis.Schedule || require('../lesson/js/sims/schedule.js');
  const now = Versions.run({ p: 4, n: 16 }), flush = Versions.run({ p: 4, n: 16, batch: 8 });
  // אין שתי פעולות באותו זמן על אותו device
  for (const r of [now, flush]) for (let g = 0; g < 4; g++) { const js = r.jobs.filter(j => j.gpu === g).sort((a, b) => a.start - b.start); js.slice(1).forEach((j, k) => assert.ok(j.start >= js[k].end - 1e-9)); }
  for (let i = 0; i < 16; i++) Versions.seen(flush, i).forEach(v => { assert.equal(v.forward, v.backward); assert.equal(v.forward, Math.floor(i / 8)); });
  // בלי flush: microbatch 1 בטוח, ו-microbatch 5 עובר ב-device 1 קדימה עם v1 וחוזר ל-v4
  Versions.seen(now, 0).forEach(v => assert.equal(v.forward, v.backward));
  assert.deepEqual(Versions.seen(now, 4)[0], { gpu: 0, forward: 1, backward: 4 });
  // כמו בפיגר 4: batch של 8 עם backward פי 2 נגמר ב-flush אחרי 33 יחידות זמן
  assert.equal(flush.flushes[0], 33); assert.ok(flush.total > now.total);
});
