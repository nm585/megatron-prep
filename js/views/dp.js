// אחראי: Claude. הסימולטור של DP, משותף להכנה בבית ולשיעור. מחזיר פונקציית ניקוי.
window.Views = window.Views || {};
Views.dp = function (el, api, opts = {}) { // opts.fixed: בשיעור מספר ה-GPUs קבוע, בלי בחירה
  const sim = api.make('section', 'sim', '<h3>Try it: split a batch across GPUs</h3><p class="note">One training step on one batch of 16 examples, numbered 1 to 16. To keep the numbers real and simple, our model has a single weight: y = w·x. A real model has billions of weights. “Full model” means that each GPU holds all of them, every layer and every weight, exactly as one GPU would.</p>');
  const ctl = api.make('div', 'ctl'), nums = api.make('p', 'nums'), head = api.make('h4', 'phase'), stage = api.make('div'), say = api.make('p', 'say'), ph = api.make('div'), facts = api.make('div', 'facts');
  // לפי זיו (28.12.2026): כותרת לכל שלב, ומה קורה בו, מעל הציור
  say.setAttribute('aria-live', 'polite'); sim.append(ctl, nums, head, say, stage, ph, facts); el.append(sim);
  let n = 4, sync = true, pl;
  const f = v => `<bdi>${v.toFixed(2)}</bdi>`, dots = (a, c = '') => `<div class="dots" dir="ltr">${a.map(s => `<i class="${c}">${s.id}</i>`).join('')}</div>`;
  function build() {
    pl?.stop(); ph.replaceChildren();
    const r = DP.step(Array(n).fill(1), { sync }), many = n > 1;
    const text = [
      `The whole batch is waiting outside. ${many ? `Each of the ${n} GPUs already has a full copy of the model, with the same weight.` : 'One GPU holds the whole model.'}`,
      many ? `Split the examples: ${16 / n} per GPU. The model was not split, only the data.` : 'The single GPU gets all 16 examples.',
      many ? 'Each GPU runs forward and backward on its own examples. The gradients come out different because the examples are different.' : 'Forward and backward over all the examples give one gradient.',
      !many ? 'There is no other GPU to share with, so there is no all-reduce. This is the gradient of the whole batch.' : sync ? `All-reduce: every GPU gets the average, ${f(r.avg)}. This is exactly the gradient one GPU would compute on the whole batch.` : 'This time you skipped the all-reduce. Each GPU is left with its own gradient.',
      !many ? `The weight is updated to ${f(r.next[0])}.` : sync ? 'All copies make the same update and stay identical. On to the next batch.' : 'The copies are no longer identical. From now on each GPU trains a different model, which is not the training we wanted.'];
    const titles = ['Step 1 of 5: one batch, and the GPUs', 'Step 2 of 5: split the examples', 'Step 3 of 5: forward and backward on each GPU', many ? 'Step 4 of 5: all-reduce the gradients' : 'Step 4 of 5: one gradient', 'Step 5 of 5: update the weight'];
    nums.innerHTML = `<bdi dir="ltr">1 batch · 16 examples · ${n} ${many ? 'GPUs' : 'GPU'} · ${16 / n} examples per GPU</bdi>`;
    const draw = i => {
      head.textContent = titles[i];
      stage.innerHTML = (i === 0 ? `<div class="pool">${dots(DP.DATA)}</div>` : '') + `<div class="gpus n${n}">${r.local.map((g, k) => {
        const w = i === 4 ? r.next[k] : 1, val = i < 2 ? ['', ''] : i === 2 ? ['', `My gradient: ${f(g)}`] : i === 3 ? (sync ? ['hot', `Gradient: ${f(r.avg)}`] : ['', `My gradient: ${f(g)}`]) : (sync || !many ? ['hot', 'Weight updated'] : ['bad', 'Copies differ']);
        return `<div class="gpu"><b><bdi>GPU ${k + 1}</bdi></b><div class="model"><span>Full model: all weights</span><bdi>w = ${w.toFixed(2)}</bdi></div>${dots(i ? r.shards[k] : [], i >= 2 ? 'done' : '')}<div class="val ${val[0]}">${val[1]}</div></div>`;
      }).join('')}</div>`;
      say.innerHTML = text[i];
    };
    pl = api.player(ph, { count: 5, draw, ms: 3200 });
    facts.innerHTML = `<div><b>1</b><span>batch of 16 examples in this step</span></div><div><b>${16 / n}</b><span>examples per GPU</span></div><div><b>${many ? 1 : 0}</b><span>all-reduce in this step</span></div><div><b>100%</b><span>of the model in every GPU’s memory</span></div><div><b><bdi>${n}×</bdi></b><span>ideal speedup, without communication time</span></div>`;
  }
  if (!opts.fixed) api.choice(ctl, { legend: 'Number of GPUs', value: n, options: [1, 2, 4, 8].map(v => ({ v, t: String(v) })), onChange: v => { n = v; build(); } });
  api.choice(ctl, { legend: 'All-reduce of the gradients', value: true, options: [{ v: true, t: 'All-reduce' }, { v: false, t: 'Skip the all-reduce' }], onChange: v => { sync = v; build(); if (n > 1) pl.go(4); } });
  build();
  return () => pl.stop();
};
