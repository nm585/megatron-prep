// אחראי: Claude. לוגיקה טהורה, בלי DOM.
// בלוק MLP אמיתי בקטן: Y = GeLU(XA), Z = YB. X בגודל 1×4, A בגודל 4×8, B בגודל 8×4.
(function (root) {
  'use strict';
  const X = [[1, 2, -1, 1]];
  const A = [
    [1, 0, -1, 2, 0, 1, -2, 1],
    [0, 1, 1, -1, 2, 0, 1, -1],
    [2, -1, 0, 1, 1, -2, 0, 1],
    [-1, 1, 1, 0, -1, 1, 2, 0]];
  const B = [[1, 0, -1, 1], [0, 1, 1, 0], [1, -1, 0, 1], [0, 1, -1, 0], [1, 0, 1, -1], [-1, 1, 0, 1], [0, -1, 1, 0], [1, 0, 0, 1]];
  const mul = (P, Q) => P.map(r => Q[0].map((_, j) => r.reduce((s, v, k) => s + v * Q[k][j], 0)));
  const add = (P, Q) => P.map((r, i) => r.map((v, j) => v + Q[i][j]));
  // קירוב tanh המקובל ל-GeLU
  const g = v => 0.5 * v * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (v + 0.044715 * v ** 3)));
  const gelu = P => P.map(r => r.map(g));
  const cols = (P, a, b) => P.map(r => r.slice(a, b));
  const split = (n, t) => Array.from({ length: t }, (_, i) => [i * n / t, (i + 1) * n / t]);

  const single = () => { const XA = mul(X, A), Y = gelu(XA); return { XA, Y, Z: mul(Y, B) }; };
  // A לפי עמודות, B לפי שורות
  function byColumns(t) {
    const parts = split(8, t).map(([a, b]) => { const Ai = cols(A, a, b), Bi = B.slice(a, b), XA = mul(X, Ai), Y = gelu(XA); return { from: a, to: b, Ai, Bi, XA, Y, Z: mul(Y, Bi) }; });
    return { parts, Z: parts.map(p => p.Z).reduce(add) };
  }
  // A לפי שורות: כל GPU מקבל סכום חלקי של XA. wrong = הפעלת GeLU לפני החיבור
  function byRows(t) {
    const parts = split(4, t).map(([a, b]) => { const XA = mul(cols(X, a, b), A.slice(a, b)); return { from: a, to: b, XA, Y: gelu(XA) }; });
    const sum = parts.map(p => p.XA).reduce(add);
    const right = gelu(sum);
    return { parts, sum, right, wrong: parts.map(p => p.Y).reduce(add), Z: mul(right, B) }; // Z: ממשיכים מהסדר הנכון עד הפלט
  }
  const TP = { X, A, B, mul, add, gelu, single, byColumns, byRows };
  root.TP = TP; if (typeof module !== 'undefined') module.exports = TP;
})(globalThis);
