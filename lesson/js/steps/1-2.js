// אחראי: Claude. סוף חלק 1: התקשורת של כל חלוקה, ואז שאלת המחקר ומפת השיעור.
Book.add({
  id: 'traffic', part: 'Part 1: Megatron', title: 'The communication of each split', minutes: 10,
  render(el, api) {
    api.html(el, '<p>Every split has a price: the GPUs must exchange data. We ask three questions about each method. What moves? How often? How much?</p><h3>What moves</h3>');
    const stop = collectivesSim(el, api);
    api.html(el, `<div class="why"><div data-axis="pp"><b>PP</b><p><b style="font-size:inherit">Send/recv.</b> A stage sends its activations to the next stage. In the backward pass, gradients come back the same way.</p></div><div data-axis="tp"><b>TP</b><p><b style="font-size:inherit">All-reduce.</b> Each GPU has a partial sum of the same layer. The operation adds them, and every GPU gets the full result.</p></div><div data-axis="dp"><b>DP</b><p><b style="font-size:inherit">All-reduce.</b> Each copy has gradients from its own examples. The operation combines them, and all the copies make the same update.</p></div></div>
      <p>All-gather will return later, in the scatter/gather step.</p><h3>How often</h3>`);
    Talk.read(el, api, QUOTES.u2);
    Talk.read(el, api, QUOTES.u2b);
    Talk.discuss(el, api, { q: 'Before we count: which method do you think moves the most data in one batch?', a: ['A reason to say DP', 'It combines the gradients of all the weights that the GPU holds. This is one very large operation.'], b: ['A reason to say TP', 'Each operation is smaller, but it happens four times in every layer, for every microbatch. Now check it in the simulator.'] });
    api.html(el, '<h3>How much</h3>');
    trafficSim(el, api);
    api.html(el, `<div class="formula">TP, per layer and microbatch:  8·b·s·h·(t − 1)/t<br>PP, per direction and microbatch:  b·s·h</div>
      <p class="note">The TP and PP formulas are from §3.2. They count numbers, not bytes. For DP we assume a ring all-reduce, 2·(d − 1)/d times the weights on the GPU. The times are not measurements. They show how long the same bytes would take on one InfiniBand card at full speed. In the paper, TP stays inside a server and uses the faster NVLink.</p>`);
    Talk.more(el, api, 'what if we moved TP between servers?', '<p>The communication that happens in every layer would cross the slow link. Look at the TP time in the simulator. The pipeline would use the fast link, but it moves little data, so we would gain very little.</p>');
    Talk.more(el, api, 'find the four operations in Figure 5', `<figure class="narrow"><img src="../assets/figures/fig5.png" alt="Figure 5: the MLP block and the self-attention block, split between two GPUs, with the operators f and g"><figcaption>Figure 5, p. 5 · Narayanan et al., SC ’21</figcaption></figure>
      <p>Look only at f and g. These are the places where the GPUs talk.</p>
      <div class="tw"><table><tr><th scope="col">Operator</th><th scope="col">Forward pass</th><th scope="col">Backward pass</th></tr><tr><th scope="row">f</th><td>Does nothing</td><td>All-reduce</td></tr><tr><th scope="row">g</th><td>All-reduce</td><td>Does nothing</td></tr></table></div>`);
    api.html(el, `<details class="notes"><summary>For presenters: what to say</summary><ul><li>What moves (3 min): run the three operations. After each one ask which method uses it.</li><li>How often (2 min): read the two quotes and compare “every microbatch” with “once per batch”.</li><li>How much (5 min): let the class vote before the simulator. Start with t = 8, p = 12, d = 2. Then set m to 128 and ask which bars grow, and why DP does not.</li><li>The rule to leave them with: the more often GPUs talk, the faster the link they need.</li></ul></details>`);
    Talk.then(el, api, 'We know the price of each method. Now we can ask the question of the paper.');
    return stop;
  },
});
Book.add({
  id: 'intro', part: 'Part 1: Megatron', title: 'The research question', minutes: 7,
  render(el, api) {
    Talk.read(el, api, QUOTES.u1);
    api.html(el, '<p>The goal is clear: more training per second. The condition is less clear. <b>Strict optimizer semantics</b> means that each input uses the same version of the weights in its forward pass and in its backward pass. The weights change only after the whole batch is done, on all the GPUs together. So the result is the same as in ordinary training.</p><p>What happens if we do not keep this condition? Follow input 5 on every GPU.</p>');
    versionsSim(el, api);
    Talk.discuss(el, api, { q: 'Training without the flush is faster. Why does the paper still ask for exact training?', a: ['For exact training', 'We can split the work in any way and still get the same training. If the model learns badly, we know that the split is not the reason.'], b: ['For giving it up', 'The GPUs wait less. Some systems, such as PipeDream, accept different versions of the weights to get this speed.'] });
    api.html(el, `<h3>The map of the lesson</h3><p>The rest of the lesson answers four questions:</p><ul class="map">
      <li><a href="#bubble"><b>How much time do we lose by waiting?</b><span>Part 2: the bubble, and what it costs</span></a></li>
      <li><a href="#1f1b"><b>Can we save memory without waiting more?</b><span>Part 2: 1F1B</span></a></li>
      <li><a href="#optimizations"><b>Can we waste less time and communication?</b><span>Part 3: interleaving and scatter/gather</span></a></li>
      <li><a href="#microbatch"><b>How do we choose the numbers?</b><span>Part 4: microbatch size and results</span></a></li></ul>
      <details class="notes"><summary>For presenters: what to say</summary><ul><li>Read the question and ask the class to say it in their own words (1 min).</li><li>In the simulator, start with input 1 and then input 5. Ask on which GPU the gap is largest, and why. The first GPU waits the longest for its backward pass, so more updates happen in between (3 min).</li><li>Switch to the flush and compare the number of slots. This extra time is the start of Part 2 (1 min).</li><li>Go over the map (2 min).</li></ul></details>`);
    Talk.then(el, api, 'We chose exact training, so the pipeline must empty itself. Now we look at what this waiting looks like.');
  },
});
