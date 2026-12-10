/* Ember Expedition R584 service worker. */
'use strict';
const CACHE_NAME = 'ember-expedition-static-r584-preview110';
const APP_SHELL = ["./locales/zh-TW.js?v=7602deb247ea1aaa","./locales/en-US.js?v=f24f413930a4d499","./recovery.html","./js/recovery.js?v=6bf60dbba09777dc","./index.html","./about.html","./wiki.html","./survivors.html","./tavern.html","./career.html","./community.html","./assets/favicon.png",
"./css/standalone.css?v=ffc522877d250c1a",
"./css/bilingual.css?v=a51ddd7cdc7da744",
"./css/game.css?v=6d84e56af74318f5",
"./js/data.js?v=8bb605511cc786f0",
"./js/game.js?v=9461148f866738b9",
"./js/i18n.js?v=de25cb5518851084",
"./js/register-sw.js?v=0982048cc595b65a",
"./js/survivors.js?v=17721c18921bb626",
"./js/wiki.js?v=daf5bb6bc02b4e5a",
"./js/minigames.js?v=52785fddd8332160",
"./js/page-update.js?v=d2708b6f55c18bf8",
"./js/share-card.js?v=f3899e44e64d6622","./assets/emblem.jpg","./js/visitor-stats.js?v=29afc87d217b091b"];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_SHELL.map(path=>new Request(path,{cache: "reload"})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('ember-expedition-static-')&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{const request=event.request;if(request.method!=='GET')return;const url=new URL(request.url);if(url.origin!==self.location.origin||url.pathname.endsWith('/version.json'))return;const isStatic=/\.(?:js|css|png|jpe?g|webp|svg|woff2?)$/i.test(url.pathname);if(isStatic){event.respondWith(caches.open(CACHE_NAME).then(cache=>cache.match(request)).then(cached=>cached||fetch(request).then(response=>{if(response.ok&&response.type==='basic'){const copy=response.clone();event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.put(request,copy)).catch(()=>{}));}return response;})));return;}if(request.mode==='navigate'){event.respondWith(fetch(request).then(response=>{if(response.ok&&response.type==='basic'){const copy=response.clone();event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.put(request,copy)).catch(()=>{}));}return response;}).catch(()=>caches.open(CACHE_NAME).then(cache=>cache.match(request,{ignoreSearch:true}).then(cached=>cached||new Response('Offline: requested page unavailable',{status:503})))));}});
