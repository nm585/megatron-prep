// אחראי: Claude
Book.add({
  id: 'dp', title: 'Split the examples: data parallelism', minutes: 6, axis: 'dp',
  answers: [{ id: 'dp', label: 'A model does not fit in the memory of one GPU. Does DP alone solve this? Why?' }],
  render(el, api) {
    api.quote(el, QUOTES.dp);
    api.html(el, '<div class="key"><p>Every GPU holds a <b>full copy</b> of the model and gets <b>different examples</b>. At the end of the step an <b>all-reduce</b> averages the gradients, so that all copies update their weights in the same way.</p></div>');
    const stop = Views.dp(el, api);
    api.html(el, '<p>Look at the middle number: it stays at 100% whatever you choose. This is why the paper also applies DP to parts of a model, after splitting it in another way.</p>');
    api.ask(el, this.answers[0]);
    return stop;
  },
});
