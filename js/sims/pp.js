// אחראי: Claude. לוגיקה טהורה, בלי DOM.
// צינור של מעבר קדימה. יחידת זמן אחת: שכבה אחת מעבדת דוגמה אחת.
(function (root) {
  'use strict';
  // cuts: אינדקסים שאחריהם חותכים, למשל [4, 8] ל-12 שכבות = 4,4,4
  function stages(layers, cuts) {
    const c = [0, ...[...cuts].sort((a, b) => a - b), layers];
    return c.slice(1).map((e, i) => ({ from: c[i] + 1, to: e, size: e - c[i] }));
  }
  function schedule({ layers = 12, cuts = [], batch = 12, micro = 1 }) {
    const st = stages(layers, cuts), per = batch / micro, jobs = [];
    const free = st.map(() => 0);
    for (let k = 0; k < micro; k++) {
      let ready = 0;
      st.forEach((s, i) => {
        const start = Math.max(ready, free[i]), end = start + s.size * per;
        jobs.push({ stage: i, micro: k, start, end }); ready = free[i] = end;
      });
    }
    const total = Math.max(...free), single = layers * batch;
    const busy = st.map((_, i) => jobs.filter(j => j.stage === i).reduce((a, j) => a + j.end - j.start, 0));
    return { stages: st, jobs, total, single, busy, idle: busy.map(b => total - b), speedup: single / total };
  }
  const even = (layers, n) => Array.from({ length: n - 1 }, (_, i) => (i + 1) * layers / n);
  const PP = { stages, schedule, even };
  root.PP = PP; if (typeof module !== 'undefined') module.exports = PP;
})(globalThis);
