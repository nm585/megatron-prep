// אחראי: Claude. החישוב של attention שלב אחרי שלב, עם חצים. אותם מספרים כמו בסרטון.
window.Views = window.Views || {};
Views.attention = function (el, api) {
  const WORDS = ['החתול', 'ישב', 'השטיח'], K = [[2, 0, 0, 1], [0, 2, 0, 1], [1, 1, 0, 0]], V = [10, 2, 4], Q0 = [2, 0, 1, 0];
  let q = [...Q0], pl, r; const n = (v, d = 2) => String(+v.toFixed(d)), pc = w => Math.round(w * 100) + '%';
  const sim = api.make('section', 'sim', '<h3>נסו: על מה מסתכלת המילה "הוא"?</h3><p class="note">המשפט: "החתול ישב על השטיח כי <b>הוא</b> היה עייף". לשם פשטות בודקים שלוש מילים קודמות, עם וקטורים קצרים. המספרים נבחרו להמחשה, וכל השאר מחושב מהם.</p>');
  const pic = api.make('div', 'pic'), say = api.make('p', 'say'), ph = api.make('div'), ctl = api.make('div', 'ctl');
  say.setAttribute('aria-live', 'polite'); pic.dir = 'ltr'; sim.append(pic, say, ph, ctl); el.append(sim);
  const Y = k => 92 + k * 92, C = 30, vec = (x, y, a, cls, hot) => a.map((v, i) => `<rect x="${x + i * (C + 2)}" y="${y}" width="${C}" height="${C}" rx="5" class="${cls} ${hot ? 'hot' : ''}"/><text x="${x + i * (C + 2) + C / 2}" y="${y + 20}" class="${hot ? 'inv' : ''}">${v}</text>`).join('');
  const arr = (x1, y1, x2, y2, on, w = 2.5) => `<path class="${on ? 'flow' : 'wire'}" style="stroke-width:${w}" d="M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}" ${on ? 'marker-end="url(#aa)"' : ''}/>`;
  function draw(i) {
    // 0: Q,K,V | 1-3: מכפלה לכל מילה | 4: חלוקה בשורש | 5: softmax | 6: כפל ב-Value | 7: סכום
    let o = ''; const qy = Y(1), row = i >= 1 && i <= 3 ? i - 1 : -1;
    const cap = (x, he, en, on) => `<text x="${x}" y="22" class="cap ${on ? '' : 'off'}">${he}</text><text x="${x}" y="42" class="en ${on ? '' : 'off'}">${en}</text>`;
    o += cap(75, 'שאילתה', 'Query', 1) + cap(290, 'מפתח', 'Key', 1) + cap(430, 'מכפלה', 'Dot product', i >= 1) + cap(530, `חלקי √4`, 'Scaling', i >= 4) + cap(630, 'אחוזים', 'Softmax', i >= 5) + cap(735, 'ערך', 'Value', i >= 6 || i === 0) + cap(870, 'תוצאה', 'Output', i >= 7);
    WORDS.forEach((w, k) => {
      const y = Y(k), act = i === 0 || row === k;
      o += arr(142, qy + 15, 222, y + 15, act) + `<text x="290" y="${y - 8}" class="wd">${w}</text>` + vec(226, y, K[k], 'cell2', row === k);
      if (i > k + 0 && i >= 1 && (i > 3 || k <= row)) o += arr(358, y + 15, 404, y + 15, row === k) + `<text x="430" y="${y + 23}" class="big">${n(r.scores[k])}</text>`;
      if (i >= 4) o += arr(454, y + 15, 504, y + 15, i === 4) + `<text x="530" y="${y + 23}" class="big">${n(r.scaled[k])}</text>`;
      if (i >= 5) o += arr(554, y + 15, 594, y + 15, i === 5) + `<rect x="598" y="${y - 2}" width="64" height="34" rx="6" class="cell2"/><rect x="598" y="${y - 2}" width="${64 * r.weights[k]}" height="34" rx="6" class="fill"/><text x="630" y="${y + 22}" class="big">${pc(r.weights[k])}</text>`;
      if (i === 0 || i >= 6) o += `<rect x="715" y="${y}" width="40" height="${C}" rx="5" class="cell2 ${i === 6 ? 'hot' : ''}"/><text x="735" y="${y + 20}" class="${i === 6 ? 'inv' : ''}">${V[k]}</text>`;
      if (i >= 6) o += `<text x="689" y="${y + 21}" class="big">×</text>` + arr(760, y + 15, 838, qy + 15, i >= 6, 1.5 + r.weights[k] * 11) + `<text x="${796}" y="${y + (k === 0 ? 4 : k === 1 ? 4 : 42)}" class="sm">${r.parts[k].toFixed(2)}</text>`;
    });
    o += `<text x="75" y="${qy - 8}" class="wd">הוא</text>` + vec(12, qy, q, 'cell', true);
    if (i >= 7) o += `<circle cx="872" cy="${qy + 15}" r="31" class="out"/><text x="872" y="${qy + 22}" class="big inv">${n(r.out, 1)}</text>`;
    pic.innerHTML = `<svg viewBox="0 0 912 330" class="att" role="img" aria-label="חישוב attention, שלב ${i + 1} מתוך 8"><defs><marker id="aa" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="13" markerHeight="13" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--hi)"/></marker></defs>${o}</svg>`;
    pic.scrollLeft = (pic.scrollWidth - pic.clientWidth) * [0, 0.15, 0.15, 0.15, 0.6, 0.8, 1, 1][i]; // בנייד: עוקבים אחרי השלב
    const top = r.weights.indexOf(Math.max(...r.weights)), dot = k => `<bdi dir="ltr" class="nw">${q.map((x, j) => `${x}×${K[k][j]}`).join(' + ')} = ${n(r.scores[k])}</bdi>`;
    say.innerHTML = [
      'כל מילה מייצרת שלושה וקטורים. "הוא" שולחת <b>שאילתה</b>: מה אני מחפשת. כל מילה אחרת עונה עם <b>מפתח</b>, מה יש לי להציע, ועם <b>ערך</b>, המידע שאמסור.',
      ...WORDS.map((w, k) => `משווים את השאילתה למפתח של "${w}". כופלים מספר במספר ומחברים:<br>${dot(k)}`),
      'מחלקים בשורש של אורך המפתח, <bdi>√4 = 2</bdi>, כדי שהמספרים לא יהיו גדולים מדי.',
      `הפונקציה <bdi>softmax</bdi> הופכת את המספרים לאחוזים שמסתכמים ב־<bdi>100%</bdi>. ${new Set(r.scores).size === 1 ? 'כאן כולם שווים, כי אין העדפה.' : `המילה "${WORDS[top]}" מקבלת הכי הרבה.`}`,
      'כל אחוז כופל את הערך של המילה שלו. עובי החץ הוא כמה מידע עובר.',
      `מחברים את החלקים: <bdi dir="ltr" class="nw">${r.parts.map(p => p.toFixed(2)).join(' + ')} = ${r.parts.reduce((a, p) => a + +p.toFixed(2), 0).toFixed(2)}</bdi>. זה הייצוג החדש של "הוא", והוא קרוב בעיקר לערך של "${WORDS[top]}".`][i];
  }
  const build = () => { r = Attention.attend(q, K, V); };
  build(); pl = api.player(ph, { count: 8, draw, ms: 3800 }); pl.go(7);
  const f = api.make('fieldset', '', '<legend>שנו את השאילתה של "הוא" וראו איך האחוזים משתנים</legend>'), row = api.make('div', 'row'); row.dir = 'ltr';
  const cells = q.map((_, j) => { const b = api.make('button'); b.type = 'button'; b.onclick = () => { q[j] = (q[j] + 1) % 4; paint(); }; row.append(b); return b; });
  const reset = api.make('button', '', 'איפוס'); reset.type = 'button'; reset.onclick = () => { q = [...Q0]; paint(); }; row.append(reset);
  function paint() { cells.forEach((b, j) => { b.textContent = q[j]; b.setAttribute('aria-label', `מספר ${j + 1} בשאילתה: ${q[j]}. לחיצה מגדילה`); }); build(); pl.go(pl.at); }
  f.append(row); ctl.append(f); paint(); return pl.stop;
};
