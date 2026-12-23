// אחראי: Claude. לוגיקה טהורה: צעד אימון אחד של PTD-P על אשכול של p·t·d GPUs.
// משתמש בתזמון של Schedule. אורכי הזמן להמחשה; המספרים של הפעולות מדויקים לפי §2 במאמר.
(function (root) {
  'use strict';
  const S = root.Schedule || require('./schedule.js');
  const LAYERS = 16, BATCH = 48, MICRO = 4, SYNC = 3;
  function cluster({ p, t, d }) {
    const s = S.run({ kind: '1f1b', p, m: MICRO, tf: 2, tb: 2 }), per = LAYERS / p;
    return { p, t, d, n: p * t * d, s, per, compute: s.total, end: s.total + SYNC,
      share: 1 / (p * t), samples: BATCH / d, microSize: BATCH / d / MICRO,
      totals: {
        tp: t > 1 ? LAYERS * 4 * MICRO : 0,      // לכל עותק: 2 ב-forward ו-2 ב-backward, בכל שכבה, לכל microbatch
        pp: (p - 1) * 2 * MICRO,                 // לכל עותק: מעבר בכל גבול, קדימה ואחורה
        dp: d > 1 ? 1 : 0 } };                   // פעם אחת לכל batch
  }
  // כמה פעולות מכל סוג כבר קרו עד הזמן now
  function counts(c, now) {
    const tp = c.t > 1 ? c.s.jobs.reduce((a, j) => a + Math.floor(Math.max(0, Math.min(1, (now - j.start) / (j.end - j.start))) * c.per * 2 + 1e-9), 0) : 0;
    return { tp, pp: c.s.sends.filter(x => x.time <= now).length, dp: c.d > 1 && now >= c.end ? 1 : 0 };
  }
  // מה מחזיק GPU אחד
  const holds = (c, stage, rank, copy) => ({ gpu: copy * c.p * c.t + stage * c.t + rank + 1, from: stage * c.per + 1, to: (stage + 1) * c.per, rank: rank + 1, s0: copy * c.samples + 1, s1: (copy + 1) * c.samples });
  const PTDP = { cluster, counts, holds, LAYERS, BATCH, MICRO, SYNC };
  root.PTDP = PTDP; if (typeof module !== 'undefined') module.exports = PTDP;
})(globalThis);
