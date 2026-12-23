// אחראי: Claude. כמה נתונים כל שיטה מעבירה, במודל בגודל GPT-3. החישוב ב-sims/traffic.js.
window.trafficSim = function (el, api) {
  const cfg = { t: 8, p: 12, d: 2, m: 32 }, N = { tp: 'TP', pp: 'PP', dp: 'DP' };
  const sim = api.make('section', 'sim', `<h3>Simulator: how much data does each method move?</h3><p class="note">A model the size of GPT-3: 96 layers, h = 12,288, s = 2,048 and 175 billion parameters, with b = 1 and two bytes per number. We count one batch, for one GPU. For PP we count one boundary between two stages.</p>`);
  const ctl = api.make('div', 'ctl'), eq = api.make('p', 'eq-n'), rows = api.make('div', 'moves'), say = api.make('p', 'say');
  say.setAttribute('aria-live', 'polite'); sim.append(ctl, eq, rows, say); el.append(sim);
  const size = x => x >= 1e9 ? `${(x / 1e9).toFixed(1)} GB` : `${(x / 1e6).toFixed(0)} MB`, num = x => x.toLocaleString('en-US'), time = x => x >= 1 ? `${x.toFixed(1)} s` : `${(x * 1000).toFixed(0)} ms`;
  function draw() {
    const r = Traffic.plan(cfg), keys = ['tp', 'pp', 'dp'], max = Math.max(...keys.map(k => r[k].total), 1), used = keys.filter(k => r[k].times), top = used.reduce((a, k) => !a || r[k].total > r[a].total ? k : a, '');
    eq.innerHTML = `<bdi dir="ltr"><b style="color:var(--tp)">${cfg.t}</b> × <b style="color:var(--pp)">${cfg.p}</b> × <b style="color:var(--dp)">${cfg.d}</b> = ${r.gpus} GPUs, ${r.layers} layers on each</bdi>`;
    rows.innerHTML = keys.map(k => { const x = r[k]; return `<div data-axis="${k}"><h4>${N[k]}</h4>${x.times ? `<p class="bar"><i style="width:${Math.max(.5, x.total / max * 100)}%"></i></p><strong>${size(x.total)}</strong><p class="how">${num(x.times)} ${x.times === 1 ? 'time' : 'times'} per batch, ${size(x.each)} each time. Over one 200 Gb/s InfiniBand card this takes ${time(x.sec)}.</p>` : '<p class="how">Not used: this split is set to 1, so nothing moves.</p>'}</div>`; }).join('');
    const biggestEach = used.reduce((a, k) => !a || r[k].each > r[a].each ? k : a, '');
    say.innerHTML = !used.length ? 'One GPU does everything, so nothing moves. But a model of this size does not fit on it.'
      : used.length === 1 ? `Only ${N[top]} is used here. Increase another split to compare.`
      : `${N[top]} moves the most data: ${size(r[top].total)} in every batch. ${biggestEach !== top ? `One ${N[biggestEach]} operation is bigger, but it happens much less often.` : `Its single operation is also the biggest here.`}`;
  }
  const ch = (k, axis, legend, vs) => { const w = api.make('div'); if (axis) w.dataset.axis = axis; ctl.append(w); api.choice(w, { legend, value: cfg[k], options: vs.map(v => ({ v, t: String(v) })), onChange: v => { cfg[k] = v; draw(); } }); };
  ch('t', 'tp', 'GPUs that share a layer (t)', [1, 2, 4, 8]); ch('p', 'pp', 'Pipeline stages (p)', [1, 4, 12]); ch('d', 'dp', 'Copies (d)', [1, 2, 8]); ch('m', '', 'Microbatches (m)', [8, 32, 128]);
  draw();
};
