// אחראי: Claude. סימולטור scatter/gather באותה שפה כמו סימולטור החלוקה (partition-view.js): סצנה אחת, שלב אחרי שלב, ולחיצה על GPU.
// לפי נבו (29.12.2026): סימולטור אחד לשתי הדרכים, בסגנון הסימולטור של הבלוק: מפה של תחנות למעלה, שני מסלולים אחרי ה-all-reduce, ולחיצה על תחנה קופצת לתמונה שלה.
// mode 0 הדרך הרגילה, 1 היעילה. אין יותר סימולטור מעמיק נפרד.
window.scatterSim = function (el, api, { mode = 0 } = {}) {
  const M = api.make, MB = Scatter.BYTES / 1e6, SEND = 2600, SHARE = 3400, SHARED = 3, SEQ = [[0, 1, 2, 3], [0, 1, 2, 4, 5, 6]], XS = [10, 610], SW = 380, PX = 78;
  let t = 2, H, rh, pl, at = -1, move, svg, under, fx, sel = [0, 1];
  const sim = M('section', 'sim part scat wide', `<h3>Try it: the output of a stage moves to the next server</h3><p class="note">Server 1 finished the last layer of stage 1. Server 2 needs the output to start stage 2. The output has b·s·h numbers: with b = 1, s = 2,048, h = 12,288 and two bytes per number, it is ${MB.toFixed(1)} MB. Choose the way, then go picture by picture with “Next”, or click a station on the map.</p>`);
  const smap = M('div', 'blk smap'), map = M('div', 'net'), ctl = M('div', 'ctl'), eq = M('p', 'eq-n'), net = M('div', 'net'), say = M('p', 'say'), ph = M('div'), facts = M('div', 'facts'), info = M('div', 'who'), sum = M('p', 'key');
  // לפי נבו (29.12.2026): כל התמונות על מסלול אחד לרוחב (Views.strip). התמונה הפעילה היא net עם התנועה והלחיצות, והאחרות מצוירות בלי תנועה
  let base = '', items = [];
  const strip = Views.strip({ count: () => SEQ[mode].length, head: j => `<span>${NAMES[SEQ[mode][j]]}</span>`, body: j => `<div class="net">${still(SEQ[mode][j])}</div>`, pick: j => pl.go(j) });
  // לפי נבו (29.12.2026): הקישוריות של כל דרך, באותו סגנון כמו המקרא של שלב 5
  const links = M('div', 'commk');
  say.setAttribute('aria-live', 'polite'); smap.append(map); sim.append(ctl, smap, eq, say, ph, strip.el, facts, links, info, sum); el.append(sim);
  const each = f => { for (let r = 0; r < t; r++) for (let c = 0; c < t; c++) f(r, c); };
  const gpu = (s, r) => s * t + r + 1, top = r => 40 + r * (rh + 8), mid = r => top(r) + rh / 2, pw = () => (SW - 16 - PX - 4) / t, pos = (s, r, c) => ({ x: XS[s] + 8 + PX + c * pw(), y: top(r) + 7 });
  const PALE = .38; // ריבוע חיוור הוא סכום חלקי, וריבוע בצבע מלא הוא מוכן
  // שני מצבים עם אותו קו התחלה: תמיד מתמונה 1, ואותן שלוש תמונות של all-reduce. נפרדים רק בשליחה. SEQ הוא סדר התמונות בכל מצב.
  // לפי §4.1 במאמר הפעולות באות זו אחר זו: ה-all-reduce מסתיים, אחריו השליחה, ורק אחריה ה-all-gather
  // לפי נבו (29.12.2026): השמות האמיתיים של התקשורת. ה-all-reduce מוצג בשני חלקים: reduce-scatter ואז all-gather
  const NAMES = ['Partial sums', 'Reduce-scatter', 'All-gather', 'Send/recv: everything', 'Scatter', 'Send/recv: one piece', 'All-gather'];
  const end = ph => ph === SEQ[mode].at(-1);
  // 0 כל הריבועים חיוורים | 1 כל GPU משלים ריבוע אחד | 2 משתפים את הריבועים השלמים | 3 שולחים הכול | 4 scatter | 5 שולחים חתיכה | 6 all-gather
  function layout(ph) { // t×t הסכומים החלקיים, t×t הריבועים בשרת 1, ואחריהם t×t הריבועים שעוברים לשרת 2
    const o = [], slot = SEND / t, turn = SHARE / t;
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
    const w = pw() - 4, h = rh - 14, piece = c => `<rect class="lay r${c % 4}" width="${w}" height="${h}" rx="3"/><rect class="tag" x="${w / 2 - 12}" y="${h / 2 - 12}" width="24" height="24" rx="6"/><text class="gt" x="${w / 2}" y="${h / 2 + 5}">${c + 1}</text>`;
    let o = ''; XS.forEach((x, s) => { o += `<rect class="stg" x="${x}" y="2" width="${SW}" height="${H - 4}" rx="12"/><text class="stn" x="${x + SW / 2}" y="26">Server ${s + 1}: ${s ? 'first layer of stage 2' : 'last layer of stage 1'}</text>`; for (let r = 0; r < t; r++) o += `<rect class="til" x="${x + 8}" y="${top(r)}" width="${SW - 16}" height="${rh}" rx="7"/>`; each((r, c) => { const q = pos(s, r, c); o += `<rect class="slot" x="${q.x}" y="${q.y}" width="${w}" height="${h}" rx="3"/><text class="slot-n" x="${q.x + w / 2}" y="${q.y + h / 2 + 5}">${c + 1}</text>`; }); });
    items = []; each((r, c) => { items.push(`<rect class="lay r${c % 4}" width="${w}" height="${h}" rx="3"/>`); }); for (let k = 0; k < 2; k++) each((r, c) => { items.push(piece(c)); });
    const ln = (c, name, text) => `<p><i style="border-top-color:var(${c})"></i><b>${name}.</b> ${text}</p>`;
    links.innerHTML = mode
      ? ln('--tp', 'All-reduce = reduce-scatter + all-gather, NVLink', `Inside server 1, the ${t} GPUs add their partial sums (reduce-scatter), and then share the result (all-gather).`) + ln('--pp', 'Send/recv, InfiniBand', `Each GPU sends only <b>1/${t}</b> of the output, one piece, to the GPU in its place in server 2. This is point-to-point, not a collective.`) + ln('--tp', 'All-gather, NVLink', `Inside server 2, the ${t} GPUs share their pieces, and each one has the full output again.`)
      : ln('--tp', 'All-reduce = reduce-scatter + all-gather, NVLink', `Inside server 1, the ${t} GPUs add their partial sums (reduce-scatter), and then share the result (all-gather).`) + ln('--pp', 'Send/recv, InfiniBand', `Each GPU sends the <b>full output</b> to the GPU in its place in server 2. So the same data crosses the slow link ${t} times.`);
    base = o; const ps = items.map(q => `<g class="i">${q}</g>`).join('');
    net.innerHTML = `<svg viewBox="0 0 1000 ${H}" role="group" aria-label="Two servers with ${t} GPUs each">${o}<g class="under"></g><g class="cutT">${ps}</g><g class="fx"></g></svg>`;
    svg = net.firstChild; move?.stop(); move = Scene.mover([...svg.querySelectorAll('.i')]); under = svg.querySelector('.under'); fx = svg.querySelector('.fx');
    const P = 8, m = 16, n = Scatter.transfers(P, m), gb = q => (q.total * n / 1e9).toFixed(1);
    sum.innerHTML = `<b>What it saves in a whole batch:</b> with ${P} stages and ${m} microbatches, this transfer happens ${n} times in every copy, forward and backward. That is <b>${gb(Scatter.plan(t, false))} GB</b> over InfiniBand without the trick, and <b>${gb(Scatter.plan(t, true))} GB</b> with it.`;
  }
  function wireHtml(ph) {
    const hot = ph === 3 || ph === 5; let o = `<text class="stn" x="500" y="26">InfiniBand${hot ? ': send/recv' : ''}</text>`;
    // לפי נבו (29.12.2026): שם הקישור ושם התקשורת על הציור, כמו במקרא של שלב 5
    if (ph === 1 || ph === 2 || ph === 6) o += `<text class="stn" style="fill:var(--tp)" x="500" y="${H - 18}">NVLink: ${ph === 1 ? 'reduce-scatter' : 'all-gather'}</text>`;
    for (let r = 0; r < t; r++) { const on = end(ph) && r === sel[1]; o += hot || on ? `<path class="ln pp" d="M392 ${mid(r)}H606"/><circle class="dt pp" cx="606" cy="${mid(r)}" r="5.5"/>` : `<path class="lk" d="M392 ${mid(r)}H608"/>`; }
    return o;
  }
  const wires = ph => { under.innerHTML = wireHtml(ph); };
  // תמונה בלי תנועה לשלב שאינו פעיל: אותו ציור, והחלקים כבר במקום הסופי שלהם
  function still(ph) {
    const ps = layout(ph).map((q, k) => q.o ? `<g class="i" transform="translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})" style="opacity:${q.o}">${items[k]}</g>` : '').join('');
    return `<svg class="ph${ph}" viewBox="0 0 1000 ${H}" role="img" aria-label="Picture ${SEQ[mode].indexOf(ph) + 1}: ${NAMES[ph]}. Click to open it">${base}<g class="under">${wireHtml(ph)}</g><g class="cutT">${ps}</g><g class="fx">${overlayHtml(ph).replace(/ tabindex="0" role="button"/g, '')}</g></svg>`;
  }
  let keepSelectedGpuInView = false;
  function overlayHtml(ph) {
    let o = ''; const bus = x => { o += `<path class="ln tp" d="M${x} ${mid(0)}V${mid(t - 1)}"/>`; for (let r = 0; r < t; r++) o += `<circle class="dt tp" cx="${x}" cy="${mid(r)}" r="5.5"/>`; };
    if (ph === 1 || ph === 2) bus(XS[0] + SW - 4); if (ph === 6) bus(XS[1] + 4);
    for (let s = 0; s < 2; s++) for (let r = 0; r < t; r++) { o += Scene.gpu({ x: XS[s] + 8, y: top(r), w: SW - 16, h: rh, name: `GPU ${gpu(s, r)}`, key: `${s},${r}`, on: end(ph) && r === sel[1] && s === sel[0] }); }
    return o;
  }
  function overlay(ph) {
    fx.innerHTML = overlayHtml(ph);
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
  function draw(ph) {
    const moved = ph !== at; at = ph; const to = hold ? layout(ph).map(({ x, y, o }) => ({ x, y, o })) : layout(ph), full = Scatter.plan(t, false), opt = Scatter.plan(t, true), q = ph === 3 ? full : ph > 4 ? opt : null;
    svg.setAttribute('class', `ph${ph}`); drawMap(ph); wires(ph); move.go(to); overlay(ph); strip.show(SEQ[mode].indexOf(ph), net);
    if (moved && !keepSelectedGpuInView) net.scrollTo({ left: [0, 1, 2, 4].includes(ph) ? 0 : net.scrollWidth, behavior: Scene.still() ? 'auto' : 'smooth' }); // בנייד: עוקבים אחרי הנתונים
    keepSelectedGpuInView = false;
    eq.innerHTML = `<bdi dir="ltr">${q === full ? `<b style="color:var(--tp)">${t}</b> × ${MB.toFixed(1)} MB ≈ <b style="color:var(--pp)">${(full.total / 1e6).toFixed(0)} MB</b>` : q ? `<b style="color:var(--tp)">${t}</b> × 1/${t} × ${MB.toFixed(1)} MB = <b style="color:var(--pp)">${(opt.total / 1e6).toFixed(1)} MB</b>` : `One output = ${MB.toFixed(1)} MB`}</bdi>`;
    say.innerHTML = [
      `<b style="color:var(--tp)">TP, before the exchange.</b> The output has ${t} pieces, and every GPU already has all of them. But each GPU used only its part of the weights, so its pieces are <b>pale: only partial sums</b>.`,
      `<b style="color:var(--tp)">Reduce-scatter, over NVLink: the first half of the all-reduce.</b> All the partial sums of piece 1 go to GPU 1, those of piece 2 go to GPU 2, and so on. Together they give the real value. Now each GPU has <b>one finished piece</b>, in full colour.`,
      `<b style="color:var(--tp)">All-gather, over NVLink: the second half of the all-reduce.</b> Each GPU sends its finished piece to the others. Now all ${t} GPUs hold the <b>same</b> full output, and only now can it move to server 2.`,
      `<b style="color:var(--pp)">Send/recv over InfiniBand, the regular way.</b> Every GPU sends the full output to its partner in server 2. The pieces wait in line, because the link between the servers is slow. In the end server 2 holds every piece <b>${t} times</b>. One copy would be enough. Click a GPU to follow it, or choose the efficient way above.`,
      `<b style="color:var(--tp)">Scatter: split.</b> Up to here nothing changed: all ${t} GPUs hold the same full output. But now each GPU picks only one piece to send. No data moves in this step. Together the pieces still cover the whole output.`,
      `<b style="color:var(--pp)">Send/recv over InfiniBand, the efficient way.</b> Each GPU sends one piece, point to point. The slow link finishes in 1/${t} of the time.`,
      `<b style="color:var(--tp)">All-gather, over NVLink.</b> The GPUs of server 2 share their pieces over the fast link. This starts only after the pieces arrive. Now each GPU has the full input, <b>exactly as in the regular way</b>, and the slow link carried ${t} times less data. Click a GPU to follow its piece.`][ph];
    facts.innerHTML = `<div><b><bdi>${q ? (q.total / 1e6).toFixed(0) : 0} MB</bdi></b><span>cross InfiniBand in total</span></div><div><b><bdi>${q ? q.ms.toFixed(2) : 0} ms</bdi></b><span>on the slow link, at the full 200 Gb/s of each card</span></div><div><b><bdi>${q === full ? t : q ? 1 : 0}</bdi></b><span>${q === opt ? 'time each piece crosses the slow link' : 'times each piece crosses the slow link'}</span></div>`; who();
  }
  // לפי נבו (29.12.2026): 2 GPUs בשרת כמו בפיגר 9, או 4. כל הסימולטורים בשלב זזים יחד
  const wy = M('div'); ctl.append(wy);
  const paintMode = api.choice(wy, { legend: 'Way', value: mode, options: [{ v: 0, t: 'Regular: every GPU sends everything' }, { v: 1, t: 'Efficient: scatter/gather' }], onChange: v => setMode(v) });
  const pw2 = M('div'); pw2.dataset.axis = 'tp'; ctl.append(pw2);
  const paintT = api.choice(pw2, { legend: 'GPUs in each server (t)', value: t, options: [{ v: 2, t: '2, as in Figure 9' }, { v: 4, t: '4' }], onChange: v => setT(v) });
  function setT(v) { if (v === t) return; const go = pl.at; t = v; paintT(t); build(); at = -1; pl.go(go); }
  // החלפת דרך: אותה תמונה אם היא משותפת לשתי הדרכים, ואחרת התמונה הראשונה שבה הדרכים נפרדות
  function setMode(v, ph) { if (v === mode && ph === undefined) return; const cur = at; mode = v; paintMode(mode); const want = ph ?? (cur >= 0 && SEQ[mode].includes(cur) ? cur : SEQ[mode][Math.min(pl.at, SHARED)]); build(); at = -1; start(SEQ[mode].indexOf(want)); }
  // המפה, כמו במפה של הבלוק: שלוש תחנות משותפות בתוך מסגרת ה-all-reduce, ואז שני מסלולים, אחד לכל דרך. תחנה של NVLink בטורקיז, ושל InfiniBand בכתום
  const MH = 226, my = 141, lane = k => 100 + k * 82, ST = [], WI = [];
  const st = (x, w, t, name, o = {}) => { ST.push({ x, w, y: my, t, name, ...o }); return x + w; };
  let mx = 8; const add = (w, t, name, o) => { if (mx > 8) WI.push({ x1: mx, y1: my, x2: mx + 17, y2: my }), mx += 17; mx = st(mx, w, t, name, o); return ST.length - 1; };
  const s0 = add(86, 'Stage 1', 'Stage 1 ends', { dead: 1 }), g0 = add(118, 'Partial sums', 'Partial sums: every GPU of server 1', { ph: 0 }); add(144, 'Reduce-scatter', 'Reduce-scatter over NVLink, the first half of the all-reduce', { ph: 1, c: 'tpk' }); const g1 = add(112, 'All-gather', 'All-gather over NVLink, the second half of the all-reduce', { ph: 2, c: 'tpk' });
  const x0 = mx, LN = [[[350, 'Send/recv: the full output', 'Regular way: send/recv of the full output over InfiniBand', 3, 'ppk']], [[78, 'Scatter', 'Efficient way: scatter, each GPU picks one piece', 4], [148, 'Send/recv: 1/t', 'Efficient way: send/recv of one piece over InfiniBand', 5, 'ppk'], [96, 'All-gather', 'Efficient way: all-gather in server 2 over NVLink', 6, 'tpk']]];
  let x1 = 0; LN.forEach((L, k) => { let x = x0 + 40; WI.push({ x1: x0, y1: my, x2: x, y2: lane(k), m: k }); L.forEach(([w, t, nm, p, c], i) => { if (i) WI.push({ x1: x, y1: lane(k), x2: x + 14, y2: lane(k), m: k }), x += 14; st(x, w, t, nm, { y: lane(k), m: k, ph: p, c }); x += w; }); x1 = x; });
  LN.forEach((_, k) => WI.push({ x1, y1: lane(k), x2: x1 + 40, y2: my, m: k })); mx = st(x1 + 40, 86, 'Stage 2', 'Stage 2 starts', { dead: 1 });
  const midX = q => q.x + q.w / 2, LT = ['Regular way', 'Efficient way: scatter/gather'];
  function drawMap(ph) {
    const live = q => q.m === undefined || q.m === mode, on = q => q.ph === ph && live(q), now = Math.max(...ST.filter(on).map(q => q.x)), done = q => (q.m === undefined || q.m === mode) && q.x2 <= now + 1;
    map.innerHTML = `<svg viewBox="0 0 ${mx + 8} ${MH}" role="group" aria-label="Map of the transfer. After the all-reduce the path splits into the regular way and the efficient way, and both reach stage 2">`
      + `<rect class="frame ${ph < 3 ? 'on' : ''}" x="${ST[g0].x - 6}" y="26" width="${ST[g1].x + ST[g1].w - ST[g0].x + 12}" height="${MH - 32}" rx="12"/><text class="hd" x="${(ST[g0].x + ST[g1].x + ST[g1].w) / 2}" y="16">Server 1: all-reduce = reduce-scatter + all-gather</text>`
      + LN.map((_, k) => { const q = ST.filter(z => z.m === k), a = q[0].x - 8, b = q.at(-1); return `<rect class="lane ${k === mode ? 'on' : ''}" x="${a}" y="${lane(k) - 45}" width="${b.x + b.w + 8 - a}" height="74" rx="12"/><text class="ln-t" x="${(a + b.x + b.w + 8) / 2}" y="${lane(k) - 29}">${LT[k]}</text>`; }).join('')
      + WI.map(q => `<path class="wire2 ${done(q) ? 'flow' : ''}" d="M${q.x1} ${q.y1}${q.y1 === q.y2 ? 'H' + q.x2 : `C${(q.x1 + q.x2) / 2} ${q.y1} ${(q.x1 + q.x2) / 2} ${q.y2} ${q.x2} ${q.y2}`}"/>`).join('')
      + ST.map((q, i) => `<g class="stn ${on(q) ? 'on' : ''} ${q.c || ''} ${q.dead ? 'dead' : ''} ${live(q) ? '' : 'off'}" ${q.dead ? '' : `data-i="${i}" tabindex="0" role="button" aria-label="${q.name}" ${on(q) ? 'aria-current="step"' : ''}`}><rect x="${q.x}" y="${q.y - 23}" width="${q.w}" height="46" rx="9"/><text x="${midX(q)}" y="${q.y + 5}">${q.t}</text></g>`).join('') + '</svg>';
    map.querySelectorAll('.stn[data-i]').forEach(g => { const q = ST[+g.dataset.i], f = () => { if (q.m !== undefined && q.m !== mode) setMode(q.m, q.ph); else pl.go(SEQ[mode].indexOf(q.ph)); }; g.onclick = f; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); map.querySelector(`[data-i="${g.dataset.i}"]`)?.focus(); } }; });
    const cur = ST.find(on); if (cur && map.scrollWidth > map.clientWidth) map.scrollLeft = midX(cur) * map.scrollWidth / (mx + 8) - map.clientWidth / 2;
  }
  let hold = false; // בזמן החלפת מצב: לא מציירים שוב תמונה שכבר על המסך, ולא מריצים שוב את התנועה שהביאה אליה
  function start(i) {
    pl?.stop(); ph.replaceChildren(); hold = true;
    pl = api.player(ph, { count: SEQ[mode].length, draw: k => { if (!hold || (k === i && SEQ[mode][k] !== at)) draw(SEQ[mode][k]); }, ms: 4800 });
    if (i) pl.go(i);
    hold = false;
  }
  build(); start(0);
  return {
    pause: () => pl.stop(),
    stop: () => { pl.stop(); move.stop(); },
    // הסימולטור השני שולח לכאן את אותו t, אותו מצב ואותה תמונה
    setT,
    show(v) { t = v.t; paintT(t); build(); at = -1; start(Math.min(v.i, SEQ[mode].length - 1)); sim.scrollIntoView({ block: 'start', behavior: Scene.still() ? 'auto' : 'smooth' }); },
  };
};
