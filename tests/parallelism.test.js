const { test } = require('node:test');
const assert = require('node:assert/strict');
const DP = require('../js/sims/dp');
const PP = require('../js/sims/pp');
const TP = require('../js/sims/tp');

const tolerance = 1e-12;

test('DP averages per-GPU gradients and updates like a single full batch', () => {
  const initialWeight = 1;
  const single = DP.step([initialWeight]);
  for (const count of [1, 2, 4, 8]) {
    const parallel = DP.step(Array(count).fill(initialWeight));
    assert.deepEqual(parallel.shards.flat(), DP.DATA);
    assert.ok(Math.abs(parallel.avg - single.avg) < tolerance);
    for (const weight of parallel.next) {
      assert.ok(Math.abs(weight - single.next[0]) < tolerance);
    }
  }
});

test('DP without synchronization applies each local gradient independently', () => {
  const initial = [1, 1];
  const lr = 0.1;
  const { next, local } = DP.step(initial, { sync: false, lr });
  assert.notEqual(local[0], local[1]);
  assert.deepEqual(next, initial.map((weight, index) => weight - lr * local[index]));
});

test('PP executes each microbatch in order without overlapping work on any stage', () => {
  for (const cuts of [[], [6], [4, 8], [3, 6, 9], [1, 5, 11]]) {
    for (const micro of [1, 2, 3, 4, 6, 12]) {
      const batch = 12;
      const schedule = PP.schedule({ cuts, batch, micro });
      assert.equal(schedule.jobs.length, micro * (cuts.length + 1));
      for (const [stage, { size }] of schedule.stages.entries()) {
        const jobs = schedule.jobs.filter(job => job.stage === stage);
        assert.deepEqual(jobs.map(job => job.micro), Array.from({ length: micro }, (_, i) => i));
        for (const [index, job] of jobs.entries()) {
          assert.equal(job.end - job.start, size * batch / micro);
          if (index > 0) assert.ok(jobs[index - 1].end <= job.start);
        }
      }
      for (let index = 0; index < micro; index++) {
        const pipeline = schedule.jobs.filter(job => job.micro === index);
        assert.deepEqual(pipeline.map(job => job.stage), schedule.stages.map((_, stage) => stage));
        for (let stage = 1; stage < pipeline.length; stage++) {
          assert.ok(pipeline[stage - 1].end <= pipeline[stage].start);
        }
      }
      assert.equal(schedule.total, Math.max(...schedule.jobs.map(job => job.end)));
    }
  }
});

function maxDifference(actual, expected) {
  assert.equal(actual.length, expected.length);
  return Math.max(...actual.flatMap((row, i) => {
    assert.equal(row.length, expected[i].length);
    return row.map((value, j) => Math.abs(value - expected[i][j]));
  }));
}

test('TP with column sharding produces the same output as the full MLP', () => {
  const single = TP.single();
  for (const count of [1, 2, 4]) {
    assert.ok(maxDifference(TP.byColumns(count).Z, single.Z) < tolerance);
  }
});

test('TP with row sharding must sum partial results before GeLU', () => {
  const single = TP.single();
  assert.ok(maxDifference(TP.byRows(1).wrong, single.Y) < tolerance);
  for (const count of [2, 4]) {
    const { right, wrong } = TP.byRows(count);
    assert.ok(maxDifference(right, single.Y) < tolerance);
    assert.ok(maxDifference(wrong, single.Y) > tolerance);
    assert.ok(maxDifference(TP.byRows(count).Z, single.Z) < tolerance);
  }
});

test('DP with a weight matrix: averaged gradients equal the full-batch gradient', () => {
  const single = DP.stepM([DP.W0]);
  for (const count of [1, 2, 4, 8]) {
    const parallel = DP.stepM(Array(count).fill(DP.W0));
    assert.deepEqual(parallel.shards.flat(), DP.MDATA);
    for (const W of parallel.next) W.forEach((row, i) => row.forEach((w, j) => assert.ok(Math.abs(w - single.next[0][i][j]) < tolerance)));
  }
  const loose = DP.stepM([DP.W0, DP.W0], { sync: false });
  assert.notDeepEqual(loose.next[0], loose.next[1]);
});

test('TP basics: the slide example, cut by columns and by rows, gives X·W', () => {
  const full = TP.mul(TP.CX, TP.CW);
  assert.deepEqual(full, [[20, 40], [80, 180], [140, 320], [200, 460]]);
  const c = TP.colLinear(), r = TP.rowLinear();
  assert.deepEqual(c.Y, full);
  assert.deepEqual(r.Y, full);
  assert.deepEqual(c.parts.map(p => p.Y), [[[20], [80], [140], [200]], [[40], [180], [320], [460]]]);
  assert.deepEqual(r.parts.map(p => p.Y), [[[0, 0], [20, 60], [40, 120], [60, 180]], [[20, 40], [60, 120], [100, 200], [140, 280]]]);
});

test('DP with a weight matrix: each GPU computes Y = X·W on its own rows, and G is the mean of xᵀ(xW − y)', () => {
  const r = DP.stepM([DP.W0, DP.W0]);
  assert.deepEqual(r.X[0], DP.MDATA.slice(0, 8).map(s => s.x));
  assert.deepEqual(r.Y[0], r.X[0].map(([a, b]) => [a * DP.W0[0][0] + b * DP.W0[1][0], a * DP.W0[0][1] + b * DP.W0[1][1]]));
  const s = DP.MDATA[0], I = [[1, 0], [0, 1]], e = [s.x[0] - s.y[0], s.x[1] - s.y[1]];
  assert.deepEqual(DP.mgrad(I, s), [[s.x[0] * e[0], s.x[0] * e[1]], [s.x[1] * e[0], s.x[1] * e[1]]]);
});
