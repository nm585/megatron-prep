// אחראי: Codex. הטקסט ממערך השיעור כבר כאן; צריך להוסיף הדמיות לפי COORDINATION.md.
Book.add({
  id: 'results', part: 'חלק 4: בחירות ותוצאות', title: 'התוצאות וסיכום', minutes: 15,
  render(el, api) { el.append(api.make('div', 'old', CONTENT.u6)); },
});
