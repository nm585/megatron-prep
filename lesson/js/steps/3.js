// אחראי: Claude. יחידה 3: הבועה, GPipe ו-1F1B.
Book.add({
  id: 'bubble', part: 'חלק 2: הבועה', title: 'מאיפה מגיעה הבועה', minutes: 10, axis: 'pp',
  render(el, api) {
    Talk.read(el, api, QUOTES.u3a);
    api.html(el, '<p>בבית ראיתם צינור עם מעבר קדימה בלבד. עכשיו מוסיפים את המעבר אחורה. כל ה־<bdi>microbatches</bdi> חייבים לסיים את שניהם לפני שמעדכנים משקולות. לעצירה הזו קוראים <bdi>flush</bdi>, והיא הקו האדום בציור.</p>');
    const stop = timelineSim(el, api, {
      title: 'סימולטור: GPipe', compare: ['gpipe'], controls: ['p', 'm', 'tb'],
      intro: 'למעלה ציר הזמן, ומתחתיו מה קורה עכשיו: מה כל <bdi>GPU</bdi> עושה, מה הוא שומר, ואילו חבילות עוברות בין ה־<bdi>GPUs</bdi>.',
      say: ([s]) => `ב־<bdi>GPipe</bdi> מריצים קודם את כל ${s.m} מעברי ה־<bdi>forward</bdi>, ורק אז את ה־<bdi>backward</bdi>. עקבו אחרי <bdi>microbatch 1</bdi>: הוא יורד במדרגות מ־<bdi>GPU 1</bdi> עד <bdi>GPU ${s.p}</bdi>, וחוזר במדרגות הפוכות.`,
    });
    api.html(el, `<details class="notes"><summary>למציגים: מה אומרים</summary><ul><li>הזמן מתקדם ימינה, וכל שורה היא <bdi>GPU</bdi>. כחול הוא <bdi>forward</bdi>, ירוק הוא <bdi>backward</bdi>, ואפור הוא המתנה.</li><li>לוחצים על "צעד" ועוקבים אחרי <bdi>microbatch 1</bdi> לאורך הדרך.</li><li>האפור בהתחלה, באמצע ובסוף הוא הבועה. את תחילתו כבר ראו בהדמיה בבית.</li><li>להראות שאורך ה־<bdi>backward</bdi> משנה את הזמן הכולל, אבל לא את יחס הבועה.</li></ul></details>
      <details><summary>הציור המקורי: פיגר 3 במאמר</summary><figure class="narrow"><img src="../assets/figures/fig3.png" alt="פיגר 3: תזמון GPipe"><figcaption>פיגר 3, עמ׳ 3 · <bdi>Narayanan et al., SC ’21</bdi></figcaption></figure></details>`);
    Talk.discuss(el, api, { q: 'היינו יכולים לוותר על ה־<bdi>flush</bdi>, ואז לא הייתה בועה. הייתם מוותרים?', a: ['בעד', 'כל ה־<bdi>GPUs</bdi> עובדים כל הזמן, והאימון מהיר יותר. יש שיטות שעושות את זה, כמו <bdi>PipeDream</bdi>.'], b: ['נגד', 'מעבר קדימה ומעבר אחורה של אותו קלט עלולים לראות משקולות שונות. המאמר בוחר לשמור על אימון מדויק ולשלם בבועה.'] });
    Talk.then(el, api, 'קיבלנו את הבועה כמחיר של אימון מדויק. עכשיו נשאל כמה היא עולה.');
    return stop;
  },
});
Book.add({
  id: 'bubble-cost', part: 'חלק 2: הבועה', title: 'כמה הבועה עולה', minutes: 8, axis: 'pp',
  render(el, api) {
    Talk.read(el, api, QUOTES.u3b);
    api.html(el, '<p>כל <bdi>GPU</bdi> עובד על <bdi>m</bdi> <bdi>microbatches</bdi>, ובנוסף מחכה זמן של <bdi>p − 1</bdi> משבצות. לכן יחס הבועה תלוי רק בשני המספרים האלה.</p>');
    const sim = api.make('section', 'sim', '<h3>נסו: מה קורה כשמגדילים את m</h3><p class="note">כל שורה היא הזמן של <bdi>GPU</bdi> אחד: עבודה, ואחריה בועה. האורך הוא במשבצות של <bdi>forward</bdi> ועוד <bdi>backward</bdi>, וכולן מאותו גודל.</p>'), ctl = api.make('div', 'ctl'), rows = api.make('div', 'share'), f = api.make('div', 'formula'), say = api.make('p', 'say');
    let p = 4, m = 8;
    const ms = [4, 8, 16, 32, 64];
    const draw = () => {
      const r = (p - 1) / m;
      rows.innerHTML = ms.map(k => `<div style="${k === m ? 'font-weight:600' : 'opacity:.6'}"><bdi>m = ${k}</bdi><p><i class="w" style="width:${k / (k + p - 1) * 100}%">עבודה</i><i class="b" style="width:${(p - 1) / (k + p - 1) * 100}%">${(p - 1) / (k + p - 1) > 0.09 ? 'בועה' : ''}</i></p><bdi>${+((p - 1) / k * 100).toFixed(1)}%</bdi></div>`).join('');
      f.innerHTML = `t_pb = (p − 1)·(t_f + t_b)<br>t_id = m·(t_f + t_b)<br>bubble = (p − 1)/m = ${p - 1}/${m} = ${+(r * 100).toFixed(1)}%`;
      say.innerHTML = `יותר <bdi>microbatches</bdi> מקטינים את הבועה. אבל ב־<bdi>GPipe</bdi> כל ${m} ה־<bdi>microbatches</bdi> עוברים <bdi>forward</bdi> לפני שמתחיל ה־<bdi>backward</bdi>, ולכן צריך לשמור את ה־<bdi>activations</bdi> של <b>כל ${m}</b> בבת אחת.`;
    };
    api.choice(ctl, { legend: 'GPUs בצינור (p)', value: p, options: [2, 4, 8].map(v => ({ v, t: String(v) })), onChange: v => { p = v; draw(); } });
    api.choice(ctl, { legend: 'microbatches (m)', value: m, options: ms.map(v => ({ v, t: String(v) })), onChange: v => { m = v; draw(); } });
    sim.append(ctl, rows, f, say); el.append(sim); draw();
    api.html(el, '<p class="note">האחוז הוא הבועה ביחס לזמן העבודה, כמו בהגדרה של המאמר, ולא מתוך הזמן הכולל.</p><details class="notes"><summary>למציגים: מה אומרים</summary><p>להתחיל מ־<bdi>p = 4, m = 8</bdi>: שלוש משבצות המתנה על כל שמונה משבצות עבודה. אחר כך להגדיל את <bdi>m</bdi>, לשאול מה המחיר, ולהגיע לזיכרון. זה המעבר ל־<bdi>1F1B</bdi>.</p></details>');
    Talk.discuss(el, api, { q: 'אם <bdi>m</bdi> גדול מקטין את הבועה, למה לא לבחור <bdi>m</bdi> ענק?', a: ['מה מרוויחים', 'הבועה שואפת לאפס, כי <bdi>p − 1</bdi> משבצות מתחלקות על הרבה יותר עבודה.'], b: ['מה משלמים', 'ב־<bdi>GPipe</bdi> שומרים <bdi>activations</bdi> של כל <bdi>m</bdi> ה־<bdi>microbatches</bdi>. ועם <bdi>batch</bdi> קבוע, כל <bdi>microbatch</bdi> נהיה קטן ופחות יעיל.'] });
    Talk.then(el, api, 'רוצים <bdi>m</bdi> גדול בלי לשלם בזיכרון. האם אפשר לשנות רק את סדר העבודה?');
  },
});
Book.add({
  id: '1f1b', part: 'חלק 2: הבועה', title: '1F1B: אותה בועה, הרבה פחות זיכרון', minutes: 12, axis: 'pp',
  render(el, api) {
    Talk.read(el, api, QUOTES.u3c);
    api.html(el, '<p>במקום לחכות שכל מעברי ה־<bdi>forward</bdi> יסתיימו, מתחילים <bdi>backward</bdi> ברגע שאפשר, ואז מחליפים: <bdi>forward</bdi> אחד, <bdi>backward</bdi> אחד. כל <bdi>backward</bdi> שמסתיים משחרר זיכרון.</p>');
    Talk.discuss(el, api, { q: 'לפני שמפעילים: אם מתחילים <bdi>backward</bdi> מוקדם יותר, מה לדעתכם ישתנה, הזמן, הזיכרון או שניהם?', a: ['מה אפשר לצפות', 'שהזמן יקטן, כי ה־<bdi>GPUs</bdi> מתחילים לעבוד על ה־<bdi>backward</bdi> מוקדם יותר.'], b: ['מה המאמר אומר', 'הבועה זהה בשני התזמונים. מה שקטן הוא מספר ה־<bdi>microbatches</bdi> שצריך לשמור. עכשיו מפעילים ובודקים.'] });
    const stop = timelineSim(el, api, {
      title: 'סימולטור: GPipe מול 1F1B', compare: ['gpipe', '1f1b'], controls: ['p', 'm', 'tb'],
      intro: 'שני התזמונים רצים על אותו שעון. השוו שלושה דברים: מתי מגיע ה־<bdi>flush</bdi>, כמה ריבועים שמורים בכל <bdi>GPU</bdi>, ומתי עוברות החבילות.',
      say: ([a, b]) => `הזמן הכולל זהה, <bdi>${a.total}</bdi>, וגם מספר השליחות זהה. ההבדל הוא בזיכרון: ב־<bdi>GPipe</bdi> כל <bdi>GPU</bdi> מגיע ל־${Math.max(...a.peak)} <bdi>microbatches</bdi> שמורים, וב־<bdi>1F1B</bdi> לכל היותר ${Math.max(...b.peak)}. ${a.m === b.p ? 'כאן <bdi>m = p</bdi>, ולכן השיא ב־<bdi>GPU 1</bdi> זהה. הגדילו את <bdi>m</bdi> כדי לראות את הפער.' : 'הגדילו את <bdi>m</bdi>: ב־<bdi>GPipe</bdi> השיא גדל איתו, וב־<bdi>1F1B</bdi> הוא נעצר ב־<bdi>p</bdi>.'}`,
    });
    api.html(el, `<div class="tw"><table><tr><th>מה משווים</th><th>GPipe</th><th>1F1B</th></tr><tr><td>סדר העבודה</td><td>כל מעברי ה־<bdi>forward</bdi>, ואז כל מעברי ה־<bdi>backward</bdi></td><td>חימום, ואז לסירוגין</td></tr><tr><td><bdi>activations</bdi> שמורות</td><td>עד <bdi>m</bdi></td><td>עד <bdi>p</bdi></td></tr><tr><td>יחס הבועה</td><td><bdi>(p−1)/m</bdi></td><td>אותו דבר</td></tr></table></div>
      <details class="notes"><summary>למציגים: מה אומרים</summary><ul><li>לעצור בערך באמצע הזמן ולהשוות את הריבועים השמורים ב־<bdi>GPU 1</bdi>.</li><li>שלושת השלבים של <bdi>1F1B</bdi>: חימום, מצב יציב, וסיום ה־<bdi>backward</bdi> שנשאר.</li><li>מעבר להפסקה: ״מצאנו איך לחסוך זיכרון בלי לשנות את הבועה. אחרי ההפקה נקטין גם אותה.״</li></ul></details>
      <details><summary>הציור המקורי: החלק העליון של פיגר 4</summary><figure><img src="../assets/figures/fig4.png" alt="פיגר 4: 1F1B רגיל ומשולב"><figcaption>פיגר 4, עמ׳ 3 · <bdi>Narayanan et al., SC ’21</bdi></figcaption></figure></details>`.replace('אחרי ההפקה', 'אחרי ההפסקה'));
    Talk.then(el, api, 'חסכנו זיכרון בלי לגעת בבועה. בחלק הבא נקטין גם אותה.');
    return stop;
  },
});
