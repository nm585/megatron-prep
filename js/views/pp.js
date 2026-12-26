// אחראי: Claude. הסימולטור של PP, משותף להכנה בבית ולשיעור. מחזיר פונקציית ניקוי.
window.Views = window.Views || {};
Views.pp = function (el, api) {
  const sim = api.make('section', 'sim', '<h3>Try it: cut the model into stages</h3><p class="note">12 layers and a batch of 12 examples. Click a layer to cut after it, and click again to undo. Up to four GPUs.</p>');
  const layers = api.make('div', 'layers'), ctl = api.make('div', 'ctl'), lanes = api.make('div', 'lanes'), lgd = api.make('div', 'lgd', '<span><i style="background:var(--pp)"></i>Working. The number is the microbatch</span><span><i style="background:repeating-linear-gradient(135deg,var(--mut) 0 3px,transparent 3px 7px)"></i>Waiting</span><span>Time runs to the right</span>');
  const play = api.make('div', 'play'), btn = api.make('button', 'main', 'Play'), range = api.make('input'), say = api.make('p', 'say'), facts = api.make('div', 'facts');
  btn.type = 'button'; range.type = 'range'; range.min = 0; range.max = 1000; range.id = 'pp-time'; range.dir = 'ltr'; range.style.flex = '1 1 180px'; range.setAttribute('aria-label', 'Time in the simulation'); play.append(btn, range); say.setAttribute('aria-live', 'polite');
  sim.append(layers, ctl, lanes, lgd, play, say, facts); el.append(sim);
  let cuts = [3, 6, 9], micro = 4, s, raf = 0, full = 0, result = { say: '', facts: '' }; // התוצאה נחשפת רק בסוף ההרצה, לא בזמן הבחירה
  const num = v => `<bdi>${v}</bdi>`;
  for (let i = 1; i <= 12; i++) { const b = api.make('button', '', String(i)); b.type = 'button'; b.onclick = () => {
    if (i === 12) return;
    if (cuts.includes(i)) cuts = cuts.filter(c => c !== i); else if (cuts.length < 3) cuts = [...cuts, i]; else { say.textContent = 'There are already four parts. Undo one cut to add another.'; return; }
    build(); }; layers.append(b); }
  const at = q => { const t = q * full; range.value = q * 1000; lanes.querySelectorAll('.past').forEach(e => { e.style.width = q * 100 + '%'; }); lanes.querySelectorAll('i').forEach(e => { const a = +e.dataset.a, b = +e.dataset.b; e.style.display = t > a ? 'block' : 'none'; e.style.width = (Math.min(b, t) - a) / full * 100 + '%'; });
    const done = q >= 1, text = done ? result.say : q > 0 ? 'Watch who works and who waits.' : 'Press Play to send the batch through the GPUs.';
    if (say.innerHTML !== text) say.innerHTML = text; // aria-live: לא לכתוב שוב את אותו משפט בכל פריים
    if (facts.hidden === done) { facts.hidden = !done; facts.innerHTML = done ? result.facts : ''; } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; btn.textContent = 'Play'; };
  const run = () => {
    if (raf) return stop();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return at(1);
    const q0 = range.value >= 1000 ? 0 : range.value / 1000, t0 = performance.now(), ms = 7000; btn.textContent = 'Pause';
    const tick = now => { const q = Math.min(1, q0 + (now - t0) / ms); at(q); if (q < 1) raf = requestAnimationFrame(tick); else stop(); }; raf = requestAnimationFrame(tick);
  };
  btn.onclick = run; range.oninput = () => { stop(); at(range.value / 1000); };
  function build() {
    stop(); s = PP.schedule({ cuts, micro }); full = s.total; const n = s.stages.length;
    [...layers.children].forEach((b, i) => { const g = s.stages.findIndex(x => i + 1 >= x.from && i + 1 <= x.to), x = s.stages[g]; b.className = [g % 2 ? 'alt' : '', cuts.includes(i + 1) ? 'cut' : '', x.from === i + 1 ? 'first' : '', x.to === i + 1 ? 'last' : ''].join(' '); b.setAttribute('aria-label', `Layer ${i + 1}, on GPU ${g + 1}${i < 11 ? (cuts.includes(i + 1) ? '. Undo the cut after it' : '. Cut after it') : ''}`); });
    lanes.innerHTML = s.stages.map((x, g) => `<div class="lane"><b>GPU ${g + 1}</b><div class="track"><div class="past"></div>${s.jobs.filter(j => j.stage === g).map(j => `<i class="${j.micro % 2 ? 'alt' : ''}" data-a="${j.start}" data-b="${j.end}" style="left:${j.start / full * 100}%">${j.micro + 1}</i>`).join('')}</div></div>`).join('');
    const sizes = s.stages.map(x => x.size), big = Math.max(...sizes), uneven = new Set(sizes).size > 1;
    result.say = n === 1 ? 'With no cut, one GPU holds all the layers and works alone.'
      : micro === 1 ? 'The batch moves as one block, so only one GPU works at any moment. We saved memory, but no time.'
      : uneven ? `The split is uneven. The GPU with ${big} layers is the slowest, and the others wait for it. This is why the paper gives each GPU an equal number of layers.`
      : 'The split is even. The only waiting left is at the start and end of the batch. What happens to it when you increase the number of microbatches?';
    const wait = s.idle.reduce((a, b) => a + b, 0) / (n * s.total);
    result.facts = `<div><b>${num(`${s.total} / ${s.single}`)}</b><span>time units, compared with a single GPU</span></div><div><b>${num(s.speedup.toFixed(1) + '×')}</b><span>speedup with ${n} GPUs, without communication time</span></div><div><b>${num(Math.round(wait * 100) + '%')}</b><span>of the time GPUs are waiting, on average</span></div><div><b>${num(`${big} / 12`)}</b><span>layers on the busiest GPU</span></div>`;
    at(0);
  }
  api.choice(ctl, { legend: 'Number of microbatches', value: micro, options: [1, 2, 3, 4, 6, 12].map(v => ({ v, t: String(v) })), onChange: v => { micro = v; build(); } });
  const eq = api.make('fieldset', '', '<legend>Even cut</legend>'), row = api.make('div', 'row');
  [2, 3, 4].forEach(k => { const b = api.make('button', '', `Into ${k}`); b.type = 'button'; b.onclick = () => { cuts = PP.even(12, k); build(); }; row.append(b); }); eq.append(row); ctl.append(eq);
  build();
  return stop;
};
