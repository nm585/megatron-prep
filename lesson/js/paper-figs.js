// אחראי: Claude. לפי זיו (28.12.2026): לשחזר את פיגרי הצינור מהמאמר (3 ו-4), כחול קדימה וירוק אחורה.
// הציור מחושב ב-Schedule.run עם אותם נתונים כמו בפיגרים: 4 GPUs, 8 microbatches, ואחורה לוקח פי 2 מקדימה.
window.paperFig = function (el, api, { kind, v = 1, figure, caption }) {
  const p = 4, g = sched({ kind, v, top: 10 });
  let o = g.o;
  const fy = g.bottom + 4;
  o += kind === 'gpipe' ? `<text class="lbl" x="${g.flushX}" y="${fy + 44}" text-anchor="middle">Devices idle</text>` : '';
  o += timeAxis(g.x0, fy + 56);
  const fig = api.make('figure', 'pfig', `<svg viewBox="0 0 1000 ${fy + 72}" role="img" aria-label="${caption}">${o}</svg>
    <figcaption>Figure ${figure} of the paper, redrawn from the simulator. ${caption}</figcaption>
    ${legend(v > 1)}`);
  el.append(fig);
};
const legend = two => `<div class="lgd"><span><i class="F"></i>Forward Pass</span><span><i class="B"></i>Backward Pass</span>${two ? '<span><i class="F k1"></i><i class="B k1"></i>Second chunk</span>' : ''}<span><i class="idle"></i>gray: the pipeline bubble, the device is idle</span></div>`;
const timeAxis = (x0, y) => `<text class="lbl" x="${x0}" y="${y + 6}">Time</text><path class="ax" d="M${x0 + 52} ${y}H${x0 + 190}"/><path class="ax" d="M${x0 + 182} ${y - 7}L${x0 + 192} ${y}L${x0 + 182} ${y + 7}"/>`;
// לוח זמנים אחד כמו בפיגר: 4 devices, 8 microbatches, ואחרי ה-flush ה-batch הבא (9 עד 16). במאמר ציר הזמן מגיע ל-47 יחידות בכל שלושת התזמונים.
function sched({ kind, v = 1, top }) {
  const p = 4, m = 8, s = Schedule.run({ kind, p, m, v }), next = Schedule.run({ kind, p, m, v });
  const end = 47, L = 92, W = 1000, unit = (W - L - 12) / end, H = 46, G = 6;
  const x = t => L + t * unit, y = i => top + i * (H + G);
  let o = '';
  for (let i = 0; i < p; i++) o += `<text class="dev" x="${L - 10}" y="${y(i) + H / 2 + 5}" text-anchor="end">Device ${i + 1}</text><rect class="idle" x="${x(0)}" y="${y(i)}" width="${x(end) - x(0)}" height="${H}"/>`;
  const box = (j, shift, add) => { const w = (j.end - j.start) * unit; if (j.start + shift >= end) return ''; const cut = Math.min(w, x(end) - x(j.start + shift));
    return `<rect class="${j.type} k${j.chunk % 2}" x="${x(j.start + shift) + .5}" y="${y(j.gpu)}" width="${Math.max(0, cut - 1)}" height="${H}"/>${cut > 14 ? `<text class="n ${j.type} k${j.chunk % 2}" x="${x(j.start + shift) + cut / 2}" y="${y(j.gpu) + H / 2 + 5}" text-anchor="middle">${j.micro + 1 + add}</text>` : ''}`; };
  s.jobs.forEach(j => { o += box(j, 0, 0); });
  next.jobs.forEach(j => { o += box(j, s.total, m); });
  const bottom = y(p);
  o += `<path class="flush" d="M${x(s.total)} ${top - 6}V${bottom + 8}"/><text class="lbl" x="${x(s.total)}" y="${bottom + 26}" text-anchor="middle">Pipeline flush</text>`;
  return { o, bottom: bottom + 4, flushX: x(s.total), x0: x(0) };
}
// לפי נבו (29.12.2026, דרישת המרצה): פיגר 4 תמיד שלם, שני החצאים והחץ ביניהם כמו במאמר. focus מדגיש את החצי שהשלב מדבר עליו
// לפי נבו (29.12.2026, אחר כך): בשלב 1f1b רק החצי העליון (only: 'top'), כי interleaving מופיע רק בשקף שלו
window.paperFig4 = function (el, api, { focus, caption, only }) {
  if (only === 'top') {
    const t = sched({ kind: '1f1b', top: 10 });
    el.append(api.make('figure', 'pfig', `<svg viewBox="0 0 1000 ${t.bottom + 72}" role="img" aria-label="${caption}">${t.o}${timeAxis(t.x0, t.bottom + 56)}</svg>
    <figcaption>The top half of Figure 4 of the paper, redrawn from the simulator. ${caption}</figcaption>
    ${legend(false)}`));
    return;
  }
  const a = sched({ kind: '1f1b', top: 10 }), mid = a.bottom + 36, b = sched({ kind: '1f1b', v: 2, top: mid + 74 });
  const dim = half => focus && focus !== half ? ' style="opacity:.4"' : '';
  let o = `<g${dim('top')}>${a.o}</g>`;
  o += `<g class="arr4"><path d="M${a.x0 + 300} ${mid}V${mid + 46}" class="ax"/><path d="M${a.x0 + 290} ${mid + 36}L${a.x0 + 300} ${mid + 50}L${a.x0 + 310} ${mid + 36}" class="ax"/><text class="lbl" x="${a.x0 + 322}" y="${mid + 30}">Assign multiple stages to each device</text></g>`;
  o += `<g${dim('bottom')}>${b.o}</g>` + timeAxis(b.x0, b.bottom + 56);
  el.append(api.make('figure', 'pfig', `<svg viewBox="0 0 1000 ${b.bottom + 72}" role="img" aria-label="${caption}">${o}</svg>
    <figcaption>Figure 4 of the paper, redrawn from the simulator, both halves as in the paper. ${caption}</figcaption>
    ${legend(true)}`));
};
// פיגר 6 מחדש: גודל הבועה (n − d)/b′ מול d, לפי §3.3.1. אותן ארבע סדרות כמו במאמר.
window.paperFig6 = function (el, api) {
  const series = [{ n: 32, b: 32, mk: 'o', dash: '' }, { n: 32, b: 128, mk: 'd', dash: '6 5' }, { n: 128, b: 128, mk: 't', dash: '' }, { n: 128, b: 512, mk: 's', dash: '6 5' }];
  const ds = [1, 2, 4, 8, 16, 32, 64], W = 760, H = 360, L = 70, R = 20, T = 20, B = 60;
  const x = d => L + Math.log2(d) / 6 * (W - L - R), y = v => T + (1 - v) * (H - T - B);
  const mark = (k, cx, cy) => k === 'o' ? `<circle cx="${cx}" cy="${cy}" r="6"/>` : k === 'd' ? `<path d="M${cx} ${cy - 7}L${cx + 7} ${cy}L${cx} ${cy + 7}L${cx - 7} ${cy}Z"/>` : k === 't' ? `<path d="M${cx} ${cy - 7}L${cx + 7} ${cy + 6}L${cx - 7} ${cy + 6}Z"/>` : `<rect x="${cx - 6}" y="${cy - 6}" width="12" height="12"/>`;
  let o = '';
  [0, .25, .5, .75, 1].forEach(v => { o += `<path class="grid" d="M${L} ${y(v)}H${W - R}"/><text class="tk" x="${L - 10}" y="${y(v) + 5}" text-anchor="end">${v.toFixed(2)}</text>`; });
  ds.forEach(d => { o += `<text class="tk" x="${x(d)}" y="${H - B + 24}" text-anchor="middle">${d}</text>`; });
  o += `<text class="ax-t" x="${(L + W - R) / 2}" y="${H - 8}" text-anchor="middle">Data-parallel size (d)</text><text class="ax-t" transform="translate(18 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle">Pipeline bubble size</text>`;
  series.forEach((s, i) => {
    const pts = ds.filter(d => d <= Math.min(s.n, 64)).map(d => [x(d), y((s.n - d) / s.b)]);
    o += `<g class="ser s${i}"><path class="line" d="M${pts.map(p => p.join(' ')).join('L')}" ${s.dash ? `stroke-dasharray="${s.dash}"` : ''}/>${pts.map(([cx, cy]) => mark(s.mk, cx, cy)).join('')}</g>`;
  });
  const key = series.map((s, i) => `<span><svg viewBox="0 0 40 16" width="40" height="16" aria-hidden="true"><g class="ser s${i}"><path class="line" d="M2 8H38" ${s.dash ? `stroke-dasharray="${s.dash}"` : ''}/>${mark(s.mk, 20, 8)}</g></svg>n = ${s.n}, b′ = ${s.b}</span>`).join('');
  el.append(api.make('figure', 'pfig f6', `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Pipeline bubble size against the data-parallel size d, for four settings of n and b′. Each line falls as d grows.">${o}</svg>
    <div class="lgd">${key}</div>
    <figcaption>Figure 6 of the paper, redrawn: the pipeline bubble size, (n − d)/b′, against the data-parallel size d, with tensor parallelism t = 1. n is the number of GPUs, and b′ = B/b is the number of microbatches in the batch.</figcaption>`));
};
