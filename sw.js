/* Ember Expedition R396 service worker. */
'use strict';
const CACHE_NAME = 'ember-expedition-static-r396';
const APP_SHELL = ["./recovery.html","./js/recovery.js","./index.html","./wiki.html","./survivors.html","./tavern.html","./assets/favicon.png",
"./css/game.css?v=d730886cfe4f3090",
"./js/data.js?v=3b8edcab7fc35023",
"./js/game.js?v=cbadc7f172b1c374",
"./js/i18n.js?v=83dbdf4f586beb64",
"./js/register-sw.js?v=0982048cc595b65a",
"./js/survivors.js?v=17f5f4cd0a3c95ac",
"./js/wiki.js?v=2a53bba3d0388923",
"./js/minigames.js?v=cf8902a464efbc3a",
"./js/page-update.js?v=0fec1fbde878d654",
"./assets/emblem.jpg"];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_SHELL.map(path=>new Request(path,{cache: "reload"})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('ember-expedition-static-')&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{const request=event.request;if(request.method!=='GET')return;const url=new URL(request.url);if(url.origin!==self.location.origin||url.pathname.endsWith('/version.json'))return;const isStatic=/\.(?:js|css|png|jpe?g|webp|svg|woff2?)$/i.test(url.pathname);if(isStatic){event.respondWith(caches.open(CACHE_NAME).then(cache=>cache.match(request)).then(cached=>cached||fetch(request).then(response=>{if(response.ok&&response.type==='basic'){const copy=response.clone();event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.put(request,copy)).catch(()=>{}));}return response;})));return;}if(request.mode==='navigate'){event.respondWith(fetch(request).then(response=>{if(response.ok&&response.type==='basic'){const copy=response.clone();event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.put(request,copy)).catch(()=>{}));}return response;}).catch(()=>caches.open(CACHE_NAME).then(cache=>cache.match(request,{ignoreSearch:true}).then(cached=>cached||new Response('Offline: requested page unavailable',{status:503})))));}});
