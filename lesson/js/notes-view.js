// גרסת המציגים (לפי נבו, 1.1.2027): תיבת הערות לבנה בראש כל צעד, משותפת לכל המציגים בכל המכשירים.
// ההערות נשמרות בשירות JSON חיצוני (jsonblob.com) בלי חשבון, ועותק בזיכרון המקומי של הדפדפן.
// רק בדף lesson/presenters.html. אתר הכיתה ואתר הבית לא משתנים ולא שולחים בקשות רשת.
window.presenterNotes = function (api, opts) {
  let url = opts.url;
  'use strict';
  const { make } = api;
  const LOCAL = 'megatron-presenters:notes';
  const RED = 'rgb(200, 0, 0)';
  const step = document.getElementById('step');
  let state = load();
  let pending = (() => { try { return JSON.parse(localStorage.getItem(LOCAL + ':pending')) || {}; } catch { return {}; } })(); // צעד -> html שעוד לא נשמר במשותף
  let box = null, stat = null, at = null, timer = 0, busy = false, lastError = '';

  function load() { try { return JSON.parse(localStorage.getItem(LOCAL)) || Notes.empty(); } catch { return Notes.empty(); } }
  function keep() { try { localStorage.setItem(LOCAL, JSON.stringify(state)); localStorage.setItem(LOCAL + ':pending', JSON.stringify(pending)); } catch { /* אין אחסון */ } }

  // ניקוי: רק טקסט, שורות, הדגשה ואדום. כל השאר (סקריפטים, קישורים, צבעים אחרים) נזרק
  const KEEP = { DIV: 'div', P: 'div', BR: 'br', B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', UL: 'ul', OL: 'ol', LI: 'li' };
  function isRed(n) {
    const c = (n.getAttribute('color') || n.style?.color || '').replace(/\s/g, '').toLowerCase();
    if (!c) return null;
    if (n.classList?.contains('red')) return true;
    const probe = make('span'); probe.style.color = c; document.body.append(probe);
    const rgb = getComputedStyle(probe).color.match(/\d+/g).map(Number); probe.remove();
    return rgb[0] > 150 && rgb[1] < 90 && rgb[2] < 90;
  }
  function clean(html) {
    const t = document.createElement('template'); t.innerHTML = html;
    const walk = (from, into) => {
      for (const n of from.childNodes) {
        if (n.nodeType === 3) { into.append(document.createTextNode(n.nodeValue)); continue; }
        if (n.nodeType !== 1) continue;
        const tag = KEEP[n.tagName];
        const red = n.classList.contains('red') || isRed(n) === true;
        let el = tag ? document.createElement(tag) : null;
        if (red) { const s = document.createElement('span'); s.className = 'red'; if (el) { el.append(s); into.append(el); walk(n, s); } else { into.append(s); walk(n, s); } continue; }
        if (el) { into.append(el); if (tag !== 'br') walk(n, el); } else walk(n, into);
      }
    };
    const out = document.createElement('div'); walk(t.content, out);
    return out.innerHTML.trim().replace(/^(<br>|<div><br><\/div>)+$/, '');
  }

  function show(text, kind) { if (stat) { stat.textContent = text; stat.dataset.kind = kind || ''; } }

  async function fetchShared() {
    if (!url) throw new Error('not set up');
    const r = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    return j && j.notes ? j : Notes.empty();
  }

  // שמירה: קוראים את הגרסה המשותפת, מחילים עליה את העריכות שלנו, וכותבים
  async function push() {
    if (busy || !url) return; busy = true;
    const mine = pending; pending = {};
    try {
      let shared = await fetchShared();
      state = Notes.merge(state, shared);
      for (const [id, html] of Object.entries(mine)) state = Notes.edit(state, id, html);
      const r = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(state) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      lastError = ''; keep();
      show('Saved for all presenters', 'ok');
    } catch (e) {
      pending = { ...mine, ...pending }; lastError = String(e.message || e);
      keep();
      show('Not saved for everyone yet (no connection). It is kept on this device and will be sent again.', 'bad');
    } finally { busy = false; if (Object.keys(pending).length) schedule(3000); }
  }
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(push, ms); }

  // משיכה: כל כמה שניות, כשהדף גלוי. לא דורסים תיבה שעורכים בה עכשיו
  async function pull() {
    if (!url || document.hidden || busy || Object.keys(pending).length) return;
    try {
      const shared = await fetchShared();
      if (!Notes.newer(state, shared)) { if (stat && stat.dataset.kind !== 'ok') show('Saved for all presenters', 'ok'); return; }
      state = Notes.merge(state, shared); keep();
      if (box && at && document.activeElement !== box) paint();
    } catch { if (!lastError) show('Cannot reach the shared notes now. Notes are kept on this device.', 'bad'); }
  }

  function paint() { const n = state.notes[at]; box.innerHTML = n ? clean(n.html) : ''; }

  // סימון באדום: צובעים את הבחירה, או מחזירים אותה לצבע רגיל
  function color(red) {
    const sel = getSelection();
    if (!box || !sel.rangeCount || !box.contains(sel.anchorNode) || sel.isCollapsed) { show('Select text inside the notes first.', ''); return; }
    document.execCommand('styleWithCSS', false, true);
    document.execCommand('foreColor', false, red ? RED : '#1d1b2e');
    changed();
  }
  function changed() {
    pending[at] = clean(box.innerHTML);
    state = { ...state, notes: { ...state.notes, [at]: { html: pending[at], rev: state.notes[at]?.rev || 0 } } }; keep(); // ה-rev עולה רק בשמירה המשותפת
    show(url ? 'Saving…' : 'Saved on this device only. Shared notes are not turned on yet.', url ? '' : 'bad');
    schedule(700);
  }

  function mount() {
    const id = location.hash.slice(1);
    if (!id || !step.querySelector('h2')) return;
    at = id;
    const wrap = make('section', 'pnotes');
    wrap.setAttribute('aria-label', 'Presenter notes');
    const head = make('div', 'pn-head', '<b>Presenter notes</b>');
    const tools = make('div', 'pn-tools');
    const red = make('button', 'pn-red', 'Red'), plain = make('button', '', 'Not red');
    red.type = plain.type = 'button';
    red.title = 'Make the selected text red (Ctrl+Shift+R)'; plain.title = 'Remove the red from the selected text';
    // לא מאבדים את הבחירה בלחיצה על הכפתור
    [red, plain].forEach(b => b.addEventListener('mousedown', e => e.preventDefault()));
    red.onclick = () => color(true); plain.onclick = () => color(false);
    tools.append(red, plain); head.append(tools);
    box = make('div', 'pn-box');
    box.contentEditable = 'true'; box.tabIndex = 0; box.dir = 'auto';
    box.setAttribute('role', 'textbox'); box.setAttribute('aria-multiline', 'true'); box.setAttribute('aria-label', 'Presenter notes for this step');
    box.dataset.placeholder = 'Write notes here. All the presenters see them.';
    box.addEventListener('input', changed);
    box.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'r') { e.preventDefault(); color(true); }
      e.stopPropagation();
    });
    box.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); });
    box.addEventListener('blur', () => { if (Object.keys(pending).length) schedule(0); else if (box.innerHTML !== clean(state.notes[at]?.html || '')) paint(); });
    stat = make('p', 'pn-status'); stat.setAttribute('role', 'status');
    wrap.append(head, box, stat);
    const after = step.querySelector(':scope > .gloss') || step.querySelector(':scope > h2');
    after.after(wrap);
    paint();
    if (!url) show('Saved on this device only. Shared notes are not turned on yet: they need one setup step.', 'bad');
    else show(lastError ? 'Notes are kept on this device. Trying to reach the shared notes…' : 'Loading the shared notes…', '');
    pull();
  }

  // הקמה חד-פעמית: בלי מזהה, הדף עם ?setup-notes יוצר blob ריק ומציג את המזהה. בלי מזהה אין סנכרון
  if (/BLOB_ID$/.test(url)) {
    const base = url.replace(/\/BLOB_ID$/, '');
    url = null;
    if (location.search.includes('setup-notes')) {
      fetch(base, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(Notes.empty()) })
        .then(async r => {
          const id = (r.headers.get('Location') || '').split('/').pop();
          const back = id ? await fetch(base + '/' + id, { headers: { Accept: 'application/json' } }).then(x => x.status).catch(() => 'failed') : 'no id';
          const p = make('p', 'pn-setup', `Shared notes: it works. Send this code to Claude: NOTES-ID ${id} (create ${r.status}, read ${back})`);
          p.style.cssText = 'font:600 20px/1.5 Rubik,Arial,sans-serif;background:#e6f4ea;color:#14532d;padding:16px;margin:0';
          document.body.prepend(p);
        })
        .catch(e => { const p = make('p', 'pn-setup', 'Shared notes: this browser cannot reach the notes service (' + e.message + '). Tell Claude.'); p.style.cssText = 'font:600 20px/1.5 Rubik,Arial,sans-serif;background:#fde8e8;color:#7f1d1d;padding:16px;margin:0'; document.body.prepend(p); });
    }
  }

  // כפתור בסרגל העליון שמסתיר את ההערות, למשל כשמקרינים
  const top = document.getElementById('top');
  const toggle = make('button', 'pn-toggle', 'Hide notes');
  toggle.type = 'button';
  const hidden = () => document.documentElement.classList.contains('pn-off');
  const setHidden = v => { document.documentElement.classList.toggle('pn-off', v); toggle.textContent = v ? 'Show notes' : 'Hide notes'; toggle.setAttribute('aria-pressed', String(v)); try { localStorage.setItem(LOCAL + ':off', v ? '1' : ''); } catch { /* */ } };
  toggle.onclick = () => setHidden(!hidden());
  setHidden((() => { try { return !!localStorage.getItem(LOCAL + ':off'); } catch { return false; } })());
  (top.querySelector('.present-controls') || top).append(toggle);

  addEventListener('hashchange', () => { if (Object.keys(pending).length) schedule(0); mount(); });
  // עריכות שלא הגיעו למשותף (למשל בלי רשת) נשמרו במכשיר ונשלחות בטעינה הבאה
  if (Object.keys(pending).length) schedule(500);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });
  setInterval(pull, 5000);
  mount();
};
