// אחראי: Claude. סימולטור scatter/gather: החיבור בין TP ל-PP, שתי השיטות על אותו שעון.
window.scatterSim = function (el, api) {
  const M = api.make; let t = 4, now = 0, raf = 0, end, shown = ''; const A = 2, R = 1.2, G = .8, MB = Scatter.BYTES / 1e6;
  const sim = M('section', 'sim scat', `<h3>Simulator: where TP meets PP</h3><p class="note">The last layer of stage 1 hands its output to the first layer of stage 2. Both methods run on the same clock. The tensor has b·s·h numbers: with b = 1, s = 2,048, h = 12,288 and two bytes per number, it is ${MB.toFixed(1)} MB.</p>`);
  const ctl = M('div', 'ctl'), play = M('div', 'play'), btn = M('button', 'main', 'Play'), one = M('button', '', 'Step'), range = M('input'), say = M('p', 'say'), nets = [M('div', 'net'), M('div', 'net')], facts = M('div', 'facts'), sum = M('p', 'key');
  btn.type = one.type = 'button'; Object.assign(range, { type: 'range', min: 0, max: 1000 }); range.style.flex = '1 1 180px'; range.setAttribute('aria-label', 'Time in the simulator'); play.append(btn, one, range); say.setAttribute('aria-live', 'polite');
  const pan = nets.map((n, i) => { const w = M('div', 'panel', `<h4>${i ? 'With scatter/gather' : 'Without: every GPU sends everything'}</h4>`); w.append(n); return w; });
  sim.append(ctl, play, say, ...pan, facts, sum); el.append(sim);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  function panel(net, opt) {
    const pl = Scatter.plan(t, opt), rh = t === 8 ? 34 : t === 4 ? 46 : 60, bh = 24, top = 58, HH = top + t * rh + 14, sx = now - A - R, x = pl.slots - sx < 1e-6 ? pl.slots : clamp(sx, 0, pl.slots), T0 = A + R + pl.slots, ready = T0 + (opt ? G : 0);
    const work = now < A, sum1 = clamp((now - A) / R + 1e-9), gat = opt ? clamp((now - T0) / G + 1e-9) : 0, run = now >= ready - 1e-6, y = r => top + r * rh + (rh - bh) / 2; let o = '';
    const bar = (bx, r, w, cls, txt = true) => Array.from({ length: t }, (_, c) => `<rect class="${cls(c)}" x="${bx + c * w / t}" y="${y(r)}" width="${w / t - 2}" height="${bh}" rx="3"/>${txt ? `<text class="n ${/full|new/.test(cls(c)) ? 'on' : ''}" x="${bx + (c + .5) * w / t - 1}" y="${y(r) + 17}">${c + 1}</text>` : ''}`).join('');
    const box = (bx, w, name, sub) => `<rect class="sv" x="${bx}" y="4" width="${w}" height="${HH - 8}" rx="14"/><text class="h" x="${bx + w / 2}" y="24">${name}</text><text class="s" x="${bx + w / 2}" y="43">${sub}</text>`;
    o += box(4, 392, 'Server 1: stage 1, last layer', work ? 'each GPU computes with its part of the weights' : sum1 < 1 ? 'TP: all-reduce over NVLink' : 'every GPU has the same full output') + box(604, 392, 'Server 2: stage 2, first layer', run ? 'each GPU computes with its part of the weights' : gat > 0 ? 'all-gather over NVLink' : 'waiting for the full input');
    o += `<text class="h pp" x="500" y="24">PP: InfiniBand</text><text class="s" x="500" y="43">${sx < 0 ? '' : x >= pl.slots ? 'done' : 'sending'}</text>`;
    for (let r = 0; r < t; r++) {
      const got = Scatter.arrived(pl, r, x), hw = 70;
      o += `<text class="g" x="42" y="${y(r) + 17}">GPU ${r + 1}</text><text class="g" x="958" y="${y(r) + 17}">GPU ${t + r + 1}</text>`;
      o += bar(80, r, hw, c => `w ${c === r ? 'own' : ''} ${c === r && work ? 'busy' : ''}`, false) + bar(850, r, hw, c => `w ${c === r ? 'own' : ''} ${c === r && run ? 'busy' : ''}`, false);
      o += `<path class="lk ${sx >= 0 && x < pl.slots ? 'hot' : ''}" d="M392 ${y(r) + bh / 2}H608"/>`;
      o += bar(186, r, 200, () => work ? (now > A * .5 ? 'part' : 'emp') : sum1 >= 1 ? 'full' : 'part') + bar(616, r, 200, c => got.includes(c) ? 'new' : opt && gat >= 1 || opt && gat > 0 && gat * t > Math.abs(c - r) ? 'full' : 'emp');
      if (sx >= 0 && x < pl.slots) { const c = opt ? r : Math.floor(x), f = x % 1, w = 200 / t - 2, px = 396 + f * (208 - w); o += `<rect class="new pk" x="${px}" y="${y(r)}" width="${w}" height="${bh}" rx="3"/><text class="n on" x="${px + w / 2}" y="${y(r) + 17}">${c + 1}</text>`; }
    }
    const bus = (bx, on) => on ? `<path class="ln tp" d="M${bx} ${y(0) + bh / 2}V${y(t - 1) + bh / 2}"/>` + Array.from({ length: t }, (_, r) => `<circle class="dt tp" cx="${bx}" cy="${y(r) + bh / 2}" r="5.5"/>`).join('') : '';
    o += bus(168, sum1 > 0 && sum1 < 1) + bus(833, gat > 0 && gat < 1);
    net.innerHTML = `<svg viewBox="0 0 1000 ${HH}" role="img" aria-label="${opt ? 'With' : 'Without'} scatter/gather: ${got0(pl, x)} of ${pl.slots} pieces sent on each link">${o}</svg>`;
    net.scrollLeft = (net.scrollWidth - net.clientWidth) * clamp(sx / .8 + .2); // בנייד: עוקבים אחרי הנתונים
    return { pl, x, ready, run };
  }
  const got0 = (pl, x) => Math.floor(x);
  function paint() {
    range.value = now / end * 1000; const a = panel(nets[0], false), b = panel(nets[1], true), sx = now - A - R;
    const msg = now < A ? '<b style="color:var(--tp)">TP:</b> each GPU multiplies with its own part of the weights. The result is only a partial sum.'
      : sx < 0 ? '<b style="color:var(--tp)">TP:</b> the all-reduce adds the partial sums. At the end, all the GPUs in the server hold the <b>same</b> full output. This is the key to the trick.'
      : !b.run && sx < 1 ? `<b style="color:var(--pp)">PP:</b> the output has to move to the next server. On top, every GPU starts to send all ${t} pieces. Below, each GPU sends only its own piece.`
      : !b.run ? `Below, one piece arrived at each GPU. The all-gather over NVLink joins them. On top, the slow link is still busy with ${t - Math.floor(clamp(sx, 0, t))} more pieces that server 2 already has.`
      : !a.run ? 'Below, the next layer is already working. On top, the same data is still crossing the slow link again.' : `Both servers continue from exactly the same input. The slow link carried ${t} times less data.`;
    if (msg !== shown) say.innerHTML = shown = msg;
    const live = q => (q.x / q.pl.slots * q.pl.total / 1e6);
    facts.innerHTML = [['Without', a], ['With', b]].map(([n, q]) => `<div><b><bdi>${live(q).toFixed(0)} MB</bdi></b><span>${n}: crossed InfiniBand so far, out of ${(q.pl.total / 1e6).toFixed(0)} MB</span></div>`).join('') + `<div><b><bdi>${a.pl.ms.toFixed(2)} → ${b.pl.ms.toFixed(2)} ms</bdi></b><span>on the slow link, at the full 200 Gb/s of each card</span></div>`;
  }
  const stop = () => { cancelAnimationFrame(raf); raf = 0; btn.textContent = 'Play'; };
  const marks = () => [0, A, A + R, A + R + 1, A + R + 1 + G, ...(t > 2 ? [A + R + t] : []), end];
  one.onclick = () => { stop(); now = now >= end ? 0 : marks().find(m => m > now + 1e-6) ?? end; paint(); };
  btn.onclick = () => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return one.onclick(); if (raf) return stop(); if (now >= end) now = 0; let last = performance.now(); btn.textContent = 'Pause'; const tick = q => { now = Math.min(end, now + (q - last) / 1000 * .9); last = q; paint(); if (now < end) raf = requestAnimationFrame(tick); else stop(); }; raf = requestAnimationFrame(tick); };
  range.oninput = () => { stop(); now = range.value / 1000 * end; paint(); };
  function build() {
    stop(); end = A + R + t + 1.6; now = A + R + .55; const P = 8, m = 16, n = Scatter.transfers(P, m), a = Scatter.plan(t, false), b = Scatter.plan(t, true), gb = q => (q.total * n / 1e9).toFixed(1);
    sum.innerHTML = `<b>What it saves in a whole batch:</b> with ${P} stages and ${m} microbatches, this transfer happens ${n} times in every copy, forward and backward. That is <b>${gb(a)} GB</b> over InfiniBand without the trick, and <b>${gb(b)} GB</b> with it.`; paint();
  }
  api.choice(ctl, { legend: 'GPUs that share a layer (t)', value: t, options: [2, 4, 8].map(v => ({ v, t: String(v) })), onChange: v => { t = v; build(); } });
  build(); return stop;
};
