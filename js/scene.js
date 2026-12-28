/* Three.js view: boards, metal screws, lights, camera, animations */
(function () {
'use strict';
let renderer, scene, camera, group, boards = [], screws = [], tweens = [], sparks = [], onPick, el;
let yaw = -.35, pitch = -.45, dist = 12;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const WOOD = ['#c98b4e', '#e0685f', '#4fa3d9', '#62b87a', '#b07ad8', '#e8b64c', '#d9779f', '#5ec2b7', '#a9693c'];
function grain(color) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 5) {
    g.strokeStyle = `rgba(60,25,5,${.08 + Math.random() * .16})`; g.lineWidth = 1 + Math.random() * 2;
    g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 14, 170, y - 14, 256, y); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.3, .3);
  return t;
}
function init(canvas, pick) {
  el = canvas; onPick = pick;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(40, 1, .1, 100);
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x3a2455, .75));
  const sun = new THREE.DirectionalLight(0xfff1dd, .85);
  sun.position.set(-4, 6, 9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
  sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -.001; scene.add(sun);
  const rim = new THREE.PointLight(0x66ccff, .7); rim.position.set(5, -3, 4); scene.add(rim);
  group = new THREE.Group(); scene.add(group);
  const pts = new Map(); let moved = 0, pinch = 0;
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; pinch = 0; });
  canvas.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 1) { yaw = clamp(yaw + dx * .008, -1.3, 1.3); pitch = clamp(pitch + dy * .008, -1.2, 1.2); }
    else {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) zoom(pinch / d); pinch = d; moved += 20;
    }
  });
  const end = e => { if (pts.delete(e.pointerId) && e.type === 'pointerup' && !pts.size && moved < 9) tap(e); pinch = 0; };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : .9); }, { passive: false });
  requestAnimationFrame(frame);
}
const zoom = f => { dist = clamp(dist * f, 7, 24); };
function tap(e) {
  const r = el.getBoundingClientRect(), ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
  const hit = ray.intersectObjects([...boards, ...screws].filter(o => o.visible && !o.userData.leaving), true)[0];
  let o = hit && hit.object;
  while (o && o.userData.screw === undefined) o = o.parent;
  if (o) onPick(o.userData.screw);
}
function mesh(geo, mat, parent) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
function load(level) {
  group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
  group.clear(); tweens = []; sparks = []; yaw = -.35; pitch = -.45;
  boards = level.boards.map((b, i) => {
    const shape = new THREE.Shape(b.pts.map(p => new THREE.Vector2(p[0], p[1])));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: .2, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 });
    const m = mesh(geo, new THREE.MeshStandardMaterial({ map: grain(WOOD[(level.n + i) % WOOD.length]), roughness: .65, transparent: true }), group);
    m.position.z = i * .34; return m;
  });
  screws = level.screws.map((s, i) => {
    const g = new THREE.Group(), z = s.board * .34 + .27;
    const metal = new THREE.MeshStandardMaterial({ color: Levels.COLORS[s.color], metalness: .6, roughness: .28 });
    const dark = new THREE.MeshStandardMaterial({ color: '#2b2438', metalness: .8, roughness: .5 });
    const up = m => { m.rotation.x = Math.PI / 2; return m; };
    up(mesh(new THREE.CylinderGeometry(.19, .21, .12, 24), metal, g)).position.z = .04;
    up(mesh(new THREE.CylinderGeometry(.08, .06, .34, 12), dark, g)).position.z = -.17;
    mesh(new THREE.BoxGeometry(.22, .05, .03), dark, g).position.z = .11;
    mesh(new THREE.BoxGeometry(.05, .22, .03), dark, g).position.z = .11;
    g.position.set(s.x, s.y, z); g.userData = { screw: i, z }; group.add(g);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(.1, 20), new THREE.MeshBasicMaterial({ color: '#1c1028' }));
    hole.position.set(s.x, s.y, .256); boards[s.board].add(hole); hole.position.z = .256;
    return g;
  });
}
/* Make the meshes match the game state. */
function sync(level, st, selected) {
  screws.forEach((g, i) => {
    const gone = !!st.gone[i];
    if (gone && g.visible && !g.userData.leaving) {
      g.userData.leaving = true;
      burst(g.position);
      tween(450, k => { if (g.userData.leaving) { g.position.z = g.userData.z + k * 1.4; g.rotation.z = k * 14; g.scale.setScalar(1 - k * k); } }, () => { if (g.userData.leaving) g.visible = false; });
    } else if (!gone) {
      g.userData.leaving = false; g.visible = true; g.scale.setScalar(selected === i ? 1.3 : 1); g.rotation.z = 0;
      g.position.z = g.userData.z + (selected === i ? .25 : 0);
    }
  });
  boards.forEach((m, b) => {
    const up = Levels.standing(level, st.gone, b), left = level.screws.filter((s, i) => s.board === b && !st.gone[i]).length;
    if (!up && m.visible && !m.userData.leaving) {
      m.userData.leaving = true;
      const spin = b % 2 ? 1 : -1;
      tween(900, k => { if (m.userData.leaving) { m.position.set(spin * k, -9 * k * k, b * .34 + k * 2); m.rotation.set(k * 2, k, spin * k); m.material.opacity = 1 - k * k; } }, () => { if (m.userData.leaving) m.visible = false; });
    } else if (up) {
      const changed = m.userData.left > left;
      m.userData.leaving = false; m.visible = true; m.material.opacity = 1; m.rotation.set(0, 0, 0); m.position.set(0, 0, b * .34);
      if (changed && left === 1) tween(700, k => { m.rotation.x = Math.sin(k * 18) * .06 * (1 - k); }, () => { m.rotation.x = 0; });
    }
    m.userData.left = left;
  });
}
function tween(ms, step, done) { tweens.push({ t: performance.now(), ms, step, done }); }
function burst(p) {
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 6), new THREE.MeshBasicMaterial({ color: '#ffe59a' }));
    m.position.copy(p); group.add(m); const a = i / 10 * Math.PI * 2;
    sparks.push(m); tween(400, k => { m.position.x += Math.cos(a) * .03 * (1 - k); m.position.y += Math.sin(a) * .03 * (1 - k); m.scale.setScalar(1 - k); }, () => group.remove(m));
  }
}
function flash(i) { const g = screws[i]; tween(1200, k => g.scale.setScalar(1 + .45 * Math.abs(Math.sin(k * 9))), () => g.scale.setScalar(1)); }
function shake(i) { const g = screws[i], x = g.position.x; tween(300, k => { g.position.x = x + Math.sin(k * 30) * .08 * (1 - k); }, () => { g.position.x = x; }); }
function frame(now) {
  requestAnimationFrame(frame);
  const w = el.clientWidth, h = el.clientHeight;
  if (!w || !h) return;
  const size = renderer.getSize(new THREE.Vector2());
  if (size.x !== w || size.y !== h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  tweens.slice().forEach(t => { const k = Math.min(1, (now - t.t) / t.ms); t.step(k); if (k === 1) { tweens.splice(tweens.indexOf(t), 1); if (t.done) t.done(); } });
  camera.position.set(0, 0, dist * Math.max(1, .85 / camera.aspect)); camera.lookAt(0, 0, 0);
  group.rotation.set(pitch, yaw, 0);
  renderer.render(scene, camera);
}
window.Scene3D = { init, load, sync, flash, shake, zoom };
})();
