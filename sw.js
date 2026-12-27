/* مِداد — Service Worker: تشغيل أوفلاين بدون أي اتصال */
const CACHE = 'medad-v7';
const ASSETS = [
  './',
  'index.html',
  'style.css',
  'fonts.css',
  'app.js',
  'manifest.webmanifest',
  'logo.webp',
  'app-icon-192.png',
  'app-icon-512.png',
  'favicon.svg',
  'fonts/amiri-400-arabic.woff2',
  'fonts/amiri-400-latin.woff2',
  'fonts/amiri-700-arabic.woff2',
  'fonts/amiri-700-latin.woff2',
  'fonts/tajawal-400-arabic.woff2',
  'fonts/tajawal-400-latin.woff2',
  'fonts/tajawal-500-arabic.woff2',
  'fonts/tajawal-500-latin.woff2',
  'fonts/tajawal-700-arabic.woff2',
  'fonts/tajawal-700-latin.woff2'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      const net = fetch(req).then(res => {
        if (res && res.status === 200 && new URL(req.url).origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
