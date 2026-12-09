/* Optional Umami pageview only. Independent of game state and save loops. */
(function () {
  'use strict';
  const KEY='ember-visitor-stats-consent-v1';
  const ID='2aa2904a-72a7-4d3c-b78e-5fed554d2ed0';
  const HOST='r3111453.github.io', PATH='/EmberExpedition/';
  const panel=document.getElementById('visitorStats');
  if(!panel)return;
  const yes=document.getElementById('visitorStatsYes'), no=document.getElementById('visitorStatsNo'), status=document.getElementById('visitorStatsStatus');
  let attempted=false;
  function preference(){try{return localStorage.getItem(KEY)}catch(e){return null}}
  function dnt(){return ['1','yes'].includes(String(navigator.doNotTrack||window.doNotTrack||'').toLowerCase())||navigator.globalPrivacyControl===true}
  function eligible(){return location.protocol==='https:'&&location.hostname===HOST&&(location.pathname===PATH||location.pathname===PATH+'index.html')&&!dnt()&&preference()==='yes'}
  function render(error){const choice=preference();status.textContent=error?'無法保存偏好 / Preference not saved':dnt()?'瀏覽器隱私設定已停用統計 / Browser privacy preference blocks analytics':choice==='yes'?'已同意 / Allowed':choice==='no'?'已拒絕 / Declined':'未選擇，不傳送 / Not selected; no tracking';yes.disabled=dnt()||choice==='yes';no.disabled=choice==='no';}
  // Official collection API, no remote executable code or game-data access.
  function start(){
    if(!eligible()||attempted)return;
    attempted=true;
    const body=JSON.stringify({type:'event',payload:{website:ID,hostname:HOST,url:PATH,title:'Ashenpath Chronicles'}});
    try{fetch('https://gateway.umami.is/api/send',{method:'POST',headers:{'Content-Type':'application/json'},body,credentials:'omit',referrerPolicy:'no-referrer'}).catch(()=>{});}catch(e){}
  }
  function choose(value){try{localStorage.setItem(KEY,value);if(preference()!==value)throw Error('storage');}catch(e){render(true);return;}render(false);panel.open=false;if(value==='yes')start()}
  yes.addEventListener('click',()=>choose('yes'));no.addEventListener('click',()=>choose('no'));
  window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null){render(false);start()}});
  render(false);panel.open=preference()===null&&!dnt();start();
})();
