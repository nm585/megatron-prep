// הלוגיקה: Codex (sims/collectives.js). הציור: Claude. ארבעה GPUs, והנתונים זזים ביניהם בחצים.
window.collectivesSim = function (el, api) {
  const TEXT = {
    send: ['PP: the two GPUs of stage 1 finished a microbatch. Their activations are ready to be sent.',
      'Each GPU in stage 2 received the activations from its partner in stage 1. The senders still hold their data.'],
    reduce: ['Every GPU starts with its own partial value. In TP these are partial sums inside a layer. In DP they are the gradients of the copies.',
      'Each pair exchanges values and adds them.',
      'The pairs exchange their sums. Now every GPU holds the full sum: 1 + 2 + 3 + 4 = 10.'],
    gather: ['After scatter/gather, every GPU holds one piece of the tensor.',
      'Each pair exchanges pieces. Nothing is added, only collected.',
      'The pairs exchange everything they collected. Every GPU holds the full tensor, in the original order.'],
  };
  const XY = [[20, 20], [20, 170], [440, 20], [440, 170]], W = 200, H = 100;
  const sim = api.make('section', 'sim', '<h3>Try it: what moves between the GPUs</h3><p class="note">Four GPUs with small numbers. Blue cells just changed. The exchange order is one simple way to do it, chosen for illustration.</p>');
  const ctl = api.make('div', 'ctl'), pic = api.make('div', 'pic'), say = api.make('p', 'say'), ph = api.make('div'); let mode = 'send', pl;
  say.setAttribute('aria-live', 'polite'); sim.append(ctl, pic, say, ph); el.append(sim);
  function draw(i) {
    const states = Collectives.frames(mode), { values, transfers } = states[i], before = i ? states[i - 1].values : values; let o = '';
    transfers.forEach(([a, b]) => {
      const [x1, y1] = XY[a], [x2, y2] = XY[b], side = a < b ? -14 : 14;
      const d = x1 === x2 ? `M${x1 + W / 2 + side} ${y1 < y2 ? y1 + H : y1}V${y1 < y2 ? y2 - 4 : y2 + H + 4}` : `M${x1 < x2 ? x1 + W : x1} ${y1 + H / 2 + side}H${x1 < x2 ? x2 - 4 : x2 + W + 4}`;
      o += `<path class="flow" d="${d}" marker-end="url(#co)"/>`;
    });
    XY.forEach(([x, y], g) => {
      const v = values[g], w = 40, x0 = x + W / 2 - v.length * w / 2;
      o += `<rect x="${x}" y="${y}" width="${W}" height="${H}" rx="12" fill="var(--soft)" stroke="var(--line)" stroke-width="1.5"/><text x="${x + W / 2}" y="${y + 27}" class="cap">GPU ${g + 1}${mode === 'send' ? (g < 2 ? ', stage 1' : ', stage 2') : ''}</text>`;
      v.forEach((n, k) => { const fresh = i > 0 && !before[g].includes(n); o += `<rect x="${x0 + k * w + 2}" y="${y + 44}" width="${w - 4}" height="36" rx="6" fill="${fresh ? 'var(--hi)' : 'var(--bg)'}" stroke="var(--line)"/><text x="${x0 + k * w + w / 2}" y="${y + 68}" class="${fresh ? 'inv' : ''}">${n}</text>`; });
    });
    const label = values.map((v, g) => `GPU ${g + 1} holds ${v.join(', ')}`).join('; ');
    pic.innerHTML = `<svg viewBox="0 0 660 290" role="img" aria-label="${label}"><defs><marker id="co" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="14" markerHeight="14" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--hi)"/></marker></defs>${o}</svg>`;
    say.textContent = TEXT[mode][i];
  }
  const start = () => { pl?.stop(); ph.textContent = ''; pl = api.player(ph, { count: Collectives.frames(mode).length, draw, ms: 3200 }); pl.go(0); };
  api.choice(ctl, { legend: 'Operation', value: mode, options: [{ v: 'send', t: 'send/recv' }, { v: 'reduce', t: 'all-reduce' }, { v: 'gather', t: 'all-gather' }], onChange: v => { mode = v; start(); } });
  start();
  return () => pl.stop();
};
