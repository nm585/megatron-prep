// אחראי: Codex. לוגיקה טהורה, בלי DOM.
(function (root) {
  'use strict';

  const layers = 16;
  const batch = 12;
  const options = { stages: [1, 2, 4], shards: [1, 2, 4], replicas: [1, 2, 3] };

  function build({ stages, shards, replicas } = { stages: 2, shards: 2, replicas: 2 }) {
    if (!options.stages.includes(stages) || !options.shards.includes(shards) ||
        !options.replicas.includes(replicas)) {
      throw new RangeError('Unsupported cluster size');
    }

    const layersPerStage = layers / stages;
    const examplesPerReplica = batch / replicas;
    const gpusPerReplica = stages * shards;
    return {
      layers, stages, shards, replicas,
      gpuCount: replicas * gpusPerReplica,
      modelFraction: 1 / gpusPerReplica,
      copies: Array.from({ length: replicas }, (_, replica) => ({
        firstExample: replica * examplesPerReplica + 1,
        lastExample: (replica + 1) * examplesPerReplica,
        stages: Array.from({ length: stages }, (_, stage) => ({
          firstLayer: stage * layersPerStage + 1,
          lastLayer: (stage + 1) * layersPerStage,
          gpus: Array.from({ length: shards }, (_, shard) => ({
            id: replica * gpusPerReplica + stage * shards + shard + 1,
            shard: shard + 1,
          })),
        })),
      })),
    };
  }

  const Cluster = { build, options };
  root.Cluster = Cluster;
  if (typeof module !== 'undefined') module.exports = Cluster;
})(globalThis);
