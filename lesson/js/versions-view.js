// אחראי: Claude. למה צריך flush: באיזו גרסת משקולות כל קלט משתמש. החישוב ב-sims/versions.js.
window.versionsSim = function (el, api) {
  const P = 3, N = 8, B = 4, C = 38, X0 = 66, RH = 58, Y0 = 34, W = X0 + 24 * C + 10, HH = Y0 + P * RH + 12;
  let batch = 0, pick = 4;
  const sim = api.make('section', 'sim vers', '<h3>Simulator: which weights does each input see?</h3><p class="note">A pipeline with three GPUs and eight inputs. The big number is the input. The small label is the version of the weights: v0 at the start, then v1 after one update, and so on.</p>');
  const ctl = api.make('div', 'ctl'), net = api.make('div', 'net'), lgd = api.make('p', 'lgd', '<span><i class="F"></i>Forward</span><span><i class="B"></i>Backward</span>'), say = api.make('p', 'say'), tab = api.make('div', 'tw');
  say.setAttribute('aria-live', 'polite'); sim.append(ctl, lgd, net, say, tab); el.append(sim);
  function draw() {
    const r = Versions.run({ p: P, n: N, batch }), seen = Versions.seen(r, pick), bad = seen.filter(v => v.forward !== v.backward); let o = '';
    for (let g = 0; g < P; g++) o += `<text x="30" y="${Y0 + g * RH + 31}">GPU ${g + 1}</text><rect x="${X0}" y="${Y0 + g * RH}" width="${r.total * C}" height="48" rx="6" class="idle"/>`;
    r.jobs.forEach(j => { const x = X0 + j.time * C, y = Y0 + j.gpu * RH, on = j.input === pick; o += `<g class="${on ? 'on' : 'off'}"><rect x="${x + 1}" y="${y}" width="${C - 2}" height="48" rx="5" class="${j.type}"/><text x="${x + C / 2}" y="${y + 21}" class="in">${j.input + 1}</text><text x="${x + C / 2}" y="${y + 40}" class="ver">v${j.version}</text></g>`; });
    if (batch) for (let k = 1; k * B <= N; k++) { const x = X0 + r.total / (N / B) * k * C; o += `<path class="fl" d="M${x} ${Y0 - 8}V${HH - 8}"/><text x="${x}" y="18" text-anchor="${k * B === N ? 'end' : 'middle'}" style="text-anchor:${k * B === N ? 'end' : 'middle'}">update</text>`; }
    net.innerHTML = `<svg viewBox="0 0 ${W} ${HH}" role="img" aria-label="Schedule of ${N} inputs on ${P} GPUs. ${r.total} time slots. Input ${pick + 1} is highlighted">${o}</svg>`;
    const first = r.jobs.find(j => j.input === pick && j.gpu === 0 && j.type === 'F'); // בנייד: גוללים לקלט שנבחר
    net.scrollLeft = (X0 + first.time * C - 90) * net.scrollWidth / W;
    const f = seen[0]; say.innerHTML = bad.length
      ? `On GPU ${f.gpu + 1}, input ${pick + 1} went forward with <b>v${f.forward}</b> and came back to <b>v${f.backward}</b>. Its gradient mixes two versions of the weights. This is not ordinary training.`
      : batch ? `Input ${pick + 1} sees <b>v${f.forward}</b> everywhere, forward and backward. All the GPUs update together, after the pipeline is empty. The price is time: ${r.total} slots instead of ${Versions.run({ p: P, n: N }).total}.`
      : `Input ${pick + 1} is safe: nothing was updated between its forward and backward passes. Now choose a later input.`;
    tab.innerHTML = `<table><caption>Input ${pick + 1}: weights on each GPU</caption><tr><th scope="col">GPU</th><th scope="col">Forward</th><th scope="col">Backward</th><th scope="col">Same weights?</th></tr>${seen.map(v => `<tr><th scope="row">${v.gpu + 1}</th><td>v${v.forward}</td><td>v${v.backward}</td><td>${v.forward === v.backward ? 'Yes' : '<b class="no">No</b>'}</td></tr>`).join('')}</table>`;
  }
  api.choice(ctl, { legend: 'When do the weights change?', value: 0, options: [{ v: 0, t: 'After every input' }, { v: B, t: 'Flush after every 4 inputs' }], onChange: v => { batch = v; draw(); } });
  api.choice(ctl, { legend: 'Follow input', value: pick, options: Array.from({ length: N }, (_, i) => ({ v: i, t: String(i + 1) })), onChange: v => { pick = v; draw(); } });
  draw();
};
