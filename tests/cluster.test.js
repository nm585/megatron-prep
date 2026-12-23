const { test } = require('node:test');
const assert = require('node:assert/strict');
const Cluster = require('../js/sims/cluster');

test('the default cluster has two copies of four GPUs each', () => {
  const cluster = Cluster.build();
  assert.equal(cluster.gpuCount, 8);
  assert.equal(cluster.modelFraction, 1 / 4);
});

test('each supported cluster covers all layers, shards and examples', () => {
  for (const stages of Cluster.options.stages) {
    for (const shards of Cluster.options.shards) {
      for (const replicas of Cluster.options.replicas) {
        const cluster = Cluster.build({ stages, shards, replicas });
        const ids = [];
        let nextExample = 1;
        assert.equal(cluster.copies.length, replicas);
        for (const copy of cluster.copies) {
          assert.equal(copy.firstExample, nextExample);
          nextExample = copy.lastExample + 1;
          assert.equal(copy.stages.length, stages);
          let nextLayer = 1;
          for (const stage of copy.stages) {
            assert.equal(stage.firstLayer, nextLayer);
            nextLayer = stage.lastLayer + 1;
            assert.deepEqual(stage.gpus.map(gpu => gpu.shard), Array.from({ length: shards }, (_, index) => index + 1));
            ids.push(...stage.gpus.map(gpu => gpu.id));
          }
          assert.equal(nextLayer, 17);
        }
        assert.equal(nextExample, 13);
        assert.equal(cluster.gpuCount, stages * shards * replicas);
        assert.equal(cluster.modelFraction, 1 / (stages * shards));
        assert.deepEqual(ids, Array.from({ length: cluster.gpuCount }, (_, index) => index + 1));
      }
    }
  }
});
