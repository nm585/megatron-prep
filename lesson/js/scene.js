// אחראי: Claude. התנועה המשותפת לסימולטורים בסגנון של צעד 5. סימולטור צעד 5 עצמו נעול ולא משתמש בקובץ הזה.
// כל חלק במצב הבא: {x, y, o}, ואם צריך גם from (נקודת מוצא, ואפשר גם o התחלתי), wait ו-ms (אלפיות שנייה), flat (מהירות קבועה).
window.Scene = {
  still: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  mover(items) {
    let cur, raf = 0;
    const put = a => items.forEach((n, i) => { n.setAttribute('transform', `translate(${a[i].x.toFixed(1)} ${a[i].y.toFixed(1)})`); n.style.opacity = a[i].o; });
    return {
      stop: () => cancelAnimationFrame(raf),
      go(to) {
        cancelAnimationFrame(raf); if (!cur || Scene.still()) return put(cur = to);
        const from = to.map((q, i) => q.from ? { o: q.o, ...q.from } : cur[i]), t0 = performance.now(), len = Math.max(...to.map(q => (q.wait || 0) + (q.ms || 600)));
        const tick = now => { cur = to.map((q, i) => { const u = Math.max(0, Math.min(1, (now - t0 - (q.wait || 0)) / (q.ms || 600))), e = q.flat ? u : u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2, f = from[i]; return { x: f.x + (q.x - f.x) * e, y: f.y + (q.y - f.y) * e, o: f.o + (q.o - f.o) * e }; }); put(cur); if (now - t0 < len) raf = requestAnimationFrame(tick); else put(cur = to); };
        raf = requestAnimationFrame(tick);
      },
    };
  },
  // תיבת GPU שאפשר ללחוץ עליה
  gpu: ({ x, y, w, h, name, key, on, tagY = y + h / 2 }) => `<g class="hit ${on ? 'me' : ''}" data-g="${key}" tabindex="0" role="button" aria-label="${name}" aria-pressed="${!!on}"><rect class="hb" x="${x}" y="${y}" width="${w}" height="${h}" rx="7"/><rect class="tag" x="${x + 6}" y="${tagY - 13}" width="64" height="26" rx="6"/><text class="gt" x="${x + 38}" y="${tagY + 5}">${name}</text></g>`,
  // מחבר לחיצה ומקלדת, ומחזיר את המיקוד אחרי שהציור התחלף
  hits(root, pick) {
    root.querySelectorAll('.hit').forEach(n => { const k = n.dataset.g; n.onclick = () => pick(k); n.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(k); root.querySelector(`[data-g="${k}"]`)?.focus(); } }; });
  },
};
