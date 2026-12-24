// אחראי: Claude. בלוק טרנספורמר שלם, תמונה אחרי תמונה, בסגנון של צעד 5: סצנה אחת, חלקים שזזים, ולחיצה על מספר מראה מאיפה הוא בא.
// הפריסה של כל כפל: המשקולות למעלה, הקלט משמאל, והתוצאה בפינה. כל תוצאה יושבת בשורה שלה ובעמודה שלה.
window.Views = window.Views || {};
Views.block = function (el, api) {
  const M = api.make, B = Block, C = 46, RH = 44, WH = 30;
  const G = { s: 2048, h: 12288, heads: 96, layers: 96 }, num = v => v.toLocaleString('en-US'), mil = v => v >= 1e9 ? (v / 1e9).toFixed(1) + ' billion' : Math.round(v / 1e6) + ' million';
  const n = v => String(+v.toFixed(2)).replace(/^-0$/, '0').replace('-', '−'), p = v => n(v)[0] === '−' ? `(${n(v)})` : n(v), sub = (a, b) => `${a}<sub>${b}</sub>`, pct = v => Math.round(v * 100) + '%';
  let R = B.run(), W = [...B.WORDS], sweep = -1, timer = 0;
  let sel = { box: '', r: 2, c: 1 }, head = 0, at = -1, last = {}, pl, pic;
  const sim = M('section', 'sim blk', '<h3>Try it: one transformer block, from start to end</h3><p class="note">Three words go in. Each word is a row of 4 numbers. The weights are small numbers that we picked. Everything else is computed from them. Values and percentages are rounded for display; the calculations use the full precision.</p>');
  const bar = M('div', 'bar2'), map = M('div', 'net map'), say = M('p', 'say'), ph = M('div'), ctl = M('div', 'ctl'), net = M('div', 'net'), eq = M('div', 'why'), facts = M('div', 'facts'), big = M('p', 'big-eq'), trip = M('div', 'trip');
  const key = M('p', 'lgd', '<span><i class="k-act"></i>Data: the numbers of our three words</span><span><i class="k-wt"></i>Weights: learned in training, the same for every word</span>');
  say.setAttribute('aria-live', 'polite'); eq.setAttribute('aria-live', 'polite'); bar.append(ph, ctl); sim.append(map, say, bar, big, net, eq, key, facts, trip); el.append(sim);

  // קופסה = מטריצה בסצנה. id קבוע בין תמונות, כדי שהיא תזוז ולא תקפוץ. from: מאיפה היא מגיעה בפעם הראשונה
  const box = (id, V, x, y, o = {}) => ({ id, V, x, y, cw: C, ch: RH, kind: 'act', name: id, ...o });
  const wt = (id, V, x, y, o = {}) => box(id, V, x, y, { kind: 'wt', ch: WH, ...o });
  const res = (id, V, x, y, from, o = {}) => box(id, V, x, y, { from, hit: true, ...o });
  // שורה כפול עמודה: הסכום המלא. איברים שהמשקולת שלהם 0 לא נכתבים
  const dot = (a, b) => { const t = a.map((v, i) => [v, b[i]]).filter(q => q[1] !== 0); return t.length ? t.map(q => `${p(q[0])}×${p(q[1])}`).join(' + ') : '0'; };
  const col = (V, c) => V.map(r => r[c]);
  const word = r => `<b>${W[r]}</b>`;
  const mulWhy = (a, w, V, aN, wN, rN) => (r, c) => ({ hl: [[a, r, null], [w, null, c]], html: `Row ${word(r)} of ${aN} × column ${c + 1} of ${wN} = one number of ${rN}`, sum: `${dot(R[a][r], col(B[w], c))} ≈ <b>${n(V[r][c])}</b>` });
  const normWhy = (a, V) => (r, c) => { const q = B.stats(R[a][r]); return { hl: [[a, r, null]], html: `Row ${word(r)}: the mean is ${n(q.mean)} and the standard deviation is ${n(q.std)}`, sum: `(${n(R[a][r][c])} − ${p(q.mean)}) ÷ ${n(q.std)} ≈ <b>${n(V[r][c])}</b>` }; };
  const addWhy = (a, b, V) => (r, c) => ({ hl: [[a, r, c], [b, r, c]], html: `The same cell in both tables, for the word ${word(r)}`, sum: `${n(R[a][r][c])} + ${p(R[b][r][c])} ≈ <b>${n(V[r][c])}</b>` });
  const op = (x, y, t, k = 'op') => `<text class="${k}" x="${x}" y="${y}">${t}</text>`;
  const h = G.h, d = h / G.heads;

  // המילים בשורה, וקשת לכל מילה שממנה המילה הנבחרת לוקחת. עובי הקשת הוא האחוז
  const arcs = () => { const X = i => 300 + i * 150, q = R.heads[head].P[sel.r]; let o = ''; q.forEach((v, i) => { if (i > sel.r) return; const a = X(i), b = X(sel.r), w = (2 + v * 22).toFixed(1); o += i === sel.r ? `<path class="arc" stroke-width="${w}" d="M${b - 14} 352C${b - 46} 290 ${b + 46} 290 ${b + 14} 352"/>` : `<path class="arc" stroke-width="${w}" d="M${a} 352C${a} ${330 - (sel.r - i) * 34} ${b - 22} ${330 - (sel.r - i) * 34} ${b - 22} 352"/>`; }); W.forEach((t, i) => { o += `<text class="aw ${i === sel.r ? 'on' : i > sel.r ? 'no' : ''}" x="${X(i)}" y="376">${t}</text><text class="op" x="${X(i)}" y="396">${i > sel.r ? 'hidden' : pct(q[i])}</text>`; }); return o; };
  const pics = [
    { st: 0, eq: 'X → <b>one block</b> → X of the next block', say: '<b>One block.</b> A table goes in: one row for each word. The block changes the numbers, and a table of the <b>same shape</b> comes out. Inside there are two parts: attention, and then the MLP. Press Next, or click a part in the map above.',
      vh: 300, boxes: () => [box('X', R.X, 60, 100, { name: 'X, the input', words: 1 }), res('out', R.out, 690, 100, 'X', { name: 'the output', hit: false })],
      extra: `<rect class="frame" x="290" y="50" width="360" height="222" rx="14"/><rect class="part" x="312" y="78" width="150" height="172" rx="10"/><rect class="part" x="478" y="78" width="150" height="172" rx="10"/>${op(387, 140, 'Attention', 'hd')}${op(387, 168, 'the words')}${op(387, 188, 'exchange')}${op(387, 208, 'information')}${op(553, 140, 'MLP', 'hd')}${op(553, 168, 'each word')}${op(553, 188, 'is processed')}${op(553, 208, 'alone')}<path class="arr" d="M250 166H284"/><path class="arr" d="M652 166H684"/>`,
      facts: [['3 × 4', 'the table here: 3 words, 4 numbers each'], [`${num(G.s)} × ${num(h)}`, 'the table in GPT-3: words × numbers for each word (h)'], [mil(B.weights(h).total), 'weights in one block of GPT-3']] },
    { st: 1, eq: '(X − mean) ÷ standard deviation', say: '<b>Normalization.</b> First, bring every row to the same scale: subtract the mean of the row and divide by its standard deviation. This keeps the numbers in a comfortable range, so that training stays stable. Each word is handled alone.',
      vh: 230, boxes: () => [box('X', R.X, 150, 54, { name: 'X', words: 1 }), res('N1', R.N1, 560, 54, 'X', { name: 'X after normalization', why: normWhy('X', R.N1) })],
      extra: op(447, 108, '− mean') + op(447, 134, '÷ standard deviation', 'op') + '<path class="arr" d="M346 154H548"/>',
      facts: [['3 × 4', 'the shape does not change'], ['No', 'exchange between words'], ['Almost none', 'weights: a scale and a shift for each column, which we leave out here']] },
    { st: 2, eq: 'X × W<sub>Q</sub> = Q &nbsp; X × W<sub>K</sub> = K &nbsp; X × W<sub>V</sub> = V', say: `<b>Three questions about every word.</b> The same input is multiplied by three weight matrices. ${sub('W', 'Q')} gives the query: what am I looking for? ${sub('W', 'K')} gives the key: what do I offer? ${sub('W', 'V')} gives the value: what do I pass on? Click any result to see its row and its column.`,
      sweep: 1, vh: 368, boxes: () => [box('N1', R.N1, 56, 210, { name: 'normalized X', words: 1 }), ...['Q', 'K', 'V'].flatMap((q, i) => [wt('W' + q, B['W' + q], 282 + i * 208, 50, { name: sub('W', q), top: 1 }), res(q, R[q], 282 + i * 208, 210, 'N1', { name: `${q}, ${['query', 'key', 'value'][i]}`, why: mulWhy('N1', 'W' + q, R[q], 'normalized X', sub('W', q), q) })])],
      facts: [[`3 × (4 × 4)`, 'weights here: three matrices'], [mil(3 * h * h), `weights in GPT-3: three matrices of ${num(h)} × ${num(h)}`], ['No', 'exchange between words yet. Each row is multiplied alone']] },
    { st: 3, eq: 'Q = [Q<sub>1</sub>, Q<sub>2</sub>] &nbsp; K = [K<sub>1</sub>, K<sub>2</sub>] &nbsp; V = [V<sub>1</sub>, V<sub>2</sub>]', say: '<b>Cut into heads.</b> The columns of Q, K and V are divided into groups. Each group is one <b>head</b>. Every head does its own attention and can look for something different. The heads do not depend on each other.',
      vh: 392, boxes: () => [0, 1].flatMap(k => ['q', 'k', 'v'].map((q, i) => box(q + k, R.heads[k][q], 230 + i * 210, 28 + k * 192, { from: q.toUpperCase(), fdx: k * 2 * C, name: `${q.toUpperCase()} of head ${k + 1}`, words: i === 0, ptr: k }))),
      extra: [0, 1].map(k => `<rect class="frame" x="24" y="${6 + k * 192}" width="850" height="186" rx="12"/>${op(92, 92 + k * 192, `Head ${k + 1}`, 'hd')}${op(92, 116 + k * 192, `columns ${k * 2 + 1}–${k * 2 + 2}`)}`).join(''),
      facts: [['2', 'heads here, with 2 columns each'], [G.heads, `heads in GPT-3, with ${d} columns each`], ['0', 'weights: this step only divides the columns']] },
    { st: 3, head: 1, eq: 'Q × K<sup>T</sup> ÷ √2 = scores', say: () => `<b>Head ${head + 1}: who looks at whom?</b> Each query is multiplied by each key. A high score means that the two words fit. The scores are divided by √${B.D}, so that they do not grow too much. Every word sees only itself and the words before it, because the model must guess the next word.`,
      sweep: 1, vh: 330, boxes: () => { const o = R.heads[head]; return [box('q' + head, o.q, 290, 170, { name: 'queries', words: 1 }), box('kT', o.kT, 420, 52, { from: 'k' + head, cw: 70, name: 'keys, turned on their side', top: 1, heads: 1 }), res('S', o.scores, 420, 170, 'q' + head, { cw: 70, name: 'scores', mask: 1, why: (r, c) => c > r ? { hl: [['q' + head, r, null], ['kT', null, c]], html: `${word(c)} comes after ${word(r)}`, sum: 'So this score is hidden. It gets 0% in the next picture.' } : { hl: [['q' + head, r, null], ['kT', null, c]], html: `Query of ${word(r)} × key of ${word(c)}`, sum: `(${o.q[r].map((v, i) => `${p(v)}×${p(o.k[c][i])}`).join(' + ')}) ÷ √${B.D} ≈ <b>${n(o.scores[r][c])}</b>` } })]; },
      facts: [['3 × 3', 'scores: every word with every word'], [`${num(G.s)} × ${num(G.s)}`, 'scores in every head of GPT-3'], ['Yes', 'here the words meet each other. No weights are used']] },
    { st: 3, head: 1, eq: 'softmax(scores) = shares', say: () => { const o = R.heads[head].P[2]; return `<b>Head ${head + 1}: from scores to percentages.</b> Softmax turns each row into shares that add up to 100% before rounding. In this head the word <b>sat</b> takes ${pct(o[0])} from “${W[0]}”, ${pct(o[1])} from “${W[1]}” and ${pct(o[2])} from itself. Switch to the other head and compare.`; },
      vh: 400, boxes: () => { const o = R.heads[head]; return [box('S', o.scores, 130, 74, { cw: 70, name: 'scores', words: 1, mask: 1, heads: 1 }), res('P', o.P, 570, 74, 'S', { cw: 70, name: 'shares', pct: 1, heads: 1, words: 1, why: (r, c) => c > r ? { hl: [['S', r, null]], html: `${word(c)} comes after ${word(r)}`, sum: 'Hidden, so its share is <b>0%</b>.' } : { hl: [['S', r, null]], html: `How much does ${word(r)} take from ${word(c)}?`, sum: `e<sup>${n(o.scores[r][c])}</sup> ÷ (${o.scores[r].slice(0, r + 1).map(v => `e<sup>${n(v)}</sup>`).join(' + ')}) ≈ <b>${pct(o.P[r][c])}</b>` } })]; },
      extra: () => arcs() + op(430, 122, 'softmax', 'hd') + op(430, 146, 'for each row') + '<path class="arr" d="M352 162H506"/>',
      facts: [['100%', 'is the sum of every row'], ['0', 'weights: only a formula'], ['0%', 'for words that come later']] },
    { st: 3, head: 1, eq: 'shares × V = output of the head', say: () => `<b>Head ${head + 1}: collect the values.</b> Each word takes a weighted average of the values, by its shares. This is the moment when information moves between words: the new row of <b>sat</b> contains part of “${W[0]}” and part of “${W[1]}”.`,
      sweep: 1, vh: 378, boxes: () => { const o = R.heads[head]; return [box('P', o.P, 250, 214, { cw: 70, name: 'shares', pct: 1, words: 1 }), box('v' + head, o.v, 500, 50, { name: 'values', words: 1, top: 1 }), res('o' + head, o.out, 500, 214, 'P', { name: `output of head ${head + 1}`, why: (r, c) => ({ hl: [['P', r, null], ['v' + head, null, c]], html: `Shares of ${word(r)} × column ${c + 1} of the values`, sum: `${o.P[r].slice(0, r + 1).map((v, i) => `${pct(v)}×${p(o.v[i][c])}`).join(' + ')} ≈ <b>${n(o.out[r][c])}</b>` }) })]; },
      facts: [['Yes', 'words exchange information here, and only here'], ['Data × data', 'both tables come from the words'], ['0', 'weights in this multiplication']] },
    { st: 4, eq: '[head 1, head 2] × W<sub>O</sub>', say: `<b>Join the heads.</b> The outputs of all heads are placed side by side, so the row is full again. Then the <b>output matrix</b> ${sub('W', 'O')} mixes them. Without it, the findings of the heads would stay separate.`,
      sweep: 1, vh: 368, boxes: () => [box('o0', R.heads[0].out, 230, 210, { name: 'head 1', words: 1 }), box('o1', R.heads[1].out, 230 + 2 * C, 210, { name: 'head 2' }), wt('WO', B.WO, 480, 50, { name: `${sub('W', 'O')}, output matrix`, top: 1 }), res('att', R.att, 480, 210, 'o0', { name: 'output of attention', why: (r, c) => ({ hl: [['o0', r, null], ['o1', r, null], ['WO', null, c]], html: `Row ${word(r)} from both heads × column ${c + 1} of ${sub('W', 'O')}`, sum: `${dot(R.joined[r], col(B.WO, c))} ≈ <b>${n(R.att[r][c])}</b>` }) })],
      facts: [['4 × 4', 'weights here'], [mil(h * h), `weights in GPT-3: ${num(h)} × ${num(h)}`], ['No', 'exchange between words: only between the heads of one word']] },
    { st: 5, eq: 'X + attention', say: '<b>Add the input back.</b> The original X took a path around attention, and now it is added to the result. So attention does not replace the word. It adds something to it. This path is called a <b>residual connection</b>, and it also helps the gradients in a deep model.',
      vh: 230, boxes: () => [box('X', R.X, 70, 54, { name: 'X, from the path around', words: 1, y0: -120 }), box('att', R.att, 320, 54, { name: 'output of attention' }), res('X2', R.X2, 590, 54, 'att', { name: 'after attention', why: addWhy('X', 'att', R.X2) })],
      extra: op(287, 128, '+', 'sg') + op(547, 128, '=', 'sg'),
      facts: [['3 × 4', 'this works because the shapes are equal'], ['0', 'weights'], ['Half way', 'the attention part ends here']] },
    { st: 6, eq: '(X − mean) ÷ standard deviation', say: '<b>Normalization again.</b> The MLP part starts the same way: every row is brought to the same scale.',
      vh: 230, boxes: () => [box('X2', R.X2, 150, 54, { name: 'after attention', words: 1 }), res('N2', R.N2, 560, 54, 'X2', { name: 'after normalization', why: normWhy('X2', R.N2) })],
      extra: op(447, 108, '− mean') + op(447, 134, '÷ standard deviation') + '<path class="arr" d="M346 154H548"/>',
      facts: [['3 × 4', 'the shape does not change'], ['No', 'exchange between words'], ['Almost none', 'weights: a scale and a shift for each column, which we leave out here']] },
    { st: 7, eq: 'X × A', say: '<b>Matrix A makes every row 4 times longer.</b> Each word had 4 numbers, and now it has 16. The wide row gives the model room to detect many patterns. Look: every column of A creates exactly one column of the result.',
      sweep: 1, vh: 368, vw: 960, boxes: () => [box('N2', R.N2, 50, 210, { cw: 45, name: 'after normalization', words: 1 }), wt('A', B.A, 250, 50, { cw: 43, name: 'A: 4 × 16', top: 1 }), res('XA', R.XA, 250, 210, 'N2', { cw: 43, name: 'XA: 16 numbers for each word', why: mulWhy('N2', 'A', R.XA, 'the normalized table', 'A', 'XA') })],
      facts: [['4 × 16', 'weights here'], [mil(4 * h * h), `weights in GPT-3: ${num(h)} × ${num(4 * h)}`], ['No', 'exchange between words. Each row is multiplied alone']] },
    { st: 8, eq: 'Y = GeLU(XA)', say: '<b>GeLU, in the middle.</b> Every number passes alone through a curve. Large positive numbers stay almost the same, and large negative numbers become almost 0. Without this curve, A and B together would be just one matrix.',
      vh: 392, vw: 960, boxes: () => [box('XA', R.XA, 250, 44, { cw: 43, name: 'XA', words: 1 }), res('Y', R.Y, 250, 226, 'XA', { cw: 43, name: 'Y = GeLU(XA)', words: 1, why: (r, c) => ({ hl: [['XA', r, c]], html: `One number of ${word(r)}, through the curve`, sum: `GeLU(${n(R.XA[r][c])}) ≈ <b>${n(R.Y[r][c])}</b>` }) })],
      extra: () => { const X = v => 100 + v * 19, Y = v => 236 - v * 19, u = R.XA[sel.r][sel.c]; let c = ''; for (let v = -4.4; v <= 4.4; v += .2) c += `${c ? 'L' : 'M'}${X(v).toFixed(1)} ${Y(B.gelu(v)).toFixed(1)}`; return `<path class="ax" d="M14 236H190M100 146V262"/><path class="crv" d="${c}"/><circle class="pt" cx="${X(u)}" cy="${Y(B.gelu(u))}" r="7"/>${op(100, 134, 'GeLU', 'hd')}`; },
      facts: [['3 × 16', 'the shape does not change'], ['0', 'weights: only a curve'], ['Not linear', 'the GeLU of a sum is not the sum of the GeLUs']] },
    { st: 9, eq: 'Z = Y × B', say: '<b>Matrix B brings every row back to 4 numbers.</b> Every column of Y meets exactly one row of B. The result has the shape of the input again, so it can be added to it.',
      sweep: 1, vh: 548, vw: 960, boxes: () => [box('Y', R.Y, 54, 386, { cw: 41, name: 'Y', words: 1 }), wt('B', B.B, 742, 44, { ch: 20, name: 'B: 16 × 4', top: 1 }), res('Z', R.Z, 742, 386, 'Y', { name: 'Z', why: mulWhy('Y', 'B', R.Z, 'Y', 'B', 'Z') })],
      facts: [['16 × 4', 'weights here'], [mil(4 * h * h), `weights in GPT-3: ${num(4 * h)} × ${num(h)}`], ['No', 'exchange between words']] },
    { st: 10, eq: 'output = the middle table + Z', say: '<b>Add again.</b> The table from the middle of the block took a path around the MLP. Now it is added to Z. This is the output of the block.',
      vh: 230, boxes: () => [box('X2', R.X2, 70, 54, { name: 'from the path around', words: 1, y0: -120 }), box('Z', R.Z, 320, 54, { name: 'Z, output of the MLP' }), res('out', R.out, 590, 54, 'Z', { name: 'output of the block', why: addWhy('X2', 'Z', R.out) })],
      extra: op(287, 128, '+', 'sg') + op(547, 128, '=', 'sg'),
      facts: [['3 × 4', 'the same shape as the input'], ['0', 'weights'], ['Done', 'the MLP part ends here']] },
    { st: 11, eq: 'X → block 1 → block 2 → … → block 96', say: `<b>The same again.</b> The output is the input X of the next block. The next block has the same structure, with its own weights. GPT-3 has ${G.layers} blocks, one after the other. <b>Try it:</b> change the second word. The rows of the second and third word change. The row of “The” does not, because no word sees what comes after it.`,
      vh: 300, boxes: () => [box('out', R.out, 60, 100, { name: 'X of block 2', words: 1 })],
      extra: [2, 3, 4].map((k, i) => `<rect class="frame" x="${292 + i * 138}" y="68" width="118" height="190" rx="12"/>${op(351 + i * 138, 98, 'Block ' + k, 'hd')}<rect class="part" x="${304 + i * 138}" y="114" width="94" height="60" rx="8"/><rect class="part" x="${304 + i * 138}" y="184" width="94" height="60" rx="8"/>${op(351 + i * 138, 149, 'Attention')}${op(351 + i * 138, 219, 'MLP')}<path class="arr" d="M${i ? 272 + i * 138 : 250} 163H${288 + i * 138}"/>`).join('') + op(728, 170, '…', 'sg') + `<rect class="frame" x="762" y="68" width="118" height="190" rx="12"/>${op(821, 160, 'Block ' + G.layers, 'hd')}`,
      facts: [[mil(B.weights(h).attention), `weights of attention in one block of GPT-3: ${sub('W', 'Q')}, ${sub('W', 'K')}, ${sub('W', 'V')} and ${sub('W', 'O')}`], [mil(B.weights(h).mlp), 'weights of the MLP in one block: A and B'], [mil(B.weights(h).total * G.layers), `in ${G.layers} blocks. GPT-3 has about 175 billion weights in total, so almost all of them are in these six matrices`]] },
  ];

  // המפה: כל התחנות, שני העוקפים, ומיקום נוכחי. לחיצה על תחנה קופצת אליה
  const ST = [['X', 48], ['Norm', 58], ['W<tspan class="sb" dy="4">Q</tspan><tspan dy="-4"> W</tspan><tspan class="sb" dy="4">K</tspan><tspan dy="-4"> W</tspan><tspan class="sb" dy="4">V</tspan>', 112, 'W Q, W K and W V'], ['Heads', 66, 'Attention in heads'], ['W<tspan class="sb" dy="4">O</tspan>', 52, 'Output matrix W O'], ['+', 44, 'Add the input back'], ['Norm', 58], ['A', 60, 'Matrix A'], ['GeLU', 60], ['B', 52, 'Matrix B'], ['+', 44, 'Add again'], ['Next', 54, 'Next block']];
  const gap = 17, xs = []; let mx = 8; ST.forEach(s => { xs.push(mx); mx += s[1] + gap; });
  const mid = i => xs[i] + ST[i][1] / 2, first = i => pics.findIndex(q => q.st === i), by = (a, b) => `<path class="arr" d="M${xs[a] + ST[a][1] + gap / 2 - 3} 82V46a10 10 0 0 1 10 -10H${mid(b) - 10}a10 10 0 0 1 10 10V56"/>`;
  function drawMap(st) {
    const group = (a, b, t) => `<rect class="frame ${st >= a && st <= b ? 'on' : ''}" x="${xs[a] - 6}" y="24" width="${xs[b] + ST[b][1] - xs[a] + 12}" height="92" rx="12"/><text class="hd" x="${(xs[a] + xs[b] + ST[b][1]) / 2}" y="16">${t}</text>`;
    map.innerHTML = `<svg viewBox="0 0 ${mx - gap + 8} 122" role="group" aria-label="Map of the block"><defs><marker id="bk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--mut)"/></marker></defs>${group(1, 5, 'Attention part')}${group(6, 10, 'MLP part')}${by(0, 5)}${by(5, 10)}${ST.map((s, i) => `${i ? `<path class="wire2 ${i <= st ? 'flow' : ''}" d="M${xs[i] - gap} 82H${xs[i]}"/>` : ''}<g class="stn ${i === st ? 'on' : ''} ${[2, 4, 7, 9].includes(i) ? 'w' : ''}" data-i="${i}" tabindex="0" role="button" aria-label="${s[2] || s[0]}" ${i === st ? 'aria-current="step"' : ''}><rect x="${xs[i]}" y="60" width="${s[1]}" height="46" rx="${s[0] === '+' ? 22 : 9}"/><text x="${mid(i)}" y="88">${s[0]}</text></g>`).join('')}</svg>`;
    map.querySelectorAll('.stn').forEach(g => { const f = () => pl.go(first(+g.dataset.i)); g.onclick = f; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); map.querySelector(`[data-i="${g.dataset.i}"]`).focus(); } }; });
    const k = map.scrollWidth / (mx + 8); if (map.scrollWidth > map.clientWidth) map.scrollLeft = mid(st) * k - map.clientWidth / 2;
  }

  const boxSvg = (b, why, active) => {
    const rows = b.V.length, cols = b.V[0].length, w = cols * b.cw, hh = rows * b.ch, small = b.cw < 46 || b.ch < 26, hl = (why?.hl || []).filter(q => q[0] === b.id), on = (r, c) => active ? r === sel.r && c === (sweep < 0 ? sel.c : sweep) : hl.some(q => (q[1] === null || q[1] === r) && (q[2] === null || q[2] === c));
    let o = '';
    b.V.forEach((row, r) => row.forEach((v, c) => {
      if (b.hit && sweep >= 0 && c > sweep) { o += `<rect class="slot" x="${c * b.cw + 2}" y="${r * b.ch + 2}" width="${b.cw - 4}" height="${b.ch - 4}" rx="5"/>`; return; }
      const off = b.mask && c > r, x = c * b.cw, y = r * b.ch, lit = on(r, c), tab = b.hit && r === sel.r && c === B.focusColumn(sel.c, cols, sweep);
      o += `<g class="c ${lit ? 'lit' : ''} ${b.kind === 'act' && r === sel.r ? 'row' : ''}" ${b.hit ? `data-r="${r}" data-c="${c}" ${tab ? 'tabindex="0" role="button"' : ''} aria-label="${W[r]}, column ${c + 1}: ${off ? 'hidden' : b.pct ? pct(v) : n(v)}. Use the arrow keys to move"` : ''}><rect x="${x + 1}" y="${y + 1}" width="${b.cw - 2}" height="${b.ch - 2}" rx="${b.ch < 26 ? 3 : 6}"/>${b.pct && !lit ? `<rect class="fill" x="${x + 1}" y="${y + 1}" width="${((b.cw - 2) * v).toFixed(1)}" height="${b.ch - 2}" rx="6"/>` : ''}<text class="${small ? 's' : ''}" x="${x + b.cw / 2}" y="${y + b.ch / 2 + (small ? 5 : 6)}">${off ? '×' : b.pct ? pct(v) : n(v)}</text></g>`;
    }));
    hl.forEach(q => { const r = q[1], c = q[2]; o += `<rect class="fr" x="${(c ?? 0) * b.cw}" y="${(r ?? 0) * b.ch}" width="${c === null ? w : b.cw}" height="${r === null ? hh : b.ch}" rx="6"/>`; });
    if (b.words) W.forEach((t, r) => { o += `<text class="wd ${r === sel.r ? 'on' : ''}" x="-8" y="${r * b.ch + b.ch / 2 + 5}">${t}</text>`; });
    if (b.heads) W.forEach((t, c) => { o += `<text class="ch" x="${(c + .5) * b.cw}" y="-8">${t}</text>`; });
    const name = b.name.replace(/<sub>(.*?)<\/sub>/g, '<tspan class="sb" dy="4">$1</tspan><tspan dy="-4">​</tspan>');
    return `<text class="nm" x="${w / 2}" y="${b.top || b.heads ? (b.heads ? -28 : -12) : hh + 22}">${name}</text>${o}`;
  };

  // קווים זורמים: מהשורה ומהעמודה אל התא שבו הן נפגשות. מצוירים מתחת למטריצות, ולכן נראים רק ברווחים
  function wires(boxes, act, why) {
    if (!pic.sweep || !act) return '';
    const c = sweep < 0 ? sel.c : sweep, y = act.y + (sel.r + .5) * act.ch, x = act.x + (c + .5) * act.cw, up = boxes.find(b => why.hl.some(q => q[0] === b.id && q[1] === null)), left = boxes.filter(b => why.hl.some(q => q[0] === b.id && q[2] === null)).pop();
    return (left ? `<path class="flow" d="M${left.x + left.V[0].length * left.cw} ${y}H${act.x + c * act.cw}"/>` : '') + (up ? `<path class="flow" d="M${x} ${up.y + up.V.length * up.ch}V${act.y + sel.r * act.ch}"/>` : '');
  }
  const halt = () => { clearTimeout(timer); timer = 0; sweep = -1; eq.setAttribute('aria-live', 'polite'); };
  // הכפל נבנה עמודה אחרי עמודה. כל לחיצה עוצרת ומראה את התוצאה המלאה
  function run() {
    const n = Math.max(...pic.boxes().filter(b => b.hit).map(b => b.V[0].length)), ms = n > 6 ? 260 : 620; eq.setAttribute('aria-live', 'off'); sweep = 0;
    const tick = () => { sweep++; if (sweep >= n) { halt(); scene(false); } else { scene(false); timer = setTimeout(tick, ms); } };
    timer = setTimeout(tick, 1300);
  }
  // המסע של המילה: מה קרה לשורה שלה בכל תחנה עד עכשיו. לחיצה חוזרת לתחנה
  function journey() {
    const w = sel.r, row = V => V[w].map(n).join(' &nbsp; '), T = [
      [0, 'Input X', row(R.X), 'the numbers that enter the block'], [1, 'Normalized', row(R.N1), 'mean 0, the same scale for every word'],
      [2, 'Q, K, V', `Q: ${row(R.Q)}<br>K: ${row(R.K)}<br>V: ${row(R.V)}`, 'three new rows, from three weight matrices'],
      [5, 'Looks at', R.heads.map((h, k) => `Head ${k + 1}: ${h.P[w].slice(0, w + 1).map((v, i) => `${W[i]} ${pct(v)}`).join(', ')}`).join('<br>'), 'the only place where it meets other words'],
      [7, 'Attention output', row(R.att), 'both heads together, after the output matrix'], [8, 'Add', row(R.X2), 'the input is added back'], [9, 'Normalized', row(R.N2), 'the MLP part starts'],
      [10, 'After A', `16 numbers, from ${n(Math.min(...R.XA[w]))} to ${n(Math.max(...R.XA[w]))}`, 'the row is 4 times longer'], [11, 'After GeLU', `16 numbers, from ${n(Math.min(...R.Y[w]))} to ${n(Math.max(...R.Y[w]))}`, 'the negative numbers are almost gone'],
      [12, 'After B', row(R.Z), 'back to 4 numbers'], [13, 'Output', row(R.out), 'the input of the next block']].filter(q => q[0] <= at);
    trip.innerHTML = `<p>The journey of <b>${W[w]}</b> so far. Click a line to go back to it:</p>${T.map((q, i) => `<button type="button" data-p="${q[0]}" ${i === T.length - 1 ? 'class="now"' : ''}><b>${q[1]}</b><bdi dir="ltr">${q[2]}</bdi><span>${q[3]}</span></button>`).join('')}`;
    trip.querySelectorAll('button').forEach(b => { b.onclick = () => { pl.go(+b.dataset.p); trip.querySelector(`[data-p="${b.dataset.p}"]`)?.focus({ preventScroll: true }); map.scrollIntoView({ block: 'nearest' }); }; });
  }
  function scene(moved) {
    const boxes = pic.boxes(), hits = boxes.filter(b => b.hit && b.why); let act = hits.find(b => b.id === sel.box) || hits[0];
    if (act) { sel.box = act.id; sel.c = Math.min(sel.c, act.V[0].length - 1); }
    const why = act && act.why(sel.r, sweep < 0 ? sel.c : Math.min(sweep, act.V[0].length - 1)), vw = pic.vw || 900, foc = net.contains(document.activeElement);
    net.innerHTML = `<svg viewBox="0 0 ${vw} ${pic.vh}" style="max-width:${vw}px" role="group" aria-label="Picture ${at + 1} of ${pics.length}">${(typeof pic.extra === 'function' ? pic.extra() : pic.extra || '')}${wires(boxes, act, why)}${boxes.map(b => `<g class="bx ${b.kind}" data-b="${b.id}">${boxSvg(b, why, act === b)}</g>`).join('')}</svg>`;
    const now = {}, gs = [...net.querySelectorAll('.bx')], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    boxes.forEach((b, i) => { now[b.id] = b; const g = gs[i], a = pic.sweep && b.hit ? b : last[b.id] || (b.from && (last[b.from] || boxes.find(q => q.id === b.from)));
      if (moved && !still) { const isNew = !last[b.id], x0 = b.y0 !== undefined && isNew ? b.x : a ? a.x + (last[b.id] ? 0 : b.fdx || 0) : b.x, y0 = b.y0 !== undefined && isNew ? b.y0 : a ? a.y : b.y - (b.kind === 'wt' ? 30 : 0); g.style.transition = 'none'; g.style.transform = `translate(${x0}px,${y0}px)`; g.style.opacity = isNew ? 0 : 1; g.getBoundingClientRect(); g.style.transition = ''; if (b.hit && !pic.sweep) g.style.transitionDelay = '.45s'; }
      g.style.transform = `translate(${b.x}px,${b.y}px)`; g.style.opacity = 1; });
    last = now;
    eq.hidden = !why; if (why) eq.innerHTML = `<p>${why.html}</p><p class="sum"><bdi dir="ltr">${/[.%√]|<sup>/.test(why.sum) ? why.sum : why.sum.replace('≈', '=')}</bdi></p>`;
    net.querySelectorAll('.bx [data-r]').forEach(g => {
      const id = g.closest('.bx').dataset.b, b = now[id], go = (r, c) => { sel = { box: id, r: Math.max(0, Math.min(b.V.length - 1, r)), c: Math.max(0, Math.min(b.V[0].length - 1, c)) }; halt(); paintWord(sel.r); scene(false); journey(); };
      if (!b.why) return; g.onclick = () => go(+g.dataset.r, +g.dataset.c);
      g.onkeydown = e => { const m = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowUp: [-1, 0], ArrowDown: [1, 0], Enter: [0, 0], ' ': [0, 0] }[e.key]; if (!m) return; e.preventDefault(); e.stopPropagation(); go(+g.dataset.r + m[0], +g.dataset.c + m[1]); net.querySelector(`[data-b="${id}"] [tabindex]`)?.focus(); };
    });
    if (moved && act && net.scrollWidth > net.clientWidth) { const k = net.scrollWidth / vw; net.scrollLeft = (act.x + (sel.c + .5) * act.cw) * k - net.clientWidth * .7; }
    if (moved && !act) net.scrollLeft = 0;
    if (foc && !net.contains(document.activeElement)) net.querySelector(`[data-b="${sel.box}"] [tabindex]`)?.focus({ preventScroll: true });
  }
  function draw(i) {
    const moved = i !== at; halt(); at = i; pic = pics[i]; drawMap(pic.st); hd.hidden = !pic.head;
    say.innerHTML = typeof pic.say === 'function' ? pic.say() : pic.say;
    facts.innerHTML = pic.facts.map(f => `<div><b>${f[0]}</b><span>${f[1]}</span></div>`).join('');
    big.innerHTML = `<bdi dir="ltr">${pic.eq}</bdi>`;
    if (moved && pic.sweep && !matchMedia('(prefers-reduced-motion: reduce)').matches) run();
    scene(moved); journey();
  }
  const paintWord = api.choice(ctl, { legend: 'Follow a word', value: 2, options: W.map((t, v) => ({ v, t })), onChange: v => { halt(); sel.r = v; scene(false); journey(); } }), wordBtn = ctl.lastChild.querySelectorAll('button')[1];
  api.choice(ctl, { legend: 'Second word', value: 'cat', options: ['cat', 'dog'].map(v => ({ v, t: v })), onChange: v => { W[1] = v; wordBtn.textContent = v; R = B.run(v === 'cat' ? B.X : B.X2ND); last = {}; draw(at); } });
  api.choice(ctl, { legend: 'Head', value: 0, options: [0, 1].map(v => ({ v, t: String(v + 1) })), onChange: v => { head = v; last = {}; draw(at); } });
  const hd = ctl.lastChild;
  pl = api.player(ph, { count: pics.length, draw, ms: 8000 });
  return () => { pl.stop(); halt(); };
};

