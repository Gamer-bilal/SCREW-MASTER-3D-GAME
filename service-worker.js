const V = 'screwmaster-v1';
const FILES = ['./', 'index.html', 'css/style.css', 'js/levels.js', 'js/scene.js', 'js/app.js', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png', 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('screwmaster-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET') e.respondWith(caches.match(e.request).then(h => h || fetch(e.request))); });
