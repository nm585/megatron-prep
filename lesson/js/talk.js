// אחראי: Claude. סדר השיעור לפי הדגשים של חן: קוראים מהמאמר, מדגימים, דנים, וממשיכים את הסיפור.
window.Talk = {
  read(el, api, q) { el.append(api.make('p', 'read', 'Read the paper together')); api.quote(el, q); },
  // שאלה פתוחה לכיתה. הכיוונים מוסתרים עד שפותחים אותם.
  discuss(el, api, { q, a, b }) {
    const side = ([h, t]) => `<div><h4>${h}</h4><p>${t}</p></div>`;
    el.append(api.make('section', 'discuss', `<b>Class discussion</b><p>${q}</p><details><summary>Directions for the discussion</summary><div class="sides">${side(a)}${side(b)}</div></details>`));
  },
  then(el, api, text) { el.append(api.make('p', 'then', `<b>Next:</b> ${text}`)); },
  // למציגים: רשימת משפטים קצרים. סגור, ומוסתר במצב הקרנה
  notes(el, api, items) { el.append(api.make('details', 'notes', `<summary>For presenters: what to say</summary><ul>${items.map(x => `<li>${x}</li>`).join('')}</ul>`)); },
  // תוכן רשות בתוך צעד ליבה: סגור, ולא נספר בזמן
  more(el, api, title, html) { el.append(api.make('details', 'more', `<summary>Optional: ${title}</summary>${html}`)); },
};
