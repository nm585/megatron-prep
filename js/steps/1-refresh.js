// אחראי: Claude
Book.add({
  id: 'refresh', title: 'Refresher: the machine learning you need', minutes: 15,
  render(el, api) {
    api.html(el, '<p>Before we split training across many GPUs, it helps to recall what there is to split: weights, tensors, layers and batches. The video covers all of it, with a focus on attention and the transformer layer.</p>');
    api.video(el, { src: 'videos/refresh.mp4', title: 'Machine learning refresher', minutes: 8 });
    // לפי נבו (30.12.2026): שלב הבלוק עבר לסוף כשלב רשות
    api.html(el, '<p class="opt-note"><b>Optional:</b> a refresher on the transformer block, with a simulation. It is at the end of the preparation, after Submit. You can also <a href="#block">open it now</a>.</p>');

    const stopNet = Views.net(el, api);

    api.html(el, '<h3>From a vector to a tensor</h3><p>The hidden vector describes one token. One row per token makes a page, and several sentences together make several pages, like a notebook. The shape is <span class="nw">b × s × h</span>: how many examples, how many tokens in each example, and how many numbers describe each token. Here: <span class="nw">3 × 5 × 6 = 90</span> numbers.</p>');
    let c = ''; const u = 30, dx = 26, dy = 24;
    for (let b = 2; b >= 0; b--) for (let r = 0; r < 5; r++) for (let k = 0; k < 6; k++)
      c += `<rect x="${70 + k * u + b * dx}" y="${70 + r * u - b * dy}" width="${u - 2}" height="${u - 2}" rx="4" fill="${b ? 'var(--line)' : 'var(--ink)'}" stroke="var(--bg)"/>`;
    api.html(el, `<svg class="cube" viewBox="0 0 420 262" role="img" aria-label="Three tables one behind the other, each with five rows and six columns"><style>.k{font:500 17px Rubik,Arial;fill:var(--ink)}</style>${c}<text class="k" x="160" y="248" text-anchor="middle">h: numbers per token</text><text class="k" x="58" y="152" text-anchor="end">s:</text><text class="k" x="60" y="172" text-anchor="end">tokens</text><text class="k" x="310" y="60" text-anchor="start">b: examples</text></svg>`);

    const stopAtt = Views.attention(el, api);

    api.quiz(el, { id: 'refresh', q: 'Why do we keep the activations in memory after the forward pass?', options: [
      { t: 'Because the backward pass uses them to compute the gradients.', ok: true, why: 'They are freed only when the backward pass reaches their layer. That is why they take up a large share of memory during training.' },
      { t: 'Because they are the weights of the next batch.', why: 'The weights are stored separately. Activations are the intermediate results of the current examples.' },
      { t: 'Because the loss is computed from them at the end.', why: 'The loss is computed from the final output only. The other intermediate results are needed for the backward pass.' }] });
    return () => { stopNet(); stopAtt(); };
  },
});
