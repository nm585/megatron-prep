// אחראי: Claude. "דלת סתרים" בהכנה (לפי נבו, 27.12.2026): מה שבעמוד 15 של השיעור, תוצאות המאמר על השילוב בין השיטות.
// הצעדים מוסתרים: נכנסים אליהם רק אם בצעד TP לוחצים על טקסט הזמן בראש העמוד ואז על Next. בלי זה ההכנה לא משתנה.
(function () {
  const ltr = value => `<bdi dir="ltr">${value}</bdi>`;
  const part = 'Extra: what the paper found';

  // לפי נבו: במקום טבלה 1, פסקת פתיחה מהמאמר שמובילה לשלושת השילובים
  Book.add({
    id: 'found-intro', hidden: true, part, title: 'Combining the methods: what the paper measured', minutes: 0, optional: 2,
    render(el, api) {
      api.quote(el, {
        src: 'From the paper · §1',
        html: '<p>Users can thus train their large models using various techniques, each with different tradeoffs. Moreover, these techniques can be <mark class="g">combined</mark>. However, combining these techniques leads to <mark class="r">non-trivial interactions</mark>, which need to be reasoned through carefully for good performance.</p>',
        legend: 'Green = what Megatron does. Red = why it is not simple.',
      });
      api.quote(el, {
        src: 'From the paper · §5.4',
        html: '<p>In this sub-section, we show the various tradeoffs associated with combining different parallelization dimensions. In particular, we show the performance for parallel configurations using the same number of GPUs for a given model and multiple batch sizes.</p>',
        legend: 'Each experiment keeps the model and the number of GPUs the same, and changes only how they are split.',
      });
      api.html(el, '<div class="key"><p>Next come three pairs: TP and PP, PP and DP, TP and DP. For each pair, guess first. Then see what the paper measured and what it concludes.</p></div>');
      const stop = readConfirm(el, api, 'found-intro');
      api.quiz(el, { id: 'found-intro', q: 'In the experiments of §5.4, what stays the same and what changes?', options: [
        { t: 'The model and the number of GPUs stay the same. Only the way the GPUs are split changes.', ok: true, why: 'That is how the paper isolates each choice. Any change in throughput comes from the split itself.' },
        { t: 'The split stays the same, and the number of GPUs grows.', why: 'That is the scaling experiment of Table 1. In §5.4 the paper uses the same number of GPUs for a given model.' },
        { t: 'The model grows, and the split stays the same.', why: 'In §5.4 each experiment uses one model and changes only the parallel configuration.' }] });
      return stop;
    },
  });

  // ניחוש ואז חשיפה. לפי נבו (28.12.2026): הקטע מהמאמר משמאל והפיגר מימין, כך ששניהם נראים יחד.
  // מחזיר את העמודה של הציטוט, ואת המיכל שנחשף לאישור הקריאה.
  function guess(el, api, { figure, pair, question, alt, rule }) {
    const block = api.make('section', 'sim', `<h3>Guess first · comparing ${ltr(pair)}</h3><p>${question}</p><p class="note">Next opens after you read what the paper says and tick the box at the end.</p>`);
    const label = open => `${open ? 'Hide' : 'Show'} the figure and what the paper says`;
    const reveal = api.make('button', 'main', label(false)), answer = api.make('div', '', `<div class="side2"><div class="said"></div>
      <div><div class="fig"><img src="assets/figures/fig${figure}.png" alt="${alt}"><p class="note">Figure ${ltr(figure)} in the paper · measured throughput per GPU</p></div>
      <div class="key"><p>${rule}</p></div></div></div>`);
    reveal.type = 'button'; answer.id = 'found-figure-' + figure; answer.hidden = true;
    reveal.setAttribute('aria-expanded', 'false'); reveal.setAttribute('aria-controls', answer.id);
    reveal.onclick = () => { answer.hidden = !answer.hidden; reveal.setAttribute('aria-expanded', String(!answer.hidden)); reveal.textContent = label(!answer.hidden); };
    block.append(reveal, answer); el.append(block);
    return { answer, said: answer.querySelector('.said') };
  }

  // לפי נבו: Next נפתח רק אחרי שגוללים עד סוף הקריאה ומאשרים. האישור נשמר, כך שבחזרה לשקף הוא כבר פתוח.
  function readConfirm(where, api, id) {
    const release = api.hold(id), done = api.store.get('read:' + id, false);
    const box = api.make('section', 'read-ok', '<label><input type="checkbox"><span>I read the text from the paper to the end.</span></label><p class="note"></p>');
    const cb = box.querySelector('input'), note = box.querySelector('.note');
    const ready = () => { cb.disabled = false; note.textContent = 'Tick the box to open Next.'; };
    cb.checked = done; cb.disabled = true; note.textContent = done ? 'Done. Next is open.' : 'Read to the end of the page. Then this box turns on.';
    where.append(box);
    let io = null;
    if (!done) {
      if (typeof IntersectionObserver === 'undefined') ready();
      else { io = new IntersectionObserver(list => { if (list.some(e => e.isIntersecting)) { ready(); io.disconnect(); } }); io.observe(box); }
    }
    cb.onchange = () => { if (!cb.checked) return; cb.disabled = true; note.textContent = 'Done. Next is open.'; release(); };
    return () => io && io.disconnect();
  }

  Book.add({
    id: 'found-tp-pp', hidden: true, part, title: 'TP or PP? Figure 13 of the paper', minutes: 0, optional: 2, axis: 'tp',
    render(el, api) {
      api.quote(el, {
        src: 'From the paper · §5.4.1',
        html: '<p>We evaluate the impact of pipeline and tensor model parallelism on performance for a given model and batch size.</p>',
        legend: 'The experiment: the same model and the same 64 GPUs, split in different ways between TP and PP.',
      });
      const { answer, said } = guess(el, api, { figure: 13, pair: 'TP / PP',
        question: 'With 64 GPUs, which combination of TP and PP would give the highest throughput?',
        alt: 'Throughput per GPU peaks with eight pipeline stages and eight GPUs per layer.',
        rule: 'In the configurations tested, the peak came when TP stayed inside one server and PP split the model between servers.' });
      api.quote(said, {
        src: 'From the paper · §5.4.1',
        html: '<p>The empirical results in Figure 13 show the importance of using both tensor and pipeline model parallelism in conjunction to train a 161-billion-parameter GPT model (32 transformer layers to support pipeline-parallel size of 32, 128 attention heads, hidden size of 20480) with low communication overhead and high compute resource utilization. We observe that <mark class="g">tensor model parallelism is best within a node</mark> (DGX A100 server) due to its expensive all-reduce communication. Pipeline model parallelism, on the other hand, uses much cheaper point-to-point communication that can be performed across nodes without bottlenecking the entire computation. However, with pipeline parallelism, <mark class="r">significant time can be spent in the pipeline bubble</mark>: the total number of pipeline stages should thus be limited so that the number of microbatches in the pipeline is a reasonable multiple of the number of pipeline stages. Consequently, we see peak performance when the tensor-parallel size is equal to the number of GPUs in a single node (8 with DGX A100 nodes). This result indicates that neither tensor model parallelism (used by Megatron [40]) nor pipeline model parallelism (used by PipeDream [30] and others) in isolation can match the performance of using both techniques in conjunction.</p>',
        legend: 'Green = where TP works best. Red = the cost of too many pipeline stages. A node is one server.',
      });
      const stop = readConfirm(answer, api, 'found-tp-pp');
      api.quiz(answer, { id: 'found-tp-pp', q: 'Why is TP best inside one server?', options: [
        { t: 'TP combines results in every layer of every microbatch, and the links inside a server are faster.', ok: true, why: 'The paper calls its all-reduce communication expensive. Across servers it would use the slower links all the time.' },
        { t: 'Because a server cannot hold more than one pipeline stage.', why: 'A server can hold several stages. The reason is how often TP communicates.' },
        { t: 'Because TP does not communicate at all inside a server.', why: 'TP communicates in every layer. Inside a server this happens over fast links.' }] });
      return stop;
    },
  });

  Book.add({
    id: 'found-pp-dp', hidden: true, part, title: 'PP or DP? Figure 14 of the paper', minutes: 0, optional: 2, axis: 'pp',
    render(el, api) {
      api.quote(el, {
        src: 'From the paper · §5.4.2',
        html: '<p>We evaluate the impact of data and pipeline model parallelism on performance for a GPT model with 5.9 billion parameters (32 transformer layers, 32 attention heads, hidden size of 3840) in Figure 14. We use a smaller model than before since we want to show performance for models that fit when the model-parallel size is only 2. For simplicity, we keep the microbatch size equal to 1 in these experiments.</p>',
        legend: 'The experiment: a small model that already fits on two GPUs. The rest of the GPUs go to more stages or to more copies.',
      });
      const { answer, said } = guess(el, api, { figure: 14, pair: 'PP / DP',
        question: 'If the model already fits in memory, what happens to throughput when we replace copies of the model with more pipeline stages?',
        alt: 'Throughput drops as the number of pipeline stages grows, for both batch sizes tested.',
        rule: 'Use just enough pipeline stages for the model to fit in memory. Use the remaining GPUs for DP copies, as long as the batch size allows it.' });
      api.quote(said, {
        src: 'From the paper · §5.4.2',
        html: '<p>We see that for each batch size, <mark class="r">the throughput decreases as the pipeline-parallel size increases</mark>, matching our analytical model from §3.3. Pipeline model parallelism should be used primarily to support the training of large models that do not fit on a single worker, and <mark class="g">data parallelism should be used to scale up training</mark>.</p>',
        legend: 'Red = what more stages do to throughput. Green = what to use instead.',
      });
      const stop = readConfirm(answer, api, 'found-pp-dp');
      api.quiz(answer, { id: 'found-pp-dp', q: 'A model fits on 2 GPUs, and you have 64. How should you use them, according to §5.4.2?', options: [
        { t: 'Use just the stages needed for the model to fit, and use the rest of the GPUs for DP copies.', ok: true, why: 'Throughput drops as the number of pipeline stages grows. The paper uses pipeline parallelism mainly to fit large models, and data parallelism to scale up.' },
        { t: 'Split the model into 64 pipeline stages, one on each GPU.', why: 'More stages mean more waiting, and Figure 14 shows lower throughput.' },
        { t: 'Use only 2 GPUs, because the model already fits.', why: 'The other 62 GPUs can work as copies of the model and speed up training.' }] });
      return stop;
    },
  });

  Book.add({
    id: 'found-tp-dp', hidden: true, part, title: 'TP or DP? Figure 15 of the paper', minutes: 0, optional: 2, axis: 'dp',
    render(el, api) {
      api.quote(el, {
        src: 'From the paper · §5.4.3',
        html: '<p>We also evaluate the impact of data and tensor model parallelism on performance for the same GPT model with 5.9 billion parameters in Figure 15 (smaller model used for same reason as above). As before, we keep the microbatch size equal to 1 initially.</p>',
        legend: 'The experiment: the same small model. Now the GPUs go to more TP or to more copies.',
      });
      const { answer, said } = guess(el, api, { figure: 15, pair: 'TP / DP',
        question: 'What happens to throughput when a layer is split across more GPUs than one server has?',
        alt: 'Throughput drops as each layer is split further, and the lines come together once the split crosses servers.',
        rule: 'Keep TP inside a server, to reduce the communication between servers in every layer. When possible, leave GPUs for DP copies.' });
      api.quote(said, {
        src: 'From the paper · §5.4.3',
        html: '<p>With larger batch sizes and a microbatch size of 1, <mark class="g">data-parallel communication is infrequent</mark>; the all-to-all communication required in tensor model parallelism needs to be performed for <mark class="r">every microbatch</mark> in a batch. This all-to-all communication with tensor model parallelism dominates end-to-end training time, especially when communication needs to be performed across multi-GPU nodes. Additionally, as the tensor-model-parallel size increases, we perform smaller matrix multiplications on every GPU, decreasing utilization on each GPU.</p><p>We should note that although data parallelism can lead to efficient scaling, we cannot use data parallelism in isolation for very large models with a limited training batch size because of a) insufficient memory capacity, and b) scaling limitations of data parallelism (e.g., GPT-3 was trained to convergence with a batch size of 1536. Data parallelism thus supports parallelization to only 1536 GPUs; however, roughly 10,000 GPUs were used to train this model in a reasonable amount of time).</p>',
        legend: 'Green = how often DP talks. Red = how often TP talks. The second paragraph says why DP alone is not enough.',
      });
      api.html(answer, '<div class="key"><p><b>Together:</b> TP inside a server, PP between servers, and DP with the GPUs that are left. Every configuration balances memory, waiting and communication.</p></div>');
      const stop = readConfirm(answer, api, 'found-tp-dp');
      api.quiz(answer, { id: 'found-tp-dp', q: 'With a large batch, why does TP across servers cost more than DP?', options: [
        { t: 'TP must communicate for every microbatch. DP communicates only once per batch.', ok: true, why: 'The paper says that TP communication dominates training time, above all across servers. DP communication is infrequent with a large batch.' },
        { t: 'Because DP sends no data between servers.', why: 'DP does send data between servers, but only once per batch.' },
        { t: 'Because TP needs more memory than DP.', why: 'TP needs less memory on each GPU. Its problem is how often it communicates.' }] });
      return stop;
    },
  });
})();
