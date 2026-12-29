const test = require('node:test'), assert = require('node:assert/strict');
const B = require('../js/sims/block.js'), R = B.run(), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);
const flat = (P, Q, e) => P.flat().forEach((v, i) => near(v, Q.flat()[i], e));

test('הצורות: 3×4 נכנס ויוצא, A היא 4×16 ו-B היא 16×4', () => {
  const shape = M => [M.length, M[0].length];
  assert.deepEqual(shape(R.X), [3, 4]); assert.deepEqual(shape(R.out), [3, 4]); assert.deepEqual(shape(B.A), [4, 16]); assert.deepEqual(shape(B.B), [16, 4]); assert.deepEqual(shape(R.Y), [3, 16]);
  for (const k of ['WQ', 'WK', 'WV', 'WO']) assert.deepEqual(shape(B[k]), [4, 4]);
});
test('הנרמול נותן לכל מילה ממוצע 0 וסטיית תקן 1', () => { for (const M of [R.N1, R.N2]) for (const row of M) { const q = B.stats(row); near(q.mean, 0); near(q.std, 1); } });
test('softmax: כל שורה מסתכמת ל-1, ומילים שבאות אחר כך מקבלות 0', () => { for (const h of R.heads) h.P.forEach((row, r) => { near(row.reduce((a, v) => a + v, 0), 1); row.forEach((v, c) => { if (c > r) assert.equal(v, 0); }); }); });
test('מילה לא משפיעה על המילים שלפניה, וכן משפיעה על מה שאחריה', () => {
  const X = B.X.map(r => [...r]); X[1] = [0, 3, 1, 2]; const S = B.run(X);
  flat([R.out[0]], [S.out[0]]); assert.notDeepEqual(R.out[2], S.out[2]);
});
test('ה-residual: הפלט הוא הקלט ועוד מה ששני החלקים הוסיפו', () => flat(R.out, R.X.map((row, r) => row.map((v, c) => v + R.att[r][c] + R.Z[r][c]))));
test('GeLU: ערכים ידועים', () => { near(B.gelu(0), 0, 1e-6); near(B.gelu(2), 1.9545, 1e-3); near(B.gelu(-1), -0.1587, 1e-3); });
test('חיתוך כמו במאמר: עמודות ואז שורות, וסכום החלקים שווה לתוצאה המלאה', () => {
  const cols = (M, a, b) => M.map(r => r.slice(a, b)), sum = (P, Q) => P.map((r, i) => r.map((v, j) => v + Q[i][j]));
  const mlp = [0, 8].map(a => B.mul(B.mul(R.N2, cols(B.A, a, a + 8)).map(r => r.map(B.gelu)), B.B.slice(a, a + 8))); flat(sum(...mlp), R.Z);
  const att = R.heads.map((h, k) => B.mul(h.out, B.WO.slice(k * 2, k * 2 + 2))); flat(sum(...att), R.att);
  R.heads.forEach((h, k) => flat(B.mul(R.N1, cols(B.WQ, k * 2, k * 2 + 2)), h.q));
});
test('משקולות ב-GPT-3: 12h² לבלוק, וב-96 בלוקים כמעט כל 175 המיליארד', () => { const w = B.weights(12288); assert.equal(w.total, w.attention + w.mlp); near(w.total * 96 / 1e9, 173.946, .001); });
test('החלפת המילה השנייה: השורה הראשונה לא משתנה, השנייה והשלישית כן', () => {
  const S = B.run(B.X2ND); flat([R.out[0]], [S.out[0]]);
  for (const r of [1, 2]) assert.ok(R.out[r].some((v, c) => Math.abs(v - S.out[r][c]) > .5));
});


test('each matrix retains a visible keyboard target throughout column-by-column reveal', () => {
  for (const cols of [2, 3, 4, 16]) for (let selected = 0; selected < cols; selected++) {
    assert.equal(B.focusColumn(selected, cols, -1), selected);
    for (let sweep = 0; sweep < cols; sweep++) {
      const target = B.focusColumn(selected, cols, sweep);
      assert.ok(target >= 0 && target <= sweep && target < cols);
      assert.equal(target, Math.min(selected, sweep));
    }
  }
});
test('attention uses full-precision shares, not the rounded percentages displayed in the picture', () => {
  const head = B.run().heads[1], shares = head.P[2];
  assert.equal(shares.map(v => Math.round(v * 100)).reduce((a,b) => a+b, 0), 101);
  near(shares.reduce((a,b) => a+b, 0), 1);
  near(head.out[2][0], shares.reduce((a,v,i) => a + v * head.v[i][0], 0));
  near(head.out[2][0], 0.44506, 1e-4);
});
test('ראש אחד: כל העמודות יחד, ואותן Q, K ו-V כמו עם שני ראשים', () => {
  const S = B.run(B.X, 1); assert.equal(S.heads.length, 1); flat(S.Q, R.Q); flat(S.K, R.K); flat(S.V, R.V); flat(S.heads[0].q, S.Q);
  S.heads[0].P.forEach(row => near(row.reduce((a, v) => a + v, 0), 1)); flat(S.out, S.X.map((row, r) => row.map((v, c) => v + S.att[r][c] + S.Z[r][c])));
});
test('הדוגמה: עם ראש אחד sat מסתכלת בעיקר על cat, ועם שניים כל ראש על מילה אחרת', () => {
  const top = h => h.P[2].indexOf(Math.max(...h.P[2])); assert.equal(top(B.run(B.X, 1).heads[0]), 1); assert.deepEqual(R.heads.map(top), [1, 0]);
});

test('two heads on two GPUs: each head times its rows of W_O gives a partial sum, and the two sums add up to the attention output', () => {
  const R = Block.run(Block.X, 2);
  const parts = R.heads.map((h, k) => Block.mul(h.out, Block.WO.slice(k * Block.D, (k + 1) * Block.D)));
  parts.forEach(p => { assert.equal(p.length, 3); assert.equal(p[0].length, 4); });
  R.att.forEach((row, i) => row.forEach((v, j) => assert.ok(Math.abs(parts[0][i][j] + parts[1][i][j] - v) < 1e-9)));
});
