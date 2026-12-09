(function(){
'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nameText=(kind,id,fallback)=>typeof window!=='undefined'&&window.EmberLanguage?window.EmberLanguage.text('content.'+kind+'.'+id,fallback):fallback;
const descriptionText=(kind,id,fallback)=>typeof window!=='undefined'&&window.EmberLanguage?window.EmberLanguage.text('description.'+kind+'.'+id,fallback):fallback;
const text=(k,fallback)=>typeof window!=='undefined'&&window.EmberLanguage?window.EmberLanguage.text(k,fallback):fallback;
const className=c=>c?text('usage.class.'+c.id,c.name):'';
const classRole=c=>text('class.role.'+(c.parent||c.id),c.role);
const classDesc=c=>text('class.desc.'+(c.parent||c.id),c.desc);
const techniques=c=>(DATA.skillBranches&&DATA.skillBranches[c.parent||c.id])||[];
const classRoot=document.getElementById('classCards');
function renderSkillNames(){
if(classRoot&&typeof DATA !== 'undefined'){classRoot.innerHTML=DATA.classes.map(c=>`<article class="card" data-search><h3>${esc(c.icon)} ${esc(className(c))}</h3><span class="tag">${esc(classRole(c))}</span><p>${esc(classDesc(c))}</p><p>${esc(text('class.ui.initialStats','初始屬性'))}：${esc(text('class.ui.str','力量'))} ${c.stats.str} · ${esc(text('class.ui.agi','敏捷'))} ${c.stats.agi} · ${esc(text('class.ui.int','智力'))} ${c.stats.int} · ${esc(text('class.ui.vit','體力'))} ${c.stats.vit} · ${esc(text('class.ui.spi','精神'))} ${c.stats.spi}</p><p>${esc(text('class.ui.initialSkills','初始技能'))}：${c.skills.map(id=>nameText('skill',id,(DATA.skills[id]&&DATA.skills[id].name)||id)).map(esc).join('、')}</p><p>${esc(text('class.ui.skillBranches','技能分支'))}：${techniques(c).map(([id,level])=>esc(nameText('skill',id,DATA.skills[id].name))+' Lv.'+level).join('、')}</p></article>`).join('');}
const promotionRoot=document.getElementById('promotionList');
if(promotionRoot&&typeof DATA !== 'undefined'){promotionRoot.innerHTML=DATA.classes.filter(c=>c.parent).map(c=>`<p>${esc(className(DATA.classes.find(b=>b.id===c.parent))||c.parent)} → ${esc(className(c))}</p>`).join('');}
const skillRoot=document.getElementById('skillCards');
if(skillRoot&&typeof DATA !== 'undefined'){
 const elements={fire:'火焰',ice:'冰霜',arcane:'秘能',holy:'神聖'};
 const pct=n=>Math.round(n*100)+'%';
 skillRoot.innerHTML=Object.entries(DATA.skills).map(([id,k])=>{
 const owners=DATA.classes.reduce((all,c)=>all.concat((()=>{
  if(c.skills.includes(id))return [className(c)];
  const branch=techniques(c).find(([skill])=>skill===id);
  return branch?[className(c)+' Lv.'+branch[1]]:[];
 })()),[]).join('、');
 const effects=[k.power&&'基礎傷害倍率 '+pct(k.power),k.element&&'元素：'+(elements[k.element]||k.element),k.heal&&'基礎恢復最大生命 '+pct(k.heal),k.guard&&'防禦姿態 '+k.guard+' 回合（傷害倍率 48%）',k.mark&&'弱化標記 3 回合：受到攻擊傷害倍率 ×1.35、防禦扣 2',k.crit&&'額外暴擊率 '+pct(k.crit),k.dot&&'中毒 '+k.dot+' 回合，每回合初始傷害 25%',k.freeze&&'命中後 35% 機率凍結 2 回合',k.stagger&&'震懾 1 回合',k.leech&&'吸取實際傷害 '+pct(k.leech),k.execute&&'敵方生命 ≤30% 時傷害 ×1.5',k.desperate&&'自身生命 ≤30% 時傷害 ×1.5'].filter(Boolean);
 return `<article class="card" data-search><h3>${esc(k.icon)} ${esc(nameText('skill',id,k.name))}</h3><p class="muted">${esc(owners)}</p><p>MP ${esc(k.cost)} · 冷卻 ${esc(k.cd)} 秒</p><p>${esc(descriptionText('skill',id,k.desc))}</p><p>${effects.map(esc).join('；')}</p></article>`;
 }).join('');
}
}
renderSkillNames();
const mapRoot=document.getElementById('mapCards');
function renderMaps(){
 if(!mapRoot||typeof DATA==='undefined')return;
 const en=(document.documentElement&&document.documentElement.lang)==='en',t=(zh,eng)=>en?eng:zh;
 const item=id=>esc(nameText('item',id,t((DATA.items[id]&&DATA.items[id].name)||id,DATA.itemEnglish[id]||(DATA.items[id]&&DATA.items[id].name)||id)));
 const monster=id=>esc(nameText('monster',id,t((DATA.monsters[id]&&DATA.monsters[id][0])||id,DATA.monsterEnglish[id]||(DATA.monsters[id]&&DATA.monsters[id][0])||id)));
 mapRoot.innerHTML=DATA.maps.map(m=>{
  const [baseName,desc]=en?DATA.regionEnglish[m.id]:[m.name,m.desc];const name=nameText('map',m.id,baseName);
  const exclusive=(m.exclusiveGear&&m.exclusiveGear.length)?'<p><b>'+t('Lv.100 野外區域首領限定：','Lv.100 regional boss exclusives: ')+'</b>'+m.exclusiveGear.map(item).join('、')+
   '（'+DATA.exclusiveBossGearChance*100+'% '+(m.exclusiveGear.length===1?t('取得','drop chance'):t('抽取一件','chance to drop one item'))+
   (m.exclusiveGear.length===1&&DATA.bossSingleAffix[m.exclusiveGear[0]]?(()=>{const id=m.exclusiveGear[0],labels=DATA.bossAffixLabels[DATA.bossSingleAffix[id]],mp=DATA.items[id].mp;return t('；新生成初始詞綴：','; Initial generated affix: ')+t(labels[0],labels[1])+t('（可轉換，舊裝備不重抽）',' (convertible; existing rolls unchanged)')+(mp?t('；基礎魔力 +','; base MP +')+mp:'');})():m.id==='tower'?t('；星穹必有元素精通詞綴，兩件流派額外元素精通 +','; Starward has mastery affixes; two-piece style mastery +')+DATA.setStyles.starward[2]:m.id==='desert'?t('；日蝕必有暴擊詞綴，兩件流派額外物攻 +','; Eclipse has critical affixes; two-piece style physical attack +')+Math.round(DATA.setStyles.eclipse[2]*100)+'%':'')+'）</p>':'';
  return '<article class="card" data-search><h3>'+esc(name)+t(' · 建議 Lv.',' · Recommended Lv.')+m.level+'</h3><p>'+esc(descriptionText('map',m.id,desc))+
   '</p><p><b>'+t('一般魔物：','Monsters: ')+'</b>'+m.monsters.map(monster).join('、')+
   '</p><p><b>'+t('區域首領：','Regional boss: ')+'</b>'+monster(m.boss)+
   '</p><p><b>'+t('區域掉落池：','Regional loot: ')+'</b>'+m.drops.map(item).join('、')+'</p>'+exclusive+'</article>';
 }).join('');
}
renderMaps();
const input=document.getElementById('wikiSearch'),empty=document.getElementById('noResults');
function filter(){const q=((input&&input.value)||'').trim().toLocaleLowerCase();let shown=0;document.querySelectorAll('[data-search]').forEach(el=>{const hit=!q||el.textContent.toLocaleLowerCase().includes(q);el.hidden=!hit;if(hit)shown++});document.querySelectorAll('[data-section]').forEach(s=>{const visible=[...s.querySelectorAll('[data-search]')].some(x=>!x.hidden);s.hidden=!!q&&!visible});if(empty)empty.style.display=shown?'none':'block';}
if(input)input.addEventListener('input',filter);
const clear=document.getElementById('wikiClear');if(clear&&input)clear.addEventListener('click',()=>{input.value='';filter();input.focus()});
if(document.addEventListener)document.addEventListener('DOMContentLoaded',()=>{renderMaps();filter()},{once:true});
function searchLabels(){if(!input)return;const en=document.documentElement&&document.documentElement.lang==='en';input.placeholder=(window.EmberLanguage?window.EmberLanguage.text('wiki.searchPlaceholder',"搜尋：黃金寶箱、元素卷軸、卡利瑪、強化……"):(en?"Search: golden boxes, elemental scrolls, Kalima…":"搜尋：黃金寶箱、元素卷軸、卡利瑪、強化……"));input.setAttribute('aria-label',(window.EmberLanguage?window.EmberLanguage.text('wiki.searchLabel',"搜尋百科"):(en?"Search encyclopedia":"搜尋百科")))}
if(typeof window!=='undefined'&&window.addEventListener)window.addEventListener('ember-language',()=>{searchLabels();renderSkillNames();renderMaps();filter()});
searchLabels();
})();
