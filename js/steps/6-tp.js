// אחראי: Claude
// לפי נבו (29.12.2026): הציטוט של §2.3 מחולק בין שני השלבים, בלי לשנות מילה (quotes.js לא משתנה).
// שלב tp: מה זה TP, ו-attention על שני GPUs בסוף. שלב tp-try: החיתוך של ה-MLP, הסימולטור שלו ופיגר 5.
const TPQ = () => { const P = QUOTES.tp.html.match(/<p>[\s\S]*?<\/p>/g) || [], pick = ks => ks.map(k => P[k]).join(''); return {
  intro: { src: QUOTES.tp.src, html: pick([0, 1]), legend: 'Yellow = what tensor parallelism splits.' },
  att: { src: QUOTES.tp.src, html: pick([7]), legend: 'Blue = attention is split by heads.' },
  mlp: { src: QUOTES.tp.src, html: pick([2, 3, 4, 5, 6, 8]), legend: 'Green = why this cut saves communication. Red = the reason (GeLU is not linear). Yellow = where results still have to be combined.' },
}; };
Book.add({
  id: 'tp', title: 'Split each layer from the inside: tensor parallelism', minutes: 7, axis: 'tp',
  render(el, api) {
    api.quote(el, TPQ().intro);
    api.html(el, `<div class="key"><p>A transformer layer is attention followed by an MLP. The MLP is two matrix multiplications, A and then B, with GeLU in between. Here each GPU holds <b>part of the weights</b> of the same layer, and all of them work on the <b>same examples</b>.</p></div>`);
    Views.blockCut(el, api);
    api.html(el, '<h3>Attention on two GPUs</h3>');
    api.quote(el, TPQ().att);
    api.html(el, '<p>W<sub>Q</sub>, W<sub>K</sub> and W<sub>V</sub> are cut by columns, so each GPU computes <b>whole heads</b>. W<sub>O</sub> is cut by rows, and one all-reduce adds the parts.</p>');
    const stop = Views.block(el, api, { tp: 'att' });
    api.quiz(el, { id: 'tp-what', q: 'In tensor parallelism, what does each GPU hold, and which examples does it work on?', options: [
      { t: 'Part of the weights of every layer, and the same examples as the other GPUs.', ok: true, why: 'All the GPUs work on the same examples at the same time. Each one computes its part of every layer, and then they add their parts.' },
      { t: 'A full copy of the model, and different examples.', why: 'That is data parallelism. In TP the weights of each layer are cut between the GPUs.' },
      { t: 'Some of the layers, and the output of the GPU before it.', why: 'That is pipeline parallelism. In TP every GPU has a part of every layer.' }] });
    return stop;
  },
});
Book.add({
  id: 'tp-try', title: 'Tensor parallelism on two GPUs: the MLP', minutes: 5, axis: 'tp',
  render(el, api) {
    api.quote(el, TPQ().mlp);
    api.html(el, '<p>After attention comes the MLP of the same block, on the same two GPUs. In every step you see both GPUs at once, so you can follow what each one holds and what it computes.</p>');
    const stop = Views.block(el, api, { tp: 'mlp' });
    api.html(el, `
      <div class="fig"><img src="assets/figures/fig5.png" alt="Figure 5 of the paper: splitting the MLP and attention between two GPUs"><p class="note">Figure 5, p. 5: (a) is the MLP, (b) is attention. Source: Narayanan et al., SC ’21</p></div>`);
    return stop;
  },
});
