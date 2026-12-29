// אחראי: Codex
(function () {
  const source = new URL('../sims/microbatch.js', document.currentScript.src).href;
  let loading;

  function loadSimulator() {
    if (globalThis.Microbatch) return Promise.resolve(globalThis.Microbatch);
    if (!loading) {
      loading = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = source;
        script.onload = () => resolve(globalThis.Microbatch);
        script.onerror = () => {
          script.remove();
          loading = undefined;
          reject(new Error('Microbatch simulator unavailable'));
        };
        document.head.append(script);
      });
    }
    return loading;
  }

  function showSimulator(sim, api, model) {
    const { make, choice } = api;
    const controls = make('div', 'ctl');
    const facts = make('div', 'facts');
    const chart = make('div', 'share');
    facts.setAttribute('role', 'status');
    sim.replaceChildren(controls, facts, make('h4', '', 'Relative throughput'), chart);

    let batch = model.batches[0];
    let size = model.sizes[0];
    const ltr = value => `<bdi dir="ltr">${value}</bdi>`;
    const options = (values, symbol) => values.map(v => ({ v, t: ltr(`${symbol} = ${v}`) }));
    function draw() {
      const { microbatches, slots, slotTime, throughput } = model.estimate(batch, size);
      facts.innerHTML = `
        <div><b>${ltr(microbatches)}</b><span>number of microbatches</span></div>
      <div><b>${ltr(slots)}</b><span>number of slots in the pipeline</span></div>
      <div><b>${ltr(slotTime.toFixed(2) + '×')}</b><span>slot length, relative to b = 1</span></div>
      <div><b>${ltr(throughput.toFixed(2) + '×')}</b><span>estimated throughput, relative to b = 1</span></div>`;

      const points = model.sizes.map(b => ({ b, ...model.estimate(batch, b) }));
      const max = Math.max(...points.map(point => point.throughput));
      chart.innerHTML = points.map(point => `<div>
        <span>${point.b === size ? '<strong>' + ltr(`b = ${point.b}`) + '</strong>' : ltr(`b = ${point.b}`)}</span>
        <p aria-hidden="true"><i style="width:${100 * point.throughput / max}%;background:var(${point.b === size ? '--pp' : '--mut'})"></i></p>
        ${ltr(point.throughput.toFixed(2) + '×')}
      </div>`).join('');
    }

    choice(controls, { legend: 'Batch size', value: batch,
      options: options(model.batches, 'B'), onChange(v) { batch = v; draw(); } });
    choice(controls, { legend: 'Microbatch size', value: size,
      options: options(model.sizes, 'b'), onChange(v) { size = v; draw(); } });
    draw();
  }

  window.tradeoffBoard = function (el, api) {
    const { make, choice } = api;
    const entries = [
      ['p', 'Pipeline stages', 'A large model can be spread over more GPUs and servers.', 'With a fixed number of microbatches, the bubble grows.'],
      ['t', 'GPUs that share a layer', 'Each GPU stores fewer weights.', 'Every layer needs all-reduce operations. They cost more when a TP group spans servers.'],
      ['d', 'Copies', 'More examples are processed in parallel.', 'With a fixed batch size, each copy gets fewer microbatches.'],
      ['m', 'Microbatches', 'The bubble is smaller relative to the working time.', 'GPipe stores more activations. With a fixed batch, each microbatch is also smaller.'],
      ['b', 'Microbatch size', 'Larger matrix multiplications can process each example faster.', 'There are fewer microbatches in the pipeline. GPUs may spend more of the batch waiting.'],
      ['v', 'Chunks per GPU', 'With interleaving, the bubble shrinks by a factor of v.', 'There is more communication between GPUs, and m must be a multiple of p.'],
    ];
    const board = make('section', 'sim', '<h3>The trade-off board</h3><p>Choose a parameter. Predict the benefit and the cost of increasing it. Then reveal the trade-off.</p>');
    const controls = make('div', 'ctl');
    const prompt = make('p');
    prompt.id = 'tradeoff-prompt';
    const reveal = make('button', '', 'Reveal');
    reveal.type = 'button';
    reveal.setAttribute('aria-describedby', prompt.id);
    const status = make('p', 'note');
    status.setAttribute('role', 'status');
    const table = make('table', '', `
      <caption>What changes when each parameter increases</caption>
      <thead><tr><th scope="col">Parameter</th><th scope="col">Benefit</th><th scope="col">Cost</th></tr></thead>
      <tbody>${entries.map(([symbol, label]) => `<tr><th scope="row">${label} <bdi dir="ltr">(${symbol})</bdi></th><td>Not revealed yet</td><td>Not revealed yet</td></tr>`).join('')}</tbody>`);
    table.style.cssText = 'inline-size:100%;table-layout:fixed;overflow-wrap:anywhere';
    const revealed = new Set();
    let selected = entries[0][0];

    function update() {
      const [, label] = entries.find(([symbol]) => symbol === selected);
      prompt.innerHTML = `What happens when we increase <b>${label.toLowerCase()} (${selected})</b>?`;
      reveal.setAttribute('aria-disabled', String(revealed.has(selected)));
      reveal.textContent = revealed.has(selected) ? 'Already revealed' : 'Reveal the trade-off';
    }

    choice(controls, {
      legend: 'Parameter to discuss',
      value: selected,
      options: entries.map(([v, label]) => ({ v, t: `${label} <bdi dir="ltr">(${v})</bdi>` })),
      onChange(v) { selected = v; update(); },
    });
    reveal.onclick = () => {
      if (revealed.has(selected)) return;
      const index = entries.findIndex(([symbol]) => selected === symbol);
      const [, label, benefit, cost] = entries[index];
      const cells = table.tBodies[0].rows[index].cells;
      cells[1].innerHTML = benefit;
      cells[2].innerHTML = cost;
      revealed.add(selected);
      status.textContent = `The trade-off for “${label}” is revealed. ${revealed.size} of ${entries.length} are visible.`;
      update();
    };
    update();
    board.append(controls, prompt, reveal, status, table);
    el.append(board);
  };

  Book.add({
    id: 'microbatch', part: 'Part 4: Choices and results', title: 'Microbatch size', minutes: 6, axis: 'pp',
    render(el, api) {
      Talk.read(el, api, {
        src: 'From the paper · §3.4',
        html: '<p>Given functions t<sub>f</sub>(b) and t<sub>b</sub>(b) that map the microbatch size to the forward and backward computation times for a single microbatch, the total time spent computing a batch, ignoring communication cost, is (as before, define b′ as B/d):</p><p><mark class="y">(b′/b + p − 1)</mark> · <mark class="g">(t<sub>f</sub>(b) + t<sub>b</sub>(b))</mark>.</p><p>The microbatch size thus affects both the arithmetic intensity of operations as well as the pipeline bubble size (by affecting m).</p>',
        legend: 'Yellow = the number of slots: b′/b microbatches plus p − 1 slots of bubble. Green = the length of one slot, which depends on b. “Arithmetic intensity” is how much computing the GPU does for every value it reads from memory.',
      });
      api.html(el, `<h3>Try different sizes</h3>
      <p>The pipeline has 8 stages and one model copy. A larger microbatch takes longer per slot and less time per example. It also leaves fewer slots for work, so the bubble takes up more of the total time.</p>
      <p class="note">We estimate slot lengths from Figure 7 and compare them with the length at b = 1. Equation (1) multiplies slot length by the number of slots. It leaves out communication time.</p>`);
      const sim = api.make('section', 'sim', '<p role="status">Loading the simulation…</p>');
      el.append(sim);
      loadSimulator().then(model => {
        if (sim.isConnected) showSimulator(sim, api, model);
      }).catch(() => {
        sim.textContent = 'The simulation did not load. You can continue with the figures from the paper.';
      });
      api.html(el, `<p class="terms"><b>In the formula:</b> B = the batch size. b = the microbatch size. d = the number of model copies, here 1. m = the microbatches in each pipeline. p = pipeline stages. T = the time of one batch. t<sub>f</sub>(b) and t<sub>b</sub>(b) = the time of the forward and the backward pass of one microbatch of size b.</p><p class="formula" dir="ltr">m = B / (b · d)<br>T ≈ (m + p − 1) · (t<sub>f</sub>(b) + t<sub>b</sub>(b))</p>`);
      Talk.discuss(el, api, {
        q: 'Why does a microbatch larger than the best size hurt more when the batch is small?',
        a: ['Compute efficiency', 'The time per example drops as larger multiplications use the GPU better.'],
        b: ['The bubble', 'Fewer microbatches are left, so waiting takes a larger share of the time.'],
      });
      Talk.notes(el, api, [
        'Before the simulator (2 min): ask what gets better and what gets worse when b grows.',
        'Simulator (2 min): start with B = 128 and go from b = 1 to b = 16. Then do the same with B = 512, and compare how much is lost at b = 16.',
        'Discuss (2 min). With a small batch there are few microbatches, so every one we lose makes the bubble larger.']);
      Talk.then(el, api, 'Next we look at the figures of the paper for the bubble and the microbatch size.');
    },
  });

  // לפי נבו (29.12.2026): המרצה ביקש את פיגרים 6, 7 ו-8. התמונות נחתכו מה-PDF של SC '21 (עמ' 6), הכיתובים מועתקים כמו שהם, וכל פיגר עם הקטע מהמאמר שמסביר אותו
  Book.add({
    id: 'figs-6-8', part: 'Part 4: Choices and results', title: 'Figures 6, 7 and 8 of the paper', minutes: 2, axis: 'pp',
    render(el, api) {
      const row = (n, alt, caption) => {
        const r = api.make('div', 'side2', `<div class="said"></div><div><figure><img src="../assets/figures/fig${n}.png" alt="${alt}"><figcaption>${caption}</figcaption></figure></div>`);
        el.append(r);
        return r.querySelector('.said');
      };
      api.html(el, '<p>Three figures from §3 of the paper. Figure 6 shows how the bubble changes with the number of model copies. Figures 7 and 8 show the microbatch size of the last slide.</p>');
      const f6 = row(6, 'Figure 6: the pipeline bubble size falls as the data-parallel size d grows, for four settings of n and b′',
        '<b>Figure 6:</b> Fraction of time spent idling due to pipeline flush (pipeline bubble size) versus data-parallel size (d), for different numbers of GPUs (n) and ratio of batch size to microbatch size (b′ = B/b). · p. 6');
      api.quote(f6, {
        src: 'From the paper · §3.3.1, p. 5',
        html: '<p>As d becomes larger, n − d becomes smaller, and thus <mark class="y">the pipeline bubble becomes smaller</mark>. Figure 6 shows the behavior of the pipeline bubble size for various values of d, n, and b′.</p>',
        legend: 'Yellow = what Figure 6 shows. n = the number of GPUs. d = the number of model copies. b′ = the microbatches in each batch.',
      });
      const f7 = row(7, 'Figure 7: achieved teraFLOP/s per GPU rises with the microbatch size, from 1 to 16',
        '<b>Figure 7:</b> Per-GPU throughput versus microbatch size for a GPT model with a billion parameters (128 attention heads, hidden size of 4096, 4 transformer layers). · p. 6');
      api.quote(f7, {
        src: 'From the paper · §3.4, p. 6',
        html: '<p>For example, we see in Figure 7 that <mark class="g">per-GPU throughput increases by up to 1.3× with a larger microbatch size</mark> on a single GPU.</p>',
        legend: 'Green = a larger microbatch makes each slot more efficient. This is one GPU, so there is no bubble here.',
      });
      const f8 = row(8, 'Figure 8: normalized estimated throughput for batch sizes 128 and 512. Both peak at a microbatch size of 4',
        '<b>Figure 8:</b> Behavior of normalized estimated throughput (time computed as t = (b′/b + p − 1) · (t<sub>f</sub>(b) + t<sub>b</sub>(b))) with respect to the microbatch size b for the same GPT model from Figure 7. · p. 6');
      api.quote(f8, {
        src: 'From the paper · §3.4, p. 6',
        html: '<p>Figure 8 shows estimated throughput (equation (1) used to estimate processing time) for a GPT model with a billion parameters and (p, t) = (8, 8). <mark class="y">The optimal b for both batch sizes is 4</mark>.</p>',
        legend: 'Yellow = the best microbatch size in the estimate. After 4 the bubble grows faster than each slot gains.',
      });
      Talk.notes(el, api, [
        'Figure 6 (1 min): more model copies leave fewer stages, so the bubble shrinks. With a larger b′ the bubble is small from the start.',
        'Figures 7 and 8 (1 min): Figure 7 is the gain of one GPU. Figure 8 adds the bubble, so the curve rises and then falls.']);
      Talk.then(el, api, 'We chose the microbatch size. Next we see how the paper chose p, t and d, and what it measured.');
    },
  });
})();
