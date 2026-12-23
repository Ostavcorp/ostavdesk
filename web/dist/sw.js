const cacheName = 'ostavdesk-shell-12';
const assets = [
  './index.html', './style.css', './calc.js', './domain.js', './cloud.js', './app.js', './icon.svg',
  './manifest.webmanifest', './icon-192.png', './icon-512.png',
].map((path) => new URL(path, self.location).href);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(assets)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys
    .filter((key) => key.startsWith('ostavdesk-shell-') && key !== cacheName)
    .map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const root = new URL('./', self.location).href;
  const navigation = event.request.mode === 'navigate' && [root, assets[0]].includes(event.request.url);
  if (!navigation && !assets.includes(event.request.url)) return;
  event.respondWith(fetch(event.request).catch(() => {
    return caches.open(cacheName).then((cache) => cache.match(navigation ? assets[0] : event.request));
  }));
});
