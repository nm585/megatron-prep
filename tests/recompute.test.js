const { test } = require('node:test');
const assert = require('node:assert/strict');
const Recompute = require('../lesson/js/sims/recompute');

test('checkpoints lower activation storage and add one forward operation per layer', () => {
  const full = Recompute.run();
  const saved = Recompute.run(true);
  assert.equal(full.peak, Recompute.layers);
  assert.equal(saved.peak, Recompute.layers / Recompute.segmentSize + Recompute.segmentSize);
  assert.equal(full.forwards, Recompute.layers);
  assert.equal(saved.forwards, 2 * Recompute.layers);
  assert.equal(full.frames.at(-1).memory, 0);
  assert.equal(saved.frames.at(-1).memory, 0);
});

test('recomputation finishes each group before running backward through it', () => {
  const { frames } = Recompute.run(true);
  const turn = frames.findLast(frame => frame.phase === 'forward');
  assert.deepEqual(turn.checkpoints, [1, 5]);
  assert.deepEqual(turn.activations, []);
  const sequence = frames.filter(frame => frame.phase === 'recompute' || frame.phase === 'backward');
  assert.deepEqual(sequence.map(frame => frame.layer), [5, 6, 7, 8, 8, 7, 6, 5, 1, 2, 3, 4, 4, 3, 2, 1]);
  assert.deepEqual(sequence.slice(0, 4).map(frame => frame.phase), Array(4).fill('recompute'));
  assert.deepEqual(sequence.slice(4, 8).map(frame => frame.phase), Array(4).fill('backward'));
  assert.deepEqual(sequence[7].checkpoints, [1]);
});
