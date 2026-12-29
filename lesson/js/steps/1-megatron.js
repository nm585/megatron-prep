// אחראי: Claude. מה זה Megatron, ואיך PTD-P משלב את שלוש השיטות.
Book.add({
  id: 'ptdp', part: 'Part 1: Megatron', title: 'What is Megatron: the three methods together', minutes: 10,
  render(el, api) {
    // לפי נבו (26.12.2026): במקום המלל, קטע קריאה מהמאמר על התקשורת ב-Megatron. הנוסח נבדק מול arXiv 2104.04473
    Talk.read(el, api, {
      src: 'Reading · 3 minutes · §1, p. 2 and §3.3.1, p. 6',
      html: '<p>In particular, we show how to combine pipeline, tensor, and data parallelism, a technique we call PTD-P, to train large language models with good computational performance (52% of peak device throughput) on 1000s of GPUs. Our method leverages the combination of <mark class="y">pipeline parallelism across multi-GPU servers, tensor parallelism within a multi-GPU server</mark>, and data parallelism, to practically train models with a trillion parameters with graceful scaling in an optimized cluster environment with high-bandwidth links between GPUs on the same server and across servers.</p><p>[…]</p><p>The amount of communication performed between different GPUs is also affected by the values of p and t. Pipeline model parallelism features <mark class="g">cheaper point-to-point communication</mark>. Tensor model parallelism, on the other hand, uses <mark class="r">all-reduce communication</mark> (two all-reduce operations each in the forward and backward pass, see §2.3).</p><p>[…]</p><p>Takeaway #1: When considering different forms of model parallelism, <mark class="b">tensor model parallelism should generally be used up to degree g when using g-GPU servers</mark>, and then pipeline model parallelism can be used to scale up to larger models across servers.</p>',
      legend: 'Yellow = where each method runs. Green and red = why: PP sends little, TP talks in every layer. Blue = the rule the paper gives.',
    });
    api.html(el, '<p class="note">Two names to know: <b>NVLink</b> is the fast link between GPUs inside one server. <b>InfiniBand</b> is the network between servers, and it is slower.</p>');
    // לפי נבו (29.12.2026): פיגר 2 המלא, ליד הסימולטור. הפסקה מהמאמר משמאל והפיגר מימין
    const f2 = api.make('div', 'side2', '<div class="said"></div><div class="fig"><figure><img src="../assets/figures/fig2.png" alt="Figure 2 of the paper: two transformer layers. Each pipeline stage holds some of the layers, and inside each stage every layer is cut between the GPUs of a tensor group."><figcaption>Figure 2, p. 3 · Narayanan et al., SC ’21</figcaption></figure></div>');
    el.append(f2);
    api.quote(f2.querySelector('.said'), { src: 'From the paper · §2, p. 3', html: '<p>In this section, we discuss the parallelism techniques that facilitate the efficient training of large models that do not fit in the memory of a single GPU. In this work, we combine pipeline model parallelism and tensor model parallelism (combination shown in Figure 2) with data parallelism. We call this PTD-P for short.</p>', legend: 'The caption of Figure 2: “Combination of tensor and pipeline model parallelism (MP) used in this work for transformer-based models.”' });
    // לפי זיו (28.12.2026): להסביר איפה קורה ה-all-reduce ואיפה התקשורת בין ה-GPUs. הסימולטור עצמו נעול, אז ההסבר בא לפניו
    api.html(el, `<h3>Where the GPUs talk</h3><div class="tw"><table><tr><th>Group</th><th>What moves</th><th>When</th><th>Over which link</th></tr>
      <tr><td style="color:var(--tp);font-weight:600">TP group</td><td>An <b>all-reduce</b> adds the partial results of one layer</td><td>2 times in the forward pass and 2 in the backward pass of every layer, for every microbatch</td><td>NVLink, inside one server</td></tr>
      <tr><td style="color:var(--pp);font-weight:600">Pipeline</td><td>One GPU <b>sends</b> to the next: activations forward, gradients back</td><td>Once per microbatch in each direction, only between neighbouring stages</td><td>InfiniBand, between servers</td></tr>
      <tr><td style="color:var(--dp);font-weight:600">DP group</td><td>An <b>all-reduce</b> averages the gradients of the same weights</td><td>Once per batch, after the last backward pass</td><td>Between servers</td></tr></table></div>
      <p>In the simulator below, these are the three kinds of lines. Click a GPU at the end to see its own three groups.</p>`);
    const stop = partitionSim(el, api);
    Talk.discuss(el, api, { q: 'Follow one GPU. Which of its three groups does it talk to the most, and which one could sit far away?', a: ['The most', 'Its TP group: it combines results in every layer, for every microbatch. So this group stays inside one server.'], b: ['Far away', 'Its DP group: it talks once per batch. The pipeline is in between, one message per microbatch.'] });
    Talk.then(el, api, 'We have the full picture. Now we look at the price of each part of it.');
    api.html(el, `<details class="notes"><summary>For presenters: what to say</summary><ul><li>Go one cut at a time with “Next”. After each cut ask: what got smaller, and what stayed whole?</li><li>Stop at the third cut: the weights in each piece do not shrink, only the examples.</li><li>At the last stage click one GPU, and let the class name its groups before reading them.</li></ul></details>`);
    return stop;
  },
});
