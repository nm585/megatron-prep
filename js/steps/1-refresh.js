// אחראי: Claude
Book.add({
  id: 'refresh', title: 'רענון: מה צריך לזכור מלמידת מכונה', minutes: 14,
  render(el, api) {
    api.html(el, '<p>לפני שמחלקים אימון בין הרבה <bdi>GPUs</bdi>, כדאי להיזכר מה בכלל מחלקים: משקולות, טנזורים, שכבות ו־<bdi>batch</bdi>. הסרטון עובר על הכל, עם דגש על <bdi>attention</bdi> ועל שכבת הטרנספורמר.</p>');
    api.video(el, { src: 'videos/refresh.mp4', title: 'רענון למידת מכונה', minutes: 8 });

    const stopNet = Views.net(el, api);

    api.html(el, '<h3>מהווקטור לטנזור (<bdi>Tensor</bdi>)</h3><p>הווקטור החבוי מתאר טוקן אחד. שורה לכל טוקן נותנת דף, וכמה משפטים יחד הם כמה דפים, כמו במחברת. הצורה היא <bdi class="nw">b × s × h</bdi>: כמה דוגמאות, כמה טוקנים בכל דוגמה, וכמה מספרים מתארים כל טוקן. כאן: <bdi class="nw">3 × 5 × 6 = 90</bdi> מספרים.</p>');
    let c = ''; const u = 30, dx = 26, dy = 24;
    for (let b = 2; b >= 0; b--) for (let r = 0; r < 5; r++) for (let k = 0; k < 6; k++)
      c += `<rect x="${70 + k * u + b * dx}" y="${70 + r * u - b * dy}" width="${u - 2}" height="${u - 2}" rx="4" fill="${b ? 'var(--line)' : 'var(--ink)'}" stroke="var(--bg)"/>`;
    api.html(el, `<svg class="cube" viewBox="0 0 400 262" role="img" aria-label="שלוש טבלאות זו מאחורי זו, בכל אחת חמש שורות ושישה טורים"><style>.k{font:500 17px Rubik,Arial;fill:var(--ink);direction:rtl}</style>${c}<text class="k" x="160" y="248" text-anchor="middle">h: מספרים לכל טוקן</text><text class="k" x="58" y="152" text-anchor="start">s</text><text class="k" x="58" y="172" text-anchor="start">טוקנים</text><text class="k" x="396" y="60" text-anchor="start" >b: דוגמאות</text></svg>`);

    const stopAtt = Views.attention(el, api);

    api.quiz(el, { id: 'refresh', q: 'למה צריך לשמור את ה־<bdi>activations</bdi> בזיכרון אחרי המעבר קדימה?', options: [
      { t: 'כי המעבר אחורה משתמש בהן כדי לחשב את הגרדיאנטים.', ok: true, why: 'הן משתחררות רק כשהמעבר אחורה מגיע לשכבה שלהן. לכן הן תופסות חלק גדול מהזיכרון באימון.' },
      { t: 'כי הן המשקולות של ה־<bdi>batch</bdi> הבא.', why: 'המשקולות נשמרות בנפרד. ה־<bdi>activations</bdi> הן תוצאות הביניים של הדוגמאות הנוכחיות.' },
      { t: 'כי בסוף מחשבים מהן את השגיאה.', why: 'השגיאה מחושבת מהפלט האחרון בלבד. את שאר תוצאות הביניים צריך בשביל המעבר אחורה.' }] });
    return () => { stopNet(); stopAtt(); };
  },
});
