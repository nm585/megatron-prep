// אחראי: Claude. לפי נבו (30.12.2026): שלב רשות בסוף ההכנה, אחרי בלוק הטרנספורמר. כאן הסימולטורים של (b) attention ו-(a) ה-MLP על שני GPUs, שהיו בעמוד tp-try.
Book.add({
  id: 'tp-examples', title: 'View examples: a transformer block on two GPUs', minutes: 0, optional: 7, axis: 'tp', gate: 'own',
  render(el, api) {
    el.prepend(api.make('p', 'opt-tag', 'Optional')); // כותרת אדומה ומודגשת מעל כותרת השלב, כמו שמרצה מסמן חומר רשות
    api.html(el, '<p>These examples belong to the page <a href="#tp-try">A transformer block with tensor parallelism</a>. They run Figure 5 of the paper on two GPUs, one step at a time.</p>');
    return Views.tpSims(el, api);
  },
});
