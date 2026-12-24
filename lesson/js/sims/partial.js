// אחראי: Claude. לוגיקה טהורה: z = y·B, כש-B מחולקת לפי שורות ו-y לפי עמודות (§2.3 במאמר). מספרים קטנים להמחשה.
(function (root) {
  'use strict';
  const y = [2, 1, 1, 2];
  const B = [[1, 0, 3, 2], [5, 2, 1, 0], [1, 4, 2, 3], [2, 1, 0, 3]];
  // שורה כפול עמודה: הדרך הרגילה לחשב ערך אחד
  const product = (v, M) => M[0].map((_, c) => v.reduce((a, x, r) => a + x * M[r][c], 0));
  // עמודה כפול שורה: כל ערך ב-y כפול השורה שלו ב-B. זה מה ש-GPU אחד מחשב
  const partials = (v, M) => M.map((row, r) => row.map(b => v[r] * b));
  const sum = P => P[0].map((_, c) => P.reduce((a, row) => a + row[c], 0));
  // דוגמה לכל t: ערך אחד של y ושורה אחת של B לכל GPU. ל-t=4 זו בדיוק הדוגמה של הסימולטור הקטן
  const EX = {
    2: { y: [2, 1], B: [[1, 3], [5, 2]] },
    4: { y, B },
    8: { y: [2, 1, 1, 2, 1, 3, 1, 2], B: [[1, 2, 3, 2, 1, 1, 2, 1], [5, 2, 1, 1, 2, 3, 1, 1], [1, 4, 2, 3, 1, 2, 5, 1], [2, 1, 1, 3, 2, 1, 1, 4], [3, 1, 2, 1, 4, 2, 1, 2], [1, 2, 1, 1, 1, 2, 1, 1], [2, 1, 4, 2, 3, 1, 2, 5], [1, 1, 2, 1, 1, 2, 3, 2]] },
  };
  const example = t => { const e = EX[t], P = partials(e.y, e.B); return { ...e, P, z: sum(P) }; };
  const Partial = { example, y, B, product, partials, sum };
  root.Partial = Partial; if (typeof module !== 'undefined') module.exports = Partial;
})(globalThis);
