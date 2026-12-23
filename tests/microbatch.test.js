const { test } = require('node:test');
const assert = require('node:assert/strict');
const Microbatch = require('../lesson/js/sims/microbatch');

test('estimated throughput is normalized to b=1 and peaks at b=4 as in Figure 8', () => {
  for (const batch of Microbatch.batches) {
    const estimates = Microbatch.sizes.map(size => Microbatch.estimate(batch, size));
    assert.equal(estimates[0].throughput, 1);
    assert.equal(Math.max(...estimates.map(value => value.throughput)), Microbatch.estimate(batch, 4).throughput);
    assert.ok(estimates.at(-1).slotTime > estimates[0].slotTime);
    assert.ok(estimates.at(-1).slots < estimates[0].slots);
  }
  assert.ok(Microbatch.estimate(128, 16).throughput < 1);
  assert.ok(Microbatch.estimate(512, 16).throughput > 1);
});
