// אחראי: Claude. המבנה המלא של בלוק טרנספורמר. לפני הסרטון על שלוש החלוקות, כדי שיהיה ברור מה חותכים.
Book.add({
  id: 'block', title: 'Inside one transformer block', minutes: 10,
  render(el, api) {
    const W = q => `W<sub>${q}</sub>`;
    api.html(el, `<p>A large language model is one structure that repeats many times: the <b>transformer block</b>. The paper also calls it a transformer layer. If you know one block, you know almost the whole model. It is also the thing that we will cut later, so it is worth knowing its parts by name.</p>
      <div class="key"><p>A block has two parts, one after the other:</p><ol>
      <li><b>Attention</b>: the words exchange information. It has four weight matrices: ${W('Q')}, ${W('K')}, ${W('V')}, and the output matrix ${W('O')}.</li>
      <li><b>MLP (multilayer perceptron)</b>: every word is processed alone. It has two weight matrices: <b>A</b>, and after it <b>B</b>.</li></ol></div>`);
    const stop = Views.block(el, api);
    api.html(el, `<h3>Now with several heads</h3><p>In the simulation above, every word asked one question. Real models ask many questions at the same time. They divide the columns of Q, K and V into groups, and each group is called a <b>head</b>. Everything outside attention stays the same. GPT-3 has 96 heads.</p>`);
    const stop2 = Views.block(el, api, { heads: 2 });
    api.html(el, `<h3>The parts, in one place</h3><dl class="dl">
      <dt>${W('Q')}, ${W('K')}, ${W('V')}</dt><dd>Turn every word into a query, a key and a value. Shape: h × h each.</dd>
      <dt>Attention</dt><dd>Compares queries with keys, turns the scores into shares, and collects the values.</dd>
      <dt>Heads</dt><dd>Groups of columns that do attention separately, at the same time.</dd>
      <dt>${W('O')}, the output matrix</dt><dd>Mixes the columns after attention, and so it also joins the heads. Shape: h × h.</dd>
      <dt>A, then GeLU, then B</dt><dd>A makes the row 4 times longer (h × 4h). GeLU passes each number through a curve. B brings the row back (4h × h).</dd>
      <dt>Normalization</dt><dd>Keeps the numbers of each word on the same scale. In GPT-3 it comes before each part. The original transformer had it after each part.</dd>
      <dt>Residual connection</dt><dd>A path around each part. The input is added to the result, giving it a direct path around the computation.</dd>
      <dt>Dropout</dt><dd>Only in training: some of the numbers are set to 0 at random, so that the model does not depend on a single one. The simulation leaves it out.</dd></dl>`);
    api.quiz(el, { id: 'block', q: 'The word “sat” needs information from the word “cat”. Where in the block can it get it?', options: [
      { t: 'In the MLP, when A makes the row longer.', why: 'A works on every row alone. The row of “sat” never meets the row of “cat” there.' },
      { t: 'In attention, when the values are collected by the shares.', ok: true, why: 'This is the only place where rows of different words are mixed. In all the other steps every word is alone.' },
      { t: 'In the residual connection, when the input is added.', why: 'There each word is added only to itself: the same row in both tables.' }] });
    return () => { stop(); stop2(); };
  },
});
