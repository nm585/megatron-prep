// אחראי: Claude. לוגיקה טהורה, בלי DOM. מה כל GPU מחזיק בכל שלב של שלוש פעולות התקשורת, עם מספרים קטנים.
// כל GPU מחזיק רשימת פריטים { label, M, from?, fresh? }. M מטריצה, null = תא שעדיין אין ל-GPU. fresh = התאים שהגיעו עכשיו.
(function (root) {
  'use strict';
  const add = (P, Q) => P.map((r, i) => r.map((v, j) => v + Q[i][j]));
  const same = M => M.map(r => r.slice());
  // send/recv: שלב 1 של ה-pipeline הוא GPU 1 ו-GPU 2, שלב 2 הוא GPU 3 ו-GPU 4. כל אחד שולח לבן הזוג שלו.
  const ACT = [[[1], [2]], [[3], [4]]], GRAD = [[[2], [-1]], [[1], [3]]];
  // all-reduce: לכל GPU סכום חלקי משלו
  const PART = [[[1, 2]], [[3, 4]], [[5, 6]], [[7, 8]]];
  // all-gather: לכל GPU עמודה אחת של מטריצה 2×4
  const FULL = [[1, 2, 3, 4], [5, 6, 7, 8]];
  const cols = keep => FULL.map(r => r.map((v, j) => keep.includes(j) ? v : null));
  function frames(kind) {
    if (kind === 'send') {
      const act = g => ({ label: 'Activations', M: same(ACT[g]) });
      return [
        { pairs: [], items: [[act(0)], [act(1)], [], []] },
        { pairs: [[0, 2], [1, 3]], items: [[act(0)], [act(1)], [{ ...act(0), from: 0, fresh: true }], [{ ...act(1), from: 1, fresh: true }]] },
        { pairs: [[2, 0], [3, 1]], items: [[act(0), { label: 'Gradients', M: same(GRAD[0]), from: 2, fresh: true }], [act(1), { label: 'Gradients', M: same(GRAD[1]), from: 3, fresh: true }], [{ ...act(0), from: 0 }, { label: 'Gradients', M: same(GRAD[0]) }], [{ ...act(1), from: 1 }, { label: 'Gradients', M: same(GRAD[1]) }]] }];
    }
    if (kind !== 'reduce' && kind !== 'gather') throw new RangeError('Unknown operation');
    // קודם זוגות שכנים (1↔2, 3↔4), ואז הזוג השני (1↔3, 2↔4)
    let now = kind === 'reduce' ? PART.map(same) : [0, 1, 2, 3].map(g => cols([g])), have = [0, 1, 2, 3].map(g => [g]);
    const out = [{ pairs: [], items: now.map(M => [{ label: kind === 'reduce' ? 'My partial sum' : 'My piece', M }]) }];
    for (const stride of [1, 2]) {
      const pairs = [0, 1, 2, 3].map(g => [g ^ stride, g]);
      const next = pairs.map(([f, g]) => kind === 'reduce' ? add(now[g], now[f]) : cols([...have[g], ...have[f]]));
      out.push({ pairs, items: pairs.map(([f, g]) => kind === 'reduce'
        ? [{ label: 'I had', M: now[g] }, { label: `Got from GPU ${f + 1}`, M: now[f], from: f, fresh: true }, { label: stride === 2 ? 'Full sum' : 'Sum so far', M: next[g] }]
        : [{ label: stride === 2 ? 'The whole matrix' : 'What I hold now', M: next[g], from: f, fresh: have[f] }]) });
      have = pairs.map(([f, g]) => [...have[g], ...have[f]].sort());
      now = next;
    }
    return out;
  }
  const total = () => PART.reduce(add);
  const Exchange = { frames, total, FULL, PART };
  root.Exchange = Exchange; if (typeof module !== 'undefined') module.exports = Exchange;
})(globalThis);
