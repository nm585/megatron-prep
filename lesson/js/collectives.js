// אחראי: Codex. מרכיבים את ההדמיה באמצעות collectivesSim(el, api).
window.collectivesSim = function (el, api) {
  const { make, choice } = api;
  const sim = make('section', 'sim', '<h3>מה עובר בין הכרטיסים?</h3>');
  const controls = make('div', 'ctl');
  const steps = make('div', 'play');
  const previous = make('button', '', 'השלב הקודם');
  const next = make('button', '', 'השלב הבא');
  previous.type = next.type = 'button';
  steps.append(previous, next);
  const stage = make('div');
  stage.setAttribute('role', 'status');
  sim.append(controls, steps, stage);
  el.append(sim);

  const descriptions = {
    send: [
      'לשני הכרטיסים בשלב הראשון יש ערכים מוכנים לשליחה.',
      'כל כרטיס בשלב הבא קיבל ערך מהכרטיס המקביל בשלב הראשון. הנתונים אצל השולחים עדיין שם.',
    ],
    reduce: [
      'כל כרטיס מתחיל עם ערך חלקי משלו. הערכים יכולים להיות פלטים חלקיים בתוך שכבה או גרדיאנטים של עותקי מודל.',
      'כל זוג מחליף ערכים ומחשב סכום חלקי משותף.',
      'הזוגות מחליפים סכומים חלקיים. עכשיו כל כרטיס מחזיק את הסכום של ארבעת הערכים.',
    ],
    gather: [
      'כל כרטיס מחזיק איבר אחד מהטנזור.',
      'הכרטיסים בזוג מחליפים איברים. לכל כרטיס יש את שני האיברים של הזוג.',
      'הזוגות מחליפים את האיברים שאספו. כל כרטיס מחזיק עכשיו את הטנזור השלם, בסדר המקורי.',
    ],
  };
  const modes = [
    { v: 'send', t: '<bdi dir="ltr">send/recv</bdi>' },
    { v: 'reduce', t: '<bdi dir="ltr">all-reduce</bdi>' },
    { v: 'gather', t: '<bdi dir="ltr">all-gather</bdi>' },
  ];
  const gpu = i => `GPU ${i + 1}`;
  let mode = modes[0].v;
  let frame = 0;
  let states = Collectives.frames(mode);

  function draw() {
    const { values, transfers } = states[frame];
    const boxes = values.map((items, i) => `<li>
      הכרטיס <bdi dir="ltr">${gpu(i)}</bdi> מחזיק <bdi dir="ltr">[${items.join(', ')}]</bdi>
      ${mode === 'send' ? (i < 2 ? 'בשלב הראשון' : 'בשלב הבא') : ''}
    </li>`).join('');
    const arrows = transfers.map(([from, to]) => `<li><bdi dir="ltr">${gpu(from)} → ${gpu(to)}</bdi></li>`).join('');
    stage.innerHTML = `
      <p>שלב <bdi dir="ltr">${frame + 1}/${states.length}</bdi> · ${descriptions[mode][frame]}</p>
      ${arrows ? '<h4>העברות בשלב הזה</h4><ul>' + arrows + '</ul>' : ''}
      <h4>מה מחזיק כל כרטיס</h4><ul>${boxes}</ul>`;
    previous.setAttribute('aria-disabled', String(frame === 0));
    next.setAttribute('aria-disabled', String(frame === states.length - 1));
  }

  choice(controls, {
    legend: 'פעולת תקשורת', options: modes, value: mode,
    onChange(value) { mode = value; states = Collectives.frames(mode); frame = 0; draw(); },
  });
  previous.onclick = () => { if (frame > 0) { frame--; draw(); } };
  next.onclick = () => { if (frame < states.length - 1) { frame++; draw(); } };
  draw();
  return () => sim.remove();
};
