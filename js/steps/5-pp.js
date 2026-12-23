// אחראי: Claude
Book.add({
  id: 'pp', title: 'מחלקים את השכבות: Pipeline parallelism', minutes: 9, axis: 'pp',
  answers: [{ id: 'pp', label: 'בצינור של 4 GPUs, מה עושה ה־GPU האחרון ברגע שבו הראשון מתחיל את ה־microbatch הראשון? ולמה?' }],
  render(el, api) {
    api.quote(el, QUOTES.pp);
    api.html(el, `<div class="key"><p>הפעם מחלקים את <b>השכבות</b>: ה־<bdi>GPU</bdi> הראשון מחזיק את השכבות הראשונות, השני את הבאות, וכך הלאה. ה־<bdi>batch</bdi> מתחלק ל־<bdi>microbatches</bdi>, שזורמים כמו בפס ייצור.</p>
      <p>אם מעדכנים משקולות באמצע הזרימה, <bdi>microbatch</bdi> יכול לעבור קדימה עם משקולות אחת ואחורה עם אחרת. לכן מסיימים את כל ה־<bdi>microbatches</bdi>, ורק אז מעדכנים. המחיר: בתחילת כל <bdi>batch</bdi> ובסופו חלק מה־<bdi>GPUs</bdi> מחכים. הזמן הזה הוא ה<b>בועה</b>, <bdi>bubble</bdi>.</p></div>`);
    const stop = Views.pp(el, api);
    api.html(el, '<p class="note">ההדמיה מראה רק את המעבר קדימה. בכיתה נוסיף את המעבר אחורה ונחשב כמה הבועה עולה.</p>');
    api.ask(el, this.answers[0]);
    return stop;
  },
});
