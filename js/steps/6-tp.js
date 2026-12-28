// אחראי: Claude
Book.add({
  id: 'tp', title: 'Split each layer from the inside: tensor parallelism', minutes: 12, axis: 'tp',
  answers: [{ id: 'tp', label: 'Why do we cut A by columns and not by rows? What would happen to GeLU?' }],
  render(el, api) {
    api.quote(el, QUOTES.tp);
    api.html(el, `<div class="key"><p>A transformer layer is attention followed by an MLP. The MLP is two matrix multiplications, A and then B, with GeLU in between. Here each GPU holds <b>part of the weights</b> of the same layer, and all of them work on the <b>same examples</b>.</p></div>`);
    const stop = Views.tp(el, api);
    api.html(el, `<h3>What about attention?</h3><p>In attention the split is even more natural: the heads do not depend on each other, so each GPU computes whole heads of its own. The weight matrices follow the same pattern as A and B: W<sub>Q</sub>, W<sub>K</sub> and W<sub>V</sub> are cut by columns, and the output matrix W<sub>O</sub> is cut by rows. At the end the parts are added together, as in the MLP.</p>`);
    Views.blockCut(el, api);
    api.html(el, `
      <div class="fig"><img src="assets/figures/fig5.png" alt="Figure 5 of the paper: splitting the MLP and attention between two GPUs"><p class="note">Figure 5, p. 5: (a) is the MLP, (b) is attention. Source: Narayanan et al., SC ’21</p></div>`);
    api.ask(el, this.answers[0]);
    api.quiz(el, { id: 'tp-what', q: 'In tensor parallelism, what does each GPU hold, and which examples does it work on?', options: [
      { t: 'Part of the weights of every layer, and the same examples as the other GPUs.', ok: true, why: 'All the GPUs work on the same examples at the same time. Each one computes its part of every layer, and then they add their parts.' },
      { t: 'A full copy of the model, and different examples.', why: 'That is data parallelism. In TP the weights of each layer are cut between the GPUs.' },
      { t: 'Some of the layers, and the output of the GPU before it.', why: 'That is pipeline parallelism. In TP every GPU has a part of every layer.' }] });
    return stop;
  },
});
