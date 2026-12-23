// אחראי: Claude
Book.add({
  id: 'dp', title: 'מחלקים את הדוגמאות: Data parallelism', minutes: 6, axis: 'dp',
  answers: [{ id: 'dp', label: 'מודל לא נכנס לזיכרון של GPU אחד. האם DP לבדו יפתור את זה? למה?' }],
  render(el, api) {
    api.quote(el, QUOTES.dp);
    api.html(el, '<div class="key"><p>כל <bdi>GPU</bdi> מחזיק <b>עותק מלא</b> של המודל ומקבל <b>דוגמאות אחרות</b>. בסוף הצעד מאחדים את הגרדיאנטים, כדי שכל העותקים יעדכנו את המשקולות באותה צורה.</p></div>');
    const sim = api.make('section', 'sim', '<h3>נסו: חלקו batch בין GPUs</h3><p class="note">המודל כאן הוא משקולת אחת, <bdi>y = w·x</bdi>, והחישובים אמיתיים. ה־<bdi>batch</bdi> הוא 16 דוגמאות.</p>');
    const ctl = api.make('div', 'ctl'), stage = api.make('div'), say = api.make('p', 'say'), ph = api.make('div'), facts = api.make('div', 'facts');
    say.setAttribute('aria-live', 'polite'); sim.append(ctl, stage, say, ph, facts); el.append(sim);
    let n = 4, sync = true, pl;
    const f = v => `<bdi>${v.toFixed(2)}</bdi>`, dots = (a, c = '') => `<div class="dots" dir="ltr">${a.map(s => `<i class="${c}">${s.id}</i>`).join('')}</div>`;
    function build() {
      pl?.stop(); ph.replaceChildren();
      const r = DP.step(Array(n).fill(1), { sync }), many = n > 1;
      const text = [
        `כל ה־<bdi>batch</bdi> מחכה בחוץ. ${many ? `לכל אחד מ־${n} ה־<bdi>GPUs</bdi> יש כבר עותק מלא של המודל, עם אותה משקולת.` : 'יש <bdi>GPU</bdi> אחד עם המודל כולו.'}`,
        many ? `מחלקים את הדוגמאות: ${16 / n} לכל <bdi>GPU</bdi>. המודל לא התחלק, רק הנתונים.` : 'ה־<bdi>GPU</bdi> היחיד מקבל את כל 16 הדוגמאות.',
        many ? 'כל <bdi>GPU</bdi> מריץ מעבר קדימה ואחורה על הדוגמאות שלו. הגרדיאנטים יוצאים שונים, כי הדוגמאות שונות.' : 'מעבר קדימה ואחורה על כל הדוגמאות נותן גרדיאנט אחד.',
        !many ? 'אין עם מי לאחד. זה הגרדיאנט של כל ה־<bdi>batch</bdi>.' : sync ? `מאחדים: כל ה־<bdi>GPUs</bdi> מקבלים את הממוצע, ${f(r.avg)}. זה בדיוק הגרדיאנט ש־<bdi>GPU</bdi> אחד היה מחשב על כל ה־<bdi>batch</bdi>.` : 'הפעם דילגתם על האיחוד. כל <bdi>GPU</bdi> נשאר עם הגרדיאנט שלו.',
        !many ? `המשקולת מתעדכנת ל־${f(r.next[0])}.` : sync ? 'כל העותקים עושים אותו עדכון ונשארים זהים. אפשר להמשיך ל־<bdi>batch</bdi> הבא.' : 'העותקים כבר לא זהים. מעכשיו כל <bdi>GPU</bdi> מאמן מודל אחר, וזה לא האימון שרצינו.'];
      const draw = i => {
        stage.innerHTML = (i === 0 ? `<div class="pool">${dots(DP.DATA)}</div>` : '') + `<div class="gpus n${n}">${r.local.map((g, k) => {
          const w = i === 4 ? r.next[k] : 1, val = i < 2 ? ['', ''] : i === 2 ? ['', `גרדיאנט שלי: ${f(g)}`] : i === 3 ? (sync ? ['hot', `גרדיאנט: ${f(r.avg)}`] : ['', `גרדיאנט שלי: ${f(g)}`]) : (sync || !many ? ['hot', 'המשקולת עודכנה'] : ['bad', 'עותק שונה']);
          return `<div class="gpu"><b><bdi>GPU ${k + 1}</bdi></b><div class="model"><span>מודל מלא</span><bdi>w = ${w.toFixed(2)}</bdi></div>${dots(i ? r.shards[k] : [], i >= 2 ? 'done' : '')}<div class="val ${val[0]}">${val[1]}</div></div>`;
        }).join('')}</div>`;
        say.innerHTML = text[i];
      };
      pl = api.player(ph, { count: 5, draw, ms: 3200 });
      facts.innerHTML = `<div><b>${16 / n}</b><span>דוגמאות לכל <bdi>GPU</bdi></span></div><div><b><bdi>100%</bdi></b><span>מהמודל בזיכרון של כל <bdi>GPU</bdi></span></div><div><b><bdi>${n}×</bdi></b><span>האצה אידיאלית, בלי זמן התקשורת</span></div>`;
    }
    api.choice(ctl, { legend: 'מספר GPUs', value: n, options: [1, 2, 4, 8].map(v => ({ v, t: String(v) })), onChange: v => { n = v; build(); } });
    api.choice(ctl, { legend: 'איחוד הגרדיאנטים', value: true, options: [{ v: true, t: 'עם איחוד' }, { v: false, t: 'בלי איחוד' }], onChange: v => { sync = v; build(); if (n > 1) pl.go(4); } });
    build();
    api.html(el, '<p>שימו לב למספר האמצעי: הוא נשאר <bdi>100%</bdi> בכל בחירה. לכן במאמר מפעילים <bdi>DP</bdi> גם על חלקים של מודל, אחרי שכבר חילקו אותו בדרך אחרת.</p>');
    api.ask(el, this.answers[0]);
    return () => pl.stop();
  },
});
