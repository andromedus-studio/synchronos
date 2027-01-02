/* Synchronos — service worker : toujours la version en ligne quand il y a du réseau, copie locale sinon. */
const CACHE = 'synchronos-20270102-1320';
const FILES = ["touche%20sable.mp3", "logo_studio.webp", "app.js", "theme%20synchronos%201.mp3", "audio.js", "./", "index.html", "style.css", "manifest.webmanifest", "needle.svg", "clock_face.webp", "son1.mp3", "son2.mp3", "icon-192.png", "clock.js", "engine.js", "firebase-config.js", "game.js", "livre.js", "net.js", "online.js", "progress.js", "sand.js", "card_back_lunar.webp", "card_back_solar.webp", "card_lunar_01.webp", "card_lunar_02.webp", "card_lunar_03.webp", "card_lunar_04.webp", "card_lunar_05.webp", "card_lunar_06.webp", "card_lunar_07.webp", "card_lunar_08.webp", "card_lunar_09.webp", "card_lunar_10.webp", "card_lunar_11.webp", "card_lunar_12.webp", "card_solar_01.webp", "card_solar_02.webp", "card_solar_03.webp", "card_solar_04.webp", "card_solar_05.webp", "card_solar_06.webp", "card_solar_07.webp", "card_solar_08.webp", "card_solar_09.webp", "card_solar_10.webp", "card_solar_11.webp", "card_solar_12.webp"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => c.add(f).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('synchronos-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin || r.headers.has('range')) return;   // Firebase et Google passent directement
  e.respondWith(fetch(r, { cache: 'no-cache' }).then((res) => {
    if (res.status === 200) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(r, copy)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then((m) => m || Response.error())));
});
