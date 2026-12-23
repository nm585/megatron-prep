// Figure 6 and §3.3.1, with tensor parallelism fixed at 1.
(function (root) {
  'use strict';
  const gpuCounts = [8, 16, 32];
  const batchRatios = [32, 128];
  const divisors = n => Array.from({ length: n }, (_, i) => i + 1).filter(d => n % d === 0);

  function compare({ n, batchRatio, minPerCopy }) {
    if (!gpuCounts.includes(n) || !batchRatios.includes(batchRatio) ||
        !Number.isInteger(minPerCopy) || minPerCopy < 1 || minPerCopy > n) {
      throw new RangeError('Unsupported configuration');
    }
    return divisors(n).map(d => {
      const p = n / d;
      const m = batchRatio / d;
      return { d, p, m, bubble: (n - d) / batchRatio, fits: p >= minPerCopy };
    });
  }

  const DpPp = { gpuCounts, batchRatios, divisors, compare };
  root.DpPp = DpPp;
  if (typeof module !== 'undefined') module.exports = DpPp;
})(globalThis);
