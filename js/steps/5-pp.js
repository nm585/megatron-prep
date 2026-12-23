// אחראי: Claude
Book.add({
  id: 'pp', title: 'מחלקים את השכבות: Pipeline parallelism', minutes: 9, axis: 'pp',
  answers: [{ id: 'pp', label: 'בצינור של 4 GPUs, מה עושה ה־GPU האחרון ברגע שבו הראשון מתחיל את ה־microbatch הראשון? ולמה?' }],
  render(el, api) {
    api.quote(el, QUOTES.pp);
    api.html(el, `<div class="key"><p>הפעם מחלקים את <b>השכבות</b>: ה־<bdi>GPU</bdi> הראשון מחזיק את השכבות הראשונות, השני את הבאות, וכך הלאה. ה־<bdi>batch</bdi> מתחלק ל־<bdi>microbatches</bdi>, שזורמים כמו בפס ייצור.</p>
      <p>אם מעדכנים משקולות באמצע הזרימה, <bdi>microbatch</bdi> יכול לעבור קדימה עם משקולות אחת ואחורה עם אחרת. לכן מסיימים את כל ה־<bdi>microbatches</bdi>, ורק אז מעדכנים. המחיר: בתחילת כל <bdi>batch</bdi> ובסופו חלק מה־<bdi>GPUs</bdi> מחכים. הזמן הזה הוא ה<b>בועה</b>, <bdi>bubble</bdi>.</p></div>`);
    const sim = api.make('section', 'sim', '<h3>נסו: חתכו את המודל לשלבים</h3><p class="note">12 שכבות ו־<bdi>batch</bdi> של 12 דוגמאות. לחיצה על שכבה חותכת אחריה, ולחיצה נוספת מבטלת. עד ארבעה <bdi>GPUs</bdi>.</p>');
    const layers = api.make('div', 'layers'), ctl = api.make('div', 'ctl'), lanes = api.make('div', 'lanes'), lgd = api.make('div', 'lgd', '<span><i style="background:var(--pp)"></i>עובד. המספר הוא ה־<bdi>microbatch</bdi></span><span><i style="background:repeating-linear-gradient(135deg,var(--mut) 0 3px,transparent 3px 7px)"></i>מחכה</span><span>הזמן מתקדם ימינה</span>');
    const play = api.make('div', 'play'), btn = api.make('button', 'main', 'הפעלה'), range = api.make('input'), say = api.make('p', 'say'), facts = api.make('div', 'facts');
    btn.type = 'button'; range.type = 'range'; range.min = 0; range.max = 1000; range.id = 'pp-time'; range.dir = 'ltr'; range.style.flex = '1 1 180px'; range.setAttribute('aria-label', 'זמן בהדמיה'); play.append(btn, range); say.setAttribute('aria-live', 'polite');
    sim.append(layers, ctl, lanes, lgd, play, say, facts); el.append(sim);
    let cuts = [3, 6, 9], micro = 4, s, raf = 0, full = 0;
    const num = v => `<bdi>${v}</bdi>`;
    for (let i = 1; i <= 12; i++) { const b = api.make('button', '', String(i)); b.type = 'button'; b.onclick = () => {
      if (i === 12) return;
      if (cuts.includes(i)) cuts = cuts.filter(c => c !== i); else if (cuts.length < 3) cuts = [...cuts, i]; else { say.textContent = 'כבר יש ארבעה חלקים. בטלו חיתוך אחד כדי להוסיף אחר.'; return; }
      build(); }; layers.append(b); }
    const at = q => { const t = q * full; range.value = q * 1000; lanes.querySelectorAll('.past').forEach(e => { e.style.width = q * 100 + '%'; }); lanes.querySelectorAll('i').forEach(e => { const a = +e.dataset.a, b = +e.dataset.b; e.style.display = t > a ? 'block' : 'none'; e.style.width = (Math.min(b, t) - a) / full * 100 + '%'; }); };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; btn.textContent = 'הפעלה'; };
    const run = () => {
      if (raf) return stop();
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return at(1);
      const q0 = range.value >= 1000 ? 0 : range.value / 1000, t0 = performance.now(), ms = 7000; btn.textContent = 'עצירה';
      const tick = now => { const q = Math.min(1, q0 + (now - t0) / ms); at(q); if (q < 1) raf = requestAnimationFrame(tick); else stop(); }; raf = requestAnimationFrame(tick);
    };
    btn.onclick = run; range.oninput = () => { stop(); at(range.value / 1000); };
    function build() {
      stop(); s = PP.schedule({ cuts, micro }); full = s.total; const n = s.stages.length;
      [...layers.children].forEach((b, i) => { const g = s.stages.findIndex(x => i + 1 >= x.from && i + 1 <= x.to), x = s.stages[g]; b.className = [g % 2 ? 'alt' : '', cuts.includes(i + 1) ? 'cut' : '', x.from === i + 1 ? 'first' : '', x.to === i + 1 ? 'last' : ''].join(' '); b.setAttribute('aria-label', `שכבה ${i + 1}, אצל GPU ${g + 1}${i < 11 ? (cuts.includes(i + 1) ? '. לבטל חיתוך אחריה' : '. לחתוך אחריה') : ''}`); });
      lanes.innerHTML = s.stages.map((x, g) => `<div class="lane"><b>GPU ${g + 1}</b><div class="track"><div class="past"></div>${s.jobs.filter(j => j.stage === g).map(j => `<i class="${j.micro % 2 ? 'alt' : ''}" data-a="${j.start}" data-b="${j.end}" style="left:${j.start / full * 100}%">${j.micro + 1}</i>`).join('')}</div></div>`).join('');
      const sizes = s.stages.map(x => x.size), big = Math.max(...sizes), uneven = new Set(sizes).size > 1;
      say.innerHTML = n === 1 ? 'בלי חיתוך, <bdi>GPU</bdi> אחד מחזיק את כל השכבות ועובד לבד.'
        : micro === 1 ? 'ה־<bdi>batch</bdi> עובר כגוש אחד, ולכן בכל רגע רק <bdi>GPU</bdi> אחד עובד. חסכנו זיכרון, אבל לא זמן.'
        : uneven ? `החלוקה לא שווה. ה־<bdi>GPU</bdi> שמחזיק ${big} שכבות הוא האיטי ביותר, והאחרים מחכים לו. לכן במאמר נותנים לכל <bdi>GPU</bdi> מספר שווה של שכבות.`
        : 'החלוקה שווה. ההמתנה שנשארה היא רק בתחילת ה־<bdi>batch</bdi> ובסופו. מה קורה לה כשמגדילים את מספר ה־<bdi>microbatches</bdi>?';
      const wait = s.idle.reduce((a, b) => a + b, 0) / (n * s.total);
      facts.innerHTML = `<div><b>${num(`${s.total} / ${s.single}`)}</b><span>יחידות זמן, לעומת <bdi>GPU</bdi> יחיד</span></div><div><b>${num(s.speedup.toFixed(1) + '×')}</b><span>האצה עם ${n} <bdi>GPUs</bdi>, בלי זמן התקשורת</span></div><div><b>${num(Math.round(wait * 100) + '%')}</b><span>מהזמן ה־<bdi>GPUs</bdi> מחכים, בממוצע</span></div><div><b>${num(`${big} / 12`)}</b><span>שכבות אצל ה־<bdi>GPU</bdi> העמוס ביותר</span></div>`;
      at(1);
    }
    api.choice(ctl, { legend: 'מספר microbatches', value: micro, options: [1, 2, 3, 4, 6, 12].map(v => ({ v, t: String(v) })), onChange: v => { micro = v; build(); } });
    const eq = api.make('fieldset', '', '<legend>חיתוך שווה</legend>'), row = api.make('div', 'row');
    [2, 3, 4].forEach(k => { const b = api.make('button', '', `ל־${k}`); b.type = 'button'; b.onclick = () => { cuts = PP.even(12, k); build(); }; row.append(b); }); eq.append(row); ctl.append(eq);
    build();
    api.html(el, '<p class="note">ההדמיה מראה רק את המעבר קדימה. בכיתה נוסיף את המעבר אחורה ונחשב כמה הבועה עולה.</p>');
    api.ask(el, this.answers[0]);
    return stop;
  },
});
