// אחראי: Claude. לוגיקה טהורה: בלוק טרנספורמר שלם (כמו ב-GPT, עם נרמול לפני כל חצי), במספרים קטנים. 3 טוקנים, h=4, שני ראשים, 4h=16.
// המשקולות נבחרו להמחשה. כל השאר מחושב מהן.
(function (root) {
  'use strict';
  const WORDS = ['The', 'cat', 'sat'], H = 4, HEADS = 2, D = H / HEADS;
  const X = [[3, 1, 3, 1], [2, 2, 0, 0], [1, 3, 3, 1]];
  // אותו משפט עם מילה שנייה אחרת (dog), כדי לראות על מי היא משפיעה
  const X2ND = [X[0], [0, 3, 1, 2], X[2]];
  const WQ = [[-1, 1, 1, 1], [-1, -1, 0, 1], [-1, 1, 1, 0], [0, 0, 1, 1]];
  const WK = [[1, 0, 1, -1], [-1, 1, 1, 1], [1, 1, 0, 1], [1, 1, 1, 0]];
  const WV = [[1, 1, 1, 1], [1, 1, -1, 0], [-1, 1, 0, 1], [1, 0, 1, 1]];
  const WO = [[0, 1, 0, 0], [0, -1, -1, 0], [1, 0, -1, -1], [0, -1, 1, 0]];
  // A היא 4×16 ו-B היא 16×4: ה-MLP מרחיב פי 4 וחוזר
  const A = [[-1, 1, 0, -1, 0, 1, 0, -1, 0, -1, -1, 0, -1, 1, 1, 0], [0, -1, 0, 1, 1, 0, 1, -1, -1, 1, -1, 0, 1, 1, 1, 1], [1, -1, 1, 0, 1, 1, 0, 1, 0, -1, -1, -1, 1, 1, 1, 1], [1, -1, 1, 0, 0, 0, -1, 1, -1, 1, 1, -1, 1, 0, -1, 1]];
  const B = [[0, -1, 1, 0], [0, 1, 0, 1], [0, -1, 1, 1], [0, 0, 0, -1], [0, 0, -1, 0], [0, -1, 0, -1], [-1, 0, 1, 0], [1, 0, 1, 0], [1, 0, 1, 0], [1, -1, 0, 0], [-1, -1, -1, -1], [1, 0, 1, 0], [0, 1, -1, 1], [0, 1, 0, 0], [-1, 0, -1, 0], [0, 0, -1, 0]];
  const mul = (P, Q) => P.map(p => Q[0].map((_, c) => p.reduce((a, v, i) => a + v * Q[i][c], 0)));
  const add = (P, Q) => P.map((p, r) => p.map((v, c) => v + Q[r][c]));
  const map = (P, f) => P.map(p => p.map(f));
  const T = P => P[0].map((_, c) => P.map(p => p[c]));
  const cols = (P, a, b) => P.map(p => p.slice(a, b));
  // נרמול של כל שורה בנפרד: ממוצע 0 וסטיית תקן 1. בלי ההגדלה וההזזה הנלמדות
  const stats = p => { const m = p.reduce((a, v) => a + v, 0) / p.length; return { mean: m, std: Math.sqrt(p.reduce((a, v) => a + (v - m) ** 2, 0) / p.length) }; };
  const norm = P => P.map(p => { const { mean, std } = stats(p); return p.map(v => (v - mean) / std); });
  const erf = x => { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x < 0 ? -y : y; };
  const gelu = x => x * (1 + erf(x / Math.SQRT2)) / 2;
  // כל מילה רואה רק את עצמה ואת מה שלפניה
  const softmax = S => S.map((s, r) => { const e = s.map((v, c) => c > r ? 0 : Math.exp(v)), z = e.reduce((a, v) => a + v, 0); return e.map(v => v / z); });
  function run(x = X, count = HEADS) { // count: כמה ראשים. 1 = attention רגיל על כל העמודות
    const D = H / count;
    const N1 = norm(x), Q = mul(N1, WQ), K = mul(N1, WK), V = mul(N1, WV);
    const heads = Array.from({ length: count }, (_, k) => { const [q, kk, v] = [Q, K, V].map(M => cols(M, k * D, (k + 1) * D)), scores = map(mul(q, T(kk)), s => s / Math.sqrt(D)), P = softmax(scores); return { q, k: kk, kT: T(kk), v, scores, P, out: mul(P, v) }; });
    const joined = heads[0].out.map((_, r) => heads.flatMap(h => h.out[r])), att = mul(joined, WO), X2 = add(x, att);
    const N2 = norm(X2), XA = mul(N2, A), Y = map(XA, gelu), Z = mul(Y, B), out = add(X2, Z);
    return { X: x, N1, Q, K, V, heads, joined, att, X2, N2, XA, Y, Z, out };
  }
  // כמה משקולות יש בבלוק: ארבע מטריצות h×h ב-attention, ו-A ו-B ב-MLP
  const weights = h => ({ attention: 4 * h * h, mlp: 2 * h * 4 * h, total: 12 * h * h });
  // During the column reveal, keep one visible cell in the tab order even if the chosen column has not appeared yet.
  const focusColumn = (selected, cols, sweep = -1) => Math.max(0, Math.min(selected, cols - 1, sweep < 0 ? cols - 1 : sweep));
  const Block = { focusColumn, WORDS, H, HEADS, D, X, X2ND, WQ, WK, WV, WO, A, B, mul, stats, gelu, run, weights };
  root.Block = Block; if (typeof module !== 'undefined') module.exports = Block;
})(globalThis);
