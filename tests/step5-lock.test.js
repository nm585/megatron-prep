// הסימולטור של צעד 5 נעול: רק נבו משנה אותו. אם הבדיקה נכשלת, מחזירים את הקובץ ולא מעדכנים את הערך כאן.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

test('the step 5 simulator is unchanged (only Nevo may change it)', () => {
  const text = readFileSync(join(__dirname, '../lesson/js/partition-view.js'), 'utf8').replace(/\r\n/g, '\n');
  assert.equal(createHash('sha256').update(text).digest('hex'), '7415e13c76f0f82106e1cab21e0d89720926e8e7039a237f0e31539273ca194b');
});
