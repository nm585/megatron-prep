// אחראי: Claude. לוגיקה טהורה: באיזו גרסת משקולות כל microbatch משתמש ב-forward וב-backward, עם flush ובלעדיו.
// לפי נבו (29.12.2026, דרישת המרצה): כמו הפיגר המלא במאמר (פיגר 4, למעלה): 4 devices, 1F1B, batch של 8 microbatches ואחריו ה-batch הבא (9 עד 16),
// ו-backward לוקח פי 2 מ-forward. הזמנים מ-Schedule.run, אותו חישוב כמו בפיגרים 3 ו-4.
(function (root) {
  'use strict';
  const S = () => root.Schedule || require('./schedule.js');
  // batch=0: אין flush. כל GPU מעדכן את המשקולות מיד אחרי כל backward, והזרם לא נעצר. batch=k: עדכון אחד לכולם אחרי כל k microbatches, ב-flush.
  function run({ p = 4, n = 16, batch = 0, tf = 1, tb = 2 }) {
    const jobs = [], updates = [], flushes = [];
    if (batch) {
      const one = S().run({ kind: '1f1b', p, m: batch, tf, tb });
      for (let k = 0; k * batch < n; k++) {
        const off = k * one.total;
        one.jobs.forEach(j => jobs.push({ type: j.type, input: k * batch + j.micro, gpu: j.gpu, start: j.start + off, end: j.end + off }));
        flushes.push(off + one.total); for (let s = 0; s < p; s++) updates.push({ gpu: s, time: off + one.total });
      }
    } else {
      S().run({ kind: '1f1b', p, m: n, tf, tb }).jobs.forEach(j => jobs.push({ type: j.type, input: j.micro, gpu: j.gpu, start: j.start, end: j.end }));
      jobs.filter(j => j.type === 'B').forEach(j => updates.push({ gpu: j.gpu, time: j.end }));
    }
    jobs.forEach(j => { j.version = updates.filter(u => u.gpu === j.gpu && u.time <= j.start + 1e-9).length; });
    return { p, n, batch, tf, tb, jobs, updates, flushes, total: Math.max(...jobs.map(j => j.end)) };
  }
  // הגרסאות של microbatch אחד, GPU אחרי GPU
  const seen = (r, input) => Array.from({ length: r.p }, (_, g) => { const f = t => r.jobs.find(j => j.input === input && j.gpu === g && j.type === t).version; return { gpu: g, forward: f('F'), backward: f('B') }; });
  const Versions = { run, seen };
  root.Versions = Versions; if (typeof module !== 'undefined') module.exports = Versions;
})(globalThis);
