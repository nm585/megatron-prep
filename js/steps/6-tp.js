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
    // לפי נבו (29.12.2026): במקום ההערה האדומה עם הכפתור, שורה פשוטה אחת על העמוד הבא
    api.html(el, '<p>The next page shows a whole transformer block with tensor parallelism.</p>');
  },
});
Book.add({
  id: 'tp-try', title: 'A transformer block with tensor parallelism', minutes: 3, axis: 'tp',
  render(el, api) {
    // לפי נבו (29.12.2026): הפסקה משמאל, ומימין פיגר 5 ופיגר 2 יחד. שלב פיגר 2 הנפרד הוסר. הסימולטורים בסדר שבתוך שכבה: קודם (b) ואז (a)
    // לפי נבו (30.12.2026): כאן רק הפסקה, הפיגר וההסבר של הבלוקים. הסימולטורים של (b) ו-(a) עברו לשלב רשות בסוף (10-tp-examples.js)
    Views.tpTry(el, api, { sims: false, said: said => {
      api.quote(said, { src: 'From the paper · §2, p. 3', html: '<p>In this section, we discuss the parallelism techniques that facilitate the efficient training of large models that do not fit in the memory of a single GPU. In this work, we combine pipeline model parallelism and tensor model parallelism (combination shown in Figure 2) with data parallelism. We call this PTD-P for short.</p>', legend: 'The caption of Figure 2 in the paper: “Combination of tensor and pipeline model parallelism (MP) used in this work for transformer-based models.”' });
    } });
    api.html(el, '<p class="opt-note"><b>Optional:</b> examples that run this block on two GPUs, step by step, with simulators of (b) attention and (a) the MLP. They are at the end of the preparation, after Submit. You can also <a href="#tp-examples">open them now</a>.</p>');
  },
});
