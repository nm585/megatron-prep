// אחראי: Claude
Book.add({
  id: 'problem', title: 'The problem: the model does not fit on one GPU', minutes: 3,
  render(el, api) {
    api.html(el, `<p>Language models have grown to tens and hundreds of billions of parameters, and up to a trillion in the paper. Take a model with 175 billion parameters, the size of GPT-3. Even if we store each weight in only two bytes:</p>
      <div class="mem"><div class="over"><span>The weights alone: 175B × 2 bytes = 350 GB</span><i style="width:100%"></i></div><div class="cap"><span>The memory of one GPU in the paper: 80 GB</span><i style="width:${80 / 350 * 100}%"></i></div></div>
      <p>And that is only the start. Training also stores a gradient and optimizer state for every parameter, plus the activations.</p>`);
    api.quote(el, {
      src: 'From the paper · §1, p. 1',
      html: '<p>[…] even if we are able to fit the model in a single GPU (e.g., by swapping parameters between host and device memory [38]), the high number of compute operations required can result in <mark class="r">unrealistically long training times</mark> (e.g., training GPT-3 with 175 billion parameters [11] would require <mark class="r">approximately 288 years</mark> with a single V100 NVIDIA GPU). This calls for parallelism.</p>',
      legend: 'Red = how long training would take on one GPU.',
    });
    api.html(el, `<div class="key"><p>Even a model that does fit would take hundreds of years to train on one GPU. So we train on thousands, and the question is <b>how to split the work between them</b>. The paper presents three ways and shows how to combine them.</p></div>
      <h3>A short glossary before you read</h3><dl class="dl">
      <dt>weights</dt><dd>The numbers the model learns.</dd>
      <dt>forward / backward</dt><dd>The forward pass computes the output. The backward pass computes the gradients, and the optimizer uses them to update the weights.</dd>
      <dt>activations</dt><dd>Intermediate results of the forward pass, kept until the backward pass.</dd>
      <dt>batch / microbatch</dt><dd>The examples of one training step, or a small part of them.</dd>
      <dt>worker / device</dt><dd>One GPU that runs part of the training.</dd>
      <dt>pipeline stage</dt><dd>A part of the model: a run of layers that sits on one GPU, or on a group of them.</dd></dl>`);
    api.quiz(el, { id: 'problem', q: 'Why does the paper train GPT-3 on many GPUs and not on one?', options: [
      { t: 'The weights alone take 350 GB, more than the 80 GB of one GPU. And even if they fit, training on one GPU would take hundreds of years.', ok: true, why: 'Both reasons. Memory says the model must be split. Time says the work must be shared, even for a model that fits.' },
      { t: 'Only because of memory. If the model fit on one GPU, one GPU would be enough.', why: 'The paper says that even a model that fits would take hundreds of years to train on one GPU.' },
      { t: 'Only because of time. The weights fit on one GPU.', why: 'The weights alone take 350 GB, and one GPU in the paper has 80 GB.' }] });
  },
});
