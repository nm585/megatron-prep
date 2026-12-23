// יחידות 1 ו-2: העתק של מערך השיעור. לא עורכים עד שנבו מחליט.
{
  const add = (id, title, minutes, unit) => Book.add({ id, part: 'חלק 1: Megatron', title, minutes, render(el, api) {
    el.append(api.make('div', 'pending', 'נדרש עוד לקבל החלטה סופית'), api.make('div', 'old', CONTENT[unit]));
  } });
  add('intro', 'מהבית לשאלת המחקר', 10, 'u1');
  add('traffic', 'התקשורת של כל חלוקה', 20, 'u2');
}
