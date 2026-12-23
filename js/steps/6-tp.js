// אחראי: Claude
Book.add({
  id: 'tp', title: 'Split each layer from the inside: tensor parallelism', minutes: 11, axis: 'tp',
  answers: [{ id: 'tp', label: 'Why do we cut A by columns and not by rows? What would happen to GeLU?' }],
  render(el, api) {
    api.quote(el, QUOTES.tp);
    api.html(el, `<div class="key"><p>A transformer layer is attention followed by an MLP. The MLP is two matrix multiplications, A and then B, with GeLU in between. Here each GPU holds <b>part of the weights</b> of the same layer, and all of them work on the <b>same examples</b>.</p></div>`);
    const stop = Views.tp(el, api);
    api.html(el, `<h3>What about attention?</h3><p>In attention the split is even more natural: the heads do not depend on each other, so each GPU computes whole heads of its own. At the end the results are combined, as in the MLP.</p>
      <div class="fig"><img src="assets/figures/fig5.png" alt="Figure 5 of the paper: splitting the MLP and attention between two GPUs"><p class="note">Figure 5, p. 5: (a) is the MLP, (b) is attention. Source: Narayanan et al., SC ’21</p></div>`);
    api.ask(el, this.answers[0]);
    return stop;
  },
});
