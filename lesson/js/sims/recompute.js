// §3.5. Each retained input or intermediate activation set occupies one toy unit.
(function (root) {
  'use strict';
  const layers = 8;
  const segmentSize = 4;

  function run(checkpointing = false) {
    const activations = new Set();
    const checkpoints = new Set();
    const frames = [];
    let forwards = 0;
    let peak = 0;

    function record(phase, layer = null) {
      const memory = activations.size + checkpoints.size;
      peak = Math.max(peak, memory);
      frames.push({ phase, layer, forwards, memory, peak, activations: [...activations], checkpoints: [...checkpoints] });
    }

    record('start');
    for (let layer = 1; layer <= layers; layer++) {
      if (!checkpointing) activations.add(layer);
      else if ((layer - 1) % segmentSize === 0) checkpoints.add(layer);
      forwards++;
      record('forward', layer);
    }

    function backward(layer) {
      activations.delete(layer);
      checkpoints.delete(layer);
      record('backward', layer);
    }
    for (let end = layers; end > 0; end -= segmentSize) {
      const start = end - segmentSize + 1;
      if (checkpointing) {
        for (let layer = start; layer <= end; layer++) {
          activations.add(layer);
          forwards++;
          record('recompute', layer);
        }
      }
      for (let layer = end; layer >= start; layer--) backward(layer);
    }
    record('done');
    return { frames, peak, forwards };
  }

  const Recompute = { layers, segmentSize, run };
  root.Recompute = Recompute;
  if (typeof module !== 'undefined') module.exports = Recompute;
})(globalThis);
