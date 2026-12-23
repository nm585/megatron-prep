// אחראי: Codex
Book.add({
  id: 'submit', title: 'Submit', minutes: 2,
  render(el, api) {
    const { make, store } = api;
    const fields = Book.steps.flatMap(step =>
      (step.answers || []).map(answer => ({ ...answer, step })));
    const readAnswer = field => store.get('ans:' + field.id, '').trim();

    const names = make('fieldset', 'ask', '<legend>Your names</legend>');
    const nameInputs = ['First student', 'Second student'].map((label, index) => {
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
    el.append(names, make('p', 'note', 'Your names and answers are saved in this browser. You can copy them and paste them where you submit.'));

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
        'Names: ' + studentNames.join(', '),
        ...fields.map(field => field.label + '\n' + (readAnswer(field) || 'Not answered yet')),
      ].join('\n\n');
    }

    function showMissing() {
      const unanswered = fields.filter(field => !readAnswer(field));
      missing.replaceChildren();
      if (unanswered.length === 0) {
        missing.append(make('p', '', fields.length ? 'All questions are answered.' : 'There are no free-text questions right now.'));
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

    const confirm = make('section', 'ask', '<p>Delete both names and all free-text answers from this browser?</p>');
    confirm.hidden = true;
    const confirmActions = make('div', 'play');
    confirm.append(confirmActions);
    const erase = button(actions, 'Delete names and answers', () => {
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
      status.textContent = 'Names and answers deleted.';
      closeConfirm();
    });
    showMissing();
    el.append(missing, actions, confirm, status, fallback);
  },
});
