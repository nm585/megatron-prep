// אחראי: Claude. הסימולטור של TP, משותף להכנה בבית ולשיעור. מחזיר פונקציית ניקוי.
window.Views = window.Views || {};
Views.tp = function (el, api, opts = {}) { // opts.fixed: בשיעור מספר ה-GPUs קבוע, בלי בחירה
  const sim = api.make('section', 'sim', '<h3>Try it: cut the matrices</h3><p class="note">A small MLP block with real numbers, for one token. Each colour is a different GPU.</p>');
  const ctl = api.make('div', 'ctl'), stage = api.make('div'), say = api.make('p', 'say'), ph = api.make('div'), facts = api.make('div', 'facts');
  say.setAttribute('aria-live', 'polite'); sim.append(ctl, stage, say, ph, facts); el.append(sim);
  let t = 2, way = 'cols', pl;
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
    return { text, draw(i) {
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
    if (t === 1) return { text: ['With one GPU there is nothing to cut. Choose 2 or 4.', 'The whole computation is in one place, so GeLU sees the full sum and the result is right.'], draw(i) {
      return i === 0 ? `<div class="eq">${mx(L('X'), TP.X)}${mx(L('A'), TP.A)}</div>` : `<div class="eq">${mx(L('XA'), one.XA)}${mx('After ' + L('GeLU'), one.Y)}</div>`;
    } };
    const text = [
      `This time cut A by rows. Each GPU gets ${4 / t} rows, and only the matching part of X.`,
      'Every cell of XA is a sum over all the rows of A. So each GPU has only a partial sum in every cell, and no cell is final yet.',
      'First we try the tempting way: each GPU applies GeLU to its own partial sum, and only then we add up.',
      'Compare with one GPU. The red cells are wrong: the GeLU of a sum is not the sum of GeLUs.',
      'The fix: first add up the partial sums, and only then apply GeLU. Now every cell matches one GPU. The price is extra communication in the middle of the block.',
      'Now the block can go on as usual: multiply by B. The output is identical to a single GPU. But the GPUs had to talk in the middle of the block, before GeLU.'];
    return { text, draw(i) {
      if (i === 0) return `<div class="eq">${mx(L('X'), TP.X, '', (a, j) => 'c' + Math.floor(j / (4 / t)))}${mx(L('A'), TP.A, '', a => 'c' + Math.floor(a / (4 / t)))}</div>`;
      if (i === 1) return `<div class="tpg">${r.parts.map((p, k) => card(k, mx('Partial sum of ' + L('XA'), p.XA, 'g' + k))).join('')}</div>`;
      if (i === 2) return `<div class="tpg">${r.parts.map((p, k) => card(k, mx('Partial sum of ' + L('XA'), p.XA, 'g' + k) + mx(L('GeLU') + ' of my partial sum', p.Y, 'g' + k))).join('')}</div>`;
      if (i === 3) return `<div class="eq">${mx('Wrong: ' + L('GeLU') + ', then add up', r.wrong, '', bad)}${mx('Check: one ' + L('GPU'), one.Y)}</div>`;
      if (i === 4) return `<div class="eq">${mx('Add up first: ' + L('XA') + ' in full', r.sum)}${mx('Right: then ' + L('GeLU'), r.right)}${mx('Check: one ' + L('GPU'), one.Y)}</div>`;
      return `<div class="eq">${mx(L('Y') + ', from the right order', r.right)}${mx(L('B'), TP.B)}${mx('The output ' + L('Z'), r.Z)}${mx('Check: one ' + L('GPU'), one.Z)}</div>`;
    } };
  }
  function build() {
    pl?.stop(); ph.replaceChildren(); const m = way === 'cols' ? cols() : rows();
    pl = api.player(ph, { count: m.text.length, ms: 4500, draw: i => { stage.innerHTML = m.draw(i); say.innerHTML = m.text[i]; } });
    facts.innerHTML = `<div><b>${way === 'cols' ? 64 / t : 32 / t}</b><span>weights on each GPU, out of ${way === 'cols' ? 64 : 'the 32 in A'}</span></div><div><b>${way === 'cols' ? 'All' : `<bdi>1/${t}</bdi>`}</b><span>of the input X is on every GPU</span></div><div><b>${t === 1 ? 'No' : 'Yes'}</b><span>${way === 'cols' ? 'results must be added up at the end of the block' : 'results must be added up before GeLU'}</span></div>`;
  }
  if (!opts.fixed) api.choice(ctl, { legend: 'Number of GPUs', value: t, options: [1, 2, 4].map(v => ({ v, t: String(v) })), onChange: v => { t = v; build(); } });
  api.choice(ctl, { legend: 'Cut A', value: way, options: [{ v: 'cols', t: 'By columns' }, { v: 'rows', t: 'By rows' }], onChange: v => { way = v; build(); } });
  build();
  return () => pl.stop();
};
