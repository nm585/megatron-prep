// אחראי: Claude. ציור הכריכה: שני עותקים, ארבעה שלבים, שני GPUs בכל שלב.
{
  const W = 1120, H = 330, p = []; let s = '';
  [[590, 'עותק 1'], [30, 'עותק 2']].forEach(([x0, name], c) => {
    s += `<rect x="${x0}" y="44" width="500" height="240" rx="18" fill="var(--dp-s)"/><text x="${x0 + 480}" y="32" text-anchor="start" class="t" fill="var(--dp)">${name}: דוגמאות אחרות</text>`;
    for (let i = 0; i < 4; i++) {
      const x = x0 + 18 + i * 119;
      s += `<rect x="${x}" y="62" width="107" height="204" rx="12" fill="var(--pp-s)"/><text x="${x + 53}" y="256" text-anchor="middle" class="u" fill="var(--pp)">שלב ${i + 1}</text>`;
      for (let g = 0; g < 2; g++) {
        const y = 74 + g * 82;
        s += `<rect x="${x + 10}" y="${y}" width="87" height="72" rx="8" fill="var(--tp)"/>`;
        for (let l = 0; l < 4; l++) s += `<rect x="${x + 20}" y="${y + 11 + l * 13}" width="${g ? 32 : 32}" height="8" rx="2" x2="0" fill="var(--on)" transform="translate(${g ? 35 : 0} 0)"/><rect x="${x + 20 + (g ? 0 : 35)}" y="${y + 11 + l * 13}" width="32" height="8" rx="2" fill="var(--on)" opacity=".25"/>`;
      }
      if (i < 3) s += `<path d="M${x + 107} 158h12" stroke="var(--pp)" stroke-width="4"/>`;
    }
  });
  document.getElementById('cover-art').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="אשכול של 16 GPUs: שני עותקים, בכל אחד ארבעה שלבים, ובכל שלב שני GPUs שמחלקים ביניהם כל שכבה"><style>.t{font:500 19px Rubik,Arial}.u{font:500 16px Rubik,Arial}.t,.u{direction:rtl}</style>${s}<text x="1090" y="314" class="u" fill="var(--mut)">כל ריבוע הוא GPU. הפסים המלאים הם החלק של השכבות שהוא מחזיק.</text></svg>`;
}
