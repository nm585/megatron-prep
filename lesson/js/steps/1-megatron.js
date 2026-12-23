// אחראי: Claude. מה זה Megatron, ואיך PTD-P משלב את שלוש השיטות.
Book.add({
  id: 'ptdp', part: 'Part 1: Megatron', title: 'What is Megatron: the three methods together', minutes: 10,
  render(el, api) {
    api.html(el, `<p>Megatron-LM is a system by NVIDIA for training large language models. The first version split each layer across GPUs, which is TP. Our paper adds PP and DP, and shows how to run all three together on thousands of GPUs. This combination is called <b>PTD-P</b>, for pipeline, tensor and data parallelism.</p>
      <h3>Why no single method is enough</h3>
      <div class="why"><div data-axis="tp"><b>TP</b><p>Fits large layers in memory, but communicates in every layer. So it stays inside one server.</p></div><div data-axis="pp"><b>PP</b><p>Spreads the model over several servers and communicates little, but some GPUs wait.</p></div><div data-axis="dp"><b>DP</b><p>Processes more examples in parallel and communicates once per batch, but saves no memory.</p></div></div>
      <p>The order is from the inside out: TP inside each stage, PP between the stages, and DP copies the whole structure.</p>`);
    const stop = partitionSim(el, api);
    Talk.discuss(el, api, { q: 'Follow one GPU. Which of its three groups does it talk to the most, and which one could sit far away?', a: ['The most', 'Its TP group: it combines results in every layer, for every microbatch. So this group stays inside one server.'], b: ['Far away', 'Its DP group: it talks once per batch. The pipeline is in between, one message per microbatch.'] });
    Talk.then(el, api, 'The cluster is divided. Now we run one training step on it.');
    api.html(el, `<details class="notes"><summary>For presenters: what to say</summary><ul><li>Go one cut at a time with “Next”. After each cut ask: what got smaller, and what stayed whole?</li><li>Stop at the third cut: the weights in each piece do not shrink, only the examples.</li><li>At the last stage click one GPU, and let the class name its groups before reading them.</li></ul></details>
      <details><summary>The original drawing: Figure 2 in the paper</summary><figure class="narrow"><img src="../assets/figures/fig2.png" alt="Figure 2: combining PP and TP"><figcaption>Figure 2, p. 3 · Narayanan et al., SC ’21</figcaption></figure></details>`);
    return stop;
  },
});
Book.add({
  id: 'ptdp-run', part: 'Part 1: Megatron', title: 'Run it: one training step on the whole cluster', minutes: 6,
  render(el, api) {
    api.html(el, '<p>The same cluster, now working. Tensor, pipeline and data parallelism all run at the same time, each at its own pace.</p>');
    const stop = ptdpSim(el, api);
    api.html(el, `<p class="note">The simulator counts operations per copy, for a model with 16 layers and four microbatches. TP performs two operations in the forward pass and two in the backward pass of every layer, following §2.3. The durations are for illustration only.</p>`);
    Talk.discuss(el, api, { q: 'You have 64 GPUs, eight in each server. How would you divide them between p, t and d, and why?', a: ['Things to consider', 'Does the model fit in memory? Which method communicates the most, and over which link? How much waiting can you accept?'], b: ['What to notice', 'In the simulator’s counter TP communicates far more than the others. So it is natural to keep it inside a server, which means t up to 8. There is no single answer here, and at the end of the lesson we will see what the paper found.'] });
    Talk.then(el, api, 'We have the full picture. Now we look at the price of each part of it.');
    api.html(el, `<details class="notes"><summary>For presenters: what to say</summary><ul><li>Go through the buttons “DP only”, “PP only” and “TP only”, and connect each one to its simulator from the refresher.</li><li>Move to “All together”, play to the end, and pause when the purple combining starts.</li><li>Click a GPU and ask what it holds before reading the answer.</li></ul></details>`);
    return stop;
  },
});
