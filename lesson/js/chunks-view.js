// אחראי: Claude. מי מחזיק אילו שכבות ב-interleaving: חותכים את המודל, מחלקים ל-GPUs, ועוקבים אחרי microbatch אחד. בסגנון של צעד 5.
window.chunksSim = function (el, api) {
  const M = api.make, L = 16, P = 4, BW = 42, PITCH = 44, BH = 130, TW = 226, TY = 40, TH = 240, tx = g => 12 + g * 250;
  let v = 2, at = -1, sel = 0, own, move, bars, svg, under, fx, ball, raf = 0, pl;
  const sim = M('section', 'sim part chunks', '<h3>Simulator: who holds which layers</h3><p class="note">16 layers on 4 GPUs. A bar is one layer. The order of the layers never changes. Click any GPU to follow it.</p>');
  const ctl = M('div', 'ctl'), eq = M('p', 'eq-n'), net = M('div', 'net'), say = M('p', 'say'), ph = M('div'), facts = M('div', 'facts'), info = M('div', 'who');
  say.setAttribute('aria-live', 'polite'); sim.append(ctl, eq, net, say, ph, facts, info); el.append(sim);
  const per = () => L / (P * v), inTile = (g, c) => tx(g) + (TW - (4 * PITCH - 2 + (v - 1) * 10)) / 2 + c * (per() * PITCH + 10);
  // 0 מודל אחד | 1 חותכים | 2 מחלקים | 3 microbatch אחד עובר | 4 מעקב אחרי GPU
  const layout = ph => own.map((g, i) => { const n = Math.floor(i / per()), c = Math.floor(n / P);
    if (ph < 2) { const gap = ph ? 14 : 0, w = L * PITCH + (P * v - 1) * gap; return { x: 500 - w / 2 + i * PITCH + n * gap, y: 95, o: 1 }; }
    return { x: inTile(g, c) + i % per() * PITCH, y: 125, o: 1, wait: ph === 2 ? n * 110 : 0 }; });
  function build() {
    own = Schedule.layers(L, P, v); move?.stop(); cancelAnimationFrame(raf);
    let o = ''; for (let g = 0; g < P; g++) o += `<rect class="til" x="${tx(g)}" y="${TY}" width="${TW}" height="${TH}" rx="12"/>`;
    net.innerHTML = `<svg viewBox="0 0 1000 340" role="group" aria-label="16 layers divided into ${P * v} chunks on 4 GPUs"><g class="tiles">${o}</g><g class="under"></g>${own.map((g, i) => `<g class="i"><rect width="${BW}" height="${BH}" rx="4"/><text class="num" x="${BW / 2}" y="${BH / 2 + 6}">${i + 1}</text></g>`).join('')}<circle class="ball" r="11"/><g class="fx"></g></svg>`;
    svg = net.firstChild; bars = [...svg.querySelectorAll('.i')]; move = Scene.mover(bars); under = svg.querySelector('.under'); fx = svg.querySelector('.fx'); ball = svg.querySelector('.ball');
    eq.innerHTML = `<bdi dir="ltr"><b style="color:var(--pp)">${P}</b> GPUs × <b>${v}</b> = ${P * v} chunks, ${per()} ${per() === 1 ? 'layer' : 'layers'} in each</bdi>`;
  }
  const lit = f => bars.forEach((b, i) => b.setAttribute('class', `i ${at < 1 ? 'plain' : 'q' + own[i]} ${f(i) ? 'lit' : ''}`));
  function travel() { // המסלול: עוצרים מעל כל chunk, וחוזרים מלמטה מה-GPU האחרון לראשון
    const top = 102, pts = [], cx = n => inTile(n % P, Math.floor(n / P)) + (per() * PITCH - 2) / 2;
    for (let n = 0; n < P * v; n++) { if (n && n % P === 0) pts.push([cx(n - 1), 312, 200], [cx(n), 312, 600], [cx(n), top, 200]); else pts.push([cx(n), top, n ? 350 : 0]); pts.push([cx(n), top, 220 + 420 / v, n]); }
    const show = (x, y, n) => { ball.setAttribute('cx', x); ball.setAttribute('cy', y); if (n !== undefined) lit(i => Math.floor(i / per()) === n); };
    ball.style.opacity = 1; if (Scene.still()) return show(...pts.at(-1).filter((_, i) => i !== 2));
    let k = 1, t0 = performance.now(); show(pts[0][0], pts[0][1], 0);
    const tick = now => { while (k < pts.length && now - t0 >= pts[k][2]) { t0 += pts[k][2]; k++; } if (k >= pts.length) return; const [x, y, ms, n] = pts[k], [a, b] = pts[k - 1], u = (now - t0) / ms; show(a + (x - a) * u, b + (y - b) * u, n); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
  }
  function overlay() {
    svg.querySelector('.tiles').style.opacity = at < 2 ? 0 : 1; ball.style.opacity = 0;
    let u = ''; if (at > 2) { for (let g = 0; g < P - 1; g++) u += `<path class="ln pp" d="M${tx(g) + TW} 102H${tx(g + 1)}"/>`; if (v > 1) u += `<path class="ln pp" d="M${tx(3) + 113} ${TY + TH}V312H${tx(0) + 113}V${TY + TH}"/>`; } under.innerHTML = u;
    fx.innerHTML = at < 2 ? `<text class="hd" x="500" y="72">${at ? `${P * v} chunks, in the same order` : `One model: ${L} layers`}</text>` : [0, 1, 2, 3].map(g => Scene.gpu({ x: tx(g), y: TY, w: TW, h: TH, tagY: TY + 24, name: `GPU ${g + 1}`, key: g, on: at === 4 && g === sel })).join('');
    Scene.hits(fx, k => { sel = +k; if (at !== 4) pl.go(4); else draw(4); });
  }
  function draw(i) {
    const moved = i !== at; at = i; cancelAnimationFrame(raf); overlay(); lit(k => at === 4 && own[k] === sel); if (moved) move.go(layout(i)); if (i === 3) travel();
    const path = Array.from({ length: P * v }, (_, k) => k % P + 1).join(' → ');
    say.innerHTML = [
      'This is the whole model, in one row. Every microbatch goes through the layers from 1 to 16.',
      v === 1 ? '<b>Cut the row into 4 chunks.</b> This is the regular pipeline: one long chunk for each GPU.' : `<b>Cut the row into ${P * v} chunks</b>, not 4. Each chunk is ${v} times shorter. The colour shows which GPU will get it.`,
      v === 1 ? '<b style="color:var(--pp)">Give the chunks to the GPUs.</b> Each GPU gets one chunk.' : `<b style="color:var(--pp)">Give the chunks to the GPUs, one at a time.</b> After GPU 4 we start again from GPU 1. Each GPU gets ${v} chunks from different places in the model.`,
      `<b style="color:var(--pp)">Follow one microbatch.</b> It visits the GPUs in this order: <bdi dir="ltr">${path}</bdi>.`,
      v === 1 ? 'Each GPU works once on every microbatch, for a long time. Try v = 2.' : `Every visit is ${v} times shorter, so the next GPU waits less before it starts. The price: more transfers between GPUs. Click a GPU to follow it.`][i];
    facts.innerHTML = [[v === 1 ? 'visit to each GPU' : 'visits to each GPU', v], [per() === 1 ? 'layer in each visit' : 'layers in each visit', per()], ['transfers between GPUs in the forward pass', P * v - 1]].map(([t, n]) => `<div><b><bdi>${n}</bdi></b><span>${t}</span></div>`).join('');
    info.hidden = i !== 4; if (i !== 4) return;
    const runs = Array.from({ length: v }, (_, c) => { const a = (c * P + sel) * per() + 1, b = a + per() - 1; return a === b ? `${a}` : `${a} to ${b}`; });
    const from = sel ? `GPU ${sel}` : v > 1 ? 'GPU 4, except at the start of the model' : 'nobody: it starts the model', to = sel < 3 ? `GPU ${sel + 2}` : v > 1 ? 'GPU 1, except at the end of the model' : 'nobody: it ends the model';
    info.innerHTML = `<p><b>GPU ${sel + 1}</b> holds ${v === 1 ? 'one chunk' : v + ' chunks'}: layers ${runs.join(runs.length === 2 ? ' and ' : ', ')}.</p><div data-axis="pp"><b>Gets from</b><span>${from}</span><span>${v === 1 && !sel ? '' : 'Activations, once for every chunk.'}</span></div><div data-axis="pp"><b>Sends to</b><span>${to}</span><span>${v === 1 && sel === 3 ? '' : 'In the backward pass, gradients go the other way.'}</span></div>`;
  }
  api.choice(ctl, { legend: 'Chunks per GPU (v)', value: v, options: [1, 2, 4].map(n => ({ v: n, t: String(n) })), onChange: n => { const go = at; v = n; build(); at = -1; pl.go(go); } });
  build(); pl = api.player(ph, { count: 5, draw, ms: 5200 });
  return () => { pl.stop(); move.stop(); cancelAnimationFrame(raf); };
};
