// אחראי: Claude. מסלול שלבים לרוחב, משותף להכנה ולשיעור (לפי נבו, 29.12.2026): כל השלבים של סימולטור בשורה אחת,
// שני שלבים זה ליד זה, והפעיל הוא הימני. Next, גלילה הצידה או לחיצה על שלב מזיזים את החלון.
// count: מספר השלבים (או פונקציה שמחזירה אותו, כשהוא משתנה). head(j): הכותרת של שלב j. body(j): הציור של שלב j, בלי תנועה.
// pick(j): המשתמש בחר בשלב j. show(i, live): מציג את שלב i. live הוא אלמנט חי (עם תנועה ולחיצות) שנכנס לשלב הפעיל במקום body(i).
window.Views = window.Views || {};
// לפי נבו (29.12.2026): "slide me" עם חץ, באמצע מעל המסלול, כדי שיהיה ברור שאפשר לגלול הצידה
// אדום עד הגלילה הראשונה ימינה ביד, ו-5 שניות אחריה הוא חוזר לצבע רגיל. track הוא המסלול, auto() אומר אם הגלילה עכשיו היא של הקוד
Views.slideHint = (track, auto = () => false) => {
  const p = document.createElement('p'); p.className = 'slide hot'; p.setAttribute('aria-hidden', 'true'); p.innerHTML = 'slide me <span>→</span>';
  if (track) { let last = track.scrollLeft, done = false; track.addEventListener('scroll', () => { const x = track.scrollLeft; if (!done && !auto() && x > last + 4) { done = true; setTimeout(() => p.classList.remove('hot'), 5000); } last = x; }, { passive: true }); }
  return p;
};
Views.strip = function ({ count, head, body, pick }) {
  const el = document.createElement('div'), n = () => typeof count === 'function' ? count() : count;
  el.className = 'strip';
  let panes = [], at = -1, auto = 0, idle = 0;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const two = () => panes[0].offsetWidth * 1.6 < el.clientWidth;
  function make() {
    panes = Array.from({ length: n() }, (_, j) => { const d = document.createElement('div'); d.className = 'pane'; d.onclick = () => { if (j !== at) pick(j); }; return d; });
    el.replaceChildren(...panes);
  }
  function show(i, live) {
    if (panes.length !== n()) make();
    if (el.parentNode && !el.previousElementSibling?.classList.contains('slide')) el.before(Views.slideHint(el, () => Date.now() - auto < 900));
    at = i;
    panes.forEach((d, j) => {
      d.classList.toggle('on', j === i); d.classList.toggle('done', j < i);
      if (j === i) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
      const h = `<p class="pt"><b>Step ${j + 1} of ${panes.length}</b>${head(j)}</p>`;
      if (j === i && live) { d.innerHTML = h; d.append(live); }
      else d.innerHTML = h + body(j);
    });
    const d = panes[Math.max(0, two() ? i - 1 : i)];
    auto = Date.now(); el.scrollTo({ left: d.offsetLeft - panes[0].offsetLeft, behavior: still() ? 'auto' : 'smooth' });
  }
  // גלילה ידנית: כשהגלילה נעצרת, השלב הימני שנראה הוא הפעיל
  el.addEventListener('scroll', () => { clearTimeout(idle); idle = setTimeout(() => {
    if (Date.now() - auto < 900 || panes.length < 2) return;
    const w = panes[1].offsetLeft - panes[0].offsetLeft, k = Math.round(el.scrollLeft / w), j = Math.min(panes.length - 1, k + (two() ? 1 : 0));
    if (j !== at) pick(j);
  }, 180); });
  return { el, show };
};
