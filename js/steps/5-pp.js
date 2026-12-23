// אחראי: Claude
Book.add({
  id: 'pp', title: 'Split the layers: pipeline parallelism', minutes: 9, axis: 'pp',
  answers: [{ id: 'pp', label: 'In a pipeline of 4 GPUs, what is the last GPU doing at the moment the first one starts the first microbatch? Why?' }],
  render(el, api) {
    api.quote(el, QUOTES.pp);
    api.html(el, `<div class="key"><p>This time we split the <b>layers</b>: the first GPU holds the first layers, the second holds the next ones, and so on. The batch is divided into microbatches that flow through like an assembly line.</p>
      <p>If weights are updated in the middle of the flow, a microbatch can go forward with one set of weights and backward with another. So we finish all the microbatches, and only then update. The price: at the start and end of every batch, some GPUs wait. This idle time is the <b>bubble</b>.</p></div>`);
    const stop = Views.pp(el, api);
    api.html(el, '<p class="note">This simulation shows only the forward pass. In class we will add the backward pass and work out what the bubble costs.</p>');
    api.ask(el, this.answers[0]);
    return stop;
  },
});
