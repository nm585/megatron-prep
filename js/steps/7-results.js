// אחראי: Claude. "דלת סתרים" בהכנה (לפי נבו, 27.12.2026): מה שבעמוד 15 של השיעור, תוצאות המאמר על השילוב בין השיטות.
// הצעדים מוסתרים: נכנסים אליהם רק אם בצעד TP לוחצים על טקסט הזמן בראש העמוד ואז על Next. בלי זה ההכנה לא משתנה.
// הערכים מועתקים מטבלה 1 במאמר, כמו ב-lesson/js/steps/6.js.
(function () {
  const rows = [
    [1.7, 1, 1, 32], [3.6, 2, 1, 64], [7.5, 4, 1, 128], [18.4, 8, 1, 256],
    [39.1, 8, 2, 512], [76.1, 8, 4, 1024], [145.6, 8, 8, 1536],
    [310.1, 8, 16, 1920], [529.6, 8, 35, 2520], [1008.0, 8, 64, 3072],
  ];
  const ltr = value => `<bdi dir="ltr">${value}</bdi>`;
  const part = 'Extra: what the paper found';

  Book.add({
    id: 'found-table', hidden: true, part, title: 'How the configuration grows with the model', minutes: 0, optional: 3,
    render(el, api) {
      const { make, html } = api;
      api.quote(el, {
        src: 'Section 5.1 of the paper',
        html: '<p>Table 1 shows the model configurations along with the achieved FLOP/s (both per GPU and aggregate over all GPUs).</p>',
        legend: 'FLOP/s = how many calculations are done in one second. The table lets us follow how the configuration changes with the size of the model.',
      });
      const explorer = make('section', 'sim', '<h3>Move through the configurations in the table</h3>');
      const controls = make('div', 'play'), previous = make('button', '', 'Smaller model'), next = make('button', '', 'Larger model'), facts = make('div', 'facts');
      previous.type = next.type = 'button'; facts.setAttribute('role', 'status');
      controls.append(previous, next); explorer.append(controls, facts); el.append(explorer);
      let index = 0;
      const tensorLimit = rows.findIndex(row => row[1] === 8), pipelineGrowth = rows.findIndex(row => row[2] > 1);
      function draw() {
        const [size, tensor, pipeline, gpus] = rows[index];
        previous.disabled = index === 0; next.disabled = index === rows.length - 1;
        facts.innerHTML = `<div><b>${ltr(size.toFixed(1))}</b><span>billion parameters</span></div>
          <div><b>${ltr(tensor)}</b><span>GPUs per stage (TP)</span></div>
          <div><b>${ltr(pipeline)}</b><span>Pipeline stages</span></div>
          <div><b>${ltr(gpus.toLocaleString('en-US'))}</b><span>GPUs in total</span></div>`;
        say.innerHTML = index === tensorLimit ? 'Each TP group now uses eight GPUs, the size of one server in the study.'
          : index === pipelineGrowth ? 'The number of pipeline stages starts to rise. Each TP group still uses eight GPUs.'
          : index < tensorLimit ? 'Small models: TP grows, and there is one pipeline stage.' : 'TP stays at eight GPUs. Only the pipeline grows.';
      }
      const say = make('p', 'say'); say.setAttribute('aria-live', 'polite'); explorer.append(say);
      previous.onclick = () => { if (index > 0) { index--; draw(); } };
      next.onclick = () => { if (index < rows.length - 1) { index++; draw(); } };
      draw();
      html(el, `<div class="fig"><img src="assets/figures/table1.png" alt="Table 1 in the paper: parallelism configuration and throughput for each of the ten models"><p class="note">Table 1 in the paper · model configurations and measured throughput</p></div>`);
    },
  });

  const comparisons = [
    { id: 'found-tp-pp', axis: 'tp', figure: 13, pair: 'TP and PP', title: 'TP or PP?',
      question: 'With 64 GPUs, which combination of TP and PP would give the highest throughput?',
      alt: 'Throughput per GPU peaks with eight pipeline stages and eight GPUs per layer.',
      rule: 'In the configurations tested, the peak came when TP stayed inside one server and PP split the model between servers.' },
    { id: 'found-pp-dp', axis: 'pp', figure: 14, pair: 'PP and DP', title: 'PP or DP?',
      question: 'If the model already fits in memory, what happens to throughput when we replace copies of the model with more pipeline stages?',
      alt: 'Throughput drops as the number of pipeline stages grows, for both batch sizes tested.',
      rule: 'Use just enough pipeline stages for the model to fit in memory. Use the remaining GPUs for DP copies, as long as the batch size allows it.' },
    { id: 'found-tp-dp', axis: 'dp', figure: 15, pair: 'TP and DP', title: 'TP or DP?',
      question: 'What happens to throughput when a layer is split across more GPUs than one server has?',
      alt: 'Throughput drops as each layer is split further, and the lines come together once the split crosses servers.',
      rule: 'Keep TP inside a server, to reduce the communication between servers in every layer. When possible, leave GPUs for DP copies.' },
  ];
  comparisons.forEach((c, i) => Book.add({
    id: c.id, hidden: true, part, title: `${c.title} Figure ${c.figure} of the paper`, minutes: 0, optional: 2, axis: c.axis,
    render(el, api) {
      const { make, html } = api;
      const block = make('section', 'sim', `<h3>Guess first · comparing ${ltr(c.pair.replace(' and ', ' / '))}</h3><p>${c.question}</p>`);
      const reveal = make('button', 'main', 'Show the figure and the rule'), answer = make('div', '', `
        <div class="fig"><img src="assets/figures/fig${c.figure}.png" alt="${c.alt}"><p class="note">Figure ${ltr(c.figure)} in the paper · measured throughput per GPU</p></div>
        <div class="key"><p>${c.rule}</p></div>`);
      reveal.type = 'button'; answer.id = 'found-figure-' + c.figure; answer.hidden = true;
      reveal.setAttribute('aria-expanded', 'false'); reveal.setAttribute('aria-controls', answer.id);
      reveal.onclick = () => { answer.hidden = !answer.hidden; reveal.setAttribute('aria-expanded', String(!answer.hidden)); reveal.textContent = answer.hidden ? 'Show the figure and the rule' : 'Hide the figure and the rule'; };
      block.append(reveal, answer); el.append(block);
      if (i === comparisons.length - 1) html(el, '<div class="key"><p><b>Together:</b> TP inside a server, PP between servers, and DP with the GPUs that are left. Every configuration balances memory, waiting and communication.</p></div>');
    },
  }));
})();
