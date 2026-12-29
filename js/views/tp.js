// אחראי: Claude. הסימולטור של TP, משותף להכנה בבית ולשיעור. מחזיר פונקציית ניקוי.
window.Views = window.Views || {};
Views.tp = function (el, api, opts = {}) { // opts.fixed: בשיעור מספר ה-GPUs קבוע, בלי בחירה
  const sim = api.make('section', 'sim wide', '<h3>Try it: cut the matrices</h3><p class="note">A small MLP block with real numbers, for one token. Each colour is a different GPU.</p>');
  const ctl = api.make('div', 'ctl'), say = api.make('p', 'say'), ph = api.make('div'), facts = api.make('div', 'facts');
  // לפי נבו (29.12.2026): כל השלבים על מסלול אחד לרוחב, כדי לראות איך כל שלב ממשיך את הקודם (Views.strip)
  let t = 2, way = 'cols', pl, m;
  const strip = Views.strip({ count: () => m.text.length, head: j => `<span>${m.titles[j]}</span>`, body: j => `<div class="pv">${m.draw(j)}</div>`, pick: j => pl.go(j) });
  say.setAttribute('aria-live', 'polite'); sim.append(ctl, say, ph, strip.el, facts); el.append(sim);
  const fmt = v => Number.isInteger(v) ? String(v).replace('-', '−') : v.toFixed(2).replace('-', '−').replace('−0.00', '0.00');
  // cls(r,c) מחזיר מחלקה לכל תא
  const mx = (name, M, cls = '', cell) => `<div><span class="lab">${name}</span><div class="mx ${M.flat().every(Number.isInteger) ? '' : 'wide'} ${cls}" style="grid-template-columns:repeat(${M[0].length},auto)">${M.map((r, i) => r.map((v, j) => `<i class="${cell ? cell(i, j) : ''}">${fmt(v)}</i>`).join('')).join('')}</div></div>`;
  const L = s => `<bdi>${s}</bdi>`, one = TP.single();
  const card = (k, inner) => `<div class="gpu"><b><bdi>GPU ${k + 1}</bdi></b><div class="eq">${inner}</div></div>`;
  function cols() {
    const r = TP.byColumns(t), own = n => (i, j) => 'c' + Math.floor((n === 'A' ? j : i) / (8 / t));
    const text = [
      t === 1 ? 'No split: one GPU holds both matrices.' : `Cut A by columns and B by rows. Each GPU gets ${8 / t} columns and ${8 / t} rows.`,
      'Each GPU gets the <b>whole input</b> X and multiplies it by its own columns. The result is complete, final columns of XA.',
      'Every column is already final, so each GPU applies GeLU to its own part, without talking to anyone.',
      t === 1 ? 'Multiply by B to get the output.' : 'Each GPU multiplies by the rows of B that match the columns it already has. The output has full size, but it is only a <b>partial sum</b>.',
      t === 1 ? 'This is the output of the block.' : 'Only here do they have to talk: add up the partial sums. The result is identical to a single GPU, and everyone gets it as the input to the next block.'];
    const titles = t === 1 ? ['No cut', 'X × A', 'GeLU', '× B', 'The output'] : ['Cut A by columns, B by rows', 'X × my columns of A', 'GeLU on my part', '× my rows of B: partial sums', 'Add up the partial sums'];
    return { text, titles, draw(i) {
      if (i === 0) return `<div class="eq">${mx(L('X') + ', the input', TP.X)}${mx(L('A'), TP.A, '', own('A'))}${mx(L('B'), TP.B, '', own('B'))}</div>`;
      const cards = r.parts.map((p, k) => card(k, i === 1 ? mx(L('X') + ' in full', TP.X) + mx('My columns of ' + L('A'), p.Ai, 'g' + k) + mx('My part of ' + L('XA'), p.XA, 'g' + k)
        : i === 2 ? mx('My part of ' + L('XA'), p.XA, 'g' + k) + mx('After ' + L('GeLU') + ': my part of ' + L('Y'), p.Y, 'g' + k)
        : i === 3 ? mx('My part of ' + L('Y'), p.Y, 'g' + k) + mx('My rows of ' + L('B'), p.Bi, 'g' + k) + mx(t === 1 ? L('Z') : 'Partial sum', p.Z, 'g' + k)
        : mx(t === 1 ? L('Z') : 'Partial sum', p.Z, 'g' + k))).join('');
      return `<div class="tpg">${cards}</div>` + (i === 4 ? `<div class="eq">${mx(t === 1 ? 'The output ' + L('Z') : 'All parts added up', r.Z)}${t === 1 ? '' : mx('Check: one ' + L('GPU') + '', one.Z)}</div>` : '');
    } };
  }
  function rows() {
    const r = TP.byRows(t), bad = (a, j) => Math.abs(r.wrong[0][j] - r.right[0][j]) > 0.005 ? 'bad' : '';
    // קודם הדרך השגויה (GeLU לפני החיבור) ושהיא שגויה, ואז ממשיכים בסדר הנכון עד הפלט
    if (t === 1) return { text: ['With one GPU there is nothing to cut. Choose 2 or 4.', 'The whole computation is in one place, so GeLU sees the full sum and the result is right.'], titles: ['No cut', 'XA, then GeLU'], draw(i) {
      return i === 0 ? `<div class="eq">${mx(L('X'), TP.X)}${mx(L('A'), TP.A)}</div>` : `<div class="eq">${mx(L('XA'), one.XA)}${mx('After ' + L('GeLU'), one.Y)}</div>`;
    } };
    const text = [
      `This time cut A by rows. Each GPU gets ${4 / t} rows, and only the matching part of X.`,
      'Every cell of XA is a sum over all the rows of A. So each GPU has only a partial sum in every cell, and no cell is final yet.',
      'First we try the tempting way: each GPU applies GeLU to its own partial sum, and only then we add up.',
      'Compare with one GPU. The red cells are wrong: the GeLU of a sum is not the sum of GeLUs.',
      'The fix: first add up the partial sums, and only then apply GeLU. Now every cell matches one GPU. The price is extra communication in the middle of the block.',
      'Now the block can go on as usual: multiply by B. The output is identical to a single GPU. But the GPUs had to talk in the middle of the block, before GeLU.'];
    const titles = ['Cut A by rows', 'Partial sums of XA', 'GeLU first: the tempting way', 'Compare with one GPU', 'Add up first, then GeLU', '× B: the output'];
    return { text, titles, draw(i) {
      if (i === 0) return `<div class="eq">${mx(L('X'), TP.X, '', (a, j) => 'c' + Math.floor(j / (4 / t)))}${mx(L('A'), TP.A, '', a => 'c' + Math.floor(a / (4 / t)))}</div>`;
      if (i === 1) return `<div class="tpg">${r.parts.map((p, k) => card(k, mx('Partial sum of ' + L('XA'), p.XA, 'g' + k))).join('')}</div>`;
      if (i === 2) return `<div class="tpg">${r.parts.map((p, k) => card(k, mx('Partial sum of ' + L('XA'), p.XA, 'g' + k) + mx(L('GeLU') + ' of my partial sum', p.Y, 'g' + k))).join('')}</div>`;
      if (i === 3) return `<div class="eq">${mx('Wrong: ' + L('GeLU') + ', then add up', r.wrong, '', bad)}${mx('Check: one ' + L('GPU'), one.Y)}</div>`;
      if (i === 4) return `<div class="eq">${mx('Add up first: ' + L('XA') + ' in full', r.sum)}${mx('Right: then ' + L('GeLU'), r.right)}${mx('Check: one ' + L('GPU'), one.Y)}</div>`;
      return `<div class="eq">${mx(L('Y') + ', from the right order', r.right)}${mx(L('B'), TP.B)}${mx('The output ' + L('Z'), r.Z)}${mx('Check: one ' + L('GPU'), one.Z)}</div>`;
    } };
  }
  function build() {
    pl?.stop(); ph.replaceChildren(); m = way === 'cols' ? cols() : rows();
    pl = api.player(ph, { count: m.text.length, ms: 4500, draw: i => { strip.show(i); say.innerHTML = m.text[i]; } });
    facts.innerHTML = `<div><b>${way === 'cols' ? 64 / t : 32 / t}</b><span>weights on each GPU, out of ${way === 'cols' ? 64 : 'the 32 in A'}</span></div><div><b>${way === 'cols' ? 'All' : `<bdi>1/${t}</bdi>`}</b><span>of the input X is on every GPU</span></div><div><b>${t === 1 ? 'No' : 'Yes'}</b><span>${way === 'cols' ? 'results must be added up at the end of the block' : 'results must be added up before GeLU'}</span></div>`;
  }
  if (!opts.fixed) api.choice(ctl, { legend: 'Number of GPUs', value: t, options: [1, 2, 4].map(v => ({ v, t: String(v) })), onChange: v => { t = v; build(); } });
  api.choice(ctl, { legend: 'Cut A', value: way, options: [{ v: 'cols', t: 'By columns' }, { v: 'rows', t: 'By rows' }], onChange: v => { way = v; build(); } });
  build();
  return () => pl.stop();
};

