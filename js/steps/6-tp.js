// אחראי: Claude
Book.add({
  id: 'tp', title: 'Split each layer from the inside: tensor parallelism', minutes: 5, axis: 'tp',
  render(el, api) {
    api.quote(el, QUOTES.tp);
    api.html(el, `<div class="key"><p>A transformer layer is attention followed by an MLP. The MLP is two matrix multiplications, A and then B, with GeLU in between. Here each GPU holds <b>part of the weights</b> of the same layer, and all of them work on the <b>same examples</b>.</p></div>`);
    Views.blockCut(el, api);
    api.quiz(el, { id: 'tp-what', q: 'In tensor parallelism, what does each GPU hold, and which examples does it work on?', options: [
      { t: 'Part of the weights of every layer, and the same examples as the other GPUs.', ok: true, why: 'All the GPUs work on the same examples at the same time. Each one computes its part of every layer, and then they add their parts.' },
      { t: 'A full copy of the model, and different examples.', why: 'That is data parallelism. In TP the weights of each layer are cut between the GPUs.' },
      { t: 'Some of the layers, and the output of the GPU before it.', why: 'That is pipeline parallelism. In TP every GPU has a part of every layer.' }] });
  },
});
// לפי נבו (29.12.2026): הסימולטורים של TP ופיגר 5 בשלב משלהם, מיד אחרי ההסבר
Book.add({
  id: 'tp-try', title: 'Tensor parallelism on two GPUs: try it', minutes: 7, axis: 'tp',
  render(el, api) {
    api.html(el, '<p>Now the same block runs on two GPUs. In every step you see both GPUs at once, so you can follow what each one holds and what it computes. First attention, then the MLP, as in the block.</p>');
    // לפי נבו (29.12.2026): ממוקד ומסודר. סימולטור אחד ל-MLP ואחד ל-attention, באותו סגנון כמו הבלוק בשלב 2, ואז הבלוק כולו כסיכום
    api.html(el, '<h3>First, attention</h3><p>W<sub>Q</sub>, W<sub>K</sub> and W<sub>V</sub> are cut by columns, so each GPU computes <b>whole heads</b>. W<sub>O</sub> is cut by rows, and one all-reduce adds the parts.</p>');
    const stop2 = Views.block(el, api, { tp: 'att' });
    api.html(el, '<h3>Then the MLP</h3>');
    const stop1 = Views.block(el, api, { tp: 'mlp' });
    api.html(el, `
      <div class="fig"><img src="assets/figures/fig5.png" alt="Figure 5 of the paper: splitting the MLP and attention between two GPUs"><p class="note">Figure 5, p. 5: (a) is the MLP, (b) is attention. Source: Narayanan et al., SC ’21</p></div>`);
    return () => { stop1(); stop2(); };
  },
});
