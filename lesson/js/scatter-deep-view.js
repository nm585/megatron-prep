// אחראי: Claude. סימולטור scatter/gather באותה שפה כמו סימולטור החלוקה (partition-view.js): סצנה אחת, שלב אחרי שלב, ולחיצה על GPU.
// הסימולטור המעמיק: אותן תמונות כמו בפשוט (scatter-view.js), עם המספרים והמטריצות. other חוזר לפשוט.
window.scatterDeepSim = function (el, api, other, onT) {
  const M = api.make, MB = Scatter.BYTES / 1e6, SEND = 2600, SHARE = 3400, SHARED = 3, NEXT = 7, SEQ = [[0, 1, 2, 3, 7], [0, 1, 2, 4, 5, 6, 7]], XS = [10, 610], SW = 380, PX = 78;
  let t = 2, mode = 0, H, rh, pl, at = -1, move, svg, under, fx, sel = [0, 0], c0 = 0, mat = 0, ex; // sel הוא [שרת, GPU], ו-c0 היא החתיכה שעוקבים אחריה
  const sim = M('section', 'sim part scat deep wide', `<h3>Go deeper: the numbers in every piece</h3><p class="note">Server 1 finished the last layer of stage 1. Server 2 needs the output to start stage 2. The output has b·s·h numbers: with b = 1, s = 2,048, h = 12,288 and two bytes per number, it is ${MB.toFixed(1)} MB. </p><p class="note"><b>The numbers are the same as in the small simulator above.</b> Every piece shows one number, but a real piece has millions. Click any number to follow it.</p>`);
  const ctl = M('div', 'ctl'), eq = M('p', 'eq-n'), net = M('div', 'net'), say = M('p', 'say'), ph = M('div'), way = M('div', 'way'), mul = M('div', 'mul'), track = M('div'), pickMat = M('div'), facts = M('div', 'facts'), info = M('div', 'who'), sum = M('p', 'key');
  // לפי נבו (29.12.2026): כל התמונות על מסלול אחד לרוחב (Views.strip). התמונה הפעילה היא net עם התנועה והלחיצות, והאחרות מצוירות בלי תנועה
  let base = '', items = [];
  const strip = Views.strip({ count: () => SEQ[mode].length, head: j => `<span>${NAMES[SEQ[mode][j]]}</span>`, body: j => `<div class="net">${still(SEQ[mode][j])}</div>`, pick: j => pl.go(j) });
  say.setAttribute('aria-live', 'polite'); sim.append(ctl, way, eq, mul, say, ph, strip.el, facts, info, sum); el.append(sim);
  const each = f => { for (let r = 0; r < t; r++) for (let c = 0; c < t; c++) f(r, c); };
  const gpu = (s, r) => s * t + r + 1, top = r => 60 + r * (rh + 8), mid = r => top(r) + rh / 2, pw = () => (SW - 16 - PX - 4) / t, pos = (s, r, c) => ({ x: XS[s] + 8 + PX + c * pw(), y: top(r) + 7 });
  // שני מצבים עם אותו קו התחלה: תמיד מתמונה 1, ואותן שלוש תמונות: הכפל בכל GPU, ואז ה-all-reduce. נפרדים רק בשליחה. SEQ הוא סדר התמונות בכל מצב.
  // לפי §4.1 במאמר הפעולות באות זו אחר זו: ה-all-reduce מסתיים, אחריו השליחה, ורק אחריה ה-all-gather
  // לפי נבו (29.12.2026): השמות האמיתיים של התקשורת
  const NAMES = ['Partial sums', 'Reduce-scatter', 'All-gather', 'Send/recv: everything', 'Scatter', 'Send/recv: one piece', 'All-gather', 'Next layer: Q, K, V'];
  const end = ph => ph === SEQ[mode].at(-1);
  // 0 הכפל בכל GPU, ריבועים חיוורים | 1 כל GPU משלים ריבוע אחד | 2 משתפים את הריבועים השלמים | 3 שולחים הכול | 4 scatter | 5 שולחים חתיכה | 6 all-gather | 7 (NEXT) הפלט נכנס למטריצה של השכבה הבאה, בשני המצבים
  function layout(ph) { // t×t הסכומים החלקיים, t×t הריבועים בשרת 1, ואחריהם t×t הריבועים שעוברים לשרת 2
    const o = [], slot = SEND / t, turn = SHARE / t;
    // הריבועים החיוורים. ב-1 כל העותקים של ריבוע c עוברים ל-GPU c, ושם הוא נעשה מלא
    each((r, c) => o.push(ph === 0 ? { ...pos(0, r, c), o: 1 } : { ...pos(0, c, c), o: 0, ...(ph === 1 ? { wait: c * turn, ms: turn * .8 } : { ms: 250 }) }));
    each((r, c) => o.push({ ...pos(0, r, c), o: ph === 0 ? 0 : ph === 1 ? +(c === r) : ph === NEXT ? .15 : ph < 4 || c === r ? 1 : .15, ...(ph === 1 && c === r ? { wait: c * turn + turn * .8, ms: 200 } : ph === 2 && c !== r ? { from: pos(0, c, c), wait: c * turn, ms: turn * .85 } : {}) }));
    each((r, c) => { const q = { ...pos(1, r, c), o: 0 }, own = r === c;
      if (ph === 3) Object.assign(q, { o: 1, from: pos(0, r, c), wait: c * slot, ms: slot, flat: true });
      if (ph === 5 && own) Object.assign(q, { o: 1, from: pos(0, r, c), ms: slot, flat: true });
      if (ph === NEXT) q.o = 1;
      if (ph === 6) Object.assign(q, { o: 1 }, own ? {} : { from: pos(1, c, c), ms: 900 });
      o.push(q); });
    return o;
  }
  function build() {
    rh = t === 8 ? 68 : t === 4 ? 86 : 130; H = 60 + t * (rh + 8) + 4; ex = Partial.example(t); sel[1] = Math.min(sel[1], t - 1); c0 = Math.min(c0, t - 1);
    const w = pw() - 4, h = rh - 14, piece = (c, use) => ['i', `<rect class="lay r${c % 4}" width="${w}" height="${h}" rx="3"/><rect class="tag" x="${w / 2 - 15}" y="${h / 2 - 14}" width="30" height="28" rx="6"/><text class="v" x="${w / 2}" y="${h / 2 + 7}">${ex.z[c]}</text>${use === undefined ? '' : `<text class="op2" x="${w / 2}" y="${h - (t === 8 ? 2 : 7)}">×${ex.W[mat][c][use]}</text>`}`];
    let o = ''; XS.forEach((x, s) => { o += `<rect class="stg" x="${x}" y="2" width="${SW}" height="${H - 4}" rx="12"/><text class="stn" x="${x + SW / 2}" y="26">Server ${s + 1}: ${s ? 'first layer of stage 2' : 'last layer of stage 1'}</text>`; for (let r = 0; r < t; r++) o += `<rect class="til" x="${x + 8}" y="${top(r)}" width="${SW - 16}" height="${rh}" rx="7"/>`; each((r, c) => { const q = pos(s, r, c); o += `<rect class="slot" x="${q.x}" y="${q.y}" width="${w}" height="${h}" rx="3"/>`; }); o += `<text class="slot-n" x="${x + 46}" y="52">Piece</text>`; for (let c = 0; c < t; c++) o += `<text class="slot-n" x="${pos(s, 0, c).x + w / 2}" y="52">${c + 1}</text>`; });
    items = []; each((r, c) => { items.push(['i pt', `<rect class="lay r${c % 4}" width="${w}" height="${h}" rx="3"/><text class="op" x="${w / 2}" y="${h / 2 - 8}">${ex.y[r]}×${ex.B[r][c]}</text><text class="v" x="${w / 2}" y="${h / 2 + 15}">${ex.P[r][c]}</text>`]); }); for (let k = 0; k < 2; k++) each((r, c) => { items.push(piece(c, k ? r : undefined)); });
    base = o; const ps = items.map(([k, q]) => `<g class="${k}">${q}</g>`).join('');
    net.innerHTML = `<svg viewBox="0 0 1000 ${H}" role="group" aria-label="Two servers with ${t} GPUs each">${o}<g class="under"></g><g class="cutT">${ps}</g><g class="fx"></g></svg>`; tracker();
    svg = net.firstChild; move?.stop(); move = Scene.mover([...svg.querySelectorAll('.i')]); under = svg.querySelector('.under'); fx = svg.querySelector('.fx');
    const P = 8, m = 16, n = Scatter.transfers(P, m), gb = q => (q.total * n / 1e9).toFixed(1);
    sum.innerHTML = `<b>What it saves in a whole batch:</b> with ${P} stages and ${m} microbatches, this transfer happens ${n} times in every copy, forward and backward. That is <b>${gb(Scatter.plan(t, false))} GB</b> over InfiniBand without the trick, and <b>${gb(Scatter.plan(t, true))} GB</b> with it.`;
  }
  // כפתורי החתיכות: אותה בחירה כמו לחיצה על מספר, וגדולים מספיק גם כש-t=8
  let paintPiece, paintT;
  function tracker() {
    track.replaceChildren(); track.dataset.axis = 'tp';
    paintPiece = api.choice(track, { legend: 'Piece to follow', value: c0, options: Array.from({ length: t }, (_, c) => ({ v: c, t: String(c + 1) })), onChange: c => { c0 = c; refresh(); } });
  }
  const refresh = () => {
    if (at === NEXT) svg.querySelectorAll('.op2').forEach((n, i) => { n.textContent = `×${ex.W[mat][i % t][Math.floor(i / t)]}`; });
    wires(at); overlay(at); equation(); who(); };
  function pick(s, r, c = at > 3 && at !== NEXT ? r : c0) { sel = [s, at > 3 && at !== NEXT ? sel[1] : r]; if (c !== c0) { c0 = c; paintPiece(c); } refresh(); }
  // הכפל של ה-GPU שנבחר, מעל השרתים: כל y וכל B, והחלק הצבוע הוא מה שה-GPU מחזיק. לחיצה על מספר ב-B בוחרת את ה-GPU ואת החתיכה
  // התמונה הראשונה: y·B
  function product() {
    const r = sel[1], cw = t === 2 ? 52 : t === 4 ? 34 : 28, ch = t === 8 ? 24 : 30, G = 48, W = 3 * t * cw + 2 * G + 8, top0 = 50, h = t * ch, y0 = 7, b0 = t * cw + G + 2, z0 = 2 * t * cw + 2 * G + 2, my = top0 + (h - ch) / 2, VW = Math.max(480, W + 2), off = (VW - W) / 2;
    const cell = (x, y, v, cls, hot, key) => `<g class="${cls}" ${key ? `data-k="${key}"` : ''}><rect x="${x + 1}" y="${y + 1}" width="${cw - 2}" height="${ch - 2}" rx="3"/><text x="${x + cw / 2}" y="${y + ch / 2 + 6}" ${v > 99 ? 'style="font-size:13px"' : ''}>${v}</text></g>${hot ? `<rect class="pick" x="${x}" y="${y}" width="${cw}" height="${ch}" rx="4"/>` : ''}`;
    const cap = (x, a, b, d) => `<text class="cap b" x="${x + t * cw / 2}" y="17">${a}</text><text class="cap" x="${x + t * cw / 2}" y="${top0 + h + 20}">${b}</text><text class="cap dm" x="${x + t * cw / 2}" y="${top0 + h + 41}">${d}</text>`;
    let cold = '', hot = ''; const put = (isHot, g) => { if (isHot) hot += g; else cold += g; };
    ex.y.forEach((v, i) => put(i === r, cell(y0 + i * cw, my, v, i === r ? 'own' : 'off', i === r, `${i},${c0}`)));
    ex.B.forEach((line, i) => line.forEach((v, c) => put(i === r && c === c0, cell(b0 + c * cw, top0 + i * ch, v, i === r ? 'own' : 'off', i === r && c === c0, `${i},${c}`))));
    ex.P[r].forEach((v, c) => put(c === c0, cell(z0 + c * cw, my, v, `out r${c % 4}`, c === c0, `${r},${c}`)));
    const caps = cap(y0, 'y: a row, 4h →', `1 of ${t} values`, 's × 4h/t') + cap(b0, 'B: h →', `1 of ${t} rows`, '4h/t × h') + cap(z0, 'Partial z, h →', `all ${t} places`, 's × h');
    // מסגרת סביב השורה ומסגרת סביב העמודה שנפגשות, והסכום המלא שלהן. הקו מתחת מסמן את האיבר שבחרנו
    const col = c0, dot = sum2(ex.y, ex.B, c0, r);
    hot += `<rect class="fr" x="${y0 - 5}" y="${my - 5}" width="${t * cw + 10}" height="${ch + 10}" rx="6"/><rect class="fr" x="${b0 + col * cw - 2}" y="${top0 - 4}" width="${cw + 4}" height="${h + 8}" rx="6"/><text class="cap fl" x="${y0 + t * cw / 2}" y="${my - 13}">row →</text><text class="cap fl" x="${b0 + (col + .5) * cw}" y="${top0 - 10}">column ${col + 1} ↓</text>`;
    const title = `<span>Row y × column ${col + 1} of B: <bdi>${dot} = <b>${ex.z[c0]}</b></bdi></span><span>GPU ${r + 1} has only one number of the row, so it computes only <bdi>${ex.y[r]}·${ex.B[r][c0]} = <b>${ex.P[r][c0]}</b></bdi></span>`;
    const label = `GPU ${r + 1} multiplies ${ex.y[r]} by row ${r + 1} of B and gets ${ex.P[r].join(', ')}`;
    const left = mul.querySelector('.mul-s')?.scrollLeft || 0; // בנייד: הגלילה נשארת במקום אחרי לחיצה
    mul.innerHTML = `<p class="mul-t">${title}</p><div class="mul-s"><svg class="${t === 8 ? 'wide' : ''}" viewBox="0 0 ${VW} ${top0 + h + 48}" role="img" aria-label="${label}"><g class="cutT" transform="translate(${off})">${cold}${hot}<text class="cap" x="${b0 - 23}" y="${top0 + h - 4}">4h ↓</text><text class="sg" x="${t * cw + G / 2}" y="${my + ch / 2 + 7}">×</text><text class="sg" x="${2 * t * cw + G * 1.5 + 2}" y="${my + ch / 2 + 7}">=</text>${caps}</g></svg></div><p class="note mul-n">Sizes are always rows × columns. The two sides that meet, 4h → and 4h ↓, have the same length, so both are split into the same parts.</p>`;
    mul.querySelector('.mul-s').scrollLeft = left;
    mul.querySelectorAll('[data-k]').forEach(n => { n.onclick = () => pick(0, ...n.dataset.k.split(',').map(Number)); });
  }
  const sum2 = (v, m, c, mark) => v.map((x, i) => i === mark ? `<u>${x}·${m[i][c]}</u>` : `${x}·${m[i][c]}`).join(' + ');
  // התמונה האחרונה: התוצאה z היא הקלט החדש X. אותו X נכפל בשלוש מטריצות, וה-GPU מחזיק עמודה אחת מכל אחת
  function qkv(enter) {
    const r = sel[1], cw = t === 2 ? 52 : t === 4 ? 34 : 28, ch = t === 8 ? 24 : 30, G = 80, E = 46, h = t * ch, x0 = 7, b0 = t * cw + G, z0 = 2 * t * cw + G + E, W = 3 * t * cw + G + E + 6, VW = Math.max(480, W + 2), off = (VW - W) / 2, top0 = 50, gap = 56, my = top0 + h + gap + (h - ch) / 2, H = top0 + 3 * h + 2 * gap + 50, id = 'QKV';
    const cell = (x, y, v, cls, hot, key) => `<g class="${cls}" ${key ? `data-k="${key}"` : ''}><rect x="${x + 1}" y="${y + 1}" width="${cw - 2}" height="${ch - 2}" rx="3"/><text x="${x + cw / 2}" y="${y + ch / 2 + 6}" ${v > 99 ? 'style="font-size:13px"' : ''}>${v}</text></g>${hot ? `<rect class="pick" x="${x}" y="${y}" width="${cw}" height="${ch}" rx="4"/>` : ''}`;
    const txt = (x, y, v, c = '') => `<text class="cap ${c}" x="${x}" y="${y}">${v}</text>`, xm = x0 + t * cw / 2, bm = b0 + t * cw / 2, zm = z0 + t * cw / 2;
    let o = '', hot = '', vec = ex.z.map((v, i) => cell(x0 + i * cw, my, v, `full r${i % 4}`, i === c0, `${mat},${r},${i}`)).join('');
    vec += `<rect class="fr" x="${x0 - 5}" y="${my - 5}" width="${t * cw + 10}" height="${ch + 10}" rx="6"/>`;
    ex.W.forEach((M2, m) => {
      const y = top0 + m * (h + gap), oy = y + (h - ch) / 2, on = m === mat, s = `<tspan dy="5" font-size="13">${id[m]}</tspan>`;
      o += `<path class="ar ${on ? 'on' : ''}" d="M${x0 + t * cw + 8} ${my + ch / 2}L${b0 - 36} ${oy + ch / 2}"/>` + txt(b0 - 20, oy + ch / 2 + 7, '×', 'eqs');
      M2.forEach((line, i) => line.forEach((v, j) => { const p = on && j === r && i === c0, g = cell(b0 + j * cw, y + i * ch, v, j === r ? 'own' : 'off', p, `${m},${j},${i}`); if (p) hot += g; else o += g; }));
      hot += `<rect class="fr ${on ? '' : 'dim'}" x="${b0 + r * cw - 2}" y="${y - 4}" width="${cw + 4}" height="${h + 8}" rx="6"/>`;
      ex.out[m].forEach((v, j) => { o += cell(z0 + j * cw, oy, j === r ? v : '', j === r ? 'own' : 'gap', on && j === r, j === r ? `${m},${j},${c0}` : ''); });
      o += txt(bm, y - 12, `W${s}<tspan dy="-5">, column ${r + 1} ↓</tspan>`, 'b') + txt(z0 - E / 2, oy + ch / 2 + 7, '=', 'eqs') + txt(zm, oy - 12, id[m], 'b');
    });
    const last = top0 + 3 * h + 2 * gap;
    o += txt(xm, my - 36, 'X, the new input', 'b') + txt(xm, my - 14, 'row →', 'fl') + txt(xm, my + ch + 24, '= z, the last result') + txt(xm, my + ch + 45, 's × h', 'dm') + txt(bm, last + 20, `1 of ${t} columns`) + txt(bm, last + 41, 'h × h/t', 'dm') + txt(zm, last + 20, '1 finished value') + txt(zm, last + 41, 's × h/t', 'dm');
    const title = m => `X × column ${r + 1} of W<sub>${id[m]}</sub>`, others = [0, 1, 2].filter(m => m !== mat), left = mul.querySelector('.mul-s')?.scrollLeft || 0;
    mul.innerHTML = `<p class="mul-t"><span>Row ${title(mat)}: <bdi>${sum2(ex.z, ex.W[mat], r, c0)} = <b>${ex.out[mat][r]}</b></bdi></span><span>GPU ${gpu(1, r)} does the same with W<sub>${id[others[0]]}</sub> and W<sub>${id[others[1]]}</sub>, and gets <b>${ex.out[others[0]][r]}</b> and <b>${ex.out[others[1]][r]}</b></span></p><div class="mul-s"><svg class="${t === 8 ? 'wide' : ''}" viewBox="0 0 ${VW} ${H}" role="img" aria-label="GPU ${gpu(1, r)} multiplies the row X, ${ex.z.join(', ')}, by column ${r + 1} of three matrices and gets Q ${ex.out[0][r]}, K ${ex.out[1][r]} and V ${ex.out[2][r]}"><g class="cutT" transform="translate(${off})">${o}${hot}<g class="${enter ? 'enter' : ''}">${vec}</g></g></svg></div>`;
    mul.querySelector('.mul-s').scrollLeft = left;
    mul.querySelectorAll('[data-k]').forEach(n => { n.onclick = () => { const [m, j, i] = n.dataset.k.split(',').map(Number); mat = m; paintMat(m); pick(1, j, i); }; });
  }
  const row = ph => ph > 3 && ph !== NEXT ? c0 : sel[1]; // אחרי ה-scatter עוקבים אחרי ה-GPU ששולח את החתיכה
  function wireHtml(ph) {
    const hot = ph === 3 || ph === 5; let o = `<text class="stn" x="500" y="26">InfiniBand${hot ? ': send/recv' : ''}</text>`;
    // לפי נבו (29.12.2026): שם הקישור ושם התקשורת על הציור, כמו במקרא של שלב 5
    if (ph === 1 || ph === 2 || ph === 6) o += `<text class="stn" style="fill:var(--tp)" x="500" y="${H - 18}">NVLink: ${ph === 1 ? 'reduce-scatter' : 'all-gather'}</text>`;
    for (let r = 0; r < t; r++) { const on = (ph === 3 || ph === 6) && r === row(ph); o += hot || on ? `<path class="ln pp" d="M392 ${mid(r)}H606"/><circle class="dt pp" cx="606" cy="${mid(r)}" r="5.5"/>` : `<path class="lk" d="M392 ${mid(r)}H608"/>`; }
    return o;
  }
  const wires = ph => { under.innerHTML = wireHtml(ph); };
  // תמונה בלי תנועה לשלב שאינו פעיל: אותו ציור, והחלקים כבר במקום הסופי שלהם. בלי מסגרות הלחיצה על המספרים
  function still(ph) {
    const ps = layout(ph).map((q, k) => q.o ? `<g class="${items[k][0]}" transform="translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})" style="opacity:${q.o}">${items[k][1]}</g>` : '').join('');
    return `<svg class="ph${ph}" viewBox="0 0 1000 ${H}" role="img" aria-label="Picture ${SEQ[mode].indexOf(ph) + 1}: ${NAMES[ph]}. Click to open it">${base}<g class="under">${wireHtml(ph)}</g><g class="cutT">${ps}</g><g class="fx">${overlayHtml(ph, false)}</g></svg>`;
  }
  function overlayHtml(ph, live = true) {
    let o = ''; const bus = x => { o += `<path class="ln tp" d="M${x} ${mid(0)}V${mid(t - 1)}"/>`; for (let r = 0; r < t; r++) o += `<circle class="dt tp" cx="${x}" cy="${mid(r)}" r="5.5"/>`; };
    if (ph === 1 || ph === 2) bus(XS[0] + SW - 4); if (ph === 6) bus(XS[1] + 4);
    const lit = (s, r, c) => ph === NEXT ? s === 1 && r === sel[1] && c === c0 : ph === 0 ? !s && r === sel[1] && c === c0 : c === c0 && (ph < 3 ? !s : ph === 3 ? true : ph === 4 ? !s && r === c : ph === 5 ? r === c : s ? true : r === c);
    for (let s = 0; s < 2; s++) for (let r = 0; r < t; r++) {
      const g = Scene.gpu({ x: XS[s] + 8, y: top(r), w: SW - 16, h: rh, name: `GPU ${gpu(s, r)}`, key: `${s},${r}`, on: r === row(ph) && s === (ph === NEXT ? 1 : sel[0]) });
      o += live ? g : g.replace(/ tabindex="0" role="button"/g, '');
      for (let c = 0; c < t; c++) { const q = pos(s, r, c), box = `x="${q.x - 1}" y="${q.y - 1}" width="${pw() - 2}" height="${rh - 12}" rx="4"`; if (live || lit(s, r, c)) o += `<rect class="num ${lit(s, r, c) ? 'pick' : ''}" ${live ? `data-n="${s},${r},${c}"` : ''} ${box}/>`; }
    }
    return o;
  }
  function overlay(ph) {
    fx.innerHTML = overlayHtml(ph);
    Scene.hits(fx, key => pick(...key.split(',').map(Number)));
    fx.querySelectorAll('.num').forEach(n => { n.onclick = () => pick(...n.dataset.n.split(',').map(Number)); });
  }
  // הסיפור של המספר שנבחר, כרטיס לכל תמונה שכבר עברנו
  function who() {
    const c = c0, r = sel[1], P = ex.P.map(row => row[c]), z = ex.z[c], owner = `GPU ${c + 1}`, seen = SEQ[mode].slice(0, SEQ[mode].indexOf(at) + 1), card = (axis, b, a, d) => `<div data-axis="${axis}"><b>${b}</b><span>${a}</span><span>${d}</span></div>`;
    const cards = {
      0: () => card('tp', 'Multiply', `<bdi>GPU ${r + 1}: ${ex.y[r]} × ${ex.B[r][c]} = ${P[r]}</bdi>`, `This is only a part. The other GPUs have the other parts of piece ${c + 1}.`),
      1: () => card('tp', 'Reduce-scatter', `<bdi>${P.join(' + ')} = ${z}</bdi>`, `One part from every GPU. The sum is in ${owner}.`),
      2: () => card('tp', 'All-gather', `${owner} sends ${z} to the others`, `Now all ${t} GPUs of server 1 hold ${z}.`),
      3: () => card('pp', 'Send', `${z} crosses ${t} times`, `Every GPU sends it to its partner. One time would be enough.`),
      4: () => card('tp', 'Split', `${owner} will send ${z}`, `The other GPUs also hold ${z}, but they send other pieces.`),
      5: () => card('pp', 'Send', `${z} crosses one time`, `From ${owner} to GPU ${gpu(1, c)}.`),
      6: () => card('tp', 'All-gather', `GPU ${gpu(1, c)} shares ${z}`, `Now all ${t} GPUs of server 2 hold ${z}.`),
      7: () => card('tp', 'Next layer', `<bdi>GPU ${gpu(1, r)}: ${z} × ${ex.W[mat][c][r]} = ${z * ex.W[mat][c][r]}</bdi>`, `One part of row × column, for ${'QKV'[mat]}. GPU ${gpu(1, r)} has the whole row X, so it gets the full sum alone: ${ex.out[mat][r]}.`),
    };
    info.innerHTML = `<p><b>Piece ${c + 1}, from the start until now:</b></p>${seen.map(k => cards[k]()).join('')}`;
  }
  function equation(enter) {
    const ph = at, full = Scatter.plan(t, false), opt = Scatter.plan(t, true), q = ph === 3 ? full : ph === 5 || ph === 6 ? opt : null;
    eq.hidden = ph === 0 || ph === NEXT; mul.hidden = ph !== 0 && ph !== NEXT; pickMat.hidden = ph !== NEXT; if (!mul.hidden) return ph === NEXT ? qkv(enter) : product();
    eq.innerHTML = `<bdi dir="ltr">${q === full ? `<b style="color:var(--tp)">${t}</b> × ${MB.toFixed(1)} MB ≈ <b style="color:var(--pp)">${(full.total / 1e6).toFixed(0)} MB</b>` : q ? `<b style="color:var(--tp)">${t}</b> × 1/${t} × ${MB.toFixed(1)} MB = <b style="color:var(--pp)">${(opt.total / 1e6).toFixed(1)} MB</b>` : `Piece ${c0 + 1}: ${ph === 1 ? `${ex.P.map(row => row[c0]).join(' + ')} = ` : ''}<b style="color:var(--tp)">${ex.z[c0]}</b>`}</bdi>`;
  }
  function dims() {
    const d = Scatter.shapes(t), f = a => a.map(v => v.toLocaleString('en-US')).join(' × ');
    if (at === NEXT) { const n = Scatter.nextShapes(t); facts.innerHTML = `<div><b><bdi>${f(n.z)}</bdi></b><span>input X on each GPU: s × h. All of it</span></div><div><b><bdi>${f(n.W)}</bdi></b><span>part of each matrix (W<sub>Q</sub>, W<sub>K</sub>, W<sub>V</sub>) on each GPU: h × h/t</span></div><div><b><bdi>${f(n.out)}</bdi></b><span>finished part of each of Q, K and V on each GPU: s × h/t</span></div>`; return; }
    facts.innerHTML = `<div><b><bdi>${f(d.y)}</bdi></b><span>part of y on each GPU: s × 4h/t. It shrinks when t grows</span></div><div><b><bdi>${f(d.B)}</bdi></b><span>part of B on each GPU: 4h/t × h. It shrinks too</span></div><div><b><bdi>${f(d.z)}</bdi></b><span>partial output on each GPU: s × h. Always the full size</span></div>`;
  }
  function draw(ph) {
    const moved = ph !== at; at = ph; const to = hold ? layout(ph).map(({ x, y, o }) => ({ x, y, o })) : layout(ph), full = Scatter.plan(t, false), opt = Scatter.plan(t, true), q = ph === 3 ? full : ph === 5 || ph === 6 ? opt : null;
    const list = (title, items, from) => `<div><b>${title}</b><ol start="${from + 1}" style="counter-reset:w ${from}">${items.map(k => `<li${k === ph ? ' aria-current="step"' : ''}>${NAMES[k]}</li>`).join('')}</ol></div>`;
    swap.textContent = 'Back to the simple simulator';
    way.innerHTML = list('The same in both ways', SEQ[mode].slice(0, SHARED), 0) + list(mode ? 'Only in the efficient way' : 'Only in the regular way', SEQ[mode].slice(SHARED, -1), SHARED) + list('The same again', [NEXT], SEQ[mode].length - 1);
    svg.setAttribute('class', `ph${ph}`); wires(ph); move.go(to); overlay(ph); strip.show(SEQ[mode].indexOf(ph), net);
    if (moved) net.scrollTo({ left: [0, 1, 2, 4].includes(ph) ? 0 : net.scrollWidth, behavior: Scene.still() ? 'auto' : 'smooth' }); // בנייד: עוקבים אחרי הנתונים
    equation(moved && !hold);
    say.innerHTML = [
      `<b style="color:var(--tp)">Every GPU multiplies alone.</b> The matrices above show the usual rule: the <b>row</b> y times a <b>column</b> of B gives one number of the output. But the GPU holds only one number of the row y, and one row of B (coloured). So it computes one part of the sum in every column. The output has ${t} pieces, and every GPU gets a number for <b>all of them</b>. But the numbers are only parts of the sum, so the pieces are <b>pale</b>. Click other numbers to see where they come from.`,
      `<b style="color:var(--tp)">Reduce-scatter, over NVLink: the first half of the all-reduce.</b> All the partial sums of piece 1 go to GPU 1, those of piece 2 go to GPU 2, and so on. Together they give the real value. Now each GPU has <b>one finished piece</b>, in full colour.`,
      `<b style="color:var(--tp)">All-gather, over NVLink: the second half of the all-reduce.</b> Each GPU sends its finished piece to the others. Now all ${t} GPUs hold the <b>same</b> full output, and only now can it move to server 2.`,
      `<b style="color:var(--pp)">Send/recv over InfiniBand, the regular way.</b> Every GPU sends the full output to its partner in server 2. The pieces wait in line, because the link between the servers is slow. In the end server 2 holds every piece <b>${t} times</b>. One copy would be enough. Switch to the efficient way to see the solution.`,
      `<b style="color:var(--tp)">Scatter: split.</b> Up to here nothing changed: all ${t} GPUs hold the same full output. But now each GPU picks only one piece to send. No data moves in this step. Together the pieces still cover the whole output.`,
      `<b style="color:var(--pp)">Send/recv over InfiniBand, the efficient way.</b> Each GPU sends one piece, point to point. The slow link finishes in 1/${t} of the time.`,
      `<b style="color:var(--tp)">All-gather, over NVLink.</b> The GPUs of server 2 share their pieces over the fast link. This starts only after the pieces arrive. Now each GPU has the full input, <b>exactly as in the regular way</b>, and the slow link carried ${t} times less data. Click a number to follow another piece.`,
      `<b style="color:var(--tp)">The result becomes the new input X.</b> The next layer starts with attention. The <b>same row X</b> is multiplied by <b>three matrices</b>, and the results are Q, K and V. All three matrices are split by <b>columns</b>: each GPU has one column of each. A row must meet a full column, so every GPU needs all of X. In picture 1 every result was only a part. Here every result is <b>finished</b>, so there is nothing to add. The picture skips the normalization and the residual connection.`][ph];
    facts.innerHTML = `<div><b><bdi>${q ? (q.total / 1e6).toFixed(0) : 0} MB</bdi></b><span>cross InfiniBand in total</span></div><div><b><bdi>${q ? q.ms.toFixed(2) : 0} ms</bdi></b><span>on the slow link, at the full 200 Gb/s of each card</span></div><div><b><bdi>${q === full ? t : q ? 1 : 0}</bdi></b><span>${q === opt ? 'time each piece crosses the slow link' : 'times each piece crosses the slow link'}</span></div>`; if (ph === 0 || ph === NEXT) dims(); who();
  }
  const pw2 = M('div'); pw2.dataset.axis = 'tp'; ctl.append(pw2); // לפי נבו (29.12.2026): 2 כמו בפיגר 9, או 4
  paintT = api.choice(pw2, { legend: 'GPUs in each server (t)', value: t, options: [{ v: 2, t: '2, as in Figure 9' }, { v: 4, t: '4' }], onChange: v => { setT(v); onT?.(v); } });
  function setT(v) { if (v === t) return; const go = pl.at; t = v; paintT(t); build(); at = -1; pl.go(go); }
  const paintMode = api.choice(ctl, { legend: 'How to send the output', value: mode, options: [{ v: 0, t: 'The regular way' }, { v: 1, t: 'The efficient way: scatter/gather' }], onChange: v => { mode = v; start(0); } }); ctl.append(track, pickMat); // כל מצב מתחיל מאותה נקודה, תמונה 1
  const swap = M('button', 'swap'); swap.type = 'button'; swap.onclick = () => other({ t, mode, i: pl.at }); way.after(swap);
  pickMat.dataset.axis = 'tp'; const paintMat = api.choice(pickMat, { legend: 'Matrix to follow', value: 0, options: ['Q', 'K', 'V'].map((v, m) => ({ v: m, t: v })), onChange: m => { mat = m; refresh(); } });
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
    // הסימולטור השני שולח לכאן את אותו t, אותו מצב ואותה תמונה
    show(v) { t = v.t; mode = v.mode; paintT(t); paintMode(mode); build(); at = -1; start(Math.min(v.i, SEQ[mode].length - 1)); swap.focus({ preventScroll: true }); sim.scrollIntoView({ block: 'start', behavior: Scene.still() ? 'auto' : 'smooth' }); },
    setT,
    stop: () => { pl.stop(); move.stop(); },
    // הסימולטור הקטן שולח לכאן את ה-GPU שנבחר בו: אותם מספרים, אותה שורה
    follow(r) { sel = [0, r]; build(); start(0); draw(0); mul.scrollIntoView({ block: 'center', behavior: Scene.still() ? 'auto' : 'smooth' }); },
  };
};
