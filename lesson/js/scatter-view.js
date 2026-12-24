// אחראי: Claude. סימולטור scatter/gather באותה שפה כמו סימולטור החלוקה (partition-view.js): סצנה אחת, שלב אחרי שלב, ולחיצה על GPU.
window.scatterSim = function (el, api) {
  const M = api.make, MB = Scatter.BYTES / 1e6, SEND = 2600, SHARE = 3400, SHARED = 4, MUL = 7, SEQ = [[7, 0, 1, 2, 3], [7, 0, 1, 2, 4, 5, 6]], XS = [10, 610], SW = 380, PX = 78;
  let t = 4, mode = 0, H, rh, pl, at = -1, move, svg, under, fx, sel = [0, 1];
  const sim = M('section', 'sim part scat', `<h3>Simulator: send one output to the next server</h3><p class="note">Server 1 finished the last layer of stage 1. Server 2 needs the output to start stage 2. The output has b·s·h numbers: with b = 1, s = 2,048, h = 12,288 and two bytes per number, it is ${MB.toFixed(1)} MB. Click any GPU to follow it.</p>`);
  const ctl = M('div', 'ctl'), eq = M('p', 'eq-n'), net = M('div', 'net'), say = M('p', 'say'), ph = M('div'), way = M('div', 'way'), facts = M('div', 'facts'), info = M('div', 'who'), sum = M('p', 'key');
  say.setAttribute('aria-live', 'polite'); sim.append(ctl, way, eq, net, say, ph, facts, info, sum); el.append(sim);
  const each = f => { for (let r = 0; r < t; r++) for (let c = 0; c < t; c++) f(r, c); };
  const gpu = (s, r) => s * t + r + 1, top = r => 40 + r * (rh + 8), mid = r => top(r) + rh / 2, pw = () => (SW - 16 - PX - 4) / t, pos = (s, r, c) => ({ x: XS[s] + 8 + PX + c * pw(), y: top(r) + 7 });
  const PALE = .38; // ריבוע חיוור הוא סכום חלקי, וריבוע בצבע מלא הוא מוכן
  // שני מצבים עם אותו קו התחלה: תמיד מתמונה 1, ואותן ארבע תמונות: הכפל בכל GPU, ואז ה-all-reduce. נפרדים רק בשליחה. SEQ הוא סדר התמונות בכל מצב.
  // לפי §4.1 במאמר הפעולות באות זו אחר זו: ה-all-reduce מסתיים, אחריו השליחה, ורק אחריה ה-all-gather
  const NAMES = ['Partial sums', 'Add', 'Share', 'Send everything', 'Split', 'Send one piece', 'All-gather', 'Multiply'];
  const end = ph => ph === SEQ[mode].at(-1);
  // 0 כל הריבועים חיוורים | 1 כל GPU משלים ריבוע אחד | 2 משתפים את הריבועים השלמים | 3 שולחים הכול | 4 scatter | 5 שולחים חתיכה | 6 all-gather | 7 (MUL, התמונה הראשונה) הכפל בכל GPU, עם הממדים
  function layout(ph) { // t×t הסכומים החלקיים, t×t הריבועים בשרת 1, ואחריהם t×t הריבועים שעוברים לשרת 2
    const o = [], slot = SEND / t, turn = SHARE / t;
    if (ph === MUL) { for (const s of [0, 0, 1]) each((r, c) => o.push({ ...pos(s, r, c), o: 0 })); return o; }
    // הריבועים החיוורים. ב-1 כל העותקים של ריבוע c עוברים ל-GPU c, ושם הוא נעשה מלא
    each((r, c) => o.push(ph === 0 ? { ...pos(0, r, c), o: PALE } : { ...pos(0, c, c), o: ph === 1 ? PALE : 0, ...(ph === 1 ? { wait: c * turn, ms: turn * .8 } : { ms: 250 }) }));
    each((r, c) => o.push({ ...pos(0, r, c), o: ph === 0 ? 0 : ph === 1 ? +(c === r) : ph < 4 || c === r ? 1 : .15, ...(ph === 1 && c === r ? { wait: c * turn + turn * .8, ms: 200 } : ph === 2 && c !== r ? { from: pos(0, c, c), wait: c * turn, ms: turn * .85 } : {}) }));
    each((r, c) => { const q = { ...pos(1, r, c), o: 0 }, own = r === c;
      if (ph === 3) Object.assign(q, { o: 1, from: pos(0, r, c), wait: c * slot, ms: slot, flat: true });
      if (ph === 5 && own) Object.assign(q, { o: 1, from: pos(0, r, c), ms: slot, flat: true });
      if (ph === 6) Object.assign(q, { o: 1 }, own ? {} : { from: pos(1, c, c), ms: 900 });
      o.push(q); });
    return o;
  }
  function build() {
    rh = t === 8 ? 60 : t === 4 ? 86 : 130; H = 40 + t * (rh + 8) + 4; sel[1] = Math.min(sel[1], t - 1);
    const w = pw() - 4, h = rh - 14, piece = c => `<g class="i"><rect class="lay r${c % 4}" width="${w}" height="${h}" rx="3"/><rect class="tag" x="${w / 2 - 12}" y="${h / 2 - 12}" width="24" height="24" rx="6"/><text class="gt" x="${w / 2}" y="${h / 2 + 5}">${c + 1}</text></g>`;
    let o = ''; XS.forEach((x, s) => { o += `<rect class="stg" x="${x}" y="2" width="${SW}" height="${H - 4}" rx="12"/><text class="stn" x="${x + SW / 2}" y="26">Server ${s + 1}: ${s ? 'first layer of stage 2' : 'last layer of stage 1'}</text>`; for (let r = 0; r < t; r++) o += `<rect class="til" x="${x + 8}" y="${top(r)}" width="${SW - 16}" height="${rh}" rx="7"/>`; each((r, c) => { const q = pos(s, r, c); o += `<rect class="slot s${s}" x="${q.x}" y="${q.y}" width="${w}" height="${h}" rx="3"/><text class="slot-n s${s}" x="${q.x + w / 2}" y="${q.y + h / 2 + 5}">${c + 1}</text>`; }); });
    let ps = ''; each((r, c) => { ps += `<g class="i"><rect class="lay r${c % 4}" width="${w}" height="${h}" rx="3"/></g>`; }); for (let k = 0; k < 2; k++) each((r, c) => { ps += piece(c); });

    net.innerHTML = `<svg viewBox="0 0 1000 ${H}" role="group" aria-label="Two servers with ${t} GPUs each">${o}<g class="under"></g><g class="cutT">${ps}</g><g class="fx"></g></svg>`;
    svg = net.firstChild; move?.stop(); move = Scene.mover([...svg.querySelectorAll('.i')]); under = svg.querySelector('.under'); fx = svg.querySelector('.fx');
    const P = 8, m = 16, n = Scatter.transfers(P, m), gb = q => (q.total * n / 1e9).toFixed(1);
    sum.innerHTML = `<b>What it saves in a whole batch:</b> with ${P} stages and ${m} microbatches, this transfer happens ${n} times in every copy, forward and backward. That is <b>${gb(Scatter.plan(t, false))} GB</b> over InfiniBand without the trick, and <b>${gb(Scatter.plan(t, true))} GB</b> with it.`;
  }
  // הכפל של GPU אחד, בקטן: y ו-B שלמות במסגרת, והצבוע הוא רק החלק של ה-GPU הזה. הפלט תמיד בגודל מלא. סכמטי, לא בקנה מידה
  function product(r) {
    const X = XS[0] + 8 + PX, my = mid(r) - 9, yw = 62, yh = rh < 70 ? 26 : 34, bw = 78, bh = rh < 70 ? 30 : 40, zw = 96, y0 = 1, b0 = 88, z0 = 184;
    const rect = (cls, x, y, w, h) => `<rect class="${cls}" x="${X + x}" y="${y}" width="${w}" height="${h}"/>`, txt = (cls, x, y, v) => `<text class="${cls}" x="${X + x}" y="${y}">${v}</text>`, ly = my + bh / 2 + 15;
    return rect('m-w', y0, my - yh / 2, yw, yh) + rect('m-p', y0 + r * yw / t, my - yh / 2, yw / t, yh) + txt('sg', 76, my + 6, '×')
      + rect('m-w', b0, my - bh / 2, bw, bh) + rect('m-p', b0, my - bh / 2 + r * bh / t, bw, bh / t) + txt('sg', 175, my + 6, '=')
      + `<g class="cutT">${Array.from({ length: t }, (_, c) => rect(`m-z lay r${c % 4}`, z0 + c * zw / t, my - yh / 2, zw / t - 1.5, yh)).join('')}</g>`
      + txt('dim-t', y0 + yw / 2, ly, 'y: s × 4h/t') + txt('dim-t', b0 + bw / 2, ly, 'B: 4h/t × h') + txt('dim-t', z0 + zw / 2, ly, 'z: s × h');
  }
  function wires(ph) {
    const hot = ph === 3 || ph === 5; let o = `<text class="stn" x="500" y="26">InfiniBand</text>`;
    for (let r = 0; r < t; r++) { const on = end(ph) && r === sel[1]; o += hot || on ? `<path class="ln pp" d="M392 ${mid(r)}H606"/><circle class="dt pp" cx="606" cy="${mid(r)}" r="5.5"/>` : `<path class="lk" d="M392 ${mid(r)}H608"/>`; }
    if (ph === MUL) for (let r = 0; r < t; r++) o += product(r);
    under.innerHTML = o;
  }
  let keepSelectedGpuInView = false;
  function overlay(ph) {
    let o = ''; const bus = x => { o += `<path class="ln tp" d="M${x} ${mid(0)}V${mid(t - 1)}"/>`; for (let r = 0; r < t; r++) o += `<circle class="dt tp" cx="${x}" cy="${mid(r)}" r="5.5"/>`; };
    if (ph === 1 || ph === 2) bus(XS[0] + SW - 4); if (ph === 6) bus(XS[1] + 4);
    for (let s = 0; s < 2; s++) for (let r = 0; r < t; r++) { o += Scene.gpu({ x: XS[s] + 8, y: top(r), w: SW - 16, h: rh, name: `GPU ${gpu(s, r)}`, key: `${s},${r}`, on: end(ph) && r === sel[1] && s === sel[0] }); }
    fx.innerHTML = o;
    Scene.hits(fx, key => {
      sel = key.split(',').map(Number);
      if (!end(at)) {
        keepSelectedGpuInView = true;
        pl.go(SEQ[mode].length - 1);
      } else {
        wires(at); overlay(at); who();
      }
    });
  }
  function who() {
    info.hidden = !end(at); if (!end(at)) return;
    const [s, r] = sel, all = q => Array.from({ length: t }, (_, i) => gpu(q, i)).join(', '), rest = Array.from({ length: t }, (_, i) => i).filter(i => i !== r), a = gpu(0, r), b = gpu(1, r), many = t > 2 ? 's' : '';
    const reduce = `<div data-axis="tp"><b>All-reduce</b><span>GPUs ${all(0)}</span><span>Each one completes one piece and shares it. After it, all of them hold the same full output.</span></div>`;
    if (!mode) {
      info.innerHTML = `<p><b>GPU ${gpu(s, r)}</b> ${s ? `gets all ${t} pieces from GPU ${a}` : `sends all ${t} pieces to GPU ${b}`}. Follow them from start to end:</p>${reduce}
      <div data-axis="pp"><b>Send</b><span>GPU ${a} to GPU ${b}</span><span>The full output: ${MB.toFixed(1)} MB. The other GPU${many} of server 1 send${many ? '' : 's'} exactly the same data.</span></div>`;
      return;
    }
    info.innerHTML = `<p><b>GPU ${gpu(s, r)}</b> ${s ? `gets piece ${r + 1} from GPU ${a}` : `sends piece ${r + 1} to GPU ${b}`}. Follow the piece from start to end:</p>
      ${reduce}
      <div data-axis="pp"><b>Send</b><span>GPU ${a} to GPU ${b}</span><span>Only piece ${r + 1}: ${(MB / t).toFixed(1)} MB instead of ${MB.toFixed(1)} MB.</span></div>
      <div data-axis="tp"><b>All-gather</b><span>GPUs ${all(1)}</span><span>GPU ${b} shares piece ${r + 1} and gets piece${many} ${rest.map(i => i + 1).join(', ')} from GPU${many} ${rest.map(i => gpu(1, i)).join(', ')}.</span></div>`;
  }
  function dims() {
    const d = Scatter.shapes(t), f = a => a.map(v => v.toLocaleString('en-US')).join(' × ');
    facts.innerHTML = `<div><b><bdi>${f(d.y)}</bdi></b><span>part of y on each GPU: s × 4h/t. It shrinks when t grows</span></div><div><b><bdi>${f(d.B)}</bdi></b><span>part of B on each GPU: 4h/t × h. It shrinks too</span></div><div><b><bdi>${f(d.z)}</bdi></b><span>partial output on each GPU: s × h. Always the full size</span></div>`;
  }
  function draw(ph) {
    const moved = ph !== at; at = ph; const to = hold ? layout(ph).map(({ x, y, o }) => ({ x, y, o })) : layout(ph), full = Scatter.plan(t, false), opt = Scatter.plan(t, true), q = ph === 3 ? full : ph === 5 || ph === 6 ? opt : null;
    const list = (title, items, from) => `<div><b>${title}</b><ol start="${from + 1}">${items.map(k => `<li${k === ph ? ' aria-current="step"' : ''}>${NAMES[k]}</li>`).join('')}</ol></div>`;
    way.innerHTML = list('The same in both ways', SEQ[mode].slice(0, SHARED), 0) + list(mode ? 'Only in the efficient way' : 'Only in the regular way', SEQ[mode].slice(SHARED), SHARED);
    svg.setAttribute('class', `ph${ph}`); wires(ph); move.go(to); overlay(ph);
    if (moved && !keepSelectedGpuInView) net.scrollTo({ left: [0, 1, 2, 4, MUL].includes(ph) ? 0 : net.scrollWidth, behavior: Scene.still() ? 'auto' : 'smooth' }); // בנייד: עוקבים אחרי הנתונים
    keepSelectedGpuInView = false;
    eq.innerHTML = `<bdi dir="ltr">${q === full ? `<b style="color:var(--tp)">${t}</b> × ${MB.toFixed(1)} MB ≈ <b style="color:var(--pp)">${(full.total / 1e6).toFixed(0)} MB</b>` : q ? `<b style="color:var(--tp)">${t}</b> × 1/${t} × ${MB.toFixed(1)} MB = <b style="color:var(--pp)">${(opt.total / 1e6).toFixed(1)} MB</b>` : ph === MUL ? '(s × 4h/t) · (4h/t × h) = <b style="color:var(--tp)">s × h</b>' : `One output = ${MB.toFixed(1)} MB`}</bdi>`;
    say.innerHTML = [
      `<b style="color:var(--tp)">TP, before the exchange.</b> We cut the output into ${t} pieces. Every GPU already has all of them. But each GPU used only its part of the weights, so its pieces are <b>pale: only partial sums</b>.`,
      `<b style="color:var(--tp)">All-reduce, over NVLink: add.</b> All the partial sums of piece 1 go to GPU 1, those of piece 2 go to GPU 2, and so on. Together they give the real value. Now each GPU has <b>one finished piece</b>, in full colour.`,
      `<b style="color:var(--tp)">All-reduce, over NVLink: share.</b> Each GPU sends its finished piece to the others. Now all ${t} GPUs hold the <b>same</b> full output, and only now can it move to server 2.`,
      `<b style="color:var(--pp)">PP, the regular way.</b> Every GPU sends the full output to its partner in server 2. The pieces wait in line, because the link between the servers is slow. In the end server 2 holds every piece <b>${t} times</b>. One copy would be enough. Click a GPU to follow it, or switch to the efficient way.`,
      `<b style="color:var(--tp)">Scatter.</b> Up to here nothing changed: all ${t} GPUs hold the same full output. But now each GPU picks only one piece to send. No data moves in this step. Together the pieces still cover the whole output.`,
      `<b style="color:var(--pp)">PP, the efficient way.</b> Each GPU sends one piece. The slow link finishes in 1/${t} of the time.`,
      `<b style="color:var(--tp)">All-gather, over NVLink.</b> The GPUs of server 2 share their pieces over the fast link. This starts only after the pieces arrive. Now each GPU has the full input, <b>exactly as in the regular way</b>, and the slow link carried ${t} times less data. Click a GPU to follow its piece.`,
      `<b style="color:var(--tp)">Every GPU multiplies alone.</b> This is picture 4 of the small example, with the real sizes. The frames are all of y and all of B, and the coloured part is what this GPU holds: some columns of y and the same rows of B. The inner side is split by ${t}, but it disappears in the product. So <b>every GPU gets an output of the full size</b>. The drawing is not to scale.`][ph];
    facts.innerHTML = `<div><b><bdi>${q ? (q.total / 1e6).toFixed(0) : 0} MB</bdi></b><span>cross InfiniBand in total</span></div><div><b><bdi>${q ? q.ms.toFixed(2) : 0} ms</bdi></b><span>on the slow link, at the full 200 Gb/s of each card</span></div><div><b><bdi>${q === full ? t : q ? 1 : 0}</bdi></b><span>${q === opt ? 'time each piece crosses the slow link' : 'times each piece crosses the slow link'}</span></div>`; if (ph === MUL) dims(); who();
  }
  const w = M('div'); w.dataset.axis = 'tp'; ctl.append(w);
  api.choice(w, { legend: 'GPUs that share a layer (t)', value: t, options: [2, 4, 8].map(v => ({ v, t: String(v) })), onChange: v => { const go = pl.at; t = v; build(); pl.go(go); } });
  api.choice(ctl, { legend: 'How to send the output', value: mode, options: [{ v: 0, t: 'The regular way' }, { v: 1, t: 'The efficient way: scatter/gather' }], onChange: v => { mode = v; start(0); } }); // כל מצב מתחיל מאותה נקודה, תמונה 1
  let hold = false; // בזמן החלפת מצב: לא מציירים שוב תמונה שכבר על המסך, ולא מריצים שוב את התנועה שהביאה אליה
  function start(i) {
    pl?.stop(); ph.replaceChildren(); hold = true;
    pl = api.player(ph, { count: SEQ[mode].length, draw: k => { if (!hold || (k === i && SEQ[mode][k] !== at)) draw(SEQ[mode][k]); }, ms: 4800 });
    if (i) pl.go(i);
    hold = false;
  }
  build(); start(0);
  return () => { pl.stop(); move.stop(); };
};
