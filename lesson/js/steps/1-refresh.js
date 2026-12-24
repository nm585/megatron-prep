// אחראי: Claude. רענון: אותם סימולטורים מההכנה בבית, מתוך js/views.
{
  const part = 'Part 1: Megatron';
  const add = (axis, id, title, q, talk, notes) => Book.add({ id, part, title, minutes: 3, axis, render(el, api) {
    api.html(el, `<p>${q}</p>`); const stop = Views[axis](el, api, { fixed: true });
    Talk.discuss(el, api, talk);
    Talk.notes(el, api, notes);
    const box = api.make('details', 'more', '<summary>Optional: read the paragraph from home again</summary>'); api.quote(box, QUOTES[axis]); el.append(box); return stop;
  } });
  add('dp', 'again-dp', 'Back from home: split the examples', 'You know this simulator from home. What is split here, and what does every GPU hold in full?', { q: 'DP is simple and fast. Why not just use DP?', a: ['Advantages', 'Each GPU works alone for almost the whole step, and the split is simple.'], b: ['Disadvantages', 'Every GPU holds the whole model. If it does not fit on one GPU, it will not fit on a thousand either.'] }, ['Ask first, then play. The class knows this simulator, so let a student explain it.', 'The one sentence to leave: DP splits the examples, and every GPU still holds the whole model.']);
  add('pp', 'again-pp', 'Back from home: split the layers', 'Here we split the layers. Who waits, and when?', { q: 'Which is better: many small stages, or a few large ones?', a: ['Many stages', 'Each GPU holds fewer layers, so a larger model fits in memory.'], b: ['Few stages', 'Less waiting at the start and end of the batch, and fewer transfers between GPUs.'] }, ['Ask who waits at the start of the batch, and who waits at the end.', 'The one sentence to leave: PP splits the layers, and some GPUs wait. We will measure this waiting in Part 2.']);
  add('tp', 'again-tp', 'Back from home: split each layer from the inside', 'Here we split the weights of the same layer. Where must the GPUs talk?', { q: 'If every layer can be split, why not split it across a hundred GPUs?', a: ['For', 'Each GPU holds a smaller part of the weights, and there is no waiting as in a pipeline.'], b: ['Against', 'Results must be combined in every layer, and each GPU’s part becomes too small. Beyond one server, combining goes over a slower network.'] }, ['Ask where the GPUs must talk before the next layer can start.', 'The one sentence to leave: TP splits every layer, and the GPUs talk in every layer.']);
}
