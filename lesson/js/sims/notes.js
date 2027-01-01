// הערות המציגים (לפי נבו, 1.1.2027): לוגיקה טהורה לגרסת המציגים, lesson/presenters.html.
// כל צעד שומר { html, rev }. rev עולה בכל עריכה. במיזוג גובר rev הגבוה, ובתיקו גוברת הגרסה המשותפת.
(function (root) {
  const Notes = {
    empty: () => ({ v: 1, notes: {} }),
    // ממזג שני מצבים. לכל צעד נשאר הערך עם ה-rev הגבוה יותר. בתיקו: b (הגרסה המשותפת)
    merge(a, b) {
      const out = Notes.empty(), A = (a && a.notes) || {}, B = (b && b.notes) || {};
      for (const id of new Set([...Object.keys(A), ...Object.keys(B)])) {
        const x = A[id], y = B[id];
        out.notes[id] = !x ? y : !y ? x : (x.rev > y.rev ? x : y);
      }
      return out;
    },
    // עריכה מקומית: rev אחד מעל הגבוה שראינו
    edit(state, id, html) {
      const old = state.notes[id];
      return { ...state, notes: { ...state.notes, [id]: { html, rev: (old ? old.rev : 0) + 1 } } };
    },
    // האם b מכיל משהו חדש מ-a
    newer(a, b) { return Object.keys((b && b.notes) || {}).some(id => !a.notes[id] || b.notes[id].rev > a.notes[id].rev); },
  };
  root.Notes = Notes;
  if (typeof module !== 'undefined') module.exports = Notes;
})(globalThis);
