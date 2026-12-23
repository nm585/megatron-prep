const { test } = require('node:test');
const assert = require('node:assert/strict');
const Collectives = require('../lesson/js/sims/collectives');
const Challenge = require('../lesson/js/sims/challenge');
const PTDP = require('../lesson/js/sims/ptdp');

test('send/recv copies data to matching receivers and preserves sender data', () => {
  const [before, after] = Collectives.frames('send');
  assert.deepEqual(before.values, [[1], [2], [3], [4]]);
  assert.deepEqual(after.transfers, [[0, 2], [1, 3]]);
  assert.deepEqual(after.values, [[1], [2], [3, 1], [4, 2]]);
});

test('reducing and gathering converge after two exchanges with disjoint peer groups', () => {
  const [, partial, combined] = Collectives.frames('reduce');
  assert.deepEqual(partial.values, [[3], [3], [7], [7]]);
  assert.deepEqual(combined.values, [[10], [10], [10], [10]]);
  const [, pairs, gathered] = Collectives.frames('gather');
  assert.deepEqual(pairs.values, [[1, 2], [1, 2], [3, 4], [3, 4]]);
  assert.deepEqual(gathered.values, Array.from({ length: 4 }, () => [1, 2, 3, 4]));
});

test('challenge reports allocation, model fit, placement and PTDP counts independently', () => {
  const singleServerGroups = { p: 4, t: 4, d: 4 };
  const expected = PTDP.cluster(singleServerGroups);
  assert.deepEqual(Challenge.assess(singleServerGroups), {
    used: 64, match: true, fits: true, crossesServers: false,
    microbatches: PTDP.MICRO, bubble: 3 / PTDP.MICRO, totals: expected.totals,
  });
  const crossServerGroups = Challenge.assess({ p: 1, t: 16, d: 4 });
  assert.equal(crossServerGroups.match, true);
  assert.equal(crossServerGroups.fits, true);
  assert.equal(crossServerGroups.crossesServers, true);
  assert.equal(crossServerGroups.bubble, 0);
  const tooSmall = Challenge.assess({ p: 1, t: 8, d: 8 });
  assert.equal(tooSmall.match, true);
  assert.equal(tooSmall.fits, false);
  const overBudget = Challenge.assess({ p: 8, t: 8, d: 2 });
  assert.equal(overBudget.match, false);
  assert.equal(overBudget.totals, null);
});
