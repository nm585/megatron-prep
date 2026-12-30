// אחראי: Claude. המבנה המלא של בלוק טרנספורמר.
// לפי נבו (30.12.2026): שלב רשות בסוף ההכנה, אחרי Submit. מגיעים אליו מהקישור בשלב הרענון או מ-Next אחרי Submit. אחריו שלב הדוגמאות של TP (10-tp-examples.js)
Book.add({
  id: 'block', title: 'Inside one transformer block', minutes: 0, optional: 8, gate: 'own',
  render(el, api) {
    el.prepend(api.make('p', 'opt-tag', 'Optional')); // כותרת אדומה ומודגשת מעל כותרת השלב, כמו שמרצה מסמן חומר רשות
    const W = q => `W<sub>${q}</sub>`;
    api.html(el, `<p>A large language model is one structure that repeats many times: the <b>transformer block</b>. The paper also calls it a transformer layer. If you know one block, you know almost the whole model. It is also the thing that tensor parallelism cuts, so it is worth knowing its parts by name.</p>
      <div class="key"><p>A block has two parts, one after the other:</p><ol>
      <li><b>Attention</b>: the words exchange information. It has four weight matrices: ${W('Q')}, ${W('K')}, ${W('V')}, and the output matrix ${W('O')}. Attention has no A.</li>
      <li><b>MLP (multilayer perceptron)</b>: every word is processed alone. It has two weight matrices: <b>A</b>, and after it <b>B</b>.</li></ol><p>In Figure 5 of the paper, the letter B appears twice. In the MLP, B is the second matrix. In attention, B is the output matrix ${W('O')}. The letter A appears only in the MLP.</p></div>`);
    const stop = Views.block(el, api);
    api.html(el, `<h3>The parts, in one place</h3><dl class="dl">
      <dt>${W('Q')}, ${W('K')}, ${W('V')}</dt><dd>Turn every word into a query, a key and a value. Shape: h × h each.</dd>
      <dt>Attention</dt><dd>Compares queries with keys, turns the scores into shares, and collects the values.</dd>
      <dt>Heads</dt><dd>Groups of columns that do attention separately, at the same time.</dd>
      <dt>${W('O')}, the output matrix</dt><dd>Mixes the columns after attention, and so it also joins the heads. Shape: h × h. Figure 5b of the paper calls it B.</dd>
      <dt>A, then GeLU, then B</dt><dd>Only in the MLP. A makes the row 4 times longer (h × 4h). GeLU passes each number through a curve. B brings the row back (4h × h).</dd>
      <dt>Normalization</dt><dd>Keeps the numbers of each word on the same scale. In GPT-3 it comes before each part. The original transformer had it after each part.</dd>
      <dt>Residual connection</dt><dd>A path around each part. The input is added to the result, giving it a direct path around the computation.</dd>
      <dt>Dropout</dt><dd>Only in training: some of the numbers are set to 0 at random, so that the model does not depend on a single one. The simulation leaves it out.</dd></dl>`);
    api.quiz(el, { id: 'block', q: 'The word “sat” needs information from the word “cat”. Where in the block can it get it?', options: [
      { t: 'In the MLP, when A makes the row longer.', why: 'A works on every row alone. The row of “sat” never meets the row of “cat” there.' },
      { t: 'In attention, when the values are collected by the shares.', ok: true, why: 'This is the only place where rows of different words are mixed. In all the other steps every word is alone.' },
      { t: 'In the residual connection, when the input is added.', why: 'There each word is added only to itself: the same row in both tables.' }] });
    api.html(el, '<p>The next optional page shows the same block cut between two GPUs, as in Figure 5 of the paper. You can also go <a href="#refresh">back to the refresher</a>.</p>');
    return stop;
  },
});
