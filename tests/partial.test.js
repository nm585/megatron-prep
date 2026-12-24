const { test } = require('node:test');
const assert = require('node:assert/strict');
const Partial = require('../lesson/js/sims/partial.js');

test('the partial results of the GPUs add up to the full product', () => {
  const { y, B, product, partials, sum } = Partial, P = partials(y, B);
  assert.deepEqual(product(y, B), [12, 8, 9, 13]);
  assert.deepEqual(sum(P), product(y, B));
  assert.deepEqual(P.map(r => r[0]), [2, 5, 1, 4]);
});

test('every GPU covers all output positions, and none has a finished value', () => {
  const P = Partial.partials(Partial.y, Partial.B), z = Partial.sum(P);
  for (const row of P) {
    assert.equal(row.length, z.length);
    row.forEach((v, c) => assert.notEqual(v, z[c]));
  }
});

test('the big simulator uses the same example for 4 GPUs, and a full example for 2 and 8', () => {
  assert.deepEqual(Partial.example(4).P, Partial.partials(Partial.y, Partial.B));
  for (const t of [2, 4, 8]) {
    const { y, B, P, z } = Partial.example(t);
    assert.equal(y.length, t); assert.equal(B.length, t);
    assert.ok(B.every(row => row.length === t));
    assert.deepEqual(z, Partial.product(y, B));
    P.forEach(row => row.forEach((v, c) => assert.ok(v < z[c] || t === 4)));
    assert.ok(z.every(v => v < 100));
  }
});

test('in the next layer the same input meets three matrices: Q, K and V', () => {
  for (const t of [2, 4, 8]) {
    const { z, W, out } = Partial.example(t);
    assert.equal(W.length, 3);
    W.forEach((m, k) => assert.deepEqual(out[k], m[0].map((_, j) => z.reduce((a, v, i) => a + v * m[i][j], 0))));
    assert.equal(new Set(out.map(o => o.join())).size, 3);
  }
});
