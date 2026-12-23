const { test } = require('node:test');
const assert = require('node:assert/strict');
const Attention = require('../js/sims/attention');

test('equal keys get equal attention weight and output is the mean of their values', () => {
  const result = Attention.attend([1, 2], [[2, 0], [2, 0]], [3, 7]);
  assert.deepEqual(result.scores, [2, 2]);
  assert.equal(result.scale, Math.sqrt(2));
  assert.deepEqual(result.weights, [0.5, 0.5]);
  assert.equal(result.out, 5);
});

test('attention scores use scaled dot products and normalize into a weighted output', () => {
  const result = Attention.attend([1, 1], [[1, 1], [0, 0]], [4, 0]);
  const weight = 1 / (1 + Math.exp(-Math.sqrt(2)));
  assert.deepEqual(result.scores, [2, 0]);
  assert.ok(Math.abs(result.weights[0] - weight) < 1e-12);
  assert.ok(Math.abs(result.weights.reduce((sum, value) => sum + value, 0) - 1) < 1e-12);
  assert.ok(Math.abs(result.out - 4 * weight) < 1e-12);
});
