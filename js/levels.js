/* Pure game rules and level generator (no DOM, no Three.js) */
(function (root) {
'use strict';
const TOTAL = 150, SLOTS = 5, TAU = Math.PI * 2;
const COLORS = ['#ff4d6d', '#ffb02e', '#37d67a', '#38bdf8', '#a66bff', '#ff7ad9', '#e8edf5'];
function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const polar = f => Array.from({ length: 72 }, (_, i) => { const a = i / 72 * TAU, r = f(a); return [r * Math.cos(a), r * Math.sin(a)]; });
const ngon = (n, rot = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU + rot; return [Math.cos(a), Math.sin(a)]; });
const SHAPES = {
  Heart: Array.from({ length: 60 }, (_, i) => { const t = i / 60 * TAU; return [16 * Math.sin(t) ** 3 / 16, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]; }),
  Circle: ngon(40), Square: ngon(4, Math.PI / 4), Triangle: ngon(3, Math.PI / 2), Hexagon: ngon(6),
  Star: Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? .55 : 1.15; return [r * Math.cos(a), r * Math.sin(a)]; }),
  Flower: polar(a => .85 + .25 * Math.cos(6 * a)),
  Gear: polar(a => Math.sin(10 * a) > 0 ? 1.08 : .86),
  Cat: [[-.9, 1.1], [-.4, .7], [.4, .7], [.9, 1.1], [1, .1], [.7, -.7], [0, -.95], [-.7, -.7], [-1, .1]],
  Fish: [[-1.2, .7], [-.6, .15], [0, .65], [.7, .5], [1.2, 0], [.7, -.5], [0, -.65], [-.6, -.15], [-1.2, -.7]],
  Puzzle: [[-.8, -.8], [.8, -.8], [.8, -.25], [1.2, -.3], [1.2, .3], [.8, .25], [.8, .8], [.25, .8], [.3, 1.2], [-.3, 1.2], [-.25, .8], [-.8, .8]],
  Cross: [[-.4, 1.15], [.4, 1.15], [.4, .4], [1.15, .4], [1.15, -.4], [.4, -.4], [.4, -1.15], [-.4, -1.15], [-.4, -.4], [-1.15, -.4], [-1.15, .4], [-.4, .4]]
};
const NAMES = Object.keys(SHAPES);
function segDist(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
}
const edge = (p, x, y) => Math.min(...p.map((a, i) => segDist(x, y, a, p[(i + 1) % p.length])));
function inside(p, x, y) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
}
function build(n, seed = n * 977 + 11) {
  const r = rng(seed), count = Math.min(9, 2 + Math.floor(n / 14));
  const boards = [], screws = [];
  for (let b = 0; b < count; b++) {
    const name = NAMES[(n + b * (1 + n % 5)) % NAMES.length];
    const size = b === 0 ? 2.3 : 1.05 + r() * .65, rot = r() * TAU;
    const spread = b === 0 ? 0 : 1.4, a = r() * TAU;
    const cx = Math.cos(a) * spread * r(), cy = Math.sin(a) * spread * r();
    const pts = SHAPES[name].map(([x, y]) => [cx + size * (x * Math.cos(rot) - y * Math.sin(rot)), cy + size * (x * Math.sin(rot) + y * Math.cos(rot))]);
    let placed = 0;
    for (let k = 0; k < 500 && placed < 3 + (n + b) % 2; k++) {
      const x = cx + (r() * 2.4 - 1.2) * size, y = cy + (r() * 2.4 - 1.2) * size;
      if (inside(pts, x, y) && edge(pts, x, y) > .24 && screws.every(s => Math.hypot(s.x - x, s.y - y) > .5)) { screws.push({ x, y, board: boards.length }); placed++; }
    }
    if (placed) boards.push({ name, pts });
  }
  while (screws.length % 3) screws.pop();
  const level = { n, boards: boards.filter((_, b) => screws.some(s => s.board === b)), screws };
  screws.forEach(s => { s.board = level.boards.indexOf(boards[s.board]); });
  /* Colour screws in triples along one valid removal order, so a solution always exists. */
  const gone = [], order = [];
  while (order.length < screws.length) {
    const open = screws.map((_, i) => i).filter(i => !gone[i] && !blocked(level, gone, i));
    const i = open[Math.floor(r() * open.length)];
    gone[i] = true; order.push(i);
  }
  const colors = Math.min(COLORS.length, 3 + Math.floor(n / 25));
  let c = 0;
  order.forEach((i, k) => { if (k % 3 === 0) c = Math.floor(r() * colors); screws[i].color = c; });
  level.solution = order;
  return level;
}
const standing = (level, gone, b) => level.screws.some((s, i) => s.board === b && !gone[i]);
function blocked(level, gone, i) {
  const s = level.screws[i];
  return level.boards.some((bd, b) => b > s.board && standing(level, gone, b) && (inside(bd.pts, s.x, s.y) || edge(bd.pts, s.x, s.y) < .16));
}
const newState = () => ({ gone: [], tray: Array(SLOTS).fill(null) });
function take(level, st, i, slot) {
  if (st.gone[i] || st.tray[slot] !== null || blocked(level, st.gone, i)) return null;
  const next = { gone: st.gone.slice(), tray: st.tray.slice() }, c = level.screws[i].color;
  next.gone[i] = true; next.tray[slot] = c;
  if (next.tray.filter(v => v === c).length === 3) next.tray = next.tray.map(v => v === c ? null : v);
  return next;
}
const won = (level, st) => level.screws.every((_, i) => st.gone[i]);
const lost = (level, st) => !won(level, st) && st.tray.every(v => v !== null);
function hint(level, st) {
  const open = level.screws.map((_, i) => i).filter(i => !st.gone[i] && !blocked(level, st.gone, i));
  const score = i => { const c = level.screws[i].color; return st.tray.filter(v => v === c).length * 10 + open.filter(j => level.screws[j].color === c).length; };
  return open.sort((a, b) => score(b) - score(a))[0];
}
const api = { TOTAL, SLOTS, COLORS, build, blocked, standing, newState, take, won, lost, hint };
if (typeof module !== 'undefined') module.exports = api; else root.Levels = api;
})(this);
