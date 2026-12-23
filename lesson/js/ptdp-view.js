// אחראי: Claude. סימולטור PTD-P: צעד אימון שלם על אשכול, עם התעבורה של שלוש השיטות.
window.ptdpSim = function (el, api) {
  const M = api.make, cfg = { p: 4, t: 2, d: 2 }, on = { tp: true, pp: true, dp: true };
  const sim = M('section', 'sim ptdp', '<h3>סימולטור: צעד אימון אחד ב־PTD-P</h3><p class="note">בחרו גדלים, הפעילו, ולחצו על <bdi>GPU</bdi> כדי לראות מה הוא מחזיק. כל עמודה כתומה היא שלב שיושב בשרת אחד.</p>');
  const ctl = M('div', 'ctl'), eq = M('p', 'eq-n'), net = M('div', 'net'), say = M('p', 'say'), play = M('div', 'play'), btn = M('button', 'main', 'הפעלה'), range = M('input'), cnt = M('div', 'traffic'), info = M('div', 'key');
  btn.type = 'button'; range.type = 'range'; range.min = 0; range.max = 1000; range.id = 'ptdp-time'; range.dir = 'ltr'; range.style.flex = '1 1 180px'; range.setAttribute('aria-label', 'זמן בסימולטור'); play.append(btn, range); info.setAttribute('aria-live', 'polite');
  sim.append(ctl, eq, play, net, say, cnt, info); el.append(sim);
  let c, now = 0, raf = 0, sel = [0, 0, 0], shown = '';
  const SW = 190, GAP = 46, NH = 46, NG = 8, HEAD = 34, PADY = 44;
  const gx = s => 24 + s * (SW + GAP), copyH = () => HEAD + 34 + c.t * (NH + NG) + 14, cy = k => k * (copyH() + PADY), gy = (k, r) => cy(k) + HEAD + 34 + r * (NH + NG);
  const W = () => 48 + c.p * SW + (c.p - 1) * GAP, H = () => c.d * copyH() + (c.d - 1) * PADY;
  const job = s => c.s.jobs.find(j => j.gpu === s && j.start <= now && now < j.end);

  function base() {
    let o = '';
    for (let k = 0; k < c.d; k++) {
      o += `<rect x="1" y="${cy(k)}" width="${W() - 2}" height="${copyH()}" rx="16" fill="var(--dp-s)"/><text x="${W() / 2}" y="${cy(k) + 23}" class="cp">עותק ${k + 1}: דוגמאות ${k * c.samples + 1} עד ${(k + 1) * c.samples}</text>`;
      for (let s = 0; s < c.p; s++) {
        o += `<rect x="${gx(s)}" y="${cy(k) + HEAD}" width="${SW}" height="${copyH() - HEAD - 10}" rx="12" fill="var(--pp-s)"/><text x="${gx(s) + SW / 2}" y="${cy(k) + HEAD + 23}" class="sg">שכבות ${s * c.per + 1} עד ${(s + 1) * c.per}</text>`;
        for (let r = 0; r < c.t; r++) {
          const h = PTDP.holds(c, s, r, k), x = gx(s) + 30, y = gy(k, r), bw = 60 / c.t;
          o += `<g class="gp" data-k="${k}" data-s="${s}" data-r="${r}" tabindex="0" role="button" aria-label="GPU ${h.gpu}"><rect class="bx" x="${x}" y="${y}" width="${SW - 42}" height="${NH}" rx="8"/><text x="${x + 42}" y="${y + 29}" class="gt">GPU ${h.gpu}</text>`;
          for (let q = 0; q < c.t; q++) o += `<rect x="${x + SW - 42 - 70 + q * bw}" y="${y + 15}" width="${bw - 2}" height="16" rx="2" class="${q === r ? 'mine' : 'not'}"/>`;
          o += '</g>';
        }
      }
    }
    net.innerHTML = `<svg viewBox="0 0 ${W()} ${H()}" style="min-width:${Math.min(W(), c.p * 236)}px;max-width:${W()}px" aria-label="אשכול של ${c.n} GPUs">${o}<g class="fx"></g></svg>`;
    net.querySelectorAll('.gp').forEach(g => { const pick = () => { sel = [+g.dataset.k, +g.dataset.s, +g.dataset.r]; paint(); }; g.onclick = pick; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } }; });
  }
  function paint() {
    range.value = now / c.end * 1000; let fx = '';
    const jobs = Array.from({ length: c.p }, (_, s) => job(s)), sync = now >= c.compute && now < c.end, done = now >= c.end;
    net.querySelectorAll('.gp').forEach(g => { const j = jobs[g.dataset.s]; g.setAttribute('class', `gp ${j ? j.type : sync && c.d > 1 ? 'S' : ''} ${+g.dataset.k === sel[0] && +g.dataset.s === sel[1] && +g.dataset.r === sel[2] ? 'sel' : ''}`); });
    for (let k = 0; k < c.d; k++) {
      jobs.forEach((j, s) => {
        if (!j) return;
        fx += `<text x="${gx(s) + 14}" y="${gy(k, 0) + (c.t * (NH + NG) - NG) / 2 + 6}" class="mb">${j.micro + 1}</text>`;
        if (c.t > 1 && on.tp) { // החיבורים בתוך השלב: נקודות שרצות בין כל ה-GPUs
          const f = ((now - j.start) / (j.end - j.start) * c.per * 2) % 1, x = gx(s) + SW - 6, y0 = gy(k, 0) + NH / 2, y1 = gy(k, c.t - 1) + NH / 2, u = f < 0.5 ? f * 2 : 2 - f * 2;
          fx += `<path d="M${x} ${y0}V${y1}" stroke="var(--tp)" stroke-width="3"/><circle cx="${x}" cy="${y0 + (y1 - y0) * u}" r="6" fill="var(--tp)"/><circle cx="${x}" cy="${y1 - (y1 - y0) * u}" r="6" fill="var(--tp)"/>`;
        }
      });
      if (on.pp) c.s.sends.forEach(e => { const q = (now - e.time) / 1; if (q < 0 || q > 1) return; const a = e.from < e.to ? gx(e.from) + SW - 12 : gx(e.from) + 30, b = e.from < e.to ? gx(e.to) + 30 : gx(e.to) + SW - 12; for (let r = 0; r < c.t; r++) fx += `<circle cx="${a + (b - a) * q}" cy="${gy(k, r) + NH / 2}" r="10" fill="var(--pp)" stroke="var(--bg)" stroke-width="2"/><text x="${a + (b - a) * q}" y="${gy(k, r) + NH / 2 + 4.5}" class="pk">${e.micro + 1}</text>`; });
    }
    if (sync && c.d > 1 && on.dp) { const f = (now - c.compute) / PTDP.SYNC, u = 0.5 - Math.cos(f * Math.PI * 4) / 2; for (let s = 0; s < c.p; s++) for (let r = 0; r < c.t; r++) { const x = gx(s) + 40 + (r + 0.5) * (SW - 60) / c.t, y0 = gy(0, r) + NH / 2, y1 = gy(c.d - 1, r) + NH / 2; fx += `<path d="M${x} ${y0}V${y1}" stroke="var(--dp)" stroke-width="2.5" opacity=".7"/><circle cx="${x}" cy="${y0 + (y1 - y0) * u}" r="7" fill="var(--dp)"/><circle cx="${x}" cy="${y1 - (y1 - y0) * u}" r="7" fill="var(--dp)"/>`; } }
    net.querySelector('.fx').innerHTML = fx;
    const live = jobs.filter(Boolean), msg = done ? 'כל העותקים עדכנו את המשקולות באותה צורה. זה צעד אימון אחד, ומתחילים <bdi>batch</bdi> חדש.' : sync ? (c.d > 1 ? '<b style="color:var(--dp)">DP</b>: כל <bdi>GPU</bdi> מאחד את הגרדיאנטים רק עם ה־<bdi>GPUs</bdi> שמחזיקים את אותו חלק של המודל בעותקים האחרים.' : 'יש רק עותק אחד, ולכן אין עם מי לאחד גרדיאנטים. מעדכנים את המשקולות.')
      : `${live.some(j => j.type === 'F') ? '<b>forward</b>' : ''}${live.some(j => j.type === 'F') && live.some(j => j.type === 'B') ? ' ובמקביל ' : ''}${live.some(j => j.type === 'B') ? '<b>backward</b>' : ''}. המספר ליד כל שלב הוא ה־<bdi>microbatch</bdi> שהוא מעבד. ${c.t > 1 ? '<b style="color:var(--tp)">TP</b> מחבר תוצאות בתוך השרת בכל שכבה' : 'אין חלוקה בתוך השכבות'}, ${c.p > 1 ? 'ו־<b style="color:var(--pp)">PP</b> שולח לשלב הבא כשה־<bdi>microbatch</bdi> מסתיים.' : 'ואין מעבר בין שלבים.'}`;
    if (msg !== shown) say.innerHTML = shown = msg;
    const k = PTDP.counts(c, now), T = c.totals;
    cnt.innerHTML = [['tp', 'TP', '<bdi>all-reduce</bdi> בתוך השרת, על <bdi>NVLink</bdi>', k.tp, T.tp], ['pp', 'PP', '<bdi>send/recv</bdi> בין שרתים, על <bdi>InfiniBand</bdi>', k.pp, T.pp], ['dp', 'DP', '<bdi>all-reduce</bdi> בין העותקים', k.dp, T.dp]].map(([a, n, w, v, t]) => `<div data-axis="${a}"><b><bdi>${n}</bdi></b><span>${w}</span><p><i style="width:${v / Math.max(T.tp, T.pp, 1) * 100}%"></i></p><strong><bdi>${v} / ${t}</bdi></strong></div>`).join('');
    const h = PTDP.holds(c, sel[1], sel[2], sel[0]);
    info.innerHTML = `<p><b><bdi>GPU ${h.gpu}</bdi></b> מחזיק ${c.t > 1 ? `חלק ${h.rank} מתוך ${c.t} של המשקולות ב` : 'את כל המשקולות של '}שכבות ${h.from} עד ${h.to}, כלומר <bdi>1/${c.p * c.t}</bdi> מהמודל. הוא עובד על דוגמאות ${h.s0} עד ${h.s1}, ב־${PTDP.MICRO} <bdi>microbatches</bdi> של ${c.microSize}.</p>`;
  }
  const stop = () => { cancelAnimationFrame(raf); raf = 0; btn.textContent = 'הפעלה'; };
  btn.onclick = () => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) { now = now >= c.end ? 0 : Math.min(c.end, now + 2); return paint(); } if (raf) return stop(); if (now >= c.end) now = 0; let last = performance.now(); btn.textContent = 'עצירה'; const tick = t => { now = Math.min(c.end, now + (t - last) / 1000 * 1.1); last = t; paint(); if (now < c.end) raf = requestAnimationFrame(tick); else stop(); }; raf = requestAnimationFrame(tick); };
  range.oninput = () => { stop(); now = range.value / 1000 * c.end; paint(); };
  function build() {
    stop(); c = PTDP.cluster(cfg); sel = [0, 0, 0]; now = c.s.sends.length ? c.s.sends[Math.min(3, c.s.sends.length - 1)].time + 0.45 : 1.2;
    eq.innerHTML = `<bdi dir="ltr">n = <b style="color:var(--pp)">p</b> · <b style="color:var(--tp)">t</b> · <b style="color:var(--dp)">d</b> = <b style="color:var(--pp)">${c.p}</b> · <b style="color:var(--tp)">${c.t}</b> · <b style="color:var(--dp)">${c.d}</b> = ${c.n} GPUs</bdi>`;
    base(); paint();
  }
  const ch = (k, axis, legend, vs) => { const w = M('div'); w.dataset.axis = axis; ctl.append(w); return api.choice(w, { legend, value: cfg[k], options: vs.map(v => ({ v, t: String(v) })), onChange: v => { cfg[k] = v; build(); } }); };
  const paintP = [ch('p', 'pp', 'שלבים בצינור (p)', [1, 2, 4]), ch('t', 'tp', 'GPUs שמחלקים שכבה (t)', [1, 2, 4]), ch('d', 'dp', 'עותקים (d)', [1, 2, 3])];
  const pre = M('fieldset', '', '<legend>קפיצה למצב</legend>'), row = M('div', 'row');
  [['רק DP', 1, 1, 3], ['רק PP', 4, 1, 1], ['רק TP', 1, 4, 1], ['הכל יחד', 4, 2, 2]].forEach(([n, p, t, d]) => { const b = M('button', '', n); b.type = 'button'; b.onclick = () => { Object.assign(cfg, { p, t, d }); paintP[0](p); paintP[1](t); paintP[2](d); build(); }; row.append(b); });
  pre.append(row); ctl.append(pre); build(); return stop;
};
