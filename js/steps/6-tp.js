// אחראי: Claude
// לפי נבו (29.12.2026): הציטוט של §2.3 מחולק בין שני השלבים, בלי לשנות מילה (quotes.js לא משתנה).
// שלב tp: ההסבר, הבלוק כולו והחידון. שלב tp-try: פיגר 5 ופיגר 2 יחד, ואז הסימולטורים בסדר שבתוך שכבה: קודם (b) attention ואז (a) ה-MLP, כל אחד עם הפסקה שלו.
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
Book.add({
  id: 'tp-try', title: 'Splitting the MLP and attention', minutes: 10, axis: 'tp',
  render(el, api) {
    // לפי נבו (29.12.2026): הפסקה משמאל, ומימין פיגר 5 ופיגר 2 יחד. שלב פיגר 2 הנפרד הוסר. הסימולטורים בסדר שבתוך שכבה: קודם (b) ואז (a)
    return Views.tpTry(el, api, { said: said => {
      api.quote(said, { src: 'From the paper · §2, p. 3', html: '<p>In this section, we discuss the parallelism techniques that facilitate the efficient training of large models that do not fit in the memory of a single GPU. In this work, we combine pipeline model parallelism and tensor model parallelism (combination shown in Figure 2) with data parallelism. We call this PTD-P for short.</p>', legend: 'The caption of Figure 2 in the paper: “Combination of tensor and pipeline model parallelism (MP) used in this work for transformer-based models.”' });
    } });
  },
});
