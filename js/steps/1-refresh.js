// אחראי: Claude
Book.add({
  id: 'refresh', title: 'רענון: מה צריך לזכור מלמידת מכונה', minutes: 8,
  render(el, api) {
    api.html(el, '<p>לפני שמחלקים אימון בין הרבה <bdi>GPUs</bdi>, כדאי להיזכר מה בכלל מחלקים: משקולות, טנזורים, שכבות ו־<bdi>batch</bdi>. הסרטון עובר על הכל, עם דגש על <bdi>attention</bdi> ועל שכבת הטרנספורמר.</p>');
    api.video(el, { src: 'videos/refresh.mp4', title: 'רענון למידת מכונה', minutes: 6 });

    api.html(el, '<h3>טנזור אחד שכדאי לזכור</h3><p>בין השכבות של מודל שפה זורם טנזור בצורה <bdi class="nw">b × s × h</bdi>: כמה דוגמאות, כמה טוקנים בכל דוגמה, וכמה מספרים מתארים כל טוקן. כאן: <bdi class="nw">3 × 5 × 6 = 90</bdi> מספרים.</p>');
    let c = ''; const u = 30, dx = 26, dy = 24;
    for (let b = 2; b >= 0; b--) for (let r = 0; r < 5; r++) for (let k = 0; k < 6; k++)
      c += `<rect x="${70 + k * u + b * dx}" y="${70 + r * u - b * dy}" width="${u - 2}" height="${u - 2}" rx="4" fill="${b ? 'var(--line)' : 'var(--ink)'}" stroke="var(--bg)"/>`;
    api.html(el, `<svg class="cube" viewBox="0 0 400 262" role="img" aria-label="שלוש טבלאות זו מאחורי זו, בכל אחת חמש שורות ושישה טורים"><style>.k{font:500 17px Rubik,Arial;fill:var(--ink);direction:rtl}</style>${c}<text class="k" x="160" y="248" text-anchor="middle">h: מספרים לכל טוקן</text><text class="k" x="58" y="152" text-anchor="start">s</text><text class="k" x="58" y="172" text-anchor="start">טוקנים</text><text class="k" x="396" y="60" text-anchor="start" >b: דוגמאות</text></svg>`);

    api.html(el, '<h3>attention במשפט אחד</h3><p>כל טוקן בודק עד כמה הטוקנים שלפניו רלוונטיים אליו, ואוסף מהם מידע לפי האחוזים. לחצו על מילה כדי לראות על מה היא מסתכלת.</p>');
    const W = ['החתול', 'ישב', 'על', 'השטיח', 'כי', 'הוא', 'היה', 'עייף'];
    // Query ו-Key בארבעה ממדים: [שם עצם, פעולה, מקום, תיאור]. הווקטורים נבחרו ידנית, האחוזים מחושבים מהם.
    const K = [[3, 0, 0, 1], [0, 3, 1, 0], [0, 0, 1, 0], [2, 0, 2, 0], [0, 0, 0, 0.5], [1, 0, 0, 1], [0, 1, 0, 1], [0, 0, 0, 3]];
    const Q = [[1, 0, 0, 0], [2, 1, 0, 0], [0, 2, 1, 0], [0, 1, 2, 0], [0, 2, 0, 1], [3, 0, 0, 1], [2, 1, 0, 0], [2, 0, 0, 1]];
    const T = Q.map((q, i) => { const e = K.slice(0, i + 1).map(k => Math.exp(q.reduce((s, x, d) => s + x * k[d], 0) / Math.sqrt(4))), z = e.reduce((a, b) => a + b); return e.map(x => Math.round(x / z * 100)); });
    const box = api.make('div', 'words'), note = api.make('p', 'note', 'האחוזים מחושבים כאן באמת: מכפלה של <bdi>Query</bdi> ב־<bdi>Key</bdi>, חלוקה בשורש האורך, ו־<bdi>softmax</bdi>. את הווקטורים עצמם בחרנו ידנית כדי להמחיש. במודל אמיתי הם נלמדים באימון, ולפי האחוזים לוקחים ממוצע של ה־<bdi>Value</bdi>.');
    const paint = i => [...box.children].forEach((b, j) => {
      const v = T[i][j]; b.setAttribute('aria-pressed', i === j);
      b.style.background = v ? `color-mix(in srgb, var(--ink) ${v * 0.3}%, var(--bg))` : 'var(--bg)'; b.style.opacity = v === undefined ? 0.45 : 1;
      b.lastChild.textContent = v === undefined ? 'עוד לא נראה' : v + '%';
    });
    W.forEach((w, i) => { const b = api.make('button', '', `<span>${w}</span><small></small>`); b.type = 'button'; b.onclick = () => paint(i); box.append(b); });
    el.append(box, note); paint(5);

    api.quiz(el, { id: 'refresh', q: 'למה צריך לשמור את ה־<bdi>activations</bdi> בזיכרון אחרי המעבר קדימה?', options: [
      { t: 'כי המעבר אחורה משתמש בהן כדי לחשב את הגרדיאנטים.', ok: true, why: 'הן משתחררות רק כשהמעבר אחורה מגיע לשכבה שלהן. לכן הן תופסות חלק גדול מהזיכרון באימון.' },
      { t: 'כי הן המשקולות של ה־<bdi>batch</bdi> הבא.', why: 'המשקולות נשמרות בנפרד. ה־<bdi>activations</bdi> הן תוצאות הביניים של הדוגמאות הנוכחיות.' },
      { t: 'כי בסוף מחשבים מהן את השגיאה.', why: 'השגיאה מחושבת מהפלט האחרון בלבד. את שאר תוצאות הביניים צריך בשביל המעבר אחורה.' }] });
  },
});
