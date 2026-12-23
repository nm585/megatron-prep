// אחראי: Codex. כל סיבוב קורא מהמצב הקודם ומחשב את הנתונים שהתקבלו.
(function (root) {
  'use strict';

  const input = [[1], [2], [3], [4]];

  function frames(operation) {
    const result = [{ values: input.map(values => values.slice()), transfers: [] }];
    if (operation === 'send') {
      const transfers = [[0, 2], [1, 3]];
      const values = result[0].values.map(cell => cell.slice());
      for (const [from, to] of transfers) values[to].push(...input[from]);
      result.push({ values, transfers });
      return result;
    }
    if (operation !== 'reduce' && operation !== 'gather') throw new RangeError('Unknown operation');

    // First combine neighbors, then exchange with the other pair.
    for (const stride of [1, 2]) {
      const previous = result.at(-1).values;
      const transfers = previous.map((_, to) => [to ^ stride, to]);
      const values = transfers.map(([from, to]) => {
        if (operation === 'reduce') return [previous[from][0] + previous[to][0]];
        return [...previous[to], ...previous[from]].sort((a, b) => a - b);
      });
      result.push({ values, transfers });
    }
    return result;
  }

  const Collectives = { frames };
  root.Collectives = Collectives;
  if (typeof module !== 'undefined') module.exports = Collectives;
})(globalThis);
