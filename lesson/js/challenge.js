// אחראי: Codex. מרכיבים את האתגר באמצעות challengeSim(el, api).
window.challengeSim = function (el, api) {
  const { make, choice } = api;
  const { scenario, options } = Challenge;
  const ltr = value => `<bdi dir="ltr">${value}</bdi>`;
  const sim = make('section', 'sim', `
    <h3>האתגר: בנו תצורה ל־${ltr(scenario.gpus)} כרטיסים</h3>
    <p>בכל שרת יש ${ltr(scenario.perServer)} כרטיסים, וכל עותק של המודל צריך לפחות ${ltr(scenario.perModel)}.
      בחרו שלבים, כרטיסים בכל שלב ועותקים. נסו להשתמש בכל הכרטיסים.</p>`);
  const controls = make('div', 'ctl');
  const feedback = make('div');
  feedback.setAttribute('role', 'status');
  sim.append(controls, feedback);
  el.append(sim);

  const config = { p: 4, t: 4, d: 4 };
  const legends = {
    p: 'מספר שלבים <bdi dir="ltr">(p)</bdi>',
    t: 'כרטיסים בכל שלב <bdi dir="ltr">(t)</bdi>',
    d: 'מספר עותקים <bdi dir="ltr">(d)</bdi>',
  };

  function draw() {
    const { p, t, d } = config;
    const result = Challenge.assess(config);
    const allocation = result.match ? 'כל הכרטיסים בשימוש.' :
      result.used > scenario.gpus ? 'אין מספיק כרטיסים לתצורה הזאת.' : 'נשארו כרטיסים פנויים.';
    const model = result.fits ? 'המודל נכנס לפי מגבלת התרגיל.' : 'בכל עותק חסר זיכרון לפי מגבלת התרגיל.';
    const placement = result.crossesServers ? 'קבוצת <bdi dir="ltr">TP</bdi> חייבת לחצות שרת.' :
      'אפשר לשבץ כל קבוצת <bdi dir="ltr">TP</bdi> בשרת אחד.';
    const counts = result.totals
      ? `<p>לפי ספירת ההדמיה: ${ltr(result.totals.tp)} פעולות <bdi dir="ltr">TP</bdi> ו־${ltr(result.totals.pp)}
          העברות <bdi dir="ltr">PP</bdi> לעותק, ו־${ltr(result.totals.dp)} סבבי <bdi dir="ltr">DP</bdi> לאצווה.</p>`
      : '<p>הקטינו את ההקצאה כדי לראות את ספירת פעולות התקשורת.</p>';
    feedback.innerHTML = `
      <ul>
        <li>כרטיסים בשימוש: ${ltr(`${p} × ${t} × ${d} = ${result.used}`)}. ${allocation}</li>
        <li>כרטיסים לעותק: ${ltr(p * t)}. ${model}</li>
        <li>${placement}</li>
        <li>יחס זמן הבועה לזמן החישוב, עם ${ltr(result.microbatches)} מיקרו־אצוות לעותק:
          ${ltr(`(p − 1) / m = ${result.bubble}`)}.</li>
      </ul>${counts}`;
  }

  for (const key of Object.keys(config)) {
    choice(controls, {
      legend: legends[key],
      options: options[key].map(v => ({ v, t: ltr(`${key} = ${v}`) })),
      value: config[key],
      onChange(v) { config[key] = v; draw(); },
    });
  }
  draw();
  Talk.discuss(sim, api, {
    q: 'איזו תצורה אחרת משתמשת גם היא בכל הכרטיסים? מה משתנה בבועה ובמיקום התקשורת?',
    a: ['מיקום התקשורת', 'השוו מה קורה כשקבוצות החלוקה בתוך השכבה נשארות בתוך שרת אחד.'],
    b: ['אורך הצינור', 'בדקו אם הקטנת מספר השלבים עדיין משאירה מספיק זיכרון לכל עותק.'],
  });
  return () => sim.remove();
};
