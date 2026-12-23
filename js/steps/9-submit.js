// אחראי: Codex
Book.add({
  id: 'submit', title: 'הגשה', minutes: 2,
  render(el, api) {
    const { make, store } = api;
    const fields = Book.steps.flatMap(step =>
      (step.answers || []).map(answer => ({ ...answer, step })));
    const readAnswer = field => store.get('ans:' + field.id, '').trim();

    const names = make('fieldset', 'ask', '<legend>שמות בני הזוג</legend>');
    const nameInputs = ['שם ראשון', 'שם שני'].map((label, index) => {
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
    el.append(names, make('p', 'note', 'השמות והתשובות נשמרים בדפדפן הזה. אפשר להעתיק אותם ולהדביק במקום ההגשה.'));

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
    const manualLabel = make('label', '', 'טקסט לסימון ולהעתקה ידנית');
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
        'שמות: ' + studentNames.join(', '),
        ...fields.map(field => field.label + '\n' + (readAnswer(field) || 'טרם נענתה')),
      ].join('\n\n');
    }

    function showMissing() {
      const unanswered = fields.filter(field => !readAnswer(field));
      missing.replaceChildren();
      if (unanswered.length === 0) {
        missing.append(make('p', '', fields.length ? 'כל התשובות מולאו.' : 'אין כרגע שאלות עם תשובה חופשית.'));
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
      missing.append(make('h3', '', 'תשובות שחסרות'), list);
    }

    button(actions, 'העתקת ההגשה', async () => {
      const text = submissionText();
      try {
        await navigator.clipboard.writeText(text);
        fallback.hidden = true;
        status.textContent = 'ההגשה הועתקה.';
      } catch {
        manual.value = text;
        fallback.hidden = false;
        status.textContent = 'העתקה אוטומטית לא זמינה. הטקסט מסומן להעתקה ידנית.';
        manual.focus();
        manual.select();
      }
    }, 'main');

    const confirm = make('section', 'ask', '<p>למחוק את שמות בני הזוג ואת כל התשובות החופשיות מהדפדפן הזה?</p>');
    confirm.hidden = true;
    const confirmActions = make('div', 'play');
    confirm.append(confirmActions);
    const erase = button(actions, 'מחיקת שמות ותשובות', () => {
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

    const cancel = button(confirmActions, 'ביטול', closeConfirm);
    button(confirmActions, 'כן, למחוק', () => {
      for (const input of nameInputs) {
        input.value = '';
        store.set(input.id, '');
      }
      for (const { id } of fields) store.set('ans:' + id, '');
      manual.value = '';
      fallback.hidden = true;
      showMissing();
      status.textContent = 'השמות והתשובות נמחקו.';
      closeConfirm();
    });
    showMissing();
    el.append(missing, actions, confirm, status, fallback);
  },
});
