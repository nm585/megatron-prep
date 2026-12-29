// הסימולטור של צעד 5 נעול: רק נבו משנה אותו. אם הבדיקה נכשלת, מחזירים את הקובץ ולא מעדכנים את הערך כאן.
// 29.12.2026: נבו פתח את הנעילה לשינוי אחד (סדר p · t · d, שמות מהמאמר, סוג התקשורת בריחוף), והיא נסגרה שוב עם הערך החדש.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

test('the step 5 simulator is unchanged (only Nevo may change it)', () => {
  const text = readFileSync(join(__dirname, '../lesson/js/partition-view.js'), 'utf8').replace(/\r\n/g, '\n');
  assert.equal(createHash('sha256').update(text).digest('hex'), 'cc154cbd9e4a71ff4c4c34f8c11d5a4fba87401e9d0185cd0703699488e7cd26');
});
