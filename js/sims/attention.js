// אחראי: Claude. לוגיקה טהורה: scaled dot-product attention של שאילתה אחת.
(function (root) {
  'use strict';
  function attend(q, K, V) {
    const products = K.map(k => k.map((x, i) => x * q[i])), scores = products.map(p => p.reduce((a, b) => a + b, 0)), scale = Math.sqrt(q.length);
    const scaled = scores.map(s => s / scale), e = scaled.map(Math.exp), z = e.reduce((a, b) => a + b, 0), weights = e.map(x => x / z);
    const parts = weights.map((w, i) => w * V[i]);
    return { products, scores, scale, scaled, weights, parts, out: parts.reduce((a, b) => a + b, 0) };
  }
  const Attention = { attend };
  root.Attention = Attention; if (typeof module !== 'undefined') module.exports = Attention;
})(globalThis);
