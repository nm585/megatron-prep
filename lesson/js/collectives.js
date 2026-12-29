// אחראי: Claude. לפי נבו (29.12.2026): כל GPU מראה מה יש לו לפני ואחרי, עם מספרים, ואיפה Megatron משתמש בכל פעולה.
// הלוגיקה ב-sims/exchange.js. המטריצות באותו סגנון תאים כמו ב-DP וב-TP.
window.collectivesSim = function (el, api) {
  const INFO = {
    send: { axis: 'pp', name: 'Point-to-point (send/recv)', where: '<b>In Megatron: between pipeline stages.</b> The paper calls this <i>point-to-point communication</i>. One GPU sends to one GPU in the next stage. Activations go forward. In the backward pass, gradients come back.',
      text: ['Before: stage 1 (GPU 1 and GPU 2) finished its layers for one microbatch. Stage 2 (GPU 3 and GPU 4) holds nothing yet.',
        'Forward pass: each GPU in stage 1 sends its activations to its partner in stage 2. The highlighted numbers just arrived. The senders keep their copy.',
        'Backward pass: stage 2 computed the gradients and sends them back the same way. Each send goes to one GPU only.'] },
    reduce: { axis: '', name: 'All-reduce', where: '<b>In Megatron: in two places.</b> Inside a tensor group, it adds the partial sums of a layer: 2 all-reduces in the forward pass and 2 in the backward pass of every layer. Across data-parallel copies, it averages the gradients once per batch.',
      text: ['Before: every GPU holds a partial sum of the same result. Each one alone is not the answer.',
        'First exchange: GPU 1 and GPU 2 swap and add, and so do GPU 3 and GPU 4. Each GPU shows what it had, what it got, and the sum.',
        'Second exchange: the pairs swap their sums and add again. Now every GPU holds the full sum. It has the same size as each part: only two numbers.'] },
    gather: { axis: 'tp', name: 'All-gather', where: '<b>In Megatron: in the scatter/gather optimization (§4.1).</b> The GPUs of a tensor group each hold one piece of the same activation. All-gather puts the whole activation back on every GPU.',
      text: ['Before: every GPU holds one column of a 2×4 matrix. The empty cells are the columns it does not have.',
        'First exchange: each pair swaps pieces. Nothing is added, the pieces are only collected. The highlighted column just arrived.',
        'Second exchange: the pairs swap everything they collected. Every GPU holds the whole matrix, 4 times more data than at the start.'] },
  };
  const M = api.make, sim = M('section', 'sim xg-sim', '<h3>Simulator: what moves between the GPUs</h3><p class="note">Four GPUs with small numbers. Each card shows what the GPU holds. Highlighted numbers just arrived. Click a GPU to follow it.</p>');
  const ctl = M('div', 'ctl'), where = M('p', 'xg-where'), head = M('h4', 'phase'), say = M('p', 'say'), grid = M('div', 'xg'), ph = M('div'), info = M('p', 'note'), facts = M('div', 'facts');
  say.setAttribute('aria-live', 'polite'); info.setAttribute('role', 'status'); sim.append(ctl, where, head, say, grid, ph, info, facts); el.append(sim);
  let mode = 'send', frames, pl, at = 0, sel = 0;
  const fmt = v => v === null ? '' : String(v).replace('-', '−');
  const mx = (M, fresh) => `<span class="mx" style="grid-template-columns:repeat(${M[0].length},auto)">${M.map(r => r.map((v, j) => `<i class="${v === null ? 'nil' : fresh === true || (Array.isArray(fresh) && fresh.includes(j)) ? 'new' : ''}">${fmt(v)}</i>`).join('')).join('')}</span>`;
  const role = g => mode === 'send' ? `Stage ${g < 2 ? 1 : 2}` : mode === 'reduce' ? 'One group of 4' : 'Tensor group';
  const vec = M => '[' + M.map(r => r.map(fmt).filter(Boolean).join(', ')).join('; ') + ']';
  function draw(i) {
    at = i; const f = frames[i], I = INFO[mode];
    head.textContent = i === 0 ? 'Before' : i === frames.length - 1 ? `After: exchange ${i} of ${frames.length - 1}` : `Exchange ${i} of ${frames.length - 1}`;
    say.textContent = I.text[i];
    grid.className = 'xg' + (mode === 'send' ? ' stages' : '');
    grid.innerHTML = f.items.map((items, g) => {
      const got = f.pairs.find(p => p[1] === g), sent = f.pairs.find(p => p[0] === g && mode === 'send');
      return `<button type="button" class="xgpu${g === sel ? ' on' : ''}" data-g="${g}" aria-pressed="${g === sel}"><span class="xh"><b>GPU ${g + 1}</b><span>${role(g)}</span></span>${got ? `<span class="xin ${I.axis}">← from GPU ${got[0] + 1}</span>` : sent ? `<span class="xin out ${I.axis}">→ to GPU ${sent[1] + 1}</span>` : ''}${items.length ? items.map(it => `<span class="xit"><span class="lab">${it.label}</span>${mx(it.M, it.fresh)}</span>`).join('') : '<span class="xit"><span class="lab">Nothing yet</span></span>'}</button>`;
    }).join('');
    grid.querySelectorAll('button').forEach(b => { b.onclick = () => { sel = +b.dataset.g; draw(at); }; });
    const mine = f.items[sel], got = f.pairs.find(p => p[1] === sel);
    info.innerHTML = `<b>GPU ${sel + 1}:</b> ` + (!mine.length ? 'holds nothing yet.'
      : mode === 'reduce' && got ? `had ${vec(mine[0].M)}, got ${vec(mine[1].M)} from GPU ${got[0] + 1}, and now holds ${vec(mine[2].M)}.`
      : got ? `got data from GPU ${got[0] + 1}. It now holds ${mine.map(it => `${it.label.toLowerCase()} ${vec(it.M)}`).join(' and ')}.`
      : `holds ${mine.map(it => `${it.label.toLowerCase()} ${vec(it.M)}`).join(' and ')}.`);
    const sent = frames.slice(1, i + 1).reduce((s, x) => s + x.pairs.length, 0);
    facts.innerHTML = `<div><b><bdi>${sent}</bdi></b><span>${sent === 1 ? 'transfer' : 'transfers'} so far, each from one GPU to one GPU</span></div>` + (mode === 'send' ? '<div><b>One partner</b><span>each GPU talks only to its partner in the next or previous stage</span></div>'
      : mode === 'reduce' ? '<div><b>2 numbers</b><span>on each GPU at the end: the sum has the same size as each part</span></div>' : '<div><b>4×</b><span>more data on each GPU at the end than at the start</span></div>');
  }
  const start = () => { pl?.stop(); ph.textContent = ''; frames = Exchange.frames(mode); const I = INFO[mode]; where.innerHTML = I.where; where.dataset.axis = I.axis; pl = api.player(ph, { count: frames.length, draw, ms: 4200 }); };
  api.choice(ctl, { legend: 'Operation', value: mode, options: [{ v: 'send', t: 'Point-to-point (send/recv)' }, { v: 'reduce', t: 'All-reduce' }, { v: 'gather', t: 'All-gather' }], onChange: v => { mode = v; sel = 0; start(); } });
  start();
  return () => pl.stop();
};
