// אחראי: Codex. ספירות PTDP הן של ההדמיה, לא אומדן לזמן תקשורת.
(function (root) {
  'use strict';
  const ptdp = root.PTDP || require('./ptdp.js');

  const scenario = { gpus: 64, perServer: 8, perModel: 16 };
  const options = { p: [1, 2, 4, 8, 16], t: [1, 2, 4, 8, 16, 32, 64], d: [1, 2, 4, 8, 16, 32, 64] };

  function assess({ p, t, d }) {
    if (!options.p.includes(p) || !options.t.includes(t) || !options.d.includes(d)) {
      throw new RangeError('Unsupported parallel configuration');
    }
    const used = p * t * d;
    const fits = p * t >= scenario.perModel;
    const crossesServers = t > scenario.perServer;
    const microbatches = ptdp.MICRO;
    const match = used === scenario.gpus;
    // There is no reason to schedule a proposed allocation that exceeds the machine.
    const totals = used <= scenario.gpus ? ptdp.cluster({ p, t, d }).totals : null;
    return { used, match, fits, crossesServers, microbatches, bubble: (p - 1) / microbatches, totals };
  }

  const Challenge = { assess, options, scenario };
  root.Challenge = Challenge;
  if (typeof module !== 'undefined') module.exports = Challenge;
})(globalThis);
