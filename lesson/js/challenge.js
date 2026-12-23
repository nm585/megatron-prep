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
  const layout = make('section', 'challenge-layout', `
    <h4>GPU placement by server</h4>
    <p class="note">C is a model copy. S is a pipeline stage within that copy.
      GPUs with the same C and S share a layer through tensor parallelism (TP).</p>`);
  const servers = make('ol', 'challenge-servers');
  servers.setAttribute('role', 'list');
  servers.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));' +
    'gap:12px;padding:0;list-style:none';
  const capacityNote = make('p', 'note');
  layout.append(capacityNote, servers);
  sim.append(controls, feedback, layout);
  el.append(sim);

  const config = { p: 4, t: 4, d: 4 };
  const legends = {
    p: 'Pipeline stages (p)',
    t: 'GPUs per stage (t)',
    d: 'Copies (d)',
  };

  function drawPlacement(p, t, used) {
    const gpusPerCopy = p * t;
    const serverCount = scenario.gpus / scenario.perServer;
    servers.replaceChildren();
    for (let server = 0; server < serverCount; server++) {
      const start = server * scenario.perServer;
      const assigned = Math.max(0, Math.min(scenario.perServer, used - start));
      const card = make('li', 'challenge-server', `
        <h5>Server ${server + 1} <span class="note">· ${assigned}/${scenario.perServer} assigned</span></h5>`);
      card.style.cssText = 'min-inline-size:0;margin:0;padding:10px;border:1px solid var(--line);' +
        'border-radius:12px;background:var(--soft)';
      card.firstElementChild.style.cssText = 'margin:0 0 8px;font:inherit;font-weight:700';
      const slots = make('ol', 'challenge-gpus');
      slots.setAttribute('role', 'list');
      slots.style.cssText = 'display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;' +
        'padding:0;margin:0;list-style:none';
      for (let slot = 0; slot < scenario.perServer; slot++) {
        const gpu = start + slot;
        const copy = Math.floor(gpu / gpusPerCopy) + 1;
        const stage = Math.floor((gpu % gpusPerCopy) / t) + 1;
        const inUse = gpu < used;
        const cell = make('li', 'challenge-gpu', `
          <strong>GPU ${gpu + 1}</strong><br>
          ${inUse ? `<span>C${copy} · S${stage}</span>` : '<span>Free</span>'}`);
        cell.style.cssText = 'min-inline-size:0;margin:0;padding:6px 2px;text-align:center;' +
          'border:1px solid var(--line);border-radius:6px;font-size:.78rem;line-height:1.35;' +
          (inUse ? 'background:var(--tp-s);border-block-start:3px solid var(--tp)' : 'background:var(--bg)');
        slots.append(cell);
      }
      card.append(slots);
      servers.append(card);
    }
    capacityNote.hidden = used <= scenario.gpus;
    capacityNote.textContent = used > scenario.gpus
      ? `The diagram shows the available ${scenario.gpus} GPUs. The other ${used - scenario.gpus} requested GPUs cannot be assigned.`
      : '';
  }

  function draw() {
    const { p, t, d } = config;
    const result = Challenge.assess(config);
    const allocation = result.match ? 'All the GPUs are in use.' :
      result.used > scenario.gpus ? 'There are not enough GPUs for this configuration.' : 'Some GPUs are still free.';
    const model = result.fits ? 'Each copy has enough GPUs for the model.' : 'Each copy needs more GPUs to fit the model in memory.';
    const placement = result.crossesServers ? 'A TP group has to cross servers.' :
      'Every TP group can sit inside one server.';
    const counts = result.totals
      ? `<p>The simulator counts ${ltr(result.totals.tp)} TP operations and ${ltr(result.totals.pp)}
      PP transfers per copy, and ${ltr(result.totals.dp)} DP rounds per batch.</p>`
      : '<p>Use fewer GPUs to see the count of communication operations.</p>';
    feedback.innerHTML = `
      <ul>
      <li>GPUs requested: ${ltr(`${p} × ${t} × ${d} = ${result.used}`)}. ${allocation}</li>
      <li>GPUs per copy: ${ltr(p * t)}. ${model}</li>
        <li>${placement}</li>
      <li>Bubble relative to working time, with ${ltr(result.microbatches)} microbatches per copy:
      ${ltr(`(p − 1) / m = ${result.bubble}`)}.</li>
      </ul>${counts}`;
    drawPlacement(p, t, result.used);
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
