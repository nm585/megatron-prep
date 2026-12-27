// אחראי: Claude. לוגיקה טהורה לשקפים הנסתרים אחרי צעד 15: איפה יושב כל GPU, עם מי הוא מדבר, וכמה נתונים עוברים בין השרתים.
// 16 GPUs בשני שרתים של 8, כמו במאמר. הסדר: TP הכי פנימי, אחריו PP ואחריו DP. הנתונים לפי Traffic.plan (§3.2 ו-§3.3).
(function (root) {
  'use strict';
  const T = root.Traffic || (typeof require !== 'undefined' ? require('./traffic.js') : null);
  const N = 16, PER = 8, BATCH = 64; // b′ = B/b: מספר ה-microbatches בכל ה-batch
  const id = ({ t, p }, k, s, r) => r + t * (s + p * k);
  const server = g => Math.floor(g / PER);
  function where({ t, p }, g) { return { r: g % t, s: Math.floor(g / t) % p, k: Math.floor(g / (t * p)) }; }
  function groups(cfg, g) {
    const { t, p, d } = cfg, { r, s, k } = where(cfg, g), range = n => Array.from({ length: n }, (_, i) => i);
    return {
      tp: t > 1 ? range(t).map(i => id(cfg, k, s, i)) : [],
      prev: s > 0 ? id(cfg, k, s - 1, r) : null,
      next: s < p - 1 ? id(cfg, k, s + 1, r) : null,
      dp: d > 1 ? range(d).map(i => id(cfg, i, s, r)) : [],
    };
  }
  const crosses = list => new Set(list.map(server)).size > 1;
  // מה GPU אחד שולח ומקבל ב-batch אחד: בתוך השרת (קישורים מהירים) ובין השרתים
  function follow(cfg, g) {
    const { t, p, d } = cfg, m = BATCH / d, plan = T.plan({ t, p, d, m }), gr = groups(cfg, g), add = { inside: 0, between: 0, times: 0, betweenTimes: 0 };
    const put = (row, out) => { add[out ? 'between' : 'inside'] += row.total; add.times += row.times; if (out) add.betweenTimes += row.times; };
    if (gr.tp.length) put(plan.tp, crosses(gr.tp));
    for (const n of [gr.prev, gr.next]) if (n !== null) put(plan.pp, server(n) !== server(g));
    if (gr.dp.length) put(plan.dp, crosses(gr.dp));
    return { ...add, m, bubble: (p - 1) / m, share: t * p, groups: gr, plan };
  }
  function check({ t, p, d }) { return [t, p, d].every(x => Number.isInteger(x) && x >= 1) && t * p * d === N; }
  const Pairs = { N, PER, BATCH, id, server, where, groups, crosses, follow, check };
  root.Pairs = Pairs; if (typeof module !== 'undefined') module.exports = Pairs;
})(globalThis);
