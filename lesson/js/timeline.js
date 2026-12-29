// אחראי: Claude. סימולטור ציר זמן: תזמון אחד או שניים זה מתחת לזה, על אותו שעון.
// כל תזמון: ציר זמן, זיכרון ב-GPU 1, ותעבורה חיה בין ה-GPUs.
// separate: לכל תזמון נגן משלו (Play, התחלה מחדש, Step וזמן). בלעדיו שני התזמונים על אותו שעון
window.timelineSim = function (el, api, { title, intro, compare, controls = ['p', 'm'], start = {}, say, vs = [2, 4], separate = false }) {
  const cfg = { p: 4, m: 8, tb: 2, v: 2, ...start }, M = api.make;
  const sim = M('section', 'sim tl', `<h3>${title}</h3><p class="note">${intro}</p>`), ctl = M('div', 'ctl'), panels = M('div'), text = M('p', 'say');
  text.setAttribute('aria-live', 'polite');
  // נגן: Play, התחלה מחדש, Step וזמן, לתזמונים שברשימה ids
  function player(ids, label) {
    const play = M('div', 'play'), btn = M('button', 'main', 'Play'), one = M('button', '', 'Step'), range = M('input'), P = { ids, play, raf: 0 };
    btn.type = one.type = 'button'; range.type = 'range'; range.min = 0; range.max = 1000; range.id = 'time-' + compare.join('-') + (separate ? '-' + ids[0] : ''); range.dir = 'ltr'; range.style.flex = '1 1 180px'; range.setAttribute('aria-label', 'Time in the simulator' + label);
    P.stop = () => { cancelAnimationFrame(P.raf); P.raf = 0; btn.textContent = 'Play'; };
    const at = () => T[ids[0]], set = v => { ids.forEach(i => { T[i] = v; }); draw(); };
    P.sync = () => { range.value = at() / span * 1000; };
    play.append(btn, api.again(() => { P.stop(); set(0); }), one, range);
    btn.onclick = () => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return one.onclick();
      if (P.raf) return P.stop(); if (at() >= span) set(0); let last = performance.now(); btn.textContent = 'Pause';
      const tick = t => { const v = Math.min(span, at() + (t - last) / 1000 * span / 24); last = t; set(v); if (v < span) P.raf = requestAnimationFrame(tick); else P.stop(); }; P.raf = requestAnimationFrame(tick);
    };
    one.onclick = () => { P.stop(); const now = at(), next = Math.min(...ids.flatMap(i => both(S[i]).map(j => j.start)).filter(t => t > now + 1e-6), span); set(now >= span ? 0 : next); };
    range.oninput = () => { P.stop(); set(range.value / 1000 * span); };
    return P;
  }
  let players = [];
  const lgd = M('div', 'lgd', '<span><i class="F"></i>Forward Pass</span><span><i class="B"></i>Backward Pass</span><span><i class="idle"></i>gray: the pipeline bubble, the device is idle</span><span>The number is the microbatch. A device is a GPU. Time runs to the right. After the pipeline flush the next batch starts, as in the paper’s figures.</span>');
  const shared = M('div'); sim.append(ctl, shared, lgd, panels, text); el.append(sim);
  const NAME = { gpipe: 'GPipe', '1f1b': '1F1B', inter: 'interleaved 1F1B' };
  let S = [], T = [], span = 1;
  // לפי נבו (29.12.2026): כמו בפיגרים 3 ו-4 של המאמר, הציור ממשיך אחרי ה-flush אל ה-batch הבא. במאמר ציר הזמן ארוך פי 47/33 מ-batch של GPipe.
  const WIN = 47 / 33, both = s => [...s.jobs, ...s.jobs.map(j => ({ ...j, start: j.start + s.total, end: j.end + s.total, micro: j.micro + s.m }))].filter(j => j.start < span);
  const pct = x => x / span * 100 + '%', n1 = x => +x.toFixed(2);

  // לפי נבו (29.12.2026): ב-interleaved, ליד כל Device מספרי ה-chunks שלו (בסדר המודל), ומקרא של הגוונים לפי Device 1
  const wideL = compare.includes('inter'), chunks = (s, i) => Array.from({ length: s.v }, (_, c) => c * s.p + i + 1);
  const key = s => `<div class="chk"><b>Example: Device 1</b><b>Forward</b><b>Backward</b>${chunks(s, 0).map((n, c) => `<span>chunk ${n}</span><span><i class="F k${c % 2}"></i></span><span><i class="B k${c % 2}"></i></span>`).join('')}</div>`;
  function panel(s, name) {
    const wide = Math.max(200, (panels.clientWidth || 1000) - (wideL ? 104 : 66)), box = M('div', 'panel'), W = 1000, H = 54, top = Math.max(...S.map(x => x.peak[0]));
    const y = v => H - 4 - v / top * (H - 14); let d = `M0 ${y(0)}`; [0, s.total].forEach(o => s.stash[0].forEach(([t, v]) => { if (t + o < span) d += `H${(t + o) / span * W}V${y(v)}`; }));
    box.innerHTML = `<h4><bdi>${NAME[name]}${name === 'inter' ? `, v = ${s.v}` : ''}</bdi></h4>
      ${name === 'inter' ? key(s) : ''}<div class="lanes${wideL ? ' wide' : ''}">${Array.from({ length: s.p }, (_, i) => `<div class="lane"><b>Device ${i + 1}${name === 'inter' ? `<small>chunks ${chunks(s, i).join(', ')}</small>` : ''}</b><div class="track" style="--w:100%">${both(s).filter(j => j.gpu === i).map(j => `<i class="${j.type} k${j.chunk % 2}" style="left:${pct(j.start)};width:${pct(Math.min(j.end, span) - j.start)}">${(j.end - j.start) / span * wide > 15 ? j.micro + 1 : ''}</i>`).join('')}</div></div>`).join('')}
      <div class="lane"><span>Memory<br>GPU 1</span><svg class="area" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Activations stored on GPU 1 over time, peak ${s.peak[0]}"><path d="${d}H${W}V${H - 4}H0Z"/></svg></div>
      <div class="veil"></div><div class="cur"></div><div class="flush" title="Pipeline flush"></div><span class="flab">Pipeline flush</span><span class="flab dn">Devices idle</span></div>
      <div class="net" dir="ltr"></div>
      <div class="facts"><div><b><bdi>${n1(s.total)}</bdi></b><span>time per batch, in units of one forward pass</span></div><div><b><bdi>${n1(s.bubble * 100)}%</bdi></b><span>bubble: <bdi>${name === 'inter' ? `(1/${s.v})·` : ''}(${s.p}−1)/${s.m}</bdi></span></div><div><b><bdi>${n1(Math.max(...s.peak))}</bdi></b><span>peak activations on one GPU, in microbatches</span></div><div><b><bdi>${s.sends.length}</bdi></b><span>transfers between GPUs</span></div></div>`;
    box.style.setProperty('--end', s.total / span); return box;
  }
  // ה-GPUs בשורה, והחבילות שזזות ביניהם
  function net(s, now) {
    const w = 150, g = 74, wrap = s.v > 1, W = s.p * w + (s.p - 1) * g, H = wrap ? 178 : 136, x = i => i * (w + g), fly = 0.7, nx = now >= s.total, t = nx ? now - s.total : now, add = nx ? s.m : 0; // אחרי ה-flush: ה-batch הבא, באותו תזמון
    let o = '';
    for (let i = 0; i < s.p - 1; i++) o += `<path class="link" d="M${x(i) + w} 46h${g}M${x(i) + w} 78h${g}"/>`;
    if (wrap) o += `<path class="link" d="M${x(s.p - 1) + w / 2} 130V160H${w / 2}V130"/>`;
    for (let i = 0; i < s.p; i++) {
      const j = s.jobs.find(j => j.gpu === i && j.start <= t && t < j.end), n = Schedule.stashAt(s, i, t), cells = Math.round(n * s.v);
      o += `<rect class="node ${j ? j.type : 'off'}" x="${x(i) + 1}" y="1" width="${w - 2}" height="128" rx="12"/><text x="${x(i) + w / 2}" y="25" class="nt ${j ? j.type : ''}">Device ${i + 1}</text><text x="${x(i) + w / 2}" y="47" class="ns ${j ? j.type : ''}">${j ? (j.type === 'F' ? 'forward ' : 'backward ') + (j.micro + 1 + add) : 'idle'}</text>`;
      const cw = Math.min(18, (w - 20) / Math.min(8, Math.max(cells, 1)) - 2);
      for (let c = 0; c < cells; c++) o += `<rect class="st" x="${x(i) + 10 + (c % 8) * (cw < 14 ? 16.2 : 16.2)}" y="${58 + Math.floor(c / 8) * 17}" width="14" height="14" rx="3"/>`;
      o += `<text x="${x(i) + w / 2}" y="122" class="ns ${j ? j.type : ''}">${n1(n)} stored</text>`;
    }
    for (const e of s.sends) {
      const q = (t - e.time) / fly; if (q < 0 || q > 1) continue;
      let cx, cy; const back = Math.abs(e.to - e.from) > 1 || (s.p === 2 && wrap && ((e.type === 'F') === (e.to < e.from)));
      if (!back) { const a = e.from < e.to ? x(e.from) + w : x(e.from), b = e.from < e.to ? x(e.to) : x(e.to) + w; cx = a + (b - a) * q; cy = e.type === 'F' ? 46 : 78; }
      else { const a = x(e.from) + w / 2, b = x(e.to) + w / 2; cx = a + (b - a) * q; cy = 160; }
      o += `<circle class="${e.type}" cx="${cx}" cy="${cy}" r="13"/><text class="pk ${e.type}" x="${cx}" y="${cy + 5}">${e.micro + 1 + add}</text>`;
    }
    return `<svg viewBox="0 0 ${W} ${H}" style="min-width:${s.p * 118}px" role="img" aria-label="The state of the GPUs and the traffic at this moment">${o}</svg>`;
  }
  function draw() {
    players.forEach(P => P.sync());
    S.forEach((s, i) => { const b = panels.children[i].querySelector('.box') || panels.children[i]; b.style.setProperty('--now', T[i] / span); b.querySelector('.net').innerHTML = net(s, T[i]); });
  }
  const stop = () => players.forEach(P => P.stop());
  function build() {
    stop(); S = compare.map(k => Schedule.run({ kind: k === 'gpipe' ? 'gpipe' : '1f1b', p: cfg.p, m: cfg.m, v: k === 'inter' ? cfg.v : 1, tb: cfg.tb }));
    span = Math.max(...S.map(s => s.total)) * WIN; T = S.map((_, i) => Math.min(T[i] || span * 0.42, span));
    if (separate) {
      players = S.map((_, i) => player([i], ': ' + NAME[compare[i]]));
      panels.replaceChildren(...S.map((s, i) => { const w = M('div'), b = panel(s, compare[i]); b.classList.add('box'); const h = b.querySelector('h4'); b.insertBefore(players[i].play, h.nextSibling); w.append(b); return w; }));
      shared.replaceChildren();
    } else {
      if (!players.length) { players = [player(S.map((_, i) => i), '')]; shared.append(players[0].play); }
      players[0].ids.splice(0, Infinity, ...S.map((_, i) => i));
      panels.replaceChildren(...S.map((s, i) => panel(s, compare[i])));
    }
    text.innerHTML = say(S, cfg); draw();
  }
  const ch = (k, legend, opts) => api.choice(ctl, { legend, value: cfg[k], options: opts.map(v => ({ v, t: String(v) })), onChange: v => { cfg[k] = v; build(); } });
  if (controls.includes('p')) ch('p', 'GPUs in the pipeline (p)', [2, 4]);
  if (controls.includes('m')) ch('m', 'microbatches (m)', [4, 8, 12]);
  if (controls.includes('v')) ch('v', 'Chunks per GPU (v)', vs);
  if (controls.includes('tb')) api.choice(ctl, { legend: 'Length of backward', value: cfg.tb, options: [{ v: 1, t: 'Same as forward' }, { v: 2, t: '2×, as in the paper' }], onChange: v => { cfg.tb = v; build(); } });
  build(); return stop;
};
