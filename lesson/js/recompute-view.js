window.recomputeSim = function (el, api) {
  const { make, choice, player } = api;
  const sim = make('section', 'sim', `
    <h3>Activation recomputation: save memory or save work?</h3>
    <p>Follow one microbatch through ${Recompute.layers} layers. With checkpoints, the model keeps the input of each group of ${Recompute.segmentSize} layers and recreates the intermediate activations during the backward pass.</p>
    <p class="note">One saved input or set of intermediate activations counts as one unit in this illustration. Real sizes vary. The count covers activation storage only.</p>`);
  const controls = make('div', 'ctl');
  const playerSlot = make('div');
  const description = make('p', 'say');
  const facts = make('div', 'facts');
  facts.setAttribute('role', 'status');
  const grid = make('ol');
  grid.setAttribute('aria-label', 'Activation storage by layer');
  grid.setAttribute('role', 'list');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,120px),1fr));' +
    'gap:8px;padding:0;list-style:none';
  sim.append(controls, playerSlot, description, grid, facts);
  el.append(sim);

  let checkpointing = false;
  let playback;
  function draw(frame) {
    const { phase, layer, forwards, memory, peak, activations, checkpoints } = frame;
    const text = {
      start: 'Ready for the forward pass.',
      forward: checkpointing
        ? `Forward through layer ${layer}. Keep the input only if this layer starts a checkpoint group.`
        : `Forward through layer ${layer}. Save its activations for the backward pass.`,
      recompute: `Run forward through layer ${layer} again. Keep the activations for this group until backward uses them.`,
      backward: `Run backward through layer ${layer}. Release the saved data that this layer no longer needs.`,
      done: 'The backward pass is complete. All saved activations and checkpoints have been released.',
    };
    description.textContent = text[phase];
    grid.replaceChildren(...Array.from({ length: Recompute.layers }, (_, index) => {
      const id = index + 1;
      const saved = [checkpoints.includes(id) && 'Input checkpoint', activations.includes(id) && 'Activations'].filter(Boolean);
      const activity = layer === id ? text[phase].split('.')[0] : '';
      const tile = make('li', '', `<strong>Layer ${id}</strong><br>${saved.join('<br>') || 'Nothing saved'}`);
      if (activity) tile.setAttribute('aria-label', `Layer ${id}. ${saved.join(' and ') || 'Nothing saved'}. ${activity}.`);
      tile.style.cssText = 'margin:0;padding:8px;border:1px solid var(--line);border-radius:8px;' +
        (saved.length ? 'background:var(--soft);' : '') +
        (layer === id ? 'outline:2px solid var(--ink);outline-offset:-2px' : '');
      return tile;
    }));
    facts.innerHTML = `<div><b>${memory}</b><span>Activation units stored</span></div>
      <div><b>${peak}</b><span>Peak units stored so far</span></div>
      <div><b>${forwards}</b><span>Layer forward operations so far</span></div>`;
  }

  function start() {
    playback?.stop();
    playerSlot.replaceChildren();
    const { frames } = Recompute.run(checkpointing);
    playback = player(playerSlot, { count: frames.length, draw: index => draw(frames[index]) });
  }
  choice(controls, {
    legend: 'Activation storage strategy',
    options: [{ v: false, t: 'Save all activations' }, { v: true, t: 'Use checkpoints' }],
    value: checkpointing,
    onChange(v) { checkpointing = v; start(); },
  });
  start();
  Talk.discuss(sim, api, {
    q: 'When is the second forward pass worth the extra work?',
    a: ['Memory', 'Check how much activation storage each strategy needs at its peak.'],
    b: ['Computation', 'Compare the total forward operations. What could you do with the memory that was freed?'],
  });
  return () => { playback.stop(); sim.remove(); };
};
