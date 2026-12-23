// אחראי: Codex. הערכים מועתקים מטבלה 1 במאמר.
(function () {
  const rows = [
    [1.7, 1, 1, 32], [3.6, 2, 1, 64], [7.5, 4, 1, 128], [18.4, 8, 1, 256],
    [39.1, 8, 2, 512], [76.1, 8, 4, 1024], [145.6, 8, 8, 1536],
    [310.1, 8, 16, 1920], [529.6, 8, 35, 2520], [1008.0, 8, 64, 3072],
  ];
  const comparisons = [
    {
      figure: 13, pair: 'TP ו־PP',
      question: 'במגבלת <bdi dir="ltr">64</bdi> כרטיסים, באיזה שילוב של <bdi dir="ltr">TP</bdi> ו־<bdi dir="ltr">PP</bdi> תמדדו את התפוקה הגבוהה ביותר?',
      alt: 'התפוקה לכרטיס מגיעה לשיא בשילוב של שמונה שלבי צינור ושמונה כרטיסים לכל שכבה.',
      rule: 'בתצורות שנבדקו, השיא התקבל כש־<bdi dir="ltr">TP</bdi> נשאר בתוך שרת אחד, ו־<bdi dir="ltr">PP</bdi> חילק את המודל בין שרתים.',
    },
    {
      figure: 14, pair: 'PP ו־DP',
      question: 'כשהמודל כבר נכנס לזיכרון, מה יקרה לתפוקה אם נחליף עותקים של המודל בשלבים נוספים בצינור?',
      alt: 'התפוקה יורדת עם הגדלת מספר השלבים בצינור בשני גדלי האצווה שנבדקו.',
      rule: 'בוחרים מספיק שלבי <bdi dir="ltr">PP</bdi> כדי שהמודל ייכנס לזיכרון. משתמשים בכרטיסים הנותרים לעותקי <bdi dir="ltr">DP</bdi> כל עוד גודל ה־<bdi dir="ltr">batch</bdi> מאפשר זאת.',
    },
    {
      figure: 15, pair: 'TP ו־DP',
      question: 'מה קורה לתפוקה כשחלוקת השכבה מתרחבת מעבר למספר הכרטיסים בשרת אחד?',
      alt: 'התפוקה יורדת עם הגדלת מידת החלוקה בתוך שכבה, והקווים מתקרבים כשהחלוקה חוצה שרתים.',
      rule: 'שומרים את <bdi dir="ltr">TP</bdi> בתוך שרת כדי לצמצם תקשורת בין שרתים בכל שכבה. כשאפשר, מפנים כרטיסים לעותקי <bdi dir="ltr">DP</bdi>.',
    },
  ];
  const ltr = value => `<bdi dir="ltr">${value}</bdi>`;

  Book.add({
    id: 'results', part: 'חלק 4: בחירות ותוצאות', title: 'התוצאות וסיכום', minutes: 15,
    render(el, api) {
      const { make, html } = api;
      Talk.read(el, api, {
        src: 'סעיף <bdi dir="ltr">5.1</bdi> במאמר',
        html: '<p>Table 1 shows the model configurations along with the achieved FLOP/s (both per GPU and aggregate over all GPUs).</p>',
        legend: 'בטבלה אפשר לעקוב אחר האופן שבו התצורה משתנה עם גודל המודל.',
      });
      const explorer = make('section', 'sim', '<h3>עברו בין התצורות בטבלה</h3>');
      const controls = make('div', 'play');
      const previous = make('button', '', 'מודל קטן יותר');
      const next = make('button', '', 'מודל גדול יותר');
      previous.type = next.type = 'button';
      controls.append(previous, next);
      const facts = make('div', 'facts');
      facts.setAttribute('role', 'status');
      explorer.append(controls, facts);
      el.append(explorer);

      let index = 0;
      function draw() {
        const [size, tensor, pipeline, gpus] = rows[index];
        const tensorLimit = rows.findIndex(row => row[1] === 8);
        const pipelineGrowth = rows.findIndex(row => row[2] > 1);
        previous.setAttribute('aria-disabled', String(index === 0));
        next.setAttribute('aria-disabled', String(index === rows.length - 1));
        facts.innerHTML = `
          <div><b>${ltr(size.toFixed(1))}</b><span>מיליארד פרמטרים</span></div>
          <div><b>${ltr(tensor)}</b><span>כרטיסים בכל קבוצת <bdi dir="ltr">TP</bdi></span></div>
          <div><b>${ltr(pipeline)}</b><span>שלבי <bdi dir="ltr">PP</bdi></span></div>
          <div><b>${ltr(gpus.toLocaleString('en-US'))}</b><span>כרטיסים בסך הכול</span></div>
          ${index === tensorLimit ? '<p>כאן חלוקת השכבה מגיעה לשמונה כרטיסים, גודל שרת אחד במערכת שבמאמר.</p>' : ''}
          ${index === pipelineGrowth ? '<p>כאן מוסיפים שלבים לצינור. מידת החלוקה בתוך שכבה נשארת קבועה גם בשורות הבאות.</p>' : ''}`;
      }
      previous.onclick = () => { if (index > 0) { index--; draw(); } };
      next.onclick = () => { if (index < rows.length - 1) { index++; draw(); } };
      draw();
      html(el, `<figure><img src="../assets/figures/table1.png" alt="טבלה 1 במאמר: תצורת מקביליות ותפוקה לכל אחד מעשרת המודלים">
        <figcaption>טבלה <bdi dir="ltr">1</bdi> במאמר · תצורות המודלים והתפוקה שנמדדה</figcaption></figure>
        <h3>נחשו מה יקרה בכל ניסוי</h3>`);
      for (const { figure, pair, question, alt, rule } of comparisons) {
        const block = make('section', 'sim', `<h4>איור ${ltr(figure)} · משווים בין ${ltr(pair.replace(' ו־', ' / '))}</h4><p>${question}</p>`);
        const reveal = make('button', '', 'הצגת האיור והכלל');
        reveal.type = 'button';
        reveal.setAttribute('aria-expanded', 'false');
        const answer = make('div', '', `
          <figure class="narrow"><img src="../assets/figures/fig${figure}.png" alt="${alt}">
            <figcaption>איור ${ltr(figure)} במאמר · תפוקה שנמדדה לכרטיס</figcaption></figure>
          <p>${rule}</p>`);
        answer.id = 'result-figure-' + figure;
        answer.hidden = true;
        reveal.setAttribute('aria-controls', answer.id);
        reveal.onclick = () => {
          answer.hidden = !answer.hidden;
          reveal.setAttribute('aria-expanded', String(!answer.hidden));
          reveal.textContent = answer.hidden ? 'הצגת האיור והכלל' : 'הסתרת האיור והכלל';
        };
        block.append(reveal, answer);
        el.append(block);
      }
      Talk.discuss(el, api, {
        q: 'אם הגדלתם את המודל מעבר לקיבולת של שרת אחד, כיצד הייתם מתחילים לחלק אותו?',
        a: ['בתוך שרת', 'חלקו שכבות בין הכרטיסים באותו שרת כדי לנצל את הקישור המהיר.'],
        b: ['בין שרתים', 'הוסיפו שלבים עד שהמודל נכנס לזיכרון. אחר כך בחנו כמה עותקים גודל ה־<bdi dir="ltr">batch</bdi> מאפשר.'],
      });
      Talk.then(el, api, 'בכל תצורה מאזנים בין זיכרון, המתנה ותקשורת. עכשיו אפשר להסביר את הבחירות שרואים בטבלה.');
    },
  });
})();
