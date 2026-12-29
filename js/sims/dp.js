// אחראי: Claude. לוגיקה טהורה, בלי DOM.
// מודל זעיר ואמיתי: y = w·x, שגיאה ריבועית. כך כל המספרים בהדמיה מחושבים ולא מומצאים.
(function (root) {
  'use strict';
  const X = [1, 2, 1, 3, 2, 1, 2, 3, 1, 2, 3, 1, 2, 1, 3, 2];
  const NOISE = [0.2, -0.2, 0.4, 0, -0.4, 0.2, 0.2, -0.2, 0, 0.4, -0.2, -0.4, 0, 0.2, 0.2, -0.4];
  const DATA = X.map((x, i) => ({ id: i + 1, x, y: 2 * x + NOISE[i] }));
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  const grad = (w, s) => (w * s.x - s.y) * s.x;

  // צעד אימון אחד על gpus כרטיסים. sync=false: כל עותק מעדכן לבד.
  function step(weights, { sync = true, lr = 0.1, data = DATA } = {}) {
    const n = weights.length, size = data.length / n;
    if (!Number.isInteger(size)) throw new Error('batch must divide evenly');
    const shards = weights.map((_, g) => data.slice(g * size, (g + 1) * size));
    const local = shards.map((sh, g) => mean(sh.map(s => grad(weights[g], s))));
    const avg = mean(local);
    return { shards, local, avg, next: weights.map((w, g) => w - lr * (sync ? avg : local[g])) };
  }

  // לפי דרישת המרצה (29.12.2026): בהדמיה מטריצת משקלים 2×2 ולא משקל אחד, כדי שיהיה ברור שכל GPU מחזיק את כל המשקלים.
  // שכבה לינארית אחת, כמו בשקף של המרצה: Y = X·W. כל דוגמה היא שורה x של 2 מספרים, ו-y = x·W. שגיאה ריבועית, ולכן הגרדיאנט הוא xᵀ·(x·W − y).
  const XM = [[1, 2], [2, 1], [1, 0], [0, 1], [2, 2], [1, 1], [2, 0], [0, 2], [1, 2], [2, 1], [1, 1], [2, 2], [0, 1], [1, 0], [2, 1], [1, 2]];
  const WT = [[2, 1], [0, 3]];
  const NM = [[0.2, -0.2], [-0.2, 0.4], [0, 0.2], [0.4, 0], [-0.2, -0.2], [0.2, 0.2], [0, -0.4], [0.2, 0], [-0.4, 0.2], [0, 0.2], [0.2, -0.2], [0, 0.4], [-0.2, 0], [0.2, 0.2], [0, -0.2], [0.4, 0]];
  const mul = (W, x) => W[0].map((_, j) => x[0] * W[0][j] + x[1] * W[1][j]); // שורה x כפול W
  const MDATA = XM.map((x, i) => ({ id: i + 1, x, y: mul(WT, x).map((v, k) => v + NM[i][k]) }));
  const W0 = [[1, 1], [0, 1]]; // לא מטריצת היחידה, כדי ש-Y = X·W ייראה שונה מ-X
  const mgrad = (W, s) => { const e = mul(W, s.x).map((v, k) => v - s.y[k]); return s.x.map(xi => e.map(ej => xi * ej)); };
  const mmean = ms => ms[0].map((r, i) => r.map((_, j) => mean(ms.map(m => m[i][j]))));
  function stepM(weights, { sync = true, lr = 0.1, data = MDATA } = {}) {
    const n = weights.length, size = data.length / n;
    if (!Number.isInteger(size)) throw new Error('batch must divide evenly');
    const shards = weights.map((_, g) => data.slice(g * size, (g + 1) * size));
    const local = shards.map((sh, g) => mmean(sh.map(s => mgrad(weights[g], s))));
    const avg = mmean(local);
    return { shards, local, avg, lr, X: shards.map(sh => sh.map(s => s.x)), Y: shards.map((sh, g) => sh.map(s => mul(weights[g], s.x))), next: weights.map((W, g) => W.map((r, i) => r.map((w, j) => w - lr * (sync ? avg : local[g])[i][j]))) };
  }
  const DP = { DATA, step, grad, mean, MDATA, W0, stepM, mgrad };
  root.DP = DP; if (typeof module !== 'undefined') module.exports = DP;
})(globalThis);
