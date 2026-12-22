// Offline cache for the iPhone (Home Screen) version. The app never fetches data from the network;
// this only keeps the app's own files on the phone so it opens with no signal.
var CACHE = 'pdlt-0.4.0-direct-test-2';
var FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
// Fetch every file fresh. The browser and the host may keep a copy for 10 minutes, and a stale page saved here
// under the new version's name would stay until the next version.
function fresh(c, f) {
  return fetch(new Request(f + '?v=' + encodeURIComponent(CACHE), { cache: 'reload' })).then(function (r) {
    if (!r.ok) throw new Error(f + ' ' + r.status);
    return c.put(f, r);
  });
}
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return Promise.all(FILES.map(function (f) { return fresh(c, f); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    var old = keys.filter(function (k) { return k !== CACHE; });
    return Promise.all(old.map(function (k) { return caches.delete(k); })).then(function () { return self.clients.claim(); }).then(function () {
      // An update: the open page is still the old version, so reload it once.
      if (old.length) return self.clients.matchAll({ type: 'window' }).then(function (cs) { cs.forEach(function (c) { if (c.navigate) c.navigate(c.url).catch(function () {}); }); });
    });
  }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
    return hit || fetch(e.request);
  }));
});
