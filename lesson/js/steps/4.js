// אחראי: Claude. חלק 3: אופטימיזציות.
Book.add({
  id: 'optimizations', part: 'חלק 3: אופטימיזציות', title: 'אופטימיזציות: אותו חישוב, פחות בזבוז', minutes: 3,
  render(el, api) {
    api.html(el, '<p><bdi>1F1B</bdi> פתר את הזיכרון, אבל נשארו שלושה בזבוזים. לכל אחד יש במאמר פתרון, ואף אחד מהם לא משנה את תוצאת האימון.</p>');
    const a = Schedule.run({ kind: '1f1b', p: 4, m: 8 }), b = Schedule.run({ kind: '1f1b', p: 4, m: 8, v: 2 });
    const row = (n, v, max, t, c) => `<div><span>${n}</span><p><i style="width:${v / max * 100}%;background:var(${c})"></i></p><bdi>${t}</bdi></div>`;
    const card = (id, bad, name, good, what, r) => `<a class="opt" href="#${id}"><span class="bad">${bad}</span><h3>${name}</h3><p>${good}</p><small>${what}</small><div class="ba">${r}</div></a>`;
    api.html(el, `<div class="opts">
      ${card('interleaving', 'ה־<bdi>GPUs</bdi> מחכים', '<bdi>Interleaving</bdi>', 'חותכים את המודל לחתיכות קטנות יותר, והבועה מתקצרת.', 'יחס הבועה, עם <bdi>p=4, m=8, v=2</bdi>', row('לפני', a.bubble, a.bubble, (a.bubble * 100).toFixed(1) + '%', '--idle') + row('אחרי', b.bubble, a.bubble, (b.bubble * 100).toFixed(1) + '%', '--pp'))}
      ${card('scatter-gather', 'אותו מידע נשלח שוב ושוב', '<bdi>Scatter/gather</bdi>', 'כל <bdi>GPU</bdi> שולח חתיכה אחת, ומרכיבים את השלם בצד השני.', 'כמה פעמים כל נתון עובר בין שרתים, עם <bdi>t=8</bdi>', row('לפני', 8, 8, '8×', '--idle') + row('אחרי', 1, 8, '1×', '--tp'))}
      ${card('kernels', 'יותר מדי גישות לזיכרון', '<bdi>Fused kernels</bdi>', 'מאחדים פעולות קטנות ומוותרים על העתקות מיותרות.', 'תפוקה לכל <bdi>GPU</bdi> ב־<bdi>GPT-3</bdi>, ב־<bdi>TFLOP/s</bdi>', row('לפני', 113, 135, '113', '--idle') + row('אחרי', 135, 135, '135', '--fw'))}
    </div><p>יש גם קשר ביניהם: <bdi>interleaving</bdi> מקטין את הבועה אבל מוסיף תקשורת, ו־<bdi>scatter/gather</bdi> מוזיל את התקשורת הזו.</p>`);
  },
});
Book.add({
  id: 'interleaving', part: 'חלק 3: אופטימיזציות', title: 'Interleaving: חותכים דק יותר, מחכים פחות', minutes: 12, axis: 'pp',
  render(el, api) {
    Talk.read(el, api, QUOTES.u4a);
    api.html(el, '<p>הבועה בנויה מ־<bdi>p − 1</bdi> ביקורים קצרים של המתנה. אם כל ביקור יהיה קצר יותר, גם הבועה תהיה קטנה יותר. לכן נותנים לכל <bdi>GPU</bdi> כמה חתיכות קטנות של מודל, במקום רצף אחד ארוך של שכבות.</p>');
    const box = api.make('section', 'sim', '<h3>מי מחזיק אילו שכבות</h3><p class="note">16 שכבות על 4 <bdi>GPUs</bdi>. סדר השכבות לא משתנה, אבל ה־<bdi>microbatch</bdi> מבקר בכל <bdi>GPU</bdi> פעם אחת לכל חתיכה.</p>'), ctl = api.make('div', 'ctl'), strip = api.make('div', 'strip'), path = api.make('p', 'say');
    const draw = v => {
      const g = Schedule.layers(16, 4, v); strip.innerHTML = g.map((x, i) => `<i class="g${x}">${i + 1}<br><small>GPU ${x + 1}</small></i>`).join('');
      path.innerHTML = `המסלול של כל <bdi>microbatch</bdi>:<br><bdi dir="ltr">${Array.from({ length: 4 * v }, (_, i) => i % 4 + 1).join(' → ')}</bdi><br>${v === 1 ? 'שלושה מעברים בין <bdi>GPUs</bdi>.' : `${4 * v - 1} מעברים בין <bdi>GPUs</bdi>, וכל ביקור קצר פי ${v}.`}`;
    };
    api.choice(ctl, { legend: 'חתיכות לכל GPU (v)', value: 2, options: [1, 2, 4].map(v => ({ v, t: String(v) })), onChange: draw }); box.append(ctl, strip, path); el.append(box); draw(2);
    const stop = timelineSim(el, api, {
      title: 'סימולטור: 1F1B מול interleaved 1F1B', compare: ['1f1b', 'inter'], controls: ['p', 'm', 'v'],
      intro: 'צבע כהה הוא <bdi>chunk</bdi> אחד וצבע בהיר הוא הבא אחריו. שימו לב לקו האדום, ולתעבורה: עכשיו יש גם קישור מה־<bdi>GPU</bdi> האחרון חזרה לראשון.',
      say: ([a, b]) => `ה־<bdi>flush</bdi> מגיע מוקדם יותר: <bdi>${+b.total.toFixed(2)}</bdi> במקום <bdi>${a.total}</bdi>, כלומר האצה של <bdi>${(a.total / b.total).toFixed(2)}×</bdi>. הבועה קטנה בדיוק פי ${b.v}, אבל העבודה עצמה לא קטנה. המחיר: ${b.sends.length} שליחות במקום ${a.sends.length}.`,
    });
    api.html(el, `<p class="note">המאמר אומר שהתקשורת גדלה פי <bdi>v</bdi>. הסימולטור סופר מעט יותר, כי הוא כולל גם את המעברים מה־<bdi>GPU</bdi> האחרון לראשון: <bdi>p·v − 1</bdi> מעברים במקום <bdi>p − 1</bdi>. הזיכרון נמדד ביחידות של שלב מלא, וגם הוא גדל מעט.</p>`);
    Talk.discuss(el, api, { q: 'הבועה קטנה פי 2. למה האימון לא מהיר פי 2? והאם הייתם משתמשים ב־<bdi>interleaving</bdi> תמיד?', a: ['מה מרוויחים', 'הבועה קטנה פי <bdi>v</bdi>. הרווח גדול כש־<bdi>p</bdi> גדול ו־<bdi>m</bdi> קטן, כי אז הבועה היא חלק גדול מהזמן.'], b: ['מה משלמים', 'העבודה עצמה לא קטנה, ויש פי <bdi>v</bdi> יותר תקשורת בין שרתים. אם הרשת איטית, הרווח יכול להיעלם.'] });
    api.html(el, `<div class="formula">p = 4, m = 8:   3/8  →  (1/2)·3/8 = 3/16<br>iteration time ∝ m + (p−1)/v:   11 → 9.5   (×1.16)</div>
      <details class="notes"><summary>למציגים: מה אומרים</summary><ul><li>הבועה עשויה מ־<bdi>p − 1</bdi> ביקורים. כשכל ביקור קצר פי <bdi>v</bdi>, היא קטנה פי <bdi>v</bdi>.</li><li>האילוץ: <bdi>m</bdi> חייב להתחלק ב־<bdi>p</bdi>.</li><li>יותר תקשורת בין שרתים היא הסיבה לחלק הבא.</li></ul></details>
      <details><summary>הציור המקורי: פיגר 4 במאמר</summary><figure><img src="../assets/figures/fig4.png" alt="פיגר 4: 1F1B רגיל ומשולב"><figcaption>פיגר 4, עמ׳ 3 · <bdi>Narayanan et al., SC ’21</bdi></figcaption></figure></details>`);
    Talk.then(el, api, 'שילמנו בתקשורת. נשאר לשאול אם באמת צריך לשלוח את כל מה ששולחים.');
    return stop;
  },
});
Book.add({
  id: 'scatter-gather', part: 'חלק 3: אופטימיזציות', title: 'Scatter/gather: לשלוח כל דבר פעם אחת', minutes: 8, axis: 'pp',
  render(el, api) {
    Talk.second(el, api);
    Talk.read(el, api, QUOTES.u4b);
    api.html(el, '<p>בגלל <bdi>TP</bdi>, כל ה־<bdi>GPUs</bdi> בשרת מסיימים את השלב עם אותו פלט בדיוק. אם כל אחד שולח את כולו לשרת הבא, אותו מידע עובר בקישור האיטי שוב ושוב.</p>');
    const sim = api.make('section', 'sim', '<h3>נסו: מה עובר בין השרתים</h3><p class="note">טנזור אחד של <bdi>activations</bdi> בגודל <bdi>b·s·h</bdi>. עם <bdi>b=1, s=2048, h=12288</bdi> ושני בתים למספר, זה כ־<bdi>50 MB</bdi>.</p>'), ctl = api.make('div', 'ctl'), stage = api.make('div'), say = api.make('p', 'say'), ph = api.make('div'), facts = api.make('div', 'facts');
    say.setAttribute('aria-live', 'polite'); sim.append(ctl, stage, say, ph, facts); el.append(sim);
    let t = 4, opt = true, pl; const MB = 2048 * 12288 * 2 / 1e6;
    const bar = (has, cls = 'on') => `<div class="bar">${Array.from({ length: t }, (_, i) => `<i class="${has(i) ? cls : ''}"></i>`).join('')}</div>`;
    const build = () => {
      pl?.stop(); ph.replaceChildren(); const last = opt ? 2 : 1;
      const text = opt ? ['כל ה־<bdi>GPUs</bdi> בשרת השולח מחזיקים את אותו טנזור מלא.', `<bdi>scatter</bdi>: כל <bdi>GPU</bdi> שולח רק חתיכה אחת מתוך ${t}, דרך כרטיס הרשת שלו. ביחד עבר הטנזור פעם אחת.`, '<bdi>all-gather</bdi> על <bdi>NVLink</bdi>: בשרת המקבל מחליפים חתיכות בקישור המהיר, וכולם מחזיקים שוב את הטנזור המלא.']
        : ['כל ה־<bdi>GPUs</bdi> בשרת השולח מחזיקים את אותו טנזור מלא.', `כל <bdi>GPU</bdi> שולח את הטנזור כולו לשותף שלו. אותו מידע עבר ב־<bdi>InfiniBand</bdi> ${t} פעמים.`];
      pl = api.player(ph, { count: last + 1, ms: 3600, draw: i => {
        stage.innerHTML = `<div class="srv"><h4>שרת שולח</h4><h4><bdi>InfiniBand</bdi></h4><h4>שרת מקבל</h4>${Array.from({ length: t }, (_, g) => `<div class="cell"><bdi>GPU ${g + 1}</bdi>${bar(() => true)}</div><div class="wire ${i === 1 ? 'hot' : ''}">${i === 1 ? (opt ? `1/${t}` : 'הכל') + bar(k => !opt || k === g, 'new') : ''}</div><div class="cell"><bdi>GPU ${t + g + 1}</bdi>${bar(k => i >= 1 && (!opt || i === 2 || k === g), i === 1 ? 'new' : 'on')}</div>`).join('')}</div>`;
        say.innerHTML = text[i];
      } });
      const each = opt ? MB / t : MB; facts.innerHTML = `<div><b><bdi>${each.toFixed(1)} MB</bdi></b><span>שולח כל <bdi>GPU</bdi></span></div><div><b><bdi>${(each * t).toFixed(0)} MB</bdi></b><span>עוברים בין השרתים בסך הכל</span></div><div><b><bdi>${opt ? 1 : t}×</bdi></b><span>כל נתון עובר בקישור האיטי</span></div>`;
      pl.go(1);
    };
    api.choice(ctl, { legend: 'גודל TP, מספר ה־GPUs בשרת (t)', value: t, options: [2, 4, 8].map(v => ({ v, t: String(v) })), onChange: v => { t = v; build(); } });
    api.choice(ctl, { legend: 'שיטה', value: opt, options: [{ v: false, t: 'שולחים הכל' }, { v: true, t: 'scatter/gather' }], onChange: v => { opt = v; build(); } });
    build();
    api.html(el, `<div class="formula">per GPU:  b·s·h  →  b·s·h / t</div>
      <details class="notes"><summary>למציגים: מה אומרים</summary><ul><li>להתחיל עם "שולחים הכל" ו־<bdi>t = 8</bdi>, ואז להחליף שיטה.</li><li>השכבה הבאה צריכה את הטנזור המלא, ולכן חייבים להרכיב אותו מחדש.</li><li>זה מה שהופך את התקשורת הנוספת של <bdi>interleaving</bdi> למשתלמת.</li></ul></details>
      <details><summary>הציור המקורי: פיגר 9 במאמר</summary><figure class="narrow"><img src="../assets/figures/fig9.png" alt="פיגר 9: בלי scatter/gather ואיתו"><figcaption>פיגר 9, עמ׳ 7 · <bdi>Narayanan et al., SC ’21</bdi></figcaption></figure></details>`);
    Talk.discuss(el, api, { q: 'למה הטריק הזה אפשרי רק כשמשלבים <bdi>TP</bdi> ו־<bdi>PP</bdi>?', a: ['מה <bdi>TP</bdi> נותן', 'כל ה־<bdi>GPUs</bdi> בשלב מחזיקים את אותו פלט, ולכן אפשר לחלק ביניהם את השליחה.'], b: ['מה <bdi>PP</bdi> צריך', 'הפלט חייב לעבור לשרת אחר, על הקישור האיטי. בלי המעבר הזה אין מה לחסוך.'] });
    return () => pl.stop();
  },
});
Book.add({
  id: 'kernels', part: 'חלק 3: אופטימיזציות', title: 'אופטימיזציות בתוך ה־GPU', minutes: 5,
  render(el, api) {
    Talk.second(el, api);
    Talk.read(el, api, QUOTES.u4c);
    api.html(el, '<p>שלושה שינויים שלא קשורים למקביליות. הם לא משנים את החישוב, אלא חוסכים קריאות וכתיבות לזיכרון בתוך <bdi>GPU</bdi> אחד.</p>');
    api.html(el, `<h3>מה זה נתן ב־GPT-3</h3><p class="note">תפוקה לכל <bdi>GPU</bdi>, לפי מערך השיעור.</p><div class="share">${[['לפני', 113], ['אחרי', 135]].map(([a, v]) => `<div><span>${a}</span><p style="background:var(--soft)"><i class="w" style="width:${v / 135 * 100}%"><bdi>${v} TFLOP/s</bdi></i></p><bdi>${v === 135 ? '+19%' : ''}</bdi></div>`).join('')}</div>
      <details class="notes"><summary>למציגים: מה אומרים</summary><p>שלוש דוגמאות לאותו רעיון: פחות העתקות, ופחות פעולות קטנות שכל אחת קוראת וכותבת את כל הטנזור.</p></details>`);
  },
});
