// אחראי: Claude. לוגיקה טהורה: באיזו גרסת משקולות כל קלט משתמש ב-forward וב-backward, עם flush ובלעדיו.
(function (root) {
  'use strict';
  // p שלבים, n קלטים. batch=0: כל GPU מעדכן מיד אחרי כל backward. אחרת: עדכון אחד אחרי כל batch קלטים.
  function run({ p, n, batch = 0 }) {
    const jobs = [], updates = [], size = batch || n, span = 2 * size + 2 * p - 2;
    for (let i = 0; i < n; i++) for (let s = 0; s < p; s++) {
      const base = Math.floor(i / size) * span + 2 * (i % size);
      jobs.push({ type: 'F', input: i, gpu: s, time: base + s }, { type: 'B', input: i, gpu: s, time: base + 2 * p - 1 - s });
    }
    if (batch) for (let k = 1; k * size <= n; k++) for (let s = 0; s < p; s++) updates.push({ gpu: s, time: k * span });
    else jobs.filter(j => j.type === 'B').forEach(j => updates.push({ gpu: j.gpu, time: j.time + 1 }));
    jobs.forEach(j => { j.version = updates.filter(u => u.gpu === j.gpu && u.time <= j.time).length; });
    return { p, n, batch, jobs, updates, total: Math.max(...jobs.map(j => j.time)) + 1 };
  }
  // הגרסאות של קלט אחד, GPU אחרי GPU
  const seen = (r, input) => Array.from({ length: r.p }, (_, g) => { const f = t => r.jobs.find(j => j.input === input && j.gpu === g && j.type === t).version; return { gpu: g, forward: f('F'), backward: f('B') }; });
  const Versions = { run, seen };
  root.Versions = Versions; if (typeof module !== 'undefined') module.exports = Versions;
})(globalThis);
