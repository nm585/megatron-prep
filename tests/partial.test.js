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
