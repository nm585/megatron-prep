// אחראי: Claude. ציור הכריכה: שני עותקים, ארבעה שלבים, שני GPUs בכל שלב.
// לפי נבו (29.12.2026): בלי מלל בציור, כדי שיהיה ברור שזו תמונה. התיאור נשאר רק ב-aria-label
{
  const W = 1120, p = []; let s = '';
  [[30, 'Copy 1'], [590, 'Copy 2']].forEach(([x0, name], c) => {
    s += `<rect x="${x0}" y="44" width="500" height="212" rx="18" fill="var(--dp-s)"/>`;
    for (let i = 0; i < 4; i++) {
      const x = x0 + 18 + i * 119;
      s += `<rect x="${x}" y="62" width="107" height="176" rx="12" fill="var(--pp-s)"/>`;
      for (let g = 0; g < 2; g++) {
        const y = 74 + g * 82;
        s += `<rect x="${x + 10}" y="${y}" width="87" height="72" rx="8" fill="var(--tp)"/>`;
        for (let l = 0; l < 4; l++) s += `<rect x="${x + 20}" y="${y + 11 + l * 13}" width="${g ? 32 : 32}" height="8" rx="2" x2="0" fill="var(--on)" transform="translate(${g ? 35 : 0} 0)"/><rect x="${x + 20 + (g ? 0 : 35)}" y="${y + 11 + l * 13}" width="32" height="8" rx="2" fill="var(--on)" opacity=".25"/>`;
      }
      if (i < 3) s += `<path d="M${x + 107} 158h12" stroke="var(--pp)" stroke-width="4"/>`;
    }
  });
  document.getElementById('cover-art').innerHTML = `<svg viewBox="20 34 ${W - 20} 232" role="img" aria-label="A cluster of 16 GPUs: two copies that work on different examples, four stages in each copy, and two GPUs per stage that split every layer. The solid bars in each GPU are the part of the layers it holds.">${s}</svg>`;
}
