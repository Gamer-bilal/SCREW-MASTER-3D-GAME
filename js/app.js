/* Screens, saving, rewards, sound */
(function () {
'use strict';
const L = Levels, $ = s => document.querySelector(s), KEY = 'screwmaster.v1';
let save = { done: [], coins: 100, sound: true, music: false, daily: '', tutorial: false, current: null };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* unavailable */ }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* unavailable */ } };
const AWARDS = [['First turn', 'Finish 1 level', () => save.done.filter(Boolean).length >= 1], ['Apprentice', 'Finish 10 levels', () => save.done.filter(Boolean).length >= 10], ['Mechanic', 'Finish 50 levels', () => save.done.filter(Boolean).length >= 50], ['Screw master', 'Finish all 150', () => save.done.filter(Boolean).length >= 150], ['Daily worker', 'Finish a daily challenge', () => !!save.daily], ['Saver', 'Hold 500 coins', () => save.coins >= 500]];
let level, st, history, selected, id, ac, over = false;
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const next = () => { let n = 1; while (n < L.TOTAL && save.done[n]) n++; return n; };
function tone(f, ms = .12, vol = .12, type = 'triangle', at = 0) {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = ac || new AC(); if (ac.state === 'suspended') ac.resume();
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + ms);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + ms);
}
const sfx = (...f) => save.sound && f.forEach((x, i) => tone(x, .15, .12, 'triangle', i * .09));
let beat = 0;
setInterval(() => { if (save.music && ac && !document.hidden) tone([262, 330, 392, 494, 440, 392, 330, 294][beat++ % 8], .7, .035, 'sine'); }, 450);
const btn = (a, t, c = '') => `<button class="btn ${c}" data-a="${a}">${t}</button>`;
const modal = html => { $('#card').innerHTML = html; $('#modal').hidden = false; };
const close = () => { $('#modal').hidden = true; };
function show(name) {
  document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== name; });
  close(); document.querySelectorAll('.coins').forEach(e => { e.textContent = save.coins + ' coins'; });
}
function start(target, resume) {
  id = target;
  level = target === 'daily' ? L.build(40 + today() % 60, today()) : L.build(target);
  const c = save.current;
  if (resume && c && c.id === target && (target !== 'daily' || c.day === today())) { st = c.st; history = c.history; }
  else { st = L.newState(); history = []; }
  selected = null; over = false; show('game');
  Scene3D.load(level); render();
  say(L.lost(level, st) ? 'No empty holes. Undo or restart.' : save.tutorial ? 'Drag to rotate. Pinch or scroll to zoom.' : 'Tap a screw, then tap an empty hole. Three of one colour clear.');
}
const say = t => { $('#msg').textContent = t; };
function render() {
  $('#title').textContent = id === 'daily' ? 'Daily challenge' : 'Level ' + id;
  $('#left').textContent = level.screws.filter((_, i) => !st.gone[i]).length + ' screws left';
  $('#tray').innerHTML = st.tray.map((c, i) => `<button class="hole" data-slot="${i}" aria-label="${c === null ? 'Empty hole' : 'Filled hole'} ${i + 1}">${c === null ? '' : `<i style="background:${L.COLORS[c]}">✚</i>`}</button>`).join('');
  Scene3D.sync(level, st, selected);
}
function pick(i) {
  if (over) return;
  if (L.blocked(level, st.gone, i)) { Scene3D.shake(i); sfx(120); return say('Blocked: clear the board above first.'); }
  if (selected === i) return move(st.tray.indexOf(null));
  selected = i; sfx(500); say('Now tap an empty hole.'); render();
}
function move(slot) {
  if (over || selected === null) return;
  const n = L.take(level, st, selected, slot);
  if (!n) return;
  history.push(st);
  const cleared = n.tray.filter(v => v !== null).length < st.tray.filter(v => v !== null).length;
  st = n; selected = null; save.tutorial = true;
  save.current = { id, st, history, day: today() }; sfx(...(cleared ? [660, 880, 1100] : [320, 420])); say(cleared ? 'Three matched!' : '');
  render();
  if (L.won(level, st)) finish(); else if (L.lost(level, st)) { over = true; sfx(300, 220, 150); setTimeout(() => modal(`<h2>No empty holes</h2><p>Undo your last move or try again.</p>${btn('undo', 'Undo', 'main')}${btn('restart', 'Restart')}${btn('home', 'Home')}`), 600); }
  persist();
}
function finish() {
  over = true; save.current = null;
  let reward = 0;
  if (id === 'daily') { if (save.daily !== today()) { reward = 100; save.daily = today(); } }
  else if (!save.done[id]) { reward = 30; save.done[id] = 1; }
  save.coins += reward; persist(); sfx(523, 659, 784, 1047);
  const g = game => setTimeout(game, 1100), me = level;
  g(() => { if (level === me && !$('#game').hidden) modal(`<div class="stars">★★★</div><h2>Level complete</h2><p>+${reward} coins</p>${id !== 'daily' && id < L.TOTAL ? btn('next', 'Next level', 'main') : ''}${btn('levels', 'Levels')}${btn('home', 'Home')}`); });
}
const settings = () => modal(`<h2>Settings</h2>${btn('sound', 'Sound: ' + (save.sound ? 'on' : 'off'))}${btn('music', 'Music: ' + (save.music ? 'on' : 'off'))}${btn('close', 'Done', 'main')}`);
const actions = {
  play: () => { const c = save.current; if (c) start(c.id, true); else start(next()); },
  daily: () => start('daily', true),
  next: () => start(id + 1),
  home: () => show('home'),
  levels: () => {
    show('levels');
    $('#grid').innerHTML = Array.from({ length: L.TOTAL }, (_, k) => { const n = k + 1, open = n === 1 || save.done[n - 1] || save.done[n]; return `<button class="btn ${save.done[n] ? 'done' : ''}" data-level="${n}" ${open ? '' : 'disabled'}>${open ? n : '🔒'}</button>`; }).join('');
  },
  awards: () => modal(`<h2>Achievements</h2>${AWARDS.map(a => `<p class="${a[2]() ? '' : 'off'}"><b>${a[0]}</b><br>${a[1]}</p>`).join('')}${btn('close', 'Done', 'main')}`),
  settings,
  sound: () => { save.sound = !save.sound; persist(); sfx(600); settings(); },
  music: () => { save.music = !save.music; persist(); if (save.music) tone(392); settings(); },
  pause: () => modal(`<h2>Paused</h2>${btn('close', 'Resume', 'main')}${btn('restart', 'Restart')}${btn('settings', 'Settings')}${btn('home', 'Home')}`),
  close,
  restart: () => { save.current = null; start(id); persist(); },
  undo: () => {
    if (!history.length || (over && L.won(level, st))) return say('Nothing to undo.');
    st = history.pop(); over = false; selected = null; close(); save.current = { id, st, history, day: today() }; persist(); render();
  },
  hint: () => {
    const i = L.hint(level, st);
    if (over || i === undefined) return;
    if (save.coins < 20) return say('A hint costs 20 coins.');
    save.coins -= 20; persist(); Scene3D.flash(i); say('Try the flashing screw. Rotate if you cannot see it.');
  },
  zin: () => Scene3D.zoom(.85), zout: () => Scene3D.zoom(1.18)
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.slot !== undefined) move(+b.dataset.slot);
  else if (b.dataset.level) start(+b.dataset.level);
  else actions[b.dataset.a]();
});
addEventListener('load', () => {
  if (!window.THREE) { $('#load p').textContent = 'Could not load the 3D engine. Connect to the internet and reload.'; return; }
  try { Scene3D.init($('#view'), pick); } catch (e) { $('#load p').textContent = 'This device or browser does not support WebGL.'; return; }
  setTimeout(() => show('home'), 700);
});
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('service-worker.js').catch(() => {});
})();
