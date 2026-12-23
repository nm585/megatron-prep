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

test('without a flush an input sees different weights; with a flush it never does', () => {
  for (const p of [2, 3, 4]) {
    const now = Versions.run({ p, n: 8 }), flush = Versions.run({ p, n: 8, batch: 4 });
    for (const r of [now, flush]) { const slots = r.jobs.map(j => j.gpu + ':' + j.time); assert.equal(new Set(slots).size, slots.length); }
    for (let i = 0; i < 8; i++) {
      Versions.seen(flush, i).forEach(v => { assert.equal(v.forward, v.backward); assert.equal(v.forward, Math.floor(i / 4)); });
      Versions.seen(now, i).forEach(v => { assert.equal(v.backward, i); assert.equal(v.forward, Math.max(0, i + v.gpu - p + 1)); });
    }
    assert.equal(flush.total - now.total, 2 * p - 2);
  }
});
