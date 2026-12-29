// אחראי: Claude. סוף חלק 1: התקשורת של כל חלוקה, ואז שאלת המחקר ומפת השיעור.
Book.add({
  id: 'traffic', part: 'Part 1: Megatron', title: 'The communication of each split', minutes: 10,
  render(el, api) {
    api.html(el, '<p>Every split has a price: the GPUs must exchange data. We ask three questions about each method. What moves? How often? How much?</p><h3>What moves</h3>');
    const stop = collectivesSim(el, api);
    api.html(el, `<div class="why"><div data-axis="pp"><b>PP</b><p><b style="font-size:inherit">Send/recv.</b> A stage sends its activations, the output of its last layer, to the next stage. In the backward pass, gradients come back the same way.</p></div><div data-axis="tp"><b>TP</b><p><b style="font-size:inherit">All-reduce.</b> Each GPU has a partial sum of the same layer. The operation adds them, and every GPU gets the full result.</p></div><div data-axis="dp"><b>DP</b><p><b style="font-size:inherit">All-reduce.</b> Each copy has gradients from its own examples. The operation combines them, and all the copies make the same update.</p></div></div>
      <p>All-gather will return later, in the scatter/gather step.</p><h3>How often</h3>`);
    Talk.read(el, api, QUOTES.u2);
    Talk.read(el, api, QUOTES.u2b);
    Talk.discuss(el, api, { q: 'Before we count: which method do you think moves the most data in one batch?', a: ['A reason to say DP', 'It combines the gradients of all the weights that the GPU holds. This is one very large operation.'], b: ['A reason to say TP', 'Each operation is smaller, but it happens four times in every layer, for every microbatch. Now check it in the simulator.'] });
    api.html(el, '<h3>How much</h3>');
    trafficSim(el, api);
    api.html(el, `<p class="terms"><b>In the formula:</b> b = examples in a microbatch, s = tokens in each example, h = numbers that describe each token, t = GPUs that share a layer.</p><div class="formula">TP, per layer and microbatch:  8·b·s·h·(t − 1)/t<br>PP, per direction and microbatch:  b·s·h</div>
      <p class="note">The TP and PP formulas are from §3.2. They count numbers, not bytes. For DP we assume a ring all-reduce, 2·(d − 1)/d times the weights on the GPU. The times are not measurements. They show how long the same bytes would take on one InfiniBand card at full speed. In the paper, TP stays inside a server and uses the faster NVLink.</p>`);
    Talk.more(el, api, 'what if we moved TP between servers?', '<p>The communication that happens in every layer would cross the slow link. Look at the TP time in the simulator. The pipeline would use the fast link, but it moves little data, so we would gain very little.</p>');
    Talk.more(el, api, 'find the four operations in Figure 5', `<figure class="narrow"><img src="../assets/figures/fig5.png" alt="Figure 5: the MLP block and the self-attention block, split between two GPUs, with the operators f and g"><figcaption>Figure 5, p. 5 · Narayanan et al., SC ’21</figcaption></figure>
      <p>Look only at f and g. These are the places where the GPUs talk.</p>
      <div class="tw"><table><tr><th scope="col">Operator</th><th scope="col">Forward pass</th><th scope="col">Backward pass</th></tr><tr><th scope="row">f</th><td>Does nothing</td><td>All-reduce</td></tr><tr><th scope="row">g</th><td>All-reduce</td><td>Does nothing</td></tr></table></div>`);
    api.html(el, `<details class="notes"><summary>For presenters: what to say</summary><ul><li>What moves (3 min): run the three operations. After each one ask which method uses it.</li><li>How often (2 min): read the two quotes and compare “every microbatch” with “once per batch”.</li><li>How much (5 min): let the class vote before the simulator. The split is fixed at t = 8, p = 12, d = 2. Start with m = 32, then set m to 128 and ask which bars grow, and why DP does not.</li><li>The rule to leave them with: the more often GPUs talk, the faster the link they need.</li></ul></details>`);
    Talk.then(el, api, 'We know the price of each method. Now we can ask the question of the paper.');
    return stop;
  },
});
Book.add({
  id: 'intro', part: 'Part 1: Megatron', title: 'The research question', minutes: 4,
  render(el, api) {
    // לפי נבו (29.12.2026): בלי פתיחת הרקע של §1. השאלה עצמה, ואחריה הדוגמה של המאמר: שילוב לא טוב של TP ו-PP מאט עד פי 2
    Talk.read(el, api, QUOTES.u0q);
    api.quote(el, {
      src: 'From the paper · §1, p. 2',
      html: '<p>For example, in our experiments, we found that sub-optimal combinations of tensor and pipeline model parallelism can lead to up to <mark class="r">2× lower throughput</mark>, even with high-bandwidth network links between servers; <mark class="y">tensor model parallelism is effective within a multi-GPU server, but pipeline model parallelism must be used for larger models</mark>.</p>',
      legend: 'Red = why the question matters: the wrong mix of TP and PP can halve the speed. Yellow = the first rule the paper finds.',
    });
    api.html(el, '<p>The goal is clear: more training per second. The condition is less clear. <b>Strict optimizer semantics</b> means that each input uses the same version of the weights in its forward pass and in its backward pass. The weights change only after the whole batch is done, on all the GPUs together. So the result is the same as in ordinary training.</p>');
    api.html(el, `<h3>The map of the lesson</h3><p>The rest of the lesson answers four questions:</p><ul class="map">
      <li><a href="#bubble"><b>How much time do we lose by waiting?</b><span>Part 2: the bubble, and what it costs</span></a></li>
      <li><a href="#1f1b"><b>Can we save memory without waiting more?</b><span>Part 2: 1F1B</span></a></li>
      <li><a href="#optimizations"><b>Can we waste less time and communication?</b><span>Part 3: interleaving and scatter/gather</span></a></li>
      <li><a href="#microbatch"><b>How do we choose the numbers?</b><span>Part 4: microbatch size and results</span></a></li></ul>
      <details class="notes"><summary>For presenters: what to say</summary><ul><li>Read the question and ask the class to say it in their own words (1 min).</li><li>Explain the condition with one example: a microbatch that goes forward with one version of the weights must come back to the same version (1 min).</li><li>Go over the map (2 min).</li></ul></details>`);
    Talk.then(el, api, 'The first price is waiting. We start with the condition: why do the GPUs have to stop at all?');
  },
});
