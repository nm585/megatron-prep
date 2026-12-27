// אחראי: Claude. שלושה שקפים מאחורי דלת סתרים (לפי נבו, 27.12.2026): מדלגים עליהם, אלא אם המציג לוחץ בצעד 15
// על אזור הזמן בראש העמוד ואז על Next. רק אז הם נכנסים לשיעור ולפס ההתקדמות. כל צעד: קריאה, סימולטור ודיון.
Book.add({
  id: 'extra-tp-pp', hidden: true, part: 'Extra: combining the methods', title: 'TP or PP: where should the model be cut?', minutes: 0, optional: 5, axis: 'tp',
  render(el, api) {
    Talk.read(el, api, {
      src: 'From the paper · §3.2',
      html: '<p>As t increases, the <mark class="g">pipeline bubble thus decreases</mark> for fixed B, b, and d […]</p><p>Pipeline model parallelism features cheaper point-to-point communication. Tensor model parallelism, on the other hand, uses all-reduce communication […]</p><p>Thus, when t is larger than the number of GPUs in a single node, the overhead of performing tensor model parallelism across <mark class="r">slower inter-node links can be impractical</mark>.</p><p><b>Takeaway #1:</b> When considering different forms of model parallelism, tensor model parallelism should generally be used up to degree g when using g-GPU servers, and then pipeline model parallelism can be used to scale up to larger models across servers.</p>',
      legend: 'Green = what more TP gives. Red = what it costs once TP leaves the server.',
    });
    const stop = pairSim(el, api, 'tp-pp');
    Talk.discuss(el, api, {
      q: 'Both TP and PP cut the model. Why not cut it with TP only?',
      a: ['What TP gives', 'No pipeline means no bubble. Every GPU works all the time.'],
      b: ['What TP costs', 'TP talks in every layer of every microbatch. Over the slow link between servers this costs far more than the bubble.'],
    });
    Talk.notes(el, api, [
      'Read (1 min): one sentence each for the green and the red part.',
      'Simulator (3 min): press Next through the three choices. Before each one, ask the class what will happen to the bubble and to the slow link.',
      'Discuss (1 min): connect to the rule in Takeaway #1.']);
    return stop;
  },
});
Book.add({
  id: 'extra-pp-dp', hidden: true, part: 'Extra: combining the methods', title: 'PP or DP: more stages or more copies?', minutes: 0, optional: 5, axis: 'pp',
  render(el, api) {
    Talk.read(el, api, {
      src: 'From the paper · §3.3.1',
      html: '<p>As d becomes larger, n − d becomes smaller, and thus the <mark class="g">pipeline bubble becomes smaller</mark>. […] It might not be possible to increase d all the way to n for all models, since a model’s full training memory footprint might be <mark class="r">larger than the memory capacity of a single accelerator</mark>.</p><p>Overall throughput will thus increase if the all-reduce communication needed for data parallelism does not drastically increase with higher d, which should hold since the communication time for a ring-based implementation scales with (d−1)/d = 1 − 1/d.</p>',
      legend: 'Green = what more copies give. Red = what stops us.',
    });
    const stop = pairSim(el, api, 'pp-dp');
    Talk.discuss(el, api, {
      q: 'The bubble is smallest with 16 copies. Why does the paper not always choose that?',
      a: ['Memory', 'With one stage, every GPU holds the whole model. A large model does not fit.'],
      b: ['Communication', 'DP sends the gradients of all its weights once per batch. The more weights each GPU holds, the more it sends.'],
    });
    Talk.notes(el, api, [
      'Read (1 min): what grows and what shrinks when d grows.',
      'Simulator (3 min): press Next and watch the bubble and the weights on each GPU change together.',
      'Discuss (1 min): use just enough stages for the model to fit.']);
    return stop;
  },
});
Book.add({
  id: 'extra-dp-tp', hidden: true, part: 'Extra: combining the methods', title: 'DP or TP: talk every microbatch, or once per batch?', minutes: 0, optional: 5, axis: 'dp',
  render(el, api) {
    Talk.read(el, api, {
      src: 'From the paper · §3.3.2',
      html: '<p>With tensor model parallelism, <mark class="r">all-reduce communication needs to be performed for every microbatch</mark>. This can be expensive across multi-GPU servers. On the other hand, data parallelism only needs to perform expensive all-reduce communication <mark class="g">once per batch</mark>. Moreover, with tensor model parallelism, each model-parallel rank performs a subset of the computation in each model layer, and thus for insufficiently-large layers, modern GPUs might not perform these sub-matrix computations with peak efficiency.</p><p><b>Takeaway #2:</b> When using data and model parallelism, a total model-parallel size of M = t · p should be used so that the model’s parameters and intermediate metadata fit in GPU memory; data parallelism can be used to scale up training to more GPUs.</p>',
      legend: 'Red = what TP costs between servers. Green = why DP is cheaper there.',
    });
    const stop = pairSim(el, api, 'dp-tp');
    Talk.discuss(el, api, {
      q: 'DP sends more data in one go. Why is it still the better choice between the servers?',
      a: ['How often', 'DP uses the slow link once per batch. TP uses it in every layer of every microbatch.'],
      b: ['The limit', 'DP needs more memory on each GPU. So TP and PP are used only as much as memory needs.'],
    });
    Talk.notes(el, api, [
      'Read (1 min): the two counts, every microbatch against once per batch.',
      'Simulator (3 min): compare the number of uses of the slow link in the first two choices.',
      'Discuss (1 min): read Takeaway #2 again and return to the lesson.']);
    return stop;
  },
});
