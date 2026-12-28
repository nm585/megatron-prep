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
    api.quiz(el, { id: 'dp-when', q: 'In data parallelism, when do the GPUs talk to each other?', options: [
      { t: 'Once at the end of the step: an all-reduce averages the gradients.', ok: true, why: 'Each copy works alone on its own examples. They meet only to average the gradients, so that all copies update their weights in the same way.' },
      { t: 'After every layer, to combine the parts of the layer.', why: 'That is tensor parallelism. In DP every GPU holds whole layers.' },
      { t: 'After every microbatch, to pass the output to the next GPU.', why: 'That is pipeline parallelism. In DP every GPU holds the whole model, so there is no next GPU.' }] });
    return stop;
  },
});
