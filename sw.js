/* Vanderlei Mobilidade — service worker.
   Publicar este arquivo na RAIZ do site, ao lado do index.html
   (ex.: https://vanderlei-mobilidade.netlify.app/sw.js), para o
   Android oferecer "Instalar aplicativo" e abrir em tela cheia.
   Sem ele, o app funciona igual pelo navegador. */
var CACHE = "vanderlei-v25-roxo-azul-mapa-real";
var SHELL = ["./", "./index.html", "./assets/icon-192.png", "./assets/icon-512.png", "./assets/avare-map.png", "./assets/manifest.webmanifest"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).catch(function () {}));
  self.skipWaiting();
});
self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener("fetch", function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return; /* Supabase/OSM: rede direto */
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).catch(function () { return caches.match("./index.html"); }));
    return;
  }
  e.respondWith(
    caches.match(e.request).then(function (hit) {
      var net = fetch(e.request).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if ("focus" in list[i]) return list[i].focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow("./");
    })
  );
});
self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : "" }; }
  var title = d.title || "Vanderlei Mobilidade";
  var base = self.registration.scope; /* URL absoluta do app */
  var opts = {
    body: d.body || "Pedido novo! Abra o aplicativo.",
    icon: base + "assets/icon-512.png",
    badge: base + "assets/icon-192.png",
    image: base + "assets/icon-512.png",
    actions: [{ action: "abrir", title: "Abrir pedido" }],
    tag: d.tag || "vanderlei-pedido",
    renotify: true,
    silent: false,
    requireInteraction: true,
    vibrate: [500, 200, 500, 200, 500, 200, 500, 200, 800],
    data: { url: d.url || base }
  };
  e.waitUntil(self.registration.showNotification(title, opts));
});
