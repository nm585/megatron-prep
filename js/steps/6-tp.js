// אחראי: Claude
Book.add({
  id: 'tp', title: 'מחלקים כל שכבה מבפנים: Tensor parallelism', minutes: 11, axis: 'tp',
  answers: [{ id: 'tp', label: 'למה חותכים את A לפי עמודות ולא לפי שורות? מה היה קורה ל־GeLU?' }],
  render(el, api) {
    api.quote(el, QUOTES.tp);
    api.html(el, `<div class="key"><p>שכבת טרנספורמר היא <bdi>attention</bdi> ואחריו <bdi>MLP</bdi>. ה־<bdi>MLP</bdi> הוא שתי מכפלות של מטריצות, <bdi>A</bdi> ואז <bdi>B</bdi>, עם <bdi>GeLU</bdi> באמצע. כאן כל <bdi>GPU</bdi> מחזיק <b>חלק מהמשקולות</b> של אותה שכבה, וכולם עובדים על <b>אותן דוגמאות</b>.</p></div>`);
    const sim = api.make('section', 'sim', '<h3>נסו: חתכו את המטריצות</h3><p class="note">בלוק <bdi>MLP</bdi> קטן עם מספרים אמיתיים, לטוקן אחד. כל צבע הוא <bdi>GPU</bdi> אחר.</p>');
    const ctl = api.make('div', 'ctl'), stage = api.make('div'), say = api.make('p', 'say'), ph = api.make('div'), facts = api.make('div', 'facts');
    say.setAttribute('aria-live', 'polite'); sim.append(ctl, stage, say, ph, facts); el.append(sim);
    let t = 2, way = 'cols', pl;
    const fmt = v => Number.isInteger(v) ? String(v).replace('-', '−') : v.toFixed(2).replace('-', '−').replace('−0.00', '0.00');
    // cls(r,c) מחזיר מחלקה לכל תא
    const mx = (name, M, cls = '', cell) => `<div><span class="lab">${name}</span><div class="mx ${M.flat().every(Number.isInteger) ? '' : 'wide'} ${cls}" style="grid-template-columns:repeat(${M[0].length},auto)">${M.map((r, i) => r.map((v, j) => `<i class="${cell ? cell(i, j) : ''}">${fmt(v)}</i>`).join('')).join('')}</div></div>`;
    const L = s => `<bdi>${s}</bdi>`, one = TP.single();
    const card = (k, inner) => `<div class="gpu"><b><bdi>GPU ${k + 1}</bdi></b><div class="eq">${inner}</div></div>`;
    function cols() {
      const r = TP.byColumns(t), own = n => (i, j) => 'c' + Math.floor((n === 'A' ? j : i) / (8 / t));
      const text = [
        t === 1 ? 'בלי חלוקה: <bdi>GPU</bdi> אחד מחזיק את שתי המטריצות.' : `חותכים את <bdi>A</bdi> לפי עמודות ואת <bdi>B</bdi> לפי שורות. כל <bdi>GPU</bdi> מקבל ${8 / t} עמודות ו־${8 / t} שורות.`,
        'כל <bdi>GPU</bdi> מקבל את <b>כל הקלט</b> <bdi>X</bdi>, וכופל אותו בעמודות שלו. יוצאות עמודות שלמות וסופיות של <bdi>XA</bdi>.',
        'כל עמודה כבר סופית, ולכן כל <bdi>GPU</bdi> מפעיל <bdi>GeLU</bdi> על החלק שלו לבד, בלי לדבר עם אף אחד.',
        t === 1 ? 'כופלים ב־<bdi>B</bdi> ומקבלים את הפלט.' : 'כל <bdi>GPU</bdi> כופל בשורות של <bdi>B</bdi> שמתאימות לעמודות שכבר אצלו. יוצא פלט בגודל מלא, אבל זה רק <b>סכום חלקי</b>.',
        t === 1 ? 'זה הפלט של הבלוק.' : 'רק כאן צריך לדבר: מחברים את הסכומים החלקיים. התוצאה זהה לזו של <bdi>GPU</bdi> יחיד, וכולם מקבלים אותה כקלט לבלוק הבא.'];
      return { text, draw(i) {
        if (i === 0) return `<div class="eq">${mx(L('X') + ', הקלט', TP.X)}${mx(L('A'), TP.A, '', own('A'))}${mx(L('B'), TP.B, '', own('B'))}</div>`;
        const cards = r.parts.map((p, k) => card(k, i === 1 ? mx(L('X') + ' מלא', TP.X) + mx('העמודות שלי ב־' + L('A'), p.Ai, 'g' + k) + mx('החלק שלי ב־' + L('XA'), p.XA, 'g' + k)
          : i === 2 ? mx('החלק שלי ב־' + L('XA'), p.XA, 'g' + k) + mx('אחרי ' + L('GeLU') + ': החלק שלי ב־' + L('Y'), p.Y, 'g' + k)
          : i === 3 ? mx('החלק שלי ב־' + L('Y'), p.Y, 'g' + k) + mx('השורות שלי ב־' + L('B'), p.Bi, 'g' + k) + mx(t === 1 ? L('Z') : 'סכום חלקי', p.Z, 'g' + k)
          : mx(t === 1 ? L('Z') : 'סכום חלקי', p.Z, 'g' + k))).join('');
        return `<div class="tpg">${cards}</div>` + (i === 4 ? `<div class="eq">${mx(t === 1 ? 'הפלט ' + L('Z') : 'חיבור כל החלקים', r.Z)}${t === 1 ? '' : mx('לבדיקה: ' + L('GPU') + ' יחיד', one.Z)}</div>` : '');
      } };
    }
    function rows() {
      const r = TP.byRows(t);
      const text = [
        t === 1 ? 'עם <bdi>GPU</bdi> אחד אין מה לחתוך. בחרו 2 או 4.' : `הפעם חותכים את <bdi>A</bdi> לפי שורות. כל <bdi>GPU</bdi> מקבל ${4 / t} שורות, ורק את החלק המתאים של <bdi>X</bdi>.`,
        t === 1 ? 'כל החישוב במקום אחד, ולכן אין בעיה.' : 'כל תא ב־<bdi>XA</bdi> הוא סכום על כל השורות של <bdi>A</bdi>. לכן לכל <bdi>GPU</bdi> יש רק סכום חלקי בכל תא, ואף תא עוד לא סופי.',
        t === 1 ? 'התוצאות זהות.' : 'אם מפעילים <bdi>GeLU</bdi> עכשיו ומחברים אחר כך, יוצאת תוצאה שגויה: <bdi>GeLU</bdi> של סכום אינו סכום של <bdi>GeLU</bdi>. כדי לתקן צריך לחבר <b>לפני</b> ה־<bdi>GeLU</bdi>, וזו תקשורת נוספת באמצע הבלוק.'];
      return { text, draw(i) {
        if (i === 0) return `<div class="eq">${mx(L('X'), TP.X, '', (a, j) => 'c' + Math.floor(j / (4 / t)))}${mx(L('A'), TP.A, '', a => 'c' + Math.floor(a / (4 / t)))}</div>`;
        if (i === 1) return `<div class="tpg">${r.parts.map((p, k) => card(k, mx('סכום חלקי של ' + L('XA'), p.XA, 'g' + k))).join('')}</div>`;
        return `<div class="eq">${mx('נכון: מחברים, ואז ' + L('GeLU'), r.right)}</div><div class="eq">${mx('שגוי: ' + L('GeLU') + ', ואז מחברים', r.wrong, '', (a, j) => Math.abs(r.wrong[0][j] - r.right[0][j]) > 0.005 ? 'bad' : '')}</div>`;
      } };
    }
    function build() {
      pl?.stop(); ph.replaceChildren(); const m = way === 'cols' ? cols() : rows();
      pl = api.player(ph, { count: m.text.length, ms: 4500, draw: i => { stage.innerHTML = m.draw(i); say.innerHTML = m.text[i]; } });
      facts.innerHTML = `<div><b>${way === 'cols' ? 64 / t : 32 / t}</b><span>משקולות אצל כל <bdi>GPU</bdi>, מתוך ${way === 'cols' ? 64 : '32 של <bdi>A</bdi>'}</span></div><div><b>${way === 'cols' ? 'הכל' : `<bdi>1/${t}</bdi>`}</b><span>מהקלט <bdi>X</bdi> נמצא אצל כל <bdi>GPU</bdi></span></div><div><b>${t === 1 ? 'לא' : 'כן'}</b><span>${way === 'cols' ? 'צריך לחבר תוצאות בסוף הבלוק' : 'צריך לחבר תוצאות לפני <bdi>GeLU</bdi>'}</span></div>`;
    }
    api.choice(ctl, { legend: 'מספר GPUs', value: t, options: [1, 2, 4].map(v => ({ v, t: String(v) })), onChange: v => { t = v; build(); } });
    api.choice(ctl, { legend: 'חיתוך של A', value: way, options: [{ v: 'cols', t: 'לפי עמודות' }, { v: 'rows', t: 'לפי שורות' }], onChange: v => { way = v; build(); } });
    build();
    api.html(el, `<h3>ומה עם attention?</h3><p>ב־<bdi>attention</bdi> החלוקה טבעית עוד יותר: הראשים לא תלויים זה בזה, ולכן כל <bdi>GPU</bdi> מחשב ראשים שלמים משלו. בסוף מחברים, כמו ב־<bdi>MLP</bdi>.</p>
      <div class="fig"><img src="assets/figures/fig5.png" alt="איור 5 מהמאמר: חלוקה של MLP ושל attention בין שני GPUs"><p class="note">איור 5, עמ׳ 5: <bdi>(a)</bdi> הוא <bdi>MLP</bdi>, <bdi>(b)</bdi> הוא <bdi>attention</bdi>. מקור: <bdi>Narayanan et al., SC ’21</bdi></p></div>`);
    api.ask(el, this.answers[0]);
    return () => pl.stop();
  },
});
