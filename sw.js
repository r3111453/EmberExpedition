/* Ember Expedition R201 service worker.
 * Cache static same-origin assets to reduce repeat downloads on slower links.
 * Navigation and version manifest remain network-first so releases stay current.
 */
'use strict';
const CACHE_NAME = 'ember-expedition-static-r201';
const APP_SHELL = [
  "./index.html",
  "./wiki.html",
  "./survivors.html",
  "./tavern.html",
  "./assets/favicon.png",
  "./css/game.css?v=b9204a5e1912f4e9",
  "./js/data.js?v=6e8185c1c605c686",
  "./js/game.js?v=bcf4564276c23762",
  "./js/i18n.js?v=036a87ef841f4756",
  "./js/register-sw.js?v=0982048cc595b65a",
  "./js/survivors.js?v=cb9fec0ca4309da7",
  "./js/wiki.js?v=37f58c267300a90e",
  "./assets/emblem.jpg"
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL.map(path => new Request(path, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('ember-expedition-static-') && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.endsWith('/version.json')) return;
  const isStatic = /\.(?:js|css|png|jpe?g|webp|svg|woff2?)$/i.test(url.pathname);
  if (isStatic) {
    event.respondWith(caches.open(CACHE_NAME).then(cache => cache.match(request)).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (response.ok && response.type === 'basic') { const copy = response.clone(); event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(request, copy)).catch(() => {})); }
        return response;
      });
    }));
    return;
  }
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      if (response.ok && response.type === 'basic') { const copy = response.clone(); event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(request, copy)).catch(() => {})); }
      return response;
    }).catch(() => caches.open(CACHE_NAME).then(cache => cache.match(request, { ignoreSearch: true }).then(cached => cached || cache.match('./index.html')))));
  }
});
