// אחראי: Claude. מה זה Megatron, ואיך PTD-P משלב את שלוש השיטות.
Book.add({
  id: 'ptdp', part: 'Part 1: Megatron', title: 'What is Megatron: the three methods together', minutes: 10,
  render(el, api) {
    api.html(el, `<p>Megatron-LM is a system by NVIDIA for training large language models. The first version split each layer across GPUs, which is TP. Our paper adds PP and DP, and shows how to run all three together on thousands of GPUs. This combination is called <b>PTD-P</b>, for pipeline, tensor and data parallelism.</p>
      <h3>Why no single method is enough</h3>
      <div class="why"><div data-axis="tp"><b>TP</b><p>Fits large layers in memory, but communicates in every layer. So it stays inside one server.</p></div><div data-axis="pp"><b>PP</b><p>Spreads the model over several servers and communicates little, but some GPUs wait.</p></div><div data-axis="dp"><b>DP</b><p>Processes more examples in parallel and communicates once per batch, but saves no memory.</p></div></div>
      <p>The order is from the inside out: TP inside each stage, PP between the stages, and DP copies the whole structure.</p>
      <p class="note">Two names to know: <b>NVLink</b> is the fast link between GPUs inside one server. <b>InfiniBand</b> is the network between servers, and it is slower.</p>`);
    const stop = partitionSim(el, api);
    Talk.discuss(el, api, { q: 'Follow one GPU. Which of its three groups does it talk to the most, and which one could sit far away?', a: ['The most', 'Its TP group: it combines results in every layer, for every microbatch. So this group stays inside one server.'], b: ['Far away', 'Its DP group: it talks once per batch. The pipeline is in between, one message per microbatch.'] });
    Talk.then(el, api, 'We have the full picture. Now we look at the price of each part of it.');
    api.html(el, `<details class="notes"><summary>For presenters: what to say</summary><ul><li>Go one cut at a time with “Next”. After each cut ask: what got smaller, and what stayed whole?</li><li>Stop at the third cut: the weights in each piece do not shrink, only the examples.</li><li>At the last stage click one GPU, and let the class name its groups before reading them.</li></ul></details>
      <details><summary>The original drawing: Figure 2 in the paper</summary><figure class="narrow"><img src="../assets/figures/fig2.png" alt="Figure 2: combining PP and TP"><figcaption>Figure 2, p. 3 · Narayanan et al., SC ’21</figcaption></figure></details>`);
    return stop;
  },
});
