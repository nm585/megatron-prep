// אחראי: Codex. קירוב של משוואה 1 על סמך התפוקה לכרטיס באיור 7.
(function (root) {
  'use strict';

  const rates = new Map([[1, 68], [2, 78], [4, 86], [8, 89], [16, 91]]);
  const sizes = [...rates.keys()];
  const batches = [128, 512];
  const stages = 8;
  const replicas = 1;

  function estimate(batch, size) {
    if (!batches.includes(batch) || !rates.has(size)) throw new RangeError('Unsupported batch size');

    // Work per microbatch is proportional to its size. Normalize time to b=1.
    const slotTime = size * rates.get(1) / rates.get(size);
    const microbatches = batch / (replicas * size);
    const slots = microbatches + stages - 1;
    const time = slots * slotTime;
    const baselineTime = batch / replicas + stages - 1;
    return { microbatches, slots, slotTime, time, throughput: baselineTime / time };
  }

  const Microbatch = { estimate, sizes, batches, stages, replicas };
  root.Microbatch = Microbatch;
  if (typeof module !== 'undefined') module.exports = Microbatch;
})(globalThis);
