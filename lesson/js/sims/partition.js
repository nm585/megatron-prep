// אחראי: Claude. לוגיקה טהורה: אילו GPUs נמצאים בכל קבוצה כשמשלבים TP, PP ו-DP. אותו מספור כמו ב-PTDP.holds.
(function (root) {
  'use strict';
  const id = ({ p, t }, k, s, r) => k * p * t + s * t + r + 1, seq = n => Array.from({ length: n }, (_, i) => i);
  // הקבוצות של GPU אחד: עותק k, שלב s, חלק r
  function groups(c, k, s, r) {
    return { gpu: id(c, k, s, r), tp: seq(c.t).map(q => id(c, k, s, q)), dp: seq(c.d).map(q => id(c, q, s, r)),
      prev: s > 0 ? id(c, k, s - 1, r) : null, next: s < c.p - 1 ? id(c, k, s + 1, r) : null };
  }
  // כמה קבוצות יש בסך הכל
  const totals = c => ({ tp: c.t > 1 ? c.p * c.d : 0, pp: c.p > 1 ? c.t * c.d : 0, dp: c.d > 1 ? c.p * c.t : 0 });
  const Partition = { id, groups, totals };
  root.Partition = Partition; if (typeof module !== 'undefined') module.exports = Partition;
})(globalThis);
