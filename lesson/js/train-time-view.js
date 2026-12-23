window.trainTimeSim = function (el, api) {
  const { make, choice } = api;
  const sim = make('section', 'sim', `
    <h3>Estimate training time</h3>
    <p>Choose a model and a GPU count. Equation (4) in Section 5.1 divides the estimated work by the aggregate throughput.</p>
    <p class="formula" dir="ltr">Time ≈ 8TP / (nX)</p>
    <p class="note">T is the number of tokens, P is the number of parameters, n is the GPU count, and X is the measured throughput per GPU.</p>`);
  const controls = make('div', 'ctl');
  const facts = make('div', 'facts');
  const note = make('p', 'say');
  const result = make('div');
  result.setAttribute('role', 'status');
  result.append(facts, note);
  sim.append(controls, result);
  el.append(sim);

  const number = value => value.toLocaleString('en-US');
  let model = 'gpt3';
  let count = TrainTime.models[model].gpus;
  const paintCount = choice(controls, {
    legend: 'A100 GPUs (n)', value: count,
    options: TrainTime.gpuCounts.map(v => ({ v, t: number(v) })),
    onChange(v) { count = v; draw(); },
  });

  function draw() {
    const estimate = TrainTime.estimate(model, count);
    facts.innerHTML = `
      <div><b>${number(estimate.parameters / 1e9)}B</b><span>Parameters (P)</span></div>
      <div><b>${number(estimate.tokens / 1e9)}B</b><span>Tokens (T)</span></div>
      <div><b>${number(estimate.throughput / 1e12)}</b><span>TFLOP/s per GPU (X)</span></div>
      <div><b>${(estimate.aggregate / 1e15).toFixed(1)}</b><span>PFLOP/s across ${number(count)} GPUs (nX)</span></div>
      <div><b>≈ ${number(Math.round(estimate.days))} days</b><span>Estimated training time</span></div>`;
    note.textContent = estimate.paperConfiguration
      ? 'This is the GPU count used for this model in the paper’s estimate.'
      : 'This calculation holds throughput per GPU fixed. It does not measure throughput or check model fit at this GPU count.';
  }

  const modelControls = make('div');
  controls.prepend(modelControls);
  choice(modelControls, {
    legend: 'Model', value: model, options: Object.entries(TrainTime.models).map(([v, entry]) => ({ v, t: entry.label })),
    onChange(v) { model = v; count = TrainTime.models[v].gpus; paintCount(count); draw(); },
  });
  draw();
  Talk.discuss(sim, api, {
    q: 'Why could the observed training time differ when we change the GPU count?',
    a: ['Throughput', 'Communication and the pipeline bubble can change the throughput per GPU.'],
    b: ['Memory', 'Check whether the model and training state fit before comparing speed.'],
  });
  return () => sim.remove();
};
