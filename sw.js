/* Service worker de Cal: guarda la app para que abra sin conexión.
   Al publicar cambios, subí VERSION para que los teléfonos descarguen la versión nueva. */
var VERSION = 'cal-v6';
var SHELL = [
  './', 'index.html', 'styles.css', 'app.js', 'foods.js', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'
];
// Recursos de terceros que conviene guardar: fuentes y el lector de códigos (versión fija).
var CACHE_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (ev) {
  ev.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (ev) {
  var req = ev.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var same = url.origin === self.location.origin;
  if (!same && CACHE_HOSTS.indexOf(url.hostname) < 0) return; // Open Food Facts y demás: siempre a la red

  // Primero lo guardado (rápido y sin conexión); en segundo plano se actualiza para la próxima vez.
  ev.respondWith(caches.open(VERSION).then(function (cache) {
    var key = req.mode === 'navigate' ? 'index.html' : req;
    return cache.match(key, { ignoreSearch: same }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && (res.ok || res.type === 'opaque')) cache.put(key, res.clone());
        return res;
      }).catch(function () { return hit; });
      if (hit) { ev.waitUntil(net); return hit; }
      return net;
    });
  }));
});
