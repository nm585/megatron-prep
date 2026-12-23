const { test } = require('node:test');
const assert = require('node:assert/strict');
const TrainTime = require('../lesson/js/sims/train-time');

test('Equation (4) reproduces the paper’s rounded GPT-3 and trillion-parameter estimates', () => {
  const gpt3 = TrainTime.estimate('gpt3');
  const trillion = TrainTime.estimate('trillion');
  assert.equal(Math.round(gpt3.days), 34);
  assert.equal(Math.round(trillion.days), 84);
  assert.equal(gpt3.aggregate, 1024 * 140e12);
  assert.equal(trillion.aggregate, 3072 * 163e12);
  assert.equal(gpt3.paperConfiguration, true);
  assert.equal(trillion.paperConfiguration, true);
});

test('changing only GPU count scales the estimate with fixed per-GPU throughput', () => {
  const paper = TrainTime.estimate('gpt3');
  const whatIf = TrainTime.estimate('gpt3', 3072);
  assert.equal(whatIf.paperConfiguration, false);
  assert.equal(whatIf.operations, paper.operations);
  assert.equal(whatIf.throughput, paper.throughput);
  assert.ok(Math.abs(3 * whatIf.days - paper.days) < 1e-10);
});
