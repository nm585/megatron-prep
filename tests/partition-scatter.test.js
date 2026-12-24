'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Partition = require('../lesson/js/sims/partition.js');
const Scatter = require('../lesson/js/sims/scatter.js');
const PTDP = require('../lesson/js/sims/ptdp.js');

test('partition assigns every GPU to the expected TP, DP and pipeline groups', () => {
  for (const p of [1, 2, 4]) for (const t of [1, 2, 4]) for (const d of [1, 2, 3]) {
    const c = { p, t, d }, cluster = PTDP.cluster(c), ids = new Set();
    const tpGroups = new Set(), dpGroups = new Set();
    for (let k = 0; k < d; k++) for (let s = 0; s < p; s++) for (let r = 0; r < t; r++) {
      const g = Partition.groups(c, k, s, r);
      assert.equal(g.gpu, PTDP.holds(cluster, s, r, k).gpu);
      assert.equal(ids.has(g.gpu), false);
      ids.add(g.gpu);
      assert.equal(g.tp.length, t);
      assert.equal(g.dp.length, d);
      assert.ok(g.tp.includes(g.gpu));
      assert.ok(g.dp.includes(g.gpu));
      assert.deepEqual(g.tp.filter(id => g.dp.includes(id)), [g.gpu]);
      tpGroups.add(g.tp.join(','));
      dpGroups.add(g.dp.join(','));
      for (let q = 0; q < t; q++) assert.deepEqual(Partition.groups(c, k, s, q).tp, g.tp);
      for (let q = 0; q < d; q++) assert.deepEqual(Partition.groups(c, q, s, r).dp, g.dp);
      assert.equal(g.prev, s === 0 ? null : Partition.id(c, k, s - 1, r));
      assert.equal(g.next, s === p - 1 ? null : Partition.id(c, k, s + 1, r));
    }
    assert.deepEqual([...ids].sort((a, b) => a - b), Array.from({length: p*t*d}, (_, i) => i+1));
    assert.equal(tpGroups.size, p*d);
    assert.equal(dpGroups.size, p*t);
    assert.deepEqual(Partition.totals(c), {tp: t > 1 ? p*d : 0, pp: p > 1 ? t*d : 0, dp: d > 1 ? p*t : 0});
  }
});

test('scatter/gather reduces redundant inter-node traffic without losing tensor pieces', () => {
  assert.equal(Scatter.BYTES, 2048 * 12288 * 2);
  assert.equal(Scatter.IB, 200e9 / 8);
  for (const t of [2, 4, 8]) {
    const full = Scatter.plan(t, false), opt = Scatter.plan(t, true);
    assert.equal(full.slots, t);
    assert.equal(opt.slots, 1);
    assert.equal(full.total, Scatter.BYTES * t);
    assert.equal(opt.total, Scatter.BYTES);
    assert.equal(full.perLink, Scatter.BYTES);
    assert.equal(opt.perLink, Scatter.BYTES / t);
    assert.equal(full.ms, opt.ms * t);
    const chunks = [];
    for (let r = 0; r < t; r++) {
      assert.deepEqual(Scatter.arrived(opt, r, 0.99), []);
      assert.deepEqual(Scatter.arrived(opt, r, 1), [r]);
      chunks.push(...Scatter.arrived(opt, r, 1));
      assert.deepEqual(Scatter.arrived(full, r, 0), []);
      assert.deepEqual(Scatter.arrived(full, r, t - 0.01), Array.from({length:t-1}, (_, i)=>i));
      assert.deepEqual(Scatter.arrived(full, r, t), Array.from({length:t}, (_, i)=>i));
    }
    assert.deepEqual(chunks, Array.from({length:t}, (_, i)=>i));
  }
  assert.equal(Scatter.transfers(8, 16), 224);
  assert.equal(Scatter.transfers(1, 16), 0);
});

test('each GPU gets a full-size partial output, whatever t is', () => {
  for (const t of [2, 4, 8]) {
    const { y, B, z } = Scatter.shapes(t);
    assert.equal(y[1], B[0]);
    assert.deepEqual([y[0], B[1]], z);
    assert.deepEqual(z, [2048, 12288]);
    assert.equal(z[0] * z[1] * 2, Scatter.BYTES);
    assert.equal(y[1] * t, 4 * 12288);
  }
});

test('the next layer takes the full output of this layer as its input', () => {
  for (const t of [2, 4, 8]) {
    const n = Scatter.nextShapes(t);
    assert.deepEqual(n.z, Scatter.shapes(t).z);
    assert.equal(n.z[1], n.W[0]);
    assert.deepEqual(n.out, [n.z[0], n.W[1]]);
  }
});
