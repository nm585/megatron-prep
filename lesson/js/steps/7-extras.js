// אחראי: Codex
Book.add({
  id: 'extras',
  part: 'Extras',
  title: 'Extras: three experiments from the paper',
  minutes: 0,
  render(el, api) {
    Talk.second(el, api);
    const topics = [
      {
        title: 'Activation recomputation',
        figure: 17,
        section: '5.6',
        excerpt: 'However, activation recomputation is needed to support larger batch sizes.',
        reading: 'In the figure, find where the measurements without recomputation stop.',
        explanation: 'Store fewer activations and compute them again in the backward pass. With small batches the extra computation lowers throughput. The memory it frees allows larger batches, where the bubble is smaller and throughput can rise.',
        alt: 'Without recomputation there are measurements only for small batch sizes. With recomputation, larger batches can be tested and reach higher throughput.',
      },
      {
        title: 'Scatter/gather, measured',
        figure: 18,
        section: '5.7',
        excerpt: 'We see an improvement of up to 11% in throughput for communication-intensive schedules (large batch size with interleaving) by reducing the amount of communication over cross-node links.',
        reading: 'Compare the gap between the lines along the batch size axis.',
        explanation: 'Different pieces are sent over the links between servers, and the tensor is put back together in the receiving server. The measurement shows a gain when the schedule creates a lot of communication.',
        alt: 'Throughput per GPU is higher with scatter/gather, and the gap can be seen at different batch sizes.',
      },
      {
        title: 'Microbatch size, measured',
        figure: 16,
        section: '5.5',
        excerpt: 'We see that the best microbatch size is 2 for this model; the optimal microbatch size is different for other models (not shown in Figure) and model-dependent.',
        reading: 'Compare the best point here with the best point we calculated in the microbatch step.',
        explanation: 'For the model measured here, the best size was b = 2. In the microbatch step we used an estimate for a different model. The right size depends on the model and on the training configuration.',
        alt: 'For both batch sizes measured, the highest throughput per GPU is at a microbatch size of 2.',
      },
    ];

    for (const { title, figure, section, excerpt, reading, explanation, alt } of topics) {
      api.html(el, `<h3>${title}</h3>`);
      Talk.read(el, api, {
        src: `Section <bdi dir="ltr">${section}</bdi> of the paper`,
        html: `<p>${excerpt}</p>`,
        legend: reading,
      });
      api.html(el, `<figure class="narrow">
        <img src="assets/extras/fig${figure}.png" alt="${alt}">
      <figcaption>Figure <bdi dir="ltr">${figure}</bdi> · <bdi dir="ltr">Narayanan et al., SC ’21</bdi></figcaption>
      </figure><p>${explanation}</p>`);
    }
    Talk.discuss(el, api, {
      q: 'Which measurement would you run first, to choose a configuration for a different model?',
      a: ['The memory limit', 'Check which sizes fit in memory with recomputation and without it.'],
      b: ['Throughput', 'Among the configurations that fit, measure throughput at several microbatch sizes, on the network where training will run.'],
    });
    Talk.then(el, api, 'Compare configurations on the same system, and choose by the throughput you measured.');
  },
});
