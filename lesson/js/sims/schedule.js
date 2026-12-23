// אחראי: Claude. לוגיקה טהורה: תזמוני GPipe, 1F1B ו-interleaved 1F1B, כמו בפיגרים 3 ו-4 במאמר.
// זמן התקשורת לא נכלל, כמו בנוסחאות של המאמר.
(function (root) {
  'use strict';
  // סדר הפעולות על GPU i. כל פעולה: [סוג, microbatch, chunk]
  function order(kind, p, m, v, i) {
    const seq = [];
    if (kind === 'gpipe') { for (const t of ['F', 'B']) for (let k = 0; k < m; k++) seq.push([t, k, 0]); return seq; }
    const N = m * v, at = k => { const g = Math.floor(k / (p * v)), r = k % (p * v); return [g * p + r % p, Math.floor(r / p)]; };
    let warm = v === 1 ? p - i - 1 : m === p ? N : (p - i - 1) * 2 + (v - 1) * p; warm = Math.min(warm, N);
    let a = 0, b = 0;
    const F = () => { const [k, c] = at(a++); seq.push(['F', k, c]); }, B = () => { const [k, c] = at(b++); seq.push(['B', k, v - 1 - c]); };
    while (a < warm) F();
    while (a < N) { F(); B(); }
    while (b < N) B();
    return seq;
  }
  // kind: 'gpipe' | '1f1b'. v > 1 הוא interleaving, ואז m חייב להיות כפולה של p.
  function run({ kind, p, m, v = 1, tf = 1, tb = 2 }) {
    if (v > 1 && m % p) throw new Error('m must be a multiple of p');
    const q = Array.from({ length: p }, (_, i) => order(kind, p, m, v, i)), pos = Array(p).fill(0), free = Array(p).fill(0), end = {}, jobs = [], sends = [];
    const key = (t, k, c, i) => t + k + ',' + c + ',' + i;
    for (let go = true; go;) {
      go = false;
      for (let i = 0; i < p; i++) while (pos[i] < q[i].length) {
        const [t, k, c] = q[i][pos[i]];
        // [סוג, chunk, GPU] שממנו מגיע הקלט
        const from = t === 'F' ? (i > 0 ? ['F', c, i - 1] : c > 0 ? ['F', c - 1, p - 1] : null)
          : i < p - 1 ? ['B', c, i + 1] : c < v - 1 ? ['B', c + 1, 0] : ['F', c, i];
        const need = from && key(from[0], k, from[1], from[2]);
        if (need && !(need in end)) break;
        const ready = need ? end[need] : 0, start = Math.max(free[i], ready), stop = start + (t === 'F' ? tf : tb) / v;
        if (from && from[2] !== i) sends.push({ type: t, micro: k, from: from[2], to: i, time: ready });
        end[key(t, k, c, i)] = free[i] = stop; jobs.push({ type: t, micro: k, chunk: c, gpu: i, start, end: stop }); pos[i]++; go = true;
      }
    }
    if (pos.some((x, i) => x < q[i].length)) throw new Error('deadlock');
    const total = Math.max(...free), work = m * (tf + tb);
    const stash = Array.from({ length: p }, (_, i) => {
      const ev = jobs.filter(j => j.gpu === i).map(j => j.type === 'F' ? [j.start, 1 / v] : [j.end, -1 / v]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      let x = 0; return ev.map(([t, d]) => [t, x = +(x + d).toFixed(6)]);
    });
    return { kind, p, m, v, tf, tb, jobs, sends: sends.sort((a, b) => a.time - b.time), total, work, bubble: (total - work) / work, stash, peak: stash.map(s => Math.max(...s.map(e => e[1]))) };
  }
  // כמה microbatches שמורים ב-GPU ברגע t (במקרה של chunks: ביחידות של שלב מלא)
  const stashAt = (s, i, t) => { let x = 0; for (const [a, b] of s.stash[i]) { if (a > t) break; x = b; } return x; };
  // אילו שכבות יושבות על כל GPU
  const layers = (L, p, v) => Array.from({ length: L }, (_, l) => Math.floor(l / (L / (p * v))) % p);
  const Schedule = { run, stashAt, layers };
  root.Schedule = Schedule; if (typeof module !== 'undefined') module.exports = Schedule;
})(globalThis);
