// אחראי: Codex. מרכיבים את האתגר באמצעות challengeSim(el, api).
window.challengeSim = function (el, api) {
  const { make, choice } = api;
  const { scenario, options } = Challenge;
  const ltr = value => `<bdi dir="ltr">${value}</bdi>`;
  const sim = make('section', 'sim', `
      <h3>The challenge: build a configuration for ${ltr(scenario.gpus)} GPUs</h3>
      <p>Every server has ${ltr(scenario.perServer)} GPUs, and every copy of the model needs at least ${ltr(scenario.perModel)}.
      Choose stages, GPUs per stage and copies. Try to use all the GPUs.</p>`);
  const controls = make('div', 'ctl');
  const feedback = make('div');
  feedback.setAttribute('role', 'status');
  sim.append(controls, feedback);
  el.append(sim);

  const config = { p: 4, t: 4, d: 4 };
  const legends = {
    p: 'Pipeline stages (p)',
    t: 'GPUs per stage (t)',
    d: 'Copies (d)',
  };

  function draw() {
    const { p, t, d } = config;
    const result = Challenge.assess(config);
    const allocation = result.match ? 'All the GPUs are in use.' :
      result.used > scenario.gpus ? 'There are not enough GPUs for this configuration.' : 'Some GPUs are still free.';
    const model = result.fits ? 'The model fits, by the limit of this exercise.' : 'Each copy is short of memory, by the limit of this exercise.';
    const placement = result.crossesServers ? 'A TP group has to cross servers.' :
      'Every TP group can sit inside one server.';
    const counts = result.totals
      ? `<p>The simulator counts ${ltr(result.totals.tp)} TP operations and ${ltr(result.totals.pp)}
      PP transfers per copy, and ${ltr(result.totals.dp)} DP rounds per batch.</p>`
      : '<p>Use fewer GPUs to see the count of communication operations.</p>';
    feedback.innerHTML = `
      <ul>
      <li>GPUs in use: ${ltr(`${p} × ${t} × ${d} = ${result.used}`)}. ${allocation}</li>
      <li>GPUs per copy: ${ltr(p * t)}. ${model}</li>
        <li>${placement}</li>
      <li>Bubble relative to working time, with ${ltr(result.microbatches)} microbatches per copy:
      ${ltr(`(p − 1) / m = ${result.bubble}`)}.</li>
      </ul>${counts}`;
  }

  for (const key of Object.keys(config)) {
    choice(controls, {
      legend: legends[key],
      options: options[key].map(v => ({ v, t: ltr(`${key} = ${v}`) })),
      value: config[key],
      onChange(v) { config[key] = v; draw(); },
    });
  }
  draw();
  Talk.discuss(sim, api, {
    q: 'Which other configuration also uses all the GPUs? What changes in the bubble, and in where the communication happens?',
    a: ['Where the communication happens', 'Compare what happens when the TP groups stay inside one server.'],
    b: ['The length of the pipeline', 'Check whether fewer stages still leave enough memory for each copy.'],
  });
  return () => sim.remove();
};
