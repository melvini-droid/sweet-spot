/* Sweet Spot · service worker : l'appli s'ouvre sans réseau.
   Fichiers de l'appli : réseau d'abord (toujours la dernière version en ligne), cache sinon.
   Bibliothèque 3D et polices (CDN) : cache d'abord, elles ne changent pas. */
const CACHE = 'sweetspot-2.6.0';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'js/core.js', 'js/data.js', 'js/scene.js', 'js/app.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'];
const CDN = 'https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL).then(() => c.add(new Request(CDN, { mode: 'cors' })).catch(() => {}))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    // no-cache : toujours redemander au serveur s'il y a plus récent (GitHub autorise sinon 10 min de cache)
    e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('index.html'))));
  } else if (/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(u.host)) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })));
  }
});