// שש המטריצות של הבלוק, ואיך TP חותך כל אחת. לצעד של tensor parallelism
Views.blockCut = function (el, api) {
  const M = api.make, h = 12288, U = 56; let t = 2, k = 0;
  const sim = M('section', 'sim blk', '<h3>The whole block, cut</h3><p class="note">These are the six weight matrices of one block, drawn to scale. Each colour is a different GPU. Choose a GPU to see what it holds.</p>'), ctl = M('div', 'ctl'), net = M('div', 'net'), say = M('p', 'say'), facts = M('div', 'facts'), who = M('div');
  say.setAttribute('aria-live', 'polite'); sim.append(ctl, net, say, facts); el.append(sim);
  // [שם, רוחב, גובה, חיתוך לפי עמודות?, x]
  const MS = [['Q', 1, 1, 1, 20], ['K', 1, 1, 1, 92], ['V', 1, 1, 1, 164], ['O', 1, 1, 0, 306], ['A', 4, 1, 1, 468], ['B', 1, 4, 0, 756]];
  function draw() {
    const cy = 150; let o = '<defs><marker id="bc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--mut)"/></marker></defs>';
    const arr = (a, b) => { o += `<path class="arr2" d="M${a} ${cy}H${b}"/>`; };
    arr(226, 300); arr(368, 388); arr(436, 462); arr(698, 750); arr(818, 838);
    o += `<text class="op" x="263" y="${cy - 12}">heads</text><text class="op" x="724" y="${cy - 12}">GeLU</text>`;
    [412, 862].forEach(x => { o += `<circle class="plus" cx="${x}" cy="${cy}" r="22"/><text class="sg" x="${x}" y="${cy + 9}">+</text><text class="op" x="${x}" y="${cy + 44}">add the</text><text class="op" x="${x}" y="${cy + 62}">parts</text>`; });
    MS.forEach(([name, w, hh, cols, x]) => {
      const W = w * U, H = hh * U, y = cy - H / 2;
      for (let g = 0; g < t; g++) o += `<rect class="pc g${g} ${g === k ? 'me' : ''}" data-g="${g}" x="${(cols ? x + g * W / t : x) + 1}" y="${(cols ? y : y + g * H / t) + 1}" width="${(cols ? W / t : W) - 2}" height="${(cols ? H : H / t) - 2}" rx="3"/>`;
      o += `<text class="hd" x="${x + W / 2}" y="${y - 12}">${name.length && 'QKVO'.includes(name) ? `W<tspan class="sb" dy="4">${name}</tspan>` : name}</text><text class="op" x="${x + W / 2}" y="${y + H + 20}">${t === 1 ? '' : cols ? 'columns' : 'rows'}</text>`;
    });
    net.innerHTML = `<svg viewBox="0 0 900 300" style="max-width:900px" role="img" aria-label="Six matrices cut between ${t} GPUs. The query, key and value matrices and A are cut by columns. The output matrix and B are cut by rows.">${o}</svg>`;
    net.querySelectorAll('.pc').forEach(r => { r.onclick = () => { k = +r.dataset.g; build(); }; });
    say.innerHTML = t === 1 ? 'With one GPU there is no cut: it holds all six matrices.' : `<b>GPU ${k + 1}</b> holds part ${k + 1} of every matrix. W<sub>Q</sub>, W<sub>K</sub>, W<sub>V</sub> and A are cut by <b>columns</b>. W<sub>O</sub> and B, which come after them, are cut by <b>rows</b>. So the part that a GPU just computed fits the part that it holds next. The GPUs talk only twice in the forward pass: when they add their parts at the end of attention, and at the end of the MLP.`;
    const total = Block.weights(h).total; facts.innerHTML = `<div><b>${(total / t / 1e6).toFixed(0)} million</b><span>weights of one GPT-3 block on each GPU, out of ${(total / 1e6).toFixed(0)} million</span></div><div><b>1/${t}</b><span>of the heads on each GPU</span></div>`;
  }
  function build() {
    k = Math.min(k, t - 1); who.replaceChildren(); who.hidden = t === 1; api.choice(who, { legend: 'Show GPU', value: k, options: Array.from({ length: t }, (_, v) => ({ v, t: String(v + 1) })), onChange: v => { k = v; draw(); } }); draw();
  }
  api.choice(ctl, { legend: 'Number of GPUs', value: t, options: [1, 2, 4].map(v => ({ v, t: String(v) })), onChange: v => { t = v; build(); } });
  ctl.append(who); build();
};
