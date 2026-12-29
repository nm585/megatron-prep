// אחראי: Codex. יש להרכיב פעם אחת לצד ניווט השיעור.
window.presentMode = function (el, api) {
  const { make } = api;
  const step = document.getElementById('step');
  const root = document.documentElement;
  const header = document.getElementById('top');
  const toolbar = make('div', 'present-controls');
  toolbar.setAttribute('role', 'group');
  toolbar.setAttribute('aria-label', 'Presentation mode');
  const toggle = make('button', '', 'Presentation mode');
  const jumps = make('div', 'present-jumps');
  const previous = make('button', '', 'Previous part');
  const next = make('button', '', 'Next part');
  const status = make('p', 'present-status');
  toggle.type = previous.type = next.type = 'button';
  toggle.setAttribute('aria-pressed', 'false');
  status.setAttribute('role', 'status');
  jumps.hidden = true;
  jumps.append(previous, next);
  toolbar.append(toggle, status); // לפי נבו (26.12.2026): בלי כפתורי Previous/Next part בראש העמוד. החצים במקלדת עדיין עוברים בין החלקים
  el.append(toolbar);

  const selector = '.quote, .src, .sim, .discuss';
  let enabled = false;
  let current = null;

  function anchors() {
    return [...step.querySelectorAll(selector)].filter(node => node.getClientRects().length);
  }

  function update() {
    const sections = anchors();
    const index = sections.indexOf(current);
    previous.setAttribute('aria-disabled', String(index <= 0));
    next.setAttribute('aria-disabled', String(index >= sections.length - 1));
  }

  function jump(delta) {
    const sections = anchors();
    const index = sections.indexOf(current);
    const node = sections[index + delta];
    if (!node) return false;
    current = node;
    const top = node.getBoundingClientRect().top + window.scrollY;
    const headerHeight = header?.getBoundingClientRect().height || 0;
    window.scrollTo({ top: Math.max(0, top - headerHeight - 12), behavior: 'instant' });
    const title = node.querySelector('h3, h4, header, .src-head')?.textContent;
    status.textContent = title || (node.matches('.discuss') ? 'Class discussion' : 'Part of the lesson');
    update();
    return true;
  }

  function onKey(event) {
    if (!enabled || !step.getClientRects().length || event.altKey || event.ctrlKey ||
        event.metaKey || event.shiftKey ||
        event.target.closest('input, textarea, select, video, audio, [contenteditable], [role="slider"]')) return;
    const delta = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (delta === undefined || !anchors().length) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    jump(delta);
  }

  function reset() {
    current = null;
    status.textContent = '';
    update();
  }

  previous.onclick = () => jump(-1);
  next.onclick = () => jump(1);
  toggle.onclick = () => {
    enabled = !enabled;
    root.classList.toggle('present-mode', enabled);
    toggle.setAttribute('aria-pressed', String(enabled));
    jumps.hidden = !enabled;
    reset();
    if (enabled) status.textContent = 'Presentation mode: only the quotes from the paper, the simulators and the figures. Use the arrow keys to move between them.';
  };

  window.addEventListener('keydown', onKey, true);
  window.addEventListener('hashchange', reset);
  return () => {
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('hashchange', reset);
    root.classList.remove('present-mode');
    toolbar.remove();
  };
};
