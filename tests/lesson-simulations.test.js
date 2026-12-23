const { test } = require('node:test');
const assert = require('node:assert/strict');
const Schedule = require('../lesson/js/sims/schedule');
const PTDP = require('../lesson/js/sims/ptdp');

test('pipeline schedules match the bubble formula and serialize work on every GPU', () => {
  for (const p of [2, 4, 8]) {
    for (const m of [p, 2 * p, 4 * p]) {
      for (const [kind, v] of [['gpipe', 1], ['1f1b', 1], ['1f1b', 2], ['1f1b', 4]]) {
        for (const tb of [1, 2]) {
          const s = Schedule.run({ kind, p, m, v, tb });
          const caseName = JSON.stringify({ kind, p, m, v, tb });
          assert.equal(s.jobs.length, 2 * p * m * v, caseName);
          assert.ok(Math.abs(s.bubble - (p - 1) / (v * m)) < 1e-12, caseName);
          for (let gpu = 0; gpu < p; gpu++) {
            const jobs = s.jobs.filter(job => job.gpu === gpu).sort((a, b) => a.start - b.start);
            for (let i = 1; i < jobs.length; i++) {
              assert.ok(jobs[i - 1].end <= jobs[i].start, caseName);
            }
            assert.equal(Schedule.stashAt(s, gpu, s.total), 0, caseName);
            if (kind === 'gpipe') assert.equal(s.peak[gpu], m, caseName);
            if (kind === '1f1b' && v === 1) assert.ok(s.peak[gpu] <= p, caseName);
          }
        }
      }
    }
  }
});

test('interleaving requires the microbatch count to be a multiple of the GPU count', () => {
  assert.throws(() => Schedule.run({ kind: '1f1b', p: 4, m: 6, v: 2 }), /multiple of p/);
});

test('PTD-P communication counts end at the computed totals', () => {
  for (const p of [1, 2, 4]) {
    for (const t of [1, 2, 4]) {
      for (const d of [1, 2, 3]) {
        const cluster = PTDP.cluster({ p, t, d });
        assert.deepEqual(PTDP.counts(cluster, 0), { tp: 0, pp: 0, dp: 0 });
        assert.deepEqual(PTDP.counts(cluster, cluster.end), cluster.totals);
        assert.equal(PTDP.counts(cluster, cluster.compute).dp, 0);
      }
    }
  }
});
