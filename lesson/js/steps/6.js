// אחראי: Codex. הערכים מועתקים מטבלה 1 במאמר.
(function () {
  const rows = [
    [1.7, 1, 1, 32], [3.6, 2, 1, 64], [7.5, 4, 1, 128], [18.4, 8, 1, 256],
    [39.1, 8, 2, 512], [76.1, 8, 4, 1024], [145.6, 8, 8, 1536],
    [310.1, 8, 16, 1920], [529.6, 8, 35, 2520], [1008.0, 8, 64, 3072],
  ];
  const comparisons = [
    {
      paper: {
        src: 'From the paper · §5.4.1',
        html: '<p>The empirical results in Figure 13 show the importance of using both tensor and pipeline model parallelism in conjunction to train a 161-billion-parameter GPT model (32 transformer layers to support pipeline-parallel size of 32, 128 attention heads, hidden size of 20480) with low communication overhead and high compute resource utilization. We observe that <mark class="g">tensor model parallelism is best within a node</mark> (DGX A100 server) due to its expensive all-reduce communication. Pipeline model parallelism, on the other hand, uses much cheaper point-to-point communication that can be performed across nodes without bottlenecking the entire computation. However, with pipeline parallelism, <mark class="r">significant time can be spent in the pipeline bubble</mark>: the total number of pipeline stages should thus be limited so that the number of microbatches in the pipeline is a reasonable multiple of the number of pipeline stages. Consequently, we see peak performance when the tensor-parallel size is equal to the number of GPUs in a single node (8 with DGX A100 nodes). This result indicates that neither tensor model parallelism (used by Megatron [40]) nor pipeline model parallelism (used by PipeDream [30] and others) in isolation can match the performance of using both techniques in conjunction.</p>',
        legend: 'Green = where TP works best. Red = the cost of too many pipeline stages. A node is one server.',
      },
      figure: 13, pair: 'TP and PP',
      question: 'With 64 GPUs, which combination of TP and PP would give the highest throughput?',
      alt: 'Throughput per GPU peaks with eight pipeline stages and eight GPUs per layer.',
      rule: 'In the configurations tested, the peak came when TP stayed inside one server and PP split the model between servers.',
    },
    {
      paper: {
        src: 'From the paper · §5.4.2',
        html: '<p>We see that for each batch size, <mark class="r">the throughput decreases as the pipeline-parallel size increases</mark>, matching our analytical model from §3.3. Pipeline model parallelism should be used primarily to support the training of large models that do not fit on a single worker, and <mark class="g">data parallelism should be used to scale up training</mark>.</p>',
        legend: 'Red = what more stages do to throughput. Green = what to use instead.',
      },
      figure: 14, pair: 'PP and DP',
      question: 'If the model already fits in memory, what happens to throughput when we replace copies of the model with more pipeline stages?',
      alt: 'Throughput drops as the number of pipeline stages grows, for both batch sizes tested.',
      rule: 'Use just enough pipeline stages for the model to fit in memory. Use the remaining GPUs for DP copies, as long as the batch size allows it.',
    },
    {
      paper: {
        src: 'From the paper · §5.4.3',
        html: '<p>With larger batch sizes and a microbatch size of 1, <mark class="g">data-parallel communication is infrequent</mark>; the all-to-all communication required in tensor model parallelism needs to be performed for <mark class="r">every microbatch</mark> in a batch. This all-to-all communication with tensor model parallelism dominates end-to-end training time, especially when communication needs to be performed across multi-GPU nodes. Additionally, as the tensor-model-parallel size increases, we perform smaller matrix multiplications on every GPU, decreasing utilization on each GPU.</p><p>We should note that although data parallelism can lead to efficient scaling, we cannot use data parallelism in isolation for very large models with a limited training batch size because of a) insufficient memory capacity, and b) scaling limitations of data parallelism (e.g., GPT-3 was trained to convergence with a batch size of 1536. Data parallelism thus supports parallelization to only 1536 GPUs; however, roughly 10,000 GPUs were used to train this model in a reasonable amount of time).</p>',
        legend: 'Green = how often DP talks. Red = how often TP talks. The second paragraph says why DP alone is not enough.',
      },
      figure: 15, pair: 'TP and DP',
      question: 'What happens to throughput when a layer is split across more GPUs than one server has?',
      alt: 'Throughput drops as each layer is split further, and the lines come together once the split crosses servers.',
      rule: 'Keep TP inside a server, to reduce the communication between servers in every layer. When possible, leave GPUs for DP copies.',
    },
  ];
  const ltr = value => `<bdi dir="ltr">${value}</bdi>`;

  Book.add({
    id: 'results', part: 'Part 4: Choices and results', title: 'Results and summary', minutes: 9,
    render(el, api) {
      const { make, html } = api;
      Talk.read(el, api, {
        src: 'From the paper · §5.1',
        html: '<p>Table 1 shows the model configurations along with the achieved FLOP/s (both per GPU and aggregate over all GPUs). We see super-linear scaling to 3072 A100 GPUs (384 DGX A100 nodes), since <mark class="g">GPU utilization improves as the models get larger (larger matrix multiplications)</mark> without significant increase in the communication time relative to computation time. […] We achieve <mark class="y">52% of peak device throughput for the largest model, and 44% of peak device throughput for the smallest model</mark>.</p>',
        legend: 'Green = why larger models run faster on each GPU. Yellow = how close each GPU gets to its peak. FLOP/s = how many calculations are done in one second.',
      });
      const explorer = make('section', 'sim', '<h3>Move through the configurations in the table</h3>');
      const controls = make('div', 'play');
      const previous = make('button', '', 'Smaller model');
      const next = make('button', '', 'Larger model');
      previous.type = next.type = 'button';
      controls.append(previous, next);
      const facts = make('div', 'facts');
      facts.setAttribute('role', 'status');
      explorer.append(controls, facts);
      el.append(explorer);

      let index = 0;
      function draw() {
        const [size, tensor, pipeline, gpus] = rows[index];
        const tensorLimit = rows.findIndex(row => row[1] === 8);
        const pipelineGrowth = rows.findIndex(row => row[2] > 1);
        previous.setAttribute('aria-disabled', String(index === 0));
        next.setAttribute('aria-disabled', String(index === rows.length - 1));
        facts.innerHTML = `
          <div><b>${ltr(size.toFixed(1))}</b><span>billion parameters</span></div>
      <div><b>${ltr(tensor)}</b><span>GPUs per stage (TP)</span></div>
      <div><b>${ltr(pipeline)}</b><span>Pipeline stages</span></div>
      <div><b>${ltr(gpus.toLocaleString('en-US'))}</b><span>GPUs in total</span></div>
      ${index === tensorLimit ? '<p>Each TP group now uses eight GPUs, the size of one server in the study.</p>' : ''}
          ${index === pipelineGrowth ? '<p>The number of pipeline stages starts to rise. Each TP group still uses eight GPUs.</p>' : ''}`;
      }
      previous.onclick = () => { if (index > 0) { index--; draw(); } };
      next.onclick = () => { if (index < rows.length - 1) { index++; draw(); } };
      draw();
      Talk.more(el, api, 'the full table from the paper', `<figure><img src="../assets/figures/table1.png" alt="Table 1 in the paper: parallelism configuration and throughput for each of the ten models">
      <figcaption>Table 1 in the paper · model configurations and measured throughput</figcaption></figure>`);
      html(el, '<h3>Guess what happens in each experiment</h3>');
      for (const { figure, pair, question, alt, rule, paper } of comparisons) {
        const block = make('section', 'sim', `<h4>Figure ${ltr(figure)} · comparing ${ltr(pair.replace(' and ', ' / '))}</h4><p>${question}</p>`);
        const reveal = make('button', '', 'Show the figure and what the paper says');
        reveal.type = 'button';
        reveal.setAttribute('aria-expanded', 'false');
        // לפי נבו (29.12.2026): כמו בשקפים הנסתרים של ההכנה: הקטע מהמאמר משמאל, הפיגר מימין, והכלל מתחת
        const answer = make('div', '', `<div class="side2"><div class="said"></div><div>
          <figure><img src="../assets/figures/fig${figure}.png" alt="${alt}">
      <figcaption>Figure ${ltr(figure)} in the paper · measured throughput per GPU</figcaption></figure>
      <div class="key"><p>${rule}</p></div></div></div>`);
        api.quote(answer.querySelector('.said'), paper);
        answer.id = 'result-figure-' + figure;
        answer.hidden = true;
        reveal.setAttribute('aria-controls', answer.id);
        reveal.onclick = () => {
          answer.hidden = !answer.hidden;
          reveal.setAttribute('aria-expanded', String(!answer.hidden));
          reveal.textContent = answer.hidden ? 'Show the figure and what the paper says' : 'Hide the figure and what the paper says';
        };
        block.append(reveal, answer);
        el.append(block);
      }
      Talk.discuss(el, api, {
        q: 'Your model is too large for one server. How would you split it?',
        a: ['Inside a server', 'Use TP to split each layer across GPUs in one server. Their links are faster.'],
        b: ['Between servers', 'Add pipeline stages until the model fits in memory. Then check how many model copies the batch size allows.'],
      });
      Talk.notes(el, api, [
        'Table (2 min): press “Larger model” and ask the class to say when t stops growing, and when p starts to grow.',
        'Three guesses (5 min): for each figure, vote first and then show it. Say the rule in one sentence.',
        'Close (2 min): go back to the question of the paper and let the class answer it. TP inside a server, PP between servers, DP with the GPUs that are left.']);
      Talk.then(el, api, 'Every configuration balances memory, waiting and communication. Now you can explain the choices in the table.');
    },
  });
})();
