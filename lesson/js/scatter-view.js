// אחראי: Claude. סימולטור scatter/gather באותה שפה כמו סימולטור החלוקה (partition-view.js): סצנה אחת, שלב אחרי שלב, ולחיצה על GPU.
window.scatterSim = function (el, api) {
  const M = api.make, MB = Scatter.BYTES / 1e6, SEND = 2600, SHARE = 3400, LAST = 8, XS = [10, 610], SW = 380, PX = 78;
  let t = 4, H, rh, pl, at = -1, move, svg, under, fx, sel = [0, 1];
  const sim = M('section', 'sim part scat', `<h3>Simulator: send one output to the next server</h3><p class="note">Server 1 finished the last layer of stage 1. Server 2 needs the output to start stage 2. The output has b·s·h numbers: with b = 1, s = 2,048, h = 12,288 and two bytes per number, it is ${MB.toFixed(1)} MB. Click any GPU to follow it.</p>`);
  const ctl = M('div', 'ctl'), eq = M('p', 'eq-n'), net = M('div', 'net'), say = M('p', 'say'), ph = M('div'), facts = M('div', 'facts'), info = M('div', 'who'), sum = M('p', 'key');
  say.setAttribute('aria-live', 'polite'); sim.append(ctl, eq, net, say, ph, facts, info, sum); el.append(sim);
  const each = f => { for (let r = 0; r < t; r++) for (let c = 0; c < t; c++) f(r, c); };
  const gpu = (s, r) => s * t + r + 1, top = r => 40 + r * (rh + 8), mid = r => top(r) + rh / 2, pw = () => (SW - 16 - PX - 4) / t, pos = (s, r, c) => ({ x: XS[s] + 8 + PX + c * pw(), y: top(r) + 7 });
  // כל ריבוע מתמלא מ-t סכומים חלקיים: part(r, c, k) הוא המקום של סכום אחד בריבוע c אצל GPU r, בגובה k מלמטה
  const sh = () => (rh - 14) / t, part = (r, c, k) => ({ x: pos(0, r, c).x, y: top(r) + rh - 7 - (k + 1) * sh() });
  // 0 כל ריבוע מלא רק ב-1/t | 1 כל GPU משלים ריבוע אחד | 2 משתפים את הריבועים השלמים | 3 שולחים הכול | 4 הכפילות | 5 scatter | 6 שולחים חתיכה | 7 all-gather | 8 השוואה ומעקב
  function layout(ph) { // t×t הסכומים החלקיים, t×t הריבועים בשרת 1, ואחריהם t×t הריבועים שעוברים לשרת 2
    const o = [], slot = SEND / t, turn = SHARE / t;
    each((r, c) => { const k = r === c ? 0 : r < c ? r + 1 : r; // הסכום של GPU r לריבוע c. ב-1 הוא עובר ל-GPU c ונערם על הסכום שכבר שם
      o.push(ph === 0 ? { ...part(r, c, 0), o: 1 } : { ...part(c, c, k), o: ph === 1 ? 1 : 0, ...(ph === 1 ? { wait: c * turn, ms: turn * .8 } : { ms: 250 }) }); });
    each((r, c) => o.push({ ...pos(0, r, c), o: ph === 0 ? 0 : ph === 1 ? +(c === r) : ph < 5 || c === r ? 1 : .15, ...(ph === 1 && c === r ? { wait: c * turn + turn * .8, ms: 200 } : ph === 2 && c !== r ? { from: pos(0, c, c), wait: c * turn, ms: turn * .85 } : {}) }));
    each((r, c) => { const q = { ...pos(1, r, c), o: 0 }, own = r === c;
      if (ph === 3) Object.assign(q, { o: 1, from: pos(0, r, c), wait: c * slot, ms: slot, flat: true });
      if (ph === 4) q.o = own ? 1 : .15;
      if (ph === 6 && own) Object.assign(q, { o: 1, from: pos(0, r, c), ms: slot, flat: true });
      if (ph === 7) Object.assign(q, { o: 1 }, own ? {} : { from: pos(1, c, c), ms: 900 });
      if (ph === LAST) q.o = 1;
      o.push(q); });
    return o;
  }
  function build() {
    rh = t === 8 ? 60 : t === 4 ? 86 : 130; H = 40 + t * (rh + 8) + 4; sel[1] = Math.min(sel[1], t - 1);
    const w = pw() - 4, h = rh - 14, piece = c => `<g class="i"><rect class="lay r${c % 4}" width="${w}" height="${h}" rx="3"/><rect class="tag" x="${w / 2 - 12}" y="${h / 2 - 12}" width="24" height="24" rx="6"/><text class="gt" x="${w / 2}" y="${h / 2 + 5}">${c + 1}</text></g>`;
    let o = ''; XS.forEach((x, s) => { o += `<rect class="stg" x="${x}" y="2" width="${SW}" height="${H - 4}" rx="12"/><text class="stn" x="${x + SW / 2}" y="26">Server ${s + 1}: ${s ? 'first layer of stage 2' : 'last layer of stage 1'}</text>`; for (let r = 0; r < t; r++) o += `<rect class="til" x="${x + 8}" y="${top(r)}" width="${SW - 16}" height="${rh}" rx="7"/>`; each((r, c) => { const q = pos(s, r, c); o += `<rect class="slot" x="${q.x}" y="${q.y}" width="${w}" height="${h}" rx="3"/><text class="slot-n" x="${q.x + w / 2}" y="${q.y + h / 2 + 5}">${c + 1}</text>`; }); });
    let ps = ''; each((r, c) => { ps += `<g class="i"><rect class="lay r${c % 4}" width="${w}" height="${sh() - 1}"/></g>`; }); for (let k = 0; k < 2; k++) each((r, c) => { ps += piece(c); });

    net.innerHTML = `<svg viewBox="0 0 1000 ${H}" role="group" aria-label="Two servers with ${t} GPUs each">${o}<g class="under"></g><g class="cutT">${ps}</g><g class="fx"></g></svg>`;
    svg = net.firstChild; move?.stop(); move = Scene.mover([...svg.querySelectorAll('.i')]); under = svg.querySelector('.under'); fx = svg.querySelector('.fx');
    const P = 8, m = 16, n = Scatter.transfers(P, m), gb = q => (q.total * n / 1e9).toFixed(1);
    sum.innerHTML = `<b>What it saves in a whole batch:</b> with ${P} stages and ${m} microbatches, this transfer happens ${n} times in every copy, forward and backward. That is <b>${gb(Scatter.plan(t, false))} GB</b> over InfiniBand without the trick, and <b>${gb(Scatter.plan(t, true))} GB</b> with it.`;
  }
  function wires(ph) {
    const hot = ph === 3 || ph === 6; let o = `<text class="stn" x="500" y="26">InfiniBand</text>`;
    for (let r = 0; r < t; r++) { const on = ph === LAST && r === sel[1]; o += hot || on ? `<path class="ln pp" d="M392 ${mid(r)}H606"/><circle class="dt pp" cx="606" cy="${mid(r)}" r="5.5"/>` : `<path class="lk" d="M392 ${mid(r)}H608"/>`; }
    under.innerHTML = o;
  }
  let keepSelectedGpuInView = false;
  function overlay(ph) {
    let o = ''; const bus = x => { o += `<path class="ln tp" d="M${x} ${mid(0)}V${mid(t - 1)}"/>`; for (let r = 0; r < t; r++) o += `<circle class="dt tp" cx="${x}" cy="${mid(r)}" r="5.5"/>`; };
    if (ph === 1 || ph === 2) bus(XS[0] + SW - 4); if (ph === 7) bus(XS[1] + 4);
    for (let s = 0; s < 2; s++) for (let r = 0; r < t; r++) { o += Scene.gpu({ x: XS[s] + 8, y: top(r), w: SW - 16, h: rh, name: `GPU ${gpu(s, r)}`, key: `${s},${r}`, on: ph === LAST && r === sel[1] && s === sel[0] }); }
    fx.innerHTML = o;
    Scene.hits(fx, key => {
      sel = key.split(',').map(Number);
      if (at !== LAST) {
        keepSelectedGpuInView = true;
        pl.go(LAST);
      } else {
        wires(LAST); overlay(LAST); who();
      }
    });
  }
  function who() {
    info.hidden = at < LAST; if (at < LAST) return;
    const [s, r] = sel, all = q => Array.from({ length: t }, (_, i) => gpu(q, i)).join(', '), rest = Array.from({ length: t }, (_, i) => i).filter(i => i !== r), a = gpu(0, r), b = gpu(1, r), many = t > 2 ? 's' : '';
    info.innerHTML = `<p><b>GPU ${gpu(s, r)}</b> ${s ? `gets piece ${r + 1} from GPU ${a}` : `sends piece ${r + 1} to GPU ${b}`}. Follow the piece from start to end:</p>
      <div data-axis="tp"><b>All-reduce</b><span>GPUs ${all(0)}</span><span>Each one completes one piece and shares it. After it, all of them hold the same full output.</span></div>
      <div data-axis="pp"><b>Send</b><span>GPU ${a} to GPU ${b}</span><span>Only piece ${r + 1}: ${(MB / t).toFixed(1)} MB instead of ${MB.toFixed(1)} MB.</span></div>
      <div data-axis="tp"><b>All-gather</b><span>GPUs ${all(1)}</span><span>GPU ${b} shares piece ${r + 1} and gets piece${many} ${rest.map(i => i + 1).join(', ')} from GPU${many} ${rest.map(i => gpu(1, i)).join(', ')}.</span></div>`;
  }
  function draw(ph) {
    const moved = ph !== at; at = ph; const to = layout(ph), full = Scatter.plan(t, false), opt = Scatter.plan(t, true), q = ph === 3 || ph === 4 ? full : ph > 5 ? opt : null;
    svg.setAttribute('class', `ph${ph}`); wires(ph); move.go(to); overlay(ph);
    if (moved && !keepSelectedGpuInView) net.scrollTo({ left: [0, 1, 2, 5].includes(ph) ? 0 : net.scrollWidth, behavior: Scene.still() ? 'auto' : 'smooth' }); // בנייד: עוקבים אחרי הנתונים
    keepSelectedGpuInView = false;
    eq.innerHTML = `<bdi dir="ltr">${q === full ? `<b style="color:var(--tp)">${t}</b> × ${MB.toFixed(1)} MB ≈ <b style="color:var(--pp)">${(full.total / 1e6).toFixed(0)} MB</b>` : q ? `<b style="color:var(--tp)">${t}</b> × 1/${t} × ${MB.toFixed(1)} MB = <b style="color:var(--pp)">${(opt.total / 1e6).toFixed(1)} MB</b>` : `One output = ${MB.toFixed(1)} MB`}</bdi>`;
    say.innerHTML = [
      `<b style="color:var(--tp)">TP, before the exchange.</b> The output has ${t} pieces, and every GPU already has all of them. But each GPU used only its part of the weights, so every piece is <b>only 1/${t} full</b>: it is a partial sum.`,
      `<b style="color:var(--tp)">All-reduce, over NVLink: add.</b> All the partial sums of piece 1 go to GPU 1, those of piece 2 go to GPU 2, and so on. Now each GPU has <b>one full piece</b>.`,
      `<b style="color:var(--tp)">All-reduce, over NVLink: share.</b> Each GPU sends its full piece to the others. Now all ${t} GPUs hold the <b>same</b> full output, and only now can it move to server 2.`,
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
  build(); pl = api.player(ph, { count: LAST + 1, draw, ms: 4800 });
  return () => { pl.stop(); move.stop(); };
};
