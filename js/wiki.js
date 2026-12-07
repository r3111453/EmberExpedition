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
if(mapRoot&&typeof DATA !== 'undefined'){mapRoot.innerHTML=DATA.maps.map(m=>{const names=m.monsters.map(id=>DATA.monsters[id]?.[0]||id);const boss=DATA.monsters[m.boss]?.[0]||m.boss;const drops=m.drops.map(id=>DATA.items[id]?.name||id);return `<article class="card" data-search><h3>${esc(m.name)} · 建議 Lv.${m.level}</h3><p>${esc(m.desc)}</p><p><b>一般魔物：</b>${names.map(esc).join('、')}</p><p><b>區域首領：</b>${esc(boss)}</p><p><b>區域掉落池：</b>${drops.map(esc).join('、')}</p>${m.exclusiveGear?`<p><b>Lv.100 野外區域首領限定：</b>${m.exclusiveGear.map(id=>esc(DATA.items[id].name)).join('、')}（${DATA.exclusiveBossGearChance*100}% ${m.exclusiveGear.length===1?'取得':'抽取一件'}${m.id==='tower'?'；星穹必有元素精通詞綴':m.id==='desert'?'；日蝕必有暴擊詞綴':''}）</p>`:''}</article>`}).join('');}
const input=document.getElementById('wikiSearch'),empty=document.getElementById('noResults');
function filter(){const q=(input?.value||'').trim().toLocaleLowerCase();let shown=0;document.querySelectorAll('[data-search]').forEach(el=>{const hit=!q||el.textContent.toLocaleLowerCase().includes(q);el.hidden=!hit;if(hit)shown++});document.querySelectorAll('[data-section]').forEach(s=>{const visible=[...s.querySelectorAll('[data-search]')].some(x=>!x.hidden);s.hidden=!!q&&!visible});if(empty)empty.style.display=shown?'none':'block';}
input?.addEventListener('input',filter);
})();
