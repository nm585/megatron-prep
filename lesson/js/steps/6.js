// אחראי: Codex. הערכים מועתקים מטבלה 1 במאמר.
(function () {
  const rows = [
    [1.7, 1, 1, 32], [3.6, 2, 1, 64], [7.5, 4, 1, 128], [18.4, 8, 1, 256],
    [39.1, 8, 2, 512], [76.1, 8, 4, 1024], [145.6, 8, 8, 1536],
    [310.1, 8, 16, 1920], [529.6, 8, 35, 2520], [1008.0, 8, 64, 3072],
  ];
  const comparisons = [
    {
      figure: 13, pair: 'TP and PP',
      question: 'With 64 GPUs, which combination of TP and PP would give the highest throughput?',
      alt: 'Throughput per GPU peaks with eight pipeline stages and eight GPUs per layer.',
      rule: 'In the configurations tested, the peak came when TP stayed inside one server and PP split the model between servers.',
    },
    {
      figure: 14, pair: 'PP and DP',
      question: 'If the model already fits in memory, what happens to throughput when we replace copies of the model with more pipeline stages?',
      alt: 'Throughput drops as the number of pipeline stages grows, for both batch sizes tested.',
      rule: 'Use just enough PP stages for the model to fit in memory. Use the remaining GPUs for DP copies, as long as the batch size allows it.',
    },
    {
      figure: 15, pair: 'TP and DP',
      question: 'What happens to throughput when a layer is split across more GPUs than one server has?',
      alt: 'Throughput drops as each layer is split further, and the lines come together once the split crosses servers.',
      rule: 'Keep TP inside a server, to reduce the communication between servers in every layer. When possible, leave GPUs for DP copies.',
    },
  ];
  const ltr = value => `<bdi dir="ltr">${value}</bdi>`;

  Book.add({
    id: 'results', part: 'Part 4: Choices and results', title: 'Results and summary', minutes: 15,
    render(el, api) {
      const { make, html } = api;
      Talk.read(el, api, {
        src: 'Section 5.1 of the paper',
        html: '<p>Table 1 shows the model configurations along with the achieved FLOP/s (both per GPU and aggregate over all GPUs).</p>',
        legend: 'The table lets us follow how the configuration changes with the size of the model.',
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
      <div><b>${ltr(tensor)}</b><span>GPUs in each TP group</span></div>
      <div><b>${ltr(pipeline)}</b><span>PP stages</span></div>
      <div><b>${ltr(gpus.toLocaleString('en-US'))}</b><span>GPUs in total</span></div>
      ${index === tensorLimit ? '<p>Here the layer split reaches eight GPUs, the size of one server in the paper’s system.</p>' : ''}
          ${index === pipelineGrowth ? '<p>Here pipeline stages are added. The layer split stays the same in the following rows too.</p>' : ''}`;
      }
      previous.onclick = () => { if (index > 0) { index--; draw(); } };
      next.onclick = () => { if (index < rows.length - 1) { index++; draw(); } };
      draw();
      html(el, `<figure><img src="../assets/figures/table1.png" alt="Table 1 in the paper: parallelism configuration and throughput for each of the ten models">
      <figcaption>Table 1 in the paper · model configurations and measured throughput</figcaption></figure>
      <h3>Guess what happens in each experiment</h3>`);
      for (const { figure, pair, question, alt, rule } of comparisons) {
        const block = make('section', 'sim', `<h4>Figure ${ltr(figure)} · comparing ${ltr(pair.replace(' and ', ' / '))}</h4><p>${question}</p>`);
        const reveal = make('button', '', 'Show the figure and the rule');
        reveal.type = 'button';
        reveal.setAttribute('aria-expanded', 'false');
        const answer = make('div', '', `
          <figure class="narrow"><img src="../assets/figures/fig${figure}.png" alt="${alt}">
      <figcaption>Figure ${ltr(figure)} in the paper · measured throughput per GPU</figcaption></figure>
      <p>${rule}</p>`);
        answer.id = 'result-figure-' + figure;
        answer.hidden = true;
        reveal.setAttribute('aria-controls', answer.id);
        reveal.onclick = () => {
          answer.hidden = !answer.hidden;
          reveal.setAttribute('aria-expanded', String(!answer.hidden));
          reveal.textContent = answer.hidden ? 'Show the figure and the rule' : 'Hide the figure and the rule';
        };
        block.append(reveal, answer);
        el.append(block);
      }
      Talk.discuss(el, api, {
        q: 'If your model grew beyond the capacity of one server, how would you start splitting it?',
        a: ['Inside a server', 'Split layers across the GPUs of the same server, to use the fast link.'],
        b: ['Between servers', 'Add stages until the model fits in memory. Then check how many copies the batch size allows.'],
      });
      const stop = challengeSim(el, api);
      Talk.then(el, api, 'Every configuration balances memory, waiting and communication. Now you can explain the choices in the table.');
      return stop;
    },
  });
})();
