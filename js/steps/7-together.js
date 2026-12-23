// אחראי: Codex
Book.add({
  id: 'together', title: 'שלוש הדרכים יחד', minutes: 4,
  render(el, api) {
    const { make, html, choice } = api;
    const number = value => `<bdi dir="ltr">${value}</bdi>`;
    const range = (first, last) => number(first === last ? first : `${first}–${last}`);
    const sim = make('section', 'sim cluster', `
      <h3>בנו אשכול ובחרו כרטיס</h3>
      <p>שנו את החלוקה ובחרו <bdi dir="ltr">GPU</bdi> כדי לראות אילו שכבות ודוגמאות הוא מעבד.</p>
    `);
    const controls = make('div', 'ctl');
    const grid = make('div', 'cluster-grid');
    grid.dir = 'ltr';
    const facts = make('p', 'cluster-facts');
    const details = make('p', 'cluster-details');
    facts.setAttribute('role', 'status');
    details.setAttribute('role', 'status');
    sim.append(controls, grid, facts, details);
    el.append(sim);

    const { stages, shards, replicas } = Cluster.build();
    const config = { stages, shards, replicas };
    let selectedId = 1;

    function draw() {
      const model = Cluster.build(config);
      selectedId = Math.min(selectedId, model.gpuCount);
      facts.innerHTML = `בסך הכול ${number(model.gpuCount)} כרטיסי <bdi dir="ltr">GPU</bdi>.
        כל כרטיס מחזיק ${number(`1/${1 / model.modelFraction}`)} מהמודל בהדמיה.`;
      grid.replaceChildren();

      let selectedButton;
      model.copies.forEach((copy, i) => {
        const replica = make('section', 'cluster-copy', `<h4>עותק ${number(i + 1)} · דוגמאות ${range(copy.firstExample, copy.lastExample)}</h4>`);
        copy.stages.forEach((stage, j) => {
          const group = make('div', 'cluster-stage', `<p>שלב ${number(j + 1)} · שכבות ${range(stage.firstLayer, stage.lastLayer)}</p>`);
          const cards = make('div', 'cluster-gpus');
          stage.gpus.forEach(gpu => {
            const button = make('button', 'cluster-gpu', number(`GPU ${gpu.id}`));
            button.type = 'button';
            button.setAttribute('aria-pressed', 'false');
            function select() {
              selectedButton?.setAttribute('aria-pressed', 'false');
              button.setAttribute('aria-pressed', 'true');
              selectedButton = button;
              selectedId = gpu.id;
              const shard = model.shards === 1
                ? 'מחזיק את כל המשקולות בכל אחת מהשכבות האלה'
                : `מחזיק את חלק ${number(gpu.shard)} מתוך ${number(model.shards)} בכל אחת מהשכבות האלה`;
              details.innerHTML = `הכרטיס ${number(`GPU ${gpu.id}`)} עובד על שכבות
                ${range(stage.firstLayer, stage.lastLayer)} מתוך ${number(model.layers)},
                ${shard}, ומעבד את דוגמאות ${range(copy.firstExample, copy.lastExample)}.`;
            }
            button.onclick = select;
            if (gpu.id === selectedId) select();
            cards.append(button);
          });
          group.append(cards);
          replica.append(group);
        });
        grid.append(replica);
      });
    }

    const legends = {
      stages: 'מספר שלבים (<bdi dir="ltr">PP</bdi>)',
      shards: 'כרטיסים בכל שלב (<bdi dir="ltr">TP</bdi>)',
      replicas: 'מספר עותקים (<bdi dir="ltr">DP</bdi>)',
    };
    for (const key of Object.keys(config)) {
      choice(controls, {
        legend: legends[key], value: config[key],
        options: Cluster.options[key].map(v => ({ v, t: number(v) })),
        onChange(v) { config[key] = v; draw(); },
      });
    }
    draw();

    html(el, `
      <figure class="cluster-figure">
        <img src="assets/figures/fig2.png" alt="תרשים מהמאמר שמראה כיצד מחלקים את השכבות בין שלבים, ואת המשקולות בתוך כל שלב בין כרטיסים">
        <figcaption class="note">איור <bdi dir="ltr">2</bdi> מתוך המאמר של <bdi dir="ltr">Narayanan et al. (SC ’21)</bdi>.</figcaption>
      </figure>
      <table class="cluster-table">
        <caption>מה מחלקים בכל שיטה?</caption>
        <thead><tr><th scope="col">שיטה</th><th scope="col">מה מחולק</th><th scope="col">מה משותף</th></tr></thead>
        <tbody>
          <tr><th scope="row"><bdi dir="ltr">DP</bdi></th><td>הדוגמאות בין עותקים</td><td>אותו מודל בכל עותק</td></tr>
          <tr><th scope="row"><bdi dir="ltr">PP</bdi></th><td>שכבות בין שלבים</td><td>אותן דוגמאות עוברות בכל שלב בעותק</td></tr>
          <tr><th scope="row"><bdi dir="ltr">TP</bdi></th><td>משקולות בתוך שכבה</td><td>אותן שכבות ואותן דוגמאות בכרטיסי השלב</td></tr>
        </tbody>
      </table>
    `);
  },
});
