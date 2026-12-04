var V = 'gowithviki-v1';
var SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
var CDN = ['cdn.jsdelivr.net', 'unpkg.com'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  /* библиотека карты: сначала кэш, обновляем в фоне */
  if (CDN.indexOf(url.hostname) !== -1) {
    e.respondWith(caches.open(V).then(function (c) {
      return c.match(req).then(function (hit) {
        var net = fetch(req).then(function (r) { c.put(req, r.clone()); return r; }).catch(function () { return hit; });
        return hit || net;
      });
    }));
    return;
  }
  /* своё: сначала сеть, при отсутствии интернета кэш */
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then(function (r) {
      var copy = r.clone();
      caches.open(V).then(function (c) { c.put(req, copy); });
      return r;
    }).catch(function () { return caches.match(req).then(function (h) { return h || caches.match('index.html'); }); }));
  }
  /* плитки карты и всё остальное идут напрямую */
});
