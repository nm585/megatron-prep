// אחראי: Codex. 29.12.2026, Claude לפי נבו: שדה שם אחד, ובלי רשימת תשובות חסרות כשאין שאלות פתוחות
Book.add({
  id: 'submit', title: 'Submit', minutes: 2, gate: 'own', // אחרי Submit יש רק שלבי רשות, אז בלי אישור קריאה
  render(el, api) {
    const { make, store } = api;
    const fields = Book.steps.flatMap(step =>
      (step.answers || []).map(answer => ({ ...answer, step })));
    const readAnswer = field => store.get('ans:' + field.id, '').trim();

    const names = make('fieldset', 'ask', '<legend>Your name</legend>');
    const nameInputs = ['Name'].map((label, index) => {
      const id = 'submit-name-' + index;
      const input = make('input');
      input.id = id;
      input.autocomplete = 'off';
      input.dir = 'auto';
      input.value = store.get(id, '');
      input.oninput = () => store.set(id, input.value);
      const caption = make('label', '', label);
      caption.htmlFor = id;
      names.append(caption, input);
      return input;
    });
    el.append(names, make('p', 'note', fields.length ? 'Your name and answers are saved in this browser. You can copy them and paste them where you submit.' : 'Your name is saved in this browser. You can copy it and paste it where you submit.'));

    const missing = make('section', 'ask');
    const actions = make('div', 'play');
    const status = make('p', 'note');
    status.setAttribute('role', 'status');

    const fallback = make('section', 'ask');
    const manual = make('textarea');
    manual.id = 'submission-text';
    manual.rows = 8;
    manual.dir = 'auto';
    manual.readOnly = true;
    const manualLabel = make('label', '', 'Text to select and copy by hand');
    manualLabel.htmlFor = manual.id;
    fallback.append(manualLabel, manual);
    fallback.hidden = true;

    const button = (parent, text, onClick, cls) => {
      const control = make('button', cls, text);
      control.type = 'button';
      control.onclick = onClick;
      parent.append(control);
      return control;
    };

    function submissionText() {
      const studentNames = nameInputs.map(input => input.value.trim()).filter(Boolean);
      return [
        'Name: ' + studentNames.join(', '),
        ...fields.map(field => field.label + '\n' + (readAnswer(field) || 'Not answered yet')),
      ].join('\n\n');
    }

    function showMissing() {
      const unanswered = fields.filter(field => !readAnswer(field));
      missing.replaceChildren();
      missing.hidden = fields.length === 0;
      if (unanswered.length === 0) {
        missing.append(make('p', '', 'All questions are answered.'));
        return;
      }
      const list = make('ul');
      for (const { step, label } of unanswered) {
        const item = make('li');
        const link = make('a');
        link.href = '#' + step.id;
        link.textContent = step.title;
        item.append(link, ' — ' + label);
        list.append(item);
      }
      missing.append(make('h3', '', 'Missing answers'), list);
    }

    button(actions, 'Copy my submission', async () => {
      const text = submissionText();
      try {
        await navigator.clipboard.writeText(text);
        fallback.hidden = true;
        status.textContent = 'Copied.';
      } catch {
        manual.value = text;
        fallback.hidden = false;
        status.textContent = 'Automatic copy is not available. The text is selected so you can copy it by hand.';
        manual.focus();
        manual.select();
      }
    }, 'main');

    const confirm = make('section', 'ask', `<p>${fields.length ? 'Delete your name and all free-text answers from this browser?' : 'Delete your name from this browser?'}</p>`);
    confirm.hidden = true;
    const confirmActions = make('div', 'play');
    confirm.append(confirmActions);
    const erase = button(actions, fields.length ? 'Delete my name and answers' : 'Delete my name', () => {
      confirm.hidden = false;
      erase.setAttribute('aria-expanded', 'true');
      cancel.focus();
    });
    erase.setAttribute('aria-expanded', 'false');
    confirm.id = 'confirm-erase-submission';
    erase.setAttribute('aria-controls', confirm.id);

    function closeConfirm() {
      confirm.hidden = true;
      erase.setAttribute('aria-expanded', 'false');
      erase.focus();
    }

    const cancel = button(confirmActions, 'Cancel', closeConfirm);
    button(confirmActions, 'Yes, delete', () => {
      for (const input of nameInputs) {
        input.value = '';
        store.set(input.id, '');
      }
      for (const { id } of fields) store.set('ans:' + id, '');
      manual.value = '';
      fallback.hidden = true;
      showMissing();
      status.textContent = fields.length ? 'Name and answers deleted.' : 'Name deleted.';
      closeConfirm();
    });
    showMissing();
    el.append(missing, actions, confirm, status, fallback);
    // לפי נבו (30.12.2026): חלון טיזר בתחתית. משמאל כותרת Optional וקישורים, מימין "שידור" מעמודי הרשות:
    // הסימולטור האמיתי, מוקטן ולא לחיץ, מתקדם לבד צעד אחרי צעד ועובר מעמוד לעמוד. עם תנועה מופחתת הוא עומד על התמונה הראשונה
    const shows = [
      { id: 'block', title: 'Inside one transformer block', run: st => Views.block(st, api) },
      { id: 'tp-examples', title: 'View examples: a transformer block on two GPUs', run: st => Views.block(st, api, { tp: 'att' }) },
    ];
    const tz = make('section', 'teaser', `<div class="tz-side"><p class="opt-tag">Optional</p><p>Two more pages come after this one. Open them when you want.</p><ul>${shows.map(x => `<li><a href="#${x.id}">${x.title}</a></li>`).join('')}</ul></div>
      <div class="tz-win"><div class="tz-bar"><i class="tz-dot"></i><b>Preview</b><span class="tz-name"></span></div><div class="tz-screen" aria-hidden="true"></div><a class="tz-open" href="#block"></a></div>`);
    el.append(tz);
    const screen = tz.querySelector('.tz-screen'), name = tz.querySelector('.tz-name'), openLink = tz.querySelector('.tz-open');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, WIDE = 1100;
    let k = 0, tick = 0, stopSim = null, stage = null;
    const fit = () => { if (!stage) return; const f = screen.clientWidth / WIDE; stage.style.transform = `scale(${f})`; screen.style.height = Math.min(560, Math.ceil(stage.offsetHeight * f)) + 'px'; };
    function show(j) {
      clearInterval(tick); if (typeof stopSim === 'function') stopSim();
      k = j; const x = shows[k];
      stage = make('div', 'tz-stage'); screen.replaceChildren(stage);
      stopSim = x.run(stage);
      stage.querySelectorAll('button, a, input, select, [tabindex]').forEach(n => { n.tabIndex = -1; });
      name.textContent = x.title; openLink.href = '#' + x.id; openLink.textContent = 'Open: ' + x.title;
      fit();
      if (still) return;
      tick = setInterval(() => {
        const nx = [...stage.querySelectorAll('.play button')].find(b => b.textContent === 'Next');
        if (!nx || nx.disabled) return show((k + 1) % shows.length);
        nx.click(); fit();
      }, 3500);
    }
    screen.inert = true; // גם מונחי המילון שמסומנים אחרי הציור לא מקבלים פוקוס
    const ro = new ResizeObserver(fit); ro.observe(screen);
    show(0);
    return () => { clearInterval(tick); ro.disconnect(); if (typeof stopSim === 'function') stopSim(); };
  },
});
