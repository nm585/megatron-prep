'use strict';
// גרסת המציגים: lesson/presenters.html חייב לטעון את כל מה שהשיעור טוען, באותו סדר, ועוד קבצי ההערות
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const Notes = require('../lesson/js/sims/notes.js');

const root = resolve(__dirname, '..');
const srcs = f => [...readFileSync(resolve(root, f), 'utf8').matchAll(/<(?:script\b[^>]*\bsrc|link\b[^>]*\bhref)="([^"]+)"/g)].map(m => m[1]);

test('presenters.html loads everything the class lesson loads, in order', () => {
  const lesson = srcs('lesson/index.html');
  const extra = ['css/notes.css', 'js/sims/notes.js', 'js/notes-view.js', 'js/audience.js'];
  assert.deepEqual(srcs('lesson/presenters.html').filter(s => !extra.includes(s)), lesson);
  for (const e of extra) assert.ok(srcs('lesson/presenters.html').includes(e), e);
});

test('the class lesson and the home site make no network requests for notes', () => {
  for (const f of ['lesson/index.html', 'index.html']) assert.ok(!/notes-view|script\.google|audience\.js/.test(readFileSync(resolve(root, f), 'utf8')), f);
});

test('Notes.merge keeps the higher revision for each step, and the shared one on a tie', () => {
  const a = { v: 1, notes: { x: { html: 'a1', rev: 2 }, y: { html: 'mine', rev: 1 }, z: { html: 'only a', rev: 1 } } };
  const b = { v: 1, notes: { x: { html: 'b1', rev: 1 }, y: { html: 'shared', rev: 1 }, w: { html: 'only b', rev: 3 } } };
  const m = Notes.merge(a, b).notes;
  assert.equal(m.x.html, 'a1'); assert.equal(m.y.html, 'shared'); assert.equal(m.z.html, 'only a'); assert.equal(m.w.html, 'only b');
});

test('Notes.edit raises the revision above the one it edits', () => {
  let s = Notes.empty();
  s = Notes.edit(s, 'x', 'one'); assert.equal(s.notes.x.rev, 1);
  s = Notes.merge(s, { notes: { x: { html: 'other', rev: 4 } } });
  s = Notes.edit(s, 'x', 'two'); assert.deepEqual(s.notes.x, { html: 'two', rev: 5 });
  assert.ok(Notes.newer(Notes.empty(), s)); assert.ok(!Notes.newer(s, s));
});
