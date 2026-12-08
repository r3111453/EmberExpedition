/* Ember Expedition R584 service worker. */
'use strict';
const CACHE_NAME = 'ember-expedition-static-r584-preview11';
const APP_SHELL = ["./recovery.html","./js/recovery.js?v=6bf60dbba09777dc","./index.html","./wiki.html","./survivors.html","./tavern.html","./career.html","./community.html","./assets/favicon.png",
"./css/bilingual.css?v=a51ddd7cdc7da744",
"./css/game.css?v=10a52485e9955556",
"./js/data.js?v=f9f30c915de2a119",
"./js/game.js?v=2df58c3c86cd1c76",
"./js/i18n.js?v=f145ece2fa6081f9",
"./js/register-sw.js?v=0982048cc595b65a",
"./js/survivors.js?v=2680c4c084fd55e3",
"./js/wiki.js?v=a75f29c14cf227a8",
"./js/minigames.js?v=1390eb81743284b3",
"./js/page-update.js?v=01bd2afb8a57998a",
"./js/share-card.js?v=c4b14025ddccc514","./assets/emblem.jpg"];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_SHELL.map(path=>new Request(path,{cache: "reload"})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('ember-expedition-static-')&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{const request=event.request;if(request.method!=='GET')return;const url=new URL(request.url);if(url.origin!==self.location.origin||url.pathname.endsWith('/version.json'))return;const isStatic=/\.(?:js|css|png|jpe?g|webp|svg|woff2?)$/i.test(url.pathname);if(isStatic){event.respondWith(caches.open(CACHE_NAME).then(cache=>cache.match(request)).then(cached=>cached||fetch(request).then(response=>{if(response.ok&&response.type==='basic'){const copy=response.clone();event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.put(request,copy)).catch(()=>{}));}return response;})));return;}if(request.mode==='navigate'){event.respondWith(fetch(request).then(response=>{if(response.ok&&response.type==='basic'){const copy=response.clone();event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.put(request,copy)).catch(()=>{}));}return response;}).catch(()=>caches.open(CACHE_NAME).then(cache=>cache.match(request,{ignoreSearch:true}).then(cached=>cached||new Response('Offline: requested page unavailable',{status:503})))));}});
