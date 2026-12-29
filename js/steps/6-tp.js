// אחראי: Claude
// לפי נבו (29.12.2026): הציטוט של §2.3 מחולק בין שני השלבים, בלי לשנות מילה (quotes.js לא משתנה).
// שלב tp: ההסבר, הבלוק כולו והחידון. שלב tp-try: בסדר של פיגר 5, קודם (a) ה-MLP ואז (b) attention, כל אחד עם הפסקה והסימולטור שלו.
const TPQ = () => { const P = QUOTES.tp.html.match(/<p>[\s\S]*?<\/p>/g) || [], pick = ks => ks.map(k => P[k]).join(''); return {
  att: { src: QUOTES.tp.src, html: pick([7]), legend: 'Blue = attention is split by heads.' },
  mlp: { src: QUOTES.tp.src, html: pick([2, 3, 4, 5, 6, 8]), legend: 'Green = why this cut saves communication. Red = the reason (GeLU is not linear). Yellow = where results still have to be combined.' },
}; };
Book.add({
  id: 'tp', title: 'Split each layer from the inside: tensor parallelism', minutes: 4, axis: 'tp',
  render(el, api) {
    // לפי נבו (29.12.2026): בלי פסקה מהמאמר בראש השלב, כי אין במאמר פסקה שמתאימה יותר
    api.html(el, `<div class="key"><p>A transformer layer is attention followed by an MLP. The MLP is two matrix multiplications, A and then B, with GeLU in between. Here each GPU holds <b>part of the weights</b> of the same layer, and all of them work on the <b>same examples</b>.</p></div>`);
    Views.blockCut(el, api);
    api.quiz(el, { id: 'tp-what', q: 'In tensor parallelism, what does each GPU hold, and which examples does it work on?', options: [
      { t: 'Part of the weights of every layer, and the same examples as the other GPUs.', ok: true, why: 'All the GPUs work on the same examples at the same time. Each one computes its part of every layer, and then they add their parts.' },
      { t: 'A full copy of the model, and different examples.', why: 'That is data parallelism. In TP the weights of each layer are cut between the GPUs.' },
      { t: 'Some of the layers, and the output of the GPU before it.', why: 'That is pipeline parallelism. In TP every GPU has a part of every layer.' }] });
  },
});
Book.add({
  id: 'tp-try', title: 'Tensor parallelism on two GPUs: the MLP and attention', minutes: 8, axis: 'tp',
  render(el, api) {
    // לפי נבו (29.12.2026): הפסקה מהמאמר משמאל ופיגר 5 צמוד אליה מימין, ואז הסימולטור
    const top = api.make('div', 'side2', '<div class="said"></div><div class="fig"><img src="assets/figures/fig5.png" alt="Figure 5 of the paper: splitting the MLP and attention between two GPUs"><p class="note">Figure 5, p. 5: (a) is the MLP, (b) is attention. Source: Narayanan et al., SC ’21</p></div>');
    el.append(top); api.quote(top.querySelector('.said'), TPQ().mlp);
    api.html(el, '<p>The same block on two GPUs, in the order of Figure 5: first (a) the MLP, then (b) attention. In every step you see both GPUs at once, so you can follow what each one holds and what it computes.</p>');
    api.html(el, '<h3>(a) The MLP on two GPUs</h3>');
    const stop = Views.block(el, api, { tp: 'mlp' });
    api.html(el, '<h3>(b) Attention on two GPUs</h3>');
    api.quote(el, TPQ().att);
    api.html(el, '<p>W<sub>Q</sub>, W<sub>K</sub> and W<sub>V</sub> are cut by columns, so each GPU computes <b>whole heads</b>. W<sub>O</sub> is cut by rows, and one all-reduce adds the parts.</p>');
    const stop2 = Views.block(el, api, { tp: 'att' });
    return () => { stop(); stop2(); };
  },
});
// לפי נבו (29.12.2026): פיגר 2 המלא, איפה ש-TP ו-PP נפגשים. הפסקה מהמאמר משמאל והפיגר מימין
Book.add({
  id: 'tp-pp', title: 'TP and PP together: Figure 2 of the paper', minutes: 2,
  render(el, api) {
    const top = api.make('div', 'side2', '<div class="said"></div><div class="fig"><img src="assets/figures/fig2.png" alt="Figure 2 of the paper: two transformer layers. Each pipeline stage holds some of the layers, and inside each stage every layer is cut between the GPUs of a tensor group."><p class="note">Figure 2, p. 3 · Narayanan et al., SC ’21</p></div>');
    el.append(top);
    api.quote(top.querySelector('.said'), { src: 'From the paper · §2, p. 3', html: '<p>In this section, we discuss the parallelism techniques that facilitate the efficient training of large models that do not fit in the memory of a single GPU. In this work, we combine pipeline model parallelism and tensor model parallelism (combination shown in Figure 2) with data parallelism. We call this PTD-P for short.</p>', legend: 'The caption of Figure 2 in the paper: “Combination of tensor and pipeline model parallelism (MP) used in this work for transformer-based models.”' });
    api.html(el, '<div class="key"><p>PP gives each group of GPUs some of the layers: a <b>pipeline stage</b>. Inside each stage, TP cuts every layer between the GPUs of the group. In the figure there are two stages, and inside each stage every layer is cut into two parts.</p></div>');
  },
});
