// אחראי: Claude. החישוב של attention שלב אחרי שלב, עם חצים. אותם מספרים כמו בסרטון.
window.Views = window.Views || {};
Views.attention = function (el, api) {
  const WORDS = ['cat', 'sat', 'mat'], K = [[2, 0, 0, 1], [0, 2, 0, 1], [1, 1, 0, 0]], V = [10, 2, 4], Q0 = [2, 0, 1, 0];
  let q = [...Q0], pl, r; const n = (v, d = 2) => String(+v.toFixed(d)), pc = w => Math.round(w * 100) + '%';
  const sim = api.make('section', 'sim', '<h3>Try it: what does the word “it” look at?</h3><p class="note">The sentence: “The cat sat on the mat because <b>it</b> was tired.” To keep it simple we check three earlier words, with short vectors. These numbers were picked for illustration, and everything else is computed from them.</p>');
  const pic = api.make('div', 'pic'), say = api.make('p', 'say'), ph = api.make('div'), ctl = api.make('div', 'ctl'), real = api.make('div', 'real');
  say.setAttribute('aria-live', 'polite'); pic.dir = 'ltr'; sim.append(pic, say, ph, ctl, real); el.append(sim);
  const Y = k => 92 + k * 92, C = 30, vec = (x, y, a, cls, hot) => a.map((v, i) => `<rect x="${x + i * (C + 2)}" y="${y}" width="${C}" height="${C}" rx="5" class="${cls} ${hot ? 'hot' : ''}"/><text x="${x + i * (C + 2) + C / 2}" y="${y + 20}" class="${hot ? 'inv' : ''}">${v}</text>`).join('');
  const arr = (x1, y1, x2, y2, on, w = 2.5) => `<path class="${on ? 'flow' : 'wire'}" style="stroke-width:${w}" d="M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}" ${on ? 'marker-end="url(#aa)"' : ''}/>`;
  function draw(i) {
    // 0: Q,K,V | 1-3: מכפלה לכל מילה | 4: חלוקה בשורש | 5: softmax | 6: כפל ב-Value | 7: סכום
    let o = ''; const qy = Y(1), row = i >= 1 && i <= 3 ? i - 1 : -1;
    const cap = (x, he, en, on) => `<text x="${x}" y="22" class="cap ${on ? '' : 'off'}">${he}</text><text x="${x}" y="42" class="en ${on ? '' : 'off'}">${en}</text>`;
    o += cap(75, 'Query', 'what I look for', 1) + cap(290, 'Key', 'what I offer', 1) + cap(430, 'Dot product', 'how similar', i >= 1) + cap(530, `÷ √4`, 'scaling', i >= 4) + cap(630, 'Softmax', 'percent', i >= 5) + cap(735, 'Value', 'info', i >= 6 || i === 0) + cap(870, 'Output', 'sum', i >= 7);
    WORDS.forEach((w, k) => {
      const y = Y(k), act = i === 0 || row === k;
      o += arr(142, qy + 15, 222, y + 15, act) + `<text x="290" y="${y - 8}" class="wd">${w}</text>` + vec(226, y, K[k], 'cell2', row === k);
      if (i > k + 0 && i >= 1 && (i > 3 || k <= row)) o += arr(358, y + 15, 404, y + 15, row === k) + `<text x="430" y="${y + 23}" class="big">${n(r.scores[k])}</text>`;
      if (i >= 4) o += arr(454, y + 15, 504, y + 15, i === 4) + `<text x="530" y="${y + 23}" class="big">${n(r.scaled[k])}</text>`;
      if (i >= 5) o += arr(554, y + 15, 594, y + 15, i === 5) + `<rect x="598" y="${y - 2}" width="64" height="34" rx="6" class="cell2"/><rect x="598" y="${y - 2}" width="${64 * r.weights[k]}" height="34" rx="6" class="fill"/><text x="630" y="${y + 22}" class="big">${pc(r.weights[k])}</text>`;
      if (i === 0 || i >= 6) o += `<rect x="715" y="${y}" width="40" height="${C}" rx="5" class="cell2 ${i === 6 ? 'hot' : ''}"/><text x="735" y="${y + 20}" class="${i === 6 ? 'inv' : ''}">${V[k]}</text>`;
      if (i >= 6) o += `<text x="689" y="${y + 21}" class="big">×</text>` + arr(760, y + 15, 838, qy + 15, i >= 6, 1.5 + r.weights[k] * 11) + `<text x="${k === 1 ? 782 : 796}" y="${y + (k === 0 ? 4 : k === 1 ? 34 : 42)}" class="sm">${r.parts[k].toFixed(2)}</text>`;
    });
    o += `<text x="75" y="${qy - 8}" class="wd">it</text>` + vec(12, qy, q, 'cell', true);
    if (i >= 7) o += `<circle cx="872" cy="${qy + 15}" r="31" class="out"/><text x="872" y="${qy + 22}" class="big inv">${n(r.out, 1)}</text>`;
    pic.innerHTML = `<svg viewBox="0 0 912 330" class="att" role="img" aria-label="Attention computation, stage ${i + 1} of 8"><defs><marker id="aa" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="13" markerHeight="13" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--hi)"/></marker></defs>${o}</svg>`;
    pic.scrollLeft = (pic.scrollWidth - pic.clientWidth) * [0, 0.15, 0.15, 0.15, 0.6, 0.8, 1, 1][i]; // בנייד: עוקבים אחרי השלב
    const best = Math.max(...r.scores), top = WORDS.filter((_, k) => r.scores[k] === best).map(w => `“${w}”`), dot = k => `<bdi dir="ltr" class="nw">${q.map((x, j) => `${x}×${K[k][j]}`).join(' + ')} = ${n(r.scores[k])}</bdi>`;
    say.innerHTML = [
      'Every word produces three vectors. “it” sends a <b>query</b>: what am I looking for? Every other word answers with a <b>key</b>, what I have to offer, and a <b>value</b>, the information I will pass on.',
      ...WORDS.map((w, k) => `Compare the query with the key of “${w}”. Multiply number by number and add up:<br>${dot(k)}`),
      'Divide by the square root of the key length, √4 = 2, so the numbers do not get too large.',
      `Softmax turns the numbers into percentages that add up to 100%. The numbers here are rounded. ${top.length === WORDS.length ? 'All three words get the same percentage.' : top.length > 1 ? `The words ${top.join(' and ')} share the highest percentage.` : `The word ${top[0]} gets the highest percentage.`}`,
      'Each percentage multiplies the value of its word. A wider arrow means a higher percentage.',
      `Add the parts: <span class="nw">${r.parts.map(p => p.toFixed(2)).join(' + ')} = ${r.parts.reduce((a, p) => a + +p.toFixed(2), 0).toFixed(2)}</span>. This weighted sum is the new representation of “it”.`][i];
  }
  // ההערה: אותו חישוב כמטריצות, עם המספרים שבהדמיה
  const grid = (rows, hot) => `<div class="mx" style="grid-template-columns:repeat(${rows[0].length},auto)">${rows.flat().map(v => `<i class="${hot ? 'hot' : ''}">${v}</i>`).join('')}</div>`;
  const box = (label, size, g) => `<div><span class="lab"><b>${label}</b> · ${size}</span>${g}</div>`, sign = t => `<b class="sign">${t}</b>`;
  function matrices() {
    real.innerHTML = `<h4>In a real model, think of this as matrices</h4>
      <p>The model does not go word by word. All the keys are stacked into one matrix, K, and the three dot products above are one multiplication:</p>
      <div class="eq">${box('query of “it”', '1 × 4', grid([q], true))}${sign('×')}${box('K<sup>T</sup>, a column per word', '4 × 3', grid(q.map((_, j) => K.map(k => k[j]))))}${sign('=')}${box('scores', '1 × 3', grid([r.scores.map(v => n(v))], true))}</div>
      <p>Every word has a query too. Stack all of them into Q, and one multiplication gives the whole table: a row for every word that looks, and a column for every word it looks at. What you saw above is a single row of it. In the full version each value is also a vector, so the values form a matrix V:</p>
      <p class="eqn">Attention(Q, K, V) = softmax(Q·K<sup>T</sup> / √d) · V</p>
      <p class="note">d is the length of a key: 4 here. In GPT-3 there are 2,048 tokens and each head uses vectors of length 128, so Q and K are 2,048 × 128 and the table is 2,048 × 2,048, for each of the 96 heads. GPUs are built for exactly this kind of large matrix multiplication.</p>`;
  }
  const build = () => { r = Attention.attend(q, K, V); matrices(); };
  build(); pl = api.player(ph, { count: 8, draw, ms: 3800 }); pl.go(7);
  const f = api.make('fieldset', '', '<legend>Change the query of “it” and watch the percentages move</legend>'), row = api.make('div', 'row'); row.dir = 'ltr';
  const cells = q.map((_, j) => { const b = api.make('button'); b.type = 'button'; b.onclick = () => { q[j] = (q[j] + 1) % 4; paint(); }; row.append(b); return b; });
  const reset = api.make('button', '', 'Reset'); reset.type = 'button'; reset.onclick = () => { q = [...Q0]; paint(); }; row.append(reset);
  function paint() { cells.forEach((b, j) => { b.textContent = q[j]; b.setAttribute('aria-label', `Number ${j + 1} in the query: ${q[j]}. Press to increase`); }); build(); pl.go(pl.at); }
  f.append(row); ctl.append(f); paint(); return pl.stop;
};
