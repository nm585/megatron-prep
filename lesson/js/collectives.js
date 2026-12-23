// הלוגיקה: Codex (sims/collectives.js). הציור: Claude, בסגנון של צעד 5. ארבעה GPUs, והנתונים עצמם זזים ביניהם.
window.collectivesSim = function (el, api) {
  const TEXT = {
    send: ['<b style="color:var(--pp)">PP.</b> The two GPUs of stage 1 finished a microbatch. Their activations are ready to be sent.',
      '<b style="color:var(--pp)">Send.</b> Each GPU in stage 2 received the activations from its partner in stage 1. The senders still hold their data.'],
    reduce: ['<b>Every GPU starts with its own partial value.</b> A block is 1, so GPU 3 holds the value 3. In TP these are partial sums inside a layer. In DP they are the gradients of the copies.',
      '<b>First exchange.</b> Each pair exchanges values and adds them.',
      '<b>Second exchange.</b> The pairs exchange their sums. Now every GPU holds the full sum: 1 + 2 + 3 + 4 = 10. It is still one number.'],
    gather: ['<b style="color:var(--tp)">Every GPU holds one piece of the tensor.</b> We will meet this again in the scatter/gather step.',
      '<b style="color:var(--tp)">First exchange.</b> Each pair exchanges pieces. Nothing is added, only collected.',
      '<b style="color:var(--tp)">Second exchange.</b> The pairs exchange everything they collected. Every GPU holds the full tensor, in the original order.'],
  };
  const W = 420, H = 150, XY = [[10, 10], [10, 210], [570, 10], [570, 210]], AX = { send: 'pp', reduce: 'any', gather: 'tp' };
  const M = api.make, sim = M('section', 'sim part coll', '<h3>Simulator: what moves between the GPUs</h3><p class="note">Four GPUs with small numbers. The order of the exchanges is one simple way to do it, chosen for illustration. Click any GPU to follow it.</p>');
  const ctl = M('div', 'ctl'), net = M('div', 'net'), say = M('p', 'say'), ph = M('div'), facts = M('div', 'facts'), info = M('p', 'note'); let mode = 'send', pl, move, svg, under, fx, frames, origin, sel = 0, at = 0;
  say.setAttribute('aria-live', 'polite'); info.setAttribute('role', 'status'); sim.append(ctl, net, say, ph, facts, info); el.append(sim);
  // המקום של הערך של GPU c בתוך תיבה g. בסכום: c+1 קוביות, אחרי הקוביות של הקודמים
  const slot = (g, c) => ({ x: XY[g][0] + 82 + (mode === 'reduce' ? c * (c + 1) / 2 * 26 : mode === 'gather' ? c * 82 : 0), y: XY[g][1] + (mode === 'reduce' ? 62 : 35) });
  const block = c => mode === 'reduce' ? Array.from({ length: c + 1 }, (_, i) => `<rect class="lay r${c}" x="${i * 26}" width="23" height="26" rx="4"/>`).join('') : `<rect class="lay r${mode === 'send' ? 0 : c}" width="${mode === 'send' ? 200 : 78}" height="80" rx="5"/><rect class="tag" x="${mode === 'send' ? 86 : 25}" y="26" width="28" height="28" rx="6"/><text class="gt" x="${mode === 'send' ? 100 : 39}" y="45">${c + 1}</text>`;
  const holds = (i, g, c) => origin[i].values[g].includes(c + 1) && !(mode === 'send' && c > 1); // ב-send שלב 2 מתחיל ריק
  const layout = i => { const o = []; for (let g = 0; g < 4; g++) for (let c = 0; c < 4; c++) { const q = { ...slot(g, c), o: holds(i, g, c) ? 1 : 0 }; if (mode === 'send' && g === c + 2) Object.assign(q, slot(g, 0)); if (q.o && i && !holds(i - 1, g, c)) { const a = frames[i].transfers.find(t => t[1] === g)[0]; Object.assign(q, { from: slot(a, mode === 'send' ? 0 : c), ms: 1100 }); } o.push(q); } return o; };
  function build() {
    frames = Collectives.frames(mode); origin = mode === 'reduce' ? Collectives.frames('gather') : frames; move?.stop(); // בסכום: מי תרם, לפי אותו סדר החלפות
    const cap = mode === 'send' ? '<text class="stn" x="220" y="195">Stage 1</text><text class="stn" x="780" y="195">Stage 2</text>' : '';
    net.innerHTML = `<svg viewBox="0 0 1000 372" role="group" aria-label="Four GPUs that exchange data"><g class="under"></g>${XY.map(([x, y]) => `<rect class="til" x="${x}" y="${y}" width="${W}" height="${H}" rx="12"/>`).join('')}${cap}<g class="m-${mode} ${mode === 'gather' ? 'cutT' : ''}">${Array.from({ length: 16 }, (_, k) => `<g class="i">${block(k % 4)}</g>`).join('')}</g><g class="fx"></g></svg>`;
    svg = net.firstChild; move = Scene.mover([...svg.querySelectorAll('.i')]); under = svg.querySelector('.under'); fx = svg.querySelector('.fx');
  }
  function overlay(i) {
    const a = AX[mode], { values, transfers } = frames[i]; let u = '';
    transfers.forEach(([f, t]) => { if (mode !== 'send' && f > t) return; const [x1, y1] = XY[f], [x2, y2] = XY[t], x = x1 + 40; u += x1 === x2 ? `<path class="ln ${a}" d="M${x} ${y1 + H}V${y2}"/><circle class="dt ${a}" cx="${x}" cy="${y1 + H}" r="5.5"/><circle class="dt ${a}" cx="${x}" cy="${y2}" r="5.5"/>` : `<path class="ln ${a}" d="M${x1 + W} ${y1 + H / 2}H${x2}"/>${mode === 'send' ? '' : `<circle class="dt ${a}" cx="${x1 + W}" cy="${y1 + H / 2}" r="5.5"/>`}<circle class="dt ${a}" cx="${x2}" cy="${y2 + H / 2}" r="5.5"/>`; });
    under.innerHTML = u;
    fx.innerHTML = XY.map(([x, y], g) => (mode === 'reduce' ? `<text class="sum" x="${x + W - 34}" y="${y + 84}">${values[g][0]}</text>` : '') + Scene.gpu({ x, y, w: W, h: H, name: `GPU ${g + 1}`, key: g, on: g === sel })).join('');
    Scene.hits(fx, k => { sel = +k; overlay(at); });
    const v = values[sel].filter(n => mode !== 'send' || n < 3), got = i ? transfers.find(t => t[1] === sel) : null;
    info.innerHTML = `<b>GPU ${sel + 1}</b> holds ${mode === 'reduce' ? `the number ${v[0]}` : v.length ? `${v.length === 1 ? 'piece' : 'pieces'} ${v.join(', ')}` : 'nothing yet'}.${got ? ` In this exchange it got data from GPU ${got[0] + 1}.` : i && mode === 'send' ? ` It sent its data to GPU ${sel + 3}.` : ''}`;
  }
  function draw(i) {
    at = i; move.go(layout(i)); overlay(i); say.innerHTML = TEXT[mode][i];
    const n = frames[i].values, big = Math.max(...n.map(x => x.length));
    facts.innerHTML = mode === 'send' ? `<div><b><bdi>${frames[i].transfers.length}</bdi></b><span>transfers so far, one for each pair</span></div><div><b>One way</b><span>stage 2 needs the data of stage 1</span></div>` : `<div><b><bdi>${i}</bdi></b><span>${i === 1 ? 'exchange' : 'exchanges'} so far</span></div><div><b><bdi>${big}</bdi></b><span>${mode === 'reduce' ? 'number in each GPU: the sum has the same size as each part' : `${big === 1 ? 'piece' : 'pieces'} in each GPU: at the end, 4 times more data than at the start`}</span></div>`;
    if (mode === 'send') net.scrollTo({ left: i ? net.scrollWidth : 0, behavior: Scene.still() ? 'auto' : 'smooth' });
  }
  const start = () => { pl?.stop(); ph.textContent = ''; build(); pl = api.player(ph, { count: frames.length, draw, ms: 4200 }); };
  api.choice(ctl, { legend: 'Operation', value: mode, options: [{ v: 'send', t: 'send/recv' }, { v: 'reduce', t: 'all-reduce' }, { v: 'gather', t: 'all-gather' }], onChange: v => { mode = v; start(); } });
  start();
  return () => { pl.stop(); move.stop(); };
};
