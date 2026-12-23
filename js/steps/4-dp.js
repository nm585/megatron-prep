// אחראי: Claude
Book.add({
  id: 'dp', title: 'מחלקים את הדוגמאות: Data parallelism', minutes: 6, axis: 'dp',
  answers: [{ id: 'dp', label: 'מודל לא נכנס לזיכרון של GPU אחד. האם DP לבדו יפתור את זה? למה?' }],
  render(el, api) {
    api.quote(el, QUOTES.dp);
    api.html(el, '<div class="key"><p>כל <bdi>GPU</bdi> מחזיק <b>עותק מלא</b> של המודל ומקבל <b>דוגמאות אחרות</b>. בסוף הצעד מאחדים את הגרדיאנטים, כדי שכל העותקים יעדכנו את המשקולות באותה צורה.</p></div>');
    const stop = Views.dp(el, api);
    api.html(el, '<p>שימו לב למספר האמצעי: הוא נשאר <bdi>100%</bdi> בכל בחירה. לכן במאמר מפעילים <bdi>DP</bdi> גם על חלקים של מודל, אחרי שכבר חילקו אותו בדרך אחרת.</p>');
    api.ask(el, this.answers[0]);
    return stop;
  },
});
