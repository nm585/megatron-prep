// Paper §5.1 and Table 1. The trillion-parameter case uses the table's unrounded size.
(function (root) {
  'use strict';

  const models = {
    gpt3: { label: 'GPT-3', parameters: 175e9, tokens: 300e9, gpus: 1024, throughput: 140e12 },
    trillion: { label: 'Trillion-parameter model', parameters: 1008e9, tokens: 450e9, gpus: 3072, throughput: 163e12 },
  };
  const gpuCounts = Object.values(models).map(model => model.gpus);
  const secondsPerDay = 24 * 60 * 60;

  function estimate(modelId, gpus) {
    if (!Object.hasOwn(models, modelId)) throw new RangeError('Unknown model');
    const model = models[modelId];
    const count = gpus ?? model.gpus;
    if (!gpuCounts.includes(count)) throw new RangeError('Unsupported GPU count');
    const operations = 8 * model.tokens * model.parameters;
    const aggregate = count * model.throughput;
    return {
      ...model, gpus: count, operations, aggregate,
      days: operations / aggregate / secondsPerDay,
      paperConfiguration: count === model.gpus,
    };
  }

  const TrainTime = { models, gpuCounts, estimate };
  root.TrainTime = TrainTime;
  if (typeof module !== 'undefined') module.exports = TrainTime;
})(globalThis);
