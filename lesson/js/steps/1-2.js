// יחידות 1 ו-2: העתק של מערך השיעור. לא עורכים עד שנבו מחליט.
{
  const add = (id, title, minutes, unit) => Book.add({ id, part: 'Part 1: Megatron', title, minutes, render(el, api) {
    el.append(api.make('div', 'pending', 'A final decision is still needed'), api.make('div', 'old', CONTENT[unit]));
    if (unit === 'u2') return collectivesSim(el, api);
  } });
  add('intro', 'From home to the research question', 10, 'u1');
  add('traffic', 'The communication of each split', 20, 'u2');
}
