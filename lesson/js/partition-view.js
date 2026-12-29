// אחראי: Claude. סימולטור החלוקה: חותכים מודל אחד בשלוש הדרכים, ורואים את הקבוצות שנוצרות.
window.partitionSim = function (el, api) {
  const M = api.make, cfg = { p: 4, t: 2, d: 2 }, L = PTDP.LAYERS, B = PTDP.BATCH, W = 1000, X0 = 132, XW = 860;
  const sim = M('section', 'sim part', '<h3>Simulator: cut one model across a whole cluster</h3><p class="note">Follow the cuts one at a time, then see which GPUs talk to each other. A thin bar is one layer. Click any GPU to follow it.</p>');
  const ctl = M('div', 'ctl'), eq = M('p', 'eq-n'), net = M('div', 'net'), say = M('p', 'say'), ph = M('div'), facts = M('div', 'facts'), info = M('div', 'who');
  // סוגי התקשורת בשמות של המאמר. מקרא קבוע מתחת לציור, ובועה בריחוף או בלחיצה על קו
  const COMM = {
    tp: { name: 'All-reduce in a tensor-parallel group', what: 'The GPUs that share a layer add their partial results. 2 times in the forward pass and 2 in the backward pass of every layer, for every microbatch. Over NVLink, inside one server.' },
    pp: { name: 'Point-to-point between pipeline stages', what: 'One GPU sends to the GPU with the same part in the next stage: activations forward, gradients back. Once per microbatch in each direction. Over InfiniBand.' },
    dp: { name: 'All-reduce across data-parallel copies', what: 'The GPUs with the same weights in different copies average their gradients. Once per batch, after the last backward pass.' },
  };
  const key = M('div', 'commk', ['tp', 'pp', 'dp'].map(a => `<p data-axis="${a}"><i></i><b>${COMM[a].name}.</b> ${COMM[a].what}</p>`).join('')), tip = M('div', 'ctip'); tip.hidden = true; tip.setAttribute('role', 'tooltip');
  const tipOff = () => { tip.hidden = true; };
  const tipOn = (a, e) => { tip.dataset.axis = a; tip.innerHTML = `<b>${COMM[a].name}</b>${COMM[a].what}`; tip.hidden = false; const r = net.getBoundingClientRect(), w = Math.min(320, r.width - 16); tip.style.width = w + 'px'; tip.style.left = Math.max(8, Math.min(e.clientX - r.left + net.offsetLeft + 12, net.offsetLeft + r.width - w - 8)) + 'px'; tip.style.top = (e.clientY - r.top + net.offsetTop + 14) + 'px'; };
  say.setAttribute('aria-live', 'polite'); sim.append(ctl, eq, net, tip, say, ph, key, facts, info); el.append(sim);
  let H = 500, pl, items, svg, fx, cur, at = 0, raf = 0, refocus = false, sel = [0, 1, 0]; const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 0 מודל אחד | 1 TP | 2 PP | 3 DP | 4-6 כל סוג קבוצה | 7 הכל יחד
  function geo(ph) {
    const { p, t, d } = cfg, T = ph >= 1 && t > 1, P = ph >= 2 && p > 1, D = ph >= 3 && d > 1, G = ph >= 2, n = D ? d : 1, gapP = P ? 40 : 0, gapD = 30;
    const bh = Math.min(n === 1 ? 330 : 1e9, (H - 12 - gapD * (n - 1)) / n), top = (H - bh * n - gapD * (n - 1)) / 2, sw = (XW - gapP * (p - 1)) / p, pad = G ? 8 : 0, bus = G ? 18 : 0, head = 28, foot = 8;
    const cy = k => top + (D ? k * (bh + gapD) : 0), sx = s => X0 + s * (sw + gapP), gt = T ? (bh < 170 && t > 2 ? 6 : 12) : 0, ih = bh - head - foot - (G ? 24 : 0), rh = (ih - gt * (t - 1)) / t;
    const tile = (k, s, r) => ({ x: sx(s) + pad, y: cy(k) + head + (G ? 20 : 0) + r * (rh + gt), w: sw - 2 * pad - bus, h: rh });
    return { T, P, D, G, bh, sw, cy, sx, tile, pad, bus };
  }
  function layout(ph) {
    const { p, t, d } = cfg, g = geo(ph), per = L / p, o = [];
    for (let k = 0; k < d; k++) { const v = k === 0 || g.D ? 1 : 0; o.push({ x: X0 - 8, y: g.cy(k), w: XW + 16, h: g.bh, o: g.D ? v : 0 });
      for (let s = 0; s < p; s++) o.push({ x: g.sx(s), y: g.cy(k) + 24, w: g.sw, h: g.bh - 30, o: g.G ? v : 0 });
      for (let s = 0; s < p; s++) for (let r = 0; r < t; r++) { const b = g.tile(k, s, r); o.push({ ...b, o: v * (g.G ? 1 : 0) });
        for (let l = 0; l < per; l++) { const lw = (b.w - (g.G ? 12 : 0)) / per; o.push({ x: b.x + (g.G ? 6 : 0) + l * lw + 2, y: b.y + (g.G ? 5 : 0), w: lw - 4, h: b.h - (g.G ? 10 : 0), o: v }); } } }
    for (let e = 0; e < B; e++) { const each = B / (g.D ? d : 1), k = Math.floor(e / each), i = e % each, rows = Math.ceil(each / 6); o.push({ x: 14 + (i % 6) * 15, y: g.cy(k) + g.bh / 2 - rows * 7.5 + Math.floor(i / 6) * 15, w: 12, h: 12, o: 1 }); }
    return o;
  }
  const put = a => items.forEach((n, i) => { const q = a[i]; n.setAttribute('x', q.x.toFixed(1)); n.setAttribute('y', q.y.toFixed(1)); n.setAttribute('width', Math.max(0, q.w).toFixed(1)); n.setAttribute('height', Math.max(0, q.h).toFixed(1)); n.style.opacity = q.o; });
  function build() {
    const { p, t, d } = cfg, per = L / p; let o = ''; H = t * d > 8 ? 800 : t * d > 5 ? 620 : 500; sel = [Math.min(sel[0], d - 1), Math.min(sel[1], p - 1), Math.min(sel[2], t - 1)];
    for (let k = 0; k < d; k++) { o += '<rect class="i cpy" rx="16"/>'; o += '<rect class="i stg" rx="12"/>'.repeat(p);
      for (let s = 0; s < p; s++) for (let r = 0; r < t; r++) o += '<rect class="i til" rx="7"/>' + `<rect class="i lay r${r}" rx="2"/>`.repeat(per); }
    o += '<rect class="i ex" rx="2"/>'.repeat(B);
    net.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="One model divided into ${p * t * d} GPUs">${o}<g class="fx"></g></svg>`;
    svg = net.firstChild; items = [...svg.querySelectorAll('.i')]; fx = svg.querySelector('.fx'); cur = null;
    // לפי נבו (29.12.2026, פתח את הנעילה לזה): הסדר והסימון של המאמר, n = p · t · d
    eq.innerHTML = `<bdi dir="ltr">n = <b style="color:var(--pp)">p</b> · <b style="color:var(--tp)">t</b> · <b style="color:var(--dp)">d</b> = <b style="color:var(--pp)">${p}</b> · <b style="color:var(--tp)">${t}</b> · <b style="color:var(--dp)">${d}</b> = ${p * t * d} GPUs</bdi>`;
  }
  function overlay(ph) {
    const { p, t, d } = cfg, g = geo(ph), me = Partition.groups(cfg, ...sel); let o = '', ln = '';
    const mid = (k, s, r) => { const b = g.tile(k, s, r); return { ...b, cy: b.y + b.h / 2 }; }, live = ph === 7;
    // לפי נבו (29.12.2026): ריחוף או לחיצה על קו מראים איזו תקשורת זו. אזור לחיצה רחב ושקוף מעל כל קו
    const line = (a, d2, on) => { ln += `<path class="ln ${a} ${live && !on ? 'dim' : ''}" d="${d2}"/><path class="lnh" data-c="${a}" d="${d2}"><title>${COMM[a].name}</title></path>`; }, dot = (a, x, y, on) => `<circle class="dt ${a} ${live && !on ? 'dim' : ''}" cx="${x}" cy="${y}" r="5.5"/>`;
    const lbY = k => g.cy(k) + g.bh / 2 - Math.ceil(B / (g.D ? d : 1) / 6) * 7.5;
    for (let k = 0; k < (g.D ? d : 1); k++) o += `<text x="58" y="${lbY(k) - 26}" class="lb b">${g.D ? `Data, part ${k + 1}` : 'All the data'}</text><text x="58" y="${lbY(k) - 9}" class="lb">${g.D ? `${k * B / d + 1} to ${(k + 1) * B / d}` : `${B} examples`}</text>`;
    if (!g.G) o += `<text x="${X0 + XW / 2}" y="${g.cy(0) + 16}" class="hd">${g.T ? `Tensor model parallelism: every layer is cut into ${t} parts` : `One model: ${L} layers`}</text>`;
    for (let k = 0; k < (g.D ? d : 1); k++) {
      if (g.D) o += `<path class="fd" d="M106 ${g.cy(k) + g.bh / 2}h14"/>`;
      if (g.G) for (let s = 0; s < p; s++) o += `<text x="${g.sx(s) + g.sw / 2}" y="${g.cy(k) + 41}" class="stn">${p > 1 ? 'Pipeline stage ' + (s + 1) : 'All layers'}</text>`;
      if (g.D) o += `<text x="${X0 + XW / 2}" y="${g.cy(k) + 17}" class="cp">Data-parallel copy ${k + 1}: the same model, examples ${k * B / d + 1} to ${(k + 1) * B / d}</text>`; else if (g.G) o += `<text x="${X0 + XW / 2}" y="${g.cy(0) + 15}" class="hd">Now every box is one GPU</text>`;
      for (let s = 0; s < p; s++) {
        if ((ph === 4 || live) && t > 1) { const a = mid(k, s, 0), z = mid(k, s, t - 1), x = a.x + a.w + 10, on = k === sel[0] && s === sel[1]; line('tp', `M${x} ${a.cy}V${z.cy}`, on); for (let r = 0; r < t; r++) { const m = mid(k, s, r); line('tp', `M${m.x + m.w} ${m.cy}H${x}`, on); ln += dot('tp', x, m.cy, on); } }
        for (let r = 0; r < t; r++) { const b = mid(k, s, r), id = Partition.id(cfg, k, s, r);
          if ((ph === 5 || live) && s < p - 1) { const on = k === sel[0] && r === sel[2] && (s === sel[1] || s + 1 === sel[1]), n = mid(k, s + 1, r); line('pp', `M${b.x + b.w + g.bus} ${b.cy}H${n.x - 3}`, on); ln += dot('pp', n.x - 4, b.cy, on); }
          if ((ph === 6 || live) && k < d - 1) { const on = s === sel[1] && r === sel[2], n = mid(k + 1, s, r), x = b.x + 76 + (b.w - 84) * (r + 0.5) / t; line('dp', `M${x} ${b.cy}V${n.cy}`, on); ln += dot('dp', x, b.cy, on) + dot('dp', x, n.cy, on); }
          if (g.G) { const mine = live && id === me.gpu, w = 62, h = Math.min(24, b.h - 2); o += `<g class="hit ${mine ? 'me' : ''}" data-g="${k},${s},${r}" tabindex="0" role="button" aria-label="GPU ${id}" aria-pressed="${mine}"><rect class="hb" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="7"/><rect class="tag" x="${b.x + 5}" y="${b.cy - h / 2}" width="${w}" height="${h}" rx="6"/><text x="${b.x + 5 + w / 2}" y="${b.cy + 5}" class="gt">GPU ${id}</text></g>`; } }
      }
    }
    fx.innerHTML = ln + o; tipOff();
    fx.querySelectorAll('.lnh').forEach(n => { n.onmouseenter = e => tipOn(n.dataset.c, e); n.onclick = e => tipOn(n.dataset.c, e); n.onmouseleave = tipOff; });
    fx.querySelectorAll('.hit').forEach(n => { const pick = key => { sel = n.dataset.g.split(',').map(Number); refocus = !!key; if (at !== 7) pl.go(7); else { overlay(7); who(); } }; n.onclick = () => pick(); n.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(true); } }; });
    // המיקוד חוזר רק אחרי שהכפתורים צוירו מחדש, ורק אם לא עברו בינתיים למקום אחר
    if (refocus && ph === 7 && document.activeElement === document.body) fx.querySelector(`[data-g="${sel}"]`)?.focus();
    refocus = false;
  }
  function who() {
    const { p, t, d } = cfg, g = Partition.groups(cfg, ...sel), cl = PTDP.cluster(cfg), h = PTDP.holds(cl, sel[1], sel[2], sel[0]), list = a => a.map(x => x === g.gpu ? `<b>${x}</b>` : x).join(', ');
    info.hidden = at < 7; if (at < 7) return;
    const pp = [g.prev && `gets from ${g.prev}`, g.next && `sends to ${g.next}`].filter(Boolean).join(', ');
    info.innerHTML = `<p><b>GPU ${g.gpu}</b> holds ${t > 1 ? `part ${h.rank} of ${t} of ` : ''}layers ${h.from} to ${h.to}, and works on examples ${h.s0} to ${h.s1}. It belongs to three groups at once:</p>
      <div data-axis="tp"><b>Tensor-parallel group · all-reduce</b><span>${t > 1 ? `GPUs ${list(g.tp)}` : 'Nobody: layers are not cut'}</span><span>${t > 1 ? 'Same layers, other parts. Combine results 4 times per layer, for every microbatch.' : ''}</span></div>
      <div data-axis="pp"><b>Pipeline · point-to-point</b><span>${pp || 'Nobody: one stage'}</span><span>${pp ? 'Same copy, next layers. Pass activations forward and gradients back, once per microbatch.' : ''}</span></div>
      <div data-axis="dp"><b>Data-parallel group · all-reduce</b><span>${d > 1 ? `GPUs ${list(g.dp)}` : 'Nobody: one copy'}</span><span>${d > 1 ? 'Same layers and same part, other examples. Combine gradients once per batch.' : ''}</span></div>`;
  }
  function draw(ph) {
    at = ph; const { p, t, d } = cfg, to = layout(ph), n = Partition.totals(cfg), none = (on, yes, no) => on ? yes : no;
    svg.setAttribute('class', `ph${ph} ${ph >= 1 && t > 1 ? 'cutT' : ''} ${ph >= 3 && d > 1 ? 'cutD' : ''}`); cancelAnimationFrame(raf);
    if (!cur || still()) { put(cur = to); overlay(ph); }
    else { const from = cur, t0 = performance.now(); fx.innerHTML = ''; const tick = now => { const u = Math.min(1, (now - t0) / 750), e = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2; cur = to.map((q, i) => ({ x: from[i].x + (q.x - from[i].x) * e, y: from[i].y + (q.y - from[i].y) * e, w: from[i].w + (q.w - from[i].w) * e, h: from[i].h + (q.h - from[i].h) * e, o: from[i].o + (q.o - from[i].o) * e })); put(cur); if (u < 1) raf = requestAnimationFrame(tick); else overlay(ph); };
      if (from.every((q, i) => Math.abs(q.x - to[i].x) + Math.abs(q.y - to[i].y) + Math.abs(q.o - to[i].o) < .01)) { put(cur = to); overlay(ph); } else raf = requestAnimationFrame(tick); }
    say.innerHTML = [
      `This is the whole model and the whole batch. It is too big for one GPU, so we start cutting.`,
      none(t > 1, `<b style="color:var(--tp)">First cut, tensor model parallelism (TP).</b> Cut every layer into ${t} parts. All the parts of a layer work at the same time, on the same examples.`, 'TP is set to 1, so the layers stay whole.'),
      none(p > 1, `<b style="color:var(--pp)">Second cut, pipeline model parallelism (PP).</b> Cut the row of layers into ${p} pipeline stages of ${L / p} layers. Each stage sits in its own server. Now every box is small enough for one GPU.`, 'PP is set to 1, so all the layers stay in one stage.'),
      none(d > 1, `<b style="color:var(--dp)">Last, data parallelism (DP).</b> Copy the whole structure ${d} times. The model is the same in every copy, but <b>each copy gets a different part of the data</b>: ${B / d} of the ${B} examples. This makes training faster, but it does not make any box smaller.`, 'DP is set to 1, so there is one copy and it gets the whole batch.'),
      none(t > 1, `<b style="color:var(--tp)">Tensor-parallel groups, all-reduce:</b> ${n.tp} groups of ${t} GPUs. They hold parts of the same layers, so they add their partial results in every layer. They sit in one server and use NVLink.`, 'No TP groups: each GPU holds whole layers.'),
      none(p > 1, `<b style="color:var(--pp)">Pipelines, point-to-point:</b> ${n.pp} chains of ${p} GPUs. Each GPU sends its output to the GPU with the same part in the next pipeline stage, over InfiniBand.`, 'No pipelines: there is one stage.'),
      none(d > 1, `<b style="color:var(--dp)">Data-parallel groups, all-reduce:</b> ${n.dp} groups of ${d} GPUs. They hold exactly the same weights in different copies, so they average their gradients at the end of the batch.`, 'No DP groups: there is one copy.'),
      'All three at once. Every GPU is in one group of each kind. Point at a line to see which communication it is, or click a GPU to see its own groups.'][ph];
    const share = ph >= 2 ? p * t : ph >= 1 ? t : 1, copies = ph >= 3 ? d : 1;
    facts.innerHTML = `<div><b><bdi>${share * copies}</bdi></b><span>${share * copies === 1 ? 'piece' : 'pieces, one per GPU'}</span></div><div><b><bdi>${share === 1 ? 'All' : '1/' + share}</bdi></b><span>of the model’s weights in each piece</span></div><div><b><bdi>${B / copies}</bdi></b><span>examples for each copy, out of ${B}</span></div>`; who();
  }
  const change = () => { const go = at; build(); pl.go(go); };
  const ch = (k, axis, legend, vs, what) => { const w = M('div'); w.dataset.axis = axis; ctl.append(w); api.choice(w, { legend, value: cfg[k], options: vs.map(v => ({ v, t: String(v) })), onChange: v => { cfg[k] = v; change(); } }); w.append(M('p', 'gets', what)); };
  ch('p', 'pp', 'Pipeline model parallelism: stages (p)', [1, 2, 4], 'Each pipeline stage gets a part of <b>the layers</b>'); ch('t', 'tp', 'Tensor model parallelism: parts per layer (t)', [1, 2, 4], 'Each GPU gets a part of <b>every layer</b>'); ch('d', 'dp', 'Data parallelism: copies (d)', [1, 2, 3], 'Each copy gets a part of <b>the data</b>');
  build(); pl = api.player(ph, { count: 8, draw, ms: 4200 });
  return () => { pl.stop(); cancelAnimationFrame(raf); };
};
