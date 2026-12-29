// אחראי: Claude. הסימולטור של DP, משותף להכנה בבית ולשיעור. מחזיר פונקציית ניקוי.
window.Views = window.Views || {};
Views.dp = function (el, api, opts = {}) { // opts.fixed: בשיעור מספר ה-GPUs קבוע, בלי בחירה
  const sim = api.make('section', 'sim', '<h3>Try it: split a batch across GPUs</h3><p class="note">One training step on one batch of 16 examples, numbered 1 to 16. To keep the numbers real and small, our model is one layer with a 2×2 weight matrix W. Each example is a row x of 2 numbers, and the layer computes Y = X · W. Here the full model is the whole matrix: all 4 weights. A real model has billions of weights in many such matrices. “Full model” means that each GPU holds all of them, exactly as one GPU would.</p>');
  const ctl = api.make('div', 'ctl'), nums = api.make('p', 'nums'), head = api.make('h4', 'phase'), stage = api.make('div'), say = api.make('p', 'say'), ph = api.make('div'), facts = api.make('div', 'facts');
  // לפי זיו (28.12.2026): כותרת לכל שלב, ומה קורה בו, מעל הציור
  say.setAttribute('aria-live', 'polite'); sim.append(ctl, nums, head, say, stage, ph, facts); el.append(sim);
  let n = 4, sync = true, pl;
  // לפי דרישת המרצה (29.12.2026): מטריצה במקום משקל אחד, וכותרת על ה-batch
  const mx = M => { const int = M.flat().every(v => Math.abs(v - Math.round(v)) < 0.005); return `<span class="mx${int ? '' : ' wide'}" style="grid-template-columns:repeat(${M[0].length},auto)">${M.flat().map(v => `<i>${(Math.abs(v) < 0.005 ? 0 : v).toFixed(int ? 0 : 2).replace('-', '−')}</i>`).join('')}</span>`; }, ex = (l, id, row) => `<span class="exb" dir="ltr"><i>${l}<sub>${id}</sub></i>${mx([row])}</span>`, // לפי נבו (29.12.2026): כל דוגמה במלבן סגול דהוי משלה, ו-x עם המספר שלה
    exs = (l, ids, M) => `<div class="exl">${M.map((row, j) => ex(l, ids[j].id, row)).join('')}</div>`,
    // לפי נבו (29.12.2026): ה-forward הוא כפל מטריצות: X (שורה לכל דוגמה) × W = Y. לחיצה על מספר ב-Y מראה שורה כפול עמודה
    lmx = (l, ids, M, k, y) => `<span class="lmx" dir="ltr" style="grid-template-columns:auto repeat(${M[0].length},auto)">${M.map((row, j) => `<i class="exn">${l}<sub>${ids[j].id}</sub></i>${row.map((v, c) => y ? `<i class="yv" tabindex="0" role="button" data-k="${k}" data-r="${j}" data-c="${c}" aria-label="y${ids[j].id}, column ${c + 1}: ${v}. Show the calculation">${v}</i>` : `<i>${v}</i>`).join('')}`).join('')}</span>`,
    eqm = (k, ids, X, W, Y) => `<div class="eqm"><div><span class="lab">X · ${X.length}×2</span>${lmx('x', ids, X, k)}</div><span class="op">×</span><div><span class="lab">W · 2×2</span>${mx(W)}</div><span class="op">=</span><div><span class="lab">Y · ${Y.length}×2</span>${lmx('y', ids, Y, k, 1)}</div></div><p class="calc" data-k="${k}">Click a number in Y to see its row × column.</p>`,
    dots = (a, c = '') => `<div class="dots" dir="ltr">${a.map(s => `<i class="${c}">${s.id}</i>`).join('')}</div>`;
  function build() {
    pl?.stop(); ph.replaceChildren();
    const r = DP.stepM(Array(n).fill(DP.W0), { sync }), many = n > 1;
    const text = [
      `The whole batch is waiting outside. ${many ? `Each of the ${n} GPUs already has a full copy of the model: the same weight matrix W.` : 'One GPU holds the whole model.'}`,
      many ? `Split the examples: each GPU gets ${16 / n} rows of the batch, a ${16 / n}×2 matrix X. The model was not split, only the data.` : 'The single GPU gets all 16 rows, a 16×2 matrix X.',
      many ? 'Forward: each GPU computes Y = X · W on its own rows. Backward: it compares Y with the right answers and gets its gradient G, a 2×2 matrix, the same size as W. The gradients differ, because the examples differ.' : 'Forward: Y = X · W on all 16 rows. Backward: one gradient G, a 2×2 matrix, the same size as W.',
      !many ? 'There is no other GPU to share with, so there is no all-reduce. This is the gradient of the whole batch.' : sync ? 'All-reduce: every GPU gets the average of the gradient matrices, number by number. This is exactly the gradient one GPU would compute on the whole batch.' : 'This time you skipped the all-reduce. Each GPU is left with its own gradient.',
      !many ? `Every weight in W is updated: W becomes W − ${r.lr} · G.` : sync ? `Every GPU updates its whole matrix with the same average: W becomes W − ${r.lr} · G. All copies stay identical. On to the next batch.` : 'The copies are no longer identical. From now on each GPU trains a different model, which is not the training we wanted.'];
    const titles = ['Step 1 of 5: one batch, and the GPUs', 'Step 2 of 5: split the examples', 'Step 3 of 5: forward and backward on each GPU', many ? 'Step 4 of 5: all-reduce the gradients' : 'Step 4 of 5: one gradient', 'Step 5 of 5: update the weights'];
    nums.innerHTML = `<bdi dir="ltr">1 batch · 16 examples · ${n} ${many ? 'GPUs' : 'GPU'} · ${16 / n} examples per GPU</bdi>`;
    const draw = i => {
      head.textContent = titles[i];
      stage.innerHTML = (i === 0 ? `<div class="pool"><b class="pool-t">The batch: 16 examples. Each example is a row x of 2 numbers</b><div class="exs">${DP.MDATA.map(e => ex('x', e.id, e.x)).join('')}</div></div>` : '') + `<div class="gpus dpg n${n}">${r.local.map((g, k) => {
        const w = i === 4 ? r.next[k] : DP.W0, val = i < 2 ? ['', ''] : i === 2 ? ['', `My gradient G ${mx(g)}`] : i === 3 ? (sync ? ['hot', `Average gradient G ${mx(r.avg)}`] : ['', `My gradient G ${mx(g)}`]) : (sync || !many ? ['hot', 'Weights updated'] : ['bad', 'Copies differ']);
        const ids = r.shards[k], from = ids[0].id, to = ids.at(-1).id, X = `<div class="xm"><span class="lab">Examples ${from}–${to}: X</span>${exs('x', ids, r.X[k])}</div>`;
        return `<div class="gpu"><b><bdi>GPU ${k + 1}</bdi></b><div class="model"><span>Full model: all weights</span><span class="mw">W = ${mx(w)}</span></div>${i === 0 ? '' : i === 2 ? `<span class="lab">Examples ${from}–${to}: Y = X × W, a matrix multiplication</span>${eqm(k, ids, r.X[k], DP.W0, r.Y[k])}` : X}<div class="val ${val[0]}">${val[1]}</div></div>`;
      }).join('')}</div>`;
      say.innerHTML = text[i];
    };
    stage.onclick = stage.onkeydown = e => {
      const t = e.target.closest?.('.yv'); if (!t || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault?.();
      const k = +t.dataset.k, j = +t.dataset.r, c = +t.dataset.c, X = r.X[k], W = DP.W0, id = r.shards[k][j].id;
      stage.querySelectorAll('.yv.on').forEach(q => q.classList.remove('on')); t.classList.add('on');
      stage.querySelector(`.calc[data-k="${k}"]`).innerHTML = `<bdi dir="ltr">Row x<sub>${id}</sub> × column ${c + 1} of W: ${X[j].map((v, q) => `${v}·${W[q][c]}`).join(' + ')} = <b>${r.Y[k][j][c]}</b></bdi>`;
    };
    pl = api.player(ph, { count: 5, draw, ms: 3200 });
    facts.innerHTML = `<div><b>1</b><span>batch of 16 examples in this step</span></div><div><b>${16 / n}</b><span>examples per GPU</span></div><div><b>${many ? 1 : 0}</b><span>all-reduce in this step</span></div><div><b>100%</b><span>of the model in every GPU’s memory</span></div><div><b><bdi>${n}×</bdi></b><span>ideal speedup, without communication time</span></div>`;
  }
  if (!opts.fixed) api.choice(ctl, { legend: 'Number of GPUs', value: n, options: [1, 2, 4, 8].map(v => ({ v, t: String(v) })), onChange: v => { n = v; build(); } });
  api.choice(ctl, { legend: 'All-reduce of the gradients', value: true, options: [{ v: true, t: 'All-reduce' }, { v: false, t: 'Skip the all-reduce' }], onChange: v => { sync = v; build(); if (n > 1) pl.go(4); } });
  build();
  return () => pl.stop();
};
