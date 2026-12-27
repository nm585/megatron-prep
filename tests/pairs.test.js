const { test } = require('node:test');
const assert = require('node:assert/strict');
const Pairs = require('../lesson/js/sims/pairs.js');

test('groups follow the order TP, then PP, then DP, on two servers of eight', () => {
  assert.deepEqual(Pairs.groups({ t: 8, p: 2, d: 1 }, 7), { tp: [0, 1, 2, 3, 4, 5, 6, 7], prev: null, next: 15, dp: [] });
  assert.deepEqual(Pairs.groups({ t: 1, p: 4, d: 4 }, 7), { tp: [], prev: 6, next: null, dp: [3, 7, 11, 15] });
  assert.equal(Pairs.crosses([0, 1, 2, 3, 4, 5, 6, 7]), false);
  assert.equal(Pairs.crosses([7, 15]), true);
});

test('the bubble is (p − 1)/m with m = b′/d, as in §3.3.1', () => {
  assert.equal(Pairs.follow({ t: 1, p: 16, d: 1 }, 7).bubble, 15 / 64);
  assert.equal(Pairs.follow({ t: 1, p: 4, d: 4 }, 7).bubble, (16 - 4) / 64);
  assert.equal(Pairs.follow({ t: 16, p: 1, d: 1 }, 7).bubble, 0);
});

test('TP across servers uses the slow link in every operation, DP only once per batch', () => {
  const tp = Pairs.follow({ t: 16, p: 1, d: 1 }, 7), mixed = Pairs.follow({ t: 8, p: 1, d: 2 }, 7);
  assert.equal(tp.inside, 0);
  assert.equal(tp.betweenTimes, 4 * 96 * 64);
  assert.equal(mixed.betweenTimes, 1);
  assert.ok(mixed.inside > 0 && mixed.between < tp.between);
  assert.equal(Pairs.follow({ t: 8, p: 2, d: 1 }, 7).betweenTimes, 2 * 64);
});
