(function(){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const techniques=c=>DATA.skillBranches?.[c.parent||c.id]||[];
const classRoot=document.getElementById('classCards');
if(classRoot&&typeof DATA !== 'undefined'){classRoot.innerHTML=DATA.classes.map(c=>`<article class="card" data-search><h3>${esc(c.icon)} ${esc(c.name)}</h3><span class="tag">${esc(c.role)}</span><p>${esc(c.desc)}</p><p>初始屬性：力量 ${c.stats.str} · 敏捷 ${c.stats.agi} · 智力 ${c.stats.int} · 體力 ${c.stats.vit} · 精神 ${c.stats.spi}</p><p>初始技能：${c.skills.map(id=>DATA.skills[id]?.name||id).map(esc).join('、')}</p><p>技能分支：${techniques(c).map(([id,level])=>esc(DATA.skills[id].name)+' Lv.'+level).join('、')}</p></article>`).join('');}
const promotionRoot=document.getElementById('promotionList');
if(promotionRoot&&typeof DATA !== 'undefined'){promotionRoot.innerHTML=DATA.classes.filter(c=>c.parent).map(c=>`<p>${esc(DATA.classes.find(b=>b.id===c.parent)?.name||c.parent)} → ${esc(c.name)}</p>`).join('');}
const skillRoot=document.getElementById('skillCards');
if(skillRoot&&typeof DATA !== 'undefined'){
 const elements={fire:'火焰',ice:'冰霜',arcane:'秘能',holy:'神聖'};
 const pct=n=>Math.round(n*100)+'%';
 skillRoot.innerHTML=Object.entries(DATA.skills).map(([id,k])=>{
 const owners=DATA.classes.flatMap(c=>{
  if(c.skills.includes(id))return [c.name];
  const branch=techniques(c).find(([skill])=>skill===id);
  return branch?[c.name+' Lv.'+branch[1]]:[];
 }).join('、');
 const effects=[k.power&&'基礎傷害倍率 '+pct(k.power),k.element&&'元素：'+(elements[k.element]||k.element),k.heal&&'基礎恢復最大生命 '+pct(k.heal),k.guard&&'防禦姿態 '+k.guard+' 回合（傷害倍率 48%）',k.mark&&'弱化標記 3 回合：受到攻擊傷害倍率 ×1.35、防禦扣 2',k.crit&&'額外暴擊率 '+pct(k.crit),k.dot&&'中毒 '+k.dot+' 回合，每回合初始傷害 25%',k.freeze&&'命中後 35% 機率凍結 2 回合',k.stagger&&'震懾 1 回合',k.leech&&'吸取實際傷害 '+pct(k.leech),k.execute&&'敵方生命 ≤30% 時傷害 ×1.5',k.desperate&&'自身生命 ≤30% 時傷害 ×1.5'].filter(Boolean);
 return `<article class="card" data-search><h3>${esc(k.icon)} ${esc(k.name)}</h3><p class="muted">${esc(owners)}</p><p>MP ${esc(k.cost)} · 冷卻 ${esc(k.cd)} 秒</p><p>${effects.map(esc).join('；')}</p></article>`;
 }).join('');
}
const mapRoot=document.getElementById('mapCards');
function renderMaps(){
 if(!mapRoot||typeof DATA==='undefined')return;
 const en=document.documentElement?.lang==='en',t=(zh,eng)=>en?eng:zh;
 const item=id=>esc(t(DATA.items[id]?.name||id,DATA.itemEnglish[id]||DATA.items[id]?.name||id));
 const monster=id=>esc(t(DATA.monsters[id]?.[0]||id,DATA.monsterEnglish[id]||DATA.monsters[id]?.[0]||id));
 mapRoot.innerHTML=DATA.maps.map(m=>{
  const [name,desc]=en?DATA.regionEnglish[m.id]:[m.name,m.desc];
  const exclusive=m.exclusiveGear?.length?'<p><b>'+t('Lv.100 野外區域首領限定：','Lv.100 regional boss exclusives: ')+'</b>'+m.exclusiveGear.map(item).join('、')+
   '（'+DATA.exclusiveBossGearChance*100+'% '+(m.exclusiveGear.length===1?t('取得','drop chance'):t('抽取一件','chance to drop one item'))+
   (m.id==='tower'?t('；星穹必有元素精通詞綴','; Astral set includes elemental mastery'):m.id==='desert'?t('；日蝕必有暴擊詞綴','; Eclipse set includes critical chance'):'')+'）</p>':'';
  return '<article class="card" data-search><h3>'+esc(name)+t(' · 建議 Lv.',' · Recommended Lv.')+m.level+'</h3><p>'+esc(desc)+
   '</p><p><b>'+t('一般魔物：','Monsters: ')+'</b>'+m.monsters.map(monster).join('、')+
   '</p><p><b>'+t('區域首領：','Regional boss: ')+'</b>'+monster(m.boss)+
   '</p><p><b>'+t('區域掉落池：','Regional loot: ')+'</b>'+m.drops.map(item).join('、')+'</p>'+exclusive+'</article>';
 }).join('');
}
renderMaps();
const input=document.getElementById('wikiSearch'),empty=document.getElementById('noResults');
function filter(){const q=(input?.value||'').trim().toLocaleLowerCase();let shown=0;document.querySelectorAll('[data-search]').forEach(el=>{const hit=!q||el.textContent.toLocaleLowerCase().includes(q);el.hidden=!hit;if(hit)shown++});document.querySelectorAll('[data-section]').forEach(s=>{const visible=[...s.querySelectorAll('[data-search]')].some(x=>!x.hidden);s.hidden=!!q&&!visible});if(empty)empty.style.display=shown?'none':'block';}
input?.addEventListener('input',filter);
document.addEventListener?.('DOMContentLoaded',()=>{renderMaps();filter()},{once:true});
if(typeof window!=='undefined')window.addEventListener?.('ember-language',()=>{renderMaps();filter()});
})();
