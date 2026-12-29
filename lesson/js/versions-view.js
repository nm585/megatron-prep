// אחראי: Claude. למה צריך flush: באיזו גרסת משקולות כל קלט משתמש. החישוב ב-sims/versions.js.
window.versionsSim = function (el, api) {
  // לפי נבו (29.12.2026, דרישת המרצה): כמו פיגר 4 המלא במאמר: 4 devices, batch של 8 microbatches ואחריו 9 עד 16, ו-backward ארוך פי 2
  const P = 4, N = 16, B = 8, X0 = 84, RH = 54, Y0 = 34, HH = Y0 + P * RH + 12;
  let batch = 0, pick = 4, W = 0, C = 30;
  const sim = api.make('section', 'sim vers', '<h3>Simulator: which weights does each input see?</h3><p class="note">The pipeline of Figure 4 in the paper: 4 devices, a batch of 8 microbatches (1 to 8) and then the next batch (9 to 16). The backward pass takes twice as long as the forward pass. The big number is the microbatch. The small label is the version of the weights: v0 at the start, then v1 after one update, and so on.</p>');
  const ctl = api.make('div', 'ctl'), net = api.make('div', 'net'), lgd = api.make('p', 'lgd', '<span><i class="F"></i>Forward</span><span><i class="B"></i>Backward</span>'), say = api.make('p', 'say'), tab = api.make('div', 'tw');
  say.setAttribute('aria-live', 'polite'); sim.append(ctl, lgd, net, say, tab); el.append(sim);
  function draw() {
    const r = Versions.run({ p: P, n: N, batch }), seen = Versions.seen(r, pick), bad = seen.filter(v => v.forward !== v.backward); let o = '', lab = '';
    // לפי נבו (29.12.2026): הציור כולו נכנס לרוחב כשיש מקום. בנייד הוא נגלל, ו-Device נשאר קבוע משמאל
    C = Math.max(18, Math.min(30, Math.floor(((net.clientWidth || 1000) - X0 - 16) / r.total))); W = r.total * C + 12;
    for (let g = 0; g < P; g++) { lab += `<text x="4" y="${Y0 + g * RH + 29}" style="text-anchor:start">Device ${g + 1}</text>`; o += `<rect x="0" y="${Y0 + g * RH}" width="${r.total * C}" height="46" class="idle"/>`; }
    r.jobs.forEach(j => { const x = j.start * C, w = (j.end - j.start) * C, y = Y0 + j.gpu * RH, on = j.input === pick; o += `<g class="${on ? 'on' : 'off'}"><rect x="${x + 1}" y="${y}" width="${w - 2}" height="46" rx="4" class="${j.type}"/><text x="${x + w / 2}" y="${y + 20}" class="in">${j.input + 1}</text><text x="${x + w / 2}" y="${y + 38}" class="ver">v${j.version}</text></g>`; });
    r.flushes.forEach((t, k) => { const x = t * C, last = k === r.flushes.length - 1; o += `<path class="fl" d="M${x} ${Y0 - 8}V${HH - 8}"/><text x="${x}" y="18" style="text-anchor:${last ? 'end' : 'middle'}">Pipeline flush: update</text>`; });
    net.innerHTML = `<div class="vrow"><svg class="lab" width="${X0}" height="${HH}" style="width:${X0}px;height:${HH}px;min-width:0;max-width:none;flex:0 0 auto" aria-hidden="true">${lab}</svg><div class="vsc"><svg class="full" width="${W}" height="${HH}" style="width:${W}px;height:${HH}px;min-width:0;max-width:none" viewBox="0 0 ${W} ${HH}" role="img" aria-label="1F1B schedule of ${N} microbatches on ${P} devices, ${r.total} time units. Microbatch ${pick + 1} is highlighted">${o}</svg></div></div>`;
    const first = r.jobs.find(j => j.input === pick && j.gpu === 0 && j.type === 'F'); // בנייד: גוללים לקלט שנבחר
    const sc = net.querySelector('.vsc'); if (sc.scrollWidth > sc.clientWidth) sc.scrollLeft = Math.max(0, first.start * C - 40);
    const f = seen[0]; say.innerHTML = bad.length
      ? `On device 1, microbatch ${pick + 1} went forward with <b>v${f.forward}</b> and came back to <b>v${f.backward}</b>. Its gradient mixes two versions of the weights. This is not ordinary training.`
      : batch ? `Microbatch ${pick + 1} sees <b>v${f.forward}</b> everywhere, forward and backward. All the devices update together at the pipeline flush, when the pipeline is empty. The price is time: ${r.total} time units instead of ${Versions.run({ p: P, n: N }).total}.`
      : `Microbatch ${pick + 1} is safe: nothing was updated between its forward and backward passes. Now choose a later microbatch.`;
    tab.innerHTML = `<table><caption>Microbatch ${pick + 1}: weights on each device</caption><tr><th scope="col">Device</th><th scope="col">Forward</th><th scope="col">Backward</th><th scope="col">Same weights?</th></tr>${seen.map(v => `<tr><th scope="row">${v.gpu + 1}</th><td>v${v.forward}</td><td>v${v.backward}</td><td>${v.forward === v.backward ? 'Yes' : '<b class="no">No</b>'}</td></tr>`).join('')}</table>`;
  }
  api.choice(ctl, { legend: 'When do the weights change?', value: 0, options: [{ v: 0, t: 'After every microbatch' }, { v: B, t: 'Flush after every batch of 8' }], onChange: v => { batch = v; draw(); } });
  api.choice(ctl, { legend: 'Follow microbatch', value: pick, options: Array.from({ length: N }, (_, i) => ({ v: i, t: String(i + 1) })), onChange: v => { pick = v; draw(); } });
  draw();
};
