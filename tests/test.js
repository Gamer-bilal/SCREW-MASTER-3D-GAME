const assert = require('assert'), L = require('../js/levels.js');
const seen = new Set();
for (let n = 1; n <= L.TOTAL; n++) {
  const lv = L.build(n);
  seen.add(JSON.stringify(lv.boards));
  let st = L.newState();
  assert(lv.screws.length >= 3 && lv.screws.length % 3 === 0, 'count ' + n);
  for (const i of lv.solution) { st = L.take(lv, st, i, st.tray.indexOf(null)); assert(st && !L.lost(lv, st), 'stuck ' + n); }
  assert(L.won(lv, st) && st.tray.every(v => v === null), 'not won ' + n);
}
assert.strictEqual(seen.size, L.TOTAL);
const a = L.build(150); console.log('150 distinct levels solved. Level 1 screws:', L.build(1).screws.length, 'Level 150:', a.boards.length, 'boards,', a.screws.length, 'screws');