// לפי זיו ונבו (29.12.2026): השרטוט מהשקף של המרצה. X כפול W, חתוך בין 2 GPUs פעם לפי עמודות ופעם לפי שורות.
// opts.names: בשיעור כותבים את שמות פעולות התקשורת. בבית רק all-reduce (גבול ההוראה ב-AGENTS.md).
Views.tpBasic = function (el, api, opts = {}) {
  const N = !!opts.names, L = s => `<bdi>${s}</bdi>`;
  const mx = (name, M, cls = '', cell) => `<div><span class="lab">${name}</span><div class="mx ${cls}" style="grid-template-columns:repeat(${M[0].length},auto)">${M.map((r, i) => r.map((v, j) => `<i class="${cell ? cell(i, j) : ''}">${v}</i>`).join('')).join('')}</div></div>`;
  const shape = M => `<bdi>${M.length}×${M[0].length}</bdi>`, op = s => `<span class="op">${s}</span>`;
  const card = (k, p, names) => `<div class="gpu"><b><bdi>GPU ${k + 1}</bdi></b><div class="eq">${mx(names[0] + ' · ' + shape(p.X), p.X, 'g' + k)}${op('×')}${mx(names[1] + ' · ' + shape(p.W), p.W, 'g' + k)}${op('=')}${mx(names[2] + ' · ' + shape(p.Y), p.Y, 'g' + k)}</div></div>`;
  const X = TP.CX, W = TP.CW, Y = TP.mul(X, W), c = TP.colLinear(), r = TP.rowLinear();
  const whole = `<div class="eq">${mx(L('X') + ' · ' + shape(X), X)}${op('×')}${mx(L('W') + ' · ' + shape(W), W)}${op('=')}${mx(L('Y') + ' · ' + shape(Y), Y)}</div>`;
  const sec = api.make('section', 'sim tpb', `<h3>Two ways to cut one matrix multiplication</h3>
    <p class="note">The same small example twice: ${L('X')} times ${L('W')}, cut between 2 GPUs. The darker colour is GPU 1, the lighter one is GPU 2.</p>
    <p>On one GPU:</p>${whole}
    <h4>1. Cut ${L('W')} by columns</h4>
    <p>${N ? 'Broadcast' : 'Copy'}: each GPU gets the <b>whole input</b> ${L('X')} and one column of ${L('W')}. Each GPU computes one full column of ${L('Y')}.</p>
    <div class="tpg">${c.parts.map((p, k) => card(k, p, [L('X') + ', all of it', L('W') + `<sub>${k}</sub>`, L('Y') + `<sub>${k}</sub>`])).join('')}</div>
    <p class="join">${N ? 'All-gather' : 'Put the parts side by side'}: column ${L('Y₀')} next to column ${L('Y₁')}.</p>
    <div class="eq">${mx(L('Y') + ' · ' + shape(c.Y), c.Y, '', (i, j) => 'c' + j)}</div>
    <h4>2. Cut ${L('W')} by rows</h4>
    <p>${N ? 'Scatter' : 'Split the input'}: each GPU gets one row of ${L('W')} and only the <b>matching column</b> of ${L('X')}. Each GPU computes a full-size ${L('Y')}, but it is only a <b>partial sum</b>.</p>
    <div class="tpg">${r.parts.map((p, k) => card(k, p, [L('X') + `<sub>${k}</sub>`, L('W') + `<sub>${k}</sub>`, L('Y') + `<sub>${k}</sub>`])).join('')}</div>
    <p class="join">All-reduce: add ${L('Y₀')} + ${L('Y₁')}, number by number. Every GPU gets the sum.</p>
    <div class="eq">${mx(L('Y') + ' · ' + shape(r.Y), r.Y)}</div>
    <p class="note">Both ways give exactly the same ${L('Y')} as one GPU. In the MLP below, ${L('A')} is cut by columns and ${L('B')} by rows, one after the other. So the columns from the first cut go straight into the second cut, and the GPUs talk only once, at the end.</p>`);
  el.append(sec);
};
