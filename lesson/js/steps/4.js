// אחראי: Claude. חלק 3: אופטימיזציות.
Book.add({
  id: 'optimizations', part: 'Part 3: Optimizations', title: 'Optimizations: the same computation, less waste', minutes: 2,
  render(el, api) {
    api.html(el, '<p>1F1B solved the memory problem, but three kinds of waste remain. The paper has a solution for each, and none of them changes the result of training.</p>');
    const a = Schedule.run({ kind: '1f1b', p: 4, m: 8 }), b = Schedule.run({ kind: '1f1b', p: 4, m: 8, v: 2 });
    const row = (n, v, max, t, c) => `<div><span>${n}</span><p><i style="width:${v / max * 100}%;background:var(${c})"></i></p><bdi>${t}</bdi></div>`;
    const card = (id, bad, name, good, what, r) => `<a class="opt" href="#${id}"><span class="bad">${bad}</span><h3>${name}</h3><p>${good}</p><small>${what}</small><div class="ba">${r}</div></a>`;
    api.html(el, `<div class="opts">
      ${card('interleaving', 'GPUs are waiting', '<bdi>Interleaving</bdi>', 'Cut the model into smaller chunks, and the bubble gets shorter.', 'Bubble fraction, with p=4, m=8, v=2', row('Before', a.bubble, a.bubble, (a.bubble * 100).toFixed(1) + '%', '--idle') + row('After', b.bubble, a.bubble, (b.bubble * 100).toFixed(1) + '%', '--pp'))}
      ${card('scatter-gather', 'The same data is sent again and again', '<bdi>Scatter/gather</bdi>', 'Each GPU sends one piece, and the other side puts the whole back together.', 'How many times each value crosses between servers, with t=8', row('Before', 8, 8, '8×', '--idle') + row('After', 1, 8, '1×', '--tp'))}
      ${card('kernels', 'Too many memory accesses', '<bdi>Fused kernels</bdi>', 'Merge small operations and drop unnecessary copies. This step is optional.', 'GPT-3 throughput per GPU, in TFLOP/s', row('Before', 113, 135, '113', '--idle') + row('After', 135, 135, '135', '--fw'))}
      </div><p>The order: interleaving continues 1F1B and shrinks the bubble, but it sends more data between servers. Scatter/gather makes each of these transfers cheap, and this makes interleaving worth it.</p>`);
    Talk.notes(el, api, ['This is only a map. Name the three kinds of waste and move on. Interleaving comes first because it continues the bubble from 1F1B. Scatter/gather comes after it, and it makes the extra communication of interleaving cheap.', 'The third card is an optional step at the end.']);
  },
});
// לפי נבו (29.12.2026): Interleaving הוא האופטימיזציה הראשונה בחלק הזה, מיד אחרי 1F1B. אחריו החזרה על TP ו-Scatter/gather
Book.add({
  id: 'interleaving', part: 'Part 3: Optimizations', title: 'Interleaving: cut finer, wait less', minutes: 7, axis: 'pp',
  render(el, api) {
    Talk.read(el, api, QUOTES.u4a);
    api.html(el, '<p>The bubble is made of p − 1 short visits of waiting. If every visit is shorter, the bubble is smaller too. So each GPU gets several small chunks of the model instead of one long run of layers.</p>');
    const stopChunks = chunksSim(el, api);
    const stop = timelineSim(el, api, {
      title: 'Simulator: 1F1B vs interleaved 1F1B', compare: ['1f1b', 'inter'], controls: ['m', 'v'], separate: true, // לפי נבו (29.12.2026): הפעלה נפרדת לכל תזמון
     
      intro: 'Dark is one chunk and light is the next one. Watch the red line, and the traffic: now there is also a link from the last GPU back to the first.',
      say: ([a, b]) => `The flush comes earlier: <bdi>${+b.total.toFixed(2)}</bdi> instead of <bdi>${a.total}</bdi>, a speedup of <bdi>${(a.total / b.total).toFixed(2)}×</bdi>. The bubble shrinks by a factor of exactly ${b.v}, but the work itself does not shrink. The price: ${b.sends.length} transfers instead of ${a.sends.length}.`,
    });
    api.html(el, '<h3>Figure 4 of the paper, redrawn: now the bottom half</h3>');
    paperFig4(el, api, { focus: 'bottom', caption: 'Top: the default 1F1B schedule, as in the last part. Bottom: the interleaved 1F1B schedule with 4 devices, 8 microbatches and 2 chunks on each device. Dark is the first chunk and light is the second. The flush comes sooner, so the bubble is smaller.' });
    api.html(el, `<p class="note">The paper says communication grows by a factor of v. The simulator counts slightly more, because it also includes the transfers from the last GPU to the first: p·v − 1 transfers instead of p − 1. Memory is measured in units of a full stage, and it grows slightly too.</p>`);
    Talk.discuss(el, api, { q: 'The bubble is half the size. Why is training not twice as fast? And would you always use interleaving?', a: ['What we gain', 'The bubble shrinks by a factor of v. The gain is large when p is large and m is small, because then the bubble is a large part of the time.'], b: ['What we pay', 'The work itself does not shrink, and there is v times more communication between servers. If the network is slow, the gain can disappear. Scatter/gather, in the next steps, makes each transfer smaller.'] });
    api.html(el, `<p class="terms"><b>In the formula:</b> p = pipeline stages. m = microbatches in the batch. v = model chunks on each GPU. 3/8 is the bubble, (p − 1)/m, and with v = 2 it is divided by 2. The second line is the time of one batch, in units of the forward and backward time of one microbatch.</p><div class="formula">p = 4, m = 8:   3/8  →  (1/2)·3/8 = 3/16<br>iteration time ∝ m + (p−1)/v:   11 → 9.5   (×1.16)</div>
      <details class="notes"><summary>For presenters: what to say</summary><ul><li>In the first simulator, go one picture at a time. At picture 4, count with the class how many times the microbatch comes back to GPU 1. Then set v to 4.</li><li>The bubble is made of p − 1 visits. When each visit is v times shorter, the bubble is v times smaller.</li><li>The constraint: m must be a multiple of p.</li><li>Connect to what comes next: interleaving sends v times more, and scatter/gather makes each transfer t times smaller. This is why the paper uses both.</li></ul></details>
      <details><summary>The original drawing: Figure 4 in the paper</summary><figure><img src="../assets/figures/fig4.png" alt="Figure 4: default and interleaved 1F1B"><figcaption>Figure 4, p. 3 · Narayanan et al., SC ’21</figcaption></figure></details>`);
    Talk.then(el, api, 'Interleaving sends more data between servers. Next we see how to make each of these transfers cheaper.');
    return () => { stopChunks(); stop?.(); };
  },
});
// לפי נבו (29.12.2026): לפני Scatter/gather, חזרה על העמוד האחרון של ההכנה בבית (tp-try), אותו עמוד בדיוק: פיגר 5 ופיגר 2 יחד, ושני הסימולטורים של TP
Book.add({
  id: 'recap-tp', part: 'Part 3: Optimizations', title: 'Back from home: a transformer block with tensor parallelism', minutes: 3, axis: 'tp',
  render(el, api) {
    api.html(el, '<p class="note">This is the last page of the home preparation, the same page. Scatter/gather starts exactly where it ends: at the output of one pipeline stage.</p>');
    const stop = Views.tpTry(el, api, { base: '../', said: said => {
      api.quote(said, { src: 'From the paper · §2.2, p. 3 and §2.3, p. 4', html: '<p>With pipeline parallelism, <mark class="y">the layers of a model are sharded across multiple devices</mark>. When used on models with the same transformer block repeated, each device can be assigned an equal number of transformer layers.</p><p>[…]</p><p>With tensor model parallelism, <mark class="g">individual layers of the model are partitioned over multiple devices</mark>.</p>', legend: 'Yellow = the pipeline stages of Figure 2. Green = the cut inside every layer. The caption of Figure 2: “Combination of tensor and pipeline model parallelism (MP) used in this work for transformer-based models.”' });
    } });
    Talk.notes(el, api, ['A short recap, not a new lesson. Point at Figure 2: one pipeline stage is a group of GPUs, and TP cuts every block inside it.', 'In the attention simulator, go to the last picture: after g, the all-reduce, both GPUs hold the same full output. Ask: what does each GPU now send to the next stage? This is the question of the next slide.']);
    Talk.discuss(el, api, { q: 'At the end of the stage, both GPUs hold the same full output. Is this a waste, or is it useful?', a: ['A waste', 'The same numbers sit on two GPUs, and if both send them, the same data crosses to the next stage twice.'], b: ['Useful', 'Each GPU already has everything. So each one can send a different piece, and nothing is lost.'] });
    Talk.then(el, api, 'Now we follow this output to the next stage, on another server.');
    return stop;
  },
});
Book.add({
  id: 'scatter-gather', part: 'Part 3: Optimizations', title: 'Scatter/gather: send everything once', minutes: 5, axis: 'pp',
  render(el, api) {
    Talk.read(el, api, QUOTES.u4b);
    api.html(el, '<p>This is where the two methods meet. Because of TP, all the GPUs in a server finish the stage with exactly the same output. If each of them sends all of it to the next server, the same data crosses the slow link again and again.</p>');
    // לפי נבו (29.12.2026): פיגר 2 השלם, ומסגרת אדומה על המעבר בין שני שלבי ה-pipeline (החץ הירוק), שם קורה ה-scatter/gather. הקואורדינטות נמדדו מהקובץ (1185×274)
    api.html(el, `<figure class="f2sg" translate="no"><svg viewBox="0 -48 1185 322" role="img" aria-label="Figure 2 of the paper: two transformer layers, each one a pipeline stage, cut between two tensor-parallel GPUs. A red box marks the arrow between pipeline stage 1 and pipeline stage 2: this is where scatter/gather happens." style="display:block;width:100%;height:auto"><rect width="1185" height="274" rx="12" fill="#fff"/><image href="../assets/figures/fig2.png" width="1185" height="274"/><rect x="556" y="84" width="60" height="72" rx="10" fill="none" stroke="var(--bad)" stroke-width="5"/><path d="M586 -6V80" stroke="var(--bad)" stroke-width="3"/><text x="586" y="-18" text-anchor="middle" fill="var(--bad)" style="font:600 24px Rubik,Arial">Scatter/gather happens here (§4.1)</text></svg><figcaption class="note">Figure 2, p. 3 · Narayanan et al., SC ’21. The red box is ours.</figcaption></figure>`);
    // לפי נבו (29.12.2026): סימולטור אחד לשתי הדרכים, עם מפה ובחירת דרך, במקום הפשוט והמעמיק
    const sim = scatterSim(el, api);
    Talk.more(el, api, 'why is A split by columns and B by rows?', '<p>In the MLP block the paper splits the first matrix, A, by columns. Then each GPU makes its own finished part of y, and the GeLU function can run on it alone. The second matrix, B, is split by rows, so it can use this part of y at once, with no communication between the two multiplications. The price is one all-reduce after B. (§2.3) In a GPT model B is 4h × h.</p>');
    api.html(el, `<p class="terms"><b>In the formula:</b> b·s·h = the output of one stage for one microbatch: b examples, s tokens in each, h numbers for each token. t = the GPUs in the TP group. Left of the arrow: what each GPU sends without the optimization. Right: with it.</p><div class="formula">per GPU:  b·s·h  →  b·s·h / t</div>
      <details class="notes"><summary>For presenters: what to say</summary><ul><li>There is one simulator with a map at the top. Start with the regular way, one picture at a time with “Next”. The first three stations are one all-reduce in server 1: reduce-scatter, then all-gather. The pieces are first pale in every GPU, then one finished piece in each GPU, then all of them finished everywhere. This is how a ring all-reduce works. The communication library may choose another order, but the result is the same. Then ask: what is the same in all the GPUs?</li><li>Stop at the send/recv of the full output. Ask the class to find the pieces that did not have to be sent, and to suggest a better way.</li><li>Then choose the efficient way. The first three stations stay the same, and the map shows where the two ways split. The steps happen one after the other: the all-reduce ends, then each GPU sends one piece (send/recv, point to point), and only then comes the all-gather in server 2. The next layer needs the full tensor, so the pieces must be put back together.</li><li>At the end click one GPU and follow its piece. Then switch the way and compare the numbers under the picture.</li><li>The quote also mentions the interleaved schedule from the previous step: it sends more data, and this trick is what makes it affordable.</li></ul></details>
      <details><summary>The original drawing: Figure 9 in the paper</summary><figure class="narrow"><img src="../assets/figures/fig9.png" alt="Figure 9: without and with scatter/gather"><figcaption>Figure 9, p. 7 · Narayanan et al., SC ’21</figcaption></figure></details>`);
    Talk.discuss(el, api, { q: 'Why does this trick work only when TP and PP are combined?', a: ['What TP gives', 'All the GPUs in a stage hold the same output, so they can share the sending.'], b: ['What PP needs', 'The output must move to another server, over the slow link. Without that transfer there is nothing to save.'] });
    Talk.then(el, api, 'Communication between servers is now cheap, so the extra transfers of interleaving pay off. The last question is how to choose the numbers.');
    return () => sim.stop();
  },
});
