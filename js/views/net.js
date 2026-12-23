// אחראי: Claude. רשת נוירונים קטנה: מאיפה מגיע הווקטור החבוי, ומה זה h.
window.Views = window.Views || {};
Views.net = function (el, api) {
  const X = [1, 2], W = [[0.5, 1], [1, -1], [0, 0.5], [-0.5, 1], [1, 0], [0.5, -0.5]], n = v => String(+v.toFixed(2)).replace('-', '−');
  const sim = api.make('section', 'sim', '<h3>הווקטור החבוי: השכבה שבאמצע (<bdi>Hidden layer</bdi>)</h3><p class="note">זו רשת נוירונים מוכרת. שני מספרים נכנסים, והטור שבאמצע מחשב מהם מספרים חדשים.</p>');
  const ctl = api.make('div', 'ctl'), pic = api.make('div', 'pic'), say = api.make('p', 'say'), ph = api.make('div'); let h = 3, pick = 0, pl;
  say.setAttribute('aria-live', 'polite'); pic.dir = 'ltr'; sim.append(ctl, pic, say, ph); el.append(sim);
  const calc = j => `${n(X[0])}×${n(W[j][0])} + ${n(X[1])}×${n(W[j][1])} = ${n(X[0] * W[j][0] + X[1] * W[j][1])}`;
  function draw(i) {
    const H = W.slice(0, h).map(w => X[0] * w[0] + X[1] * w[1]), y = (k, m) => 170 + (k - (m - 1) / 2) * Math.min(56, 270 / m), R = 21; let o = '';
    const link = (x1, y1, x2, y2, on) => `<path class="${on ? 'flow' : 'wire'}" d="M${x1} ${y1}L${x2} ${y2}"/>`;
    for (let j = 0; j < h; j++) { for (let k = 0; k < 2; k++) o += link(90 + R, y(k, 2), 300 - R, y(j, h), i === 1 && j === pick); for (let k = 0; k < 2; k++) o += link(300 + R, y(j, h), 510 - R, y(k, 2), i === 2); }
    if (i >= 1) o += `<rect x="268" y="${y(0, h) - 32}" width="64" height="${y(h - 1, h) - y(0, h) + 64}" rx="32" class="ring"/>`;
    X.forEach((x, k) => { o += `<circle cx="90" cy="${y(k, 2)}" r="${R}" class="nd"/><text x="90" y="${y(k, 2) + 6}">${x}</text>`; });
    H.forEach((v, j) => { o += `<g class="hid" data-j="${j}" tabindex="0" role="button" aria-label="נוירון ${j + 1} בשכבה החבויה"><circle cx="300" cy="${y(j, h)}" r="26" fill="transparent"/><circle cx="300" cy="${y(j, h)}" r="${R}" class="nd ${i >= 1 ? 'on' : ''}"/><text x="300" y="${y(j, h) + 6}" class="${i >= 1 ? 'inv' : ''}">${i >= 1 ? n(v) : ''}</text></g>`; });
    for (let k = 0; k < 2; k++) o += `<circle cx="510" cy="${y(k, 2)}" r="${R}" class="nd"/>`;
    o += `<text x="90" y="24" class="cap">קלט</text><text x="300" y="24" class="cap">שכבה חבויה</text><text x="510" y="24" class="cap">פלט</text><text x="90" y="336" class="en">Input</text><text x="300" y="336" class="en">Hidden, h = ${h}</text><text x="510" y="336" class="en">Output</text>`;
    if (i === 3) { o += `<path class="flow" d="M332 ${y(0, h) - 14}C420 30 560 30 640 ${170 - h * 17 + 10}" marker-end="url(#ar)"/>`; H.forEach((v, j) => { const yy = 170 + (j - h / 2) * 34; o += `<rect x="650" y="${yy}" width="70" height="31" rx="5" class="cell"/><text x="685" y="${yy + 21}" class="inv">${n(v)}</text>`; }); o += `<text x="685" y="336" class="en">Hidden vector</text>`; }
    pic.innerHTML = `<svg viewBox="0 0 760 350" role="img" aria-label="רשת עם שני קלטים, ${h} נוירונים בשכבה החבויה ושני פלטים"><defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--hi)"/></marker></defs>${o}</svg>`;
    pic.querySelectorAll('.hid').forEach(g => { const go = () => { pick = +g.dataset.j; pl.go(1); }; g.onclick = go; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }; });
    say.innerHTML = ['קלט ופלט רואים מבחוץ. את הטור שבאמצע לא רואים, ולכן הוא נקרא חבוי.', `כל נוירון חבוי מחשב סכום משוקלל אחר של הקלט. נוירון ${pick + 1}: <bdi dir="ltr" class="nw">${calc(pick)}</bdi><br>לחצו על נוירון אחר כדי לראות את החישוב שלו.`, 'התוצאות שבאמצע ממשיכות הלאה אל הפלט. הן נקראות <bdi>activations</bdi>, ושומרים אותן עד המעבר אחורה.', `אם רושמים את הטור הזה מלמעלה למטה, מקבלים וקטור באורך ${h}. זה ה<b>גודל החבוי</b>, <bdi>Hidden size</bdi>, והאות שלו היא <bdi>h</bdi>. במודל בגודל <bdi>GPT-3</bdi> האורך הוא <bdi>12,288</bdi>.`][i];
  }
  api.choice(ctl, { legend: 'כמה נוירונים באמצע (h)', value: h, options: [3, 4, 6].map(v => ({ v, t: String(v) })), onChange: v => { h = v; pick = Math.min(pick, h - 1); pl.go(pl.at); } });
  pl = api.player(ph, { count: 4, draw, ms: 3600 }); pl.go(3); return pl.stop;
};
