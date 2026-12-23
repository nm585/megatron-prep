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
  const DP = { DATA, step, grad, mean };
  root.DP = DP; if (typeof module !== 'undefined') module.exports = DP;
})(globalThis);
