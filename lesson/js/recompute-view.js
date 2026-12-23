window.recomputeSim = function (el, api) {
  const { make, choice, player } = api;
  const sim = make('section', 'sim part recompute', `
    <h3>Activation recomputation: save memory or save work?</h3>
    <p>Follow one microbatch through ${Recompute.layers} layers. With checkpoints, the model keeps the input of each group of ${Recompute.segmentSize} layers and recreates the intermediate activations during the backward pass.</p>`);
  const controls = make('div', 'ctl');
  const playerSlot = make('div');
  const description = make('p', 'say');
  const facts = make('div', 'facts');
  facts.setAttribute('role', 'status');
  const net = make('div', 'net');
  const layerInfo = make('p', 'note');
  layerInfo.setAttribute('role', 'status');
  const legend = make('p', 'note', 'A = intermediate activations. C = input checkpoint. Each stored set counts as one unit in this example. Select a layer to inspect what it keeps.');
  sim.append(controls, playerSlot, description, net, legend, layerInfo, facts);
  el.append(sim);

  const layerIds = Array.from({ length: Recompute.layers }, (_, i) => i + 1);
  const checkpointIds = layerIds.filter(id => (id - 1) % Recompute.segmentSize === 0);
  const layerPosition = id => ({ x: 8 + ((id - 1) % 4) * 148, y: 44 + Math.floor((id - 1) / 4) * 104 });
  const itemOrigin = id => {
    const { x, y } = layerPosition(id);
    return { x: x + 44, y: y + 49 };
  };
  const memoryPosition = i => ({ x: 22 + i * 69, y: 295 });
  const checkpointsY = 342;

  const layers = layerIds.map(id => {
    const { x, y } = layerPosition(id);
    return `<g class="hit" data-g="${id}" tabindex="0" role="button" aria-pressed="false" aria-label="Layer ${id}">
      <rect class="layer" x="${x}" y="${y}" width="140" height="96" rx="10" fill="var(--soft)" stroke="var(--line)" stroke-width="2"/>
      <text x="${x + 70}" y="${y + 36}" style="font-size:22px">Layer ${id}</text>
      <rect class="hb" x="${x}" y="${y}" width="140" height="96" rx="10"/>
    </g>`;
  }).join('');
  const slot = ({x, y}) => `<rect x="${x}" y="${y}" width="53" height="36" rx="6" fill="var(--bg)" stroke="var(--line)"/>`;
  const piece = (kind, id, fill) => `<g class="memory-piece" pointer-events="none" aria-hidden="true" opacity="0">
    <rect width="53" height="36" rx="6" fill="${fill}" stroke="var(--ink)"/>
    <text x="26.5" y="25" style="font-size:20px">${kind}${id}</text></g>`;
  net.innerHTML = `<svg viewBox="0 0 600 390" style="min-width:0" role="group" aria-label="Eight model layers and activation memory">
    <text x="300" y="26" style="font-size:24px">Model layers</text>
    ${layers}
    <rect x="8" y="257" width="584" height="129" rx="10" fill="var(--soft)" stroke="var(--line)"/>
    <text x="300" y="283" style="font-size:24px">Activation memory</text>
    ${layerIds.map((_, i) => slot(memoryPosition(i))).join('')}
    ${checkpointIds.map((_, i) => slot({ ...memoryPosition(i), y: checkpointsY })).join('')}
    ${layerIds.map(id => piece('A', id, 'var(--soft)')).join('')}
    ${checkpointIds.map(id => piece('C', id, 'var(--bg)')).join('')}
  </svg>`;

  const svg = net.firstElementChild;
  const tiles = [...svg.querySelectorAll('.hit')];
  const pieces = [...svg.querySelectorAll('.memory-piece')];
  const motion = Scene.mover(pieces);
  let checkpointing = false;
  let playback;
  let current;
  let selected = 1;

  function inspect() {
    tiles.forEach((tile, i) => {
      const id = layerIds[i];
      tile.setAttribute('aria-pressed', String(id === selected));
      tile.classList.toggle('me', id === selected);
      tile.querySelector('.layer').setAttribute('stroke', id === current.layer ? 'var(--ink)' : 'var(--line)');
    });
    const saved = [];
    if (current.checkpoints.includes(selected)) saved.push('the input checkpoint');
    if (current.activations.includes(selected)) saved.push('the intermediate activations');
    layerInfo.textContent = `Layer ${selected}: ${saved.length ? `memory holds ${saved.join(' and ')}.` : 'nothing is stored in activation memory.'}`;
  }

  function draw(frame) {
    current = frame;
    const { phase, layer, forwards, memory, peak, activations, checkpoints } = frame;
    const text = {
      start: 'Ready for the forward pass.',
      forward: checkpointing
        ? `Forward through layer ${layer}. Keep the input only if this layer starts a checkpoint group.`
        : `Forward through layer ${layer}. Move its activations into memory.`,
      recompute: `Run forward through layer ${layer} again. Store the recreated activations until backward uses them.`,
      backward: `Run backward through layer ${layer}. Release any saved data for that layer.`,
      done: 'The backward pass is complete. Activation memory is empty.',
    };
    description.textContent = text[phase];
    motion.go([
      ...layerIds.map((id, i) => activations.includes(id)
        ? { ...memoryPosition(i), o: 1 } : { ...itemOrigin(id), o: 0 }),
      ...checkpointIds.map((id, i) => checkpoints.includes(id)
        ? { ...memoryPosition(i), y: checkpointsY, o: 1 } : { ...itemOrigin(id), o: 0 }),
    ]);
    facts.innerHTML = `<div><b>${memory}</b><span>Activation units stored</span></div>
      <div><b>${peak}</b><span>Peak units stored so far</span></div>
      <div><b>${forwards}</b><span>Layer forward operations so far</span></div>`;
    inspect();
  }

  function start() {
    playback?.stop();
    playerSlot.replaceChildren();
    const { frames } = Recompute.run(checkpointing);
    playback = player(playerSlot, { count: frames.length, draw: index => draw(frames[index]) });
  }
  Scene.hits(svg, key => { selected = Number(key); inspect(); });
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
  return () => { playback.stop(); motion.stop(); sim.remove(); };
};
