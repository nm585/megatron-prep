// אחראי: Claude. לוגיקה טהורה: העברה אחת בין שלבים, עם scatter/gather ובלעדיו.
// יחידת הזמן: מעבר של חתיכה אחת (1/t מהטנזור) בכרטיס InfiniBand אחד. בלי השהיות ובלי זמן ה-NVLink.
(function (root) {
  'use strict';
  const S = 2048, H = 12288, BYTES = S * H * 2, IB = 200e9 / 8; // b=1, שני בתים למספר; כרטיס של 200Gb/s (§5 במאמר)
  function plan(t, opt) {
    const slots = opt ? 1 : t;
    return { t, opt, slots, perLink: BYTES * slots / t, total: BYTES * slots, ms: BYTES * slots / t / IB * 1000 };
  }
  // אילו חתיכות כבר הגיעו ל-GPU r, אחרי x יחידות זמן
  const arrived = (pl, r, x) => pl.opt ? (x >= 1 ? [r] : []) : Array.from({ length: Math.max(0, Math.min(pl.t, Math.floor(x + 1e-9))) }, (_, i) => i);
  // כמה פעמים קורית ההעברה לכל עותק ב-batch אחד
  const transfers = (p, m) => 2 * (p - 1) * m;
  // הממדים של הכפל האחרון בשכבה אצל GPU אחד: חלק מ-y כפול חלק מ-B נותן פלט בגודל מלא (§2.3). ב-GPT הרוחב הפנימי הוא 4h
  const shapes = t => ({ y: [S, 4 * H / t], B: [4 * H / t, H], z: [S, H] });
  // המטריצה הראשונה בשכבה הבאה (Q, K או V) מחולקת לפי עמודות: כל GPU צריך את כל הקלט, ומקבל חלק גמור מהפלט (§2.3)
  const nextShapes = t => ({ z: [S, H], W: [H, H / t], out: [S, H / t] });
  const Scatter = { shapes, nextShapes, plan, arrived, transfers, BYTES, IB };
  root.Scatter = Scatter; if (typeof module !== 'undefined') module.exports = Scatter;
})(globalThis);
