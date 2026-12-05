(function(){'use strict';
const BUILD=385;
function pageRelease(v,page,build=BUILD){if(!v||v.series!=='2.9'||!Number.isInteger(v.build)||v.build<=build||v.build>100000)return null;const p=v.pages&&v.pages[page];if(!p||!Number.isInteger(p.build)||p.build<=build||p.build>v.build)return null;return {build:v.build,summary:typeof p.summary==='string'?p.summary.replace(/\s+/g,' ').trim().slice(0,80):'功能改善'};}
if(typeof module!=='undefined'&&module.exports){module.exports={pageRelease,BUILD};return;}
window.emberPageRelease=pageRelease;
const page=document.body.dataset.releasePage;if(!page)return;
const box=document.createElement('section');box.setAttribute('aria-label','版本資訊');box.style.cssText='border:1px solid #65583f;border-radius:6px;padding:10px;margin:8px 0;overflow-wrap:anywhere';
const current=document.createElement('small');current.textContent='目前版本 v2.9 R'+BUILD+'｜更新紀錄：統一版本通知與安全更新';box.appendChild(current);
const notice=document.createElement('div');notice.hidden=true;const msg=document.createElement('p');msg.setAttribute('role','status');const status=document.createElement('small');const actions=document.createElement('div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center';const later=document.createElement('button'),apply=document.createElement('button');later.type=apply.type='button';later.textContent='稍後更新';apply.textContent='更新遊戲';actions.append(later,apply);notice.append(msg,status,actions);box.appendChild(notice);document.body.insertBefore(box,document.body.firstChild);
let latest=null,busy=false,dismissed=0;
function safe(){try{return page==='wiki'||(typeof window.emberPageUpdateReady==='function'&&window.emberPageUpdateReady()===true)}catch(e){return false}}
function render(){if(!latest)return;notice.hidden=dismissed===latest.build;const ready=safe();apply.disabled=!ready;status.textContent=ready?'已結算的紀錄保留，可安全更新。':'尚有遊戲或儲存作業未完成，請完成後再更新。';}
later.onclick=()=>{if(latest)dismissed=latest.build;render();current.textContent='目前版本 v2.9 R'+BUILD+'｜有新版本（下次檢查可再提醒）'};apply.onclick=()=>{if(!latest||!safe())return;const url=new URL(location.href);url.searchParams.set('build',String(latest.build));location.replace(url.href)};
async function check(){if(busy||document.hidden||!/^https?:$/.test(location.protocol))return;busy=true;let timer;try{const c=typeof AbortController==='function'?new AbortController():null;if(c)timer=setTimeout(()=>c.abort(),10000);const r=await fetch('version.json?t='+Date.now(),{cache:'no-store',signal:c?c.signal:undefined});if(!r.ok)return;const v=pageRelease(await r.json(),page);if(latest&&dismissed===latest.build)dismissed=0;if(v&&(!latest||v.build>=latest.build)){latest=v;msg.textContent='新版本 v2.9 R'+v.build+'｜'+v.summary;render()}}catch(e){}finally{clearTimeout(timer);busy=false}}
for(const event of ['online','pageshow','focus'])window.addEventListener(event,check);document.addEventListener('visibilitychange',check);setInterval(check,120000);setInterval(()=>{if(!document.hidden)render()},1000);check();
})();
