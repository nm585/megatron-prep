// אחראי: Claude. בלוק טרנספורמר שלם, תמונה אחרי תמונה, בסגנון של צעד 5: סצנה אחת, חלקים שזזים, ולחיצה על מספר מראה מאיפה הוא בא.
// הפריסה של כל כפל: המשקולות למעלה, הקלט משמאל, והתוצאה בפינה. כל תוצאה יושבת בשורה שלה ובעמודה שלה.
window.Views = window.Views || {};
// heads: 1 הוא הבלוק הרגיל, מהתחלה ועד הסוף. 2 הוא ההמשך: רק מה שמשתנה כשיש כמה ראשים, עם הפיצול במפה
// tp (לפי נבו, 29.12.2026): אותו סימולטור, על שני GPUs. 'att' הוא ה-attention, ראש לכל GPU. 'mlp' הוא A לפי עמודות ו-B לפי שורות. במפה, הענפים הם GPU 1 ו-GPU 2, ול-all-reduce יש תחנה משלו
Views.block = function (el, api, { heads = 1, tp = '' } = {}) {
  if (tp) heads = 2;
  const multi = heads > 1, D = Block.H / heads, M = api.make, B = Block, C = 46, RH = 44, WH = 30;
  const G = { s: 2048, h: 12288, heads: 96, layers: 96 }, num = v => v.toLocaleString('en-US'), mil = v => v >= 1e9 ? (v / 1e9).toFixed(1) + ' billion' : Math.round(v / 1e6) + ' million';
  const n = v => String(+v.toFixed(2)).replace(/^-0$/, '0').replace('-', '−'), p = v => n(v)[0] === '−' ? `(${n(v)})` : n(v), sub = (a, b) => `${a}<sub>${b}</sub>`, pct = v => Math.round(v * 100) + '%';
  let R = B.run(B.X, heads), W = [...B.WORDS], sweep = -1, timer = 0;
  let sel = { box: '', r: 2, c: 1 }, head = 0, at = -1, last = {}, pl, pic;
  const TT = { att: '<h3>Try it: attention on two GPUs</h3><p class="tpnote">This simulator shows <b>tensor parallelism</b> (TP): how attention is split between two GPUs, as in §2.3 and Figure 5b.</p><p class="note">The same words and weights as in the block of step 2. Real models divide the columns of Q, K and V into groups, and each group is a <b>head</b>. Each head does attention alone. This is exactly the cut that TP uses: here there are two heads, head 1 runs on GPU 1, and head 2 runs on GPU 2. Values are rounded for display.</p>', mlp: '<h3>Try it: the MLP on two GPUs</h3><p class="tpnote">This simulator shows <b>tensor parallelism</b> (TP): how the MLP is split between two GPUs, as in §2.3 and Figure 5a.</p><p class="note">It starts where (b) ended: X here is the output of attention. A is cut by columns and B by rows, as in Figure 5a of the paper. Values are rounded for display.</p>' };
  const sim = M('section', 'sim blk', tp ? TT[tp] : multi ? '<h3>Try it: the same block with two heads</h3><p class="note">The same words and the same weights as above. Only the attention part changes, so we look only at it. Values are rounded for display.</p>' : '<h3>Try it: one transformer block, from start to end</h3><p class="note">Three words go in. Each word is a row of 4 numbers. The weights are small numbers that we picked. Everything else is computed from them. Values and percentages are rounded for display; the calculations use the full precision.</p>');
  const bar = M('div', 'bar2'), map = M('div', 'net map'), say = M('p', 'say'), ph = M('div'), ctl = M('div', 'ctl'), net = M('div', 'net'), eq = M('div', 'why'), facts = M('div', 'facts'), big = M('p', 'big-eq'), trip = M('div', 'trip');
  const key = M('p', 'lgd', '<span><i class="k-act"></i>Data: the numbers of our three words</span><span><i class="k-wt"></i>Weights: learned in training, the same for every word</span>');
  say.setAttribute('aria-live', 'polite'); eq.setAttribute('aria-live', 'polite'); bar.append(ph, ctl); sim.append(map, say, bar, big, net, eq, key, facts, trip); el.append(sim);
  // לפי נבו (29.12.2026): כל השלבים על מסלול אחד לרוחב. רואים שני שלבים זה ליד זה, והפעיל הוא הימני. Next או גלילה הצידה מזיזים את החלון
  const strip = M('div', 'strip');
  // לפי נבו (29.12.2026): הציור המסתעף של שני הראשים עבר לשלב TP (Views.headsTP), עם ראש לכל GPU
  // לפי נבו (29.12.2026): גם הבלוק עם ראש אחד על המסלול לרוחב, כמו שני הראשים
  sim.classList.add('wide'); net.replaceWith(strip); strip.before(Views.slideHint(strip, () => Date.now() - auto < 900)); big.hidden = true;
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
  const ht = q => multi ? sub(q, head + 1) : q, H1 = t => tp ? `GPU ${head + 1}, head ${head + 1}: ${t}` : multi ? `Head ${head + 1}: ${t}` : t[0].toUpperCase() + t.slice(1);
  const wide = D * C; // רוחב של שורה אחת בראש אחד
  const all = [
    { k: 'one', eq: 'X → <b>one block</b> → X of the next block', say: '<b>One block.</b> A table goes in: one row for each word. The block changes the numbers, and a table of the <b>same shape</b> comes out. Inside there are two parts: attention, and then the MLP. Press Next, or click a part in the map above.',
      vh: 300, boxes: () => [box('X', R.X, 60, 100, { name: 'X, the input', words: 1 }), res('out', R.out, 690, 100, 'X', { name: 'the output', hit: false })],
      extra: `<rect class="frame" x="290" y="50" width="360" height="222" rx="14"/><rect class="part" x="312" y="78" width="150" height="172" rx="10"/><rect class="part" x="478" y="78" width="150" height="172" rx="10"/>${op(387, 140, 'Attention', 'hd')}${op(387, 168, 'the words')}${op(387, 188, 'exchange')}${op(387, 208, 'information')}${op(553, 140, 'MLP', 'hd')}${op(553, 168, 'each word')}${op(553, 188, 'is processed')}${op(553, 208, 'alone')}<path class="arr" d="M250 166H284"/><path class="arr" d="M652 166H684"/>`,
      facts: [['3 × 4', 'the table here: 3 words, 4 numbers each'], [`${num(G.s)} × ${num(h)}`, 'the table in GPT-3: words × numbers for each word (h)'], [mil(B.weights(h).total), 'weights in one block of GPT-3']] },
    { k: 'norm', eq: '(X − mean) ÷ standard deviation', say: '<b>Normalization.</b> First, bring every row to the same scale: subtract the mean of the row and divide by its standard deviation. This keeps the numbers in a comfortable range, so that training stays stable. Each word is handled alone.',
      vh: 230, boxes: () => [box('X', R.X, 150, 54, { name: 'X', words: 1 }), res('N1', R.N1, 560, 54, 'X', { name: 'X after normalization', why: normWhy('X', R.N1) })],
      extra: op(447, 108, '− mean') + op(447, 134, '÷ standard deviation', 'op') + '<path class="arr" d="M346 154H548"/>',
      facts: [['3 × 4', 'the shape does not change'], ['No', 'exchange between words'], ['Almost none', 'weights: a scale and a shift for each column, which we leave out here']] },
    { k: 'qkv', eq: 'X × W<sub>Q</sub> = Q &nbsp; X × W<sub>K</sub> = K &nbsp; X × W<sub>V</sub> = V', say: multi ? `<b>The start is the same.</b> The same input, the same three matrices, and the same Q, K and V as with one head. In the map above, the path splits into two only after this point.` : `<b>Three questions about every word.</b> The same input is multiplied by three weight matrices. ${sub('W', 'Q')} gives the query: what am I looking for? ${sub('W', 'K')} gives the key: what do I offer? ${sub('W', 'V')} gives the value: what do I pass on? Click any result to see its row and its column.`,
      sweep: 1, vh: 368, boxes: () => [box('N1', R.N1, 56, 210, { name: 'normalized X', words: 1 }), ...['Q', 'K', 'V'].flatMap((q, i) => [wt('W' + q, B['W' + q], 282 + i * 208, 50, { name: sub('W', q), top: 1 }), res(q, R[q], 282 + i * 208, 210, 'N1', { name: `${q}, ${['query', 'key', 'value'][i]}`, why: mulWhy('N1', 'W' + q, R[q], 'normalized X', sub('W', q), q) })])],
      facts: [[`3 × (4 × 4)`, 'weights here: three matrices'], [mil(3 * h * h), `weights in GPT-3: three matrices of ${num(h)} × ${num(h)}`], ['No', 'exchange between words yet. Each row is multiplied alone']] },
    { k: 'split', eq: 'Q = [Q<sub>1</sub>, Q<sub>2</sub>] &nbsp; K = [K<sub>1</sub>, K<sub>2</sub>] &nbsp; V = [V<sub>1</sub>, V<sub>2</sub>]', say: '<b>Cut into heads.</b> The columns of Q, K and V are divided into groups. Each group is one <b>head</b>. Nothing is computed here. From now on each head does its own attention, with its own columns only. In the map, these are the two parallel paths.',
      vh: 392, boxes: () => [0, 1].flatMap(k => ['q', 'k', 'v'].map((q, i) => box(q + k, R.heads[k][q], 230 + i * 210, 28 + k * 192, { from: q.toUpperCase(), fdx: k * 2 * C, name: `${q.toUpperCase()} of head ${k + 1}`, words: i === 0, ptr: k }))),
      extra: [0, 1].map(k => `<rect class="frame" x="24" y="${6 + k * 192}" width="850" height="186" rx="12"/>${op(92, 92 + k * 192, `Head ${k + 1}`, 'hd')}${op(92, 116 + k * 192, `columns ${k * 2 + 1}–${k * 2 + 2}`)}`).join(''),
      facts: [['2', 'heads here, with 2 columns each'], [G.heads, `heads in GPT-3, with ${d} columns each`], ['0', 'weights: this step only divides the columns']] },
    { k: 'score', head: multi, eq: () => `${ht('Q')} × ${ht('K')}<sup>T</sup> ÷ √${D} = scores`, say: () => `<b>${H1('who looks at whom?')}</b> Each query is multiplied by each key. A high score means that the two words fit. The scores are divided by √${D}, so that they do not grow too much. Every word sees only itself and the words before it, because the model must guess the next word.`,
      sweep: 1, vh: multi ? 330 : 390, boxes: () => { const o = R.heads[head], SY = multi ? 170 : 226; return [box('q' + head, o.q, 382 - wide, SY, { name: 'queries', words: 1 }), box('kT', o.kT, 420, 52, { ch: multi ? RH : 36, from: 'k' + head, cw: 70, name: 'keys, turned on their side', top: 1, heads: 1 }), res('S', o.scores, 420, SY, 'q' + head, { cw: 70, name: 'scores', mask: 1, why: (r, c) => c > r ? { hl: [['q' + head, r, null], ['kT', null, c]], html: `${word(c)} comes after ${word(r)}`, sum: 'So this score is hidden. It gets 0% in the next picture.' } : { hl: [['q' + head, r, null], ['kT', null, c]], html: `Query of ${word(r)} × key of ${word(c)}`, sum: `(${o.q[r].map((v, i) => `${p(v)}×${p(o.k[c][i])}`).join(' + ')}) ÷ √${D} ≈ <b>${n(o.scores[r][c])}</b>` } })]; },
      facts: [['3 × 3', 'scores: every word with every word'], [`${num(G.s)} × ${num(G.s)}`, multi ? 'scores in every head of GPT-3' : 'scores for a full text in GPT-3'], ['Yes', 'here the words meet each other. No weights are used']] },
    { k: 'soft', head: multi, eq: 'softmax(scores) = shares', say: () => { const o = R.heads[head].P[2]; return `<b>${H1('from scores to percentages.')}</b> Softmax turns each row into shares that add up to 100% before rounding. ${multi ? 'In this head the word' : 'The word'} <b>sat</b> takes ${pct(o[0])} from “${W[0]}”, ${pct(o[1])} from “${W[1]}” and ${pct(o[2])} from itself.${tp ? ' Switch to the other GPU: its head looks at a different word.' : multi ? ' Switch to the other head: it looks at a different word. This is why several heads are useful.' : ''}`; },
      vh: 400, boxes: () => { const o = R.heads[head]; return [box('S', o.scores, 130, 74, { cw: 70, name: 'scores', words: 1, mask: 1, heads: 1 }), res('P', o.P, 570, 74, 'S', { cw: 70, name: 'shares', pct: 1, heads: 1, words: 1, why: (r, c) => c > r ? { hl: [['S', r, null]], html: `${word(c)} comes after ${word(r)}`, sum: 'Hidden, so its share is <b>0%</b>.' } : { hl: [['S', r, null]], html: `How much does ${word(r)} take from ${word(c)}?`, sum: `e<sup>${n(o.scores[r][c])}</sup> ÷ (${o.scores[r].slice(0, r + 1).map(v => `e<sup>${n(v)}</sup>`).join(' + ')}) ≈ <b>${pct(o.P[r][c])}</b>` } })]; },
      extra: () => arcs() + op(430, 122, 'softmax', 'hd') + op(430, 146, 'for each row') + '<path class="arr" d="M352 162H506"/>',
      facts: [['100%', 'is the sum of every row'], ['0', 'weights: only a formula'], ['0%', 'for words that come later']] },
    { k: 'value', head: multi, eq: () => `shares × ${ht('V')} = ${multi ? 'output of head ' + (head + 1) : 'collected values'}`, say: () => `<b>${H1('collect the values.')}</b> Each word takes a weighted average of the values, by its shares. This is the moment when information moves between words: the new row of <b>sat</b> contains part of “${W[0]}” and part of “${W[1]}”.`,
      sweep: 1, vh: 378, boxes: () => { const o = R.heads[head]; return [box('P', o.P, 250, 214, { cw: 70, name: 'shares', pct: 1, words: 1 }), box('v' + head, o.v, 500, 50, { name: 'values', words: 1, top: 1 }), res('o' + head, o.out, 500, 214, 'P', { name: multi ? `output of head ${head + 1}` : 'collected values', why: (r, c) => ({ hl: [['P', r, null], ['v' + head, null, c]], html: `Shares of ${word(r)} × column ${c + 1} of the values`, sum: `${o.P[r].slice(0, r + 1).map((v, i) => `${pct(v)}×${p(o.v[i][c])}`).join(' + ')} ≈ <b>${n(o.out[r][c])}</b>` }) })]; },
      facts: [['Yes', 'words exchange information here, and only here'], ['Data × data', 'both tables come from the words'], ['0', 'weights in this multiplication']] },
    { k: 'wo', eq: multi ? '[head 1, head 2] × W<sub>O</sub>' : 'collected values × W<sub>O</sub>', say: multi ? `<b>Join the heads.</b> The outputs of the two heads are placed side by side, so the row is full again. Then the <b>output matrix</b> ${sub('W', 'O')} mixes them. Without it, the findings of the heads would stay separate.` : `<b>The output matrix.</b> The collected row is multiplied by one more weight matrix, ${sub('W', 'O')}. It mixes the columns of each word and prepares the result to be added to the input. In Figure 5b of the paper, this matrix is called B.`,
      sweep: 1, vh: 368, boxes: () => [...R.heads.map((q, k) => box('o' + k, q.out, 230 + k * wide, 210, { name: multi ? 'head ' + (k + 1) : 'collected values', words: !k })), wt('WO', B.WO, 480, 50, { name: `${sub('W', 'O')}, output matrix (B in Figure 5b)`, top: 1 }), res('att', R.att, 480, 210, 'o0', { name: 'output of attention', why: (r, c) => ({ hl: [...R.heads.map((q, k) => ['o' + k, r, null]), ['WO', null, c]], html: `Row ${word(r)}${multi ? ' from both heads' : ''} × column ${c + 1} of ${sub('W', 'O')}`, sum: `${dot(R.joined[r], col(B.WO, c))} ≈ <b>${n(R.att[r][c])}</b>` }) })],
      facts: [['4 × 4', 'weights here'], [mil(h * h), `weights in GPT-3: ${num(h)} × ${num(h)}`], ['No', multi ? 'exchange between words: only between the heads of one word' : 'exchange between words. Each row is multiplied alone']] },
    { k: 'add', eq: 'X + attention', say: '<b>Add the input back.</b> The original X took a path around attention, and now it is added to the result. So attention does not replace the word. It adds something to it. This path is called a <b>residual connection</b>, and it also helps the gradients in a deep model.',
      vh: 230, boxes: () => [box('X', R.X, 70, 54, { name: 'X, from the path around', words: 1, y0: -120 }), box('att', R.att, 320, 54, { name: 'output of attention' }), res('X2', R.X2, 590, 54, 'att', { name: 'after attention', why: addWhy('X', 'att', R.X2) })],
      extra: op(287, 128, '+', 'sg') + op(547, 128, '=', 'sg'),
      facts: [['3 × 4', 'this works because the shapes are equal'], ['0', 'weights'], ['Half way', 'the attention part ends here']] },
    { k: 'gpus', eq: 'head 1 → GPU 1 &nbsp; head 2 → GPU 2', say: '<b>Why this matters in a networks course.</b> A head never needs the numbers of another head, until the output matrix. So each head can run on a <b>different GPU</b>. Each GPU then holds only its columns of the three weight matrices. They must talk only when the heads are joined. After that, the block continues as before: add, normalization, MLP.',
      vh: 392, boxes: () => [0, 1].flatMap(k => ['Q', 'K', 'V'].map((q, i) => wt(`W${q}${k}`, B['W' + q].map(w => w.slice(k * D, (k + 1) * D)), 250 + i * 210, 38 + k * 192, { from: q.toLowerCase() + k, name: `${sub('W', q)}, columns ${k * D + 1}–${(k + 1) * D}` }))),
      extra: [0, 1].map(k => `<rect class="frame" x="24" y="${6 + k * 192}" width="850" height="186" rx="12"/>${op(112, 92 + k * 192, `GPU ${k + 1}`, 'hd')}${op(112, 116 + k * 192, `works on head ${k + 1}`)}`).join(''),
      facts: [['1/2', 'of the attention weights on each GPU here'], ['1', 'point where they must talk: when the heads are joined'], [`${G.heads} heads`, 'in GPT-3, so 8 GPUs get 12 heads each']] },
    { k: 'norm2', eq: '(X − mean) ÷ standard deviation', say: '<b>Normalization again.</b> The MLP part starts the same way: every row is brought to the same scale.',
      vh: 230, boxes: () => [box('X2', R.X2, 150, 54, { name: 'after attention', words: 1 }), res('N2', R.N2, 560, 54, 'X2', { name: 'after normalization', why: normWhy('X2', R.N2) })],
      extra: op(447, 108, '− mean') + op(447, 134, '÷ standard deviation') + '<path class="arr" d="M346 154H548"/>',
      facts: [['3 × 4', 'the shape does not change'], ['No', 'exchange between words'], ['Almost none', 'weights: a scale and a shift for each column, which we leave out here']] },
    { k: 'A', eq: 'X × A', say: '<b>Matrix A makes every row 4 times longer.</b> Each word had 4 numbers, and now it has 16. The wide row gives the model room to detect many patterns. Look: every column of A creates exactly one column of the result.',
      sweep: 1, vh: 368, vw: 960, boxes: () => [box('N2', R.N2, 50, 210, { cw: 45, name: 'after normalization', words: 1 }), wt('A', B.A, 250, 50, { cw: 43, name: 'A: 4 × 16', top: 1 }), res('XA', R.XA, 250, 210, 'N2', { cw: 43, name: 'XA: 16 numbers for each word', why: mulWhy('N2', 'A', R.XA, 'the normalized table', 'A', 'XA') })],
      facts: [['4 × 16', 'weights here'], [mil(4 * h * h), `weights in GPT-3: ${num(h)} × ${num(4 * h)}`], ['No', 'exchange between words. Each row is multiplied alone']] },
    { k: 'gelu', eq: 'Y = GeLU(XA)', say: '<b>GeLU, in the middle.</b> Every number passes alone through a curve. Large positive numbers stay almost the same, and large negative numbers become almost 0. Without this curve, A and B together would be just one matrix.',
      vh: 392, vw: 960, boxes: () => [box('XA', R.XA, 250, 44, { cw: 43, name: 'XA', words: 1 }), res('Y', R.Y, 250, 226, 'XA', { cw: 43, name: 'Y = GeLU(XA)', words: 1, why: (r, c) => ({ hl: [['XA', r, c]], html: `One number of ${word(r)}, through the curve`, sum: `GeLU(${n(R.XA[r][c])}) ≈ <b>${n(R.Y[r][c])}</b>` }) })],
      extra: () => { const X = v => 100 + v * 19, Y = v => 236 - v * 19, u = R.XA[sel.r][sel.c]; let c = ''; for (let v = -4.4; v <= 4.4; v += .2) c += `${c ? 'L' : 'M'}${X(v).toFixed(1)} ${Y(B.gelu(v)).toFixed(1)}`; return `<path class="ax" d="M14 236H190M100 146V262"/><path class="crv" d="${c}"/><circle class="pt" cx="${X(u)}" cy="${Y(B.gelu(u))}" r="7"/>${op(100, 134, 'GeLU', 'hd')}`; },
      facts: [['3 × 16', 'the shape does not change'], ['0', 'weights: only a curve'], ['Not linear', 'the GeLU of a sum is not the sum of the GeLUs']] },
    { k: 'B', eq: 'Z = Y × B', say: '<b>Matrix B brings every row back to 4 numbers.</b> Every column of Y meets exactly one row of B. The result has the shape of the input again, so it can be added to it.',
      sweep: 1, vh: 548, vw: 960, boxes: () => [box('Y', R.Y, 54, 386, { cw: 41, name: 'Y', words: 1 }), wt('B', B.B, 742, 44, { ch: 20, name: 'B: 16 × 4', top: 1 }), res('Z', R.Z, 742, 386, 'Y', { name: 'Z', why: mulWhy('Y', 'B', R.Z, 'Y', 'B', 'Z') })],
      facts: [['16 × 4', 'weights here'], [mil(4 * h * h), `weights in GPT-3: ${num(4 * h)} × ${num(h)}`], ['No', 'exchange between words']] },
    { k: 'add2', eq: 'output = the middle table + Z', say: '<b>Add again.</b> The table from the middle of the block took a path around the MLP. Now it is added to Z. This is the output of the block.',
      vh: 230, boxes: () => [box('X2', R.X2, 70, 54, { name: 'from the path around', words: 1, y0: -120 }), box('Z', R.Z, 320, 54, { name: 'Z, output of the MLP' }), res('out', R.out, 590, 54, 'Z', { name: 'output of the block', why: addWhy('X2', 'Z', R.out) })],
      extra: op(287, 128, '+', 'sg') + op(547, 128, '=', 'sg'),
      facts: [['3 × 4', 'the same shape as the input'], ['0', 'weights'], ['Done', 'the MLP part ends here']] },
    { k: 'next', eq: 'X → block 1 → block 2 → … → block 96', say: `<b>The same again.</b> The output is the input X of the next block. The next block has the same structure, with its own weights. GPT-3 has ${G.layers} blocks, one after the other. <b>Try it:</b> change the second word. The rows of the second and third word change. The row of “The” does not, because no word sees what comes after it.`,
      vh: 300, boxes: () => [box('out', R.out, 60, 100, { name: 'X of block 2', words: 1 })],
      extra: [2, 3, 4].map((k, i) => `<rect class="frame" x="${292 + i * 138}" y="68" width="118" height="190" rx="12"/>${op(351 + i * 138, 98, 'Block ' + k, 'hd')}<rect class="part" x="${304 + i * 138}" y="114" width="94" height="60" rx="8"/><rect class="part" x="${304 + i * 138}" y="184" width="94" height="60" rx="8"/>${op(351 + i * 138, 149, 'Attention')}${op(351 + i * 138, 219, 'MLP')}<path class="arr" d="M${i ? 272 + i * 138 : 250} 163H${288 + i * 138}"/>`).join('') + op(728, 170, '…', 'sg') + `<rect class="frame" x="762" y="68" width="118" height="190" rx="12"/>${op(821, 160, 'Block ' + G.layers, 'hd')}`,
      facts: [[mil(B.weights(h).attention), `weights of attention in one block of GPT-3: ${sub('W', 'Q')}, ${sub('W', 'K')}, ${sub('W', 'V')} and ${sub('W', 'O')}`], [mil(B.weights(h).mlp), 'weights of the MLP in one block: A and B'], [mil(B.weights(h).total * G.layers), `in ${G.layers} blocks. GPT-3 has about 175 billion weights in total, so almost all of them are in these six matrices`]] },
  ];

  // החלקים של כל GPU. מחושבים מחדש מ-R, כי R משתנה כשמחליפים את המילה השנייה
  let TD, TR; const td = () => { if (TR === R) return TD; TR = R; const D2 = 8, rows = (V, k, d) => V.slice(k * d, (k + 1) * d), cols = (V, k, d) => V.map(r => r.slice(k * d, (k + 1) * d));
    // לפי נבו (29.12.2026): ב-TP, ה-MLP מתחיל בדיוק מהפלט של attention, כמו בפיגר 5 (אין שם Norm ואין חיבור עוקף)
    const mX = R.att, mXA = B.mul(mX, B.A), mY = mXA.map(r => r.map(B.gelu)), mZ = B.mul(mY, B.B);
    const wo = [0, 1].map(k => rows(B.WO, k, D)), part = R.heads.map((q, k) => B.mul(q.out, wo[k])), A = [0, 1].map(k => cols(B.A, k, D2)), XA = [0, 1].map(k => cols(mXA, k, D2)), Y = [0, 1].map(k => cols(mY, k, D2)), Bk = [0, 1].map(k => rows(B.B, k, D2)), Z = Y.map((y, k) => B.mul(y, Bk[k]));
    return TD = { mX, mZ, wo, part, A, XA, Y, Bk, Z, wc: q => [0, 1].map(k => cols(B['W' + q], k, D)) }; };
  const mw = (aId, aV, wId, wV, V, aN, wN, rN) => (r, c) => ({ hl: [[aId, r, null], [wId, null, c]], html: `Row ${word(r)} of ${aN} × column ${c + 1} of ${wN} = one number of ${rN}`, sum: `${dot(aV[r], col(wV, c))} ≈ <b>${n(V[r][c])}</b>` });
  const aw = (a, aV, b, bV, V) => (r, c) => ({ hl: [[a, r, c], [b, r, c]], html: `The same cell on both GPUs, for the word ${word(r)}`, sum: `${n(aV[r][c])} + ${p(bV[r][c])} ≈ <b>${n(V[r][c])}</b>` });
  const gpuFrames = (y0, gap) => [0, 1].map(k => `<rect class="frame" x="440" y="${y0 + k * gap}" width="450" height="${gap - 14}" rx="12"/>${op(510, y0 + k * gap + 34, `GPU ${k + 1}`, 'hd')}`).join('');
  // ws (לפי נבו, 29.12.2026): בשלב הראשון של attention רואים גם את W_Q, W_K ו-W_V, כל אחת חצויה לפי עמודות עם רווח באמצע: העמודות 1–2 ל-GPU 1, ו-3–4 ל-GPU 2. אותם מספרים כמו בשלב 2
  const copyPic = (k, src, name, say, V = () => R[src], ws = 0) => { const dy = ws ? 200 : 0; return { k, eq: ws ? 'the same X on GPU 1 and on GPU 2, and W<sub>Q</sub>, W<sub>K</sub>, W<sub>V</sub> cut in two' : 'the same X on GPU 1 and on GPU 2', say,
    vh: 400 + dy, boxes: () => [...(ws ? ['Q', 'K', 'V'].flatMap((q, i) => { const Wh = td().wc(q), x = 120 + i * 260; return [0, 1].map(g => wt(`W${q}h${g}`, Wh[g], x + g * 94, 70, { cw: 40, name: `GPU ${g + 1}`, top: 1 })); }) : []), box(src, V(), 70, 150 + dy, { name, words: 1 }), ...[0, 1].map(g => box(src + 'g' + g, V(), 610, 50 + dy + g * 186, { from: src, name: `GPU ${g + 1}: all of it`, words: 1, top: 1 }))],
    extra: (ws ? ['Q', 'K', 'V'].map((q, i) => op(120 + i * 260 + 87, 24, `${sub('W', q).replace(/<sub>(.*?)<\/sub>/, '<tspan class="sb" dy="4">$1</tspan><tspan dy="-4">')}</tspan>: columns 1–2 | 3–4`, 'hd')).join('') : '') + gpuFrames(16 + dy, 186) + `<path class="arr" d="M262 ${200 + dy}C350 ${200 + dy} 350 ${102 + dy} 434 ${102 + dy}"/><path class="arr" d="M262 ${200 + dy}C350 ${200 + dy} 350 ${288 + dy} 434 ${288 + dy}"/>`,
    facts: ws ? [['3 × 4', 'the table X on each GPU: all of it'], ['4 × 2', `of each of ${sub('W', 'Q')}, ${sub('W', 'K')} and ${sub('W', 'V')} on each GPU, out of 4 × 4`], ['Nothing', 'is sent: the step before already left the full table on both GPUs']] : [['3 × 4', 'the table on each GPU: all of it'], ['0', 'weights in this step'], ['Nothing', 'is sent: the step before already left the full table on both GPUs']] }; };
  if (tp) all.push(
    copyPic('tcopy', 'N1', 'X: the input of attention', '<b>Both GPUs start with all of X.</b> The same table X is on GPU 1 and on GPU 2. Nothing is cut yet. In the map above, the path splits into two GPUs here. This is <b>f</b> in Figure 5: in the forward pass it only copies X to every GPU, and in the backward pass it is an all-reduce. At the top, W<sub>Q</sub>, W<sub>K</sub> and W<sub>V</sub> are each cut in two by <b>columns</b>: columns 1–2 stay on GPU 1, and columns 3–4 on GPU 2.', undefined, 1),
    { k: 'tqkv', head: 1, eq: () => `X × columns ${2 * head + 1}–${2 * head + 2} of W<sub>Q</sub>, W<sub>K</sub>, W<sub>V</sub>`, say: () => `<b>GPU ${head + 1}: only its columns.</b> W<sub>Q</sub>, W<sub>K</sub> and W<sub>V</sub> are cut by <b>columns</b>. GPU ${head + 1} holds columns ${2 * head + 1}–${2 * head + 2} of each one, so it gets exactly the Q, K and V of head ${head + 1}. It does not need the other GPU for this. Switch GPU to see the other half.`,
      sweep: 1, vh: 368, boxes: () => { const T = td(), o = R.heads[head]; return [box('N1g' + head, R.N1, 56, 210, { name: 'all of X', words: 1 }), ...['Q', 'K', 'V'].flatMap((q, i) => { const Wk = T.wc(q)[head], id = `W${q}${head}`, V = o[q.toLowerCase()]; return [wt(id, Wk, 300 + i * 200, 50, { name: `${sub('W', q)}, columns ${2 * head + 1}–${2 * head + 2}`, top: 1 }), res(q.toLowerCase() + head, V, 300 + i * 200, 210, 'N1g' + head, { name: `${q}${head + 1}`, why: mw('N1g' + head, R.N1, id, Wk, V, 'X', `${sub('W', q)} (GPU ${head + 1})`, q + (head + 1)) })]; })]; },
      facts: [['4 × 2', 'weights of each matrix on this GPU, out of 4 × 4'], [mil(3 * h * h / 2), 'weights of these three matrices on each GPU in GPT-3, with 2 GPUs'], ['No', 'communication: each GPU uses only what it holds']] },
    { k: 'two', head: 1, eq: () => `head ${head + 1} × rows ${2 * head + 1}–${2 * head + 2} of W<sub>O</sub> = partial sum ${head + 1}`, say: () => `<b>GPU ${head + 1}: its rows of W<sub>O</sub>.</b> W<sub>O</sub> is cut by <b>rows</b>. GPU ${head + 1} multiplies the output of its head by its two rows. The result has the <b>full size</b>, 3 × 4, but it is only a <b>partial sum</b>: the other GPU holds the other part of every number.`,
      sweep: 1, vh: 368, boxes: () => { const T = td(); return [box('o' + head, R.heads[head].out, 200, 210, { name: `${sub('Y', head + 1)}: head ${head + 1} output`, words: 1 }), wt('WOr' + head, T.wo[head], 480, 50, { name: `${sub('B', head + 1)}: rows ${2 * head + 1}–${2 * head + 2} of ${sub('W', 'O')}`, top: 1 }), res('pt' + head, T.part[head], 480, 210, 'o' + head, { name: `${sub('Z', head + 1)}: partial sum`, why: mw('o' + head, R.heads[head].out, 'WOr' + head, T.wo[head], T.part[head], `head ${head + 1}`, sub('W', 'O') + ` (GPU ${head + 1})`, `partial sum ${head + 1}`) })]; },
      facts: [['2 × 4', `weights of ${sub('W', 'O')} on this GPU, out of 4 × 4`], ['3 × 4', 'the partial sum: full size, but not finished'], ['Next step', 'the GPUs talk for the first time']] },
    { k: 'ar', eq: 'g: Z<sub>1</sub> + Z<sub>2</sub> = Z, the attention output', say: '<b>All-reduce: add.</b> This is the only communication in attention. The two GPUs add their partial sums, number by number, and <b>both</b> GPUs get the sum. It is exactly the attention output of one GPU in step 2. This is <b>g</b> in Figure 5: in the forward pass it is an all-reduce, and in the backward pass it only copies.',
      vh: 260, boxes: () => { const T = td(); return [box('pt0', T.part[0], 60, 70, { name: `${sub('Z', 1)}, from GPU 1`, words: 1 }), box('pt1', T.part[1], 330, 70, { name: `${sub('Z', 2)}, from GPU 2` }), res('att', R.att, 610, 70, 'pt0', { name: 'Z: attention output, on both GPUs', why: aw('pt0', T.part[0], 'pt1', T.part[1], R.att) })]; },
      extra: op(300, 144, '+', 'sg') + op(574, 144, '=', 'sg'),
      facts: [['1', 'all-reduce in attention, in the forward pass'], ['3 × 4', 'numbers that each GPU sends here: the full table'], [`${num(G.s)} × ${num(h)}`, 'numbers in this all-reduce in GPT-3, for one example: s × h']] },
    copyPic('mcopy', 'mX', 'X: the output of attention, from (b)', '<b>Both GPUs start with all of X.</b> X is the output of attention, the last table of simulator (b), and it is already on both GPUs. Nothing is cut yet. This is <b>f</b> in Figure 5: in the forward pass it only copies X to every GPU, and in the backward pass it is an all-reduce.', () => td().mX),
    { k: 'tA', head: 1, eq: () => `X × columns ${8 * head + 1}–${8 * head + 8} of A`, say: () => `<b>GPU ${head + 1}: cut A by columns.</b> GPU ${head + 1} holds 8 of the 16 columns of A, and all of X. Every column of A makes one column of the result, so GPU ${head + 1} gets <b>finished columns</b> ${8 * head + 1}–${8 * head + 8}. No GPU needs the other one here.`,
      sweep: 1, vh: 368, vw: 900, boxes: () => { const T = td(); return [box('mXg' + head, td().mX, 50, 210, { cw: 45, name: 'all of X', words: 1 }), wt('Ac' + head, T.A[head], 300, 50, { cw: 46, name: `${sub('A', head + 1)}: columns ${8 * head + 1}–${8 * head + 8} of A`, top: 1 }), res('XA' + head, T.XA[head], 300, 210, 'mXg' + head, { cw: 46, name: `${sub('XA', head + 1)}: its part of XA`, why: mw('mXg' + head, T.mX, 'Ac' + head, T.A[head], T.XA[head], 'X', `A (GPU ${head + 1})`, 'XA') })]; },
      facts: [['4 × 8', 'weights of A on this GPU, out of 4 × 16'], [mil(2 * h * h), 'weights of A on each GPU in GPT-3, with 2 GPUs'], ['No', 'communication: the columns are already finished']] },
    { k: 'tgelu', head: 1, eq: () => `GeLU on columns ${8 * head + 1}–${8 * head + 8}`, say: () => `<b>GPU ${head + 1}: GeLU on its own part.</b> GeLU works on every number alone. The columns of GPU ${head + 1} are finished, so it can run GeLU at once, without the other GPU. This is why A is cut by columns.`,
      vh: 392, vw: 900, boxes: () => { const T = td(); return [box('XA' + head, T.XA[head], 300, 44, { cw: 46, name: `${sub('XA', head + 1)}: its part of XA`, words: 1 }), res('Y' + head, T.Y[head], 300, 226, 'XA' + head, { cw: 46, name: `${sub('Y', head + 1)} = GeLU(${sub('XA', head + 1)})`, words: 1, why: (r, c) => ({ hl: [['XA' + head, r, c]], html: `One number of ${word(r)}, through the curve`, sum: `GeLU(${n(T.XA[head][r][c])}) ≈ <b>${n(T.Y[head][r][c])}</b>` }) })]; },
      extra: () => { const T = td(), X = v => 120 + v * 19, Y = v => 236 - v * 19, u = T.XA[head][sel.r][Math.min(sel.c, 7)]; let c = ''; for (let v = -4.4; v <= 4.4; v += .2) c += `${c ? 'L' : 'M'}${X(v).toFixed(1)} ${Y(B.gelu(v)).toFixed(1)}`; return `<path class="ax" d="M34 236H210M120 146V262"/><path class="crv" d="${c}"/><circle class="pt" cx="${X(u)}" cy="${Y(B.gelu(u))}" r="7"/>${op(120, 134, 'GeLU', 'hd')}`; },
      facts: [['3 × 8', 'numbers of Y on this GPU, out of 3 × 16'], ['0', 'weights: only a curve'], ['No', 'communication']] },
    { k: 'tB', head: 1, eq: () => `its part of Y × rows ${8 * head + 1}–${8 * head + 8} of B = partial sum ${head + 1}`, say: () => `<b>GPU ${head + 1}: cut B by rows.</b> GPU ${head + 1} holds the 8 rows of B that match its 8 columns of Y. Its result has the <b>full size</b>, 3 × 4, but it is only a <b>partial sum</b>: every number still misses the part of the other GPU.`,
      sweep: 1, vh: 500, vw: 900, boxes: () => { const T = td(); return [box('Y' + head, T.Y[head], 54, 330, { cw: 45, name: `${sub('Y', head + 1)} = GeLU(${sub('XA', head + 1)})`, words: 1 }), wt('Br' + head, T.Bk[head], 500, 44, { ch: 28, name: `${sub('B', head + 1)}: rows ${8 * head + 1}–${8 * head + 8} of B`, top: 1 }), res('Zp' + head, T.Z[head], 500, 330, 'Y' + head, { name: `${sub('Z', head + 1)} = ${sub('Y', head + 1)}${sub('B', head + 1)}: partial sum`, why: mw('Y' + head, T.Y[head], 'Br' + head, T.Bk[head], T.Z[head], 'Y', `B (GPU ${head + 1})`, `partial sum ${head + 1}`) })]; },
      facts: [['8 × 4', 'weights of B on this GPU, out of 16 × 4'], ['3 × 4', 'the partial sum: full size, but not finished'], ['Next step', 'the GPUs talk for the first time in the MLP']] },
    { k: 'mar', eq: 'g: Z<sub>1</sub> + Z<sub>2</sub> = Z', say: '<b>All-reduce: add.</b> This is the only communication in the MLP. The two GPUs add their partial sums, and both get Z. It is exactly the Z of one GPU. A and B were cut one after the other, so the GPUs talked only once. This is <b>g</b> in Figure 5: in the forward pass it is an all-reduce, and in the backward pass it only copies.',
      vh: 260, boxes: () => { const T = td(); return [box('Zp0', T.Z[0], 60, 70, { name: `${sub('Z', 1)}, from GPU 1`, words: 1 }), box('Zp1', T.Z[1], 330, 70, { name: `${sub('Z', 2)}, from GPU 2` }), res('Z', T.mZ, 610, 70, 'Zp0', { name: 'Z: the MLP output, on both GPUs', why: aw('Zp0', T.Z[0], 'Zp1', T.Z[1], T.mZ) })]; },
      extra: op(300, 144, '+', 'sg') + op(574, 144, '=', 'sg'),
      facts: [['1', 'all-reduce in the MLP, in the forward pass'], ['3 × 4', 'numbers that each GPU sends here: the full table'], ['2', 'all-reduces in the whole block: one in attention and one in the MLP']] });
  // לפי נבו (29.12.2026): כל השלבים של פיגר 5, בסדר שלו: f, ... , g, Dropout. Dropout עובר בלי שינוי, כי הסימולציה משאירה אותו בחוץ
  const dropPic = (k, src, V, name) => ({ k, eq: 'Dropout', say: '<b>Dropout.</b> Figure 5 has a dropout step here. In training it sets some of the numbers to 0 at random, so that the model does not depend on a single one. The simulation leaves it out, so every number passes unchanged.',
    vh: 230, boxes: () => [box(src, V(), 150, 54, { name, words: 1 }), res(src + 'd', V(), 560, 54, src, { name: 'after dropout', why: (r, c) => ({ hl: [[src, r, c]], html: `The same cell, for the word ${word(r)}`, sum: `Dropout keeps it here: <b>${n(V()[r][c])}</b>` }) })],
    extra: op(447, 120, 'Dropout', 'hd') + '<path class="arr" d="M346 144H548"/>',
    facts: [['3 × 4', 'the shape does not change'], ['0', 'weights in dropout'], ['Only in training', 'when the model is used, dropout does nothing']] });
  if (tp) all.push(dropPic('adrop', 'att', () => R.att, 'attention output'), dropPic('mdrop', 'Z', () => td().mZ, 'Z'),
    { k: 'tdrop', eq: 'Dropout on the shares', say: '', vh: 400, boxes: () => { const o = R.heads[head]; return [box('P', o.P, 130, 74, { cw: 70, name: 'shares', pct: 1, words: 1, heads: 1 }), res('Pd', o.P, 570, 74, 'P', { cw: 70, name: 'shares after dropout', pct: 1, heads: 1, words: 1, why: (r, c) => ({ hl: [['P', r, c]], html: `The share that ${word(r)} takes from ${word(c)}`, sum: `Dropout keeps it here: <b>${pct(o.P[r][c])}</b>` }) })]; },
      extra: op(430, 122, 'Dropout', 'hd') + '<path class="arr" d="M352 162H506"/>', facts: [['100%', 'is still the sum of every row here'], ['0', 'weights in dropout'], ['Only in training', 'when the model is used, dropout does nothing']] });
  const ORDER = { att: ['tcopy', 'tqkv', 'score', 'soft', 'tdrop', 'value', 'two', 'ar', 'adrop'], mlp: ['mcopy', 'tA', 'tgelu', 'tB', 'mar', 'mdrop'] };
  // לפי נבו (29.12.2026): בכל שלב רואים את שני ה-GPUs יחד, באותו רגע: רצועה לכל GPU, והשורה של המילה דולקת בשתיהן
  const BAND = { tdrop: 420, tqkv: 396, score: 356, soft: 420, value: 404, two: 396, tA: 396, tgelu: 420, tB: 524 }, sb2 = (a, k) => `${a}<sub>${k}</sub>`;
  const DUAL = {
    tqkv: ['X × its columns of W<sub>Q</sub>, W<sub>K</sub>, W<sub>V</sub>, on both GPUs at once', '<b>Both GPUs at the same time, each with its own columns.</b> W<sub>Q</sub>, W<sub>K</sub> and W<sub>V</sub> are cut by <b>columns</b>. GPU 1 holds columns 1–2 and gets the Q, K and V of head 1. GPU 2 holds columns 3–4 and gets those of head 2. Both use the same row of X, and neither needs the other.'],
    score: [`${sb2('Q', 'k')} × ${sb2('K', 'k')}<sup>T</sup> ÷ √${D} = scores, on each GPU`, '<b>Each GPU scores its own head.</b> Each query is multiplied by each key, inside one head. GPU 1 does head 1 and GPU 2 does head 2, at the same time. Every word sees only itself and the words before it.'],
    soft: ['softmax(scores) = shares, on each GPU', () => `<b>Each GPU turns its scores into shares.</b> Each row adds up to 100%. Look at <b>sat</b>: in head 1 it takes ${pct(R.heads[0].P[2][1])} from “${W[1]}”, and in head 2 it takes ${pct(R.heads[1].P[2][1])}. The two heads look at different words, and they never need each other's numbers.`],
    value: [`shares × ${sb2('V', 'k')} = output of head k, on each GPU`, '<b>Each GPU collects the values of its own head.</b> Here the words exchange information. Each GPU does it for its own head only, at the same time as the other GPU.'],
    two: [`${sb2('Y', 1)}${sb2('B', 1)} = ${sb2('Z', 1)} on GPU 1, ${sb2('Y', 2)}${sb2('B', 2)} = ${sb2('Z', 2)} on GPU 2 (B is W<sub>O</sub>)`, '<b>Each GPU uses its rows of W<sub>O</sub>.</b> W<sub>O</sub> is cut by <b>rows</b>. In Figure 5b this matrix is called B, as in the MLP. GPU 1 multiplies its head output, Y<sub>1</sub>, by rows 1–2, and GPU 2 multiplies Y<sub>2</sub> by rows 3–4. Both results have the <b>full size</b>, 3 × 4, but each one is only a <b>partial sum</b>.'],
    tA: [`X × ${sb2('A', 1)} on GPU 1, X × ${sb2('A', 2)} on GPU 2`, `<b>Cut A by columns.</b> GPU 1 holds columns 1–8 of A, and GPU 2 holds columns 9–16. The same row of X goes into both at the same time. Every column of A makes one <b>finished</b> column of XA, so neither GPU needs the other.`],
    tdrop: ['Dropout on the shares, on each GPU', '<b>Dropout, on each GPU.</b> Figure 5 has a dropout step after softmax. In training it sets some of the shares to 0 at random. The simulation leaves it out, so every share passes unchanged.'],
    tgelu: ['GeLU on each half, on both GPUs at once', '<b>GeLU on each half, at the same time.</b> GeLU works on every number alone, and the columns of each GPU are finished. So both GPUs run it at once, with no communication. This is why A is cut by columns.'],
    tB: [`${sb2('Y', 1)}${sb2('B', 1)} = ${sb2('Z', 1)} on GPU 1, ${sb2('Y', 2)}${sb2('B', 2)} = ${sb2('Z', 2)} on GPU 2`, '<b>Cut B by rows.</b> Each GPU holds the 8 rows of B that match its 8 columns of Y. Both results have the <b>full size</b>, 3 × 4, but each one is only a <b>partial sum</b>: every number still misses the part of the other GPU.'],
  };
  const dual = q => { const band = BAND[q.k], [eq, say] = DUAL[q.k], at = k => id => id + '@' + k, vw = q.vw || 900;
    const withHead = (k, f) => { const h0 = head; head = k; try { return f(); } finally { head = h0; } };
    return { ...q, head: 0, dual: 1, eq, say, vw, vh: 2 * band, sweep: q.sweep,
      facts: q.facts.map(f => [f[0], f[1].replace('this GPU', 'each GPU')]),
      boxes: () => [0, 1].flatMap(k => withHead(k, () => q.boxes()).map(b => ({ ...b, id: at(k)(b.id), from: b.from && at(k)(b.from), y: b.y + k * band, name: k ? b.name : b.name,
        why: b.why && ((r, c) => withHead(k, () => { const w = b.why(r, c); return { ...w, hl: w.hl.map(([id, ...x]) => [at(k)(id), ...x]), html: `GPU ${k + 1}: ${w.html}` }; })) }))),
      extra: () => [0, 1].map(k => `<rect class="frame band" x="6" y="${k * band + 4}" width="${vw - 12}" height="${band - 8}" rx="12"/><text class="hd" x="64" y="${k * band + 34}">GPU ${k + 1}</text><g transform="translate(0 ${k * band})">${withHead(k, () => typeof q.extra === 'function' ? q.extra() : q.extra || '')}</g>`).join('') };
  };
  const pics = tp ? ORDER[tp].map(k => all.find(q => q.k === k)).map(q => DUAL[q.k] ? dual(q) : q) : all.filter(q => multi ? ['qkv', 'split', 'score', 'soft', 'value', 'wo', 'gpus'].includes(q.k) : !['split', 'gpus'].includes(q.k)), at0 = k => pics.findIndex(q => q.k === k);

  // המפה: כל התחנות, שני העוקפים, ומיקום נוכחי. לחיצה על תחנה קופצת אליה
  const w3 = 'W<tspan class="sb" dy="4">Q</tspan><tspan dy="-4"> W</tspan><tspan class="sb" dy="4">K</tspan><tspan dy="-4"> W</tspan><tspan class="sb" dy="4">V</tspan>', wo = 'W<tspan class="sb" dy="4">O</tspan>', q3 = k => ['Q', 'K', 'V'].map((q, i) => `${i ? '<tspan dy="-4"> </tspan>' : ''}${q}<tspan class="sb" dy="4">${k}</tspan>`).join('');
  // תחנה: x, רוחב, y של המרכז, כיתוב, שם מלא, התמונות שלה, משקולות?, ראש
  const ST = [], WI = [], H = multi ? 226 : 122, my = multi ? 141 : 83, lane = k => 100 + k * 82;
  const st = (x, w, t, name, ks, o = {}) => { ST.push({ x, w, y: my, t, name, ks, ...o }); return x + w; };
  let mx = 8; const add = (w, t, name, ks, o) => { if (mx > 8) WI.push({ x1: mx, y1: my, x2: mx + 17, y2: my }), mx += 17; mx = st(mx, w, t, name, ks, o); return ST.length - 1; };
  let groups, bys;
  if (tp) {
    const lanes = tp === 'att' ? [[96, k => q3(k + 1), 'its columns of W Q, W K and W V', 'tqkv'], [70, () => 'Scores', 'scores', 'score'], [76, () => 'Softmax', 'softmax: shares', 'soft'], [80, () => 'Dropout', 'dropout', 'tdrop'], [56, () => '× V', 'collect the values', 'value'], [112, () => wo + '<tspan dy="-4"> rows (B)</tspan>', 'its rows of W O, called B in Figure 5', 'two']]
      : [[104, k => `A<tspan class="sb" dy="4">${k + 1}</tspan><tspan dy="-4"> columns</tspan>`, 'its columns of A', 'tA'], [70, () => 'GeLU', 'GeLU on its part', 'tgelu'], [92, k => `B<tspan class="sb" dy="4">${k + 1}</tspan><tspan dy="-4"> rows</tspan>`, 'its rows of B', 'tB']];
    // לפי נבו (29.12.2026): נאמן לפיגר 5: X, f, שני GPUs, g, Dropout, Z. בלי Norm ובלי חיבור עוקף, כי הם לא בפיגר ולא במאמר
    const X = add(40, 'X', '', []), a = add(76, 'f: copy', 'f: copy X to both GPUs. In the backward pass, f is an all-reduce', [tp === 'att' ? 'tcopy' : 'mcopy']);
    const x0 = mx; let x1 = 0;
    [0, 1].forEach(k => { let x = x0 + 40; WI.push({ x1: x0, y1: my, x2: x, y2: lane(k), h: k }); lanes.forEach(([w, t, nm, key], i) => { if (i) WI.push({ x1: x, y1: lane(k), x2: x + 14, y2: lane(k), h: k }), x += 14; st(x, w, t(k), `GPU ${k + 1}: ${nm}`, [key], { y: lane(k), h: k }); x += w; }); x1 = x; });
    [0, 1].forEach(k => WI.push({ x1, y1: lane(k), x2: x1 + 40, y2: my, h: k, join: 1 })); mx = st(x1 + 40, 136, 'g: all-reduce', 'g: all-reduce of the partial sums. In the backward pass, g only copies', [tp === 'att' ? 'ar' : 'mar'], { ar: 1 }); const d = add(80, 'Dropout', 'Dropout', [tp === 'att' ? 'adrop' : 'mdrop']);
    const b = add(40, 'Z', '', []), c = add(tp === 'att' ? 84 : 66, tp === 'att' ? 'MLP (a)' : 'Next', '', []);
    groups = [[a, d, tp === 'att' ? 'Attention (b), on two GPUs' : 'MLP (a), on two GPUs']]; bys = []; ST[X].dead = ST[b].dead = ST[c].dead = 1;
  } else if (!multi) {
    const X = add(48, 'X', 'Input X', ['one']), a = add(58, 'Norm', 'Normalization', ['norm']); add(112, w3, 'W Q, W K and W V', ['qkv'], { w8: 1 }); add(86, 'Attention', 'Attention: scores, shares and values', ['score', 'soft', 'value']); add(92, wo + '<tspan dy="-4"> (B)</tspan>', 'Output matrix W O, called B in Figure 5b', ['wo'], { w8: 1 }); const b = add(44, '+', 'Add the input back', ['add']);
    const c = add(58, 'Norm', 'Second normalization', ['norm2']); add(60, 'A', 'Matrix A', ['A'], { w8: 1 }); add(60, 'GeLU', 'GeLU', ['gelu']); add(52, 'B', 'Matrix B', ['B'], { w8: 1 }); const e = add(44, '+', 'Add again', ['add2']); add(54, 'Next', 'Next block', ['next']);
    groups = [[a, b, 'Attention part'], [c, e, 'MLP part']]; bys = [[X, b], [b, e]];
  } else {
    const X = add(40, 'X', '', []), a = add(54, 'Norm', '', []); add(112, w3, 'W Q, W K and W V', ['qkv'], { w8: 1 });
    const x0 = mx, L = [[96, k => q3(k + 1), 'its columns of Q, K and V', 'split'], [70, () => 'Scores', 'scores', 'score'], [70, () => 'Shares', 'shares', 'soft'], [70, () => '× V', 'collect the values', 'value']];
    let x1 = 0; [0, 1].forEach(k => { let x = x0 + 40; WI.push({ x1: x0, y1: my, x2: x, y2: lane(k), h: k }); L.forEach(([w, t, nm, key], i) => { if (i) WI.push({ x1: x, y1: lane(k), x2: x + 14, y2: lane(k), h: k }), x += 14; st(x, w, t(k), `Head ${k + 1}: ${nm}`, [key], { y: lane(k), h: k }); x += w; }); x1 = x; });
    [0, 1].forEach(k => WI.push({ x1, y1: lane(k), x2: x1 + 40, y2: my, h: k, join: 1 })); mx = st(x1 + 40, 52, wo, 'Output matrix W O, called B in Figure 5b', ['wo'], { w8: 1 }); const b = add(44, '+', '', []), c = add(66, 'MLP', '', []); add(54, 'Next', '', []);
    groups = [[a, b, 'Attention part, with two heads']]; bys = [[X, b]]; ST[X].dead = ST[a].dead = ST[b].dead = ST[c].dead = ST[ST.length - 1].dead = 1;
  }
  const midX = q => q.x + q.w / 2;
  function drawMap() {
    const key = pic.k, both = ['split', 'gpus', 'tcopy', 'mcopy'].includes(key) || !!pic.dual, on = q => q.ks.includes(key) || (key === 'gpus' && q.h !== undefined), act = q => on(q) && (q.h === undefined || both || q.h === head), now = Math.max(...ST.filter(on).map(q => q.x)), top = multi ? 26 : 24;
    const done = q => q.x2 <= now + 1 && (q.h === undefined || q.join || both || q.h === head || ['wo', 'ar', 'mar'].includes(key));
    map.innerHTML = `<svg viewBox="0 0 ${mx + 8} ${H}" role="group" aria-label="Map of the block${tp ? '. The path splits into two GPUs and joins again at the all-reduce' : multi ? '. The path splits into two heads and joins again at the output matrix' : ''}"><defs><marker id="bk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--mut)"/></marker></defs>`
      + groups.map(([a, b, t]) => `<rect class="frame ${ST.some((q, i) => i >= a && i <= b && on(q)) ? 'on' : ''}" x="${ST[a].x - 6}" y="${top}" width="${ST[b].x + ST[b].w - ST[a].x + 12}" height="${H - top - 6}" rx="12"/><text class="hd" x="${(ST[a].x + ST[b].x + ST[b].w) / 2}" y="16">${t}</text>`).join('')
      + bys.map(([a, b]) => `<path class="arr" d="M${ST[a].x + ST[a].w + 6} ${my}V${top + 22}a10 10 0 0 1 10 -10H${midX(ST[b]) - 10}a10 10 0 0 1 10 10V${my - 27}"/>`).join('')
      + (multi ? [0, 1].map(k => { const q = ST.filter(z => z.h === k), a = q[0].x - 8, b = q.at(-1); return `<rect class="lane ${both || (pic.head && head === k) ? 'on' : ''}" x="${a}" y="${lane(k) - 45}" width="${b.x + b.w + 8 - a}" height="74" rx="12"/><text class="ln-t" x="${(a + b.x + b.w + 8) / 2}" y="${lane(k) - 29}">${tp ? 'GPU' : 'Head'} ${k + 1}</text>`; }).join('') : '')
      + WI.map(q => `<path class="wire2 ${done(q) ? 'flow' : ''}" d="M${q.x1} ${q.y1}${q.y1 === q.y2 ? 'H' + q.x2 : `C${(q.x1 + q.x2) / 2} ${q.y1} ${(q.x1 + q.x2) / 2} ${q.y2} ${q.x2} ${q.y2}`}"/>`).join('')
      + ST.map((q, i) => `<g class="stn ${act(q) ? 'on' : ''} ${q.w8 ? 'w' : ''} ${q.ar ? 'ar' : ''} ${q.dead ? 'dead' : ''}" ${q.dead ? '' : `data-i="${i}" tabindex="0" role="button" aria-label="${q.name}" ${act(q) ? 'aria-current="step"' : ''}`}><rect x="${q.x}" y="${q.y - 23}" width="${q.w}" height="46" rx="${q.t === '+' ? 22 : 9}"/><text x="${midX(q)}" y="${q.y + 5}">${q.t}</text></g>`).join('') + '</svg>';
    map.querySelectorAll('.stn[data-i]').forEach(g => { const q = ST[+g.dataset.i], f = () => { if (q.h !== undefined) { head = q.h; paintHead(head); } pl.go(at0(q.ks[0])); }; g.onclick = f; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); map.querySelector(`[data-i="${g.dataset.i}"]`).focus(); } }; });
    if (map.scrollWidth > map.clientWidth) map.scrollLeft = midX(ST.find(act)) * map.scrollWidth / (mx + 8) - map.clientWidth / 2;
  }

  const boxSvg = (b, why, active) => {
    const rows = b.V.length, cols = b.V[0].length, w = cols * b.cw, hh = rows * b.ch, small = b.cw < 46 || b.ch < 26, tight = !small && b.cw < 50 && !b.pct && b.V.flat().some(v => n(v).length > 4), /* לפי נבו: גודל אחיד בכל המטריצה */ hl = (why?.hl || []).filter(q => q[0] === b.id), on = (r, c) => active ? r === sel.r && c === (sweep < 0 ? sel.c : sweep) : hl.some(q => (q[1] === null || q[1] === r) && (q[2] === null || q[2] === c));
    let o = '';
    b.V.forEach((row, r) => row.forEach((v, c) => {
      if (b.hit && sweep >= 0 && c > sweep) { o += `<rect class="slot" x="${c * b.cw + 2}" y="${r * b.ch + 2}" width="${b.cw - 4}" height="${b.ch - 4}" rx="5"/>`; return; }
      const off = b.mask && c > r, x = c * b.cw, y = r * b.ch, lit = on(r, c), tab = b.hit && r === sel.r && c === B.focusColumn(sel.c, cols, sweep);
      o += `<g class="c ${lit ? 'lit' : ''} ${b.kind === 'act' && r === sel.r && b.id !== 'kT' ? 'row' : ''}" ${b.hit ? `data-r="${r}" data-c="${c}" ${tab ? 'tabindex="0" role="button"' : ''} aria-label="${W[r]}, column ${c + 1}: ${off ? 'hidden' : b.pct ? pct(v) : n(v)}. Use the arrow keys to move"` : ''}><rect x="${x + 1}" y="${y + 1}" width="${b.cw - 2}" height="${b.ch - 2}" rx="${b.ch < 26 ? 3 : 6}"/>${b.pct && !lit ? `<rect class="fill" x="${x + 1}" y="${y + 1}" width="${((b.cw - 2) * v).toFixed(1)}" height="${b.ch - 2}" rx="6"/>` : ''}<text class="${small || tight ? 's' : ''}" x="${x + b.cw / 2}" y="${y + b.ch / 2 + (small ? 5 : 6)}">${off ? '×' : b.pct ? pct(v) : n(v)}</text></g>`;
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
      ['one', 'Input X', row(R.X), 'the numbers that enter the block'], ['norm', 'Normalized', row(R.N1), 'mean 0, the same scale for every word'],
      ['qkv', 'Q, K, V', `Q: ${row(R.Q)}<br>K: ${row(R.K)}<br>V: ${row(R.V)}`, 'three new rows, from three weight matrices'],
      ['split', 'Its heads', R.heads.map((h, k) => `Head ${k + 1}: Q ${row(h.q)}, K ${row(h.k)}, V ${row(h.v)}`).join('<br>'), 'every head gets its own columns'],
      ['soft', 'Looks at', R.heads.map((h, k) => `${multi ? `Head ${k + 1}: ` : ''}${h.P[w].slice(0, w + 1).map((v, i) => `${W[i]} ${pct(v)}`).join(', ')}`).join('<br>'), 'the only place where it meets other words'],
      ['wo', 'Attention output', row(R.att), multi ? 'both heads together, after the output matrix' : 'what it collected, after the output matrix'], ['add', 'Add', row(R.X2), 'the input is added back'], ['norm2', 'Normalized', row(R.N2), 'the MLP part starts'],
      ['A', 'After A', `16 numbers, from ${n(Math.min(...R.XA[w]))} to ${n(Math.max(...R.XA[w]))}`, 'the row is 4 times longer'], ['gelu', 'After GeLU', `16 numbers, from ${n(Math.min(...R.Y[w]))} to ${n(Math.max(...R.Y[w]))}`, 'the negative numbers are almost gone'],
      ['B', 'After B', row(R.Z), 'back to 4 numbers'], ['add2', 'Output', row(R.out), 'the input of the next block'],
      ...(tp ? [['tqkv', 'On its GPU', R.heads.map((h, k) => `GPU ${k + 1}: Q ${row(h.q)}, K ${row(h.k)}, V ${row(h.v)}`).join('<br>'), 'each GPU makes only the columns of its head'], ['two', 'Partial sums', td().part.map((q, k) => `GPU ${k + 1}: ${row(q)}`).join('<br>'), 'full size, but not finished'], ['ar', 'Attention output', row(R.att), 'after the all-reduce, on both GPUs'],
        ['tA', 'Its part of XA', td().XA.map((q, k) => `GPU ${k + 1}: 8 numbers, from ${n(Math.min(...q[w]))} to ${n(Math.max(...q[w]))}`).join('<br>'), 'finished columns'], ['tB', 'Partial sums', td().Z.map((q, k) => `GPU ${k + 1}: ${row(q)}`).join('<br>'), 'full size, but not finished'], ['mar', 'Z', row(td().mZ), 'after the all-reduce, on both GPUs']] : [])].map(q => [at0(q[0]), ...q.slice(1)]).filter(q => q[0] >= 0 && q[0] <= at);
    trip.innerHTML = `<p>The journey of <b>${W[w]}</b> so far. Click a line to go back to it:</p>${T.map((q, i) => `<button type="button" data-p="${q[0]}" ${i === T.length - 1 ? 'class="now"' : ''}><b>${q[1]}</b><bdi dir="ltr">${q[2]}</bdi><span>${q[3]}</span></button>`).join('')}`;
    trip.querySelectorAll('button').forEach(b => { b.onclick = () => { pl.go(+b.dataset.p); trip.querySelector(`[data-p="${b.dataset.p}"]`)?.focus({ preventScroll: true }); map.scrollIntoView({ block: 'nearest' }); }; });
  }
  function scene(moved) {
    const boxes = pic.boxes(), hits = boxes.filter(b => b.hit && b.why); let act = hits.find(b => b.id === sel.box) || hits[0];
    if (act) { sel.box = act.id; sel.c = Math.min(sel.c, act.V[0].length - 1); }
    const why = act && act.why(sel.r, sweep < 0 ? sel.c : Math.min(sweep, act.V[0].length - 1)), vw = pic.vw || 900, foc = net.contains(document.activeElement);
    // לפי נבו (29.12.2026): בשני GPUs, אותה שורה ואותה עמודה מודגשות בשניהם בבת אחת
    const kk = act && pic.dual ? act.id.split('@')[1] : undefined, side = k => hits.filter(b => b.id.endsWith('@' + k)), twin = kk !== undefined ? side(1 - kk)[side(kk).indexOf(act)] : null; // ה-id כולל את מספר ה-GPU (Zp0@0 מול Zp1@1), ולכן מתאימים לפי המקום ברשימה
    const whyT = twin && twin.why(sel.r, Math.min(sweep < 0 ? sel.c : sweep, twin.V[0].length - 1)), whyAll = whyT ? { ...why, hl: [...why.hl, ...whyT.hl] } : why;
    net.innerHTML = `<svg viewBox="0 0 ${vw} ${pic.vh}" style="max-width:${vw}px" role="group" aria-label="Picture ${at + 1} of ${pics.length}">${(typeof pic.extra === 'function' ? pic.extra() : pic.extra || '')}${wires(boxes, act, why)}${twin ? wires(boxes, twin, whyT) : ''}${boxes.map(b => `<g class="bx ${b.kind}" data-b="${b.id}">${boxSvg(b, whyAll, act === b || twin === b)}</g>`).join('')}</svg>`;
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
    if (panes.length && !moved) paintStrip();
  }
  function draw(i) {
    const moved = i !== at; halt(); at = i; pic = pics[i]; drawMap(); hd.hidden = !pic.head;
    say.innerHTML = typeof pic.say === 'function' ? pic.say() : pic.say;
    facts.innerHTML = pic.facts.map(f => `<div><b>${f[0]}</b><span>${f[1]}</span></div>`).join('');
    big.innerHTML = `<bdi dir="ltr">${typeof pic.eq === 'function' ? pic.eq() : pic.eq}</bdi>`;
    if (moved && pic.sweep && !matchMedia('(prefers-reduced-motion: reduce)').matches) run();
    scene(moved); journey(); slide();
  }
  // המסלול: כל תמונה בחלונית משלה. החלונית הפעילה היא net עצמה, עם כל האינטראקציה. האחרות מצוירות בלי תנועה, ולחיצה עליהן עוברת אליהן
  let panes = [], auto = 0, idle = 0;
  const head1 = j => { const q = pics[j], e = typeof q.eq === 'function' ? (j === at ? q.eq() : q.eq.call(q)) : q.eq; return `<p class="pt"><b>Step ${j + 1} of ${pics.length}</b><bdi dir="ltr">${e}</bdi></p>`; };
  function still(j) {
    const q = pics[j], sw = sweep; sweep = -1;
    const o = `<svg viewBox="0 0 ${q.vw || 900} ${q.vh}" role="img" aria-label="Step ${j + 1} of ${pics.length}. Click to open it">${typeof q.extra === 'function' ? q.extra() : q.extra || ''}${q.boxes().map(b => `<g class="bx ${b.kind}" transform="translate(${b.x} ${b.y})">${boxSvg(b, null, false)}</g>`).join('')}</svg>`;
    sweep = sw; return o;
  }
  function paintStrip() {
    if (!panes.length) { panes = pics.map((_, j) => { const d = M('div', 'pane'); d.dataset.j = j; d.onclick = () => { if (j !== at) pl.go(j); }; return d; }); strip.append(...panes); }
    panes.forEach((d, j) => {
      d.classList.toggle('on', j === at); d.classList.toggle('done', j < at);
      if (j === at) { if (net.parentNode !== d) { d.innerHTML = head1(j); d.append(net); } else d.firstChild.outerHTML = head1(j); }
      else d.innerHTML = head1(j) + `<div class="net">${still(j)}</div>`;
    });
  }
  function slide() {
    paintStrip(); const two = panes[0].offsetWidth * 1.6 < strip.clientWidth, d = panes[Math.max(0, two ? at - 1 : at)];
    auto = Date.now(); strip.scrollTo({ left: d.offsetLeft - panes[0].offsetLeft, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  // גלילה ידנית: כשהגלילה נעצרת, השלב הימני שנראה הוא הפעיל
  strip.addEventListener('scroll', () => { clearTimeout(idle); idle = setTimeout(() => {
    if (Date.now() - auto < 900 || !panes.length) return;
    const w = panes[1] ? panes[1].offsetLeft - panes[0].offsetLeft : 1, k = Math.round(strip.scrollLeft / w), two = panes[0].offsetWidth * 1.6 < strip.clientWidth, j = Math.min(pics.length - 1, k + (two ? 1 : 0));
    if (j !== at) pl.go(j);
  }, 180); });
  const paintWord = api.choice(ctl, { legend: 'Follow a word', value: 2, options: W.map((t, v) => ({ v, t })), onChange: v => { halt(); sel.r = v; scene(false); journey(); } }), wordBtn = ctl.lastChild.querySelectorAll('button')[1];
  api.choice(ctl, { legend: 'Second word', value: 'cat', options: ['cat', 'dog'].map(v => ({ v, t: v })), onChange: v => { W[1] = v; wordBtn.textContent = v; R = B.run(v === 'cat' ? B.X : B.X2ND, heads); last = {}; draw(at); } });
  const paintHead = api.choice(ctl, { legend: tp ? 'GPU' : 'Head', value: 0, options: R.heads.map((q, v) => ({ v, t: String(v + 1) })), onChange: v => { head = v; last = {}; draw(at); } });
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

// לפי נבו (29.12.2026): הציור המסתעף של שני הראשים, בסגנון השקף של המרצה, בשלב TP. ראש 1 על GPU 1 וראש 2 על GPU 2, כמו ב-attention בפיגר 5b.
// כל GPU: X כולו כפול העמודות שלו ב-W_Q, W_K, W_V, attention לראש שלו, ואז כפול השורות שלו ב-W_O. כך יוצא סכום חלקי בגודל מלא, והחיבור הוא all-reduce.
// כל המספרים מ-Block.run, וסכום שני החלקים שווה בדיוק לפלט של ה-attention בבלוק הרגיל.
Views.headsTP = function (el, api) {
  const B = Block, R = B.run(B.X, 2), W = B.WORDS, cw = 50, ch = 26, f = v => String(+v.toFixed(1)).replace(/^-0$/, '0').replace('-', '−');
  const rowsO = R.heads.map((_, k) => B.WO.slice(k * B.D, (k + 1) * B.D)), part = R.heads.map((hd, k) => B.mul(hd.out, rowsO[k]));
  const mat = (V, x, y, title, cls = '') => `<g transform="translate(${x} ${y})"><text class="tt" x="${V[0].length * cw / 2}" y="-10">${title}</text>${V.map((r, i) => r.map((v, j) => `<rect class="tc ${cls}" x="${j * cw + 1}" y="${i * ch + 1}" width="${cw - 2}" height="${ch - 2}" rx="4"/><text class="tv" x="${j * cw + cw / 2}" y="${i * ch + ch / 2 + 5}">${f(v)}</text>`).join('')).join('')}</g>`;
  const arrow = (x1, y1, x2, y2) => `<path class="ta" d="M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}"/>`, sb = s => `<tspan class="sb" dy="4">${s}</tspan><tspan dy="-4">`;
  const H2 = 3 * ch, ly = [74, 250], mid = (ly[0] + ly[1] + H2) / 2 - H2 / 2;
  const xX = 70, xQ = 430, xO = 880, xR = 1030, xP = 1280, xJ = 1540, xA = 1680;
  let o = '<defs><marker id="bt" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--ink)"/></marker></defs>';
  o += W.map((t, r) => `<text class="tw" x="${xX - 10}" y="${mid + r * ch + ch / 2 + 5}">${t}</text>`).join('') + mat(R.N1, xX, mid, 'normalized X · 3×4, all of it');
  o += `<rect class="tbox" x="${xX + 4 * cw + 16}" y="${ly[0] - 22}" width="84" height="${ly[1] - ly[0] + H2 + 34}" rx="10"/><text class="tl" x="${xX + 4 * cw + 58}" y="${ly[1] + H2 + 30}">both GPUs get all of X</text>`;
  R.heads.forEach((hd, k) => {
    const y = ly[k], g = 'g' + k, yo = y + (H2 - 2 * ch) / 2;
    o += arrow(xX + 4 * cw + 4, mid + H2 / 2, xQ - 30, y + H2 / 2);
    o += `<rect class="tlane ${g}" x="${xQ - 18}" y="${y - 40}" width="${xP + 4 * cw + 30 - xQ + 18}" height="${H2 + 58}" rx="12"/><text class="th" x="${xQ - 6}" y="${y - 46}">GPU ${k + 1}: head ${k + 1}</text>`;
    ['q', 'k', 'v'].forEach((m, i) => { o += mat(hd[m], xQ + i * (2 * cw + 24), y, `${m.toUpperCase()}${k + 1} · 3×2`, g); });
    o += `<text class="tl" x="${xQ + 3 * cw + 24}" y="${y + H2 + 12}">X × columns ${2 * k + 1}–${2 * k + 2} of W${sb('Q')}, W</tspan>${sb('K')}, W</tspan>${sb('V')}</tspan></text>`;
    o += arrow(xQ + 6 * cw + 48 + 6, y + H2 / 2, xO - 10, y + H2 / 2) + `<text class="tl" x="${(xQ + 6 * cw + 54 + xO) / 2}" y="${y + H2 / 2 - 8}">attention</text>`;
    o += mat(hd.out, xO, y, `head ${k + 1} output · 3×2`, g);
    o += `<text class="top" x="${xO + 2 * cw + 25}" y="${y + H2 / 2 + 7}">×</text>` + mat(rowsO[k], xR, yo, `rows ${2 * k + 1}–${2 * k + 2} of W${sb('O')} · 2×4</tspan>`, 'w');
    o += `<text class="top" x="${xR + 4 * cw + 25}" y="${y + H2 / 2 + 7}">=</text>` + mat(part[k], xP, y, `partial sum ${k + 1} · 3×4`, g);
    o += arrow(xP + 4 * cw + 26, y + H2 / 2, xJ - 6, mid + H2 / 2);
  });
  o += `<rect class="tbox" x="${xJ - 4}" y="${ly[0] - 22}" width="84" height="${ly[1] - ly[0] + H2 + 34}" rx="10"/><text class="tl j" x="${xJ + 38}" y="${ly[1] + H2 + 30}">all-reduce: add</text>`;
  o += arrow(xJ + 80, mid + H2 / 2, xA - 8, mid + H2 / 2) + mat(R.att, xA, mid, 'attention output · 3×4');
  const sec = api.make('section', 'sim wide tptree', `<h3>Two heads on two GPUs</h3><p class="note">The same three words and the same weights as in the two-heads simulator of step 2. Head 1 runs on GPU 1 and head 2 on GPU 2. Values are rounded for display.</p>
    <div class="net tree wide2"><svg viewBox="0 0 ${xA + 4 * cw + 60} 400" role="img" aria-label="Attention cut between two GPUs. Both GPUs get all of normalized X. GPU 1 uses columns 1 and 2 of W Q, W K and W V and computes head 1. GPU 2 uses columns 3 and 4 and computes head 2. Each GPU multiplies its head output by its two rows of W O and gets a partial sum of full size. An all-reduce adds the two partial sums into the attention output.">${o}</svg></div>
    <p class="say">Each GPU computes <b>whole heads</b>, and does not need the other GPU until the end. Its rows of W<sub>O</sub> turn its head into a <b>partial sum</b> of full size, 3×4. The all-reduce adds the two partial sums, and the result is exactly the attention output of one GPU.</p>`);
  el.append(sec);
};
