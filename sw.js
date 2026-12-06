/* Ember Expedition R514 service worker. */
'use strict';
const CACHE_NAME = 'ember-expedition-static-r514';
const APP_SHELL = ["./recovery.html","./js/recovery.js?v=ea2264212d8fa0de","./index.html","./wiki.html","./survivors.html","./tavern.html","./assets/favicon.png",
"./css/game.css?v=7efa8b77a529e1c8",
"./js/data.js?v=c6a73800cf75cc8c",
"./js/game.js?v=2020d71d50804aa7",
"./js/i18n.js?v=ed7408f88942ab38",
"./js/register-sw.js?v=0982048cc595b65a",
"./js/survivors.js?v=17f5f4cd0a3c95ac",
"./js/wiki.js?v=9741a32b42a36376",
"./js/minigames.js?v=cf8902a464efbc3a",
"./js/page-update.js?v=3f98853099fe68f8",
"./assets/emblem.jpg"];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_SHELL.map(path=>new Request(path,{cache: "reload"})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('ember-expedition-static-')&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{const request=event.request;if(request.method!=='GET')return;const url=new URL(request.url);if(url.origin!==self.location.origin||url.pathname.endsWith('/version.json'))return;const isStatic=/\.(?:js|css|png|jpe?g|webp|svg|woff2?)$/i.test(url.pathname);if(isStatic){event.respondWith(caches.open(CACHE_NAME).then(cache=>cache.match(request)).then(cached=>cached||fetch(request).then(response=>{if(response.ok&&response.type==='basic'){const copy=response.clone();event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.put(request,copy)).catch(()=>{}));}return response;})));return;}if(request.mode==='navigate'){event.respondWith(fetch(request).then(response=>{if(response.ok&&response.type==='basic'){const copy=response.clone();event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.put(request,copy)).catch(()=>{}));}return response;}).catch(()=>caches.open(CACHE_NAME).then(cache=>cache.match(request,{ignoreSearch:true}).then(cached=>cached||new Response('Offline: requested page unavailable',{status:503})))));}});
