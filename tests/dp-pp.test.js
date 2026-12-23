const { test } = require('node:test');
const assert = require('node:assert/strict');
const DpPp = require('../lesson/js/sims/dp-pp');

test('Figure 6 trade-offs match the bubble formula at every supported configuration', () => {
  for (const n of DpPp.gpuCounts) {
    for (const batchRatio of DpPp.batchRatios) {
      for (const minPerCopy of [1, 2, 4, 8]) {
        const rows = DpPp.compare({ n, batchRatio, minPerCopy });
        assert.equal(rows[0].d, 1);
        assert.equal(rows.at(-1).d, n);
        assert.equal(rows.at(-1).bubble, 0);
        for (const [i, row] of rows.entries()) {
          assert.equal(row.p * row.d, n);
          assert.equal(row.m * row.d, batchRatio);
          assert.equal(row.bubble, (row.p - 1) / row.m);
          assert.equal(row.fits, row.p >= minPerCopy);
          if (i > 0) assert.ok(row.bubble < rows[i - 1].bubble);
        }
      }
    }
  }
});
