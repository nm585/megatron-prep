const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const root = join(__dirname, '..');
const read = path => readFileSync(join(root, path), 'utf8');

function normalize(text) {
  return text
    .normalize('NFKC')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\\(?:begin|end)\{[^}]+\}/g, '')
    .replace(/\\[a-zA-Z]+/g, '')
    .replace(/[^\p{L}\p{N}]/gu, '')
    .toLowerCase();
}

const paper = normalize(read('team/paper.md')
  .replace(/^!\[.*$/gm, '')
  .replace(/^>\s*\*\*(?:Figure|Table)\s+.*$/gm, '')
  .replace(/^\$\$.*\$\$\s*$/gm, ''));

const displayEquation = /^(?:Bubble time fraction[^=]*|[YB]\s*|\[Y\d[^=]*)=/i;

function excerptSpans(html) {
  return html
    .split(/<\/p>|<br\s*\/?\s*>|\[\s*(?:…|\.\.\.)\s*\]/gi)
    .map(span => span.replace(/<[^>]*>/g, '').replace(/&nbsp;/gi, ' ').trim())
    // Display equations in the transcript use LaTeX, sometimes in a different form.
    // Keep inline notation and all prose, including prose immediately before equations.
    .filter(span => normalize(span) && !displayEquation.test(span));
}

const sandbox = { window: {} };
const quotes = [];
for (const path of ['js/quotes.js', 'lesson/js/quotes.js']) {
  // These are the page's data scripts. Run them without browser or Node APIs.
  sandbox.window.QUOTES = {};
  runInNewContext(read(path), sandbox, { filename: path, timeout: 1000 });
  for (const [key, entry] of Object.entries(sandbox.window.QUOTES)) {
    quotes.push({ label: `${path} · ${key}`, html: entry.html });
  }
}

// The lesson also has short readings defined next to the steps that display them.
const literal = /'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"/.source;
for (const dir of ['js/steps', 'lesson/js/steps']) {
  for (const file of readdirSync(join(root, dir)).filter(name => name.endsWith('.js'))) {
    const path = `${dir}/${file}`;
    const source = read(path);
    const calls = [...source.matchAll(/Talk\.read\(el, api, \{|api\.quote\(el, \{/g)];
    for (const call of calls) {
      const entry = source.slice(call.index + call[0].length).match(/^[\s\S]*?\n\s*\}\);/)?.[0];
      assert.ok(entry, `Cannot read inline quote in ${path}`);
      const html = entry.match(new RegExp(`\\bhtml:\\s*(${literal})`))?.[1];
      if (html) {
        quotes.push({ label: `${path} · inline reading`, html: runInNewContext(html) });
        continue;
      }
      assert.ok(/html:\s*`<p>\$\{excerpt\}<\/p>`/.test(entry), `Unhandled inline quote in ${path}`);
      const excerpts = [...source.matchAll(new RegExp(`\\bexcerpt:\\s*(${literal})`, 'g'))];
      assert.ok(excerpts.length, `Missing reading data in ${path}`);
      excerpts.forEach((match, i) => quotes.push({
        label: `${path} · reading ${i + 1}`, html: runInNewContext(match[1]),
      }));
    }
  }
}

for (const { label, html } of quotes) {
  test(label, () => {
    let end = 0;
    const spans = excerptSpans(html);
    assert.ok(spans.length, 'No prose found in reading');
    for (const span of spans) {
      const match = paper.indexOf(normalize(span), end);
      assert.ok(match >= 0, `Not found in order in team/paper.md: ${span.trim()}`);
      end = match + normalize(span).length;
    }
  });
}
