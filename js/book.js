// השלד של האתר: רשימת צעדים, ניווט, שמירה מקומית ורכיבים משותפים.
// כל צעד נרשם ב-Book.add. החוזה המלא מתואר ב-AGENTS.md.
(function () {
  'use strict';
  const steps = [];
  const KEY = (document.documentElement.dataset.store || 'megatron-prep') + ':'; // לכל אתר בריפו אחסון משלו
  const store = {
    get(k, d) { try { const v = localStorage.getItem(KEY + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* אין אחסון: ממשיכים בלי לשמור */ } },
    clear() { try { Object.keys(localStorage).filter(k => k.startsWith(KEY)).forEach(k => localStorage.removeItem(k)); } catch { /* כנ"ל */ } },
  };
  const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

  const api = {
    store, make,
    html(el, html) { const d = make('div', '', html); el.append(...d.childNodes); },

    video(el, { src, title, minutes }) {
      const v = make('video'); v.controls = true; v.preload = 'metadata'; v.src = src; v.setAttribute('aria-label', title);
      v.addEventListener('error', () => v.replaceWith(make('div', 'soon', `<div><b>${title}</b><br>The video is not on the site yet</div>`)));
      el.append(v, make('p', 'note', `${title} · about ${minutes} min · in Hebrew`));
    },

    quote(el, q) { el.append(make('section', 'quote', `<header>${q.src.replace(/§[\d.]+/, '<bdi dir="ltr">$&</bdi>')}</header><div class="en" lang="en" translate="no">${q.html}</div><footer>${q.legend}</footer>`)); },

    // options: [{ t, ok, why }]
    quiz(el, { id, q, options }) {
      const box = make('section', 'quiz', `<p>${q}</p>`), out = make('output');
      const show = i => { [...box.querySelectorAll('button')].forEach((b, j) => { b.className = j === i ? (options[j].ok ? 'ok' : 'no') : ''; }); out.innerHTML = (options[i].ok ? '<b>Correct.</b> ' : '<b>Not quite.</b> ') + options[i].why; };
      options.forEach((o, i) => { const b = make('button', '', o.t); b.type = 'button'; b.onclick = () => { store.set('quiz:' + id, i); show(i); }; box.append(b); });
      box.append(out); el.append(box);
      const was = store.get('quiz:' + id, null); if (options[was]) show(was);
    },

    // תשובה חופשית. צריך להצהיר עליה גם בשדה answers של הצעד, כדי שתיכלל בהגשה.
    ask(el, { id, label }) {
      const box = make('section', 'ask', `<label for="a-${id}">${label}</label>`), t = make('textarea');
      t.id = 'a-' + id; t.rows = 3; t.value = store.get('ans:' + id, ''); t.oninput = () => store.set('ans:' + id, t.value);
      box.append(t); el.append(box);
    },

    // קבוצת כפתורי בחירה. מחזיר פונקציה שמעדכנת את הבחירה מבחוץ.
    choice(el, { legend, options, value, onChange }) {
      const f = make('fieldset', '', `<legend>${legend}</legend>`), row = make('div', 'row');
      const paint = v => [...row.children].forEach((b, i) => b.setAttribute('aria-pressed', options[i].v === v));
      options.forEach(o => { const b = make('button', '', o.t); b.type = 'button'; b.onclick = () => { paint(o.v); onChange(o.v); }; row.append(b); });
      f.append(row); el.append(f); paint(value); return paint;
    },

    // עוצר את Next עד שהצעד קורא לפונקציה שחוזרת. האישור נשמר ב-read:<id>, כך שבחזרה לצעד הוא כבר פתוח.
    hold(id) {
      if (store.get('read:' + id, false)) return () => {};
      held = true; document.getElementById('next').disabled = true;
      return () => { store.set('read:' + id, true); held = false; document.getElementById('next').disabled = ahead() < 0; };
    },

    // אישור קריאה בסוף הדף (לפי נבו, 28.12.2026): נדלק רק כשגוללים אליו, ו-Next נפתח רק אחרי הסימון.
    readOk(where, id, text = 'I read this page to the end.') {
      const release = api.hold(id), done = store.get('read:' + id, false);
      const box = make('section', 'read-ok', `<label><input type="checkbox"><span>${text}</span></label><p class="note"></p>`);
      const cb = box.querySelector('input'), note = box.querySelector('.note');
      const ready = () => { cb.disabled = false; note.textContent = 'Tick the box to open Next.'; };
      cb.checked = done; cb.disabled = true; note.textContent = done ? 'Done. Next is open.' : 'Read to the end of the page. Then this box turns on.';
      where.append(box);
      let io = null;
      if (!done) {
        if (typeof IntersectionObserver === 'undefined') ready();
        else { io = new IntersectionObserver(list => { if (list.some(e => e.isIntersecting)) { ready(); io.disconnect(); } }); io.observe(box); }
      }
      cb.onchange = () => { if (!cb.checked) return; cb.disabled = true; note.textContent = 'Done. Next is open.'; release(); };
      return () => io && io.disconnect();
    },

    // נגן צעדים: draw(i) מצייר את שלב i, מ-0 עד count-1. מחזיר { go, stop }.
    // לפי נבו (29.12.2026): כפתור חזרה להתחלה, חץ מעוגל ליד Play, אחיד בכל הסימולטורים
    again(fn) { const b = make('button', 'again', '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M5 3.5v4.4h4.4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'); b.type = 'button'; b.title = 'Start again'; b.setAttribute('aria-label', 'Start again'); b.onclick = fn; return b; },
    player(el, { count, draw, ms = 2600 }) {
      const box = make('div', 'play'), n = make('span'); let i = 0, t = 0;
      const btn = (txt, fn, cls) => { const b = make('button', cls, txt); b.type = 'button'; b.onclick = fn; box.append(b); return b; };
      const stop = () => { clearInterval(t); t = 0; play.textContent = 'Play'; };
      const go = k => { i = Math.max(0, Math.min(count - 1, k)); draw(i); n.textContent = `${i + 1} of ${count}`; prev.disabled = i === 0; next.disabled = i === count - 1; };
      const play = btn('Play', () => { if (t) return stop(); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return go(i === count - 1 ? 0 : i + 1); if (i === count - 1) go(0); play.textContent = 'Pause'; t = setInterval(() => { go(i + 1); if (i === count - 1) stop(); }, ms); }, 'main');
      // הסימולטור הנעול של צעד 5 (part בלי scat) לא מקבל את הכפתור עד שנבו יפתח אותו
      if (!el.closest('.part:not(.scat)')) box.append(api.again(() => { stop(); go(0); }));
      const prev = btn('Back', () => { stop(); go(i - 1); }), next = btn('Next', () => { stop(); go(i + 1); });
      box.append(n); el.append(box); go(0);
      return { go: k => { stop(); go(k); }, stop, get at() { return i; } };
    },
  };

  const $ = id => document.getElementById(id);
  let cur = -1, cleanup = null, door = false, open = false, held = false; // held: הצעד הנוכחי עוצר את Next עד אישור קריאה
  // צעדים עם hidden: true הם "דלת סתרים": מדלגים עליהם עד שהמציג לוחץ על אזור הזמן בצעד שלפניהם ואז על Next.
  // הלחיצה לא נשמרת: בטעינה הבאה הדלת שוב סגורה. קישור ישיר לצעד נסתר פותח אותה.
  const shown = s => !s.hidden || open;
  const ahead = () => { if (door && steps[cur + 1]?.hidden) return cur + 1; for (let j = cur + 1; j < steps.length; j++) if (shown(steps[j])) return j; return -1; };
  const behind = () => { for (let j = cur - 1; j >= 0; j--) if (shown(steps[j])) return j; return -1; };
  const forward = () => { const j = ahead(); if (j < 0 || held) return; if (steps[j].hidden) open = true; go(j); };
  function where(i) {
    const s = steps[i], list = steps.filter(shown), left = steps.slice(i).filter(shown).reduce((a, x) => a + x.minutes, 0);
    const time = s.optional ? `Optional · about ${s.optional} min` : `${s.minutes ? s.minutes + ' min' : 'Optional'} · about ${left} min left`;
    $('where').innerHTML = `<span class="wl"><b>${s.part ? s.part + ' · ' : ''}Step ${list.indexOf(s) + 1} of ${list.length}</b></span>`;
    if (dict) $('where').firstChild.prepend(dictButton('Dictionary', 'dictb', s.axis));
    if (open || !steps[i + 1]?.hidden) return $('where').append(make('span', '', time));
    // הדלת קיימת רק בצעד שלפני הצעדים הנסתרים. היא נראית כמו הטקסט הרגיל
    const b = make('button', 'door', time); b.type = 'button'; b.setAttribute('aria-pressed', String(door)); b.setAttribute('aria-label', `${time}. Extra steps`);
    b.onclick = () => { door = !door; b.setAttribute('aria-pressed', String(door)); $('next').disabled = held || ahead() < 0; };
    $('where').append(b);
  }
  function show(i) {
    if (typeof cleanup === 'function') cleanup(); cleanup = null; held = false;
    $('cover').hidden = i >= 0; $('book').hidden = i < 0; cur = i;
    if (i < 0) return;
    const s = steps[i], el = $('step'), seen = store.get('seen', []);
    if (s.hidden) open = true;
    if (!seen.includes(s.id)) store.set('seen', [...seen, s.id]);
    store.set('at', s.id);
    $('book').dataset.axis = s.axis || '';
    where(i);
    $('bar').replaceChildren(...steps.flatMap((x, j) => { if (!shown(x)) return []; const b = make('button', j === i ? 'now' : store.get('seen', []).includes(x.id) ? 'done' : '', '<i></i>'), n = steps.filter(shown).indexOf(x) + 1; b.type = 'button'; b.title = x.title; b.setAttribute('aria-label', `Step ${n}: ${x.title}`); if (j === i) b.setAttribute('aria-current', 'step'); b.onclick = () => { if (!(held && j > cur)) go(j); }; return [b]; }));
    el.replaceChildren(make('h2', '', s.title));
    // לפי זיו (28.12.2026): קישור מכל צעד למילון המושגים של האתר, לנושא של הצעד אם יש לו ציר
    const gloss = document.documentElement.dataset.glossary;
    if (dict) { const p = make('p', 'gloss'); p.append(dictButton('Dictionary: all the terms', 'linkb', s.axis)); el.append(p); }
    else if (gloss) el.append(make('p', 'gloss', `<a href="${gloss}${s.axis ? '#' + s.axis : ''}" target="_blank" rel="noopener">Glossary: all the terms</a>`));
    cleanup = s.render(el, api);
    if (dict) dict.mark(el);
    // באתר עם data-read-gate: אישור קריאה בסוף כל צעד שיש אחריו צעד. צעד עם gate: 'own' שם את האישור בעצמו
    if ('readGate' in document.documentElement.dataset && s.gate !== 'own' && ahead() >= 0) {
      const mine = cleanup, gate = api.readOk(el, s.id);
      cleanup = () => { if (typeof mine === 'function') mine(); gate(); };
    }
    $('back').disabled = false; $('next').disabled = held || ahead() < 0;
    scrollTo(0, 0);
  }

  // המילון (לפי נבו, 29.12.2026): כפתור Dictionary בראש העמוד פותח חלון עם X ועם כל המונחים, וריחוף או מיקוד על מונח בטקסט מראה בועה עם ההסבר הקצר.
  // הנתונים ב-js/glossary-data.js (הכנה) וב-lesson/js/glossary-data.js (שיעור, מורחב). בלי הקובץ אין מילון, והאתר עובד כרגיל.
  const dict = (() => {
    const G = globalThis.GLOSSARY; if (!G) return null;
    const all = G.sections.flatMap(sec => sec.items.map(it => ({ ...it, sec: sec.id })));
    // מילים כלליות מדי לא מסומנות בטקסט, אבל הן במילון
    const SKIP = new Set(['example', 'update', 'links', 'copy', 'layer', 'communication', 'optimizer', 'key', 'value', 'query', 'head']);
    const byKey = new Map();
    all.forEach(it => [...it.term.split(/[,()]|\s\/\s/), ...(it.also || [])].map(k => k.trim()).filter(k => k.length >= 3 && !/[=·′]/.test(k) && !SKIP.has(k.toLowerCase())).forEach(k => { if (!byKey.has(k.toLowerCase())) byKey.set(k.toLowerCase(), it); }));
    const keys = [...byKey.keys()].sort((a, b) => b.length - a.length), esc = k => k.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    const re = new RegExp(`(?<![\\w-])(?:${keys.map(k => esc(k) + (/[a-z]$/.test(k) ? '(?:s|es)?' : '')).join('|')})(?![\\w-])`, 'gi');
    const find = w => { const l = w.toLowerCase(); return byKey.get(l) || byKey.get(l.replace(/es$/, '')) || byKey.get(l.replace(/s$/, '')); };
    // החלון
    const dlg = make('dialog', '', `<div class="dh"><h2 id="dict-t">${G.title}</h2><button type="button" class="x" aria-label="Close the dictionary">×</button></div>
      <div class="db"><p class="toc">${G.sections.map(sec => `<button type="button" data-s="${sec.id}">${sec.name}</button>`).join('')}</p>
      ${G.sections.map(sec => `<h3 id="d-${sec.id}" tabindex="-1">${sec.name}</h3><div class="dterms">${sec.items.map(it => `<details><summary>${it.term}</summary><div class="dx">${it.html}</div></details>`).join('')}</div>`).join('')}</div>`);
    // לפי נבו (29.12.2026): החלון הוא רשימת מילים לפי נושא, וההסבר נפתח רק כשלוחצים על המילה
    dlg.id = 'dict'; dlg.setAttribute('aria-labelledby', 'dict-t');
    const to = id => dlg.querySelector('#d-' + id)?.scrollIntoView({ block: 'start' });
    dlg.querySelector('.x').onclick = () => dlg.close();
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); const b = e.target.closest('[data-s]'); if (b) to(b.dataset.s); });
    // הבועה
    const tip = make('div', 'gtip'); tip.id = 'gtip'; tip.setAttribute('role', 'tooltip'); tip.hidden = true;
    let on = null;
    const hide = () => { tip.hidden = true; on?.removeAttribute('aria-describedby'); on = null; };
    const pop = n => {
      const it = all[+n.dataset.g]; on?.removeAttribute('aria-describedby'); on = n; n.setAttribute('aria-describedby', 'gtip');
      tip.innerHTML = `<b>${it.term}</b>${it.html}`; tip.hidden = false;
      const r = n.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, below = r.bottom + 8 + h < innerHeight;
      tip.style.left = `${scrollX + Math.max(8, Math.min(r.left, innerWidth - w - 8))}px`;
      tip.style.top = `${scrollY + (below ? r.bottom + 8 : r.top - h - 8)}px`;
    };
    addEventListener('DOMContentLoaded', () => document.body.append(dlg, tip));
    if (document.body) document.body.append(dlg, tip);
    document.addEventListener('mouseover', e => { const n = e.target.closest?.('.gl'); if (n) pop(n); else if (on && !tip.contains(e.target) && document.activeElement !== on) hide(); });
    document.addEventListener('focusin', e => { const n = e.target.closest?.('.gl'); if (n) pop(n); else hide(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
    addEventListener('scroll', hide, { passive: true });
    // מסמנים בטקסט של הצעד את ההופעה הראשונה של כל מונח. לא בכותרות, בכפתורים, בשרטוטים ובמטריצות
    const NO = 'svg,button,a,h1,h2,h3,h4,label,legend,code,input,textarea,select,dialog,.mx,.gl,.dl,.ctl,.facts,.pt,.src,.lab,.lgd,.read-ok,.quiz,.commk,.ctip';
    function mark(root) {
      const used = new Set(), texts = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: t => t.nodeValue.trim() && !t.parentElement.closest(NO) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
      while (w.nextNode()) texts.push(w.currentNode);
      texts.forEach(t => {
        let node = t;
        for (;;) {
          re.lastIndex = 0; let m, hit = null;
          while ((m = re.exec(node.nodeValue))) { const it = find(m[0]); if (it && !used.has(it)) { hit = { m, it }; break; } }
          if (!hit) break;
          used.add(hit.it);
          const rest = node.splitText(hit.m.index), after = rest.splitText(hit.m[0].length), span = make('span', 'gl', '');
          span.tabIndex = 0; span.dataset.g = all.indexOf(hit.it); span.textContent = rest.nodeValue; rest.replaceWith(span); node = after;
        }
      });
    }
    return { open(sec) { hide(); if (!dlg.open) dlg.showModal(); if (sec && dlg.querySelector('#d-' + sec)) to(sec); else dlg.querySelector('.db').scrollTop = 0; }, mark, get isOpen() { return dlg.open; } };
  })();
  const dictButton = (label, cls, sec) => { const b = make('button', cls, label); b.type = 'button'; b.setAttribute('aria-haspopup', 'dialog'); b.onclick = () => dict.open(sec); return b; };
  const go = i => { location.hash = i < 0 ? '' : steps[i].id; };
  const route = () => show(steps.findIndex(s => s.id === location.hash.slice(1)));

  window.Book = {
    steps, store, api,
    // { id, title, minutes, optional?: דקות של צעד רשות (אז minutes: 0), hidden?: צעד מאחורי דלת הסתרים, gate?: 'own' (הצעד שם אישור קריאה בעצמו), part?, axis?: 'dp'|'pp'|'tp', answers?: [{ id, label }], render(el, api) -> cleanup? }
    add(s) { steps.push(s); },
    start() {
      $('start').onclick = () => go(0);
      const at = steps.findIndex(s => s.id === store.get('at', ''));
      if (at > 0) { $('resume').hidden = false; $('resume').onclick = () => go(at); }
      const all = steps.filter(s => !s.hidden), extra = all.filter(s => s.optional).length; // צעדים אופציונליים לא נספרים בזמן, וצעדים נסתרים לא נספרים בכלל
      $('mins').textContent = `About ${all.reduce((a, s) => a + s.minutes, 0)} minutes · ${all.length - extra} steps${extra ? `, and ${extra} optional steps` : ''}`;
      $('back').onclick = () => go(behind()); $('next').onclick = forward;
      addEventListener('hashchange', route);
      // חץ ימינה מתקדם. לא חוטפים מקשים משדות, סליידרים ווידאו.
      addEventListener('keydown', e => { if (cur < 0 || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,textarea,video,[tabindex]') || dict?.isOpen) return; if (e.key === 'ArrowRight') forward(); if (e.key === 'ArrowLeft') go(behind()); });
      route();
    },
  };
})();
