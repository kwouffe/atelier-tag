const CACHE_NAME = 'atelier-tag-shell-v3';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './styles/main.css',
  './js/main.js',
  './js/color-analyzer.js',
  './js/taxonomy.js',
  './js/ai-worker.js',
  './js/gemini-vision.js',
  './js/storage.js',
  './assets/icons/icon-192.png',
  './assets/samples/veste-denim.jpg',
  './assets/samples/pull-mariniere.jpg',
  './assets/samples/robe-lin.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then((resp) => {
        if (resp.ok) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return resp;
      })
      .catch(() => caches.match(request)),
  );
});
