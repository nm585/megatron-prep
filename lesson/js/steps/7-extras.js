// אחראי: Codex
Book.add({
  id: 'extras',
  part: 'הרחבות',
  title: 'הרחבות: שלושה ניסויים מהמאמר',
  minutes: 0,
  render(el, api) {
    Talk.second(el, api);
    const topics = [
      {
        title: 'חישוב חוזר של תוצרי ביניים',
        figure: 17,
        section: '5.6',
        excerpt: 'However, activation recomputation is needed to support larger batch sizes.',
        reading: 'מצאו באיור איפה המדידות בלי חישוב חוזר מפסיקות.',
        explanation: 'שומרים פחות תוצרי ביניים ומחשבים אותם מחדש במעבר אחורה. באצוות קטנות תוספת החישוב פוגעת בתפוקה. הזיכרון שמתפנה מאפשר אצוות גדולות יותר, שבהן הבועה קטנה והתפוקה יכולה לעלות.',
        alt: 'בלי חישוב חוזר יש מדידות רק בגדלי אצווה קטנים. עם חישוב חוזר אפשר לבדוק אצוות גדולות יותר ולהגיע לתפוקה גבוהה יותר.',
      },
      {
        title: 'פיזור ואיסוף במדידה',
        figure: 18,
        section: '5.7',
        excerpt: 'We see an improvement of up to 11% in throughput for communication-intensive schedules (large batch size with interleaving) by reducing the amount of communication over cross-node links.',
        reading: 'השוו את הפער בין הקווים לאורך ציר גודל האצווה.',
        explanation: 'שולחים חתיכות שונות דרך הקישורים בין שרתים ומרכיבים את הטנזור בשרת המקבל. המדידה מראה תועלת כשהתזמון מייצר הרבה תקשורת.',
        alt: 'התפוקה לכרטיס גבוהה יותר עם פיזור ואיסוף, והפער נראה בגדלי אצווה שונים.',
      },
      {
        title: 'גודל המיקרו־אצווה שנמדד',
        figure: 16,
        section: '5.5',
        excerpt: 'We see that the best microbatch size is 2 for this model; the optimal microbatch size is different for other models (not shown in Figure) and model-dependent.',
        reading: 'השוו בין נקודת השיא כאן לבין נקודת השיא בחישוב בצעד הקודם.',
        explanation: 'במודל שנמדד השיא היה ב־<bdi dir="ltr">b = 2</bdi>. בצעד על משוואה <bdi dir="ltr">(1)</bdi> השתמשנו באומדן למודל אחר. גודל מתאים תלוי במודל ובתצורת האימון.',
        alt: 'בשני גדלי האצווה שנמדדו, התפוקה הגבוהה ביותר לכרטיס היא במיקרו־אצווה בגודל 2.',
      },
    ];

    for (const { title, figure, section, excerpt, reading, explanation, alt } of topics) {
      api.html(el, `<h3>${title}</h3>`);
      Talk.read(el, api, {
        src: `סעיף <bdi dir="ltr">${section}</bdi> במאמר`,
        html: `<p>${excerpt}</p>`,
        legend: reading,
      });
      api.html(el, `<figure class="narrow">
        <img src="assets/extras/fig${figure}.png" alt="${alt}">
        <figcaption>איור <bdi dir="ltr">${figure}</bdi> · <bdi dir="ltr">Narayanan et al., SC ’21</bdi></figcaption>
      </figure><p>${explanation}</p>`);
    }
    Talk.discuss(el, api, {
      q: 'איזו מדידה הייתם מריצים קודם כדי לבחור תצורה למודל אחר?',
      a: ['מגבלת הזיכרון', 'בדקו אילו גדלים נכנסים לזיכרון עם חישוב חוזר ובלעדיו.'],
      b: ['תפוקה', 'מבין התצורות שנכנסות, מדדו תפוקה בכמה גדלי מיקרו־אצווה ועל הרשת שבה האימון ירוץ.'],
    });
    Talk.then(el, api, 'משווים תצורות על אותה מערכת ובוחרים לפי התפוקה שנמדדה.');
  },
});
