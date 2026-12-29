// אחראי: Claude
// לפי נבו (29.12.2026): הציטוט של §2.3 מחולק בין שני השלבים, בלי לשנות מילה (quotes.js לא משתנה).
// שלב tp: ההסבר, הבלוק כולו והחידון. שלב tp-try: פיגר 5 ופיגר 2 יחד, ואז הסימולטורים בסדר שבתוך שכבה: קודם (b) attention ואז (a) ה-MLP, כל אחד עם הפסקה שלו.
const TPQ = () => { const P = QUOTES.tp.html.match(/<p>[\s\S]*?<\/p>/g) || [], pick = ks => ks.map(k => P[k]).join(''); return {
  att: { src: QUOTES.tp.src, html: pick([7]), legend: 'Blue = attention is split by heads.' },
  mlp: { src: QUOTES.tp.src, html: pick([2, 3, 4, 5, 6, 8]), legend: 'Green = why this cut saves communication. Red = the reason (GeLU is not linear). Yellow = where results still have to be combined.' },
}; };
Book.add({
  id: 'tp', title: 'Split each layer from the inside: tensor parallelism', minutes: 4, axis: 'tp',
  render(el, api) {
    // לפי נבו (29.12.2026): בלי פסקה מהמאמר בראש השלב, כי אין במאמר פסקה שמתאימה יותר
    api.html(el, `<div class="key"><p>A transformer layer is attention followed by an MLP. The MLP is two matrix multiplications, A and then B, with GeLU in between. Here each GPU holds <b>part of the weights</b> of the same layer, and all of them work on the <b>same examples</b>.</p></div>`);
    Views.blockCut(el, api);
    api.quiz(el, { id: 'tp-what', q: 'In tensor parallelism, what does each GPU hold, and which examples does it work on?', options: [
      { t: 'Part of the weights of every layer, and the same examples as the other GPUs.', ok: true, why: 'All the GPUs work on the same examples at the same time. Each one computes its part of every layer, and then they add their parts.' },
      { t: 'A full copy of the model, and different examples.', why: 'That is data parallelism. In TP the weights of each layer are cut between the GPUs.' },
      { t: 'Some of the layers, and the output of the GPU before it.', why: 'That is pipeline parallelism. In TP every GPU has a part of every layer.' }] });
    // לפי נבו (29.12.2026): הערה באדום בסוף, שיש דוגמה בעמוד הבא, עם קישור שקופץ ישר לסימולטור
    const nx = api.make('div', 'nextex', '<p><b>Example on the next page.</b> Two simulators show TP step by step on two GPUs: first (b) attention, then (a) the MLP, as in Figure 5. Follow the word “sat” on both GPUs at once, and see the one point where they add their parts: g, the all-reduce.</p><p><a class="go" href="#tp-try">Go to the attention simulator →</a></p>');
    // אם הצעד עוד מחכה לאישור קריאה, הקישור לא עוקף אותו: מראים איפה לסמן
    const go = nx.querySelector('a'), msg = api.make('p', 'note'); msg.setAttribute('aria-live', 'polite'); nx.append(msg);
    go.onclick = e => { if (document.getElementById('next')?.disabled) { e.preventDefault(); msg.textContent = 'First tick “I read this page to the end” below. Then this button takes you there.'; return; } window.tpJump = true; };
    el.append(nx);
  },
});
// לפי נבו (29.12.2026): פיגר 5 ומתחתיו פיגר 2, עם חצים מ-(b) ומ-(a) אל המקום שלהם בתוך שכבה של פיגר 2, ותוויות על פיגר 2. הקואורדינטות של התמונות נמדדו מהקבצים (fig5 580×684, fig2 1185×274)
const FIG52 = () => {
  const S = 800 / 580, X5 = 192, Y2 = 1040, L = [[72, 342, 'Attention (Fig. 5b)'], [340, 558, 'MLP (Fig. 5a)'], [610, 880, 'Attention (Fig. 5b)'], [878, 1100, 'MLP (Fig. 5a)']];
  const br = L.map(([a, b, t]) => `<path class="br" d="M${a + 2} ${Y2 + 8}V${Y2 - 8}H${b - 2}V${Y2 + 8}"/><text x="${(a + b) / 2}" y="${Y2 - 18}">${t}</text><rect class="ol" x="${a + 2}" y="${Y2 + 60}" width="${b - a - 4}" height="116" rx="14"/>`).join('');
  const ya = Math.round(115 * S), yb = Math.round(395 * S), xa = Math.round(X5 + 562 * S), xb = Math.round(X5 + 15 * S);
  return `<figure class="f52" translate="no"><svg viewBox="0 0 1185 1372" role="img" aria-label="Figure 5 of the paper on top, and Figure 2 under it. Arrows show that the attention block of Figure 5b and the MLP block of Figure 5a are the two parts of one transformer layer in Figure 2. Each layer of Figure 2 is one pipeline stage, and its top and bottom halves are the two tensor-parallel GPUs.">
    <defs><marker id="f52a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>
    <image href="assets/figures/fig5.png" x="${X5}" y="0" width="800" height="${Math.round(684 * S)}"/>
    <svg x="0" y="${Y2}" width="1185" height="235" viewBox="0 0 1185 235"><image href="assets/figures/fig2.png" width="1185" height="274"/></svg>
    <path class="ar" marker-end="url(#f52a)" d="M${xb} ${yb}H150Q110 ${yb} 110 ${yb + 40}V930Q110 962 150 962H180Q207 962 207 984"/>
    <path class="ar" marker-end="url(#f52a)" d="M${xa} ${ya}H1112Q1152 ${ya} 1152 ${ya + 40}V930Q1152 962 1112 962H478Q448 962 448 984"/>
    ${br}
    <text class="pp" x="315" y="${Y2 + 274}">Pipeline stage 1: one group of GPUs</text><text class="pp" x="855" y="${Y2 + 274}">Pipeline stage 2: the next group</text>
    <text class="tp" x="592" y="${Y2 + 318}">Tensor MP partition #1 and #2: the top and bottom half</text><text class="tp" x="592" y="${Y2 + 352}">of every block, on GPU 1 and GPU 2 of the stage</text>
  </svg><figcaption class="note">Figure 5, p. 5, and Figure 2, p. 3 (its caption is left out here). Labels and arrows are ours. Source: Narayanan et al., SC ’21</figcaption></figure>`;
};
Book.add({
  id: 'tp-try', title: 'Splitting the MLP and attention', minutes: 10, axis: 'tp',
  render(el, api) {
    // לפי נבו (29.12.2026): הפסקה משמאל, ומימין פיגר 5 ופיגר 2 יחד. שלב פיגר 2 הנפרד הוסר. הסימולטורים בסדר שבתוך שכבה: קודם (b) ואז (a)
    const top = api.make('div', 'side2', `<div class="said"></div><div class="fig">${FIG52()}</div>`);
    el.append(top); const said = top.querySelector('.said');
    api.quote(said, { src: 'From the paper · §2, p. 3', html: '<p>In this section, we discuss the parallelism techniques that facilitate the efficient training of large models that do not fit in the memory of a single GPU. In this work, we combine pipeline model parallelism and tensor model parallelism (combination shown in Figure 2) with data parallelism. We call this PTD-P for short.</p>', legend: 'The caption of Figure 2 in the paper: “Combination of tensor and pipeline model parallelism (MP) used in this work for transformer-based models.”' });
    api.html(said, `<div class="key"><p><b>How the pieces fit together:</b></p><ol>
      <li>Figure 5 shows the two parts of one transformer layer: (b) attention, and after it (a) the MLP.</li>
      <li>In Figure 2, these two parts make one <b>transformer layer</b>, and the layers come one after the other.</li>
      <li>PP gives each group of GPUs some of the layers. This is a <b>pipeline stage</b> (“Pipeline MP partition”). In the figure, each stage has one layer.</li>
      <li>Inside each stage, TP cuts every block of every layer between the GPUs of the group. The top half goes to one GPU and the bottom half to the other (“Tensor MP partition #1 and #2”).</li></ol></div>`);
    api.html(el, '<p>The two simulators follow the order inside a layer: first (b) attention, then (a) the MLP. In every step you see both GPUs at once, so you can follow what each one holds and what it computes.</p>');
    api.html(el, '<h3 id="tp-att" tabindex="-1">(b) Attention on two GPUs</h3>');
    api.quote(el, TPQ().att);
    api.html(el, '<p>W<sub>Q</sub>, W<sub>K</sub> and W<sub>V</sub> are cut by columns, so each GPU computes <b>whole heads</b>. W<sub>O</sub> is cut by rows, and one all-reduce adds the parts.</p>');
    const stop2 = Views.block(el, api, { tp: 'att' });
    api.html(el, '<h3>(a) The MLP on two GPUs</h3>');
    api.quote(el, TPQ().mlp);
    const stop = Views.block(el, api, { tp: 'mlp' });
    if (window.tpJump) { window.tpJump = false; const h = el.querySelector('#tp-att'); setTimeout(() => { h.scrollIntoView({ block: 'start' }); h.focus({ preventScroll: true }); }, 60); }
    return () => { stop(); stop2(); };
  },
});
