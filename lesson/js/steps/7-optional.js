// אחראי: Claude. צעדי רשות: רק אם נשאר זמן אחרי 100 הדקות של השיעור.
Book.add({
  id: 'ptdp-run', part: 'Optional', title: 'Run it: one training step on the whole cluster', minutes: 0, optional: 6,
  render(el, api) {
    api.html(el, '<p>The same cluster, now working. Tensor, pipeline and data parallelism all run at the same time, each at its own pace.</p>');
    const stop = ptdpSim(el, api);
    api.html(el, `<p class="note">The simulator counts operations per copy, for a model with 16 layers and four microbatches. TP performs two operations in the forward pass and two in the backward pass of every layer, following §2.3. The durations are for illustration only.</p>`);
    Talk.discuss(el, api, { q: 'You have 64 GPUs, eight in each server. How would you divide them between p, t and d, and why?', a: ['Things to consider', 'Does the model fit in memory? Which method communicates the most, and over which link? How much waiting can you accept?'], b: ['What to notice', 'In the simulator’s counter TP communicates far more than the others. So it is natural to keep it inside a server, which means t up to 8. There is no single answer here, and the results step showed what the paper found.'] });
    api.html(el, `<details class="notes"><summary>For presenters: what to say</summary><ul><li>Go through the buttons “DP only”, “PP only” and “TP only”, and connect each one to its simulator from the refresher.</li><li>Move to “All together”, play to the end, and pause when the purple combining starts.</li><li>Click a GPU and ask what it holds before reading the answer.</li></ul></details>`);
    return stop;
  },
});
Book.add({
  id: 'tradeoffs', part: 'Optional', title: 'The trade-off board', minutes: 0, optional: 6,
  render(el, api) {
    api.html(el, '<p>Six parameters, and each one has a benefit and a cost. Use the board to go over the whole lesson.</p>');
    tradeoffBoard(el, api);
  },
});
Book.add({
  id: 'dp-pp', part: 'Optional', title: 'More copies or more stages?', minutes: 0, optional: 6, axis: 'pp',
  render(el, api) {
    Talk.read(el, api, {
      src: 'From the paper · §3.3.1',
      html: '<p>As d becomes larger, n − d becomes smaller, and thus the <mark class="g">pipeline bubble becomes smaller</mark>. […] It might not be possible to increase d all the way to n for all models, since a model’s full training memory footprint might be <mark class="r">larger than the memory capacity of a single accelerator</mark>.</p>',
      legend: 'Green = why we want more copies. Red = what stops us.',
    });
    paperFig6(el, api);
    return dpPpSim(el, api);
  },
});
Book.add({
  id: 'recompute', part: 'Optional', title: 'Compute again to save memory', minutes: 0, optional: 6,
  render(el, api) {
    Talk.read(el, api, {
      src: 'From the paper · §3.5',
      html: '<p>Activation recomputation [12, 18, 20, 21] is an optional technique that <mark class="r">trades off an increase in the number of compute operations</mark> performed for additional memory footprint, by <mark class="g">running the forward pass a second time just before the backward pass</mark> […]. Activation recomputation is required to train reasonably large models with pipeline parallelism to keep memory footprint acceptably low.</p>',
      legend: 'Green = what we do. Red = what it costs.',
    });
    return recomputeSim(el, api);
  },
});
Book.add({
  id: 'train-time', part: 'Optional', title: 'How long does the training take?', minutes: 0, optional: 5,
  render(el, api) {
    Talk.read(el, api, {
      src: 'From the paper · §5.1',
      html: '<p>Let us consider the GPT-3 model with P = 175 billion parameters as an example. This model was trained on T = 300 billion tokens. On n = 1024 A100 GPUs using batch size 1536, we achieve X = 140 teraFLOP/s per GPU. As a result, the time required to train this model is <mark class="y">34 days</mark>.</p>',
      legend: 'Yellow = the result of the formula in the simulator.',
    });
    return trainTimeSim(el, api);
  },
});
Book.add({
  id: 'challenge', part: 'Optional', title: 'Group challenge: configure 64 GPUs', minutes: 0, optional: 8,
  render(el, api) {
    api.html(el, '<p>Work in groups. Each group chooses p, t and d, and explains the choice to the class.</p>');
    return challengeSim(el, api);
  },
});
Book.add({
  id: 'kernels', part: 'Optional', title: 'Optimizations inside the GPU', minutes: 0, optional: 5,
  render(el, api) {
    Talk.read(el, api, QUOTES.u4c);
    api.html(el, '<p>Three changes that have nothing to do with parallelism. They do not change the computation. They save memory reads and writes inside one GPU.</p>');
    api.html(el, `<h3>What operator fusion gave in GPT-3</h3><p class="note">Throughput per GPU, from §5.8. This is the measured effect of fusion alone, not of all three changes.</p><div class="share">${[['Before', 113], ['After', 135]].map(([a, v]) => `<div><span>${a}</span><p style="background:var(--soft)"><i class="w" style="width:${v / 135 * 100}%"><bdi>${v} TFLOP/s</bdi></i></p><bdi>${v === 135 ? '+19%' : ''}</bdi></div>`).join('')}</div>
      <details class="notes"><summary>For presenters: what to say</summary><p>Three examples of the same idea: fewer copies, and fewer small operations that each read and write the whole tensor.</p></details>`);
  },
});
