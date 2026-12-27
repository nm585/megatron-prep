// אחראי: Claude. השקפים הנסתרים אחרי צעד 15: שתי שיטות על אותם 16 GPUs, ומה כל בחירה עולה. החישוב ב-sims/pairs.js.
// בסגנון של צעד 5: סצנה אחת, תמונה אחת בכל פעם עם Next, חבילות שזזות בין GPUs, ולחיצה על GPU כדי לעקוב אחריו.
window.pairSim = function (el, api, kind) {
  const M = api.make, N = { tp: 'TP', pp: 'PP', dp: 'DP' }, tone = k => `<b style="color:var(--${k})">`;
  const size = x => x >= 1e12 ? `${(x / 1e12).toFixed(2)} TB` : x >= 1e9 ? `${(x / 1e9).toFixed(1)} GB` : x >= 1e6 ? `${(x / 1e6).toFixed(0)} MB` : 'Nothing';
  const pct = x => `${(100 * x).toFixed(1)}%`, num = x => x.toLocaleString('en-US');
  const SETS = {
    'tp-pp': { h: 'TP against PP', a: 'tp', b: 'pp', rec: 1, frames: [{ t: 2, p: 8, d: 1 }, { t: 8, p: 2, d: 1 }, { t: 16, p: 1, d: 1 }],
      say: [
        r => `${tone('tp')}t = 2, p = 8.</b> Small TP groups and a long pipeline. Little data crosses between the servers, but with 8 stages the bubble is ${pct(r.bubble)}.`,
        r => `${tone('tp')}t = 8, p = 2.</b> TP fills one server, and only PP crosses between the servers. The bubble drops to ${pct(r.bubble)}. The heavy TP traffic stays on the fast links.`,
        r => `${tone('tp')}t = 16, p = 1.</b> No pipeline, so no bubble. But the TP group now spans both servers, so every TP operation uses the slow link: ${num(r.betweenTimes)} times in one batch.`,
        () => 'The paper’s rule: use TP up to the size of one server, and then PP between the servers.'] },
    'pp-dp': { h: 'PP against DP', a: 'pp', b: 'dp', rec: 1, frames: [{ t: 1, p: 16, d: 1 }, { t: 1, p: 4, d: 4 }, { t: 1, p: 1, d: 16 }],
      say: [
        r => `${tone('pp')}p = 16, d = 1.</b> One copy of the model in 16 stages. Each GPU holds only 1/16 of the weights, but the bubble is the largest: ${pct(r.bubble)}.`,
        r => `${tone('dp')}p = 4, d = 4.</b> Four copies, and each pipeline sits inside one server. The bubble drops to ${pct(r.bubble)}. Each GPU now holds 1/4 of the weights, and DP adds one all-reduce between the servers in every batch.`,
        r => `${tone('dp')}p = 1, d = 16.</b> No pipeline, so no bubble. But every GPU must hold the whole model, and DP sends ${size(r.between)} between the servers in every batch.`,
        () => 'The paper’s rule: use just enough pipeline stages for the model to fit in memory, and the other GPUs for copies.'] },
    'dp-tp': { h: 'DP against TP', a: 'dp', b: 'tp', rec: 1, frames: [{ t: 16, p: 1, d: 1 }, { t: 8, p: 1, d: 2 }, { t: 4, p: 1, d: 4 }],
      say: [
        r => `${tone('tp')}t = 16, d = 1.</b> One copy, and TP spans both servers. The slow link is used in every layer of every microbatch: ${num(r.betweenTimes)} times in one batch.`,
        r => `${tone('dp')}t = 8, d = 2.</b> TP stays inside each server. Between the servers only DP talks: ${size(r.between)}, once per batch.`,
        r => `${tone('dp')}t = 4, d = 4.</b> Smaller TP groups and four copies. Each GPU now holds 1/4 of the weights, so the model must be smaller to fit. Each GPU also gets larger pieces of every layer to compute.`,
        () => 'The paper’s rule: make t · p just large enough for the model to fit in memory, and use the other GPUs for DP.'] },
  };
  const set = SETS[kind], F = set.frames.length, W = 1000, H = 420;
  const sim = M('section', 'sim pair', `<h3>Simulator: ${set.h} on the same 16 GPUs</h3><p class="note">Two servers with eight GPUs each. Press Next for the next choice, and click any GPU to follow it. The data is for a model the size of GPT-3, as in the communication step: one GPU, one batch of ${Pairs.BATCH} microbatches.</p>`);
  const eq = M('p', 'eq-n'), net = M('div', 'net'), say = M('p', 'say'), ph = M('div'), facts = M('div', 'facts'), info = M('div', 'who');
  say.setAttribute('aria-live', 'polite'); sim.append(eq, net, say, ph, facts, info); el.append(sim);
  let at = 0, sel = 7, mover = null;
  const tile = g => { const s = Pairs.server(g), i = g % Pairs.PER; return { x: 20 + s * 500 + (i % 4) * 114, y: 80 + Math.floor(i / 4) * 130, w: 102, h: 112 }; };
  const mid = g => { const b = tile(g); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; };
  const cfgOf = i => set.frames[i < F ? i : set.rec];
  function arc(a, b, kind, on) { // PP מעל הקופסאות, DP מתחת
    const p = tile(a), q = tile(b), up = kind === 'pp', y1 = up ? p.y + 8 : p.y + p.h - 8, y2 = up ? q.y + 8 : q.y + q.h - 8, x1 = p.x + p.w / 2 + (up ? 18 : -18), x2 = q.x + q.w / 2 + (up ? -18 : 18);
    const top = (up ? Math.min(y1, y2) : Math.max(y1, y2)) + (Math.abs(x2 - x1) > 300 ? 50 : 34) * (up ? -1 : 1), c = `M${x1} ${y1}C${x1} ${top} ${x2} ${top} ${x2} ${y2}`;
    return `<path class="ln ${kind} ${on ? '' : 'dim'}" d="${c}"/><circle class="dt ${kind} ${on ? '' : 'dim'}" cx="${x2}" cy="${y2}" r="5.5"/>`;
  }
  function scene(cfg) {
    const { t, p, d } = cfg, mine = Pairs.groups(cfg, sel); let back = '', o = '', ln = '';
    for (let s = 0; s < 2; s++) back += `<rect class="srv" x="${8 + s * 500}" y="8" width="484" height="372" rx="18"/><text class="sv" x="${250 + s * 500}" y="44" text-anchor="middle">Server ${s + 1}: fast links inside</text>`;
    back += `<text class="slow" x="${W / 2}" y="${H - 10}" text-anchor="middle">Between the two servers: a slower link</text>`;
    if (t > 1) for (let k = 0; k < d; k++) for (let s = 0; s < p; s++) {
      const g = Pairs.groups(cfg, Pairs.id(cfg, k, s, 0)).tp, on = g.includes(sel), parts = [0, 1].map(v => g.filter(x => Pairs.server(x) === v)).filter(x => x.length);
      const box = list => { const a = tile(Math.min(...list)), z = tile(Math.max(...list)); return { x: a.x - 7, y: a.y - 7, w: z.x + z.w - a.x + 14, h: z.y + z.h - a.y + 14 }; };
      parts.forEach(list => { const b = box(list); back += `<rect class="grp tp ${on ? '' : 'dim'}" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="12"/>`; });
      if (parts.length > 1) { const [a, b] = parts.map(box), y = Math.max(a.y, b.y) + 40; ln += `<path class="ln tp ${on ? '' : 'dim'}" d="M${a.x + a.w} ${y}H${b.x}"/>`; }
    }
    for (let k = 0; k < d; k++) for (let s = 0; s < p; s++) for (let r = 0; r < t; r++) {
      const g = Pairs.id(cfg, k, s, r);
      if (s < p - 1) { const n = Pairs.id(cfg, k, s + 1, r); ln += arc(g, n, 'pp', g === sel || n === sel); }
      if (k < d - 1) { const n = Pairs.id(cfg, k + 1, s, r); ln += arc(g, n, 'dp', mine.dp.includes(g) && mine.dp.includes(n)); }
    }
    for (let g = 0; g < Pairs.N; g++) {
      const b = tile(g), w = Pairs.where(cfg, g), role = [t > 1 && `Part ${w.r + 1} of ${t}`, p > 1 && `Stage ${w.s + 1}`, d > 1 && `Copy ${w.k + 1}`].filter(Boolean);
      o += `<g class="hit ${g === sel ? 'me' : ''}" data-g="${g}" tabindex="0" role="button" aria-label="GPU ${g}" aria-pressed="${g === sel}"><rect class="bx" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="9"/><text class="gt" x="${b.x + b.w / 2}" y="${b.y + 44}" text-anchor="middle">GPU ${g}</text>${role.map((x, j) => `<text class="rl" x="${b.x + b.w / 2}" y="${b.y + 70 + j * 20}" text-anchor="middle">${x}</text>`).join('')}</g>`;
    }
    const partners = [...mine.tp.filter(x => x !== sel).map(x => [x, 'tp']), ...[mine.prev, mine.next].filter(x => x !== null).map(x => [x, 'pp']), ...mine.dp.filter(x => x !== sel).map(x => [x, 'dp'])];
    net.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="16 GPUs in two servers, split as t = ${t}, p = ${p}, d = ${d}">${back}<g>${ln}</g><g>${o}</g><g class="pks">${partners.map(([, k]) => `<circle class="pk ${k}" r="9"/>`).join('')}</g></svg>`;
    Scene.hits(net, g => { sel = Number(g); draw(at); net.querySelector(`[data-g="${g}"]`)?.focus(); });
    mover?.stop(); mover = Scene.mover([...net.querySelectorAll('.pk')]);
    const from = mid(sel), to = partners.map(([x]) => { const b = tile(x); return { x: b.x + b.w - 16, y: b.y + 16, o: 1 }; });
    mover.go(to.map(() => ({ ...from, o: 0 }))); mover.go(to.map((q, i) => ({ ...q, wait: i * 40, ms: 900 })));
  }
  function row(cfg) {
    const r = Pairs.follow(cfg, sel);
    return `<tr><td><bdi dir="ltr">${cfg.t} × ${cfg.p} × ${cfg.d}</bdi></td><td><bdi>1/${r.share}</bdi></td><td>${pct(r.bubble)}</td><td>${size(r.between)}</td><td>${num(r.betweenTimes)}</td></tr>`;
  }
  function draw(i) {
    at = i; const cfg = cfgOf(i), r = Pairs.follow(cfg, sel), g = r.groups;
    eq.innerHTML = `<bdi dir="ltr"><b style="color:var(--tp)">${cfg.t}</b> × <b style="color:var(--pp)">${cfg.p}</b> × <b style="color:var(--dp)">${cfg.d}</b> = 16 GPUs</bdi>`;
    scene(cfg); say.innerHTML = set.say[i](r);
    facts.innerHTML = i < F
      ? `<div><b><bdi>1/${r.share}</bdi></b><span>of the weights on each GPU</span></div><div><b>${pct(r.bubble)}</b><span>bubble, compared with the compute time</span></div><div><b>${size(r.between)}</b><span>sent by GPU ${sel} between the servers in one batch</span></div><div><b>${num(r.betweenTimes)}</b><span>${r.betweenTimes === 1 ? 'time' : 'times'} it uses the slow link in one batch</span></div>`
      : `<div class="cmp"><table><caption>The three choices, for GPU ${sel}</caption><thead><tr><th>t × p × d</th><th>Weights per GPU</th><th>Bubble</th><th>Between servers</th><th>Slow-link uses</th></tr></thead><tbody>${set.frames.map(row).join('')}</tbody></table></div>`;
    const place = list => Pairs.crosses(list) ? 'across both servers, over the slow link' : `inside server ${Pairs.server(list[0]) + 1}, over fast links`;
    const pp = [g.prev !== null && `gets from GPU ${g.prev}`, g.next !== null && `sends to GPU ${g.next}`].filter(Boolean);
    info.innerHTML = `<p><b>GPU ${sel}</b> in this choice:</p>
      <div data-axis="tp"><b>TP group</b><span>${g.tp.length ? `GPUs ${g.tp.join(', ')}` : 'None: layers are not cut'}</span><span>${g.tp.length ? `${place(g.tp)}. In every layer of every microbatch.` : ''}</span></div>
      <div data-axis="pp"><b>Pipeline</b><span>${pp.length ? pp.join(', ') : 'None: one stage'}</span><span>${pp.length ? `${[g.prev, g.next].filter(x => x !== null).map(x => Pairs.server(x) === Pairs.server(sel) ? `GPU ${x} is in the same server` : `GPU ${x} is in the other server`).join('. ')}. Once per microbatch.` : ''}</span></div>
      <div data-axis="dp"><b>DP group</b><span>${g.dp.length ? `GPUs ${g.dp.join(', ')}` : 'None: one copy'}</span><span>${g.dp.length ? `${place(g.dp)}. Once per batch.` : ''}</span></div>`;
  }
  const pl = api.player(ph, { count: F + 1, draw, ms: 4200 });
  return () => { pl.stop(); mover?.stop(); };
};
