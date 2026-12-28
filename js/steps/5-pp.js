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
    api.quiz(el, { id: 'pp-why', q: 'Why do we finish all the microbatches of a batch before we update the weights?', options: [
      { t: 'So that every microbatch goes forward and backward with the same weights.', ok: true, why: 'If the weights change in the middle, a microbatch can go forward with one set of weights and backward with another. The price is the waiting at the start and end of the batch.' },
      { t: 'Because the last GPU has no memory left.', why: 'The reason is the weights, not memory. Updating in the middle would mix two versions of the weights.' },
      { t: 'Because the GPUs can only update together with the next batch.', why: 'Each GPU can update its own layers. We wait so that no microbatch sees two different versions of the weights.' }] });
    // לפי זיו (28.12.2026): שאלה פשוטה על מספר ה-microbatches
    api.quiz(el, { id: 'pp-micro', q: 'Four GPUs and a batch of 8 examples. What changes if we use 4 microbatches instead of 2?', options: [
      { t: 'Each microbatch is smaller, so the next GPU can start sooner. The GPUs wait less at the start and end of the batch.', ok: true, why: 'Run both in the simulator and compare the waiting time. The batch and the layers are the same. Only the size of each piece changes.' },
      { t: 'Each GPU needs to hold more layers.', why: 'The cut into stages decides the layers on each GPU. The number of microbatches does not change it.' },
      { t: 'Nothing changes, because the batch is the same.', why: 'The batch is the same, but it moves in smaller pieces. Compare the waiting time in the simulator.' }] });
    return stop;
  },
});
