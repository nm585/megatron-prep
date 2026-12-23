window.dpPpSim = function (el, api) {
  const { make, choice } = api;
  const sim = make('section', 'sim', `
    <h3>Compare pipeline stages and model copies</h3>
    <p>Use the same GPUs in more copies or in more pipeline stages. Tensor parallelism is fixed at <bdi>t = 1</bdi>.</p>`);
  const controls = make('div', 'ctl');
  const copies = make('fieldset');
  const selector = make('select');
  selector.style.cssText = 'min-height:44px;max-width:100%;font:inherit;color:var(--ink);background:var(--bg)';
  selector.id = 'dp-pp-copies';
  const label = make('label', '', 'Model copies (d)');
  label.htmlFor = selector.id;
  label.style.display = 'block';
  copies.append(label, selector);
  const facts = make('p', 'say');
  facts.setAttribute('role', 'status');
  const chart = make('div', 'share');
  const note = make('p', 'note', 'Bubble time is relative to computation time, as in Figure 6. The bars show the same scale for all choices. A model must fit on the GPUs in one copy.');
  sim.append(controls, copies, facts, chart, note);
  el.append(sim);

  const config = { n: 16, batchRatio: 32, minPerCopy: 2 };
  let d = 4;
  const percent = ratio => (100 * ratio).toFixed(1) + '%';

  function draw() {
    const points = DpPp.compare(config);
    d = Math.min(d, config.n);
    const result = points.find(point => point.d === d);
    selector.replaceChildren(...points.map(point => {
      const option = make('option');
      option.value = point.d;
      option.textContent = point.d + (point.fits ? '' : ' (model does not fit)');
      return option;
    }));
    selector.value = d;
    facts.innerHTML = `<bdi>p = ${result.p}</bdi> stages per copy. <bdi>m = ${result.m}</bdi> microbatches per copy.
      Bubble: <bdi>${percent(result.bubble)}</bdi>. ${result.fits ? 'The model fits.' : 'The model does not fit.'}`;
    chart.innerHTML = points.map(point => `<div>
      <span>${point.d === d ? '<strong>d = ' + point.d + '</strong>' : 'd = ' + point.d}</span>
      <p aria-hidden="true"><i style="width:${100 * point.bubble}%;background:var(${point.fits ? '--pp' : '--mut'})"></i></p>
      <span>${percent(point.bubble)}${point.fits ? '' : '<br>Too small'}</span>
    </div>`).join('');
  }

  const options = values => values.map(v => ({ v, t: String(v) }));
  choice(controls, {
    legend: 'Total GPUs (n)', value: config.n, options: options(DpPp.gpuCounts),
    onChange(v) { config.n = v; draw(); },
  });
  choice(controls, {
    legend: 'Batch to microbatch size ratio (b′)', value: config.batchRatio, options: options(DpPp.batchRatios),
    onChange(v) { config.batchRatio = v; draw(); },
  });
  choice(controls, {
    legend: 'GPUs needed to hold one model copy', value: config.minPerCopy, options: options([1, 2, 4, 8]),
    onChange(v) { config.minPerCopy = v; draw(); },
  });
  selector.onchange = () => { d = Number(selector.value); draw(); };
  draw();
  Talk.discuss(sim, api, {
    q: 'Why not make as many copies as there are GPUs?',
    a: ['Waiting time', 'Try that choice and compare its bubble with the other configurations.'],
    b: ['Memory', 'Each copy would have to fit on one GPU. A larger model needs more GPUs per copy.'],
  });
  return () => sim.remove();
};
