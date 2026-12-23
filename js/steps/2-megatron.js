// אחראי: Claude
Book.add({
  id: 'megatron', title: 'Three ways to split training', minutes: 8,
  render(el, api) {
    api.html(el, '<p>The video gives the big picture: why a large language model does not fit on one GPU, why training is too slow even when it does, and the three ways to split the work. In the next steps you will play with each one.</p>');
    api.video(el, { src: 'videos/megatron.mp4', title: 'The idea behind Megatron-LM', minutes: 7 });
    api.html(el, `<h3>What to look for in the video</h3><ul>
      <li><b style="color:var(--dp)">Data parallelism</b>: what is split, and what does every GPU hold in full?</li>
      <li><b style="color:var(--pp)">Pipeline parallelism</b>: who waits at the start of the pipeline, and who waits at the end?</li>
      <li><b style="color:var(--tp)">Tensor parallelism</b>: if the weights are split, what do all the GPUs share?</li></ul>`);
  },
});
