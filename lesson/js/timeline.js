// אחראי: Claude. סימולטור ציר זמן: תזמון אחד או שניים זה מתחת לזה, על אותו שעון.
// כל תזמון: ציר זמן, זיכרון ב-GPU 1, ותעבורה חיה בין ה-GPUs.
window.timelineSim = function (el, api, { title, intro, compare, controls = ['p', 'm'], start = {}, say, vs = [2, 4] }) {
  const cfg = { p: 4, m: 8, tb: 2, v: 2, ...start }, M = api.make;
  const sim = M('section', 'sim tl', `<h3>${title}</h3><p class="note">${intro}</p>`), ctl = M('div', 'ctl'), panels = M('div'), play = M('div', 'play');
  const btn = M('button', 'main', 'הפעלה'), one = M('button', '', 'צעד'), range = M('input'), text = M('p', 'say');
  btn.type = one.type = 'button'; range.type = 'range'; range.min = 0; range.max = 1000; range.id = 'time-' + compare.join('-'); range.dir = 'ltr'; range.style.flex = '1 1 180px'; range.setAttribute('aria-label', 'זמן בסימולטור');
  text.setAttribute('aria-live', 'polite'); play.append(btn, one, range);
  const lgd = M('div', 'lgd', '<span><i class="F"></i>forward</span><span><i class="B"></i>backward</span><span><i class="idle"></i>מחכה, זו הבועה</span><span>המספר הוא ה־<bdi>microbatch</bdi>. הזמן מתקדם ימינה.</span>');
  sim.append(ctl, play, lgd, panels, text); el.append(sim);
  const NAME = { gpipe: 'GPipe', '1f1b': '1F1B', inter: 'interleaved 1F1B' };
  let S = [], span = 1, now = 0, raf = 0;
  const pct = x => x / span * 100 + '%', n1 = x => +x.toFixed(2);

  function panel(s, name) {
    const wide = Math.max(200, (panels.clientWidth || 1000) - 66), box = M('div', 'panel'), W = 1000, H = 54, top = Math.max(...S.map(x => x.peak[0]));
    const y = v => H - 4 - v / top * (H - 14); let d = `M0 ${y(0)}`; s.stash[0].forEach(([t, v]) => { d += `H${t / span * W}V${y(v)}`; });
    box.innerHTML = `<h4><bdi>${NAME[name]}${name === 'inter' ? `, v = ${s.v}` : ''}</bdi></h4>
      <div class="lanes">${Array.from({ length: s.p }, (_, i) => `<div class="lane"><b>GPU ${i + 1}</b><div class="track" style="--w:${pct(s.total)}">${s.jobs.filter(j => j.gpu === i).map(j => `<i class="${j.type} k${j.chunk % 2}" style="left:${pct(j.start)};width:${pct(j.end - j.start)}">${(j.end - j.start) / span * wide > 15 ? j.micro + 1 : ''}</i>`).join('')}</div></div>`).join('')}
      <div class="lane"><span>זיכרון<br><bdi>GPU 1</bdi></span><svg class="area" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="activations שמורות ב-GPU 1 לאורך הזמן, שיא ${s.peak[0]}"><path d="${d}H${W}V${H - 4}H0Z"/></svg></div>
      <div class="veil"></div><div class="cur"></div><div class="flush" title="flush"></div></div>
      <div class="net" dir="ltr"></div>
      <div class="facts"><div><b><bdi>${n1(s.total)}</bdi></b><span>זמן ל־<bdi>batch</bdi>, ביחידות של <bdi>forward</bdi></span></div><div><b><bdi>${n1(s.bubble * 100)}%</bdi></b><span>בועה: <bdi>${name === 'inter' ? `(1/${s.v})·` : ''}(${s.p}−1)/${s.m}</bdi></span></div><div><b><bdi>${n1(Math.max(...s.peak))}</bdi></b><span>שיא של <bdi>activations</bdi> ב־<bdi>GPU</bdi> אחד, ב־<bdi>microbatches</bdi></span></div><div><b><bdi>${s.sends.length}</bdi></b><span>שליחות בין <bdi>GPUs</bdi></span></div></div>`;
    box.style.setProperty('--end', s.total / span); return box;
  }
  // ה-GPUs בשורה, והחבילות שזזות ביניהם
  function net(s) {
    const w = 150, g = 74, wrap = s.v > 1, W = s.p * w + (s.p - 1) * g, H = wrap ? 178 : 136, x = i => i * (w + g), fly = 0.7, idle = now >= s.total;
    let o = '';
    for (let i = 0; i < s.p - 1; i++) o += `<path class="link" d="M${x(i) + w} 46h${g}M${x(i) + w} 78h${g}"/>`;
    if (wrap) o += `<path class="link" d="M${x(s.p - 1) + w / 2} 130V160H${w / 2}V130"/>`;
    for (let i = 0; i < s.p; i++) {
      const j = s.jobs.find(j => j.gpu === i && j.start <= now && now < j.end), n = Schedule.stashAt(s, i, now), cells = Math.round(n * s.v);
      o += `<rect class="node ${j ? j.type : 'off'}" x="${x(i) + 1}" y="1" width="${w - 2}" height="128" rx="12"/><text x="${x(i) + w / 2}" y="25" class="nt ${j ? j.type : ''}">GPU ${i + 1}</text><text x="${x(i) + w / 2}" y="47" class="ns ${j ? j.type : ''}">${j ? (j.type === 'F' ? 'forward ' : 'backward ') + (j.micro + 1) : idle ? 'flush' : 'מחכה'}</text>`;
      const cw = Math.min(18, (w - 20) / Math.min(8, Math.max(cells, 1)) - 2);
      for (let c = 0; c < cells; c++) o += `<rect class="st" x="${x(i) + 10 + (c % 8) * (cw < 14 ? 16.2 : 16.2)}" y="${58 + Math.floor(c / 8) * 17}" width="14" height="14" rx="3"/>`;
      o += `<text x="${x(i) + w / 2}" y="122" class="ns ${j ? j.type : ''}">${n1(n)} שמורות</text>`;
    }
    for (const e of s.sends) {
      const q = (now - e.time) / fly; if (q < 0 || q > 1) continue;
      let cx, cy; const back = Math.abs(e.to - e.from) > 1 || (s.p === 2 && wrap && ((e.type === 'F') === (e.to < e.from)));
      if (!back) { const a = e.from < e.to ? x(e.from) + w : x(e.from), b = e.from < e.to ? x(e.to) : x(e.to) + w; cx = a + (b - a) * q; cy = e.type === 'F' ? 46 : 78; }
      else { const a = x(e.from) + w / 2, b = x(e.to) + w / 2; cx = a + (b - a) * q; cy = 160; }
      o += `<circle class="${e.type}" cx="${cx}" cy="${cy}" r="13"/><text class="pk ${e.type}" x="${cx}" y="${cy + 5}">${e.micro + 1}</text>`;
    }
    return `<svg viewBox="0 0 ${W} ${H}" style="min-width:${s.p * 118}px" role="img" aria-label="מצב ה-GPUs והתעבורה ברגע הנוכחי">${o}</svg>`;
  }
  function draw() {
    range.value = now / span * 1000;
    S.forEach((s, i) => { const b = panels.children[i]; b.style.setProperty('--now', now / span); b.querySelector('.net').innerHTML = net(s); });
  }
  const stop = () => { cancelAnimationFrame(raf); raf = 0; btn.textContent = 'הפעלה'; };
  btn.onclick = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return one.onclick();
    if (raf) return stop(); if (now >= span) now = 0; let last = performance.now(); btn.textContent = 'עצירה';
    const tick = t => { now = Math.min(span, now + (t - last) / 1000 * span / 24); last = t; draw(); if (now < span) raf = requestAnimationFrame(tick); else stop(); }; raf = requestAnimationFrame(tick);
  };
  one.onclick = () => { stop(); const next = Math.min(...S.flatMap(s => s.jobs.map(j => j.start)).filter(t => t > now + 1e-6), span); now = now >= span ? 0 : next; draw(); };
  range.oninput = () => { stop(); now = range.value / 1000 * span; draw(); };
  function build() {
    stop(); S = compare.map(k => Schedule.run({ kind: k === 'gpipe' ? 'gpipe' : '1f1b', p: cfg.p, m: cfg.m, v: k === 'inter' ? cfg.v : 1, tb: cfg.tb }));
    span = Math.max(...S.map(s => s.total)); panels.replaceChildren(...S.map((s, i) => panel(s, compare[i]))); now = Math.min(now || span * 0.42, span); text.innerHTML = say(S, cfg); draw();
  }
  const ch = (k, legend, opts) => api.choice(ctl, { legend, value: cfg[k], options: opts.map(v => ({ v, t: String(v) })), onChange: v => { cfg[k] = v; build(); } });
  if (controls.includes('p')) ch('p', 'GPUs בצינור (p)', [2, 4]);
  if (controls.includes('m')) ch('m', 'microbatches (m)', [4, 8, 12]);
  if (controls.includes('v')) ch('v', 'חתיכות לכל GPU (v)', vs);
  if (controls.includes('tb')) api.choice(ctl, { legend: 'אורך ה־backward', value: cfg.tb, options: [{ v: 1, t: 'כמו forward' }, { v: 2, t: 'פי 2, כמו במאמר' }], onChange: v => { cfg.tb = v; build(); } });
  build(); return stop;
};
