'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync, statSync } = require('node:fs');
const { resolve, dirname } = require('node:path');
const { runInNewContext } = require('node:vm');

const root = resolve(__dirname, '..');
const pages = ['index.html', 'lesson/index.html', 'lesson/presenters.html'];

function resource(base, url) {
  if (/^(#|[a-z][a-z0-9+.-]*:|\/\/)/i.test(url)) return;
  const file = resolve(dirname(base), url.split(/[?#]/)[0]);
  assert.ok(existsSync(file) && statSync(file).isFile() && statSync(file).size > 0,
    `${base.slice(root.length + 1)} references a missing or empty file: ${url}`);
  return file;
}

for (const relative of pages) {
  const page = resolve(root, relative);
  const html = readFileSync(page, 'utf8');
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
  const styles = [...html.matchAll(/<link\b[^>]*\bhref="([^"]+\.css)"/g)].map(m => m[1]);

  test(`${relative}: entry-point scripts, styles and font assets exist`, () => {
    assert.ok(scripts.length > 0 && styles.length > 0);
    for (const script of scripts) resource(page, script);
    for (const style of styles) {
      const css = resource(page, style);
      for (const [, url] of readFileSync(css, 'utf8').matchAll(/url\(\s*['"]?([^'")\s]+)['"]?\s*\)/g)) {
        resource(css, url);
      }
    }
  });

  test(`${relative}: step IDs, internal links, figures and video files resolve`, () => {
    const steps = [];
    const context = { Book: { add(step) { steps.push(step); } }, URL };
    context.window = context;
    const sources = [];
    for (const script of scripts.filter(s => /(?:^|\/)steps\//.test(s))) {
      const source = readFileSync(resource(page, script), 'utf8');
      sources.push(source);
      context.document = { currentScript: { src: `https://example.invalid/${relative.replace('index.html', '')}${script}` } };
      runInNewContext(source, context, { filename: script, timeout: 1000 });
    }
    assert.ok(steps.length > 0);
    const ids = new Set(steps.map(s => s.id));
    assert.equal(ids.size, steps.length, 'Duplicate step ID');
    for (const source of sources) {
      for (const [, id] of source.matchAll(/href=["']#([a-z0-9-]+)["']/g)) {
        assert.ok(ids.has(id), `Link targets an unknown step: #${id}`);
      }
      for (const [, url] of source.matchAll(/(?:\bsrc=["']|\bsrc:\s*['"])([^"']+?\.(?:png|jpe?g|svg|webp|mp4))["']/g)) {
        if (url.includes('${figure}')) {
          const figures = [...source.matchAll(/\bfigure:\s*(\d+)/g)].map(m => m[1]);
          assert.ok(figures.length > 0, `No figures were found for ${url}`);
          for (const n of figures) resource(page, url.replace('${figure}', n));
        } else if (!url.includes('${')) {
          resource(page, url);
        }
      }
    }
  });
}
