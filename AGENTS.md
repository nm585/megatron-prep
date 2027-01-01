# Instructions for agents (Codex and Claude)

Static English (LTR) site: one hour of home preparation for a class on the Megatron-LM paper (Narayanan et al., SC '21). No build step, no dependencies, no network requests. It must work from `file://` and from GitHub Pages.

**Before anything else read [COORDINATION.md](COORDINATION.md).** It says who owns which file, what is open, and how to hand work over.

## Run and test

```
python3 -m http.server 8000     # then open http://localhost:8000
node --test                     # logic tests, Node 20+, no packages
```

## Structure

- `js/book.js` – shell: navigation, local storage, shared components (`Book.api`)
- `js/steps/N-*.js` – one file per step. Script order in `index.html` is the step order
- `js/sims/*.js` – pure logic, no DOM, testable in Node
- `css/site.css` – tokens and shared components. `css/activity.css` – steps 7–9 only
- `js/views/*.js` – home simulators; dp, pp and tp are shared by both sites (`Views.dp(el, api)` and so on)
- `lesson/` – the class lesson, same shell with its own store (`data-store`). Reading order and discussion helpers are in `lesson/js/talk.js`; read `team/chen-notes.md` before adding a step
- `lesson/presenters.html` – presenters version (Nevo, 1.1.2027): a copy of `lesson/index.html` with a shared white notes box in every step (`lesson/js/notes-view.js`, `lesson/js/sims/notes.js`, `lesson/css/notes.css`). When you change the script list of `lesson/index.html`, change it here too (`tests/presenters.test.js` checks). This page is the only exception to “no network requests”: the notes sync through a Google Apps Script web app of Nevo's (`team/notes-apps-script.gs`). Do not link to it from the class or home sites
- `team/` – staff material: video source and prompts. Never link to it from the site

## Step contract

```js
Book.add({
  id: 'together',               // ASCII, also the URL hash
  title: '…', minutes: 4,
  optional: 6,                  // optional step: its own minutes, together with minutes: 0. Not counted in the total
  hidden: true,                 // optional: skipped until the presenter clicks the time text in the step before it, then Next
  gate: 'own',                  // optional: the step places its own read confirmation (api.readOk). Sites with data-read-gate add one at the end of every other step
  axis: 'dp',                   // optional: 'dp' | 'pp' | 'tp', sets --axis and --axis-s
  answers: [{ id: 'dp', label: '…' }],   // free-text answers that step 9 collects
  render(el, api) { /* append into el */ return () => { /* stop timers */ }; },
});
```

`api` offers: `html(el, html)`, `video(el, {src,title,minutes})`, `quote(el, QUOTES.dp)`, `quiz(el, {id,q,options:[{t,ok,why}]})`, `ask(el, {id,label})`, `choice(el, {legend,options:[{v,t}],value,onChange})`, `player(el, {count,draw,ms})`, `hold(id)` (blocks Next until the returned function is called; saved as `read:<id>`), `readOk(where, id, text)` (read confirmation that releases the hold), `store.get/set/clear`, `make(tag,cls,html)`.

Storage keys: `ans:<id>` for free text, `quiz:<id>` for the chosen option.

Sim files expose a global and also export for Node:

```js
(function (root) { const Cluster = { /* pure functions */ }; root.Cluster = Cluster; if (typeof module !== 'undefined') module.exports = Cluster; })(globalThis);
```

## Rules

- **Locked: the step 5 simulator of the lesson** (`lesson/js/partition-view.js`, `lesson/js/sims/partition.js`, and the `.part`, `.ln`, `.dt` and `.who` styles in `lesson/css/lesson.css`). Only Nevo may change it. Do not edit it, not even one word. If you find a problem in it, report it in `COORDINATION.md`. `tests/step5-lock.test.js` guards the file.
- **It is also the model for every other simulator in the lesson:** one large scene, one picture at a time with “Next”, parts that move from place to place, a click on a GPU to follow it, and short facts below. New simulators follow this style.
- **All site text is English**, on both sites, plain and direct, for readers whose first language is Hebrew: short sentences, no idioms. Only the videos are in Hebrew. `COORDINATION.md` and code comments may stay in Hebrew.
- Pages are `lang="en" dir="ltr"`. Do not add `dir="rtl"` or `direction:rtl`. ArrowRight moves forward.
- Colours are fixed across the course: purple = DP (`--dp`), orange = PP (`--pp`), teal = TP (`--tp`). Do not use them for anything else.
- Works at 360px wide with no sideways page scroll, in light and dark, by keyboard alone, and with reduced motion. Touch targets 44px.
- **Teaching boundary (home site only, not `lesson/`).** Home preparation covers only: what each method splits, what each GPU holds, and that a pipeline waits at the start and end of a batch. Kept for class, so never mention in our own text: names of collective operations other than all-reduce (Nevo decided on 26.12.2026 that the DP step names the all-reduce), the bubble formula, GPipe, 1F1B, interleaving, results. They may appear only inside quotes from the paper. Exception (Nevo, 27.12.2026): the hidden steps behind the door after the TP step (`js/steps/7-results.js`) show the results of lecture step 15 (Figures 13–15).
- Do not edit the wording of `js/quotes.js`.
- Step 8 is a deliberate blank placeholder. Do not add content to it. No secrets or personal data in the repo.
- Every number shown must be computed by the sim or come from the paper.
