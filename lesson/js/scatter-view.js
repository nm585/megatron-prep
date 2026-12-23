// אחראי: Claude. סימולטור scatter/gather באותה שפה כמו סימולטור החלוקה (partition-view.js): סצנה אחת, שלב אחרי שלב, ולחיצה על GPU.
window.scatterSim = function (el, api) {
  const M = api.make, MB = Scatter.BYTES / 1e6, SEND = 2600, XS = [10, 610], SW = 380, PX = 78;
  let t = 4, H, rh, pl, at = -1, cur, items, svg, under, fx, raf = 0, refocus = false, sel = [0, 1];
  const sim = M('section', 'sim part scat', `<h3>Simulator: send one output to the next server</h3><p class="note">Server 1 finished the last layer of stage 1. Server 2 needs the output to start stage 2. The output has b·s·h numbers: with b = 1, s = 2,048, h = 12,288 and two bytes per number, it is ${MB.toFixed(1)} MB. Click any GPU to follow it.</p>`);
  const ctl = M('div', 'ctl'), eq = M('p', 'eq-n'), net = M('div', 'net'), say = M('p', 'say'), ph = M('div'), facts = M('div', 'facts'), info = M('div', 'who'), sum = M('p', 'key');
  say.setAttribute('aria-live', 'polite'); sim.append(ctl, eq, net, say, ph, facts, info, sum); el.append(sim);
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches, each = f => { for (let r = 0; r < t; r++) for (let c = 0; c < t; c++) f(r, c); };
  const gpu = (s, r) => s * t + r + 1, top = r => 40 + r * (rh + 8), mid = r => top(r) + rh / 2, pw = () => (SW - 16 - PX - 4) / t, pos = (s, r, c) => ({ x: XS[s] + 8 + PX + c * pw(), y: top(r) + 7 });
  // 0 סכומים חלקיים | 1 all-reduce | 2 שולחים הכול | 3 הכפילות | 4 scatter | 5 שולחים חתיכה | 6 all-gather | 7 השוואה ומעקב
  function layout(ph) { // קודם t×t החתיכות בשרת 1, אחריהן t×t החתיכות שעוברות לשרת 2
    const o = [], slot = SEND / t;
    each((r, c) => o.push({ ...pos(0, r, c), o: ph === 0 ? .3 : ph < 4 || c === r ? 1 : .15 }));
    each((r, c) => { const q = { ...pos(1, r, c), o: 0 }, own = r === c;
      if (ph === 2) Object.assign(q, { o: 1, from: pos(0, r, c), wait: c * slot, ms: slot });
      if (ph === 3) q.o = own ? 1 : .15;
      if (ph === 5 && own) Object.assign(q, { o: 1, from: pos(0, r, c), ms: slot });
      if (ph === 6) Object.assign(q, { o: 1 }, own ? {} : { from: pos(1, c, c), ms: 900 });
      if (ph === 7) q.o = 1;
      o.push(q); });
    return o;
  }
  const put = a => items.forEach((n, i) => { n.setAttribute('transform', `translate(${a[i].x.toFixed(1)} ${a[i].y.toFixed(1)})`); n.style.opacity = a[i].o; });
  function build() {
    rh = t === 8 ? 60 : t === 4 ? 86 : 130; H = 40 + t * (rh + 8) + 4; sel[1] = Math.min(sel[1], t - 1);
    const w = pw() - 4, h = rh - 14, piece = c => `<g class="i"><rect class="lay r${c % 4}" width="${w}" height="${h}" rx="3"/><rect class="tag" x="${w / 2 - 12}" y="${h / 2 - 12}" width="24" height="24" rx="6"/><text class="gt" x="${w / 2}" y="${h / 2 + 5}">${c + 1}</text></g>`;
    let o = ''; XS.forEach((x, s) => { o += `<rect class="stg" x="${x}" y="2" width="${SW}" height="${H - 4}" rx="12"/><text class="stn" x="${x + SW / 2}" y="26">Server ${s + 1}: ${s ? 'first layer of stage 2' : 'last layer of stage 1'}</text>`; for (let r = 0; r < t; r++) o += `<rect class="til" x="${x + 8}" y="${top(r)}" width="${SW - 16}" height="${rh}" rx="7"/>`; });
    let ps = ''; for (let k = 0; k < 2; k++) each((r, c) => { ps += piece(c); });
    net.innerHTML = `<svg viewBox="0 0 1000 ${H}" role="group" aria-label="Two servers with ${t} GPUs each">${o}<g class="under"></g><g class="cutT">${ps}</g><g class="fx"></g></svg>`;
    svg = net.firstChild; items = [...svg.querySelectorAll('.i')]; under = svg.querySelector('.under'); fx = svg.querySelector('.fx'); cur = null;
    const P = 8, m = 16, n = Scatter.transfers(P, m), gb = q => (q.total * n / 1e9).toFixed(1);
    sum.innerHTML = `<b>What it saves in a whole batch:</b> with ${P} stages and ${m} microbatches, this transfer happens ${n} times in every copy, forward and backward. That is <b>${gb(Scatter.plan(t, false))} GB</b> over InfiniBand without the trick, and <b>${gb(Scatter.plan(t, true))} GB</b> with it.`;
  }
  function wires(ph) {
    const hot = ph === 2 || ph === 5; let o = `<text class="stn" x="500" y="26">InfiniBand</text>`;
    for (let r = 0; r < t; r++) { const on = ph === 7 && r === sel[1]; o += hot || on ? `<path class="ln pp" d="M392 ${mid(r)}H606"/><circle class="dt pp" cx="606" cy="${mid(r)}" r="5.5"/>` : `<path class="lk" d="M392 ${mid(r)}H608"/>`; }
    under.innerHTML = o;
  }
  function overlay(ph) {
    let o = ''; const bus = x => { o += `<path class="ln tp" d="M${x} ${mid(0)}V${mid(t - 1)}"/>`; for (let r = 0; r < t; r++) o += `<circle class="dt tp" cx="${x}" cy="${mid(r)}" r="5.5"/>`; };
    if (ph === 1) bus(XS[0] + SW - 4); if (ph === 6) bus(XS[1] + 4);
    for (let s = 0; s < 2; s++) for (let r = 0; r < t; r++) { const me = ph === 7 && (r === sel[1]), press = me && s === sel[0], x = XS[s] + 8; o += `<g class="hit ${press ? 'me' : ''}" data-g="${s},${r}" tabindex="0" role="button" aria-label="GPU ${gpu(s, r)}" aria-pressed="${press}"><rect class="hb" x="${x}" y="${top(r)}" width="${SW - 16}" height="${rh}" rx="7"/><rect class="tag" x="${x + 6}" y="${mid(r) - 13}" width="64" height="26" rx="6"/><text class="gt" x="${x + 38}" y="${mid(r) + 5}">GPU ${gpu(s, r)}</text></g>`; }
    fx.innerHTML = o;
    fx.querySelectorAll('.hit').forEach(n => { const pick = key => { sel = n.dataset.g.split(',').map(Number); refocus = !!key; if (at !== 7) pl.go(7); else { wires(7); overlay(7); who(); } }; n.onclick = () => pick(); n.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(true); } }; });
    if (refocus && document.activeElement === document.body) fx.querySelector(`[data-g="${sel}"]`)?.focus();
    refocus = false;
  }
  function who() {
    info.hidden = at < 7; if (at < 7) return;
    const [s, r] = sel, all = q => Array.from({ length: t }, (_, i) => gpu(q, i)).join(', '), rest = Array.from({ length: t }, (_, i) => i).filter(i => i !== r), a = gpu(0, r), b = gpu(1, r), many = t > 2 ? 's' : '';
    info.innerHTML = `<p><b>GPU ${gpu(s, r)}</b> ${s ? `gets piece ${r + 1} from GPU ${a}` : `sends piece ${r + 1} to GPU ${b}`}. Follow the piece from start to end:</p>
      <div data-axis="tp"><b>All-reduce</b><span>GPUs ${all(0)}</span><span>After it, all of them hold the same full output.</span></div>
      <div data-axis="pp"><b>Send</b><span>GPU ${a} to GPU ${b}</span><span>Only piece ${r + 1}: ${(MB / t).toFixed(1)} MB instead of ${MB.toFixed(1)} MB.</span></div>
      <div data-axis="tp"><b>All-gather</b><span>GPUs ${all(1)}</span><span>GPU ${b} shares piece ${r + 1} and gets piece${many} ${rest.map(i => i + 1).join(', ')} from GPU${many} ${rest.map(i => gpu(1, i)).join(', ')}.</span></div>`;
  }
  function draw(ph) {
    const moved = ph !== at, keepFocusedGpuInView = refocus; at = ph; const to = layout(ph), full = Scatter.plan(t, false), opt = Scatter.plan(t, true), q = ph === 2 || ph === 3 ? full : ph > 4 ? opt : null;
    svg.setAttribute('class', `ph${ph}`); cancelAnimationFrame(raf); wires(ph);
    if (!cur || still()) { put(cur = to); overlay(ph); }
    else { const from = to.map((q, i) => q.from ? { ...q.from, o: q.o } : cur[i]), t0 = performance.now(), len = Math.max(...to.map(q => (q.wait || 0) + (q.ms || 450))); overlay(ph);
      const tick = now => { cur = to.map((q, i) => { const u = Math.max(0, Math.min(1, (now - t0 - (q.wait || 0)) / (q.ms || 450))), e = q.wait === undefined && q.ms !== SEND / t ? (u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2) : u, f = from[i]; return { x: f.x + (q.x - f.x) * e, y: f.y + (q.y - f.y) * e, o: f.o + (q.o - f.o) * e }; }); put(cur); if (now - t0 < len) raf = requestAnimationFrame(tick); else put(cur = to); };
      raf = requestAnimationFrame(tick); }
    if (moved && !keepFocusedGpuInView) net.scrollTo({ left: [0, 1, 4].includes(ph) ? 0 : net.scrollWidth, behavior: still() ? 'auto' : 'smooth' }); // בנייד: עוקבים אחרי הנתונים
    eq.innerHTML = `<bdi dir="ltr">${q === full ? `<b style="color:var(--tp)">${t}</b> × ${MB.toFixed(1)} MB ≈ <b style="color:var(--pp)">${(full.total / 1e6).toFixed(0)} MB</b>` : q ? `<b style="color:var(--tp)">${t}</b> × 1/${t} × ${MB.toFixed(1)} MB = <b style="color:var(--pp)">${(opt.total / 1e6).toFixed(1)} MB</b>` : `One output = ${MB.toFixed(1)} MB`}</bdi>`;
    say.innerHTML = [
      '<b style="color:var(--tp)">TP, before the exchange.</b> Each GPU used its own part of the layer. The pale pieces are only partial sums.',
      `<b style="color:var(--tp)">All-reduce, over NVLink.</b> The GPUs add their partial sums. Now all ${t} GPUs hold the <b>same</b> full output, in ${t} pieces.`,
      `<b style="color:var(--pp)">PP, the simple way.</b> Every GPU sends the full output to its partner in server 2. The pieces wait in line, because the link between the servers is slow.`,
      `<b>Look at what arrived.</b> Server 2 got every piece ${t} times. One copy of each piece is enough. All the pale pieces crossed the slow link for nothing.`,
      `<b style="color:var(--tp)">Scatter.</b> Start again from the same output. Now each GPU takes only one piece to send. Together they still cover the whole output.`,
      `<b style="color:var(--pp)">PP, with the trick.</b> Each GPU sends one piece. The slow link finishes in 1/${t} of the time.`,
      `<b style="color:var(--tp)">All-gather, over NVLink.</b> The GPUs of server 2 share their pieces over the fast link. Now each of them has the full input.`,
      `Server 2 has exactly the same input as in the simple way, and the slow link carried ${t} times less data. Click a GPU to follow its piece.`][ph];
    facts.innerHTML = `<div><b><bdi>${q ? (q.total / 1e6).toFixed(0) : 0} MB</bdi></b><span>cross InfiniBand in total</span></div><div><b><bdi>${q ? q.ms.toFixed(2) : 0} ms</bdi></b><span>on the slow link, at the full 200 Gb/s of each card</span></div><div><b><bdi>${q === full ? t : q ? 1 : 0}</bdi></b><span>${q === opt ? 'time each piece crosses the slow link' : 'times each piece crosses the slow link'}</span></div>`; who();
  }
  const w = M('div'); w.dataset.axis = 'tp'; ctl.append(w);
  api.choice(w, { legend: 'GPUs that share a layer (t)', value: t, options: [2, 4, 8].map(v => ({ v, t: String(v) })), onChange: v => { const go = at; t = v; build(); pl.go(go); } });
  build(); pl = api.player(ph, { count: 8, draw, ms: 4600 });
  return () => { pl.stop(); cancelAnimationFrame(raf); };
};
