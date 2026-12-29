// אחראי: Claude. הסימולטור של PP, משותף להכנה בבית ולשיעור. מחזיר פונקציית ניקוי.
window.Views = window.Views || {};
Views.pp = function (el, api) {
  const sim = api.make('section', 'sim', '<h3>Try it: cut the model into stages</h3><p class="note">The model has 12 layers, L1 to L12, and the batch has 8 examples. Each frame is one GPU and the layers it holds. Click a layer to cut after it, and click again to undo. Up to four GPUs.</p>');
  const layers = api.make('div', 'layers'), ctl = api.make('div', 'ctl'), lanes = api.make('div', 'lanes'), lgd = api.make('div', 'lgd', '<span>' + [0, 1, 2, 3, 4, 5, 6, 7].map(k => `<i class="m${k}"></i>`).join('') + 'Working. Each box is one microbatch, M1, M2 and so on, in its own shade</span><span><i style="background:repeating-linear-gradient(135deg,var(--mut) 0 3px,transparent 3px 7px)"></i>Waiting</span><span>Time runs to the right</span>');
  const play = api.make('div', 'play'), btn = api.make('button', 'main', 'Play'), stepB = api.make('button', '', 'Step'), range = api.make('input'), say = api.make('p', 'say'), facts = api.make('div', 'facts');
  btn.type = stepB.type = 'button'; range.type = 'range'; range.min = 0; range.max = 1000; range.id = 'pp-time'; range.dir = 'ltr'; range.style.flex = '1 1 180px'; range.setAttribute('aria-label', 'Time in the simulation'); play.append(btn, stepB, range); say.setAttribute('aria-live', 'polite');
  sim.append(layers, ctl, lanes, lgd, play, say, facts); el.append(sim);
  let cuts = [3, 6, 9], micro = 4, s, raf = 0, full = 0, result = { say: '', facts: '' }; // התוצאה נחשפת רק בסוף ההרצה, לא בזמן הבחירה
  const num = v => `<bdi>${v}</bdi>`;
  let focus = 0; // אחרי חיתוך: המיקוד חוזר לשכבה שנלחצה
  const click = i => {
    if (i === 12) return;
    if (cuts.includes(i)) cuts = cuts.filter(c => c !== i); else if (cuts.length < 3) cuts = [...cuts, i]; else { say.textContent = 'There are already four GPUs. Undo one cut to add another.'; return; }
    focus = i; build(); };
  // לפי זיו (28.12.2026): מסגרת לכל GPU עם השכבות שלו, ו-L לפני מספר השכבה, כדי שלא יתבלבל עם מספר ה-microbatch
  function drawLayers() {
    layers.replaceChildren(...s.stages.map((x, g) => {
      const box = api.make('div', 'grp' + (g % 2 ? ' alt' : ''), `<span>GPU ${g + 1}</span>`), row = api.make('div', 'row');
      box.style.flex = `${x.size} 1 0`;
      for (let i = x.from; i <= x.to; i++) { const b = api.make('button', '', `L${i}`); b.type = 'button'; b.dataset.l = i; b.setAttribute('aria-label', `Layer ${i}, on GPU ${g + 1}${i < 12 ? (i === x.to ? '. Undo the cut after it' : '. Cut after it') : ''}`); b.onclick = () => click(i); row.append(b); }
      box.append(row); return box; }));
    if (focus) { layers.querySelector(`[data-l="${focus}"]`)?.focus(); focus = 0; }
  }
  // מה קורה ברגע t: מי עובד על איזה microbatch ומי מחכה
  const status = t => s.stages.map((_, g) => { const j = s.jobs.find(j => j.stage === g && j.start < t && t <= j.end); return j ? `GPU ${g + 1} works on M${j.micro + 1}` : `GPU ${g + 1} waits`; }).join(', ') + '.';
  const at = q => { const t = q * full; range.value = q * 1000; lanes.querySelectorAll('.past').forEach(e => { e.style.width = q * 100 + '%'; }); lanes.querySelectorAll('i').forEach(e => { const a = +e.dataset.a, b = +e.dataset.b; e.style.display = t > a ? 'block' : 'none'; e.style.width = (Math.min(b, t) - a) / full * 100 + '%'; });
    const done = q >= 1, text = done ? result.say : q > 0 ? `Time ${Math.round(t)}: ${status(t)}` : 'Press Play, or press Step to go one moment at a time.';
    if (say.innerHTML !== text) say.innerHTML = text; // aria-live: לא לכתוב שוב את אותו משפט בכל פריים
    if (facts.hidden === done) { facts.hidden = !done; facts.innerHTML = done ? result.facts : ''; } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; btn.textContent = 'Play'; };
  const run = () => {
    if (raf) return stop();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return at(1);
    const q0 = range.value >= 1000 ? 0 : range.value / 1000, t0 = performance.now(), ms = 7000; btn.textContent = 'Pause';
    const tick = now => { const q = Math.min(1, q0 + (now - t0) / ms); at(q); if (q < 1) raf = requestAnimationFrame(tick); else stop(); }; raf = requestAnimationFrame(tick);
  };
  // לפי זיו: אפשר לעבור שלב אחר שלב במקום ריצה אחת. כל לחיצה עוברת לרגע הבא שבו משהו מתחיל או נגמר
  stepB.onclick = () => { stop(); const t = range.value / 1000 * full, times = [...new Set(s.jobs.flatMap(j => [j.start, j.end]))].sort((a, b) => a - b), next = times.find(x => x > t + 1e-9); at((next ?? full) / full); };
  btn.onclick = run; range.oninput = () => { stop(); at(range.value / 1000); };
  function build() {
    stop(); s = PP.schedule({ cuts, micro, batch: 8 }); full = s.total; const n = s.stages.length;
    drawLayers();
    lanes.innerHTML = s.stages.map((x, g) => `<div class="lane"><b>GPU ${g + 1}</b><div class="track"><div class="past"></div>${s.jobs.filter(j => j.stage === g).map(j => `<i class="m${j.micro % 8}" data-a="${j.start}" data-b="${j.end}" style="left:${j.start / full * 100}%">M${j.micro + 1}</i>`).join('')}</div></div>`).join('');
    const sizes = s.stages.map(x => x.size), big = Math.max(...sizes), uneven = new Set(sizes).size > 1;
    result.say = n === 1 ? 'With no cut, one GPU holds all the layers and works alone.'
      : micro === 1 ? 'The batch moves as one block, so only one GPU works at any moment. We saved memory, but no time.'
      : uneven ? `The split is uneven. The GPU with ${big} layers is the slowest, and the others wait for it. This is why the paper gives each GPU an equal number of layers.`
      : 'The split is even. The only waiting left is at the start and end of the batch. What happens to it when you increase the number of microbatches?';
    const wait = s.idle.reduce((a, b) => a + b, 0) / (n * s.total);
    result.facts = `<div><b>${num(`${s.total} / ${s.single}`)}</b><span>time units, compared with a single GPU</span></div><div><b>${num(s.speedup.toFixed(1) + '×')}</b><span>speedup with ${n} GPUs, without communication time</span></div><div><b>${num(Math.round(wait * 100) + '%')}</b><span>of the time GPUs are waiting, on average</span></div><div><b>${num(`${big} / 12`)}</b><span>layers on the busiest GPU</span></div>`;
    at(0);
  }
  api.choice(ctl, { legend: 'Number of microbatches', value: micro, options: [1, 2, 4, 8].map(v => ({ v, t: String(v) })), onChange: v => { micro = v; build(); } });
  // לפי זיו: רק חלוקה שווה ל-4, בלי 2 ו-3
  const eq = api.make('fieldset', '', '<legend>Start again</legend>'), row = api.make('div', 'row'), even = api.make('button', '', 'Even cut into 4 GPUs');
  even.type = 'button'; even.onclick = () => { cuts = PP.even(12, 4); build(); }; row.append(even); eq.append(row); ctl.append(eq);
  build();
  return stop;
};
