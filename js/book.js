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

    quote(el, q) { el.append(make('section', 'quote', `<header>${q.src.replace(/§[\d.]+/, '<bdi dir="ltr">$&</bdi>')}</header><div class="en" lang="en">${q.html}</div><footer>${q.legend}</footer>`)); },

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

    // נגן צעדים: draw(i) מצייר את שלב i, מ-0 עד count-1. מחזיר { go, stop }.
    player(el, { count, draw, ms = 2600 }) {
      const box = make('div', 'play'), n = make('span'); let i = 0, t = 0;
      const btn = (txt, fn, cls) => { const b = make('button', cls, txt); b.type = 'button'; b.onclick = fn; box.append(b); return b; };
      const stop = () => { clearInterval(t); t = 0; play.textContent = 'Play'; };
      const go = k => { i = Math.max(0, Math.min(count - 1, k)); draw(i); n.textContent = `${i + 1} of ${count}`; prev.disabled = i === 0; next.disabled = i === count - 1; };
      const play = btn('Play', () => { if (t) return stop(); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return go(i === count - 1 ? 0 : i + 1); if (i === count - 1) go(0); play.textContent = 'Pause'; t = setInterval(() => { go(i + 1); if (i === count - 1) stop(); }, ms); }, 'main');
      const prev = btn('Back', () => { stop(); go(i - 1); }), next = btn('Next', () => { stop(); go(i + 1); });
      box.append(n); el.append(box); go(0);
      return { go: k => { stop(); go(k); }, stop, get at() { return i; } };
    },
  };

  const $ = id => document.getElementById(id);
  let cur = -1, cleanup = null;
  function show(i) {
    if (typeof cleanup === 'function') cleanup(); cleanup = null;
    $('cover').hidden = i >= 0; $('book').hidden = i < 0; cur = i;
    if (i < 0) return;
    const s = steps[i], el = $('step'), seen = store.get('seen', []);
    if (!seen.includes(s.id)) store.set('seen', [...seen, s.id]);
    store.set('at', s.id);
    $('book').dataset.axis = s.axis || '';
    $('where').innerHTML = `<b>${s.part ? s.part + ' · ' : ''}Step ${i + 1} of ${steps.length}</b><span>${s.optional ? `Optional · about ${s.optional} min` : `${s.minutes ? s.minutes + ' min' : 'Optional'} · about ${steps.slice(i).reduce((a, x) => a + x.minutes, 0)} min left`}</span>`;
    $('bar').replaceChildren(...steps.map((x, j) => { const b = make('button', j === i ? 'now' : store.get('seen', []).includes(x.id) ? 'done' : '', '<i></i>'); b.type = 'button'; b.title = x.title; b.setAttribute('aria-label', `Step ${j + 1}: ${x.title}`); if (j === i) b.setAttribute('aria-current', 'step'); b.onclick = () => go(j); return b; }));
    el.replaceChildren(make('h2', '', s.title));
    cleanup = s.render(el, api);
    $('back').disabled = false; $('next').disabled = i === steps.length - 1;
    scrollTo(0, 0);
  }
  const go = i => { location.hash = i < 0 ? '' : steps[i].id; };
  const route = () => show(steps.findIndex(s => s.id === location.hash.slice(1)));

  window.Book = {
    steps, store, api,
    // { id, title, minutes, optional?: דקות של צעד רשות (אז minutes: 0), part?, axis?: 'dp'|'pp'|'tp', answers?: [{ id, label }], render(el, api) -> cleanup? }
    add(s) { steps.push(s); },
    start() {
      $('start').onclick = () => go(0);
      const at = steps.findIndex(s => s.id === store.get('at', ''));
      if (at > 0) { $('resume').hidden = false; $('resume').onclick = () => go(at); }
      const extra = steps.filter(s => s.optional).length; // צעדים אופציונליים לא נספרים בזמן
      $('mins').textContent = `About ${steps.reduce((a, s) => a + s.minutes, 0)} minutes · ${steps.length - extra} steps${extra ? `, and ${extra} optional steps` : ''}`;
      $('back').onclick = () => go(cur - 1); $('next').onclick = () => go(cur + 1);
      addEventListener('hashchange', route);
      // חץ ימינה מתקדם. לא חוטפים מקשים משדות, סליידרים ווידאו.
      addEventListener('keydown', e => { if (cur < 0 || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,textarea,video,[tabindex]')) return; if (e.key === 'ArrowRight' && cur < steps.length - 1) go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1); });
      route();
    },
  };
})();
