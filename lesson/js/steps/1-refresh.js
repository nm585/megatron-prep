// אחראי: Claude. רענון: אותם סימולטורים מההכנה בבית, מתוך js/views.
{
  const part = 'Part 1: Megatron';
  // לפי נבו (26.12.2026): ליד כל סימולטור מהבית, ברבע הרוחב, אותה עבודה על GPU יחיד, כדי לראות מה נחסך ומה המחיר.
  // רק נקודת ההשוואה, בלי מספרי הסימולטור עצמו, כדי לא לחשוף את התשובה לפני ההרצה.
  const box = (h, facts, note) => `<h3>For comparison: one GPU</h3><p class="note">${h}</p><div class="facts">${facts.map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('')}</div><p class="note">${note}</p>`;
  const one = {
    dp: () => { const n = DP.DATA.length; return box('The same batch and the same model, with no split.', [[`<bdi>${n}</bdi>`, `examples, one after another`], ['100%', 'of the model in memory'], ['None', 'communication: there is nobody to talk to']], `DP cuts the time per GPU, but each GPU still holds 100% of the model. The price is one all-reduce per batch.`); },
    pp: () => { const s = PP.schedule({ batch: 8 }); return box('All 12 layers on one GPU, 8 examples.', [[`<bdi>${s.single}</bdi>`, 'time units for the batch'], ['12 / 12', 'layers in memory'], ['0%', 'of the time waiting']], 'PP cuts the memory per GPU. Run the simulator and compare its time with this number.'); },
    // לפי נבו (29.12.2026): ב-TP הכיתה מציגה את הבלוק החתוך מההכנה (Views.blockCut), אז ההשוואה היא אותו בלוק של GPT-3 על GPU אחד, מאותו Block.weights
    tp: () => { const w = Block.weights(12288).total / 1e6; return box('One GPT-3 block on one GPU, with no cut.', [[`<bdi>${w.toFixed(0)} million</bdi>`, `weights in memory, out of ${w.toFixed(0)} million`], ['96 / 96', 'heads on this GPU'], ['None', 'communication inside the block']], 'TP cuts the weights per GPU and gives the same output. The price: the GPUs must add their parts twice in every block, after attention and after the MLP.'); },
  };
  // לפי נבו (29.12.2026): ב-TP רק הבלוק החתוך (2 דקות). שני הסימולטורים של TP עברו לשקף החזרה לפני Scatter/gather
  const add = (axis, id, title, q, talk, notes) => Book.add({ id, part, title, minutes: axis === 'tp' ? 2 : 3, axis, render(el, api) {
    api.html(el, `<p>${q}</p>`); const row = api.make('div', 'vs1'), main = api.make('div'), side = api.make('aside', 'one', one[axis]()); row.append(main, side); el.append(row); const stop = axis === 'tp' ? Views.blockCut(main, api) : Views[axis](main, api, { fixed: true });
    Talk.discuss(el, api, talk);
    Talk.notes(el, api, notes);
    const box = api.make('details', 'more', '<summary>Optional: read the paragraph from home again</summary>'); api.quote(box, QUOTES[axis]); el.append(box); return stop;
  } });
  add('dp', 'again-dp', 'Back from home: split the examples', 'You know this simulator from home. What is split here, and what does every GPU hold in full?', { q: 'DP is simple and fast. Why not just use DP?', a: ['Advantages', 'Each GPU works alone for almost the whole step, and the split is simple.'], b: ['Disadvantages', 'Every GPU holds the whole model. If it does not fit on one GPU, it will not fit on a thousand either.'] }, ['Ask first, then play. The class knows this simulator, so let a student explain it.', 'The one sentence to leave: DP splits the examples, and every GPU still holds the whole model.']);
  add('pp', 'again-pp', 'Back from home: split the layers', 'Here we split the layers. Who waits, and when?', { q: 'Which is better: many small stages, or a few large ones?', a: ['Many stages', 'Each GPU holds fewer layers, so a larger model fits in memory.'], b: ['Few stages', 'Less waiting at the start and end of the batch, and fewer transfers between GPUs.'] }, ['Ask who waits at the start of the batch, and who waits at the end.', 'The one sentence to leave: PP splits the layers, and some GPUs wait. We will measure this waiting in Part 2.']);
  add('tp', 'again-tp', 'Back from home: split each layer from the inside', 'Here we split the weights of the same layer. Where must the GPUs talk?', { q: 'If every layer can be split, why not split it across a hundred GPUs?', a: ['For', 'Each GPU holds a smaller part of the weights, and there is no waiting as in a pipeline.'], b: ['Against', 'Results must be combined in every layer, and each GPU’s part becomes too small. Beyond one server, combining goes over a slower network.'] }, ['Ask where the GPUs must talk before the next layer can start. Choose 1, then 2, then 4 GPUs, and compare with the box on the right.', 'The one sentence to leave: TP splits every layer, and the GPUs talk in every layer.']);
}
