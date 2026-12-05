/* Ember Expedition R392 service worker. */
'use strict';
const CACHE_NAME = 'ember-expedition-static-r392';
const APP_SHELL = ["./recovery.html","./js/recovery.js","./index.html","./wiki.html","./survivors.html","./tavern.html","./assets/favicon.png",
"./css/game.css?v=7dad3ca101ef4662",
"./js/data.js?v=e5c08d8b77a6ac9f",
"./js/game.js?v=eb62ca29e6b0855a",
"./js/i18n.js?v=b2fbc6dc36b25e95",
"./js/register-sw.js?v=0982048cc595b65a",
"./js/survivors.js?v=17f5f4cd0a3c95ac",
"./js/wiki.js?v=2a53bba3d0388923",
"./js/minigames.js?v=cf8902a464efbc3a",
"./js/page-update.js?v=c7537048424da5af",
"./assets/emblem.jpg"];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_SHELL.map(path=>new Request(path,{cache: "reload"})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('ember-expedition-static-')&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{const request=event.request;if(request.method!=='GET')return;const url=new URL(request.url);if(url.origin!==self.location.origin||url.pathname.endsWith('/version.json'))return;const isStatic=/\.(?:js|css|png|jpe?g|webp|svg|woff2?)$/i.test(url.pathname);if(isStatic){event.respondWith(caches.open(CACHE_NAME).then(cache=>cache.match(request)).then(cached=>cached||fetch(request).then(response=>{if(response.ok&&response.type==='basic'){const copy=response.clone();event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.put(request,copy)).catch(()=>{}));}return response;})));return;}if(request.mode==='navigate'){event.respondWith(fetch(request).then(response=>{if(response.ok&&response.type==='basic'){const copy=response.clone();event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.put(request,copy)).catch(()=>{}));}return response;}).catch(()=>caches.open(CACHE_NAME).then(cache=>cache.match(request,{ignoreSearch:true}).then(cached=>cached||cache.match('./index.html')))));}});
