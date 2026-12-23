// אחראי: Claude
Book.add({
  id: 'tp', title: 'מחלקים כל שכבה מבפנים: Tensor parallelism', minutes: 11, axis: 'tp',
  answers: [{ id: 'tp', label: 'למה חותכים את A לפי עמודות ולא לפי שורות? מה היה קורה ל־GeLU?' }],
  render(el, api) {
    api.quote(el, QUOTES.tp);
    api.html(el, `<div class="key"><p>שכבת טרנספורמר היא <bdi>attention</bdi> ואחריו <bdi>MLP</bdi>. ה־<bdi>MLP</bdi> הוא שתי מכפלות של מטריצות, <bdi>A</bdi> ואז <bdi>B</bdi>, עם <bdi>GeLU</bdi> באמצע. כאן כל <bdi>GPU</bdi> מחזיק <b>חלק מהמשקולות</b> של אותה שכבה, וכולם עובדים על <b>אותן דוגמאות</b>.</p></div>`);
    const stop = Views.tp(el, api);
    api.html(el, `<h3>ומה עם attention?</h3><p>ב־<bdi>attention</bdi> החלוקה טבעית עוד יותר: הראשים לא תלויים זה בזה, ולכן כל <bdi>GPU</bdi> מחשב ראשים שלמים משלו. בסוף מחברים, כמו ב־<bdi>MLP</bdi>.</p>
      <div class="fig"><img src="assets/figures/fig5.png" alt="איור 5 מהמאמר: חלוקה של MLP ושל attention בין שני GPUs"><p class="note">איור 5, עמ׳ 5: <bdi>(a)</bdi> הוא <bdi>MLP</bdi>, <bdi>(b)</bdi> הוא <bdi>attention</bdi>. מקור: <bdi>Narayanan et al., SC ’21</bdi></p></div>`);
    api.ask(el, this.answers[0]);
    return stop;
  },
});
