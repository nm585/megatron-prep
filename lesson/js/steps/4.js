// אחראי: Claude. חלק 3: אופטימיזציות.
Book.add({
  id: 'optimizations', part: 'Part 3: Optimizations', title: 'Optimizations: the same computation, less waste', minutes: 3,
  render(el, api) {
    api.html(el, '<p>1F1B solved the memory problem, but three kinds of waste remain. The paper has a solution for each, and none of them changes the result of training.</p>');
    const a = Schedule.run({ kind: '1f1b', p: 4, m: 8 }), b = Schedule.run({ kind: '1f1b', p: 4, m: 8, v: 2 });
    const row = (n, v, max, t, c) => `<div><span>${n}</span><p><i style="width:${v / max * 100}%;background:var(${c})"></i></p><bdi>${t}</bdi></div>`;
    const card = (id, bad, name, good, what, r) => `<a class="opt" href="#${id}"><span class="bad">${bad}</span><h3>${name}</h3><p>${good}</p><small>${what}</small><div class="ba">${r}</div></a>`;
    api.html(el, `<div class="opts">
      ${card('interleaving', 'GPUs are waiting', '<bdi>Interleaving</bdi>', 'Cut the model into smaller chunks, and the bubble gets shorter.', 'Bubble fraction, with p=4, m=8, v=2', row('Before', a.bubble, a.bubble, (a.bubble * 100).toFixed(1) + '%', '--idle') + row('After', b.bubble, a.bubble, (b.bubble * 100).toFixed(1) + '%', '--pp'))}
      ${card('scatter-gather', 'The same data is sent again and again', '<bdi>Scatter/gather</bdi>', 'Each GPU sends one piece, and the other side puts the whole back together.', 'How many times each value crosses between servers, with t=8', row('Before', 8, 8, '8×', '--idle') + row('After', 1, 8, '1×', '--tp'))}
      ${card('kernels', 'Too many memory accesses', '<bdi>Fused kernels</bdi>', 'Merge small operations and drop unnecessary copies.', 'GPT-3 throughput per GPU, in TFLOP/s', row('Before', 113, 135, '113', '--idle') + row('After', 135, 135, '135', '--fw'))}
      </div><p>They are also connected: interleaving shrinks the bubble but adds communication, and scatter/gather makes that communication cheaper.</p>`);
  },
});
Book.add({
  id: 'interleaving', part: 'Part 3: Optimizations', title: 'Interleaving: cut finer, wait less', minutes: 12, axis: 'pp',
  render(el, api) {
    Talk.read(el, api, QUOTES.u4a);
    api.html(el, '<p>The bubble is made of p − 1 short visits of waiting. If every visit is shorter, the bubble is smaller too. So each GPU gets several small chunks of the model instead of one long run of layers.</p>');
    const box = api.make('section', 'sim', '<h3>Who holds which layers</h3><p class="note">16 layers on 4 GPUs. The order of the layers does not change, but a microbatch visits each GPU once per chunk.</p>'), ctl = api.make('div', 'ctl'), strip = api.make('div', 'strip'), path = api.make('p', 'say');
    const draw = v => {
      const g = Schedule.layers(16, 4, v); strip.innerHTML = g.map((x, i) => `<i class="g${x}">${i + 1}<br><small>GPU ${x + 1}</small></i>`).join('');
      path.innerHTML = `The path of every microbatch:<br><bdi dir="ltr">${Array.from({ length: 4 * v }, (_, i) => i % 4 + 1).join(' → ')}</bdi><br>${v === 1 ? 'Three transfers between GPUs.' : `${4 * v - 1} transfers between GPUs, and every visit is shorter by a factor of ${v}.`}`;
    };
    api.choice(ctl, { legend: 'Chunks per GPU (v)', value: 2, options: [1, 2, 4].map(v => ({ v, t: String(v) })), onChange: draw }); box.append(ctl, strip, path); el.append(box); draw(2);
    const stop = timelineSim(el, api, {
      title: 'Simulator: 1F1B vs interleaved 1F1B', compare: ['1f1b', 'inter'], controls: ['p', 'm', 'v'],
      intro: 'Dark is one chunk and light is the next one. Watch the red line, and the traffic: now there is also a link from the last GPU back to the first.',
      say: ([a, b]) => `The flush comes earlier: <bdi>${+b.total.toFixed(2)}</bdi> instead of <bdi>${a.total}</bdi>, a speedup of <bdi>${(a.total / b.total).toFixed(2)}×</bdi>. The bubble shrinks by a factor of exactly ${b.v}, but the work itself does not shrink. The price: ${b.sends.length} transfers instead of ${a.sends.length}.`,
    });
    api.html(el, `<p class="note">The paper says communication grows by a factor of v. The simulator counts slightly more, because it also includes the transfers from the last GPU to the first: p·v − 1 transfers instead of p − 1. Memory is measured in units of a full stage, and it grows slightly too.</p>`);
    Talk.discuss(el, api, { q: 'The bubble is half the size. Why is training not twice as fast? And would you always use interleaving?', a: ['What we gain', 'The bubble shrinks by a factor of v. The gain is large when p is large and m is small, because then the bubble is a large part of the time.'], b: ['What we pay', 'The work itself does not shrink, and there is v times more communication between servers. If the network is slow, the gain can disappear.'] });
    api.html(el, `<div class="formula">p = 4, m = 8:   3/8  →  (1/2)·3/8 = 3/16<br>iteration time ∝ m + (p−1)/v:   11 → 9.5   (×1.16)</div>
      <details class="notes"><summary>For presenters: what to say</summary><ul><li>The bubble is made of p − 1 visits. When each visit is v times shorter, the bubble is v times smaller.</li><li>The constraint: m must be a multiple of p.</li><li>More communication between servers is the reason for the next step.</li></ul></details>
      <details><summary>The original drawing: Figure 4 in the paper</summary><figure><img src="../assets/figures/fig4.png" alt="Figure 4: default and interleaved 1F1B"><figcaption>Figure 4, p. 3 · Narayanan et al., SC ’21</figcaption></figure></details>`);
    Talk.then(el, api, 'We paid in communication. Now we ask whether we really need to send everything we send.');
    return stop;
  },
});
Book.add({
  id: 'scatter-gather', part: 'Part 3: Optimizations', title: 'Scatter/gather: send everything once', minutes: 8, axis: 'pp',
  render(el, api) {
    Talk.second(el, api);
    Talk.read(el, api, QUOTES.u4b);
    api.html(el, '<p>Because of TP, all the GPUs in a server finish the stage with exactly the same output. If each of them sends all of it to the next server, the same data crosses the slow link again and again.</p>');
    const sim = api.make('section', 'sim', '<h3>Try it: what crosses between the servers</h3><p class="note">One tensor of activations of size b·s·h. With b=1, s=2048, h=12288 and two bytes per number, it is about 50 MB.</p>'), ctl = api.make('div', 'ctl'), stage = api.make('div'), say = api.make('p', 'say'), ph = api.make('div'), facts = api.make('div', 'facts');
    say.setAttribute('aria-live', 'polite'); sim.append(ctl, stage, say, ph, facts); el.append(sim);
    let t = 4, opt = true, pl; const MB = 2048 * 12288 * 2 / 1e6;
    const bar = (has, cls = 'on') => `<div class="bar">${Array.from({ length: t }, (_, i) => `<i class="${has(i) ? cls : ''}"></i>`).join('')}</div>`;
    const build = () => {
      pl?.stop(); ph.replaceChildren(); const last = opt ? 2 : 1;
      const text = opt ? ['All the GPUs in the sending server hold the same full tensor.', `scatter: each GPU sends only one piece out of ${t}, through its own network card. Together the tensor crossed once.`, 'all-gather over NVLink: the receiving server exchanges pieces over the fast link, and every GPU holds the full tensor again.']
        : ['All the GPUs in the sending server hold the same full tensor.', `Each GPU sends the whole tensor to its partner. The same data crossed InfiniBand ${t} times.`];
      pl = api.player(ph, { count: last + 1, ms: 3600, draw: i => {
        stage.innerHTML = `<div class="srv"><h4>Sending server</h4><h4>InfiniBand</h4><h4>Receiving server</h4>${Array.from({ length: t }, (_, g) => `<div class="cell"><bdi>GPU ${g + 1}</bdi>${bar(() => true)}</div><div class="wire ${i === 1 ? 'hot' : ''}">${i === 1 ? (opt ? `1/${t}` : 'All') + bar(k => !opt || k === g, 'new') : ''}</div><div class="cell"><bdi>GPU ${t + g + 1}</bdi>${bar(k => i >= 1 && (!opt || i === 2 || k === g), i === 1 ? 'new' : 'on')}</div>`).join('')}</div>`;
        say.innerHTML = text[i];
      } });
      const each = opt ? MB / t : MB; facts.innerHTML = `<div><b><bdi>${each.toFixed(1)} MB</bdi></b><span>sent by each GPU</span></div><div><b><bdi>${(each * t).toFixed(0)} MB</bdi></b><span>cross between the servers in total</span></div><div><b><bdi>${opt ? 1 : t}×</bdi></b><span>times each value crosses the slow link</span></div>`;
      pl.go(1);
    };
    api.choice(ctl, { legend: 'TP size, GPUs per server (t)', value: t, options: [2, 4, 8].map(v => ({ v, t: String(v) })), onChange: v => { t = v; build(); } });
    api.choice(ctl, { legend: 'Method', value: opt, options: [{ v: false, t: 'Send everything' }, { v: true, t: 'scatter/gather' }], onChange: v => { opt = v; build(); } });
    build();
    api.html(el, `<div class="formula">per GPU:  b·s·h  →  b·s·h / t</div>
      <details class="notes"><summary>For presenters: what to say</summary><ul><li>Start with “Send everything” and t = 8, and then switch the method.</li><li>The next layer needs the full tensor, so it has to be put back together.</li><li>This is what makes the extra communication of interleaving worthwhile.</li></ul></details>
      <details><summary>The original drawing: Figure 9 in the paper</summary><figure class="narrow"><img src="../assets/figures/fig9.png" alt="Figure 9: without and with scatter/gather"><figcaption>Figure 9, p. 7 · Narayanan et al., SC ’21</figcaption></figure></details>`);
    Talk.discuss(el, api, { q: 'Why does this trick work only when TP and PP are combined?', a: ['What TP gives', 'All the GPUs in a stage hold the same output, so they can share the sending.'], b: ['What PP needs', 'The output must move to another server, over the slow link. Without that transfer there is nothing to save.'] });
    return () => pl.stop();
  },
});
Book.add({
  id: 'kernels', part: 'Part 3: Optimizations', title: 'Optimizations inside the GPU', minutes: 5,
  render(el, api) {
    Talk.second(el, api);
    Talk.read(el, api, QUOTES.u4c);
    api.html(el, '<p>Three changes that have nothing to do with parallelism. They do not change the computation. They save memory reads and writes inside one GPU.</p>');
    api.html(el, `<h3>What it gave in GPT-3</h3><p class="note">Throughput per GPU.</p><div class="share">${[['Before', 113], ['After', 135]].map(([a, v]) => `<div><span>${a}</span><p style="background:var(--soft)"><i class="w" style="width:${v / 135 * 100}%"><bdi>${v} TFLOP/s</bdi></i></p><bdi>${v === 135 ? '+19%' : ''}</bdi></div>`).join('')}</div>
      <details class="notes"><summary>For presenters: what to say</summary><p>Three examples of the same idea: fewer copies, and fewer small operations that each read and write the whole tensor.</p></details>`);
  },
});
