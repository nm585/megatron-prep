// אחראי: Claude. לוגיקה טהורה: כמה נתונים כל שיטה מעבירה ב-batch אחד, לכל GPU, לפי §3.2 ו-§3.3 במאמר.
(function (root) {
  'use strict';
  const GPT3 = { l: 96, h: 12288, s: 2048, params: 175e9 }, BYTES = 2, IB = 200e9 / 8; // דיוק של 16 ביט; כרטיס של 200Gb/s (§5)
  function plan({ p, t, d, m, b = 1 }, model = GPT3) {
    const { l, h, s, params } = model, bsh = b * s * h, layers = l / p;
    const row = (times, numbers) => ({ times, each: times ? numbers * BYTES : 0, total: times * numbers * BYTES, sec: times * numbers * BYTES / IB });
    return {
      tp: row(t > 1 ? 4 * layers * m : 0, 2 * bsh * (t - 1) / t),        // §3.2: ‏8bsh(t−1)/t לשכבה, בארבע פעולות
      pp: row(p > 1 ? 2 * m : 0, bsh),                                  // §3.2: ‏bsh לכל כיוון, בין שני שלבים סמוכים
      dp: row(d > 1 ? 1 : 0, 2 * (params / (p * t)) * (d - 1) / d),      // ring all-reduce על הגרדיאנטים של ה-GPU
      gpus: p * t * d, layers };
  }
  const Traffic = { plan, GPT3, IB };
  root.Traffic = Traffic; if (typeof module !== 'undefined') module.exports = Traffic;
})(globalThis);
