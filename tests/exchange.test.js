const { test } = require('node:test');
const assert = require('node:assert/strict');
const X = require('../lesson/js/sims/exchange.js');

test('send/recv: stage 2 gets exactly the activations of its partner, then gradients come back', () => {
  const [a, b, c] = X.frames('send');
  assert.deepEqual(a.items[2], []);
  assert.deepEqual(b.items[2][0].M, a.items[0][0].M);
  assert.deepEqual(b.items[3][0].M, a.items[1][0].M);
  assert.deepEqual(c.items[0][1].M, c.items[2][1].M);
});

test('all-reduce: every GPU ends with the full sum, the same size as each part', () => {
  const last = X.frames('reduce').at(-1);
  for (const items of last.items) assert.deepEqual(items.at(-1).M, [[16, 20]]);
  assert.deepEqual(X.total(), [[16, 20]]);
});

test('all-gather: every GPU ends with the whole matrix, nothing added', () => {
  const f = X.frames('gather');
  assert.equal(f[0].items[1][0].M[0].filter(v => v !== null).length, 1);
  for (const items of f.at(-1).items) assert.deepEqual(items[0].M, X.FULL);
});
