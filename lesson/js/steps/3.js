// אחראי: Claude. יחידה 3: הבועה, GPipe ו-1F1B.
Book.add({
  id: 'bubble', part: 'Part 2: The bubble', title: 'Where the bubble comes from', minutes: 6, axis: 'pp',
  render(el, api) {
    Talk.read(el, api, QUOTES.u3a);
    api.html(el, '<h3>What the waiting looks like</h3>');
    api.html(el, '<p>At home you saw a pipeline with only the forward pass. Now we add the backward pass. All the microbatches must finish both before the weights are updated. This stop is called a flush, and it is the red line in the drawing.</p>');
    const stop = timelineSim(el, api, {
      title: 'Simulator: GPipe', compare: ['gpipe'], controls: ['tb'],
      intro: 'The timeline is on top. Below it is what happens right now: what each GPU does, what it stores, and which packets move between the GPUs.',
      say: ([s]) => `GPipe first runs all ${s.m} forward passes, and only then the backward passes. Follow microbatch 1: it goes down in steps from GPU 1 to <bdi>GPU ${s.p}</bdi>, and comes back up in reverse.`,
    });
    // לפי זיו (28.12.2026): הפיגר של המאמר משוחזר, וכל שלבי הבועה במילים
    api.html(el, '<h3>Figure 3 of the paper, redrawn</h3>');
    paperFig(el, api, { kind: 'gpipe', figure: 3, caption: 'GPipe with 4 devices and 8 microbatches. The backward pass takes twice as long as the forward pass. After the flush the next batch, microbatches 9 to 16, begins.' });
    api.html(el, `<div class="key"><h3>The bubble, part by part</h3><p>Follow one GPU, GPU k, in a pipeline of p GPUs. It waits in three places:</p><ol>
      <li><b>At the start, while the pipeline fills:</b> GPU k waits k − 1 forward slots until the first microbatch reaches it.</li>
      <li><b>In the middle, while the batch turns around:</b> after its last forward pass, GPU k waits while the last microbatch goes on to GPU p and comes back. That is p − k forward slots and p − k backward slots.</li>
      <li><b>At the end, while the pipeline drains:</b> after its last backward pass, GPU k waits k − 1 backward slots until GPU 1 finishes. Then comes the flush.</li></ol>
      <p>Add the three parts: every GPU waits p − 1 forward slots and p − 1 backward slots, the same total in a different place. This is t<sub>pb</sub> = (p − 1)·(t<sub>f</sub> + t<sub>b</sub>). GPU 1 waits only in the middle. GPU p waits only at the start and at the end.</p></div>`);
    api.html(el, `<details class="notes"><summary>For presenters: what to say</summary><ul><li>Start with GPipe (3 min). Time runs to the right, and each row is a GPU. Blue is forward, green is backward, and grey is waiting.</li><li>Press “Step” and follow microbatch 1 all the way.</li><li>The grey at the start, in the middle and at the end is the bubble. The class already saw its beginning at home (2 min).</li><li>Show that the length of the backward pass changes the total time, but not the bubble fraction (1 min).</li></ul></details>
      <details><summary>The original drawing: Figure 3 in the paper</summary><figure class="narrow"><img src="../assets/figures/fig3.png" alt="Figure 3: the GPipe schedule"><figcaption>Figure 3, p. 3 · Narayanan et al., SC ’21</figcaption></figure></details>`);
    Talk.then(el, api, 'We accept the bubble as the price of exact training. Now we ask how much it costs.');
    return stop;
  },
});
Book.add({
  id: 'bubble-cost', part: 'Part 2: The bubble', title: 'What the bubble costs', minutes: 6, axis: 'pp',
  render(el, api) {
    Talk.read(el, api, QUOTES.u3b);
    api.html(el, '<p>Each GPU works on m microbatches, and also waits for p − 1 slots. So the bubble fraction depends only on these two numbers.</p>');
    const sim = api.make('section', 'sim', '<h3>Try it: what happens when m grows</h3><p class="note">The pipeline has p = 4 GPUs. Each row is the time of one GPU: work, and then the bubble. The length is measured in slots of one forward plus one backward pass, and all slots have the same size.</p>'), ctl = api.make('div', 'ctl'), rows = api.make('div', 'share'), f = api.make('div', 'formula'), say = api.make('p', 'say');
    const p = 4; let m = 8; // p קבוע: משנים רק את m
    const ms = [4, 8, 16, 32, 64];
    const draw = () => {
      const r = (p - 1) / m;
      rows.innerHTML = ms.map(k => `<div style="${k === m ? 'font-weight:600' : 'opacity:.6'}"><bdi>m = ${k}</bdi><p><i class="w" style="width:${k / (k + p - 1) * 100}%">Work</i><i class="b" style="width:${(p - 1) / (k + p - 1) * 100}%">${(p - 1) / (k + p - 1) > 0.09 ? 'Bubble' : ''}</i></p><bdi>${+((p - 1) / k * 100).toFixed(1)}%</bdi></div>`).join('');
      f.innerHTML = `t_pb = (p − 1)·(t_f + t_b)<br>t_id = m·(t_f + t_b)<br>bubble = (p − 1)/m = ${p - 1}/${m} = ${+(r * 100).toFixed(1)}%`;
      say.innerHTML = `More microbatches make the bubble smaller. But in GPipe all ${m} microbatches go forward before the backward pass starts, so we must store the activations of <b>all ${m}</b> at once.`;
    };
    api.choice(ctl, { legend: 'microbatches (m)', value: m, options: ms.map(v => ({ v, t: String(v) })), onChange: v => { m = v; draw(); } });
    // לפי זיו (28.12.2026): מעל הנוסחה, מה כל איבר אומר
    const key = api.make('p', 'terms', '<b>In the formula:</b> p = pipeline stages (GPUs in the pipeline). m = microbatches in the batch. t_f and t_b = the time of the forward and the backward pass of one microbatch. t_pb = the time spent in the bubble. t_id = the ideal working time of the batch.');
    sim.append(ctl, rows, key, f, say); el.append(sim); draw();
    api.html(el, '<p class="note">The percentage is the bubble relative to the working time, as the paper defines it, and not out of the total time.</p><details class="notes"><summary>For presenters: what to say</summary><p>Start from p = 4, m = 8: three waiting slots for every eight working slots. Then increase m, ask what the price is, and arrive at memory. This leads to 1F1B.</p></details>');
    Talk.discuss(el, api, { q: 'If a large m makes the bubble smaller, why not choose a huge m?', a: ['What we gain', 'The bubble approaches zero, because p − 1 slots are spread over much more work.'], b: ['What we pay', 'GPipe stores the activations of all m microbatches. And with a fixed batch, each microbatch becomes small and less efficient.'] });
    Talk.then(el, api, 'We want a large m without paying in memory. Can we change only the order of the work?');
  },
});
Book.add({
  id: '1f1b', part: 'Part 2: The bubble', title: '1F1B: the same bubble, much less memory', minutes: 15, axis: 'pp',
  render(el, api) {
    Talk.read(el, api, QUOTES.u3c);
    api.html(el, '<p>Instead of waiting for all forward passes to finish, start a backward pass as soon as possible, and then alternate: one forward, one backward. Every backward pass that finishes frees memory.</p>');
    Talk.discuss(el, api, { q: 'Before you press play: if the backward pass starts earlier, what do you think will change: the time, the memory, or both?', a: ['What one might expect', 'That the time gets shorter, because the GPUs start the backward pass earlier.'], b: ['What the paper says', 'The bubble is the same in both schedules. What shrinks is the number of microbatches we have to store. Now play it and check.'] });
    const stop = timelineSim(el, api, {
      title: 'Simulator: GPipe vs 1F1B', compare: ['gpipe', '1f1b'], controls: ['m'],
      intro: 'Both schedules run on the same clock. Compare three things: when the flush comes, how many squares each GPU stores, and when the packets move.',
      say: ([a, b]) => `The total time is the same, <bdi>${a.total}</bdi>, and so is the number of transfers. The difference is memory: in GPipe every GPU reaches ${Math.max(...a.peak)} stored microbatches, and in 1F1B at most ${Math.max(...b.peak)}. ${a.m === b.p ? 'Here m = p, so the peak on GPU 1 is the same. Increase m to see the gap.' : 'Increase m: in GPipe the peak grows with it, and in 1F1B it stops at p.'}`,
    });
    api.html(el, `<div class="tw"><table><tr><th>Compare</th><th>GPipe</th><th>1F1B</th></tr><tr><td>Order of work</td><td>All forward passes, then all backward passes</td><td>Warm-up, then alternating</td></tr><tr><td>Stored activations</td><td>Up to m</td><td>Up to p</td></tr><tr><td>Bubble fraction</td><td>(p−1)/m</td><td>The same</td></tr></table></div>
      <details class="notes"><summary>For presenters: what to say</summary><ul><li>Pause around the middle and compare the squares stored on GPU 1.</li><li>The three phases of 1F1B: warm-up, steady state, and finishing the remaining backward passes.</li><li>If you take a break, take it here. Say: “We found how to save memory without changing the bubble. Next we will shrink the bubble, and then waste less communication.”</li></ul></details>
      <details><summary>The original drawing: the top half of Figure 4</summary><figure><svg viewBox="0 0 1185 165" role="img" aria-label="The top half of Figure 4: the default 1F1B schedule" style="display:block;width:100%;height:auto;background:#fff;border-radius:12px;border:1px solid var(--line)"><image href="../assets/figures/fig4.png" width="1185" height="484"/></svg><figcaption>The top half of Figure 4, p. 3 · Narayanan et al., SC ’21</figcaption></figure></details>`);
    api.html(el, '<h3>Figure 4 of the paper, redrawn: the top half</h3>');
    paperFig4(el, api, { only: 'top', caption: 'The default 1F1B schedule with 4 devices and 8 microbatches, and the next batch after the flush. The backward pass takes twice as long as the forward pass.' });
    api.html(el, `<div class="key"><h3>The bubble in 1F1B, part by part</h3><ol><li><b>Warm-up:</b> GPU k first runs p − k forward passes. GPU p waits for the first microbatch, as in GPipe.</li><li><b>Steady state:</b> one forward pass, then one backward pass. Here the GPUs hardly wait.</li><li><b>End:</b> each GPU finishes its remaining backward passes and waits for the others, until the flush.</li></ol><p>The waiting moved to other places, but its total is the same as in GPipe: (p − 1)/m of the working time.</p></div>`);
    // לפי נבו (29.12.2026): הסימולטור של גרסאות המשקלים בנוי על פיגר 4, ולכן הוא בא אחרי פיגר 3 ואחרי הציור של פיגר 4
    api.html(el, `<h3>Why the GPUs have to stop</h3><p>Every schedule so far ends with a flush. Why not skip it? Try the schedule of Figure 4 without stopping: the weights change after every microbatch. Follow microbatch 5 on every device, and then turn on the flush.</p>
      <details class="notes"><summary>For presenters: what to say</summary><ul><li>The weights, about 3 minutes: microbatch 1, then microbatch 5. Ask on which device the gap is largest, and why. The first GPU waits the longest for its backward pass, so more updates happen in between. Then switch to the flush and compare the time.</li><li>Discuss giving up the flush, about 2 minutes.</li></ul></details>`);
    versionsSim(el, api);
    Talk.discuss(el, api, { q: 'We could give up the flush, and then there would be no bubble. Would you?', a: ['For', 'All GPUs work all the time and training is faster. Some methods do this, such as PipeDream.'], b: ['Against', 'The forward and backward passes of the same input may see different weights. The paper chooses to keep training exact and pay with the bubble.'] });
    Talk.then(el, api, 'We saved memory without touching the bubble. In the next part we first shrink the bubble, and then we waste less communication.');
    return stop;
  },
});
