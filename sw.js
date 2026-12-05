/* Ember Expedition R362 service worker. */
'use strict';
const CACHE_NAME = 'ember-expedition-static-r362';
const APP_SHELL = ["./index.html","./wiki.html","./survivors.html","./tavern.html","./assets/favicon.png",
"./css/game.css?v=2c753330b6b8b7d2",
"./js/data.js?v=e5c08d8b77a6ac9f",
"./js/game.js?v=fd612eaca09aca10",
"./js/i18n.js?v=e610cbefb11bb956",
"./js/register-sw.js?v=0982048cc595b65a",
"./js/survivors.js?v=92928d26f9625c87",
"./js/wiki.js?v=0c906a4b0aa2d521",
"./js/minigames.js?v=3525ef81840e925f",
"./assets/emblem.jpg"];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_SHELL.map(path=>new Request(path,{cache: "reload"})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('ember-expedition-static-')&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{const request=event.request;if(request.method!=='GET')return;const url=new URL(request.url);if(url.origin!==self.location.origin||url.pathname.endsWith('/version.json'))return;const isStatic=/\.(?:js|css|png|jpe?g|webp|svg|woff2?)$/i.test(url.pathname);if(isStatic){event.respondWith(caches.open(CACHE_NAME).then(cache=>cache.match(request)).then(cached=>cached||fetch(request).then(response=>{if(response.ok&&response.type==='basic'){const copy=response.clone();event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.put(request,copy)).catch(()=>{}));}return response;})));return;}if(request.mode==='navigate'){event.respondWith(fetch(request).then(response=>{if(response.ok&&response.type==='basic'){const copy=response.clone();event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.put(request,copy)).catch(()=>{}));}return response;}).catch(()=>caches.open(CACHE_NAME).then(cache=>cache.match(request,{ignoreSearch:true}).then(cached=>cached||cache.match('./index.html')))));}});
