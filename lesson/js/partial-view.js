// אחראי: Claude. מאיפה באים הסכומים החלקיים: z = y·B, קודם שלם, אחר כך עמודה כפול שורה, ואז מחולק בין GPUs לפי שורות B (§2.3 במאמר).
// אותה שפה כמו סימולטור החלוקה: סצנה אחת, תמונה אחרי תמונה, ולחיצה על GPU. כל שורה היא GPU וכל עמודה היא חתיכה של הפלט, כמו בסימולטור scatter/gather.
// לפי נבו (29.12.2026): בחירה בין 2 GPUs (כמו בפיגר 9 במאמר) ל-4. t הוא גם מספר הערכים של y וגם מספר השורות של B. setT מעדכן מבחוץ
window.partialSim = function (el, api, follow, { t = 2, onT } = {}) { // follow(r) ממשיך עם GPU r בסימולטור הגדול
  const M = api.make, WORD = { 2: 'two', 4: 'four' };
  let y, B, P, z, n, all, OUT, H;
  const BX = 272, CW = 88, TOP = 44, RH = 88, CH = 64, TURN = 700, PALE = .38;
  const sub = i => `<sub>${i + 1}</sub>`;
  let at = -1, sel = 0, pl;
  const sim = M('section', 'sim part mm', '<h3>Simulator: where the partial sums come from</h3><p class="note">The last multiplication in a layer is z = y · B. Here y is one token, and B is a small square matrix of weights. Each value of y and each row of B goes to one GPU. The numbers are only an example. Click a column or a row to follow it.</p>');
  const ctl = M('div', 'ctl'), eq = M('p', 'eq-n'), net = M('div', 'net'), say = M('p', 'say'), ph = M('div'), facts = M('div', 'facts'), info = M('div', 'who');
  say.setAttribute('aria-live', 'polite'); sim.append(ctl, eq, net, say, ph, facts, info); el.append(sim);
  let svg, move, under, fx;

  const cx = c => BX + c * CW, ry = r => TOP + r * RH + (RH - CH) / 2, w = CW - 6;
  const cell = (cls, text, small, W = w) => `<g class="i"><rect class="${cls}" width="${W}" height="${CH}" rx="6"/>${small ? `<text class="op" x="${W / 2}" y="24">${small}</text>` : ''}<text class="v" x="${W / 2}" y="${small ? 52 : 41}">${text}</text></g>`;
  function build() {
    const e = Partial.example(t); y = e.y; B = e.B; P = e.P; z = e.z; n = t; all = Array.from({ length: n }, (_, i) => i); OUT = TOP + n * RH + 34; H = OUT + CH + 10; sel = Math.min(sel, n - 1);
    let items = y.map(v => cell('in', v, '', 54)).join('');
    all.forEach(r => all.forEach(c => { items += cell('wt', B[r][c]); }));
    all.forEach(r => all.forEach(c => { items += cell(`lay r${c}`, P[r][c], `${y[r]} × ${B[r][c]}`); })); // התוצאות החלקיות, במקום של B
    all.forEach(r => all.forEach(c => { items += cell(`lay r${c}`, P[r][c]); })); // העותקים שיורדים אל הסכום
    z.forEach((v, c) => { items += `<g class="i"><rect class="lay r${c}" width="${w}" height="${CH}" rx="6"/><rect class="tag" x="${w / 2 - 24}" y="13" width="48" height="38" rx="6"/><text class="v" x="${w / 2}" y="41">${v}</text></g>`; });
    net.innerHTML = `<svg viewBox="0 0 640 ${H}" role="group" aria-label="The multiplication of y by B, ${n} rows and ${n} columns"><g class="under"></g><g class="cutT">${items}</g><g class="fx"></g></svg>`;
    svg = net.firstChild; move?.stop(); move = Scene.mover([...svg.querySelectorAll('.i')]); under = svg.querySelector('.under'); fx = svg.querySelector('.fx');
  }


  const fx0 = () => Math.max(2, BX - 30 - (n * 58 + 8)); // המסגרת של y צמודה ל-B, גם כשיש רק 2 ערכים
  // 0 הכפל המקורי | 1 עמודה כפול שורה | 2 מחלקים בין ה-GPUs | 3 כל GPU כופל | 4 מחברים
  function layout(k) {
    const o = [];
    all.forEach(r => o.push(k === 0 ? { x: fx0() + 6 + r * 58, y: TOP + n * RH / 2 - CH / 2, o: 1 } : { x: k === 1 ? 190 : 200, y: ry(r), o: 1 }));
    all.forEach(r => all.forEach(c => o.push({ x: cx(c), y: ry(r), o: k < 3 ? 1 : 0 })));
    all.forEach(r => all.forEach(c => o.push({ x: cx(c), y: ry(r), o: k < 3 ? 0 : 1, ...(k === 3 ? { wait: c * 200, ms: 400 } : {}) })));
    all.forEach(r => all.forEach(c => o.push(k === 4 ? { x: cx(c), y: OUT, o: 0, from: { x: cx(c), y: ry(r), o: 1 }, wait: c * TURN, ms: TURN * .9 } : { x: cx(c), y: ry(r), o: 0, ms: 1 })));
    all.forEach(c => o.push({ x: cx(c), y: OUT, o: k === 2 || k === 3 ? 0 : 1, ...(k === 4 ? { wait: c * TURN + TURN * .7, ms: 300 } : {}) }));
    return o;
  }
  function overlay(k) {
    const lab = (x, yy, t) => `<text class="lb b" x="${x}" y="${yy}">${t}</text>`, mid = BX + n * CW / 2 - 3, FW = n * 58 + 8, FX = fx0(), yc = FX + FW / 2;
    let u = ''; if (k > 1) all.forEach(r => { u += `<rect class="til" x="4" y="${TOP + r * RH + 3}" width="632" height="${RH - 6}" rx="9"/>`; });
    u += lab(mid, 28, k < 3 ? 'B: rows ↓, columns →' : 'Partial results') + lab(k ? 224 : yc, k ? 28 : TOP + n * RH / 2 - CH / 2 - 14, k ? 'y' : 'y: a row →') + lab(BX - 40, OUT + 40, k === 2 || k === 3 ? '' : 'z =');
    if (k === 0) u += `<rect class="fr" x="${FX}" y="${TOP + n * RH / 2 - CH / 2 - 6}" width="${FW}" height="${CH + 12}" rx="8"/>${lab(yc, TOP + n * RH / 2 + CH / 2 + 34, 'row y × column ' + (sel + 1))}`;
    if (k === 0) u += `<text class="sg" x="${BX - 20}" y="${TOP + n * RH / 2 + 9}">×</text>`;
    if (k === 1 || k === 2) all.forEach(r => { u += `<text class="sg" x="${k === 1 ? 257 : 263}" y="${ry(r) + 41}">×</text>`; });
    if (k === 2 || k === 3) all.forEach(c => { u += `<rect class="slot" x="${cx(c)}" y="${OUT}" width="${w}" height="${CH}" rx="6"/>`; });
    under.innerHTML = u;
    let f = '';
    if (k === 0) all.forEach(c => { f += `<g class="hit ${c === sel ? 'me' : ''}" data-g="${c}" tabindex="0" role="button" aria-label="Column ${c + 1}" aria-pressed="${c === sel}"><rect class="hb" x="${cx(c) - 2}" y="${TOP}" width="${w + 4}" height="${OUT + CH + 4 - TOP}" rx="8"/></g>`; });
    else if (k === 1) all.forEach(r => { f += `<g class="hit ${r === sel ? 'me' : ''}" data-g="${r}" tabindex="0" role="button" aria-label="Row ${r + 1}" aria-pressed="${r === sel}"><rect class="hb" x="184" y="${TOP + r * RH + 3}" width="450" height="${RH - 6}" rx="8"/></g>`; });
    else all.forEach(r => { f += `<g class="hit ${r === sel ? 'me' : ''}" data-g="${r}" tabindex="0" role="button" aria-label="GPU ${r + 1}" aria-pressed="${r === sel}"><rect class="hb" x="4" y="${TOP + r * RH + 3}" width="632" height="${RH - 6}" rx="9"/><rect class="tag" x="14" y="${TOP + r * RH + 24}" width="98" height="40" rx="8"/><text class="gt" x="63" y="${TOP + r * RH + 52}">GPU ${r + 1}</text></g>`; });
    if (k === 4) f += `<path class="ln tp" d="M${BX - 12} ${TOP + 20}V${OUT - 6}"/>`;
    fx.innerHTML = f;
    Scene.hits(fx, key => { sel = +key; overlay(at); who(); });
  }
  function who() {
    const row = P[sel].join(', ');
    info.innerHTML = at === 0
      ? `<p><b>Output value ${sel + 1}</b> is y times column ${sel + 1} of B: <bdi>${y.map((v, r) => `${v}·${B[r][sel]}`).join(' + ')} = <b>${z[sel]}</b></bdi></p>`
      : at === 1 ? `<p><b>Row ${sel + 1}:</b> the value ${y[sel]} multiplies the whole row (${B[sel].join(', ')}). It adds (${row}) to the output.</p>`
      : `<p><b>GPU ${sel + 1}</b></p><div data-axis="tp"><b>Holds</b><span>1 value of y, 1 row of B</span><span>The value ${y[sel]} and the weights ${B[sel].join(', ')}.</span></div>${at > 2 ? `<div data-axis="tp"><b>Computes</b><span>${n} partial results</span><span>${row}. The real output is ${z.join(', ')}, so none of them is finished.</span></div>` : ''}${at > 3 ? `<div data-axis="tp"><b>All-reduce</b><span>with the other ${n - 1} GPU${n > 2 ? 's' : ''}</span><span>After it, GPU ${sel + 1} holds the real output: ${z.join(', ')}.</span></div>` : ''}`;
    if (at > 2) { const b = M('button', 'main', `Continue with GPU ${sel + 1} on two servers`); b.type = 'button'; b.onclick = () => follow(sel); info.append(b); }
  }
  function draw(k) {
    at = k; move.go(layout(k)); overlay(k); who();
    eq.innerHTML = `<bdi dir="ltr">${['z = y · B', 'z = ' + all.map(r => `y${sub(r)}·row${sub(r)}`).join(' + '), 'GPU i holds y<sub>i</sub> and row<sub>i</sub>', 'GPU i computes y<sub>i</sub>·row<sub>i</sub>', `${P.map(r => r[0]).join(' + ')} = <b style="color:var(--tp)">${z[0]}</b>`][k]}</bdi>`;
    say.innerHTML = [
      '<b>The original, on one GPU.</b> This is the usual way: y is a row. The row times a column of B gives one value of z. Click a column to see its sum.',
      `<b>The same product, column times row.</b> y is still a row. We only draw it from top to bottom, so that each value stands next to its row of B. This is not row times row: <b>one number</b> of y multiplies a row of B. Each value of y multiplies one full row of B, and we add the ${WORD[n]} rows. The output is the same.`,
      '<b style="color:var(--tp)">Split B by rows.</b> Each GPU gets one row of B and the one value of y that belongs to it. y is already split like this: the matrix before B, called A, is split by columns, so each GPU made its own part of y.',
      `<b style="color:var(--tp)">Every GPU multiplies alone.</b> Each GPU gets a number for <b>all ${WORD[n]}</b> places in the output. But every number is only one part of the sum. The next simulator starts from this picture, with the same numbers.`,
      '<b style="color:var(--tp)">Add, column by column.</b> The parts of each column are added, and only now we have the real output. This adding, between GPUs, is the <b>all-reduce</b>. The next simulator shows how it runs on real GPUs.'][k];
    const g = k > 1;
    facts.innerHTML = `<div><b>${g ? n : n * n} of ${n * n}</b><span>weights of B on each GPU</span></div><div><b>${n} of ${n}</b><span>output places that ${g ? 'each' : 'the'} GPU computes</span></div><div><b>${k === 2 || k === 3 ? 0 : n} of ${n}</b><span>finished values</span></div>`;
  }
  const pick = M('div'); pick.dataset.axis = 'tp'; ctl.append(pick);
  const paintT = api.choice(pick, { legend: 'GPUs in each server (t)', value: t, options: [{ v: 2, t: '2, as in Figure 9' }, { v: 4, t: '4' }], onChange: v => { setT(v); onT?.(v); } });
  function setT(v) { if (v === t) return; t = v; paintT(t); build(); at = -1; pl.go(pl.at); }
  build();
  pl = api.player(ph, { count: 5, draw, ms: 5200 });
  return { setT, stop: () => { pl.stop(); move.stop(); } };
};
