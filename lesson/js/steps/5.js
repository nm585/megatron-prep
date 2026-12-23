// אחראי: Codex
(function () {
  const source = new URL('../sims/microbatch.js', document.currentScript.src).href;
  let loading;

  function loadSimulator() {
    if (globalThis.Microbatch) return Promise.resolve(globalThis.Microbatch);
    if (!loading) {
      loading = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = source;
        script.onload = () => resolve(globalThis.Microbatch);
        script.onerror = () => {
          script.remove();
          loading = undefined;
          reject(new Error('Microbatch simulator unavailable'));
        };
        document.head.append(script);
      });
    }
    return loading;
  }

  function showSimulator(sim, api, model) {
    const { make, choice } = api;
    const controls = make('div', 'ctl');
    const facts = make('div', 'facts');
    const chart = make('div', 'share');
    facts.setAttribute('role', 'status');
    sim.replaceChildren(controls, facts, make('h4', '', 'תפוקה יחסית'), chart);

    let batch = model.batches[0];
    let size = model.sizes[0];
    const ltr = value => `<bdi dir="ltr">${value}</bdi>`;
    const options = (values, symbol) => values.map(v => ({ v, t: ltr(`${symbol} = ${v}`) }));
    function draw() {
      const { microbatches, slots, slotTime, throughput } = model.estimate(batch, size);
      facts.innerHTML = `
        <div><b>${ltr(microbatches)}</b><span>מספר ה־<bdi dir="ltr">microbatches</bdi></span></div>
        <div><b>${ltr(slots)}</b><span>מספר המשבצות בצינור</span></div>
        <div><b>${ltr(slotTime.toFixed(2) + '×')}</b><span>משך משבצת, ביחס ל־<bdi dir="ltr">b = 1</bdi></span></div>
        <div><b>${ltr(throughput.toFixed(2) + '×')}</b><span>תפוקה משוערת, ביחס ל־<bdi dir="ltr">b = 1</bdi></span></div>`;

      const points = model.sizes.map(b => ({ b, ...model.estimate(batch, b) }));
      const max = Math.max(...points.map(point => point.throughput));
      chart.innerHTML = points.map(point => `<div>
        <span>${point.b === size ? '<strong>' + ltr(`b = ${point.b}`) + '</strong>' : ltr(`b = ${point.b}`)}</span>
        <p aria-hidden="true"><i style="width:${100 * point.throughput / max}%;background:var(${point.b === size ? '--pp' : '--mut'})"></i></p>
        ${ltr(point.throughput.toFixed(2) + '×')}
      </div>`).join('');
    }

    choice(controls, { legend: 'גודל ה־<bdi dir="ltr">batch</bdi>', value: batch,
      options: options(model.batches, 'B'), onChange(v) { batch = v; draw(); } });
    choice(controls, { legend: 'גודל ה־<bdi dir="ltr">microbatch</bdi>', value: size,
      options: options(model.sizes, 'b'), onChange(v) { size = v; draw(); } });
    draw();
  }

  function showTradeoffs(el, api) {
    const { make, choice } = api;
    const entries = [
      ['p', 'מספר השלבים', 'אפשר לפרוס מודל גדול בין יותר כרטיסים ושרתים.', 'כשמספר ה־<bdi>microbatches</bdi> קבוע, הבועה גדלה.'],
      ['t', 'חלוקת שכבה', 'פחות משקולות נשמרות בכל כרטיס.', 'נדרש <bdi>all-reduce</bdi> בתוך שכבה. מעבר בין שרתים מייקר אותו.'],
      ['d', 'מספר העותקים', 'יותר דוגמאות מעובדות במקביל.', 'בגודל <bdi>batch</bdi> קבוע, יש פחות <bdi>microbatches</bdi> לעותק.'],
      ['m', 'מספר המיקרו־אצוות', 'הבועה קטנה יחסית לזמן העבודה.', 'ב־<bdi>GPipe</bdi> שומרים יותר תוצרי ביניים. ב־<bdi>batch</bdi> קבוע כל קבוצה גם קטנה יותר.'],
      ['b', 'גודל המיקרו־אצווה', 'מכפלות גדולות יכולות לנצל את הכרטיס טוב יותר.', 'יש פחות קבוצות בצינור, ולכן חלק גדול יותר מהזמן עלול להתבזבז בהמתנה.'],
      ['v', 'חתיכות לכל כרטיס', 'ב־<bdi>interleaving</bdi> הבועה קטנה פי <bdi>v</bdi>.', 'יש יותר תקשורת בין כרטיסים, ו־<bdi>m</bdi> צריך להתחלק ב־<bdi>p</bdi>.'],
    ];
    const board = make('section', 'sim', '<h3>טבלת הפשרות</h3><p>בחרו פרמטר. לפני החשיפה, אמרו מה מרוויחים ומה משלמים כשמגדילים אותו.</p>');
    const controls = make('div', 'ctl');
    const prompt = make('p');
    prompt.id = 'tradeoff-prompt';
    const reveal = make('button', '', 'חשיפה');
    reveal.type = 'button';
    reveal.setAttribute('aria-describedby', prompt.id);
    const status = make('p', 'note');
    status.setAttribute('role', 'status');
    const table = make('table', '', `
      <caption>ההשפעה של הגדלת כל פרמטר</caption>
      <thead><tr><th scope="col">פרמטר</th><th scope="col">מה מרוויחים</th><th scope="col">מה משלמים</th></tr></thead>
      <tbody>${entries.map(([symbol, label]) => `<tr><th scope="row">${label} <bdi dir="ltr">(${symbol})</bdi></th><td>טרם נחשף</td><td>טרם נחשף</td></tr>`).join('')}</tbody>`);
    const revealed = new Set();
    let selected = entries[0][0];

    function update() {
      const [, label] = entries.find(([symbol]) => symbol === selected);
      prompt.innerHTML = `מה קורה כשמגדילים את ${label} <bdi dir="ltr">(${selected})</bdi>?`;
      reveal.setAttribute('aria-disabled', String(revealed.has(selected)));
      reveal.textContent = revealed.has(selected) ? 'הפשרה כבר נחשפה' : 'חשיפת הפשרה';
    }

    choice(controls, {
      legend: 'פרמטר לדיון',
      value: selected,
      options: entries.map(([v, label]) => ({ v, t: `${label} <bdi dir="ltr">(${v})</bdi>` })),
      onChange(v) { selected = v; update(); },
    });
    reveal.onclick = () => {
      if (revealed.has(selected)) return;
      const index = entries.findIndex(([symbol]) => selected === symbol);
      const [, label, benefit, cost] = entries[index];
      const cells = table.tBodies[0].rows[index].cells;
      cells[1].innerHTML = benefit;
      cells[2].innerHTML = cost;
      revealed.add(selected);
      status.textContent = `הפשרה עבור ${label} נחשפה. ${revealed.size} מתוך ${entries.length} פשרות גלויות.`;
      update();
    };
    update();
    board.append(controls, prompt, reveal, status, table);
    el.append(board);
  }

  Book.add({
    id: 'microbatch', part: 'חלק 4: בחירות ותוצאות', title: 'גודל ה־microbatch וטבלת הפשרות', minutes: 15, axis: 'pp',
    render(el, api) {
      Talk.read(el, api, {
        src: 'סעיף <bdi dir="ltr">3.4</bdi> במאמר',
        html: '<p>The microbatch size thus affects both the arithmetic intensity of operations as well as the pipeline bubble size (by affecting m).</p>',
        legend: 'שימו לב לשני הגורמים שהבחירה משנה: יעילות החישוב וגודל הבועה.',
      });
      api.html(el, `<h3>נסו גדלים שונים</h3>
        <p>בכל בחירה יש <bdi dir="ltr">8</bdi> שלבים ועותק אחד.
          כשמגדילים את ה־<bdi dir="ltr">microbatch</bdi>, משבצת אחת מתארכת,
          אבל הזמן לכל דוגמה קטן. מספר המשבצות יורד, והמשבצות של הבועה תופסות חלק גדול יותר מהצינור.</p>
        <p class="note">ערכים מוערכים מהגרף באיור <bdi dir="ltr">7</bdi>. משך משבצת הוא ביחידות יחסיות.
          הכפלנו את משך המשבצת במספר המשבצות לפי משוואה <bdi dir="ltr">(1)</bdi>, בלי זמן תקשורת.</p>`);
      const sim = api.make('section', 'sim', '<p role="status">טוען את ההדמיה…</p>');
      el.append(sim);
      loadSimulator().then(model => {
        if (sim.isConnected) showSimulator(sim, api, model);
      }).catch(() => {
        sim.textContent = 'ההדמיה לא נטענה. אפשר להמשיך עם האיורים מהמאמר.';
      });
      api.html(el, `<p class="formula" dir="ltr">m = B / (b · d)<br>T ≈ (m + p − 1) · (t<sub>f</sub>(b) + t<sub>b</sub>(b))</p>
        <figure class="narrow">
          <img src="../assets/figures/fig7.png" alt="איור 7: התפוקה לכרטיס אחד עולה כשמגדילים את המיקרו־אצווה">
          <figcaption>איור <bdi dir="ltr">7</bdi> במאמר · התפוקה לכרטיס אחד</figcaption>
        </figure>
        <figure class="narrow">
          <img src="../assets/figures/fig8.png" alt="איור 8: התפוקה היחסית בשני גדלי אצווה מגיעה לשיא במיקרו־אצווה בגודל 4">
          <figcaption>איור <bdi dir="ltr">8</bdi> במאמר · תפוקה משוערת של הצינור</figcaption>
        </figure>`);
      Talk.discuss(el, api, {
        q: 'למה הגדלת ה־<bdi dir="ltr">microbatch</bdi> מעבר לשיא פוגעת יותר כשה־<bdi dir="ltr">batch</bdi> קטן?',
        a: ['יעילות החישוב', 'הזמן לדוגמה יורד ככל שהמכפלות מנצלות טוב יותר את הכרטיס.'],
        b: ['הבועה', 'נשארים פחות <bdi dir="ltr">microbatches</bdi>, ולכן ההמתנה תופסת חלק גדול יותר מהזמן.'],
      });
      showTradeoffs(el, api);
      Talk.then(el, api, 'נבדוק איך הבחירות האלה נראות בתוצאות האימון שנמדדו במאמר.');
    },
  });
})();
