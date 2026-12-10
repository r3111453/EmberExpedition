(function(){'use strict';
const key='ember_ui_language_v1';
// Public languages only. Add zh-CN / ja-JP after their translation audits.
const files={'zh-Hant':'zh-TW.js?v=7602deb247ea1aaa',en:'en-US.js?v=f24f413930a4d499'};
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function normalize(v){return v==='en'||v==='en-US'?'en':'zh-Hant'}
function read(storage){try{return normalize(storage.getItem(key))}catch(e){return 'zh-Hant'}}
function write(storage,lang){try{storage.setItem(key,normalize(lang));return true}catch(e){return false}}
// Keep original HTML text as fallback, not the previous language's translation.
const originals=new WeakMap();
function applyDocument(doc,lang,translate){
  const select=doc.getElementById('languageSelect');if(select)select.value=lang;
  doc.documentElement.lang=lang;
  Array.prototype.forEach.call(doc.querySelectorAll('[data-i18n]'),el=>{
    if(!originals.has(el))originals.set(el,el.textContent);
    const value=translate(el.getAttribute('data-i18n'),lang,originals.get(el));
    if(el.textContent!==value)el.textContent=value;
  });
}
if(typeof module!=='undefined'&&module.exports){
  function translate(k,lang,fallback){const dict=normalize(lang)==='en'?require('../locales/en-US.js'):require('../locales/zh-TW.js');return own(dict,k)?dict[k]:fallback}
  function init(doc,storage){const select=doc.getElementById('languageSelect');const apply=lang=>applyDocument(doc,normalize(lang),translate);apply(read(storage));if(select)select.addEventListener('change',()=>{write(storage,select.value);apply(select.value)});return apply}
  module.exports={normalize,translate,read,write,init};return;
}
if(typeof document==='undefined')return;
let storage;try{storage=window.localStorage}catch(e){}
const boot=document.currentScript;
const base=new URL('../locales/',boot&&boot.src?boot.src:document.baseURI);
let active=read(storage),dict=null,requested=active,sequence=0,request=null;
const loading=new Map();
// Set the language immediately for legacy renderers. Only the selected dictionary is parsed.
document.documentElement.lang=active;
const control=document.getElementById('languageSelect');if(control)control.value=active;
function text(k,fallback){return dict&&own(dict,k)?dict[k]:fallback}
function register(lang,messages){const entry=loading.get(lang);if(entry&&messages&&typeof messages==='object')entry.messages=messages}
function load(lang){
  if(dict&&lang===active)return Promise.resolve(dict);
  if(loading.has(lang))return loading.get(lang).promise;
  const entry={messages:null,promise:null};loading.set(lang,entry);
  entry.promise=new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src=new URL(files[lang],base).href;script.async=true;
    function finish(ok){loading.delete(lang);script.remove();if(ok&&entry.messages)resolve(entry.messages);else reject(new Error('Locale unavailable: '+lang));}
    script.onload=()=>finish(true);script.onerror=()=>finish(false);document.head.appendChild(script);
  });return entry.promise;
}
function refresh(){window.dispatchEvent(new Event('ember-language'))}
function apply(lang,messages,save){active=lang;dict=messages;applyDocument(document,lang,(k,l,f)=>text(k,f));if(save)write(storage,lang);refresh()}
function set(lang,save=true){
  lang=normalize(lang);
  if(request&&lang===requested)return request;
  if(dict&&lang===active&&!request){if(control)control.value=active;return Promise.resolve(true)}
  requested=lang;const token=++sequence;
  request=load(lang).then(messages=>{if(token!==sequence)return false;apply(lang,messages,save);return true},()=>{
    if(token!==sequence)return false;
    if(dict){if(control)control.value=active;return false;}
    // First load failure: use the Traditional Chinese file if available, otherwise original markup.
    const fallback=lang==='zh-Hant'?Promise.resolve(null):load('zh-Hant').catch(()=>null);
    return fallback.then(messages=>{if(token!==sequence)return false;apply('zh-Hant',messages,false);return false});
  }).finally(()=>{if(token===sequence)request=null});return request;
}
window.EmberLanguage={text,register,set,ready:null};
if(control)control.addEventListener('change',()=>set(control.value));
window.addEventListener('storage',e=>{if(e.key===key||e.key===null)set(read(storage),false)});
window.EmberLanguage.ready=set(active,false);
})();
