// מסך קהל (לפי נבו, 1.1.2027): במחשב של המציג presenters.html עם ההערות, ובמסך המחובר חלון נפרד presenters.html?audience בלי הערות.
// חלון הקהל עוקב אחרי המציג: הצעד, מצב ההצגה, הגלילה, ולחיצות והקלדה בתוך הצעד (כך שהסימולטורים זזים גם אצל הקהל).
// החיבור מקומי בין שני חלונות באותו מחשב: BroadcastChannel וגם postMessage, בלי רשת.
window.audienceLink = function (api) {
  'use strict';
  const { make } = api;
  const audience = new URLSearchParams(location.search).has('audience');
  const step = document.getElementById('step');
  const top = document.getElementById('top');
  const root = document.documentElement;
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('megatron-audience-v1') : null;
  const sameOrigin = e => e.origin === location.origin;

  // מסלול של אלמנט בתוך הצעד: אינדקסים של ילדים. בשכבה העליונה לא סופרים את תיבת ההערות, כי אצל הקהל אין אותה
  const kids = el => [...el.children].filter(c => !(el === step && c.classList.contains('pnotes')));
  function pathOf(node) {
    const path = [];
    for (let n = node; n && n !== step; n = n.parentElement) {
      const p = n.parentElement; if (!p) return null;
      const i = kids(p).indexOf(n); if (i < 0) return null;
      path.unshift(i);
    }
    return path;
  }
  const byPath = path => path.reduce((n, i) => n && kids(n)[i], step);
  const headerBottom = () => top.getBoundingClientRect().bottom;

  if (!audience) presenter(); else viewer();

  function presenter() {
    const session = Math.random().toString(36).slice(2);
    let seq = 0, win = null, log = [], seen = 0;
    const send = msg => {
      msg.s = session; msg.n = ++seq; msg.hash = location.hash;
      channel?.postMessage(msg);
      if (win && !win.closed) try { win.postMessage(msg, location.origin === 'null' ? '*' : location.origin); } catch { /* */ }
    };
    const state = () => ({ t: 'state', present: root.classList.contains('present-mode'), log, scroll: anchor() });

    // כפתור בסרגל העליון ומצב החיבור
    const box = make('span', 'au-box');
    const open = make('button', 'au-open', 'Open audience screen');
    const info = make('span', 'au-info');
    open.type = 'button';
    open.title = 'Opens a second window without notes. Move it to the projector and press Full screen there.';
    open.onclick = () => {
      win = window.open('presenters.html?audience' + location.hash, 'megatron-audience', 'popup=yes,width=1280,height=800');
      if (!win) info.textContent = 'The browser blocked the window. Allow pop-ups for this site.';
      else { win.focus(); info.textContent = 'Opening…'; }
    };
    box.append(open, info);
    (top.querySelector('.present-controls') || top).append(box);
    setInterval(() => { info.textContent = Date.now() - seen < 6000 ? 'Audience screen connected' : (win && !win.closed ? 'Waiting for the audience screen…' : ''); }, 1000);

    // ה-hello מגיע בשני הערוצים: עונים פעם אחת לכל חלון קהל, אחרת הלחיצות ירוצו אצלו פעמיים
    const answered = new Set();
    const onMsg = m => { if (!m || m.from !== 'audience') return; seen = Date.now(); if (m.t === 'hello' && !answered.has(m.id)) { answered.add(m.id); send(state()); } };
    channel?.addEventListener('message', e => onMsg(e.data));
    addEventListener('message', e => { if (sameOrigin(e) && (!win || e.source === win)) onMsg(e.data); });

    addEventListener('hashchange', () => { log = []; send({ t: 'go' }); });
    new MutationObserver(() => send({ t: 'present', on: root.classList.contains('present-mode') })).observe(root, { attributes: true, attributeFilter: ['class'] });

    // אירועים בתוך הצעד, חוץ מתיבת ההערות
    const inside = t => t instanceof Element && step.contains(t) && !t.closest('.pnotes');
    const record = ev => { log.push(ev); send({ t: 'ev', ev }); };
    step.addEventListener('click', e => {
      if (!inside(e.target)) return;
      const path = pathOf(e.target); if (path) record({ k: 'click', path });
    }, true);
    const field = e => {
      const t = e.target; if (!inside(t) || !t.matches('input, select, textarea')) return;
      const path = pathOf(t); if (path) record({ k: e.type, path, value: t.value, checked: t.checked });
    };
    step.addEventListener('input', field, true);
    step.addEventListener('change', field, true);
    // מקשים: רק באלמנטים שהשלד לא מטפל בהם (סימולטורים עם tabindex, סליידרים ושדות), כדי שהצעד לא יתקדם פעמיים
    step.addEventListener('keydown', e => {
      const t = e.target; if (!inside(t) || !t.matches('[tabindex], input, select, textarea, [role="slider"]')) return;
      const path = pathOf(t); if (path) record({ k: 'key', path, key: e.key, code: e.code, shift: e.shiftKey });
    }, true);

    // גלילה: האלמנט העליון שנראה מתחת לכותרת, וכמה ממנו כבר עבר
    function anchor() {
      if (scrollY < 4) return { i: -1 };
      const list = kids(step), h = headerBottom();
      for (let i = 0; i < list.length; i++) {
        const r = list[i].getBoundingClientRect();
        if (!r.height || r.bottom <= h) continue;
        return { i, f: Math.max(0, (h - r.top) / r.height) };
      }
      return { i: -1 };
    }
    let raf = 0;
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; send({ t: 'scroll', scroll: anchor() }); }); }, { passive: true });
  }

  function viewer() {
    root.classList.add('audience');
    document.title = 'Audience: Megatron-LM';
    let session = null, last = 0, queue = [];
    const toOpener = m => { try { opener && !opener.closed && opener.postMessage(m, location.origin === 'null' ? '*' : location.origin); } catch { /* */ } };
    const me = Math.random().toString(36).slice(2);
    const hello = () => { const m = { from: 'audience', t: 'hello', id: me }; channel?.postMessage(m); toOpener(m); };
    setInterval(() => { const m = { from: 'audience', t: 'alive' }; channel?.postMessage(m); toOpener(m); }, 2000);

    // כפתור מסך מלא, נעלם כשכבר במסך מלא
    const fs = make('button', 'au-fs', 'Full screen');
    fs.type = 'button';
    fs.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.())?.catch?.(() => {});
    document.addEventListener('fullscreenchange', () => { fs.hidden = !!document.fullscreenElement; });
    document.body.append(fs);

    function setPresent(on) {
      if (root.classList.contains('present-mode') === !!on) return;
      top.querySelector('.present-controls button[aria-pressed]')?.click();
    }
    function replay(ev) {
      const el = byPath(ev.path); if (!el) return;
      // לא פותחים אצל הקהל לשוניות חדשות או חלונות (המילון), כי אין מי שיסגור אותם שם
      if (ev.k === 'click' && el.closest('a[target], [aria-haspopup="dialog"]')) return;
      if (ev.k === 'click') {
        if (typeof el.click === 'function') el.click(); else el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      } else if (ev.k === 'input' || ev.k === 'change') {
        if ('checked' in el && (el.type === 'checkbox' || el.type === 'radio')) el.checked = ev.checked; else el.value = ev.value;
        el.dispatchEvent(new Event(ev.k, { bubbles: true }));
      } else if (ev.k === 'key') {
        el.dispatchEvent(new KeyboardEvent('keydown', { key: ev.key, code: ev.code, shiftKey: ev.shift, bubbles: true, cancelable: true }));
      }
    }
    function scrollTo_(a) {
      if (!a || a.i < 0) return scrollTo({ top: 0, behavior: 'instant' });
      const list = kids(step);
      let el = list[a.i];
      for (let j = a.i; j < list.length && el && !el.getClientRects().length; j++) el = list[j + 1];
      if (!el) return;
      const r = el.getBoundingClientRect();
      scrollTo({ top: Math.max(0, scrollY + r.top + (a.f || 0) * r.height - headerBottom()), behavior: 'instant' });
    }
    function apply(m) {
      if (m.t === 'state') { setPresent(m.present); (m.log || []).forEach(replay); setTimeout(() => scrollTo_(m.scroll), 50); }
      else if (m.t === 'present') setPresent(m.on);
      else if (m.t === 'ev') replay(m.ev);
      else if (m.t === 'scroll') scrollTo_(m.scroll);
    }
    function onMsg(m) {
      if (!m || m.from === 'audience' || !m.s) return;
      if (m.s !== session) { if (m.t !== 'state' && session) { /* מציג חדש: מבקשים מצב */ } session = m.s; last = 0; }
      if (m.n <= last) return; // אותה הודעה משני הערוצים
      last = m.n;
      if (m.hash !== location.hash) { queue.push(m); location.hash = m.hash; return; }
      apply(m);
    }
    addEventListener('hashchange', () => { const q = queue; queue = []; q.forEach(m => { if (m.hash === location.hash) apply(m); }); });
    channel?.addEventListener('message', e => onMsg(e.data));
    addEventListener('message', e => { if (sameOrigin(e) && e.source === opener) onMsg(e.data); });
    hello();
  }
};
