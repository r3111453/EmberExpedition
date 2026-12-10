(function(){'use strict';
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), rand=(a,b)=>Math.floor(Math.random()*(b-a+1))+a, pick=a=>a[Math.floor(Math.random()*a.length)], now=()=>Date.now();
function characterStorageKeys(slot=1){mirrorSlotKey(slot);const main='ashen_expedition_save_v22'+(slot===1?'':'_slot'+slot);return {main,backup:main+'_backup',history:main+'_history',combat:main+'_history_combat',reset:main+'_reset_archive',beforeImport:main+'_before_import',beforeRecovery:main+'_before_recovery'};}
let activeSlot=1, SAVE_KEY=characterStorageKeys().main;
function routeCharacterSlot(slot){const k=characterStorageKeys(slot);activeSlot=slot;SAVE_KEY=k.main;BACKUP_KEY=k.backup;HISTORY_KEY=k.history;RESET_ARCHIVE_KEY=k.reset;}
let resumeKills=20, playerStatus={armorBreak:0,slow:0,weaken:0,poison:0,freeze:0,burn:0};
let usageMigrationPending=false;
let state=null, target=null, auto=false, gameTimer=null, renderTimer=null, currentTab='character', selectedClass='knight', autoEnemyClock=0, settings={fps:60,effects:'medium',weather:true,render:'medium',amount:10,lang:'zh-Hant'}, cooldowns={}, playerGuard=0, dungeon=null, combatCounter=0, expedition=null;
const maps=DATA.maps, rarityNames={common:'普通',uncommon:'優秀',rare:'稀有',epic:'史詩',legendary:'傳說',divine:'神聖'}, slots=['武器','頭盔','盔甲','手套','鞋子','飾品'];
function validHeroName(value){return typeof value==='string'&&value.trim().length>0&&Array.from(value.trim()).length<=16&&!/[<>\x00-\x1f]/.test(value)}
function newState(cls,name){let c=DATA.classes.find(x=>x.id===cls)||DATA.classes[0];return {version:2.9,saveSchema:1,autoMap:true,smartAutoEquip:true,smartEquipMode:'power',smartEquipStrategy:'balanced',huntModesMigrated:true,offlinePolicy:{enabled:true,hours:24,safe:true},created:now(),lastSeen:now(),hero:{name:name||'灰燼旅人',classId:c.id,level:1,exp:0,hp:100,maxHp:100,mp:50,maxMp:50,gold:100,tokens:0,kills:0,stats:Object.assign({},c.stats),freePoints:0,skillLevels:{},talents:[],rebirth:0},map:'lorencia',inventory:[{uid:uid(),item:'healthPotion',qty:3},{uid:uid(),item:'manaPotion',qty:2},{uid:uid(),item:'herb',qty:2}],materialVault:[],equipment:{},registry:{},quests:{main:0,done:[],kills:{}},collections:[],history:[],guild:{level:1,exp:0},pet:{name:'灰羽',level:1,active:true},mount:{name:'旅途戰馬',level:1,active:false},settings:Object.assign({},settings),stats:{damage:0,bosses:0,dungeons:0,explored:['lorencia']}}}
function uid(){return 'EQ-'+Array.from(crypto.getRandomValues(new Uint8Array(4)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase()}
function escapeLog(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const usageLabels={refinementOutput:"材料提煉產量",petTraining:"寵物訓練級數",mountTraining:"坐騎訓練級數",wingTraining:"翅膀訓練級數",bossRoomEntry:"首領房間入場次數",bossRoomKill:"首領房間擊殺",bossRoomDeath:"首領房間死亡",bossRoomRetreat:"首領房間撤退",survivorsReward:"怪物潮每日獎勵領取",materialSell:'手動出售材料件數',legacyTraining:"遠征研修級數",questBossMasteryClaim:"首領精熟領獎次數",honorSelect:"紀念稱號切換次數",tradeStackSent:"贈送堆疊物品件數",tradeStackReceived:"領取堆疊物品件數",tradeGiftSent:"贈送裝備件數",tradeGiftReceived:"領取贈送裝備件數",questVeteranClaim:"遠征精英領獎次數",endlessMilestoneReward:"無盡魔潮首次突破獎勵",questExpertClaim:"區域專精領獎次數",questEcologyClaim:"生態調查領獎次數",potionSell:"手動出售藥水數量",rename:"角色改名",resetStat:"屬性重置",resetSkill:"技能重置",resetTalent:"天賦重置",resetMaster:"大師重置",offlineClaim:"離線結算",dailyClaim:"每日登入領取",dailyShuffle:"每日獎勵洗牌",loginMilestone:"累計登入領獎",autoSellGear:"自動出售裝備件數",autoDismantleGear:"自動分解裝備件數",questClaim:"任務領獎次數",warehouseIn:"手動存倉件數",warehouseOut:"手動取倉件數",warehouseAuto:"自動存倉件數",pendingCollect:"補領至背包件數",pendingStore:"補領至倉庫件數",pendingSell:"補領出售件數",pendingDismantle:"補領分解件數",death:'角色死亡',resume:'死亡後自動續戰',smartEquip:'智慧換裝件數',guildRep:'公會聲望取得',tokenBuy:'徽記兌換件數',attack:'普攻（有效行動）',skill:'技能施放',kills:'線上擊殺',boss:'首領擊殺',elite:'精英擊殺',autoStart:'手動啟動自動狩獵',autoTicks:'自動狩獵步進（每次0.25秒）',retreat:'緊急撤退',potion:'藥水使用',autoPotion:'自動藥水使用',equip:'手動穿戴',unequip:'卸下裝備',sellGear:'手動出售背包装備件數',dismantleGear:'手動分解背包装備件數',shopBuy:'商店購買件數',shopGold:'商店支出金幣',safeTry:'安全強化嘗試',safeOK:'安全強化成功',safeFail:'安全強化失敗',riskTry:'冒險強化嘗試',riskOK:'冒險強化成功',riskFail:'冒險強化失敗',forgeGold:'金幣強化支出',reforge:'詞綴重鑄',jewelTry:'寶石強化嘗試',jewelOK:'寶石強化成功',gemCombine:'寶石合成產量',chaos:'混沌合成次數',chaosOutput:'混沌合成產量',chaosGold:'混沌合成支出',goldenBox:'黃金寶箱開啟',stat:'屬性分配點數',master:'大師分配點數',element:'元素提升級數',companion:'夥伴訓練級數',wing:'翅膀進階',dungeon:'隨機地城入場',manualSave:'手動存檔請求'};
function usageRecipeName(k){let r=chaosRecipes[k];return uiText('usage.recipe.'+k,DATA.items[r.out].name+({emberLife:'（首領）',lateLife:'（沙漠）',lateSoul:'（高階）'}[k]||''))}
function usageEventName(k){return uiText('usage.event.'+k,eventModes[k].name)}
function usageKeys(labels=true){const out={};for(const k of Object.keys(usageLabels))out[k]=labels?usageLabels[k]:true;for(const m of maps){out['visit:'+m.id]=labels?'前往 '+m.name:true;out['kill:'+m.id]=labels?'區域擊殺 '+m.name:true;out['regionalBossMaterial:'+m.id]=labels?'區域首領材料 '+m.name:true}for(const k of Object.keys(chaosRecipes))out['recipe:'+k]=labels?'配方 '+usageRecipeName(k):true;for(const k of Object.keys(eventModes)){out['event:'+k]=labels?'活動入場 '+usageEventName(k):true;out['eventOK:'+k]=labels?'活動通關 '+usageEventName(k):true;out['eventEnd:'+k]=labels?'活動未通關／結束 '+usageEventName(k):true}return out}
function migrateUsage(s){let u=s.usageStats;if(u&&u.epoch===215)return false;if(u)s.usageArchive={epoch:214,since:u.since,ended:now(),counts:u.counts};s.usageStats={epoch:215,since:now(),counts:{}};return true}
function usageAdd(k,n=1){if(!state||!Number.isSafeInteger(n)||n<=0)return;migrateUsage(state);let u=state.usageStats;let c=u.counts;c[k]=Math.min(Number.MAX_SAFE_INTEGER,(c[k]||0)+n)}
const economyLabels={mysteryShop:"神秘商店購買",mysteryRefresh:"神秘商店刷新",classChange:"職業轉換",warehouseExpansion:"倉庫擴充",bossRoomFee:"首領房間入場",materialExchange:"材料提煉",survivorsReward:"怪物潮試煉",legacyTraining:"遠征研修",hunt:'線上狩獵',offline:'離線狩獵',quest:'任務獎勵',sale:'出售物品（含自動）',event:'活動獎勵',login:'登入獎勵',code:'序號獎勵',dungeon:'地城探索',forge:'裝備強化',shop:'商店與補給',craft:'混沌合成',companion:'夥伴培養',wing:'翅膀進階',eventFee:'活動入場',service:'角色服務',reforge:'詞綴重鑄'};
function initEconomy(s){if(s.economy&&s.economy.epoch===263)return false;s.economy={epoch:263,since:now(),opening:s.hero.gold,income:{},expense:{}};return true}
function goldChange(delta,key){initEconomy(state);state.hero.gold+=delta;if(Number.isSafeInteger(delta)&&delta>0){growthRecord('income',delta);growthRecord('gold',state.hero.gold)}if(!Number.isSafeInteger(delta)||!delta)return;let e=state.economy,side=delta>0?e.income:e.expense;side[key]=Math.min(Number.MAX_SAFE_INTEGER,(side[key]||0)+Math.abs(delta))}
function economyReport(){let e=state.economy;if(!e)return '金幣收支（R263）：尚未開始記錄';let sum=o=>Object.values(o).reduce((a,b)=>a+BigInt(b),0n),inc=sum(e.income),out=sum(e.expense);return ['金幣收支（R263 起；不含此前交易）','收支起點：'+new Date(e.since).toISOString(),'期初金幣：'+e.opening,'目前金幣：'+state.hero.gold,'總收入：'+inc,'總支出：'+out,'淨收支：'+(inc-out),...Object.entries(economyLabels).map(([k,v])=>v+' ['+k+']：收入 '+(e.income[k]||0)+' / 支出 '+(e.expense[k]||0)), '帳面差額（目前－期初－淨收支）：'+(BigInt(state.hero.gold)-BigInt(e.opening)-inc+out)].join('\n')}
function validateEconomy(s){let e=s.economy;if(e===undefined)return;if(!e||e.epoch!==263||!Number.isSafeInteger(e.since)||e.since<0||e.since>8640000000000000||!Number.isSafeInteger(e.opening)||e.opening<0||['income','expense'].some(k=>!e[k]||typeof e[k]!=='object'||Array.isArray(e[k])||Object.entries(e[k]).some(([id,v])=>!Object.prototype.hasOwnProperty.call(economyLabels,id)||!Number.isSafeInteger(v)||v<0)))delete s.economy}
function materialFlow(s=state){
 return s.materialFlow||(s.materialFlow={maps:{},spent:{}});
}
const flowLimit=Number.MAX_SAFE_INTEGER;
function flowAdd(group,key,n){group[key]=Math.min(flowLimit,(group[key]||0)+n);}
function trackMaterialHunt(map,key,n,id){
 if(!Number.isSafeInteger(n)||n<1)return;
 const rows=materialFlow().maps;
 const row=rows[map]||(rows[map]={ticks:0,offlineSeconds:0,online:{},offline:{}});
 if(id)flowAdd(row[key],id,n);
 else flowAdd(row,key,n);
}
function validMaterialFlow(flow){
 const object=value=>value&&typeof value==='object'&&!Array.isArray(value);
 const count=value=>Number.isSafeInteger(value)&&value>=0;
 const materials=value=>object(value)&&Object.entries(value).every(([id,n])=>Object.prototype.hasOwnProperty.call(DATA.items,id)&&!DATA.items[id].slot&&count(n));
 return object(flow)&&materials(flow.spent)&&object(flow.maps)&&Object.entries(flow.maps).every(([id,row])=>
  maps.some(map=>map.id===id)&&object(row)&&count(row.ticks)&&count(row.offlineSeconds)&&materials(row.online)&&materials(row.offline));
}
function materialFlowReport(){
 const data=state.materialFlow;
 if(!data)return '材料產消（R472 起）：尚無紀錄。';
 const lines=['材料產消（R472 起）','產出為區域額外材料；支出為提煉、製作等共用扣料，移倉與補領不計。P36 起線上時間含背景補算的有效狩獵時間；舊紀錄可能低估時間，歷史每時產量僅供參考。'];
 for(const map of maps){
  const row=data.maps[map.id];
  if(!row)continue;
  for(const [label,hours,items] of [['線上自動（含背景）',row.ticks/14400,row.online],['離線補算',row.offlineSeconds/3600,row.offline]]){
   if(!hours&&!Object.keys(items).length)continue;
   const itemText=Object.entries(items).map(([id,n])=>DATA.items[id].name+' ×'+n+(hours?'（'+(n/hours).toFixed(1)+'／時）':''));
   lines.push(map.name+' · '+label+' · '+(hours*60).toFixed(1)+' 分 · '+(itemText.join('、')||'區域額外材料 0'));
  }
 }
 for(const [id,n] of Object.entries(data.spent))lines.push('已用 '+DATA.items[id].name+' ×'+n);
 lines.push('提煉成本參考（依現有配方；非完整掉落或市場估價）');
 for(const [id,r] of Object.entries(materialExchangeStock)){const source=DATA.items[r.item].name,target=DATA.items[r.target||id].name;let produced=0;for(const row of Object.values(data.maps))produced+=(row.online[r.item]||0)+(row.offline[r.item]||0);lines.push(target+'：'+source+' ×'+r.qty+' / '+r.gold+' 金幣；已記錄區域產出可供 '+Math.floor(produced/r.qty)+' 次（未扣其他用途）');}
 return lines.join('\n');
}
function usageReport(){let u=state.usageStats,counts=u?u.counts:{};return ['燼途紀元 v2.9 R'+RELEASE_BUILD+'｜功能使用統計','統計起點：'+(u?new Date(u.since).toISOString():'尚無紀錄（R215 起）'),'職業：'+uiText('usage.class.'+state.hero.classId,DATA.classes.find(c=>c.id===state.hero.classId)?.name||state.hero.classId)+' ['+state.hero.classId+']'+'｜等級：'+state.hero.level,'統計版本：R215；舊版數據已分開封存，不計入本期。未涵蓋功能不代表零使用。單純瀏覽、開啟介面、刷新與取消不計入；自動行為及件數另有標示。',economyReport(),materialFlowReport(),discoveryReport(state),'--- 功能次數 ---',...Object.entries(usageKeys()).map(([k,label])=>label+' ['+k+']：'+(Object.prototype.hasOwnProperty.call(counts,k)?counts[k]:(["refinementOutput","petTraining","mountTraining","wingTraining"].includes(k)?localized("尚無新版紀錄","No new-version record"):0)))].join('\n')}
function adventureSummary(){let c=state.usageStats?.counts||{};return infoFields([['線上擊殺',c.kills||0],['首領擊殺',c.boss||0],['強化嘗試',(c.safeTry||0)+(c.riskTry||0)],['強化支出',c.forgeGold||0]])}
function openUsageStats(){showModal('冒險統計與開發回饋','<div class="info-entry"><b>本期冒險摘要（R215 起）</b><div id="usageSummary">'+adventureSummary()+'</div></div><p>歡迎自願分享統計，協助改善難度、掉落與經濟平衡。</p><p>僅保存在本機角色存檔，不自動上傳。R215 統一重新累計；舊版統計封存於存檔，不混入本期。單純開啟、查看、複製及重新整理不計入使用次數。金幣收支自 R263 獨立累計，包含本期離線結算。以下為開啟時快照，可重新整理。無角色名稱、交易識別碼或存檔內容。</p><textarea id="usageReport" readonly rows="18" style="width:100%;box-sizing:border-box"></textarea><div class="modalactions"><button id="usageCopy">複製完整統計</button><button id="usageDiscord">前往 Discord 分享</button><button id="usageRefresh">重新整理</button><button id="usageBack">返回設定</button></div><p id="usageStatus" role="status"></p>',true);let t=$('usageReport');t.value=usageReport();$('usageRefresh').onclick=()=>{t.value=usageReport();$('usageSummary').innerHTML=adventureSummary();$('usageStatus').textContent='已更新快照'};$('usageBack').onclick=settingsModal;$('usageDiscord').onclick=()=>window.open('https://discord.gg/pMu4SHqDgN','_blank','noopener,noreferrer');$('usageCopy').onclick=async()=>{t.focus();t.select();try{if(navigator.clipboard&&navigator.clipboard.writeText)await navigator.clipboard.writeText(t.value);else if(!document.execCommand('copy'))throw Error('copy');$('usageStatus').textContent='已複製，可貼至 Discord 的冒險數據分享頻道。'}catch(e){$('usageStatus').textContent='請按 Ctrl+C 或長按選取複製'}}}
function importantLog(msg){if(!state)return;let a=state.importantCombat||(state.importantCombat=[]);a.unshift({t:now(),msg:String(msg).slice(0,240)});a.length=Math.min(a.length,100)}
function stopAfterChallenge(dead){return !!(dead&&(dead.explicitChallenge||dead.dungeonBoss)&&!dead.bossRoom&&!expedition&&settings.stopChallenge!==false)}
let offlineLootBatch=false;
let activitySettlement=null;
function addLog(msg,type){if(type==='rare'&&/神聖裝備|首領限定裝備/.test(msg))importantLog(msg);if(state){let events=state.combatEvents||(state.combatEvents=[]);events.unshift({t:now(),map:state.map,enemy:target?target.name:null,round:target?target.turn:0,msg:String(msg),type:type||''});if(events.length>1000)events.length=1000}if(offlineLootBatch)return;if(activitySettlement){activitySettlement.logs.push([msg,type]);return}displayCombatLog(msg,type);}
function displayCombatLog(msg,type){let log=$('combatLog');if(!log)return;let p=document.createElement('p');p.className=type||'';p.textContent='['+new Date().toLocaleTimeString()+'] '+msg;log.prepend(p);while(log.children.length>80)log.removeChild(log.lastChild)}
function logHistory(msg){state.history.unshift({t:now(),msg:msg});if(state.history.length>100)state.history.length=100}
// Gem definitions and shared equipment socket rules.
['ruby','sapphire'].forEach(base=>{for(let lv=2;lv<=5;lv++){let d=Object.assign({},DATA.items[base]);d.name=d.name.replace('Lv.1','Lv.'+lv);d.price*=Math.pow(3,lv-1);if(d.atk)d.atk*=lv;if(d.mp)d.mp*=lv;DATA.items[base+lv]=d}});
function gemCount(id){return state.inventory.reduce((n,e)=>n+(e.item===id?e.qty:0),0)}
function takeGem(id,n){return spendMaterial(id,n)}
function gemCombineFailure(id,amount){let lv=Number((DATA.items[id]||{}).name?.slice(-1)),n=Number(amount),base=id.replace(/[2-5]$/,'');if(combatLocked())return uiText('gem.combatLocked','戰鬥中不可合成寶石，請先停止自動狩獵並脫離戰鬥。');if(!Number.isSafeInteger(n)||n<1||n>100)return uiText('gem.invalidQty','合成數量無效：請輸入 1–100 組。');if(!DATA.items[id]||DATA.items[id].type!=='gem'||!Number.isInteger(lv)||lv<1||lv>=5)return uiText('gem.maxTier','此寶石已達最高階，或物品資料不存在。');let have=availableMaterial(id);if(have<n*3)return combatMessage('gem.insufficient','{item}不足：持有 {have}，需要 {need}（鎖定及收藏不計）。',{item:itemDisplayName(id),have,need:n*3});let remaining=n*3,slots=state.inventory.length;for(let i=state.inventory.length-1;i>=0&&remaining;i--){let e=state.inventory[i];if(e.item!==id||e.locked||e.favorite)continue;let take=Math.min(remaining,e.qty);remaining-=take;if(take===e.qty)slots--}if(Math.max(0,n-stackRoom(base+(lv+1)))>Math.max(0,bagCapacity()-slots)*stackLimit(base+(lv+1)))return uiText('gem.bagFull','背包空間不足：請先整理背包或待補領物品。');return ''}
// P49: gem workshop commits once and never displays success before saving.
let gemWorkshopMessage='';
function gemSaveFailure(){return uiText('gem.saveFailure','操作未保存，已還原資源；請確認存檔後重試。')}
function gemWritable(){if(!mainWritable||checkExternalSave()){gemWorkshopMessage=uiText('gem.unwritable','存檔不可寫入，請備份並重新載入。');return false}return true}
function combineGemsBatch(id,amount){
 gemWorkshopMessage='';const n=Number(amount);
 if(typeof id!=='string'||!Object.prototype.hasOwnProperty.call(DATA.items,id))return 0;
 if(!gemWritable())return 0;
 const snapshot=JSON.parse(JSON.stringify(state)),failure=gemCombineFailure(id,n);if(failure){gemWorkshopMessage=failure;return 0}
 const lv=Number(DATA.items[id].name.slice(-1)),base=id.replace(/[2-5]$/,'');
 try{if(takeGem(id,n*3)&&giveItem(base+(lv+1),n,{source:'寶石批量合成'})){usageAdd('gemCombine',n);discoveryDone('gems');if(saveGame(false))return n}}catch(err){}
 restoreStateSnapshot(snapshot);gemWorkshopMessage=gemSaveFailure();return 0;
}
function changeGemSocket(e,id){
 gemWorkshopMessage='';if(!gemWritable())return false;
 if(combatLocked()||!e||!workshopGear().includes(e)|| (id?e.gem||!Object.prototype.hasOwnProperty.call(DATA.items,id)||DATA.items[id].type!=='gem':!e.gem))return false;
 const snapshot=JSON.parse(JSON.stringify(state));
 try{if(id?takeGem(id,1):giveItem(e.gem,1,{source:'寶石拆卸'})){if(id)e.gem=id;else delete e.gem;discoveryDone('gems');recalc();if(saveGame(false))return true}}catch(err){}
 restoreStateSnapshot(snapshot);gemWorkshopMessage=gemSaveFailure();return false;
}
function gemGearLabel(e){return itemLabel(e)+(e.gem?'':uiText('gem.emptySocket',' · 空鑲孔'))}
function openGems(previous,top,message=''){let gear=forgeItems(workshopGear(),bagSort,previous);let ids=Object.keys(DATA.items).filter(id=>DATA.items[id].type==='gem');let html='<p>'+escapeLog(uiText('gem.intro','三顆同級寶石合成下一級，每件裝備可鑲嵌一顆寶石；拆卸會返還寶石。支援批量合成，每次最多 100 組。'))+'</p>'+ids.map(id=>{let lv=Number(DATA.items[id].name.slice(-1)),max=Math.min(100,Math.floor(availableMaterial(id)/3));return '<div class="itemrow manage-row"><span>'+itemLabel({item:id})+' × '+gemCount(id)+'</span>'+(lv<5?'<div class="quantity-actions"><input data-combine-qty="'+id+'" type="number" aria-label="'+escapeLog(uiText('gem.qty','合成組數'))+'" inputmode="numeric" step="1" min="1" max="'+max+'" value="'+Math.max(1,max)+'" ><button data-combine="'+id+'" '+(max<1?'disabled':'')+'>'+escapeLog(uiText('gem.combine','批量合成'))+'</button></div>':'')+'</div>'}).join('')+workshopRows(gear,e=>'<div class="itemrow manage-row"><span>'+gemGearLabel(e)+'</span>'+(e.gem?'<button data-unsocket="'+escapeLog(e.uid)+'">'+escapeLog(uiText('gem.remove','拆卸'))+'</button>':'<select data-socket="'+escapeLog(e.uid)+'"><option value="">'+escapeLog(uiText('gem.select','選擇寶石'))+'</option>'+ids.filter(id=>availableMaterial(id)>0).map(id=>'<option value="'+id+'">'+gemDescription(id)+'</option>').join('')+'</select>')+'</div>');showModal(uiText('gem.title','寶石工坊'),'<p id="gemWorkshopStatus" role="status">'+escapeLog(message)+'</p>'+html,true);if(typeof top==='number'){let modal=$('modalRoot').querySelector('.modal');if(modal)modal.scrollTop=top}function done(message){let modal=$('modalRoot').querySelector('.modal'),pos=modal?modal.scrollTop:0;renderAll();refreshInventory();openGems(gear.map(e=>e.uid),pos,message)}document.querySelectorAll('[data-combine]').forEach(b=>b.onclick=()=>{let id=b.dataset.combine,n=Number(document.querySelector('[data-combine-qty="'+id+'"]').value),made=combineGemsBatch(id,n);done(made?uiText('gem.combined','合成完成：')+made:gemWorkshopMessage||uiText('gem.cannotCombine','合成條件不足。'))});document.querySelectorAll('[data-socket]').forEach(b=>b.onchange=()=>{let e=gear.find(x=>x.uid===b.dataset.socket),id=b.value;if(!id)return;let ok=changeGemSocket(e,id);done(ok?uiText('gem.socketSaved','已保存鑲嵌。'):gemWorkshopMessage||uiText('gem.cannotSocket','無法鑲嵌。'))});document.querySelectorAll('[data-unsocket]').forEach(b=>b.onclick=()=>{let e=gear.find(x=>x.uid===b.dataset.unsocket);let ok=changeGemSocket(e,null);done(ok?uiText('gem.removeSaved','已保存拆卸。'):gemWorkshopMessage||uiText('gem.cannotRemove','無法拆卸。'))});if(combatLocked()){document.querySelectorAll('[data-combine],[data-socket],[data-unsocket]').forEach(b=>{b.disabled=true;b.title=uiText('gem.stopHunt','請先停止狩獵並脫離戰鬥')});let m=$('modalRoot').querySelector('.modal');if(m)m.insertAdjacentHTML('afterbegin','<p class="notice">'+escapeLog(uiText('gem.viewOnly','狩獵中可查看，離開戰鬥後重新開啟即可操作。'))+'</p>')}}
const excellentOptions={atk:6,def:4,hp:30,mp:20,crit:3,mastery:4};
function excellentText(e){let names={atk:'物理／魔法攻擊',def:'防禦',hp:'生命',mp:'魔力',crit:'暴擊屬性',mastery:'元素精通（角色屬性）'};return Object.keys(e.excellent||{}).map(k=>names[k]+' +'+e.excellent[k]).join(' · ')}
function rollExcellent(e,origin){if(!origin||!origin.excellentChance||Math.random()>=origin.excellentChance)return;let k=pick(Object.keys(excellentOptions));e.excellent={[k]:excellentOptions[k]}}
function gearValues(e){let i=DATA.items[e.item],v={};for(let k of ['atk','def','hp','mp','str','agi','int','vit','spi','crit','mastery'])v[k]=Math.round((i[k]||0)*(e.roll||1))+((e.affixes||{})[k]||0)+((e.excellent||{})[k]||0)+(k==='hp'?(e.lifeBonus||0)*10:0);return v}
function gearAffixPriority(classId=state.hero.classId){let c=DATA.classes.find(x=>x.id===classId),id=c&&c.parent||classId;return ({knight:['str','vit','agi'],wizard:['int','spi','mastery'],ranger:['agi','crit','str'],cleric:['spi','int','vit'],assassin:['agi','crit','str'],summoner:['int','mastery','spi']})[id]||['str','agi','int']}
const specialAffixes={lifesteal:{name:'生命汲取',value:.03,text:'攻擊傷害 3% 轉為生命'},reflect:{name:'荊棘反傷',value:.05,text:'反射受到傷害的 5%'},penetration:{name:'元素穿透',value:.04,text:'元素穿透 +4%'},resistPoison:{name:'抗毒',value:.10,text:'中毒抗性 +10%'},resistFreeze:{name:'抗凍',value:.10,text:'冰凍抗性 +10%'},resistBurn:{name:'抗燃',value:.10,text:'燃燒抗性 +10%'}};
const exclusiveBuildAffix={astralFocus:"mastery",astralSigil:"mastery",sunfang:"crit",sunseal:"crit"};
// R439: requirements belong to individual newly generated gear, never to legacy item IDs.
const gearLevelByRarity={common:1,uncommon:5,rare:10,epic:20,legendary:35,divine:50};
function gearRequirement(e){const it=DATA.items[e.item];if(!it?.slot)return;const set=Object.values(DATA.sets).find(d=>d.classBonus&&d.pieces.includes(e.item));e.requirement={level:gearLevelByRarity[it.rarity]||1,classId:set?.classBonus.classId||null};}
function gearWearFailure(e,h=state.hero){const r=e?.requirement;if(r===undefined)return '';if(h.level<r.level)return '需要 Lv.'+r.level;const c=DATA.classes.find(x=>x.id===h.classId);if(r.classId&&r.classId!==(c?.parent||h.classId))return '限定 '+(DATA.classes.find(x=>x.id===r.classId)?.name||r.classId);return '';}
function gearRequirementText(e){const r=e.requirement;if(!r)return '';return ' <span class="tag">Lv.'+r.level+' · '+(r.classId?DATA.classes.find(x=>x.id===r.classId)?.name:'通用')+'</span>';}
// R445: quality is derived from existing integer rolls; no save migration or stat inflation.
function affixQuality(e){let n=({common:0,uncommon:1,rare:2,epic:3,legendary:4,divine:5})[DATA.items[e.item]?.rarity]||0;let rows=Object.entries(e.affixes||{}).filter(([k,v])=>['str','agi','int','vit','spi','crit','mastery'].includes(k)&&Number.isInteger(v)&&v>=1&&v<=n+1&&n>0).map(([key,value])=>{let percent=Math.round(value/(n+1)*100);return {key,value,max:n+1,percent,tier:percent===100?'完美':percent>=80?'極品':percent>=60?'優秀':percent>=40?'良好':'普通'}});return rows}
function affixQualityText(e,rows=affixQuality(e)){let names={str:'力量',agi:'敏捷',int:'智力',vit:'體力',spi:'精神',crit:'暴擊',mastery:'元素精通'};return rows.map(r=>names[r.key]+' '+r.value+'/'+r.max+'（'+r.tier+' '+r.percent+'%）').join(' · ')}
function rollGear(e){gearRequirement(e);let i=DATA.items[e.item],n=({common:0,uncommon:1,rare:2,epic:3,legendary:4,divine:5})[i.rarity]||0;e.roll=rand(90,110)/100;e.affixes={};e.specials=[];if(Math.random()<.08)e.lucky=true;let keys=['str','agi','int','vit','spi','crit','mastery'];if(n){let preferred=gearAffixPriority().filter(k=>keys.includes(k)),first=exclusiveBuildAffix[e.item]||DATA.bossSingleAffix[e.item]|| (preferred.length?preferred[rand(0,preferred.length-1)]:keys[0]);keys.splice(keys.indexOf(first),1);e.affixes[first]=rand(1,n+1)}for(let j=Object.keys(e.affixes).length;j<n;j++){let k=keys.splice(rand(0,keys.length-1),1)[0];e.affixes[k]=rand(1,n+1)}let specialChance={common:0,uncommon:0,rare:.08,epic:.18,legendary:.32,divine:.40}[i.rarity]||0;if(n>=2&&Math.random()<specialChance){e.specials=[pick(Object.keys(specialAffixes))];if(n>=4&&Math.random()<.2){let rest=Object.keys(specialAffixes).filter(k=>!e.specials.includes(k));e.specials.push(pick(rest))}}}
function classSetBonuses(equipment=state.equipment,classId=state.hero.classId){let c=DATA.classes.find(x=>x.id===classId),base=c&&c.parent||classId,out={atkPct:0,defPct:0,magicPct:0,crit:0,critDamage:0,speedPct:0,lifesteal:0,reflect:0,resistPoison:0,resistFreeze:0,resistBurn:0};Object.keys(DATA.sets).forEach(id=>{let d=DATA.sets[id],cb=d.classBonus;if(!cb||cb.classId!==base&&cb.classId!==classId)return;let n=setCount(equipment,id);Object.keys(cb.tiers).forEach(t=>{if(n>=Number(t))Object.keys(cb.tiers[t]).forEach(k=>{if(out[k]!==undefined)out[k]+=cb.tiers[t][k]})})});return out}
// R279: distinct equipped slots, not duplicate affixes, unlock specialization.
function gearBuild(equipment=state.equipment){let counts={lifesteal:0,reflect:0,penetration:0};for(let e of Object.values(equipment||{})){if(!e||!DATA.items[e.item]?.slot)continue;for(let k of Object.keys(counts))if((e.specials||[]).includes(k))counts[k]++}let tiers={};for(let k of Object.keys(counts))tiers[k]=counts[k]>=4?2:counts[k]>=3?1:0;return {counts,tiers,bonus:{lifesteal:tiers.lifesteal*.01,reflect:tiers.reflect*.02,penetration:tiers.penetration*.02}}}
function advancedBuild(equipment=state.equipment){let counts={crit:0,agi:0,mastery:0,vit:0,str:0,int:0};for(let e of Object.values(equipment||{})){if(!e||!DATA.items[e.item]?.slot)continue;for(let k of Object.keys(counts))if(Number(e.affixes?.[k])>0)counts[k]++}let tiers={};for(let k of Object.keys(counts))tiers[k]=counts[k]>=5?2:counts[k]>=3?1:0;return {counts,tiers,critDamage:tiers.crit*.05,speed:tiers.agi*.02,mastery:tiers.mastery*2,hp:tiers.vit*.03,physical:tiers.str*.03,magic:tiers.int*.03}}
function focusedBuild(equipment=state.equipment){const b=advancedBuild(equipment),g=gearBuild(equipment),counts={critical:b.counts.crit,speed:b.counts.agi,element:b.counts.mastery,survival:b.counts.vit,sustain:g.counts.lifesteal};let ranked=Object.entries(counts).sort((a,b)=>b[1]-a[1]);let id=ranked[0][1]>=5&&ranked[0][1]>ranked[1][1]?ranked[0][0]:null;return {id,counts,critDamage:id==='critical'?.10:0,speed:id==='speed'?.04:0,mastery:id==='element'?4:0,def:id==='survival'?.05:0,lifesteal:id==='sustain'?.02:0}}
const bossBuildTraits={ancientGuardian:'survival',elderTreant:'sustain',glacierWyrm:'element',cryptLord:'critical',astralSentinel:'speed',sandColossus:'survival',divineGuardian:'element',basaltMarshal:'survival',tempestKnight:'speed',eclipseOracle:'element',gateArbiter:'sustain'};
const bossBuildLabels={critical:'破綻：暴擊傷害 +8%',speed:'護盾：攻速流傷害 +8%',element:'元素弱點：元素傷害 +8%',survival:'重擊：防禦流受傷 -8%',sustain:'消耗戰：續航流受傷 -8%'};
function bossBuildTrait(t){return t?.boss&&!t.world&&!t.trial&&!t.dungeonBoss&&Object.prototype.hasOwnProperty.call(bossBuildTraits,t.id)?bossBuildTraits[t.id]:null}
// R530: phase two opens a stronger regional specialization without penalizing other builds.
function regionalPhaseBonus(t){return bossBuildTrait(t)&&t.phase>=3?.16:bossBuildTrait(t)&&t.phase>=2?.12:.08}
function bossBuildDamage(t,s,crit,element){let k=bossBuildTrait(t);return k&&s.sources?.focusedBuild?.id===k&&(k==='speed'||k==='critical'&&crit||k==='element'&&element)?1+regionalPhaseBonus(t):1}
function bossBuildDefense(t,s){let k=bossBuildTrait(t);return (k==='survival'||k==='sustain')&&s.sources?.focusedBuild?.id===k? 1-regionalPhaseBonus(t):1}
// R529: a single encounter-local shield; all damage sources use the same absorption path.
function bossShieldMax(t){return bossBuildTrait(t)==='speed'&&Number.isFinite(t.maxHp)?Math.max(0,Math.round(t.maxHp*.10)):0}
function bossShieldRemaining(t){return t.shieldHp===undefined?bossShieldMax(t):t.shieldHp}
function bossShieldDamage(t,damage,fast=false){let amount=Math.max(0,Math.round(damage)),shield=bossShieldRemaining(t);if(shield>0&&amount>0){let absorbed=Math.min(shield,amount*(fast?2:1));t.shieldHp=shield-absorbed;amount=Math.max(0,amount-Math.ceil(absorbed/(fast?2:1)));}return appliedDamage(t.hp,amount)}
function bossShieldText(t){let max=bossShieldMax(t);return max?'護盾 '+bossShieldRemaining(t)+'/'+max:''}
function regionalElementMultiplier(t,element){if(bossBuildTrait(t)!=='element'||!element||!t.element)return 1;if(element===t.element)return .9;if((element==='fire'&&t.element==='ice')||(element==='ice'&&t.element==='fire')||(element==='holy'&&t.element==='dark'))return 1.1;return 1}
function encounterDamage(t,damage,direct=false){let before=bossShieldRemaining(t),result=bossShieldDamage(t,damage,direct&&playerStats().sources?.focusedBuild?.id==='speed');if(before>0&&bossShieldRemaining(t)===0)addLog(t.name+' 的護盾已擊破！','good');return result}
function bossBuildText(t){let trait=bossBuildTrait(t),label=localized(bossBuildLabels[trait]||'',
  ({critical:'Opening: +8% critical damage',speed:'Shield: +8% speed-build damage',element:'Weakness: +8% elemental damage',
   survival:'Heavy blows: survival builds take 8% less damage',sustain:'Attrition: sustain builds take 8% less damage'})[trait]||'');return label&&t.phase>=3?label.replace('8%','16%')+localized('（第三階段強化）',' (phase 3)'):label&&t.phase>=2?label.replace('8%','12%')+localized('（第二階段強化）',' (phase 2)'):label}
// R584: show the actual equipped counter without changing combat or save data.
function regionalCounterStatus(t,s){
 const trait=bossBuildTrait(t);if(!trait)return null;
 const build=s.sources?.focusedBuild||{},count=build.counts?.[trait]||0;
 return {trait,count,active:build.id===trait,bonus:Math.round(regionalPhaseBonus(t)*100)};
}
function regionalCounterText(t,s){
 const r=regionalCounterStatus(t,s);if(!r)return '';
 return r.active?localized('反制已啟用','Counter active'):localized('反制未啟用：','Counter inactive: ')+r.count+'/5'+localized('（須唯一最高）',' (unique highest required)');
}
// R584: encounter-specific guidance uses equipped preset and actual class set bonuses.
function regionalSkillMultiplier(t,element){
 if(!bossBuildTrait(t)||!element||!t?.element)return 1;
 const weak=(element==='fire'&&t.element==='ice')||(element==='ice'&&t.element==='fire')||(element==='holy'&&t.element==='dark');
 return (weak?1.35:element===t.element?.75:1)*regionalElementMultiplier(t,element);
}
function regionalClassGuide(t,h=state.hero,equipment=state.equipment){
 if(!bossBuildTrait(t))return null;
 const skills=skillOrder(h).filter(id=>DATA.skills[id]?.power>0).map(id=>({id,mult:regionalSkillMultiplier(t,DATA.skills[id].element)}));
 const sets=Object.entries(DATA.sets).filter(([id,d])=>{const c=DATA.classes.find(x=>x.id===h.classId);return d.classBonus&&(d.classBonus.classId===h.classId||d.classBonus.classId===c?.parent)&&Object.keys(d.classBonus.tiers).some(n=>setCount(equipment,id)>=Number(n));}).map(([id,d])=>localized(d.name,id+" set"));
 return {weak:skills.filter(x=>x.mult>1).map(x=>x.id),resisted:skills.filter(x=>x.mult<1).map(x=>x.id),sets};
}
function regionalClassGuideText(t){
 const g=regionalClassGuide(t);if(!g)return '';
 const names=ids=>ids.map(id=>skillDisplayName(id)).join(' / ')||localized('無','None');
 return localized('弱點技能：','Weakness skills: ')+names(g.weak)+' · '+localized('受抗性技能：','Resisted skills: ')+names(g.resisted)+' · '+localized('職業套裝：','Class sets: ')+(g.sets.join(' / ')||localized('未啟用','Inactive'));
}
function focusedBuildPanel(b){let names={critical:'暴擊傷害 +10%',speed:'攻速 +4%',element:'元素精通 +4',survival:'防禦 +5%',sustain:'吸血 +2%'};return '<div class="stat"><span>專注流派（至少 5 件且唯一最高）</span><b>'+(names[b.id]||'未啟用（同數量不啟用）')+'</b></div><div class="stat"><span>流派件數</span><b>暴擊 '+b.counts.critical+' · 攻速 '+b.counts.speed+' · 元素 '+b.counts.element+' · 防禦 '+b.counts.survival+' · 續航 '+b.counts.sustain+'</b></div>'}
function gearSpecialStats(equipment=state.equipment){let out={lifesteal:0,reflect:0,penetration:0,resistPoison:0,resistFreeze:0,resistBurn:0};Object.values(equipment||{}).forEach(e=>(e&&e.specials||[]).forEach(k=>{if(out[k]!==undefined)out[k]+=specialAffixes[k].value}));let cb=classSetBonuses(equipment);['lifesteal','reflect','resistPoison','resistFreeze','resistBurn'].forEach(k=>out[k]+=cb[k]||0);let build=gearBuild(equipment);for(let k of Object.keys(build.bonus))out[k]+=build.bonus[k];out.lifesteal=Math.min(.15,out.lifesteal+focusedBuild(equipment).lifesteal);out.reflect=Math.min(.25,out.reflect);out.penetration=Math.min(.25,out.penetration);['resistPoison','resistFreeze','resistBurn'].forEach(k=>out[k]=Math.min(.5,out[k]));return out}
function statusResistance(status,equipment=state.equipment,specials=null){let key={poison:'resistPoison',freeze:'resistFreeze',burn:'resistBurn'}[status];return key?(specials||gearSpecialStats(equipment))[key]||0:0}
function applyGearLeech(dmg,specials=null){let rate=(specials||gearSpecialStats()).lifesteal;if(!rate||!state)return 0;let h=state.hero,before=h.hp;h.hp=clamp(h.hp+Math.round(dmg*rate),0,h.maxHp);let healed=h.hp-before;if(healed)combatSceneEvent('heal',healed);if(healed)addLog('裝備生命汲取恢復 '+healed+' 點生命。','good');return healed}
function applyGearReflect(dmg,specials=null){let rate=(specials||gearSpecialStats()).reflect;if(!rate||!target||target.hp<=0)return 0;let reflected=encounterDamage(target,Math.max(0,Math.round(dmg*rate)));if(reflected){target.hp-=reflected;combatSceneEvent('dealt',reflected);state.stats.damage+=reflected;addLog(combatMessage('combat.msg.reflect','荊棘反傷對 {enemy} 造成 {amount} 點傷害。',{enemy:combatEnemyLabel(target),amount:reflected}),'good')}return reflected}
function gearResonance(equipment=state.equipment){let priority=gearAffixPriority(),matched=0,total=0;Object.values(equipment||{}).forEach(e=>{if(!e)return;for(let k of Object.keys(e.affixes||{})){total++;if(priority.includes(k))matched++}});let tier=matched>=5?2:matched>=3?1:0;return {matched,total,tier,bonus:tier===2?.06:tier===1?.03:0,priority}}
function gearAffixFit(e){let aff=Object.keys(e&&e.affixes||{}),priority=gearAffixPriority(),matched=aff.filter(k=>priority.includes(k)),res=gearResonance();return {total:aff.length,matched:matched.length,stats:matched,priority:priority,score:aff.length?matched.length/aff.length:0,resonance:res}}
function clearPlayerStatus(){Object.keys(playerStatus).forEach(k=>playerStatus[k]=0)}
function playerStatusText(){let a=[];if(playerStatus.armorBreak>0)a.push(combatMessage('hud.player.armorBreak','破甲 {turns} 回合',{turns:playerStatus.armorBreak}));if(playerStatus.slow>0)a.push(combatMessage('hud.player.slow','遲緩 {turns} 回合',{turns:playerStatus.slow}));if(playerStatus.weaken>0)a.push(combatMessage('hud.player.weaken','虛弱 {turns} 回合',{turns:playerStatus.weaken}));if(playerStatus.poison>0)a.push(combatMessage('hud.player.poison','中毒 {turns} 回合',{turns:playerStatus.poison}));if(playerStatus.freeze>0)a.push(combatMessage('hud.player.freeze','冰凍 {turns} 回合',{turns:playerStatus.freeze}));if(playerStatus.burn>0)a.push(combatMessage('hud.player.burn','燃燒 {turns} 回合',{turns:playerStatus.burn}));return a.join(' · ')}
function setCount(equipment=state.equipment,id='iron'){let d=DATA.sets[id];return d?new Set(Object.values(equipment).filter(e=>e&&d.pieces.includes(e.item)).map(e=>e.item)).size:0}
// R511: universal set styles, cumulative two/three-piece thresholds.
const setStyleDefs=DATA.setStyles;
function setStyleTierText(key,value){let labels={def:['防禦','Defense'],hp:['生命','HP'],speed:['攻速','Attack speed'],magic:['魔攻','Magic attack'],mastery:['元素精通','Elemental mastery'],atk:['物攻','Physical attack']},l=labels[key];return localized(l[0],l[1])+' '+(value>=0?'+':'')+(key==='mastery'?String(value):Math.round(value*100)+'%')}
function setStyleName(id){return localized(DATA.sets[id].name,DATA.setStyleEnglish[id]||id)}
function setStyleTiers(id){let d=setStyleDefs[id];return d?[[2,d[1],d[2]],[3,d[1],d[3]]].filter(r=>r[2]>0&&r[0]<=DATA.sets[id].pieces.length):[]}
function setStyleDescription(id){return setStyleTiers(id).map(r=>localized(r[0]+'件：',r[0]+' pieces: ')+setStyleTierText(r[1],r[2])).join(' · ')}
function setStyles(equipment){let bonus={def:0,hp:0,speed:0,magic:0,mastery:0,atk:0},rows=[];for(const [id,[name,key,two,three]] of Object.entries(setStyleDefs)){let n=setCount(equipment||{},id),tiers=setStyleTiers(id),value=tiers.reduce((sum,r)=>sum+(n>=r[0]?r[2]:0),0);bonus[key]+=value;if(n)rows.push({id,name,key,n,value,two,three,total:DATA.sets[id].pieces.length})}return {bonus,rows}}
function setStylePanel(styles){return '<div class="stat"><span>'+localized('套裝流派','Set styles')+'</span><b>'+ (styles.rows.map(r=>{let next=setStyleTiers(r.id).find(t=>t[0]>r.n);return setStyleName(r.id)+' '+r.n+'/'+r.total+'：'+setStyleTierText(r.key,r.value)+(next?localized('（下階：',' (next: ')+setStyleTierText(next[1],next[2])+localized('）',')'):'')}).join(' · ')||localized('未穿戴流派套裝','No style sets equipped'))+'</b></div>'}
function setBonuses(equipment){let out={};Object.keys(DATA.sets).forEach(id=>{let d=DATA.sets[id],n=setCount(equipment,id);Object.keys(d.tiers).forEach(k=>{if(n>=Number(k))Object.keys(d.tiers[k]).forEach(stat=>{out[stat]=(out[stat]||0)+d.tiers[k][stat]})})});return out}
function ownedSetItems(){const owned=new Set();for(const rows of [Object.values(state.equipment),state.inventory,state.warehouse||[],state.pendingLoot||[]])for(const x of rows)if(x)owned.add(x.item);return owned}
function setProgress(e,context){let id=e&&Object.keys(DATA.sets).find(k=>DATA.sets[k].pieces.includes(e.item));if(!id)return null;let d=DATA.sets[id],all=context?(context.owned||(context.owned=ownedSetItems())):ownedSetItems(),owned=new Set(d.pieces.filter(x=>all.has(x)));let worn=setCount(state.equipment,id),slot=DATA.items[e.item].slot,after=setCount({...state.equipment,[slot]:e},id),c=DATA.classes.find(x=>x.id===state.hero.classId),base=c&&c.parent||state.hero.classId,cb=d.classBonus&&(d.classBonus.classId===base||d.classBonus.classId===state.hero.classId)?d.classBonus:null,tiers=Array.from(new Set(Object.keys(d.tiers).concat(cb?Object.keys(cb.tiers):[]).map(Number))).sort((a,b)=>a-b);return {id,worn,after,owned:owned.size,total:d.pieces.length,missing:d.pieces.filter(x=>!owned.has(x)),next:tiers.find(n=>n>worn)||0}}
function setSwapDelta(e){let it=e&&DATA.items[e.item];if(!it||!it.slot)return [];let after={...state.equipment,[it.slot]:e},changes=[],c=DATA.classes.find(x=>x.id===state.hero.classId),base=c&&c.parent||state.hero.classId;for(let id of Object.keys(DATA.sets)){let d=DATA.sets[id],old=state.equipment[it.slot];if(old?.item===e.item||(!d.pieces.includes(e.item)&&!(old&&d.pieces.includes(old.item))))continue;let before=setCount(state.equipment,id),next=setCount(after,id);if(before===next)continue;for(let n of Object.keys(d.tiers).map(Number).sort((a,b)=>a-b)){if((before>=n)!==(next>=n))changes.push({id,tier:n,gain:next>=n,stats:d.tiers[n]})}let cb=d.classBonus;if(cb&&(cb.classId===base||cb.classId===state.hero.classId))for(let n of Object.keys(cb.tiers).map(Number).sort((a,b)=>a-b)){if((before>=n)!==(next>=n))changes.push({id,tier:n,gain:next>=n,stats:cb.tiers[n],classOnly:true})}for(let [tier,key,value] of setStyleTiers(id)){if((before>=tier)!==(next>=tier))changes.push({id,tier,gain:next>=tier,stats:{[key]:value},style:true})}}return changes}
function setSwapText(e){let labels={atk:'物理／魔法攻擊',def:'防禦',hp:'生命',mp:'魔力',str:'力量',agi:'敏捷',int:'智力',vit:'體力',spi:'精神',crit:'暴擊',mastery:'元素精通（角色屬性）',atkPct:'攻擊',defPct:'防禦',magicPct:'魔法攻擊',critDamage:'暴擊傷害',speedPct:'攻速',lifesteal:'吸血',reflect:'反傷',resistPoison:'抗毒',resistFreeze:'抗凍',resistBurn:'抗燃'};return setSwapDelta(e).map(c=>c.style?localized(c.gain?'啟用 ':'失去 ',c.gain?'Gain ':'Lose ')+setStyleName(c.id)+localized(' 流派 '+c.tier+'件：',' style '+c.tier+' pieces: ')+Object.keys(c.stats).map(k=>setStyleTierText(k,(c.gain?1:-1)*c.stats[k])).join('、'):(c.gain?'啟用':'失去')+' '+DATA.sets[c.id].name+(c.classOnly?'職業效果 ':'')+' '+c.tier+'件：'+Object.keys(c.stats).map(k=>(labels[k]||k)+(c.gain?' +':' -')+(['atkPct','defPct','magicPct','critDamage','speedPct','lifesteal','reflect','resistPoison','resistFreeze','resistBurn'].includes(k)||k==='crit'&&c.classOnly?Math.round(c.stats[k]*100)+'%':c.stats[k])).join('、')).join('；')}
function setPlans(){let base=state.equipment,strategy=smartEquipStrategy(),score=eq=>classUtilityScore(eq,strategy),zero=score(base),pool=new Map(),wanted=new Set(Object.values(DATA.sets).flatMap(d=>d.pieces)),out=[];for(const [rows,where] of [[Object.values(base),'穿戴'],[state.inventory,'背包'],[state.warehouse||[],'倉庫'],[state.pendingLoot||[],'待補領']])for(const e of rows){if(!e||!wanted.has(e.item))continue;if(!pool.has(e.item))pool.set(e.item,[]);pool.get(e.item).push({e,where})}for(let id of Object.keys(DATA.sets)){let d=DATA.sets[id],eq={...base},pieces=[];for(let item of d.pieces){let slot=DATA.items[item].slot,best=null,bestScore=-Infinity;for(let x of pool.get(item)||[]){if(gearWearFailure(x.e))continue;let v=score({...eq,[slot]:x.e});if(v>bestScore){best=x;bestScore=v}}if(best){eq[slot]=best.e;pieces.push(best)}}if(pieces.length>=2){let gain=score(eq)-zero;out.push({id,pieces,gain,count:setCount(eq,id),total:d.pieces.length})}}return out.sort((a,b)=>b.gain-a.gain)}
function setPlanPanel(){let plans=setPlans();return '<details><summary>已持有套裝搭配試算</summary><p class="muted">依目前智慧換裝流派逐件選擇同名零件，再試算整組換裝；包含倉庫及待補領，僅供參考。</p>'+ (plans.length?plans.map(p=>'<div class="itemrow"><div><b>'+DATA.sets[p.id].name+' '+p.count+'/'+p.total+' 件</b><small>'+p.pieces.map(x=>escapeLog(itemName(x.e))+'（'+x.where+'）').join('、')+'</small>'+(setStyleDefs[p.id]?'<small>'+localized('流派：','Style: ')+escapeLog(setStyleTiers(p.id).filter(r=>p.count>=r[0]).map(r=>setStyleTierText(r[1],r[2])).join(' · '))+'</small>':'')+'</div><b>評分差 '+(p.gain>=0?'+':'')+p.gain.toFixed(1)+'</b></div>').join(''):'尚未持有同套裝兩種零件')+'</details>'}
function setSummary(e,labels,context){let p=setProgress(e,context);if(!p)return '';let d=DATA.sets[p.id],cb=d.classBonus,base=(DATA.classes.find(x=>x.id===state.hero.classId)||{}).parent||state.hero.classId,extra=cb&&(cb.classId===base||cb.classId===state.hero.classId)?'；職業專屬：'+Object.keys(cb.tiers).map(n=>n+'件 '+Object.keys(cb.tiers[n]).map(k=>({atkPct:'攻擊',defPct:'防禦',magicPct:'魔法攻擊',crit:'暴擊率',critDamage:'暴擊傷害',speedPct:'攻速',lifesteal:'吸血',reflect:'反傷',resistPoison:'抗毒',resistFreeze:'抗凍',resistBurn:'抗燃'}[k]||k)+' +'+(cb.tiers[n][k]*100)+'%').join('、')).join('；'):cb?'；目前職業不啟用專屬效果':'';return ' · '+d.name+'套裝（已穿戴 '+p.worn+'/'+p.total+'；已收集 '+p.owned+'/'+p.total+'；換裝後 '+p.after+'/'+p.total+'；'+(p.next?'下階需 '+p.next+' 件；':'已達最高階；')+Object.keys(d.tiers).map(n=>n+'件 '+Object.keys(d.tiers[n]).map(k=>labels[k]+'+'+d.tiers[n][k]).join('、')).join('；')+extra+(setStyleDefs[p.id]?localized('；流派：','; Style: ')+setStyleDescription(p.id):'')+'）'}
function gearSummary(e,context){let labels={atk:'物理／魔法攻擊',def:'防禦',hp:'生命',mp:'魔力',str:'力量',agi:'敏捷',int:'智力',vit:'體力',spi:'精神',crit:'暴擊',mastery:'元素精通（角色屬性）'},v=gearValues(e);return Object.keys(v).filter(k=>v[k]).map(k=>labels[k]+' +'+v[k]).join(' · ')+setSummary(e,labels,context)}
// Persistent companion progression, shared by previews and combat.
const companionDefs={pet:{name:'灰羽',unlock:1,label:'寵物',stat:'atk',per:2},mount:{name:'旅途戰馬',unlock:10,label:'坐騎',stat:'def',per:2},wing:{name:'餘燼之翼',unlock:20,label:'翅膀',stat:'hp',per:15}};
function companion(key){let d=companionDefs[key];if(!state[key])state[key]={name:d.name,level:1,active:false};return state[key]}
function toggleCompanion(k){if(!Object.prototype.hasOwnProperty.call(companionDefs,k)||state.hero.level<companionDefs[k].unlock)return false;const snapshot=JSON.parse(JSON.stringify(state));let c=companion(k);if(k==='mount'||k==='wing'){if(c.active)rememberDiscovery(state,k);else discoveryDone(k)}c.active=!c.active;recalc();if(!saveGame(false)){restoreStateSnapshot(snapshot);return false}return true}
function companionBonus(){let g={atk:0,def:0,hp:0,mp:0},count=0;Object.keys(companionDefs).forEach(k=>{let d=companionDefs[k],c=state[k]||{level:1,active:false};if(c.active&&state.hero.level>=d.unlock){g[d.stat]+=d.per*c.level;if(k==='wing'){let tier=c.tier||1;g.hp+=(tier-1)*60;g.atk+=(tier-1)*8;g.def+=(tier-1)*5}count++}});if(count===3){g.atk+=5;g.def+=5;g.hp+=30}return g}
function trainCompanionBatch(k,amount=1){if(!Object.prototype.hasOwnProperty.call(companionDefs,k)||combatLocked()||state.hero.level<companionDefs[k].unlock)return 0;let n=Number(amount);if(!Number.isSafeInteger(n)||n<1||n>10)return 0;const snapshot=JSON.parse(JSON.stringify(state));let c=companion(k),done=0;while(done<n&&c.level<10&&state.hero.gold>=c.level*100){goldChange(-(c.level*100),'companion');c.level++;done++}if(done){usageAdd("companion",done);usageAdd(k+"Training",done);if(k==='mount'||k==='wing')discoveryDone(k);recalc();if(!saveGame(false)){restoreStateSnapshot(snapshot);return 0}}return done}
const legacyTrainingDefs={power:{name:'攻擊研修',stat:'atk',per:2,item:'ironOre'},guard:{name:'防禦研修',stat:'def',per:2,item:'iceCrystal'},life:{name:'生命研修',stat:'hp',per:20,item:'sunstone'},precision:{name:'武技研修',stat:'atk',per:1,item:'chaosCrystal'},fortitude:{name:'堅韌研修',stat:'def',per:1,item:'elementScroll'},vitality:{name:'生命精修',stat:'hp',per:10,item:'lifeJewel'},emberPower:{name:'餘燼武器精通',stat:'atk',per:2,item:'bossEmber',level:122,cap:50},emberGuard:{name:'餘燼護甲精通',stat:'def',per:2,item:'bossEmber',level:122,cap:50},emberLife:{name:'餘燼生命精通',stat:'hp',per:15,item:'bossEmber',level:122,cap:50}};
// R582: each field and room has a source-exclusive permanent training sink.
for(const [i,map] of maps.entries()){const stat=['atk','def','hp'][i%3];for(const kind of ['field','room']){const item=kind==='field'?'fieldSample_'+map.id:DATA.ecologyRoom[map.id];legacyTrainingDefs['ecology_'+kind+'_'+map.id]={name:map.name+(kind==='field'?'野外研修':'首領研修'),english:(DATA.regionEnglish[map.id]?.[0]||map.id)+(kind==='field'?' Field Training':' Boss Training'),stat,per:stat==='hp'?5:1,item,level:100,cap:100,ecology:true};}}
const LEGACY_CAP=100;
for(const [key,[name,en,stat]] of Object.entries(DATA.ecologyActivity)){legacyTrainingDefs['activity_'+key]={name:name+'研修',english:en+' Training',stat,per:stat==='hp'?5:1,item:'activitySeal_'+key,level:100,cap:100,ecology:true};}
function activitySealReward(key,eligible,random=Math.random){return eligible&&Object.prototype.hasOwnProperty.call(DATA.ecologyActivity,key)&&random()<.5?'activitySeal_'+key:null;}
function grantActivitySeal(key,eligible,source){const id=activitySealReward(key,eligible);if(id)receiveLoot(id,{source,map:currentMap().name});}
function legacyCap(k){return legacyTrainingDefs[k]?.cap||LEGACY_CAP}
function legacyLevel(k){return legacyTrainingDefs[k]?.level||100}
function legacyRank(k){return state.hero.legacyTraining?.[k]||0}
function legacyMaterialRate(k){return legacyTrainingDefs[k]?.ecology?1:k.startsWith('ember')?5:k==='precision'||k==='fortitude'||k==='vitality'?1:10}
function legacyGoldTotal(r){return 5000*r*(r+1)+10000*Math.max(0,r-25)*(Math.max(0,r-25)+1)/2+50000*Math.max(0,r-50)*(Math.max(0,r-50)+1)/2+150000*Math.max(0,r-75)*(Math.max(0,r-75)+1)/2}
function legacyMaterialTotal(k,r){if(k.startsWith('ecology_room_')){const first=Math.min(3,r);return first*(first+1)/2+3*Math.max(0,r-3)}return k.startsWith('activity_')?r+Math.floor(r/25)*(r%25)+25*Math.floor(r/25)*(Math.floor(r/25)-1)/2:legacyMaterialRate(k)*r*(r+1)/2}
function legacyCost(k){let r=legacyRank(k);return {gold:legacyGoldTotal(r+1)-legacyGoldTotal(r),qty:legacyMaterialTotal(k,r+1)-legacyMaterialTotal(k,r)}}
function legacyFailure(k){if(!Object.prototype.hasOwnProperty.call(legacyTrainingDefs,k))return '無效研修';if(combatLocked())return '請先脫離戰鬥';if(state.hero.level<legacyLevel(k))return 'Lv.'+legacyLevel(k)+' 解鎖';if(legacyRank(k)>=legacyCap(k))return '已達上限';let c=legacyCost(k);if(state.hero.gold<c.gold)return '金幣不足';if(availableMaterial(legacyTrainingDefs[k].item)<c.qty)return '材料不足';return ''}
function legacyBatchQuote(k,n){if(legacyFailure(k)||!Number.isSafeInteger(n)||n<1||n>legacyCap(k)-legacyRank(k))return null;let r=legacyRank(k),sum=n*(2*r+n+1)/2;let gold=legacyGoldTotal(r+n)-legacyGoldTotal(r),qty=legacyMaterialTotal(k,r+n)-legacyMaterialTotal(k,r);return state.hero.gold>=gold&&availableMaterial(legacyTrainingDefs[k].item)>=qty?{gold,qty,n}:null}
function legacyTrain(k,n=1){let c=legacyBatchQuote(k,n);if(!c)return false;let snapshot=JSON.stringify(state),d=legacyTrainingDefs[k],r=legacyRank(k);if(!spendMaterial(d.item,c.qty))return false;goldChange(-c.gold,'legacyTraining');(state.hero.legacyTraining||(state.hero.legacyTraining={}))[k]=r+n;usageAdd('legacyTraining',n);discoveryDone('legacy');recalc();if(!saveGame(false)){restoreStateSnapshot(JSON.parse(snapshot));addLog(uiText('training.saveFail','研修儲存失敗，已恢復原資源與級數。'),'bad');return false}return true}
// P29: keep each source exclusive, and display useful training choices without a long list.
let legacyView='general';
function legacyGroup(k){return k.startsWith('ecology_field_')?'field':k.startsWith('ecology_room_')?'room':k.startsWith('activity_')?'activity':'general'}
function legacyAffordable(k){if(legacyFailure(k))return 0;const r=legacyRank(k),d=legacyTrainingDefs[k],gold=state.hero.gold,qty=availableMaterial(d.item);let lo=0,hi=legacyCap(k)-r;while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(legacyGoldTotal(r+mid)-legacyGoldTotal(r)<=gold&&legacyMaterialTotal(k,r+mid)-legacyMaterialTotal(k,r)<=qty)lo=mid;else hi=mid-1}return lo}
function trainingDisplayName(k,d){
 const group=legacyGroup(k);if(group==='general')return uiText('training.name.'+k,d.name);
 if(group==='activity')return combatMessage('training.activityName',localized('{name}研修','{name} Training'),{name:itemDisplayName(d.item)});
 const map=maps.find(m=>k==='ecology_'+group+'_'+m.id);if(!map)return localized(d.name,d.english||d.name);
 return group==='field'?combatMessage('training.fieldName',localized('{name}野外研修','{name} Field Training'),{name:regionName(map)}):combatMessage('training.roomName',localized('{name}首領研修','{name} Boss Training'),{name:regionName(map)});
}
function trainingFailureText(k,err){switch(err){case '無效研修':return uiText('training.invalid',err);case '請先脫離戰鬥':return uiText('training.combat',err);case '已達上限':return uiText('training.cap',err);case '金幣不足':return uiText('training.gold',err);case '材料不足':return uiText('training.material',err);default:return combatMessage('training.level',localized('Lv.{level} 解鎖','Lv.{level} required'),{level:legacyLevel(k)});}}
function legacyPanel(){const groups=[['general','基礎研修','General'],['field','區域野外','Regional fields'],['room','首領房間','Boss rooms'],['activity','遠征活動','Activities']];const rows=Object.entries(legacyTrainingDefs).filter(([k])=>legacyGroup(k)===legacyView);const stats={atk:uiText('training.atk','攻擊'),def:uiText('training.def','防禦'),hp:uiText('training.hp','生命')};return '<h4>'+uiText('ops.r292.7',localized('遠征研修（Lv.100）','Expedition training (Lv.100)'))+'</h4><p>'+uiText('ops.r292.8',localized('永久加成，輪迴保留。使用背包、倉庫及保管箱內未鎖定、未收藏的材料。','Permanent bonuses retained through rebirth. Uses unprotected materials from bag, warehouse and vault.'))+'</p><div class="legacy-tabs" role="group" aria-label="'+uiText('training.category','研修分類')+'">'+groups.map(([id,zh,en])=>'<button type="button" data-legacy-view="'+id+'" aria-pressed="'+(legacyView===id)+'">'+uiText('training.group.'+id,localized(zh,en))+'</button>').join('')+'</div><p class="muted">'+(legacyView==='room'?uiText('training.roomHint','首領印記僅由對應首領房間掉落（1%）。每級最多消耗 3 件，亦可保留用於專屬裝備兌換。'):legacyView==='field'?uiText('training.fieldHint','對應野外魔物限定材料，含有效離線掉落判定（1%）。'):legacyView==='activity'?uiText('training.activityHint','各活動的專屬材料，請依物品來源選擇玩法。'):uiText('training.generalHint','Lv.100 起解鎖；餘燼研修需 Lv.122。'))+'</p><div class="legacy-grid">'+rows.map(([k,d])=>{const r=legacyRank(k),cap=legacyCap(k),c=legacyCost(k),err=legacyFailure(k),owned=availableMaterial(d.item),max=err?0:legacyAffordable(k),label=err?trainingFailureText(k,err):uiText('ops.r292.9',localized('研修','Train'));return '<section class="legacy-card"><b>'+escapeLog(trainingDisplayName(k,d))+' · '+r+'/'+cap+'</b><small>'+uiText('ops.r292.11',localized('基礎加成','Base bonus'))+' · '+stats[d.stat]+' +'+r*d.per+' / +'+cap*d.per+'</small><progress max="'+cap+'" value="'+r+'" aria-label="'+uiText('training.progress','研修進度')+'"></progress>'+(r<cap?'<small>'+escapeLog(itemName({item:d.item}))+' · '+uiText('training.owned','持有 ')+owned+' · '+uiText('training.next','下級 ')+c.qty+'</small><small>'+uiText('training.nextGold','下級金幣 ')+c.gold.toLocaleString()+' · '+uiText('training.remaining','滿級尚需材料 ')+(legacyMaterialTotal(k,cap)-legacyMaterialTotal(k,r)).toLocaleString()+'</small><div class="quantity-actions"><input type="number" min="1" max="'+Math.max(1,cap-r)+'" value="1" id="legacyQty-'+k+'" aria-label="'+uiText('training.quantity','研修級數')+'"><button type="button" data-legacy-max="'+k+'" '+(max?'':'disabled')+'>'+uiText('training.max','最多')+(max?' '+max:'')+'</button><button data-legacy-train="'+k+'" '+(err?'disabled':'')+'>'+label+'</button></div>':'<small>'+uiText('training.complete','已滿級')+'</small>')+'</section>'}).join('')+'</div>'}
function openCompanions(){let labels={atk:uiText('growth.atk','物理／魔法攻擊'),def:uiText('growth.def','防禦'),hp:uiText('growth.hp','生命')};showModal('遠征夥伴與羈絆',Object.keys(companionDefs).map(k=>{let d=companionDefs[k],c=companion(k),locked=state.hero.level<d.unlock;return '<div class="itemrow"><div><b>'+uiText('growth.'+k,d.label)+' · '+uiText('growth.'+k+'Name',d.name)+' Lv.'+c.level+'</b><small>'+labels[d.stat]+' +'+d.per*c.level+' · '+(locked?'Lv.'+d.unlock+' '+uiText('growth.unlock','解鎖'):c.active?uiText('growth.active','已啟用'):uiText('growth.inactive','未啟用'))+'</small></div><button data-companion="'+k+'" '+(locked?'disabled':'')+'>'+(c.active?uiText('growth.disable','停用'):uiText('growth.enable','啟用'))+'</button><div class="quantity-actions"><input type="number" min="1" max="10" value="1" aria-label="'+uiText('growth.trainQty','培養次數')+'" id="trainQty-'+k+'" style="width:65px"><button data-train="'+k+'" '+(locked||c.level>=10?'disabled':'')+'>'+combatMessage('growth.trainCost','培養（首級 {gold} 金幣）',{gold:c.level*100})+'</button></div></div>'}).join('')+'<p>'+uiText('growth.bond','三種夥伴同時啟用：羈絆提供攻擊 +5、防禦 +5、生命 +30。')+'</p>'+legacyPanel());function refresh(){recalc();renderAll();refreshSelectedDetail();openCompanions()}document.querySelectorAll('[data-legacy-view]').forEach(b=>b.onclick=()=>{const v=b.dataset.legacyView;if(['general','field','room','activity'].includes(v)){legacyView=v;openCompanions()}});document.querySelectorAll('[data-legacy-max]').forEach(b=>b.onclick=()=>{const k=b.dataset.legacyMax,n=legacyAffordable(k),input=$('legacyQty-'+k);if(n&&input)input.value=n});document.querySelectorAll('[data-legacy-train]').forEach(b=>b.onclick=()=>{let k=b.dataset.legacyTrain,n=Number($('legacyQty-'+k).value),c=legacyBatchQuote(k,n);if(!c){addLog(uiText('growth.legacyInvalid','研修數量無效或資源不足。'),'bad');return}if(confirm(combatMessage('growth.legacyConfirm','確認研修 {count} 級，消耗 {gold} 金幣及 {qty} 件材料？',{count:n,gold:c.gold,qty:c.qty}))){if(legacyTrain(k,n)){recalc();renderAll();refreshSelectedDetail();openCompanions()}else alert(uiText('growth.legacyNotSaved','研修未完成，請檢查存檔狀態。'))}});document.querySelectorAll('[data-companion]').forEach(b=>b.onclick=()=>{let k=b.dataset.companion,c=companion(k);if(state.hero.level<companionDefs[k].unlock)return;if(toggleCompanion(k))refresh();else addLog(uiText('growth.notSaved','夥伴設定未保存。'),"bad")});document.querySelectorAll('[data-train]').forEach(b=>b.onclick=()=>{let k=b.dataset.train,n=trainCompanionBatch(k,$('trainQty-'+k).value);if(!n){addLog(uiText('growth.trainInvalid','培養條件不足、戰鬥中或數量無效。'),'bad');return}addLog(combatMessage('growth.trainDone','夥伴培養完成 {count} 級。',{count:n}),'good');refresh()})}
const titleDefs={hunter:{name:'荒野獵手',label:'累計擊敗 10 隻魔物',goal:10,progress:()=>state.hero.kills||0,bonus:{atk:2}},explorer:{name:'遠征先鋒',label:'探索 3 個區域',goal:3,progress:()=>state.stats.explored.length,bonus:{hp:15}},boss:{name:'首領征服者',label:'擊敗 1 次首領',goal:1,progress:()=>state.stats.bosses||0,bonus:{def:3}}};
function titleUnlocked(id){let d=titleDefs[id];return !!d&&d.progress()>=d.goal}
function titleBonus(){let id=state.hero.activeTitle;return titleUnlocked(id)?titleDefs[id].bonus:{}}
function selectTitle(id){if(id&&!titleUnlocked(id))return false;state.hero.activeTitle=id;recalc();return true}
// Cosmetic honors are assigned by the maintainer to a trade identity, never a character name.
const honorDefs=Object.freeze({observer:'冒險觀測者',researcher:'遠征研究員',inspector:'餘燼巡查者',planner:'遠征策劃者',pioneer:'餘燼先驅',butterfly:'蝶翼先驅'});
const honorAwards=Object.freeze(/* HONOR_AWARDS_START */ {"EX-4927B4982E984B49A84107E0027B97AF":["butterfly"],"EX-A6B21003F7C544EDE9B4D125BF74543F":["butterfly"]} /* HONOR_AWARDS_END */); // EX identity -> array of honor IDs; maintainer-reviewed only
// R315: achievement honors are separate from administrator awards and never grant stats.
const achievementHonors=Object.freeze({achievementKills:['百萬征伐者','Million Slayer','kills'],achievementBosses:['首領征服者','Boss Conqueror','bosses'],achievementDungeons:['地城行者','Dungeon Wayfarer','dungeons'],achievementMaps:['大陸探索者','Continental Explorer','maps'],achievementGear:['裝備收藏大師','Gear Curator','gear']});
function achievementHonorRows(s){return lifetimeMilestones(s).map(r=>{let id=Object.keys(achievementHonors).find(k=>achievementHonors[k][2]===r.id);return {id,ready:r.goals.length>0&&r.done===r.goals.length,goal:r.goals[r.goals.length-1],value:r.value}})}
function honorName(k){let d=Object.prototype.hasOwnProperty.call(achievementHonors,k)?achievementHonors[k]:null;return d?uiText('honor.r315.'+k,d[0]):honorDefs[k]||''}
let gearHonorState=null;
function honorEligible(k){if(Object.prototype.hasOwnProperty.call(achievementHonors,k)){let d=achievementHonors[k],h=state.hero,st=state.stats||{};if(d[2]==='kills')return h.kills>=1000000;if(d[2]==='bosses')return st.bosses>=5000;if(d[2]==='dungeons')return st.dungeons>=1000;if(d[2]==='maps')return maps.every(m=>(st.explored||[]).includes(m.id));if(gearHonorState===state)return true;let ready=achievementHonorRows(state).some(r=>r.id===k&&r.ready);if(ready)gearHonorState=state;return ready}return availableHonors().includes(k)}
function achievementHonorPanel(){return '<h4>'+uiText('honor.r315.title','長期成就稱號')+'</h4><p class="muted">'+uiText('honor.r315.note','完成分類全部階段即可展示，不增加戰力。')+'</p>'+achievementHonorRows(state).map(r=>'<div class="itemrow"><div><b>'+honorName(r.id)+'</b><small>'+Math.min(r.value,r.goal)+'/'+r.goal+'</small></div><button data-honor="'+r.id+'" '+(!r.ready||state.hero.honorTitle===r.id?'disabled':'')+'>'+uiText(state.hero.honorTitle===r.id?'honor.r315.active':r.ready?'honor.r315.select':'honor.r315.locked',state.hero.honorTitle===r.id?'展示中':r.ready?'展示':'未解鎖')+'</button></div>').join('')}
// R379: keep reviewed award evidence separate from active trade routing.
function honorHistory(s){return s&&s.honorIdentityHistory||[]}
function validateHonorHistory(s){if(s.permanentHonors!==undefined&&(!Array.isArray(s.permanentHonors)||s.permanentHonors.length>Object.keys(honorDefs).length||new Set(s.permanentHonors).size!==s.permanentHonors.length||s.permanentHonors.some(k=>typeof k!=="string"||!Object.prototype.hasOwnProperty.call(honorDefs,k))))throw Error("invalid permanent honors");if(s.honorIdentityHistory===undefined)return;let h=s.honorIdentityHistory;if(!Array.isArray(h)||h.length>256||new Set(h).size!==h.length||h.some(id=>typeof id!=='string'||!/^EX-[0-9A-F]{32}$/.test(id)))throw Error('invalid honor identity history')}
function rememberHonorIdentity(s,id){if(!s||!/^EX-[0-9A-F]{32}$/.test(id||''))return;let h=honorHistory(s);capturePermanentHonors(s,h.concat(id));if(!h.includes(id)){s.honorIdentityHistory=h.concat(id).slice(-256)}}
function capturePermanentHonors(s,ids){let result=new Set(s.permanentHonors||[]);for(let key of ids)if(Object.prototype.hasOwnProperty.call(honorAwards,key))for(let k of honorAwards[key])if(Object.prototype.hasOwnProperty.call(honorDefs,k))result.add(k);s.permanentHonors=[...result];return s.permanentHonors}
function availableHonors(){let ids=honorHistory(state).slice();try{let id=localStorage.getItem(TRADE_ID_KEY);if(/^EX-[0-9A-F]{32}$/.test(id||''))ids.push(id)}catch(e){}return capturePermanentHonors(state,ids)}
function activeHonor(){let k=state.hero.honorTitle;return honorEligible(k)?honorName(k):''}
function selectHonor(k){if(k!==''&&!honorEligible(k))return false;if((state.hero.honorTitle||'')===k)return false;let old=state.hero.honorTitle,usage=JSON.stringify(state.usageStats||null);state.hero.honorTitle=k;usageAdd('honorSelect');if(!saveGame(false)){state.hero.honorTitle=old;state.usageStats=JSON.parse(usage)||undefined;return false}return true}
function honorPanel(){let unlocked=availableHonors();return '<h4>榮譽展示與玩家貢獻紀念稱號</h4><p>純榮譽展示，不影響戰力。請透過 Discord 提供交易識別碼，由管理者審核授予。JSON 自動保存交易身分、歷史身分及紀錄；已授予榮譽永久保存於 JSON，歷史身分僅供恢復，不影響交易權限。舊版可使用身分備份恢復。請勿公開存檔。</p><div class="modalactions"><button id="honorBackup">匯出身分備份</button><button id="honorRestore">匯入身分備份</button><input id="honorBackupFile" type="file" accept=".json,application/json" hidden></div><button id="honorApply">複製稱號申請資訊</button><div class="itemrow"><span>目前展示：'+(activeHonor()||'無')+'</span><button data-honor="" '+(!activeHonor()?'disabled':'')+'>卸下</button></div>'+Object.keys(honorDefs).map(k=>'<div class="itemrow"><span>'+honorDefs[k]+'</span><button data-honor="'+k+'" '+(!unlocked.includes(k)||state.hero.honorTitle===k?'disabled':'')+'>'+(unlocked.includes(k)?(state.hero.honorTitle===k?'展示中':'展示'):'待授予')+'</button></div>').join('')}
// R306: catalogue progress derived from the existing provenance registry, only on collection view.
function collectionCatalogue(s){let ids=Object.keys(DATA.items).filter(id=>DATA.items[id].slot),seen=new Set();for(let r of Object.values(s.registry||{}))if(r&&Object.prototype.hasOwnProperty.call(DATA.items,r.item)&&DATA.items[r.item].slot)seen.add(r.item);let groups={};for(let id of ids){let slot=DATA.items[id].slot;(groups[slot]||(groups[slot]=[])).push(id)}return {total:ids.length,done:ids.filter(id=>seen.has(id)).length,groups:Object.entries(groups).map(([slot,items])=>({slot,total:items.length,done:items.filter(id=>seen.has(id)).length,missing:items.filter(id=>!seen.has(id))}))}}
function lifetimeMilestones(s){let c=collectionCatalogue(s),exclusive=new Set([...maps.flatMap(m=>m.exclusiveGear||[]),...Object.values(DATA.activityGear).flat()]),legacyTotal=c.total-exclusive.size,legacyDone=c.done-[...exclusive].filter(id=>Object.values(s.registry||{}).some(r=>r&&r.item===id)).length,st=s.stats||{},h=s.hero||{},count=v=>Number.isSafeInteger(v)&&v>=0?v:0,known=new Set(maps.map(m=>m.id)),explored=new Set((Array.isArray(st.explored)?st.explored:[]).filter(id=>known.has(id))).size;let rows=[['kills',count(h.kills),[100,1000,10000,100000,1000000]],['bosses',count(st.bosses),[10,100,500,1000,5000]],['dungeons',count(st.dungeons),[10,50,100,500,1000]],['maps',explored,[...new Set([1,3,known.size].filter(n=>n<=known.size))]],['gear',legacyDone,[...new Set([.25,.5,.75,1].map(n=>Math.ceil(legacyTotal*n)).filter(n=>n>0))]]];return rows.map(([id,value,goals])=>({id,value,goals,done:goals.filter(n=>value>=n).length,next:goals.find(n=>value<n)||null}))}
function extendedMilestones(s){return lifetimeMilestones(s).filter(r=>['kills','bosses','dungeons'].includes(r.id)).map(r=>{let goals={kills:[2000000,5000000,10000000],bosses:[10000,25000,50000],dungeons:[2000,5000,10000]}[r.id];return {...r,goals,done:goals.filter(n=>r.value>=n).length,next:goals.find(n=>r.value<n)||null}})}
function lifetimeMilestonePanel(){let rows=lifetimeMilestones(state).concat(extendedMilestones(state).map(r=>({...r,advanced:true}))),labels={kills:'累計擊殺',bosses:'首領擊敗',dungeons:'擊敗地城守衛',maps:'探索地圖',gear:'裝備圖鑑'},done=rows.reduce((n,r)=>n+r.done,0),total=rows.reduce((n,r)=>n+r.goals.length,0);return '<h4>'+uiText('milestone.r311.title','長期成就')+' · '+done+'/'+total+'</h4><p class="muted">'+uiText('milestone.r311.note','依既有紀錄即時計算，不另發獎勵。地城以抵達守衛計算。')+'</p><div class="lifetime-milestones">'+rows.map(r=>'<div class="lifetime-row"><span>'+uiText('milestone.r311.'+r.id,labels[r.id])+(r.advanced?' · '+uiText('milestone.r340.advanced','進階'):'')+'</span><b>'+r.value.toLocaleString()+'</b><small>'+uiText('milestone.r311.stage','階段')+' '+r.done+'/'+r.goals.length+' · '+(r.next===null?uiText('milestone.r311.complete','已完成'):uiText('milestone.r311.next','下一目標')+' '+r.next.toLocaleString())+'</small><progress aria-label="'+escapeLog(uiText('milestone.r311.'+r.id,labels[r.id]))+'" max="'+(r.next||r.goals[r.goals.length-1]||1)+'" value="'+Math.min(r.value,r.next||r.goals[r.goals.length-1]||1)+'"></progress></div>').join('')+'</div>'}
function setCollectionRows(s){let seen=new Set(Object.values(s.registry||{}).filter(Boolean).map(r=>r.item));return Object.entries(DATA.sets).map(([id,d])=>{let pieces=[...new Set(d.pieces)],missing=pieces.filter(k=>!seen.has(k));return {id,total:pieces.length,done:pieces.length-missing.length,missing}})}
function setCollectionPanel(s){let rows=setCollectionRows(s);return '<details class="collection-group"><summary>套裝歷史收藏 · '+rows.filter(r=>r.done===r.total).length+'/'+rows.length+'</summary><p class="muted">依歷史登記計算，出售不扣進度；不影響戰力。</p>'+rows.map(r=>'<div class="itemrow"><div><b>'+escapeLog(DATA.sets[r.id].name)+' · '+r.done+'/'+r.total+'</b><small>'+(r.missing.length?'缺少：'+r.missing.map(k=>escapeLog(DATA.items[k].name)).join('、'):'已集齊')+'</small></div></div>').join('')+'</details>'}
function collectionCataloguePanel(c=collectionCatalogue(state)){let pct=c.total?Math.floor(c.done*100/c.total):0;return setCollectionPanel(state)+'<h4>'+uiText('quality.r309.0','裝備圖鑑 · 歷史登記')+'</h4><p>'+uiText('quality.r309.1','已收錄 ')+''+c.done+'/'+c.total+'（'+pct+'%）'+uiText('quality.r309.2','；出售或分解不扣除已登記種類。未登記的自動出售及略過掉落不計入。')+'</p>'+c.groups.map(g=>'<details class="collection-group"><summary>'+escapeLog(uiText("quality.r313.slot."+g.slot,g.slot))+' · '+g.done+'/'+g.total+'</summary><small>'+ (g.missing.length?uiText('quality.r309.3','尚未收錄：')+g.missing.map(id=>escapeLog(DATA.items[id].name)).join('、'):uiText('quality.r309.4','此分類已完成'))+'</small></details>').join('')+'<h4>'+uiText('quality.r309.5','收藏里程碑')+'</h4>'+[25,50,75,100].map(n=>'<div class="itemrow"><span>'+uiText('quality.r309.6','圖鑑完成 ')+''+n+'%</span><b>'+(pct>=n?uiText('quality.r309.7','已達成'):uiText('quality.r309.8','未達成'))+'</b></div>').join('')}
function titlePanel(){let names={atk:'物理／魔法攻擊',hp:'生命',def:'防禦'};return '<h4>稱號與成就</h4><p>同時只能啟用一個稱號；更換時移除舊加成。</p><button data-title="">卸下稱號</button>'+Object.keys(titleDefs).map(id=>{let d=titleDefs[id],ok=titleUnlocked(id);return '<div class="itemrow"><div><b>'+d.name+'</b><small>'+d.label+' · '+Math.min(d.progress(),d.goal)+'/'+d.goal+' · '+Object.keys(d.bonus).map(k=>names[k]+' +'+d.bonus[k]).join('、')+'</small></div><button data-title="'+id+'" '+(!ok||state.hero.activeTitle===id?'disabled':'')+'>'+(state.hero.activeTitle===id?'已啟用':ok?'啟用':'未解鎖')+'</button></div>'}).join('')}
const masterBranches={power:'武力精通',guard:'守護精通',life:'生命精通',element:'元素傷害精通（大師）',gold:'狩獵精通（擊殺金幣）'};
function masterRank(k){return (state.hero.masterRanks||{})[k]||0}
function masterFree(){return (state.hero.masterLevel||0)-Object.keys(masterBranches).reduce((n,k)=>n+masterRank(k),0)}
function masterBranchDetails(k,classId=state.hero.classId){if(k==='element'){let c=DATA.classes.find(x=>x.id===classId),skills=c&&c.skills||[],elementSkills=skills.filter(id=>DATA.skills[id]?.element).map(skillDisplayName),basic=basicAttackElement(classId),labels={arcane:'秘能',holy:'神聖',fire:'火焰',ice:'冰霜',dark:'暗影',earth:'大地',nature:'自然',poison:'毒'};let use=basic?combatMessage('master.ui.basic','{element} 普通攻擊',{element:uiText('combat.element.'+basic,labels[basic]||basic)}):uiText('master.ui.physical','目前普通攻擊為物理');let skillText=elementSkills.length?combatMessage('master.ui.skills','；元素技能：{names}',{names:elementSkills.join('、')}):uiText('master.ui.noSkills','；目前職業技能沒有元素傷害技能');return combatMessage('master.desc.element','每級使元素傷害增加 1 個百分點；大師分支、角色屬性元素精通與元素卷軸三項最終倍率相乘。{basic}{skills}；物理攻擊不受此分支加成。',{basic:use,skills:skillText})}if(k==='gold')return uiText('master.desc.gold','每級使擊殺魔物取得的金幣 +1%，最高 +30%；不影響任務、活動通關或其他非擊殺金幣獎勵。');if(k==='power')return uiText('master.desc.power','每級使物理攻擊與魔法攻擊 +1%，最高 +30%。');if(k==='guard')return uiText('master.desc.guard','每級使防禦 +1%，最高 +30%。');if(k==='life')return uiText('master.desc.life','每級使最大生命 +1%，最高 +30%。');return ''}
function masterAllocate(k,amount=1){if(combatLocked()||!Object.prototype.hasOwnProperty.call(masterBranches,k)||masterFree()<1||masterRank(k)>=30)return false;let n=amount==='all'?30:Number(amount);if(!Number.isSafeInteger(n)||n<1)return false;n=Math.min(n,masterFree(),30-masterRank(k));const snapshot=JSON.parse(JSON.stringify(state));state.hero.masterRanks=state.hero.masterRanks||{};state.hero.masterRanks[k]=masterRank(k)+n;usageAdd("master",n);recalc();if(!saveGame(false)){restoreStateSnapshot(snapshot);return false;}return true}
const serviceFees={rename:10000,stat:5000,skill:5000,talent:10000,master:10000};
function serviceFee(kind){return (state.hero.services||{})[kind]?serviceFees[kind]:0}
function characterService(kind,value){if(combatLocked()||!Object.prototype.hasOwnProperty.call(serviceFees,kind))return false;let h=state.hero,fee=serviceFee(kind),refund=0,base;if(h.gold<fee)return false;if(kind==='rename'){value=String(value||'').trim();if(!validHeroName(value)||value===h.name)return false}else if(kind==='stat'){base=DATA.classes.find(c=>c.id===h.classId).stats;refund=Object.keys(h.stats).reduce((n,k)=>n+Math.max(0,h.stats[k]-(base[k]||0)),0)}else if(kind==='skill'){refund=Object.values(h.skillLevels||{}).reduce((n,r)=>n+Math.max(0,r-1),0)}else if(kind==='talent'){refund=Object.values(h.talentRanks||{}).reduce((n,r)=>n+r,0)}else refund=Object.values(h.masterRanks||{}).reduce((n,r)=>n+r,0);if(kind!=='rename'&&!refund)return false;if(['skill','talent'].includes(kind)&&refund>(h.growthSpent||0))return false;let before=JSON.stringify(state);if(kind==='rename')h.name=value;else if(kind==='stat'){h.stats={...base};h.freePoints+=refund}else if(kind==='skill'){h.skillLevels={};h.growthSpent-=refund}else if(kind==='talent'){h.talentRanks={};h.growthSpent-=refund}else h.masterRanks={};goldChange(-(fee),'service');h.services={...(h.services||{}),[kind]:true};usageAdd({rename:'rename',stat:'resetStat',skill:'resetSkill',talent:'resetTalent',master:'resetMaster'}[kind]);recalc();if(!saveGame(false)){Object.assign(state,JSON.parse(before));return false}return true}
function serviceButton(kind,label){return '<button data-service="'+kind+'">'+label+'（'+(serviceFee(kind)?serviceFee(kind).toLocaleString()+' 金幣':'首次免費')+'）</button>'}
function wireServices(){document.querySelectorAll('[data-service]').forEach(b=>b.onclick=()=>{let k=b.dataset.service,v=k==='rename'?prompt('輸入新名稱（最多 16 字）',state.hero.name):null;if(k==='rename'&&v===null)return;if(!confirm('確認'+b.textContent+'？'))return;if(!characterService(k,v)){alert('未完成：請確認已離開戰鬥、金幣足夠且有可重置點數或有效新名稱。');return}renderAll();refreshSelectedDetail()})}
function masterReset(){return characterService('master')}

function killGold(exp){return Math.round(Math.max(4,Math.round(exp*(state.hero.level<=15?.45:Math.max(.16,.45-(state.hero.level-15)*.006))))*(1+masterRank('gold')*.01))}
function fieldMonsterScale(heroLevel,mapLevel){let over=Math.max(0,Number(heroLevel||0)-(Number(mapLevel||0)+3));return {hp:1+Math.min(over,15)*.06,atk:1+Math.min(over,15)*.035}}
// Veteran hunting is a per-map opt-in for cleared regions.
const veteranField={hp:1.35,atk:1.2,exp:1.2};
const fieldDifficultyLabels={normal:'普通',veteran:'進階',master:'精銳'};
function masterFieldEligible(map,s=state){
 return bossRoomEligible(map,s)&&s.hero.level>=Math.max(60,map.level);
}
function selectedFieldTier(map,s=state){
 if(s.fieldMaster?.includes(map.id))return 'master';
 return s.fieldVeteran?.includes(map.id)?'veteran':'normal';
}
function masterFieldMultipliers(map){
 const gap=Math.max(0,60-map.level);
 return {hp:(180+gap*2)/100,atk:(140+gap)/100,exp:1.35};
}
function fieldHuntProfile(map,scaling,ordinary=true,s=state){
 const selected=ordinary?selectedFieldTier(map,s):'normal';
 const tier=selected==='master'&&masterFieldEligible(map,s)?'master':
  selected==='veteran'&&bossRoomEligible(map,s)?'veteran':'normal';
 if(tier==='normal')return {...scaling,exp:1,tier};
 const difficulty=tier==='master'?masterFieldMultipliers(map):veteranField;
 return {hp:scaling.hp*difficulty.hp,atk:scaling.atk*difficulty.atk,exp:difficulty.exp,tier};
}
function fieldHuntExperience(exp,profile){return Math.round(exp*profile.exp);}
function fieldTierAvailable(map,tier){
 if(tier==='normal')return true;
 if(tier==='veteran')return bossRoomEligible(map);
 return tier==='master'&&masterFieldEligible(map);
}
function setFieldDifficulty(map,tier){
 if(!map||!maps.includes(map)||combatLocked()||state.bossRoom||checkExternalSave()||!fieldTierAvailable(map,tier))return false;
 if(selectedFieldTier(map)===tier)return true;
 const before=JSON.parse(JSON.stringify(state));
 const veteran=(state.fieldVeteran||[]).filter(id=>id!==map.id),master=(state.fieldMaster||[]).filter(id=>id!==map.id);
 if(tier==='veteran')veteran.push(map.id);
 if(tier==='master')master.push(map.id);
 state.fieldVeteran=veteran;
 state.fieldMaster=master;
 if(saveGame(false,'野外難度'))return true;
 restoreStateSnapshot(before);
 return false;
}
function setVeteranField(map,enabled){return setFieldDifficulty(map,enabled?'veteran':'normal');}
function fieldDifficultyText(map){
 const selected=selectedFieldTier(map);
 const active=fieldHuntProfile(map,{hp:1,atk:1}).tier;
 return selected===active?'目前為'+fieldDifficultyLabels[active]+'。':'等級不足，暫時使用普通難度。';
}
function veteranFieldControls(){
 const map=currentMap(),master=masterFieldMultipliers(map);
 return '<section class="hunt-score-panel"><h4>'+map.name+' · 野外難度</h4>'+
  '<p>進階：生命 +35%、攻擊 +20%、經驗 +20%。擊敗本區首領後解鎖。</p>'+
  '<p>精銳：生命 +'+Math.round((master.hp-1)*100)+'%、攻擊 +'+Math.round((master.atk-1)*100)+'%、經驗 +35%、區域材料掉率 +10 個百分點。需擊敗本區首領並達 Lv.'+Math.max(60,map.level)+'。</p>'+
  '<p>難度從下一場生效；基礎倍率及材料加成適用離線，隨機怪物特性適用線上。</p>'+
  '<div class="service-actions">'+Object.entries(fieldDifficultyLabels).map(([tier,label])=>
   '<button id="fieldTier-'+tier+'" '+(combatLocked()||state.bossRoom||!fieldTierAvailable(map,tier)||selectedFieldTier(map)===tier?'disabled':'')+'>'+label+'</button>').join('')+'</div>'+
  '<p id="fieldVeteranResult" role="status">'+fieldDifficultyText(map)+'</p></section>';
}
const fieldTraits=[
 {name:'堅韌',hp:1.25,atk:1,def:1},
 {name:'狂暴',hp:1,atk:1.20,def:1},
 {name:'鐵壁',hp:1,atk:1,def:1.30}
];
function rollFieldTrait(enemy,roll=Math.random()){
 const trait=fieldTraits[Math.floor(roll*20)];
 if(!trait)return;
 enemy.trait=trait.name;
 enemy.hp=enemy.maxHp=Math.round(enemy.maxHp*trait.hp);
 enemy.atk=Math.round(enemy.atk*trait.atk);
 if(trait.def>1)enemy.def=Math.max(enemy.def+2,Math.round(enemy.def*trait.def));
 enemy.exp=Math.round(enemy.exp*1.15);
}
function applyFieldHuntProfile(enemy,map,growth,base){
 const profile=fieldHuntProfile(map,growth,!enemy.world&&!enemy.golden&&!enemy.boss);
 if(profile.exp===1)return;
 enemy.hp=enemy.maxHp=Math.round(base[2]*profile.hp);
 enemy.atk=Math.round(base[3]*profile.atk);
 enemy.exp=fieldHuntExperience(base[7],profile);
 enemy.huntTier=profile.tier;
 rollFieldTrait(enemy);
}
function masterRows(){return '<h4 id="overviewMasterAnchor">'+combatMessage('master.ui.heading','大師技能樹 · 剩餘 {points} 點',{points:masterFree()})+'</h4>'+Object.keys(masterBranches).map(k=>'<div class="itemrow"><div><b>'+uiText('master.branch.'+k,masterBranches[k])+' '+masterRank(k)+'/30 · +'+masterRank(k)+'%</b><small>'+masterBranchDetails(k)+'</small></div><div class="quantity-actions"><label>'+uiText('master.ui.qty','數量')+' <input type="number" min="1" max="30" value="1" id="masterQty-'+k+'" style="width:5em"></label><button data-master="'+k+'" '+(masterFree()<1||masterRank(k)>=30||combatLocked()?'disabled':'')+'>'+uiText('master.ui.allocate','加點')+'</button></div></div>').join('')+'<button id="masterReset">'+combatMessage('master.ui.reset','重置大師點數（{fee}）',{fee:serviceFee('master')?combatMessage('master.ui.fee','{gold} 金幣',{gold:serviceFee('master')}):uiText('master.ui.free','首次免費')})+'</button>'}
// R455: bounded equipment-based bonus; preserves every existing flat enhancement point.
function enhancementBonus(e){let i=DATA.items[e.item],n=Math.max(0,Number(e.enhance)||0),k=Math.min(n,50),weapon=i.slot==='武器';return {atk:weapon?n*2+Math.floor((i.atk||0)*k*.015):0,def:weapon?0:n+Math.floor((i.def||0)*k*.015),hp:weapon?0:Math.floor((i.hp||0)*k*.015)};}
function playerStats(equipment=state.equipment,includeEnhancement=true){let h=state.hero,t=Object.assign({str:0,agi:0,int:0,vit:0,spi:0,crit:0,mastery:0},h.stats),g={atk:0,def:0,hp:0,mp:0},sources={base:Object.assign({},t),gear:{},gems:{},enhance:{},companions:{},sets:{}};Object.values(equipment).forEach(e=>{if(!e)return;let i=DATA.items[e.item];if(!i||!i.slot)return;let v=gearValues(e);Object.keys(v).forEach(k=>sources.gear[k]=(sources.gear[k]||0)+v[k]);Object.keys(t).forEach(k=>t[k]+=Number(v[k]||0));Object.keys(g).forEach(k=>g[k]+=Number(v[k]||0));if(e.gem&&DATA.items[e.gem]){let gem=DATA.items[e.gem];Object.keys(g).forEach(k=>{let n=Number(gem[k]||0);g[k]+=n;sources.gems[k]=(sources.gems[k]||0)+n})}let b=includeEnhancement?enhancementBonus(e):{atk:0,def:0,hp:0};for(let k of ['atk','def','hp']){g[k]+=b[k];sources.enhance[k]=(sources.enhance[k]||0)+b[k]}});sources.legacyTraining={atk:0,def:0,hp:0};for(let [k,d] of Object.entries(legacyTrainingDefs)){let v=legacyRank(k)*d.per;sources.legacyTraining[d.stat]+=v;g[d.stat]+=v}let cb=companionBonus();sources.companions=cb;Object.keys(g).forEach(k=>g[k]+=cb[k]);let sb=setBonuses(equipment);sources.sets=sb;Object.keys(sb).forEach(k=>{if(k in g)g[k]+=sb[k];else if(k in t)t[k]+=sb[k]});let master=state.hero.masterLevel||0;sources.master={atk:master,def:master,hp:master*5};Object.keys(sources.master).forEach(k=>g[k]+=sources.master[k]);let tb=titleBonus();sources.titles=tb;Object.keys(tb).forEach(k=>g[k]+=tb[k]);let bonus=Math.max(0,state.guild.level-1)*.01,resonance=gearResonance(equipment),classSet=classSetBonuses(equipment),f=1+bonus,might=1+talentRank("might")*.03,guard=1+talentRank("guard")*.03,focus=1+talentRank("focus")*.03,weak=playerStatus.weaken>0?.9:1,armor=playerStatus.armorBreak>0?.85:1,slow=playerStatus.slow>0?.8:1;sources.resonance={matched:resonance.matched,tier:resonance.tier,bonus:resonance.bonus};sources.classSet=classSet;let specials=gearSpecialStats(equipment);sources.specials=specials;sources.build=gearBuild(equipment);let advanced=advancedBuild(equipment);sources.advancedBuild=advanced;let styles=setStyles(equipment),style=styles.bonus;sources.setStyles=styles;let focused=focusedBuild(equipment);sources.focusedBuild=focused;return {sources:sources,specials:specials,classSet:classSet,multipliers:{guild:bonus,might:might-1,guard:guard-1,focus:focus-1,resonance:resonance.bonus,classSetAtk:classSet.atkPct,classSetDef:classSet.defPct,classSetMagic:classSet.magicPct},attributes:t,atk:Math.round((8+h.level*2+t.str*2+g.atk)*f*might*(1+masterRank('power')*.01)*(1+resonance.bonus)*(1+classSet.atkPct)*(1+advanced.physical)*(1+style.atk)*weak),magic:Math.round((8+h.level*2+t.int*2+g.atk)*f*might*(1+masterRank('power')*.01)*(1+resonance.bonus)*(1+classSet.magicPct)*(1+advanced.magic)*(1+style.magic)*weak),def:Math.round((2+h.level+t.vit+g.def)*f*guard*(1+masterRank('guard')*.01)*(1+classSet.defPct)*(1+rebirthEndurance(h.rebirth))*(1+style.def)*(1+focused.def)*armor),crit:Math.min(.65,.04+t.agi*.003+t.crit*.008+classSet.crit),critDamage:1.7+t.crit*.015+classSet.critDamage+advanced.critDamage+focused.critDamage,hit:Math.min(.99,.85+t.agi*.005),evade:Math.min(.35,t.agi*.005),speed:Math.min(2,Math.min(2,1+t.agi*.012)*(1+classSet.speedPct)*(1+advanced.speed)*(1+style.speed)*(1+focused.speed))*slow,mastery:t.mastery+advanced.mastery+style.mastery+focused.mastery,spirit:t.spi,maxHp:Math.round((80+h.level*12+t.vit*8+g.hp)*f*guard*(1+masterRank('life')*.01)*(1+advanced.hp)*(1+rebirthVitality(h.rebirth))*(1+style.hp)*(1+Object.values(equipment).reduce((n,e)=>n+Math.min(5,Math.max(0,Number(e?.lifeBonus)||0)),0)*.002)),maxMp:Math.round((40+h.level*5+t.spi*6+g.mp)*f*focus)}}
function guildAward(key,amount){let g=state.guild;g.achievements=g.achievements||[];if(key&&g.achievements.includes(key))return;if(key)g.achievements.push(key);usageAdd("guildRep",amount);g.exp+=amount;while(g.exp>=g.level*50){g.exp-=g.level*50;g.level++;addLog('公會升級至 Lv.'+g.level+'！','rare')}recalc()}
function renderStatSources(s){let el=$('statSources');if(!el)return;let names={str:'力量',agi:'敏捷',int:'智力',vit:'體力',spi:'精神',crit:'暴擊屬性',mastery:'元素精通（角色屬性）',atk:'物理／魔法攻擊',def:'防禦',hp:'生命',mp:'魔力'};let groups=[['基礎屬性','base'],['裝備（含詞綴）','gear'],['寶石','gems'],['強化','enhance'],['夥伴及羈絆','companions'],['套裝','sets'],['稱號','titles'],['大師等級','master'],['遠征研修','legacyTraining']];let html=groups.map(x=>'<div class="stat"><span>'+x[0]+'</span><b>'+ (Object.keys(s.sources[x[1]]).filter(k=>s.sources[x[1]][k]).map(k=>names[k]+' '+s.sources[x[1]][k]).join(' · ')||'無')+'</b></div>').join('')+[['公會','guild'],['力量天賦（攻擊）','might'],['守護天賦（防禦／生命）','guard'],['專注天賦（魔力）','focus']].map(x=>'<div class="stat"><span>'+x[0]+'</span><b>+'+Math.round(s.multipliers[x[1]]*100)+'%</b></div>').join('');setStableHTML("statSources",html+setStylePanel(s.sources.setStyles)+focusedBuildPanel(s.sources.focusedBuild)+Object.keys(masterBranches).map(k=>'<div class="stat"><span>'+masterBranches[k]+'</span><b>+'+masterRank(k)+'%</b></div>').join('')+'<div class="stat"><span>裝備特殊詞綴／抗性</span><b>吸血 '+Math.round((s.specials&&s.specials.lifesteal||0)*100)+'% · 反傷 '+Math.round((s.specials&&s.specials.reflect||0)*100)+'% · 元素穿透 '+Math.round((s.specials&&s.specials.penetration||0)*100)+'% · 抗毒 '+Math.round((s.specials&&s.specials.resistPoison||0)*100)+'% · 抗凍 '+Math.round((s.specials&&s.specials.resistFreeze||0)*100)+'% · 抗燃 '+Math.round((s.specials&&s.specials.resistBurn||0)*100)+'%</b></div><div class="stat"><span>職業套裝效果</span><b>攻擊 +'+Math.round((s.classSet&&s.classSet.atkPct||0)*100)+'% · 魔攻 +'+Math.round((s.classSet&&s.classSet.magicPct||0)*100)+'% · 防禦 +'+Math.round((s.classSet&&s.classSet.defPct||0)*100)+'% · 暴擊率 +'+Math.round((s.classSet&&s.classSet.crit||0)*100)+'% · 暴擊傷害 +'+Math.round((s.classSet&&s.classSet.critDamage||0)*100)+'% · 攻速 +'+Math.round((s.classSet&&s.classSet.speedPct||0)*100)+'%</b></div><div class="stat"><span>元素卷軸</span><b>攻擊 +'+(state.hero.elementLevel||0)*3+'% · 承傷 -'+(state.hero.elementLevel||0)*2+'%</b></div>');}
function recalc(){let s=playerStats();state.hero.maxHp=s.maxHp;state.hero.maxMp=s.maxMp;state.hero.hp=clamp(state.hero.hp,0,s.maxHp);state.hero.mp=clamp(state.hero.mp,0,s.maxMp)}
function localized(zh,en){return document.documentElement?.lang==='en'?en:zh}
function classDisplayName(c){return c?uiText('usage.class.'+c.id,c.name):''}
function classDisplayRole(c){return c?uiText('class.role.'+(c.parent||c.id),c.role):''}
function classDisplayDescription(c){return c?uiText('class.desc.'+(c.parent||c.id),c.desc):''}
function regionName(map){return uiText('content.map.'+map.id,localized(map.name,DATA.regionEnglish[map.id]?.[0]||map.name))}
function regionDescription(map){return uiText('description.map.'+map.id,localized(map.desc,DATA.regionEnglish[map.id]?.[1]||map.desc))}
function skillDescription(id){const sk=DATA.skills[id];return sk?uiText('description.skill.'+id,localized(sk.desc,DATA.skillEnglish[id]?.[1]||sk.desc)):''}
function itemDescription(id){const item=DATA.items[id];return item&&item.desc?uiText('description.item.'+id,item.desc):''}
function monsterName(id){const name=DATA.monsters[id]?.[0]||id;return uiText('content.monster.'+id,localized(name,DATA.monsterEnglish[id]||name))}
function skillDisplayName(id){const sk=DATA.skills[id],name=sk?sk.name:id;return uiText('content.skill.'+id,localized(name,DATA.skillEnglish[id]?.[0]||name))}
function itemDisplayName(id){const i=DATA.items[id],name=i?i.name:id;return uiText('content.item.'+id,localized(name,DATA.itemEnglish[id]||name))}
function regionQuestRank(map){return map.questRank??maps.indexOf(map)}
function rankName(rank){return localized(rank,({'普通':'Common','強力':'Strong','精英':'Elite','首領':'Boss'})[rank]||rank)}
function currentMap(){return maps.find(m=>m.id===state.map)||maps[0]}
const eventModes={abyssExpedition:{name:"深淵遠征",level:135,fee:50000,seconds:600,stages:8,gold:150000},endless:{name:"無盡魔潮",level:10,fee:0,seconds:Infinity,stages:Infinity,gold:0},kalima:{name:'卡利瑪',level:45,fee:0,seconds:300,stages:3,gold:1500},arena:{name:'惡魔廣場',level:10,fee:150,seconds:180,stages:6,gold:700},castle:{name:'血色城堡',level:8,fee:0,seconds:240,stages:4,gold:1000}};
const eventDifficulties={normal:{name:'普通',hp:1,atk:1,gold:1,level:0},hard:{name:'困難',hp:1.7,atk:1.35,gold:1.5,level:10},hell:{name:'地獄',hp:2.6,atk:1.8,gold:2.2,level:20},abyss:{name:'深淵',hp:4.5,atk:3.2,gold:2.7,level:0}};
// R297: bounded, class-specific personal records; no resource rewards.
function personalRecord(s,key,value,lower=false){if(!Number.isSafeInteger(value)||value<1||!validPersonalKey(key))return false;let r=s.personalRecords||(s.personalRecords={});if(r[key]!==undefined&&(lower?r[key]<=value:r[key]>=value))return false;r[key]=value;return true}
function validPersonalKey(key){if(key.startsWith('buildhunt:')||key.startsWith('buildevent:')){let [kind,cls,build,...rest]=key.split(':');if(!Object.prototype.hasOwnProperty.call(recordBuildLabels,build))return false;return kind==='buildhunt'?rest.length===2&&validPersonalKey(['hunt',cls,...rest].join(':')):rest.length===4&&['time','waves'].includes(rest[0])&&validPersonalKey([rest[0],cls,...rest.slice(1)].join(':'))}if(key.startsWith("build:")){let [_,cls,build,metric,...extra]=key.split(":");return !extra.length&&DATA.classes.some(c=>c.id===cls)&&["none","mixed","crit","agi","mastery","vit","lifesteal","reflect","penetration"].includes(build)&&["hit","crit"].includes(metric)}let [kind,cls,id,d,map,...extra]=key.split(':');if(extra.length||!DATA.classes.some(c=>c.id===cls))return false;if(kind==='growth')return d===undefined&&['level','power','gold','enhance','gear','income','hit','crit'].includes(id);if(kind==='hunt')return map===undefined&&['kills','exp'].includes(id)&&maps.some(m=>m.id===d);if(kind==='sparring')return map===undefined&&(d===undefined||d==='extreme')&&maps.some(m=>m.boss===id);if(kind==='boss')return d===undefined&&maps.some(m=>m.boss===id);return ['time','waves'].includes(kind)&&Object.prototype.hasOwnProperty.call(eventModes,id)&&Object.prototype.hasOwnProperty.call(eventDifficulties,d)&&maps.some(m=>m.id===map)&&(kind==='waves'?id==='endless':id!=='endless')&&(d!=='abyss'||id==='endless')}
function validatePersonalRecords(s){let r=s.personalRecords;if(!r)return;s.personalRecords=Object.fromEntries(Object.entries(r).filter(([k,v])=>validPersonalKey(k)&&Number.isSafeInteger(v)&&v>0))}
function eventPersonal(e){let kind=e.mode==='endless'?'waves':'time',value=kind==='waves'?Math.floor(e.score/100):Number.isFinite(e.started)?Math.max(1,now()-e.started):0;let cls=state.hero.classId,parts=[e.mode,e.difficulty||'normal',state.map];if(e.recordBuild===activeRecordBuild()&&!e.buildChanged)personalRecord(state,['buildevent',cls,e.recordBuild,kind,...parts].join(':'),value,kind==='time');return personalRecord(state,[kind,cls,...parts].join(':'),value,kind==='time')}
// R298: sample equipped gear only, bounded work per save.
const growthLabels={level:'最高角色等級',power:'最高角色評分',gold:'最高持有金幣',enhance:'最高穿戴強化',gear:'最高穿戴裝備評分',income:'單筆最高金幣收入',hit:'最高單次直接傷害',crit:'最高單次暴擊傷害'};
const growthLabelKeys={"level": "quality.r302.0", "power": "quality.r302.1", "gold": "quality.r302.2", "enhance": "quality.r302.3", "gear": "quality.r302.4", "income": "quality.r302.5", "hit":"record.r303.hit", "crit":"record.r303.crit"};
function activeRecordBuild(){let tiers=Object.assign({},gearBuild().tiers,advancedBuild().tiers),active=Object.keys(tiers).filter(k=>tiers[k]>0);return active.length>1?'mixed':active[0]||'none'}
const recordBuildLabels={none:'未共鳴',mixed:'混合流',crit:'暴擊流',agi:'攻速流',mastery:'元素流',vit:'生存流',lifesteal:'汲血流',reflect:'荊棘流',penetration:'元素穿透流',str:'力量流',int:'智力流'};
function recordDirectHit(dmg,crit){growthRecord('hit',dmg);if(crit)growthRecord('crit',dmg);let prefix='build:'+state.hero.classId+':'+activeRecordBuild()+':';personalRecord(state,prefix+'hit',dmg);if(crit)personalRecord(state,prefix+'crit',dmg)}
function growthRecord(id,value){return personalRecord(state,'growth:'+state.hero.classId+':'+id,Math.round(value))}
function sampleGrowth(){let h=state.hero;growthRecord('level',h.level);growthRecord('gold',h.gold);growthRecord('power',gearScore(playerStats(),h.classId));for(let e of Object.values(state.equipment||{})){if(!e||!DATA.items[e.item]?.slot)continue;growthRecord('enhance',e.enhance||0);growthRecord('gear',gearRatings(e,undefined,true).current*10)}}
function growthRows(){let rows=Object.entries(growthLabels).map(([k,label])=>{let v=(state.personalRecords||{})['growth:'+state.hero.classId+':'+k];return [uiText(growthLabelKeys[k],label),v===undefined?'—':k==='gear'?(v/10).toFixed(1):String(v)]});return '<details class="info-section"><summary>'+uiText('quality.r302.6',"養成與經濟最佳紀錄")+'</summary><p class="muted">'+uiText('quality.r302.7',"R298 起，存檔時記錄穿戴裝備及角色評分；收入為單筆金幣入帳。")+'</p>'+infoFields(rows)+'</details>'}
// R299: derived milestones, no extra save fields or resource grants.
const recordGoals={level:[10,30,60,100,150],power:[100,500,1000,5000,10000],gold:[10000,100000,1000000,10000000,100000000],enhance:[5,10,15,20,25],gear:[1000,5000,10000,25000,50000],income:[1000,10000,100000,1000000],hit:[100,1000,10000,100000],crit:[100,1000,10000,100000],waves:[10,25,50,100,500,1000]};
function recordMilestone(value,goals){let done=goals.filter(n=>value>=n).length;return {done,total:goals.length,next:goals[done]||null}}
function recordGoalText(value,goals,scale=1){let m=recordMilestone(value,goals);return m.done+'/'+m.total+' · '+(m.next===null?uiText('quality.r302.8',"全部達成"):uiText('quality.r302.9',"下一目標 ")+m.next/scale)}
function personalRecordSections(groups){let labels={growth:'養成與傷害',hunt:'狩獵效率',event:'首領與遠征活動',build:'流派傷害比較',buildhunt:'流派狩獵比較',buildevent:'流派活動比較'};return Object.keys(labels).map(k=>{let g=groups[k],isBuild=!Array.isArray(g),count=isBuild?Object.values(g).reduce((n,a)=>n+a.length,0):g.length;if(!count)return '';let content=isBuild?Object.keys(recordBuildLabels).filter(id=>g[id]).map(id=>'<details class="info-section record-build-group"><summary>'+escapeLog(uiText('build.r307.'+id,recordBuildLabels[id]))+' · '+g[id].length+'</summary>'+infoFields(g[id])+'</details>').join(''):infoFields(g);return '<details class="info-section record-category" '+(k==='growth'?'open':'')+'><summary>'+escapeLog(uiText('record.r316.'+k,labels[k]))+' · '+count+'</summary>'+content+'</details>'}).join('')}
function recordComparison(r,cls){let groups=new Map();for(let [key,v] of Object.entries(r)){if(!validPersonalKey(key)||!Number.isSafeInteger(v)||v<=0)continue;let [kind,c,build,...parts]=key.split(':');if(c!==cls||!['build','buildhunt','buildevent'].includes(kind))continue;let id=[kind,...parts].join(':');if(!groups.has(id))groups.set(id,{kind,parts,values:[]});groups.get(id).values.push({build,value:v})}return Array.from(groups.values()).filter(g=>g.values.length>=2).map(g=>{g.values.sort((a,b)=>(g.parts[0]==='time'?a.value-b.value:b.value-a.value)||a.build.localeCompare(b.build));return g})}
function recordComparisonPanel(r,cls){let groups=recordComparison(r,cls);if(!groups.length)return '';return '<details class="info-section record-category"><summary>'+uiText('record.r320.compare','同條件流派比較')+' · '+groups.length+'</summary><p class="muted">'+uiText('record.r320.note','僅比較相同指標、地圖及難度；時間越短越好，其餘越高越好。歷史紀錄不代表相同裝備。')+'</p>'+groups.map(g=>{let [metric,a,b,c]=g.parts,label=g.kind==='build'?uiText('record.r303.'+metric,growthLabels[metric]):g.kind==='buildhunt'?maps.find(m=>m.id===a).name+' · '+uiText('record.r303.'+metric,metric==='kills'?'最高每小時擊殺':'最高每小時經驗'):uiText('quality.r313.event.'+a,eventModes[a].name)+' · '+uiText('quality.r313.difficulty.'+b,eventDifficulties[b].name)+' · '+maps.find(m=>m.id===c).name;return '<details class="info-section record-build-group"><summary>'+escapeLog(label)+'</summary>'+infoFields(g.values.map(x=>[uiText('build.r307.'+x.build,recordBuildLabels[x.build]),(metric==='time'?(x.value/1000).toFixed(2)+uiText('quality.r302.15',' 秒'):metric==='waves'?x.value+uiText('quality.r313.waves',' 波'):String(x.value))+(x.value===g.values[0].value?' · '+uiText('record.r320.best','最佳'):'')]))+'</details>'}).join('')+'</details>'}
function personalOverview(){let r=state.personalRecords||{},html='<details class="info-section" open><summary>'+uiText('quality.r302.10',"個人紀錄總覽與里程碑")+'</summary><p class="muted">'+uiText('quality.r302.11',"依職業保存；里程碑為成就展示，不發資源。舊紀錄直接計入。")+'</p><p class="muted">'+uiText('record.r303.note','狩獵效率以每 5 分鐘有效自動狩獵換算每小時；傷害為實際扣血，不含反傷與持續傷害。')+'</p>';for(let c of DATA.classes){let entries=Object.entries(r).filter(([k,v])=>validPersonalKey(k)&&k.split(':')[1]===c.id&&Number.isSafeInteger(v)&&v>0);if(!entries.length&&c.id!==state.hero.classId)continue;let groups={growth:[],hunt:[],event:[],build:{},buildhunt:{},buildevent:{}};let rows=Object.entries(growthLabels).map(([k,label])=>{let v=r['growth:'+c.id+':'+k]||0,scale=k==='gear'?10:1;return [uiText(growthLabelKeys[k],label),(v?v/scale:'—')+' · '+recordGoalText(v,recordGoals[k],scale)]});groups.growth=rows;for(let [k,v] of entries){let [kind,cls,id,d,map]=k.split(':');if(kind==='growth')continue;if(kind==='sparring'){groups.event.push([localized('切磋：','Sparring: ')+monsterName(id),v+localized(' 回合',' turns')]);continue;}rows=kind==='build'||kind==='buildhunt'||kind==='buildevent'?(groups[kind][id]||(groups[kind][id]=[])):kind==='hunt'?groups.hunt:groups.event;if(kind==='buildhunt'||kind==='buildevent'){let parts=k.split(':'),label=uiText('build.r307.'+id,recordBuildLabels[id]);if(kind==='buildhunt')rows.push([label+' · '+maps.find(m=>m.id===parts[4]).name+' · '+uiText('record.r303.'+d,d==='kills'?'最高每小時擊殺':'最高每小時經驗'),String(v)]);else rows.push([label+' · '+uiText("quality.r313.event."+parts[4],eventModes[parts[4]].name)+' · '+uiText("quality.r313.difficulty."+parts[5],eventDifficulties[parts[5]].name)+' · '+maps.find(m=>m.id===parts[6]).name,d==='waves'?v+uiText('quality.r313.waves',' 波'):(v/1000).toFixed(2)+uiText('quality.r302.15',' 秒')]);continue}if(kind==='build'){rows.push([uiText('build.r307.'+id,recordBuildLabels[id])+' · '+uiText('record.r303.'+d,growthLabels[d]),String(v)]);continue}if(kind==='hunt'){rows.push([maps.find(m=>m.id===d).name+' · '+uiText('record.r303.'+id,id==='kills'?'最高每小時擊殺':'最高每小時經驗'),String(v)]);continue}let label=kind==='boss'?DATA.monsters[id][0]:uiText("quality.r313.event."+id,eventModes[id].name)+' · '+uiText("quality.r313.difficulty."+d,eventDifficulties[d].name)+' · '+maps.find(m=>m.id===map).name;rows.push([label,kind==='boss'?v+uiText('quality.r302.13'," 回合"):kind==='waves'?v+uiText('quality.r302.14'," 波 · ")+recordGoalText(v,recordGoals.waves):(v/1000).toFixed(2)+uiText('quality.r302.15'," 秒")])}html+='<details class="info-section" '+(c.id===state.hero.classId?'open':'')+'><summary>'+escapeLog(classDisplayName(c))+' · '+entries.length+uiText('quality.r302.12',' 項紀錄')+'</summary>'+personalRecordSections(groups)+recordComparisonPanel(r,c.id)+'</details>'}return html+'<p><a href="survivors.html" target="_blank" rel="noopener noreferrer">'+uiText('quality.r302.16',"怪物潮試煉個人紀錄")+'</a>'+uiText('quality.r302.17',"（獨立保存）")+'</p></details>'}
function personalRows(){return personalOverview()}

function eventDifficulty(e){return eventDifficulties[e.difficulty]||eventDifficulties.normal}
// P112: a view-only material lookup, scoped to a single synchronous refresh. Never retain across operations.
function viewMaterialLookup(){const quantities=new Map();return id=>{if(!quantities.has(id))quantities.set(id,availableMaterial(id));return quantities.get(id);};}
function eventEligible(mode,difficulty='normal',material=availableMaterial,locked){if(!Object.prototype.hasOwnProperty.call(eventModes,mode)||!Object.prototype.hasOwnProperty.call(eventDifficulties,difficulty))return false;let d=eventModes[mode];return !!(d&&state&&(mode!=='abyssExpedition'||(state.map==='sanctum'&&difficulty!=='abyss'))&&(difficulty!=='abyss'||(mode==='endless'&&state.hero.level>=122&&state.map==='sanctum'))&&!(locked===undefined?combatLocked():locked)&&state.hero.level>=d.level+eventDifficulties[difficulty].level&&state.hero.gold>=d.fee&&(mode!=='castle'||material('trialSeal')>=1)&&(mode!=='kalima'||material('kalimaSeal')>=1))}
function endlessVariant(stage){if(stage%50===0)return {name:"階段首領 · 破甲",hp:1.25,atk:1.2};if(stage%25===0)return {name:"精英 · 破甲",hp:1,atk:1.2};if(stage%10===0)return {name:"重甲",hp:1.25,atk:1};if(stage%5===0)return {name:"狂暴",hp:1,atk:1.2};return {name:"",hp:1,atk:1}}
function abyssVeteranTier(stage){return Math.max(0,Math.floor((stage-1)/100))}
function abyssLateTier(stage){return Math.max(0,Math.floor((stage-1)/50))}
// R440: progressive scaling after wave 100, preserving early difficulty.
function endlessGrowth(stage){let n=Math.max(0,stage-100)/100;return {hp:1+n*.25+n*n*.025,atk:1+n*.12+n*n*.008,def:1+n*.15};}
// Rotation order is part of the permanent medal history.
const finaleRotations=[
 {key:'ward',name:'鐵衛之月',map:'tower',difficulty:'hard',goal:20,level:100,period:5,modifier:'生命逐波最多 +20%；每 5 波額外 +30%',reward:'soulJewel'},
 {key:'fury',name:'烈風之月',map:'desert',difficulty:'hell',goal:25,level:100,period:5,modifier:'攻擊逐波最多 +15%；每 5 波額外 +20%',reward:'lifeJewel'},
 {key:'pierce',name:'碎甲之月',map:'sanctum',difficulty:'hard',goal:30,level:122,period:3,modifier:'每 3 波魔物追加破甲打擊',reward:'elementScroll'}
];
function finaleMonth(clock=Date.now()){
 const local=new Date(clock+8*3600000);
 return local.getUTCFullYear()*12+local.getUTCMonth();
}
function finaleRotation(month){return finaleRotations[month%finaleRotations.length];}
function finaleMonthText(month){return Math.floor(month/12)+' 年 '+(month%12+1)+' 月';}
function validFinaleMonth(month){return Number.isSafeInteger(month)&&month>=0;}
function validFinaleHistory(rows){
 return Array.isArray(rows)&&rows.length<=24&&new Set(rows.map(row=>row?.month)).size===rows.length&&
  rows.every(row=>row&&validFinaleMonth(row.month)&&Number.isInteger(row.best)&&row.best>=1&&row.best<=finaleRotation(row.month).goal);
}
let finaleLastReport=null;
function finaleNet(gold,supply){return gold-supply;}
function finaleAccepted(s,clock=Date.now()){
 const month=finaleMonth(clock),spec=finaleRotation(month);
 return s?.finaleAcceptedMonth===month&&!(s.finaleHistory||[]).some(r=>r.month===month&&r.best>=spec.goal);
}
function setFinaleAcceptance(accept,clock=Date.now()){
 if(!state||!mainWritable||lastSaveFailure||expedition||dungeon||checkExternalSave())return false;
 const month=finaleMonth(clock);
 if(accept&&(state.finaleHistory||[]).some(r=>r.month===month&&r.best>=finaleRotation(month).goal))return false;
 const before=JSON.parse(JSON.stringify(state));
 if(accept)state.finaleAcceptedMonth=month;else delete state.finaleAcceptedMonth;
 if(saveGame(false,'月度挑戰接取狀態'))return true;
 restoreStateSnapshot(before);return false;
}
function startFinale(clock=Date.now()){
 const month=finaleMonth(clock),spec=finaleRotation(month);
 if(!state||!mainWritable||lastSaveFailure||state.bossRoom||state.map!==spec.map||state.hero.level<spec.level||
    !eventEligible('endless',spec.difficulty)||checkExternalSave())return false;
 const before=JSON.parse(JSON.stringify(state));
 state.finaleAcceptedMonth=month;
 if(!saveGame(false,'終局挑戰入場')){restoreStateSnapshot(before);return false;}
 expedition={mode:'endless',difficulty:spec.difficulty,finaleMonth:month,stage:1,score:0,started:now(),deadline:Infinity};
 expedition.flow={gold:0,supply:0,loot:0,materials:0,gear:0,other:0};finaleLastReport=null;
 combatCounter=0;playerGuard=0;state.inCamp=false;target=null;
 spawnMonster();
 return true;
}
function applyFinaleModifier(t,month,stage){
 const spec=finaleRotation(month);
 t.name=spec.name+' · '+t.name;
 if(spec.key==='pierce'){const ramp=Math.min(1,Math.max(0,(stage-1)/(spec.goal-1)));t.atk=Math.max(1,Math.round(t.atk*(0.65+0.35*ramp)));}
 const progress=Math.min(1,Math.max(0,(stage-1)/(spec.goal-1)));
 if(spec.key==='ward')t.hp=t.maxHp=Math.round(t.maxHp*(1+0.20*progress));
 if(spec.key==='fury')t.atk=Math.max(1,Math.round(t.atk*(1+0.15*progress)));
 if(stage%spec.period!==0)return;
 if(spec.key==='ward')t.hp=t.maxHp=Math.round(t.maxHp*1.3);
 if(spec.key==='fury')t.atk=Math.round(t.atk*1.2);
 if(spec.key==='pierce')t.endlessMechanic='armorBreak';
}
function advanceFinale(e,before=JSON.parse(JSON.stringify(state))){
 const spec=finaleRotation(e.finaleMonth);
 const history=(state.finaleHistory||[]).filter(row=>row.month!==e.finaleMonth);
 const previous=(state.finaleHistory||[]).find(row=>row.month===e.finaleMonth)?.best||0;
 history.push({month:e.finaleMonth,best:Math.max(e.stage,previous)});
 state.finaleHistory=history.sort((a,b)=>b.month-a.month).slice(0,24);
 const done=e.stage>=spec.goal;
 if(done)state.inCamp=true;
 if(!activitySettlement&&!saveGame(false,'終局挑戰進度')){
  restoreStateSnapshot(before);
  expedition=null;target=null;auto=false;state.inCamp=true;combatCounter=0;playerGuard=0;
  renderCamp();
  addLog('終局挑戰停止：本波進度未保存。','bad');
  return true;
 }
 if(e.flow)finaleLastReport={owner:state,month:e.finaleMonth,waves:e.stage,...e.flow};
 e.score=e.stage*100;
 if(done){expedition=null;target=null;auto=false;if(!activitySettlement)renderCamp();addLog(spec.name+' 通關。請到終局挑戰領獎。','rare');return true;}
 e.stage++;
 return false;
}
function claimFinale(month){overviewRewardCache=null;
 if(!state||!mainWritable||!validFinaleMonth(month)||month>finaleMonth()||combatLocked()||checkExternalSave())return false;
 const spec=finaleRotation(month),row=state.finaleHistory?.find(item=>item.month===month);
 if(row?.best!==spec.goal)return false;
 const account=accountRewardGuard();
 if(!account||account.finaleClaims?.includes(month))return false;
 const before=JSON.parse(JSON.stringify(state));
 try{
  if(!grantLoginReward(spec.reward,1,spec.name))throw Error('reward delivery');
  state.finaleClaims=[...(state.finaleClaims||[]),month];
  if(saveGame(false,'終局挑戰領獎'))return true;
 }catch(e){}
 restoreStateSnapshot(before);
 return false;
}
function openFinale(message=''){
 const month=finaleMonth(),spec=finaleRotation(month),map=maps.find(m=>m.id===spec.map);
 const account=accountRewardGuard(),claims=account?.finaleClaims||[],unlocked=new Set(claims.map(m=>finaleRotation(m).key));
 const ready=state.hero.level>=spec.level&&state.map===map.id&&!combatLocked()&&!state.bossRoom;
 const history=state.finaleHistory||[],rows=history.map(row=>{
  const challenge=finaleRotation(row.month),claimed=claims.includes(row.month),complete=row.best>=challenge.goal;
  const reward=complete&&!claimed&&account?'<button data-finale-claim="'+row.month+'" '+(combatLocked()?'disabled':'')+'>領取 '+DATA.items[challenge.reward].name+'</button>':'';
  return '<div class="itemrow"><span>'+finaleMonthText(row.month)+' · '+challenge.name+' · '+row.best+' / '+challenge.goal+(claimed?' · 已領獎':'')+'</span>'+reward+'</div>';
 }).join('');
 showModal('每月終局挑戰','<p>台灣時間每月 1 日更新。每波保存本期最高進度，重載或退出後重新從第一波開始。</p>'+
  '<h4>'+finaleMonthText(month)+' · '+spec.name+'</h4><p>'+map.name+' · Lv.'+spec.level+' · '+eventDifficulties[spec.difficulty].name+' · '+spec.goal+' 波<br>'+spec.modifier+'<br>通關獎勵：'+DATA.items[spec.reward].name+' ×1</p>'+
  '<p>'+localized('接取或未完成挑戰不影響自動輪迴；想保留等級請自行關閉。','Acceptance and unfinished challenges do not block auto rebirth. Disable it to keep your level.')+'</p><div class="service-actions"><button id="finaleAccept" '+(expedition||dungeon?'disabled':'')+'>'+ (finaleAccepted(state)?localized('取消接取','Cancel acceptance'):localized('接取挑戰','Accept challenge'))+'</button><button id="startFinale" '+(ready?'':'disabled')+'>開始挑戰</button></div>'+
  '<h4>徽章收藏 '+unlocked.size+' / '+finaleRotations.length+'</h4><p>'+finaleRotations.map(v=>v.name+(unlocked.has(v.key)?'（已收藏）':'')).join('、')+'</p>'+
  (finaleLastReport?.owner===state?'<h4>本次已結算收益</h4><p>波數 '+finaleLastReport.waves+' · 擊殺金幣 '+finaleLastReport.gold+' · 補給估值 '+finaleLastReport.supply+' · 淨額 '+finaleNet(finaleLastReport.gold,finaleLastReport.supply)+' · 掉落件數 '+finaleLastReport.loot+' · 材料 '+(finaleLastReport.materials||0)+' · 裝備 '+(finaleLastReport.gear||0)+' · 其他 '+(finaleLastReport.other||0)+'</p><small>補給按商店價格估算；不含出售、任務及其他收入。僅本次頁面有效。</small>':'')+'<h4>挑戰回顧</h4>'+ (rows||'<p>尚無挑戰紀錄。</p>')+
  '<p role="status">'+escapeLog(message||(!account?'帳號領獎紀錄暫時無法查閱。':''))+'</p>',true);
 $('finaleAccept').onclick=()=>openFinale(setFinaleAcceptance(!finaleAccepted(state))?localized('已保存','Saved'):localized('未能保存','Unable to save'));
 $('startFinale').onclick=()=>{if(startFinale()){closeModal();renderAll();}else openFinale('未能開始，請確認地區、等級及存檔。');};
 document.querySelectorAll('[data-finale-claim]').forEach(button=>button.onclick=()=>{
  openFinale(claimFinale(Number(button.dataset.finaleClaim))?'已保存獎勵與徽章。':'未能領獎，請確認戰鬥狀態及存檔。');
 });
}
function eventStage(t,e){let d=eventModes[e.mode],last=e.stage===d.stages;t.name=d.name+' · '+eventDifficulty(e).name+' · '+(e.mode==='castle'?['前庭守衛','城門','城堡守衛','救援首領'][e.stage-1]:'第 '+e.stage+' 波 '+t.name);let mult=e.mode==='endless'?1+Math.floor((e.stage-1)/10)*.15:last?1.25:0.85+e.stage*.05;t.hp=t.maxHp=Math.round(t.maxHp*mult*eventDifficulty(e).hp);t.atk=Math.max(1,Math.round(t.atk*mult*eventDifficulty(e).atk));if(e.mode==='abyssExpedition'){t.abyss=true;t.hp=t.maxHp=Math.round(t.maxHp*(2+e.stage*.35));t.atk=Math.round(t.atk*(1.5+e.stage*.2));t.def=Math.round(t.def*(1.3+e.stage*.1));}if(e.mode==='endless'){if(e.difficulty==='abyss'){t.abyss=true;t.def=Math.round((t.def||0)*1.5);t.atk=Math.round(t.atk*(1+Math.floor((e.stage-1)/10)*.12));let tier=abyssLateTier(e.stage);t.hp=t.maxHp=Math.round(t.maxHp*(1+tier*.15));t.def=Math.round(t.def*(1+tier*.10));let veteran=abyssVeteranTier(e.stage);t.atk=Math.round(t.atk*(1+veteran*.10));if(veteran)t.name+='（深淵進階 ' + veteran + '）';}let growth=endlessGrowth(e.stage);t.hp=t.maxHp=Math.min(Number.MAX_SAFE_INTEGER,Math.round(t.maxHp*growth.hp));t.atk=Math.min(Number.MAX_SAFE_INTEGER,Math.round(t.atk*growth.atk));if(Number.isFinite(t.def))t.def=Math.min(Number.MAX_SAFE_INTEGER,Math.round(t.def*growth.def));let v=endlessVariant(e.stage);if(v.name){t.name+='（'+v.name+'）';t.hp=t.maxHp=Math.round(t.maxHp*v.hp);t.atk=Math.min(Number.MAX_SAFE_INTEGER,Math.round(t.atk*v.atk));t.hp=t.maxHp=Math.min(Number.MAX_SAFE_INTEGER,t.maxHp);if(e.stage%10===0){t.endlessBoss=true;t.boss=true;t.rank='首領';t.name+=' · 階段首領';}else if(e.stage%5===0){t.rank='精英';t.name+=' · 精英';}if(e.stage%25===0)t.endlessMechanic='armorBreak';}if(isEndlessChampion(e.stage,e.difficulty)){t.hp=t.maxHp=Math.min(Number.MAX_SAFE_INTEGER,Math.round(t.maxHp*1.2));t.atk=Math.min(Number.MAX_SAFE_INTEGER,Math.round(t.atk*1.1));t.name+=' · 百波強敵';}if(e.finaleMonth!==undefined)applyFinaleModifier(t,e.finaleMonth,e.stage);}return t}
function startEvent(mode,difficulty='normal'){
 if(!state||!mainWritable||lastSaveFailure||checkExternalSave()||!eventEligible(mode,difficulty))return false;
 const d=eventModes[mode],snapshot=JSON.parse(JSON.stringify(state));
 const ticket=mode==='castle'?'trialSeal':mode==='kalima'?'kalimaSeal':null;
 if(ticket&&!spendMaterial(ticket,1)){restoreStateSnapshot(snapshot);return false;}
 goldChange(-d.fee,'eventFee');
 usageAdd('event:'+mode);
 discoveryCount(state,mode,'attempted');
 discoveryCount(state,mode,'used');
 state.inCamp=false;
 if(!saveGame(false,'遠征活動入場')){restoreStateSnapshot(snapshot);return false;}
 const started=now();
 expedition={mode,difficulty,recordBuild:activeRecordBuild(),stage:1,score:0,started,deadline:started+d.seconds*1000};
 auto=false;combatCounter=0;playerGuard=0;target=null;
 spawnMonster();
 return true;
}
// P43: a single source for clear gold and guaranteed ordinary materials.
function eventClearRewards(mode,difficulty){
 if(!Object.prototype.hasOwnProperty.call(eventModes,mode)||!Object.prototype.hasOwnProperty.call(eventDifficulties,difficulty)||mode==='endless'||difficulty==='abyss')return null;
 const d=eventModes[mode];
 return {gold:Math.round(d.gold*eventDifficulties[difficulty].gold),fee:d.fee,materials:['chaosCrystal',mode==='arena'?'blessingJewel':'soulJewel',...difficultyExtras({difficulty})],special:mode==='abyssExpedition'?[['sanctumShard',20],['sanctumCore',3]]:[],kalima:mode==='kalima'};
}
function eventRewardPreview(mode,difficulty){
 if(!Object.prototype.hasOwnProperty.call(eventModes,mode)||!Object.prototype.hasOwnProperty.call(eventDifficulties,difficulty)||(difficulty==='abyss'&&mode!=='endless'))return {gold:'',items:'',chance:''};
 const name=id=>itemDisplayName(id),chance=(activityGearChance(mode,difficulty)*100).toFixed(1).replace(/\.0$/,'')+'%';
 if(mode==='endless')return {gold:localized('無入場費 · 首次波數突破獎勵','Free entry · First wave milestone rewards'),items:localized('每10波：','Every 10 waves: ')+name('tideShard')+localized('；每50波：','; every 50: ')+name('tideCore'),chance:localized('每50波：','Every 50 waves: ')+DATA.activityGear[mode].map(name).join(' / ')+' '+chance+localized('；100波起每50波：','; every 50 waves from wave 100: ')+name('activitySeal_endless')+' 50%'};
 const r=eventClearRewards(mode,difficulty),counts={};for(const id of r.materials)counts[id]=(counts[id]||0)+1;for(const [id,n] of r.special)counts[id]=(counts[id]||0)+n;
 let items=Object.entries(counts).map(([id,n])=>name(id)+' ×'+n).join(' · ');
 if(r.kalima)items+=' · '+localized('卓越卡利瑪武器及防具各1','Excellent Kalima weapon + armor piece');
 return {gold:localized('通關金幣 ','Clear gold ')+r.gold.toLocaleString()+localized(' · 扣入場金幣後 ',' · After entry gold ')+(r.gold-r.fee).toLocaleString(),items:localized('通關必得：','Guaranteed on clear: ')+items,chance:name('activitySeal_'+mode)+' 50% · '+DATA.activityGear[mode].map(name).join(' / ')+' '+chance};
}
// P54: atomic per-wave settlement. The entry cost and earlier committed waves are not refunded.
function commitActivityWave(action,room=false){
 if(activitySettlement)return action();
 if(!state)return false;
 if(!mainWritable||lastSaveFailure||checkExternalSave()){
  expedition=null;dungeon=null;target=null;auto=false;state.inCamp=true;combatCounter=0;playerGuard=0;
  renderCamp();return false;
 }
 const snapshot=JSON.parse(JSON.stringify(state)),priorReport=finaleLastReport;
 const tx={logs:[]};activitySettlement=tx;
 let result;
 try{
  result=action();
  if(!Number.isSafeInteger(state.hero.gold)||!saveGame(false,room?'地城房間結算':'活動戰鬥結算'))throw Error('activity settlement');
 }catch(e){
  restoreStateSnapshot(snapshot);finaleLastReport=priorReport;
  expedition=null;dungeon=null;target=null;auto=false;state.inCamp=true;combatCounter=0;playerGuard=0;
  activitySettlement=null;renderCamp();
  addLog(room?localized('地城操作未保存：本次房間收益或刷新費用已還原，先前已保存的收益保留。','Dungeon action not saved: this room reward or refresh fee was rolled back; earlier saved rewards are retained.'):localized('活動結算未保存：本波獎勵與進度已還原，先前已保存的收益保留。','Activity settlement failed: this wave was rolled back; earlier saved rewards are retained.'),'bad');
  refreshInventory();return false;
 }finally{activitySettlement=null;}
 for(const [msg,type] of tx.logs)displayCombatLog(msg,type);
 if(!expedition&&!target&&state.inCamp)renderCamp();
 refreshInventory();return {result};
}
function finishEvent(success){if(!expedition)return false;if(activitySettlement){finishEventCore(success);return true}return !!commitActivityWave(()=>finishEventCore(success));}
function finishEventCore(success){if(!expedition)return;let e=expedition,d=eventModes[e.mode];if(e.finaleMonth!==undefined&&e.flow){const prior=finaleLastReport?.owner===state?finaleLastReport:null;finaleLastReport={owner:state,month:e.finaleMonth,waves:Math.floor(e.score/100),gold:prior?.gold||0,loot:prior?.loot||0,materials:prior?.materials||0,gear:prior?.gear||0,other:prior?.other||0,supply:e.flow.supply};}if(success&&e.mode!=="endless"&&eventPersonal(e))addLog("個人最佳通關紀錄！","good");usageAdd((success&&e.mode!=="endless"?"eventOK:":"eventEnd:")+e.mode);if(success&&e.mode!=='endless')discoveryCount(state,e.mode,'completed');importantLog(d.name+"："+(success?"通關":"結束")+" · 積分 "+e.score);expedition=null;auto=false;target=null;state.inCamp=true;combatCounter=0;playerGuard=0;if(e.mode==='endless'){addLog((e.finaleMonth===undefined?'無盡魔潮結束':'終局挑戰結束')+'：擊敗 '+Math.floor(e.score/100)+' 隻小怪，已取得的戰利品保留。','good')}else if(success){grantActivitySeal(e.mode,true,d.name);grantActivityGear(e.mode,e.difficulty||"normal",d.name);let plan=eventClearRewards(e.mode,e.difficulty||'normal'),reward=plan.gold;goldChange((reward),'event');for(const [id,n] of plan.special)if(!grantLoginReward(id,n,d.name))throw Error('activity reward delivery');if(e.mode==='kalima'){receiveLoot('kalimaBlade',{source:d.name,map:d.name,excellentChance:1});receiveLoot(pick(['kalimaHelm','kalimaArmor','kalimaBoots']),{source:d.name,map:d.name,excellentChance:1});}for(let i=0;i<plan.materials.length;i++)receiveLoot(plan.materials[i],{source:d.name,map:i<2?currentMap().name:d.name});addLog(d.name+' 通關！積分 '+e.score+'，獎勵 '+reward+' 金幣及材料。','rare')}else addLog(d.name+' 挑戰結束，入場費不退還。','bad');}
function eventExpired(){return !!(expedition&&expedition.mode!=='endless'&&now()>=expedition.deadline)}
function endlessBest(d){return state.endlessRecords&&state.endlessRecords[d]||0}
function endlessMilestone(waves){let n=Number.isSafeInteger(waves)&&waves>=0?waves:0;let steps=[10,25,50,100];let next=steps.find(x=>x>n);if(next===undefined)next=(Math.floor(n/100)+1)*100;return {best:n,next,remaining:next-n}}
function endlessReward(d,w){return Math.round(w*20*eventDifficulties[d].gold)}
function endlessMilestoneRows(){return Object.keys(eventDifficulties).map(d=>{let m=endlessMilestone(endlessBest(d));return '<div class="info-entry"><b>'+eventDifficulties[d].name+'</b>'+infoFields([['最高紀錄',m.best+' 波'],['下一目標',m.next+' 波'],['尚差',m.remaining+' 波'],['首次突破獎勵',endlessReward(d,m.next)+' 金幣'+(endlessMilestoneBonus(m.next)?'、魔潮核心 ×'+endlessMilestoneBonus(m.next):'')]])+'</div>'}).join('')}
function endlessRecordRows(){return '地獄／深淵自第 200 波起，每 100 波擊敗強敵可取得混沌結晶 ×3。<br>'+Object.keys(eventDifficulties).map(d=>eventDifficulties[d].name+'：最高擊敗 '+endlessBest(d)+' 波').join(' · ')}
function endlessMaterialRewards(stage){if(!Number.isSafeInteger(stage)||stage<=0||stage%10!==0)return [];let rewards=Array(stage>=500?3:stage>=100?2:1).fill("tideShard");if(stage%50===0)rewards.push(...Array(stage>=500?2:1).fill("tideCore"));return rewards}
function isEndlessChampion(stage,difficulty){
 return Number.isSafeInteger(stage)&&stage>=200&&stage%100===0&&['hell','abyss'].includes(difficulty);
}
function endlessChampionRewards(stage,difficulty){
 return isEndlessChampion(stage,difficulty)?['chaosCrystal','chaosCrystal','chaosCrystal']:[];
}
function endlessMilestoneBonus(w){return Number.isSafeInteger(w)&&w>=100&&w%100===0?Math.min(10,Math.floor(w/100)):0}
function advanceEvent(before){if(!expedition)return false;if(activitySettlement)return advanceEventCore(before);const tx=commitActivityWave(()=>advanceEventCore(before));return !tx||tx.result;}
function advanceEventCore(before){if(!expedition)return false;if(expedition.finaleMonth!==undefined)return advanceFinale(expedition,before);if(expedition.recordBuild!==activeRecordBuild())expedition.buildChanged=true;if(eventExpired()){finishEvent(false);return true}expedition.score+=100;if(expedition.mode==='endless'){grantActivitySeal('endless',expedition.stage>=100&&expedition.stage%50===0,'無盡魔潮');recordWeeklyExpedition('endless',null,expedition.stage);const champion=endlessChampionRewards(expedition.stage,expedition.difficulty);for(const id of champion)receiveLoot(id,{source:'無盡魔潮百波強敵',map:currentMap().name});if(champion.length)addLog('百波強敵獎勵：混沌結晶 ×'+champion.length,'rare');if(expedition.stage>0&&expedition.stage%50===0)grantActivityGear('endless',expedition.difficulty||'normal','無盡魔潮第 '+expedition.stage+' 波');for(let id of endlessMaterialRewards(expedition.stage))receiveLoot(id,{source:'無盡魔潮階段首領',map:currentMap().name});eventPersonal(expedition);let d=expedition.difficulty||'normal';if(Object.prototype.hasOwnProperty.call(eventDifficulties,d)){state.endlessRecords=state.endlessRecords||{};let previous=endlessBest(d),waves=Math.floor(expedition.score/100),goal=endlessMilestone(previous).next;state.endlessRecords[d]=Math.max(previous,waves);if(waves>=goal&&previous<goal){let reward=endlessReward(d,goal);goldChange((reward),'event');for(let i=0;i<endlessMilestoneBonus(goal);i++)receiveLoot('tideCore',{source:'無盡魔潮首次突破',map:currentMap().name});usageAdd('endlessMilestoneReward');addLog('無盡魔潮｜'+eventDifficulties[d].name+'：達成 '+goal+' 波里程碑，下一目標 '+endlessMilestone(waves).next+' 波。首次突破獎勵 '+reward+' 金幣。','good');}}}if(expedition.stage>=eventModes[expedition.mode].stages){finishEvent(true);return true}expedition.stage++;return false}
function worldBossProgress(){return Number.isInteger(state.worldBossMisses)&&state.worldBossMisses>=0&&state.worldBossMisses<100?state.worldBossMisses:0}
function fieldEncounterPlan(t,roll,automatic){
 const misses=worldBossProgress();
 if(t.boss||t.rank!=='普通')return {enemy:t,misses:null};
 const eligible=state.hero.level>=30;
 const boss=eligible&&(roll<.005||misses>=99);
 if(boss)return {enemy:worldEncounter(t,0,state.hero.level),misses:0};
 if(!automatic)worldEncounter(t,roll,state.hero.level);
 else if(roll<.02)goldenMonster(t);
 else if(roll<.04)worldEncounter(t,.02,state.hero.level);
 else if(roll<.05)worldEncounter(t,.03,state.hero.level);
 return {enemy:t,misses:eligible?misses+1:null};
}
function fieldWorldEncounter(t,roll,automatic){
 const plan=fieldEncounterPlan(t,roll,automatic);
 if(plan.misses!==null)state.worldBossMisses=plan.misses;
 return plan.enemy;
}
function worldEncounter(t,roll,level){if(t.boss||t.rank!=='普通')return t;if(level>=30&&roll<.005){t.world='boss';t.name=localized('世界首領 · ','World Boss - ')+t.name;t.boss=true;t.rank='首領';t.hp=t.maxHp=Math.round(t.maxHp*8);t.atk=Math.round(t.atk*2);t.exp*=5}else if(roll<.025){t.world='riot';t.name=localized('暴動 · ','Rampaging ')+t.name;t.rank='精英';t.hp=t.maxHp=Math.round(t.maxHp*2);t.atk=Math.round(t.atk*1.3);t.exp*=2}else if(roll<.035){t.world='treasure';t.name=localized('藏寶 · ','Treasure ')+t.name}else if(roll<.055)goldenMonster(t);return t}
function recordWorld(t){if(!["boss","riot","treasure"].includes(t.world))return;let r=state.worldRecord||(state.worldRecord={boss:0,riot:0,treasure:0});r[t.world]++}
function worldRecordRows(){let r=state.worldRecord||{};return "<h4>世界事件永久紀錄</h4><p>世界首領："+(r.boss||0)+" · 魔物暴動："+(r.riot||0)+" · 特殊藏寶："+(r.treasure||0)+"</p>"}
function worldRewards(t){return t.world==='boss'?['chaosCrystal','elementScroll','goldenBox']:t.world==='riot'?['chaosCrystal']:t.world==='treasure'?['goldenBox']:[]}
function grantFieldEncounterRewards(dead){recordWorld(dead);grantActivitySeal("world",!expedition&&!dungeon&&dead.world==='boss',dead.name);for(let id of worldRewards(dead))receiveLoot(id,{source:dead.name,map:currentMap().name});if(dead.world)addLog('世界事件完成：'+dead.name,'rare');if(dead.golden)receiveLoot('goldenBox',{source:dead.name,map:currentMap().name});}
function difficultyExtras(e){return e.difficulty==='hell'?['chaosCrystal','soulJewel']:e.difficulty==='hard'?['chaosCrystal']:[]}
function goldenMonster(t){t.golden=true;t.rank='精英';t.name=localized('黃金 ','Golden ')+t.name;t.hp=t.maxHp=Math.round(t.maxHp*1.5);t.atk=Math.round(t.atk*1.2);return t}
function goldenBoxPool(map){return [...new Set(map.drops)].filter(id=>DATA.items[id]&&DATA.items[id].slot)}
function openGoldenBox(amount=1){let n=Number(amount);if(combatLocked()||!Number.isSafeInteger(n)||n<1||n>100||availableMaterial('goldenBox')<n)return false;let map=currentMap(),pool=goldenBoxPool(map);if(!pool.length)return false;let snapshot=JSON.parse(JSON.stringify(state));try{if(!spendMaterial('goldenBox',n))return false;usageAdd('goldenBox',n);for(let i=0;i<n;i++)receiveLoot(pick(pool),{source:'黃金寶箱',map:map.name,excellentChance:1});if(saveGame(false))return true}catch(e){}restoreStateSnapshot(snapshot);return false}
// Activity codes: only the operator's public key belongs in this file.
const ACTIVITY_PUBLIC_KEY = null;
let redeemBusy=false;
function decodeActivityPart(s){if(!/^[A-Za-z0-9_-]+$/.test(s))throw Error('序號格式錯誤');return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))}
async function verifyActivityCode(code,key,clock=Date.now()){
 if(!key)throw Error('管理者尚未設定活動公鑰');
 if(!globalThis.crypto||!crypto.subtle)throw Error('此瀏覽器環境不支援簽章驗證');
 if(typeof code!=='string'||code.length>4096)throw Error('序號格式錯誤');
 let parts=code.trim().split('.');if(parts.length!==2)throw Error('序號格式錯誤');
 let bytes=decodeActivityPart(parts[0]),sig=decodeActivityPart(parts[1]);
 let pub=await crypto.subtle.importKey('jwk',key,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
 if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},pub,sig,bytes))throw Error('序號簽章無效');
 let r=JSON.parse(new TextDecoder().decode(bytes));
 if(r.v!==1||typeof r.id!=='string'||!/^[a-f0-9]{32}$/.test(r.id)||!Number.isSafeInteger(r.exp)||r.exp<=clock||!Number.isSafeInteger(r.gold)||r.gold<0||r.gold>1000000||!Number.isInteger(r.box)||r.box<0||r.box>100||(!r.gold&&!r.box))throw Error('序號已過期或獎勵格式不符');return r;
}
const PRESET_ACTIVITY_CODES = {"4e3d3a6bc2a09c798fd3d897aaeae8c715353dbbe9f58fde570c220e01ee82b3":{"id":"4e3d3a6bc2a09c798fd3d897aaeae8c7","gold":2000,"box":1},"57faab63e0f6abe134f483ca666e10a995e956c744095a40b715e927c093e6a4":{"id":"57faab63e0f6abe134f483ca666e10a9","gold":3000,"box":1},"0483877ecf935e13451d389f1e21da085842ce2823f4c06bec8df8d12d9a5a18":{"id":"0483877ecf935e13451d389f1e21da08","gold":5000,"box":2},"c573085b62abd1eddb0942a7bb2fa8297df0b599fbaa8dd4bec53a66078f94fc":{"id":"c573085b62abd1eddb0942a7bb2fa829","gold":5000,"box":2},"3e8f74fbccdb39eacfe3a2c50bbd7f196dad6c02df20510b599024d239d0ee2a":{"id":"3e8f74fbccdb39eacfe3a2c50bbd7f19","gold":8000,"box":3},"1a3bb16b59815999f68b5cec23992bde3dff492514db43207efe1359a09fb6a5":{"id":"1a3bb16b59815999f68b5cec23992bde","gold":10000,"box":3},"4c197a923cd924c4e348e1b81d63921325aa592e2fbc57852268411fa33c8119":{"id":"4c197a923cd924c4e348e1b81d639213","gold":12000,"box":4},"1833043cbd605b8dbd94e6d2b636afb9750690c3aef9e8a2604900be51335473":{"id":"1833043cbd605b8dbd94e6d2b636afb9","gold":15000,"box":5},"f353112e3080cd98915224e6ed657009ea4014ed7115df0f7774eeafa893d8bf":{"id":"f353112e3080cd98915224e6ed657009","gold":20000,"box":5},"1e2fb320481efc0747c4907ee742bfa66c1c5147a8f7868606244eb163da0875":{"id":"1e2fb320481efc0747c4907ee742bfa6","gold":25000,"box":6},"8ee1b6dfa1c1396b73087b0cfa5d60c1797a081042b0a882f85c04c4dc9b3078":{"id":"8ee1b6dfa1c1396b73087b0cfa5d60c1","gold":30000,"box":8},"e30896a2c473a620d079453d28e415716e34d2f4d1c06bb62c367ce9d4662447":{"id":"e30896a2c473a620d079453d28e41571","gold":50000,"box":10}};
async function resolveActivityCode(code){let normalized=code.trim().toUpperCase();if(!/^EMBER-[A-Z2-9]{5}(?:-[A-Z2-9]{5}){2}$/.test(normalized))return verifyActivityCode(code,ACTIVITY_PUBLIC_KEY);if(!globalThis.crypto||!crypto.subtle)throw Error("此環境不支援序號驗證，請使用 HTTPS 或新版瀏覽器");let digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(normalized))),b=>b.toString(16).padStart(2,"0")).join("");let r=PRESET_ACTIVITY_CODES[digest];if(!r)throw Error("序號無效");return r;}
function restoreStateSnapshot(snapshot){
 for(const key of Object.keys(state))if(!Object.prototype.hasOwnProperty.call(snapshot,key))delete state[key];
 Object.assign(state,snapshot);
}
function commitActivityReward(r){if(combatLocked()||!Number.isSafeInteger(state?.hero.gold+r.gold))return false;const account=accountRewardGuard();if(!account||account.activityClaims.includes(r.id)||(state.activityClaims||[]).includes(r.id))return false;const snapshot=JSON.parse(JSON.stringify(state));try{goldChange(r.gold,'code');if(r.box&&!giveItem('goldenBox',r.box,{source:'活動序號',map:currentMap().name}))throw Error('reward delivery');state.activityClaims=[...(state.activityClaims||[]),r.id];if(saveGame(false))return true;}catch(e){}restoreStateSnapshot(snapshot);return false;}
function openActivityCode(){showModal('活動序號','<p>輸入 Discord 公布的活動序號（不分大小寫）。同一瀏覽器的帳號限領一次。</p><textarea id="activityCode" maxlength="4096" rows="4" style="width:100%"></textarea><button id="redeemActivity">兌換</button><p id="activityResult"></p>');$('redeemActivity').onclick=async()=>{if(redeemBusy)return;let original=state,button=$('redeemActivity'),result=$('activityResult');redeemBusy=true;button.disabled=true;try{let r=await resolveActivityCode($('activityCode').value);if(state!==original||combatLocked())throw Error('請在非戰鬥狀態兌換');let account=accountRewardGuard();if(!account)throw Error('帳號存檔異常，請先救援');if(account.activityClaims.includes(r.id)||(state.activityClaims||[]).includes(r.id))throw Error('此序號已領取');if(!Number.isSafeInteger(state.hero.gold+r.gold))throw Error('金幣超出上限');if(r.box&&!canReceive('goldenBox',r.box))throw Error('背包空間不足，請整理後重試');if(!commitActivityReward(r))throw Error('存檔失敗，未完成兌換');result.textContent='兌換成功：金幣 '+r.gold+'、黃金寶箱 '+r.box;renderAll()}catch(e){result.textContent=e.message}finally{redeemBusy=false;button.disabled=false}}}

// Permanent compensation campaigns: never reuse an issued ID. Amounts are immutable after release.
const compensationCampaigns=[{"id":"2026-12-09-offline-pause","startBuild":584,"expires":null,"choose":1,"incidentDay":20795,"throughIncidentDay":true,"title":["離線狩獵暫停異常補償","Offline hunting interruption compensation"],"message":["先前離線狩獵異常暫停已於 P44 改善部分判定，目前仍持續複檢及玩家測試。2026/12/8（含）以前曾登入的玩家皆可領取，感謝回報與支持。","P44 improved part of the offline hunting risk calculation; further review and player testing are ongoing. Players who logged in on or before Dec 8, 2026 (UTC+8) are eligible. Thank you for your reports and support."],"rewards":[["blessingJewel",150,"祝福寶石","Blessing Jewels"],["soulJewel",150,"靈魂寶石","Soul Jewels"],["lifeJewel",75,"生命寶石","Life Jewels"],["chaosCrystal",150,"混沌結晶","Chaos Crystals"],["elementScroll",15,"元素卷軸","Element Scrolls"]]},{"id":"2026-12-08-save-import","startBuild":584,"expires":null,"choose":1,"incidentDay":20795,"throughIncidentDay":true,"title":["存檔匯入異常補償","Save import issue compensation"],"message":["2026/12/8（含）前曾登入的玩家皆可領取，感謝回報與支持。","Players who logged in on or before Dec 8, 2026 (UTC+8) are eligible. Thank you for your support."],"rewards":[["elementScroll",20,"元素卷軸","Element Scrolls"],["lifeJewel",100,"生命寶石","Life Jewels"],["chaosCrystal",100,"混沌結晶","Chaos Crystals"],["activitySeal_world",10,"界域魂印","World Soul Seals"],["kalimaSeal",30,"卡利瑪封印","Kalima Seals"]]},{"id":"2026-12-07-backup-reward","startBuild":577,"expires":null,"choose":1,"title":["每日備份任務異常補償","Daily backup reward compensation"],"message":["每日備份任務獎勵發放異常，造成不便敬請見諒。感謝各位冒險者的回報與支持。","We apologize for the daily backup reward issue. Thank you for your reports and support."],"rewards":[["gold",100000,"金幣","Gold"],["blessingJewel",30,"祝福寶石","Blessing Jewels"],["soulJewel",30,"靈魂寶石","Soul Jewels"],["lifeJewel",15,"生命寶石","Life Jewels"],["elementScroll",3,"元素卷軸","Element Scrolls"]]},{id:"2026-12-06-background",startBuild:516,expires:null,choose:2,title:["R514 背景狩獵異常補償","R514 background hunting compensation"],message:["背景狩獵可能提前停止，造成不便敬請見諒。","We apologize for premature background hunting stops."],rewards:[["gold",1000000,"金幣","Gold"],["tokens",100,"遠征徽記","Expedition Tokens"]]},{id:"2026-12-06-quota",startBuild:484,expires:null,choose:2,title:["存檔容量異常補償","Save capacity compensation"],message:["存檔容量異常造成不便，請先確認存檔正常。","Please verify saving before claiming compensation."],rewards:[["gold",1000000,"金幣","Gold"],["tokens",100,"遠征徽記","Expedition Tokens"]]},{id:'2026-12-05-fixes',startBuild:392,expires:null,choose:2,title:['異常修正補償','Issue compensation'],message:['怪物潮試煉及存檔異常造成不便，感謝各位冒險者的回報與支持。','We apologize for the trial and save issues. Thank you for your reports and support.'],rewards:[['gold',1000000,'金幣','Gold'],['blessingJewel',100,'祝福寶石','Blessing Jewels'],['soulJewel',100,'靈魂寶石','Soul Jewels'],['chaosCrystal',50,'混沌結晶','Chaos Crystals'],['lifeJewel',50,'生命寶石','Life Jewels'],['tokens',100,'遠征徽記','Expedition Tokens']]}];
// New campaigns require an explicitly reviewed reward allowlist; compensation is an exception to source exclusivity.
// Empty until a real incident is published; never silently approve ordinary loot.
const compensationReviewedRewards=Object.freeze({"2026-12-09-offline-pause":["blessingJewel","soulJewel","lifeJewel","chaosCrystal","elementScroll"],"2026-12-08-save-import":["elementScroll","lifeJewel","chaosCrystal","activitySeal_world","kalimaSeal"]});
function compensationPolicyValid(c,reviewed=compensationReviewedRewards){
 if(!c||typeof c.id!=='string'||!/^[a-z0-9-]{1,80}$/.test(c.id))return false;
 if(legacyCompensationIds.has(c.id))return c.incidentDay===undefined;
 const approved=Object.prototype.hasOwnProperty.call(reviewed,c.id)?reviewed[c.id]:null;
 return c.expires===null&&Number.isSafeInteger(c.incidentDay)&&c.choose===1&&Array.isArray(c.rewards)&&c.rewards.length===5&&Array.isArray(approved)&&new Set(c.rewards.map(r=>r?.[0])).size===c.rewards.length&&c.rewards.every(r=>Array.isArray(r)&&r.length===4&&approved.includes(r[0])&&DATA.items[r[0]]&&(!['common','uncommon'].includes(DATA.items[r[0]].rarity)||r[0].startsWith('fieldSample_'))&&!['consumable','quest'].includes(DATA.items[r[0]].type)&&Number.isSafeInteger(r[1])&&r[1]>0&&r.slice(2).every(x=>typeof x==='string'&&x.trim()));
}
function compensationAvailable(s,c,clock=Date.now()){return !!s&&compensationPolicyValid(c)&&c.startBuild<=RELEASE_BUILD&&(c.expires===null||clock<c.expires)&&!(s.compensationClaims||[]).includes(c.id)&&(c.incidentDay===undefined?legacyCompensationIds.has(c.id)&&Number.isSafeInteger(s.firstCharacterAt)&&s.firstCharacterAt<LEGACY_COMPENSATION_CUTOFF:c.expires===null&&Number.isSafeInteger(c.incidentDay)&&((c.id==='2026-12-08-save-import'||c.id==='2026-12-09-offline-pause')&&c.throughIncidentDay===true?((s.loginDays||[]).some(d=>Number.isSafeInteger(d)&&d<=c.incidentDay)||(Number.isSafeInteger(s.firstCharacterAt)&&s.firstCharacterAt>0&&dailyRewardDay(s.firstCharacterAt)<=c.incidentDay)):(s.loginDays||[]).includes(c.incidentDay)))}
const LEGACY_COMPENSATION_CUTOFF=Date.parse('2026-12-08T05:50:00Z');
const legacyCompensationIds=new Set(['2026-12-07-backup-reward','2026-12-06-background','2026-12-06-quota','2026-12-05-fixes']);
function claimCompensation(id,choices,clock=Date.now()){overviewRewardCache=null;
 const account=accountRewardGuard();if(!account||account.compensationClaims.includes(id))return 'unavailable';const c=compensationCampaigns.find(x=>x.id===id);if(!mainWritable||!c||!compensationAvailable(account,c,clock)||checkExternalSave())return 'unavailable';
 if(!Array.isArray(choices)||choices.length!==c.choose||new Set(choices).size!==choices.length||choices.some(i=>!Number.isInteger(i)||i<0||i>=c.rewards.length))return 'selection';
 const rewards=choices.map(i=>c.rewards[i]);for(const [k,n] of rewards){if(!Number.isSafeInteger(n)||n<=0||(!['gold','tokens'].includes(k)&&!DATA.items[k]))return 'selection';if(['gold','tokens'].includes(k)&&!Number.isSafeInteger(state.hero[k]+n))return 'overflow'}
 const snapshot=JSON.parse(JSON.stringify(state));try{for(const [k,n] of rewards){if(k==='tokens')state.hero.tokens+=n;else if(k==='gold')goldChange(n,'login');else if(!grantLoginReward(k,n,'異常補償 '+id))throw Error('reward delivery')}state.compensationClaims=[...(state.compensationClaims||[]),id];if(saveGame(false))return ''; }catch(e){}
 // Restore the entire in-memory state, including growth, inventory and economy mutations.
 restoreStateSnapshot(snapshot);return 'save';
}
function compensationOwned(s,id){if(id==='gold'||id==='tokens')return {total:s.hero[id],parts:null};const count=list=>(list||[]).reduce((n,e)=>n+(e&&e.item===id?e.qty:0),0);const parts=[count(s.inventory),count(s.warehouse),count(s.materialVault),count(s.pendingLoot)];return {total:parts.reduce((a,b)=>a+b,0),parts};}
function compensationHolding(r,en){const o=compensationOwned(state,r[0]),fmt=n=>n.toLocaleString();return '<small class="comp-owned">'+(en?'Owned: ':'持有：')+fmt(o.total)+(o.parts?'<br>'+ (en?'Bag / Warehouse / Vault / Pending: ':'背包／倉庫／保管箱／待補領：')+o.parts.map(fmt).join(' / '):'')+'<br>'+(en?'If claimed: ':'領取後：')+fmt(o.total+r[1])+'</small>';}
function compensationEnglish(){return typeof document!=='undefined'&&document.documentElement?.lang==='en'}
function openCompensation(){const en=compensationEnglish(),t=(zh,eng)=>en?eng:zh,account=accountRewardGuard(),c=compensationCampaigns.find(x=>compensationAvailable(account,x));if(!c){showModal(t('補償活動','Compensation'),'<p>'+t('目前沒有待領補償。','No pending compensation.')+'</p>');return}
 showModal(c.title[en?1:0],'<p>'+c.message[en?1:0]+'</p>'+(c.incidentDay===undefined?'':'<p>'+(c.throughIncidentDay?t('資格截止日（含，台灣時間）：','Eligible through (inclusive, UTC+8): '):t('資格日期（台灣時間）：','Eligibility date (UTC+8): '))+new Date(c.incidentDay*86400000).toISOString().slice(0,10)+' · '+t('無領取期限','No claim deadline')+'</p>')+'<p>'+t('請選擇 '+c.choose+' 項獎勵。','Choose '+c.choose+' rewards.')+'</p><div class="compensation-grid">'+c.rewards.map((r,i)=>'<label class="compensation-choice"><input type="checkbox" data-comp-choice="'+i+'"><span>'+r[en?3:2]+'<strong>'+r[1].toLocaleString()+'</strong>'+compensationHolding(r,en)+'</span></label>').join('')+'</div><p id="compCount" aria-live="polite"></p><div class="modalactions"><button id="compLater">'+t('稍後領取','Later')+'</button><button id="compClaim" class="goldbtn" disabled>'+t('確認領取','Claim')+'</button></div><p id="compResult" role="status"></p>');
 const boxes=Array.from(document.querySelectorAll('[data-comp-choice]')),selected=()=>boxes.filter(b=>b.checked).map(b=>Number(b.dataset.compChoice));const update=()=>{const n=selected().length;boxes.forEach(b=>b.disabled=!b.checked&&n>=c.choose);$('compCount').textContent=n+' / '+c.choose;$('compClaim').disabled=n!==c.choose};boxes.forEach(b=>b.onchange=update);update();$('compLater').onclick=closeModal;$('compClaim').onclick=()=>{const err=claimCompensation(c.id,selected());if(err){$('compResult').textContent=err==='save'?t('存檔失敗，未完成領取。請先匯出 JSON。','Save failed. Export JSON before retrying.'):t('目前無法領取，請確認存檔及選擇。','Cannot claim. Check your save and selection.');return}renderAll();showModal(t('領取成功','Claim successful'),'<p>'+t('獎勵已保存。背包不足的道具已送往待補領或材料庫。','Rewards saved. Overflow items go to pending loot or material storage.')+'</p>')};
}
let recommendationStartupShown=false;
function maybeRecommendStartup(){if(!recommendationStartupShown&&pendingRecommendationCount()&&!$('modalRoot').innerHTML){recommendationStartupShown=true;openRecommendations();}}
function startupRewards(){const account=accountRewardGuard();if(!account){maybeRecommendStartup();return;}if(compensationCampaigns.some(c=>compensationAvailable(account,c))){compensationStartupNotice=true;openCompensation();}else if(!account.dailyReward||dailyRewardDay()>account.dailyReward.day)openDailyReward();else maybeRecommendStartup()}
function dailyRewardDay(clock=Date.now()){return Math.floor((clock+8*3600000)/86400000)}
const loginMilestones=[[3,'gold',1000],[7,'blessingJewel',3],[14,'soulJewel',3],[21,'lifeJewel',3],[30,'goldenBox',5],[60,'elementScroll',2],[90,'goldenBox',10],[180,'elementScroll',5],[365,'goldenBox',20]];
function loginRewardLabel(id,n){return id==='gold'?combatMessage("login.ui.gold","{amount} 金幣",{amount:n}):itemDisplayName(id)+' ×'+n}
function grantLoginReward(id,n,source='登入獎勵'){if(!Number.isSafeInteger(n)||n<=0)return false;if(id==='gold'){if(!Number.isSafeInteger(state.hero.gold+n))return false;goldChange(n,'login');return true}if(!DATA.items[id])return false;let origin={source,map:currentMap().name};if(canReceive(id,n))return giveItem(id,n,origin)===true;queuePending({uid:uid(),item:id,qty:n,enhance:0,origin,created:now(),history:[]});return true}
function loginTransaction(rewards,next,usageKey){let gold=rewards.reduce((n,r)=>n+(r[0]==='gold'?r[1]:0),0);if(!Number.isSafeInteger(state.hero.gold+gold))return '金幣超出上限';let snapshot=JSON.parse(JSON.stringify(state));try{for(let [id,n] of rewards)if(!grantLoginReward(id,n))throw Error('reward delivery');state.dailyReward=next;if(Array.isArray(usageKey)){for(const key of usageKey)usageAdd(key)}else usageAdd(usageKey);if(saveGame(false))return '';}catch(e){}restoreStateSnapshot(snapshot);return '存檔失敗，未完成領取'}
const dailyChoices=[['goldenBox',1],['blessingJewel',2],['soulJewel',2],['healthPotion',15]];
function dailyChoice(day,account=accountRewardGuard()){let x=account?.dailyShuffle||state.dailyShuffle;return dailyChoices[x&&x.day===day?x.index:0]||dailyChoices[0]}
function shuffleDailyReward(day=dailyRewardDay()){let account=accountRewardGuard();if(!account||account.dailyReward&&day<=account.dailyReward.day||account.dailyShuffle&&account.dailyShuffle.day===day)return false;if(combatLocked()||state.dailyReward&&day<=state.dailyReward.day||state.dailyShuffle&&state.dailyShuffle.day===day)return false;const snapshot=JSON.parse(JSON.stringify(state));state.dailyShuffle={day,index:1+Math.floor(Math.random()*(dailyChoices.length-1))};usageAdd("dailyShuffle");if(!saveGame(false)){restoreStateSnapshot(snapshot);return false}return true}
function claimDailyReward(clock=Date.now()){overviewRewardCache=null;let account=accountRewardGuard();if(!account)return '帳號存檔異常，請先救援';let day=dailyRewardDay(clock),old=account.dailyReward||state.dailyReward;if(old&&day<=old.day)return '今日已領取，或系統日期早於上次領取';if(combatLocked())return '請先脫離戰鬥';return loginTransaction([['gold',300],dailyChoice(day,account)],{day,count:(old?old.count:0)+1,claimed:old&&old.claimed||[]},"dailyClaim")}
function claimLoginMilestone(days){let account=accountRewardGuard();if(!account)return '帳號存檔異常，請先救援';let r=account.dailyReward||state.dailyReward,m=loginMilestones.find(x=>x[0]===days);if(combatLocked())return '請先脫離戰鬥';if(!r||!m||r.count<days)return '尚未達到累計天數';if((r.claimed||[]).includes(days))return '已領取';return loginTransaction([[m[1],m[2]]],{...r,claimed:[...(r.claimed||[]),days]},"loginMilestone")}
// P101: plan from one account receipt projection; never grant missed daily rewards.
function loginClaimPlan(account,day){
 const old=account?.dailyReward||state.dailyReward,today=!old||day>old.day;
 const count=(old?.count||0)+(today?1:0),claimed=old?.claimed||[];
 const milestones=loginMilestones.filter(([d])=>d<=count&&!claimed.includes(d));
 return {today,milestones,next:{day:today?day:old.day,count,claimed:[...claimed,...milestones.map(x=>x[0])]}};
}
function claimAllLoginRewards(clock=Date.now()){
 overviewRewardCache=null;
 const account=accountRewardGuard();if(!account)return '帳號存檔異常，請先救援';
 if(combatLocked())return '請先脫離戰鬥';
 const day=dailyRewardDay(clock),plan=loginClaimPlan(account,day);
 if(!plan.today&&!plan.milestones.length)return '已領取';
 const rewards=plan.today?[['gold',300],dailyChoice(day,account)]:[],usage=plan.today?['dailyClaim']:[];
 for(const [,id,n] of plan.milestones){rewards.push([id,n]);usage.push('loginMilestone')}
 return loginTransaction(rewards,plan.next,usage);
}
function backupRewardGold(){return Math.min(20000,5000+100*Math.max(0,Math.floor(state.hero.level||1)-1));}
let backupExportResult="";
function backupDailyPanel(a=accountRewardGuard()){const at=Math.max(state.lastExportAt||0,a?.lastExportAt||0),done=(a?.backupRewardDay??-1)>=dailyRewardDay();return '<div class="itemrow login-row"><span>'+combatMessage("login.ui.backupGold","冒險紀錄備份 · {amount} 金幣",{amount:backupRewardGold()})+(done?' · '+uiText('display.backupDailyPanel.1',"今日已領取"):'')+'<br>'+uiText('display.backupDailyPanel.2',"上次匯出：")+(at?new Date(at).toLocaleString() : uiText('display.backupDailyPanel.3',"尚無紀錄"))+(!at||Date.now()-at>=7*86400000?'<br>'+uiText('display.backupDailyPanel.4',"建議定期匯出存檔"):'')+'</span><button id="dailyBackup">'+(done?uiText("login.ui.exportAgain","再次匯出"):uiText("login.ui.export","匯出存檔"))+'</button></div><button id="dailyAccountBackup">'+uiText('display.backupDailyPanel.5',"匯出帳號備份")+'</button><p>'+uiText('display.backupDailyPanel.6',"清除網站資料可能遺失進度。備份獎勵每日一次。")+'</p>'}
function recordDailyExport(at=Date.now()){const account=accountRewardGuard(),day=dailyRewardDay(at),snapshot=JSON.parse(JSON.stringify(state)),amount=backupRewardGold();let granted=false;backupExportResult='';try{state.lastExportAt=Math.max(at,state.lastExportAt||0);if(account&&day>(account.backupRewardDay??-1)&&Number.isSafeInteger(state.hero.gold+amount)){state.backupRewardDay=day;if(!grantLoginReward('gold',amount,'每日備份'))throw Error('reward delivery');granted=true;}if(saveGame(false)){backupExportResult=granted?combatMessage("trade88.backup.reward","每日備份獎勵：+{amount} 金幣",{amount}):!account?uiText("trade88.backup.account","已觸發下載，帳號紀錄異常，獎勵未發放。"):day<=(account.backupRewardDay??-1)?uiText("trade88.backup.claimed","今日備份獎勵已領取。"):uiText("trade88.backup.limit","金幣超出上限，獎勵未發放。");return true;}}catch(e){}restoreStateSnapshot(snapshot);backupExportResult=uiText("trade88.backup.save","已觸發下載，獎勵保存失敗，可再次匯出重試。");return false;}
function reportBackupExport(at){try{recordDailyExport(at)}catch(e){backupExportResult=uiText("trade88.backup.process","已觸發下載，獎勵處理失敗。")}try{const el=$('gold');if(el)el.textContent=state.hero.gold;addLog(backupExportResult,'good')}catch(e){}}

function dailyRewardErrorText(err){switch(err){case "帳號存檔異常，請先救援":return uiText("login.ui.account","帳號存檔異常，請先救援");case "今日已領取，或系統日期早於上次領取":return uiText("login.ui.alreadyToday","今日已領取，或系統日期早於上次領取");case "請先脫離戰鬥":return uiText("login.ui.combat","請先脫離戰鬥");case "尚未達到累計天數":return uiText("login.ui.milestoneNotReady","尚未達到累計天數");case "已領取":return uiText("login.ui.claimed","已領取");case "金幣超出上限":return uiText("login.ui.goldLimit","金幣超出上限");case "存檔失敗，未完成領取":return uiText("login.ui.saveFailed","存檔失敗，未完成領取");default:return err}}
function openDailyReward(){const account=accountRewardGuard();let day=dailyRewardDay(),r=account?.dailyReward||state.dailyReward,done=r&&day<=r.day,count=r?r.count:0,plan=loginClaimPlan(account,day);showModal('每日登入獎勵','<p>'+escapeLog(uiText("login.ui.intro","台灣時間 00:00 更新，不需連續登入。背包不足的道具送往待補領。"))+'</p><button id="dailyClaimAll" '+(!account||(!plan.today&&!plan.milestones.length)?'disabled':'')+'>'+escapeLog(uiText("login101.claimAll","領取全部可領獎勵"))+'</button><p>'+escapeLog(uiText("login101.keepMilestones","已達成的累計獎勵可日後領取；每日獎勵仍於午夜更新。"))+'</p><div class="itemrow login-row"><span>'+escapeLog(combatMessage("login.ui.dailyGold","{amount} 金幣",{amount:300}))+' · '+loginRewardLabel(...dailyChoice(done?r.day:day,account))+'<br>'+escapeLog(combatMessage("login.ui.daysTotal","累計領取 {days} 天",{days:count}))+'</span><button id="dailyClaim" '+(done?'disabled':'')+'>'+(done?uiText("login.ui.todayDone","今日已領取"):uiText("login.ui.claim","領取"))+'</button></div><button id="dailyShuffle" '+(done||(account?.dailyShuffle||state.dailyShuffle)?.day===dailyRewardDay()?'disabled':'')+'>'+escapeLog(uiText("login.ui.shuffle","獎勵洗牌（每日一次）"))+'</button><strong>'+escapeLog(uiText("login.ui.milestone","累計登入獎勵"))+'</strong>'+loginMilestones.map(([d,id,n])=>{let got=r&&(r.claimed||[]).includes(d);return '<div class="itemrow login-row"><span>'+escapeLog(combatMessage("login.ui.days","{days} 天",{days:d}))+' · '+loginRewardLabel(id,n)+'</span><button data-login-days="'+d+'" '+(got||count<d?'disabled':'')+'>'+(got?uiText('login.ui.claimed','已領取'):count<d?count+'/'+d:uiText("login.ui.claim","領取"))+'</button></div>'}).join('')+backupDailyPanel(account)+'<p id="dailyResult"></p><button id="dailyBack">'+escapeLog(uiText("login.ui.back","返回遠征活動"))+'</button>');$('dailyBackup').onclick=()=>{if(exportSave()){openDailyReward();$('dailyResult').textContent=backupExportResult}};$('dailyAccountBackup').onclick=()=>{if(exportDailyAccount()){openDailyReward();$('dailyResult').textContent=backupExportResult}};$('dailyBack').onclick=openEvents;$('dailyShuffle').onclick=()=>{if(shuffleDailyReward())openDailyReward();else $('dailyResult').textContent=uiText("login.ui.shuffleFailed","無法洗牌，請先脫離戰鬥。")};let finish=err=>{if(!err){renderAll();openDailyReward()}$('dailyResult').textContent=err?dailyRewardErrorText(err):uiText("login.ui.success","領取成功；背包不足的道具已送往待補領。")};$('dailyClaimAll').onclick=()=>finish(claimAllLoginRewards());$('dailyClaim').onclick=()=>finish(claimDailyReward());document.querySelectorAll('[data-login-days]').forEach(b=>b.onclick=()=>finish(claimLoginMilestone(Number(b.dataset.loginDays))))}
function refreshEventCards(material=viewMaterialLookup(),eligibility=null,eventButtons=null,locked=combatLocked()){
 const select=$('eventDifficulty'),hint=$('eventDifficultyInfo');if(!state||!select||!hint)return;
 const key=select.value,diff=eventDifficulties[key];if(!diff)return;
 const put=(id,text)=>{const el=$(id);if(el&&el.textContent!==text)el.textContent=text;return el};
 // P124: static text belongs to this modal node, not a character or saved state.
 const staticKey=JSON.stringify([key,document.documentElement.lang,regionListLanguageRevision]);
 const staticChanged=hint._eventStaticKey!==staticKey;
 if(staticChanged)put('eventDifficultyInfo',key==='abyss'?localized('僅無盡魔潮 · Lv.122 · 神聖領域 · 首次里程碑金幣 ×','Endless only · Lv.122 · Sanctum · First milestone gold ×')+diff.gold:localized('入場等級 +','Entry level +')+diff.level+localized(' · 生命 ×',' · HP ×')+diff.hp+localized(' · 攻擊 ×',' · ATK ×')+diff.atk+localized(' · 通關金幣 ×',' · Clear gold ×')+diff.gold);
 for(const mode of Object.keys(eventModes)){
  const d=eventModes[mode],level=key==='abyss'&&mode==='endless'?122:d.level+diff.level,ticket=mode==='castle'?'trialSeal':mode==='kalima'?'kalimaSeal':null;
  if(staticChanged){const fee=ticket?itemDisplayName(ticket)+' ×1':d.fee+localized(' 金幣',' gold');put('eventNeed-'+mode,'Lv.'+level+' · '+fee);}
  const reasons=[];if(key==='abyss'&&mode!=='endless')reasons.push(localized('此難度不適用','Difficulty unavailable'));else{
   if(state.hero.level<level)reasons.push(localized('需要 Lv.','Requires Lv.')+level);
   if((mode==='abyssExpedition'||key==='abyss')&&state.map!=='sanctum')reasons.push(localized('需要神聖領域','Requires Sanctum'));
   if(state.hero.gold<d.fee)reasons.push(localized('金幣不足','Not enough gold'));
   if(ticket&&material(ticket)<1)reasons.push(localized('入場券不足','Missing entry ticket'));
   if(locked)reasons.push(localized('先結束戰鬥','Finish combat first'));
  }
  const ready=eligibility?eligibility['event:'+mode]:eventEligible(mode,key,material,locked),record=(state.personalRecords||{})[[mode==='endless'?'waves':'time',state.hero.classId,mode,key,state.map].join(':')]||0;
  if(staticChanged){const rewards=eventRewardPreview(mode,key);
  for(const [field,text] of Object.entries(rewards)){const el=put('eventReward-'+field+'-'+mode,text);if(el&&el.hidden!==!text)el.hidden=!text;}}

  put('eventRecord-'+mode,key==='abyss'&&mode!=='endless'?localized('不適用','Not applicable'):localized('本職業／本區域：','Class / region: ')+(record?(mode==='endless'?record+localized(' 波',' waves'):(record/1000).toFixed(2)+localized(' 秒',' s')):localized('尚無紀錄','No record')));
  put('eventStatus-'+mode,ready?localized('可入場','Ready'):reasons.join(' · ')||localized('條件不足','Requirements unmet'));
  const button=eventButtons?eventButtons.get(mode)?.[0]:document.querySelector('[data-event="'+mode+'"]');if(button&&button.disabled!==!ready)button.disabled=!ready;
 }
 hint._eventStaticKey=staticKey;
}
function openEvents(){showModal('遠征活動','<div class="service-actions event-top-actions"><button id="dailyRewardOpen">'+localized('每日登入獎勵','Daily rewards')+'</button><button id="finaleEventsOpen">'+localized('每月終局挑戰','Monthly challenges')+'</button><button id="activityCodeOpen">'+localized('活動序號兌換','Redeem code')+'</button><button id="compensationOpen">'+localized('補償活動','Compensation')+'</button></div><h4>'+localized('選擇難度與挑戰','Choose difficulty & challenge')+'</h4><div class="event-select-row"><label for="eventDifficulty">'+localized('難度','Difficulty')+'</label><select id="eventDifficulty">'+Object.keys(eventDifficulties).map(k=>'<option value="'+k+'">'+localized(eventDifficulties[k].name,({normal:'Normal',hard:'Hard',hell:'Hell',abyss:'Abyss'})[k])+'</option>').join('')+'</select><small id="eventDifficultyInfo" class="muted"></small></div><p class="muted event-reward-note">'+localized('以下為通關／波數獎勵；不含沿途掉落、補給消耗或門票價值。','Clear / wave rewards only; excludes drops along the way, supplies and ticket value.')+'</p><div class="event-card-grid">'+Object.keys(eventModes).map(k=>{let d=eventModes[k];return '<section class="growth-card event-card"><h4>'+localized(d.name,({abyssExpedition:'Abyss expedition',endless:'Endless tide',kalima:'Kalima',arena:'Devil square',castle:'Blood castle'})[k])+'</h4><p>'+ (k==='endless'?localized('無限波數 · 無限時間','Unlimited waves & time'):d.seconds+localized(' 秒 · ',' s · ')+d.stages+localized(' 關',' stages'))+'</p><small id="eventNeed-'+k+'"></small><small class="event-reward-gold" id="eventReward-gold-'+k+'"></small><small id="eventReward-items-'+k+'"></small><small id="eventReward-chance-'+k+'" class="muted"></small><small id="eventRecord-'+k+'" class="muted"></small><div class="event-card-footer"><small id="eventStatus-'+k+'" role="status"></small><button data-event="'+k+'">'+localized('入場','Enter')+'</button></div></section>'}).join('')+'</div><h4>'+localized('黃金寶箱','Golden boxes')+'</h4><div class="quantity-actions"><label>開箱數量（1–100） <input id="goldenQty" type="number" min="1" max="100" value="1" style="width:5em"></label><button id="goldenOpen">開啟黃金寶箱（'+availableMaterial('goldenBox')+'）</button></div><details class="info-section"><summary>'+localized('遠征戰鬥規則','Expedition combat rules')+'</summary><p>深淵遠征：神聖領域 Lv.135 起，8 波、600 秒，逐波強化生命、攻擊及防禦；通關另得聖域材料。</p><p>死亡、撤退或重新載入均結束活動；限時活動逾時亦結束。每波一名敵人。深淵：生命 ×4.5、攻擊 ×3.2、防禦 ×1.5，每十波額外攻擊成長，最低基礎傷害為攻擊的 35%（仍可防禦及減傷），里程碑金幣 ×2.7。第51波起每50波額外生命 +15%、防禦 +10%（線性累加）。第101波起每100波額外攻擊 +10%（線性累加）。無盡魔潮無時間與波數限制，每十波提高難度；第101波起額外提高生命、攻擊及防禦。每5波精英、每10波階段首領、每25波破甲打擊（每3回合）；首領半血強化及蓄力可防禦。每波保存進度，退出或重載保留已保存收益，不續接戰鬥。各難度首次突破 10、25、50、100 波及其後每 100 波自動獲得金幣；舊紀錄不補發。</p></details><details class="info-section"><summary>無盡魔潮個人挑戰</summary>'+endlessMilestoneRows()+'</details>'+ '<details class="info-section"><summary>'+localized('完整個人紀錄','All personal records')+'</summary>'+personalRows()+'</details>'+bossGuideRows()+rareDropGuideRows()+'<p>' + localized('野外手動、自動及離線狩獵皆可遇到暴動、藏寶與世界首領。','Rampages, treasure encounters and world bosses can appear in manual, auto and offline field hunts.') + '黃金魔物出現率為手動 2%、自動 Lv.30 以下 2%、Lv.30 起 1.5%（世界首領判定優先）。Lv.30 起世界首領基礎機率 0.5%，連續 99 次未出現後下一次野外普通魔物遭遇必出。困難額外混沌結晶，地獄再加靈魂寶石。</p>'+'<p>黃金寶箱可重複取得：世界首領、黃金魔物、藏寶事件必掉。開箱取得目前區域首件專屬裝備，必為卓越。元素卷軸 Lv.30 起擊敗任何首領每次 25% 獨立判定；世界首領固定一張，另有一次 25% 判定。</p><p>目前區域開箱池（每件等機率、必定卓越）：'+goldenBoxPool(currentMap()).map(id=>DATA.items[id].name).join('、')+'</p>'+(expedition?'<button id="quitEvent">結束活動／返回營地</button>':''));$('eventDifficulty').onchange=()=>refreshReminders();refreshReminders();$('finaleEventsOpen').onclick=()=>openFinale();$('dailyRewardOpen').onclick=openDailyReward;$('activityCodeOpen').onclick=openActivityCode;$('compensationOpen').onclick=openCompensation;document.querySelectorAll('[data-event]').forEach(b=>b.onclick=()=>{if(confirm('確認入場？')&&startEvent(b.dataset.event,$('eventDifficulty').value)){closeModal();renderAll()}else addLog('入場條件不足或取消。','bad')});$('goldenOpen').onclick=()=>{if(openGoldenBox($('goldenQty').value)){refreshInventory();renderAll();openEvents()}else addLog('數量不符、可用寶箱不足或戰鬥中。','bad')};if(expedition)$('quitEvent').onclick=()=>{if(confirm('結束活動並返回營地？')){finishEvent(false);closeModal();renderAll()}}}
function endlessPool(m){return m.monsters.filter(id=>DATA.monsters[id][5]==='普通')}
let bossRoomReadyAt=0;
function bossRoomMap(s=state){return s&&s.bossRoom===s.map?maps.find(m=>m.id===s.bossRoom):null}
function bossRoomEligible(m,s=state){return !!(s&&m&&s.hero.level>=Math.max(8,m.level)&&s.stats.explored.includes(m.id)&&(s.quests.kills[m.boss]||0)>0)}
function roomSealGold(m){return 100000+Math.max(0,m.level-1)*5000;}
function bossRoomFee(m){return Math.max(10,Math.ceil(killGold(DATA.monsters[m.boss][7])*.8))}
function bossRoomEnd(reason,save=true){if(!state||!state.bossRoom)return false;delete state.bossRoom;bossRoomReadyAt=0;auto=false;target=null;state.inCamp=true;combatCounter=0;playerGuard=0;cooldowns={};renderCamp();addLog('首領房間已停止：'+reason,'good');if(save)saveGame(false);return true}
function bossRoomStart(id){let m=maps.find(x=>x.id===id);if(!bossRoomEligible(m)||combatLocked()||dungeon||state.hero.gold<bossRoomFee(m))return false;let oldMap=state.map,oldCamp=state.inCamp,oldTarget=target;state.map=id;state.bossRoom=id;state.inCamp=false;auto=true;target=null;bossRoomReadyAt=0;combatCounter=0;playerGuard=0;clearPlayerStatus();if(!saveGame(false)){delete state.bossRoom;state.map=oldMap;state.inCamp=oldCamp;target=oldTarget;auto=false;return false}addLog('進入首領專屬狩獵房間：'+m.name,'good');return true}
function bossRoomSpawn(){let m=bossRoomMap();if(!m||!auto||expedition||dungeon||target)return false;if(now()<bossRoomReadyAt){$('sceneOverlay').textContent='首領重生倒數 '+Math.ceil((bossRoomReadyAt-now())/1000)+' 秒';return false}let fee=bossRoomFee(m);if(state.hero.gold<fee){bossRoomEnd('金幣不足');return false}let oldGold=state.hero.gold,oldEconomy=JSON.stringify(state.economy),oldUsage=JSON.stringify(state.usageStats);goldChange(-fee,'bossRoomFee');usageAdd('bossRoomEntry');if(!saveGame(false)){state.hero.gold=oldGold;state.economy=oldEconomy?JSON.parse(oldEconomy):undefined;state.usageStats=oldUsage?JSON.parse(oldUsage):undefined;bossRoomEnd('存檔失敗，請先匯出備份',false);return false}spawnMonster(true);target.bossRoom=true;return true}
function masterBossAvailable(map){
 return !!(map&&state.map===map.id&&state.hero.level>=100&&bossRoomEligible(map)&&!combatLocked()&&!state.bossRoom&&!lastSaveFailure);
}
function masterRebirthTier(count){return [25,50,100,250,500].filter(n=>Number(count)>=n).length;}
function applyMasterBoss(enemy){
 const tier=masterRebirthTier(state.hero.rebirth);
 enemy.hp=enemy.maxHp=Math.round(enemy.maxHp*(1.55+tier*.15));
 enemy.atk=Math.round(enemy.atk*(1.25+tier*.06));
 enemy.def=Math.round(enemy.def*(1.15+tier*.04));
 enemy.masterChallenge=true;
 enemy.name='試煉 · '+enemy.name;
}
function startMasterBoss(){
 const map=currentMap(),fee=bossRoomFee(map)*2;
 if(!masterBossAvailable(map)||state.hero.gold<fee||checkExternalSave())return false;
 const snapshot=JSON.parse(JSON.stringify(state));
 goldChange(-fee,'bossRoomFee');
 if(!saveGame(false,'首領試煉入場')){restoreStateSnapshot(snapshot);return false;}
 closeModal();
 spawnMonster(true,true);
 renderAll();
 return true;
}
function openBossRoom(){let active=bossRoomMap(),c=state.usageStats?.counts||{};showModal('首領專屬狩獵房間',bossMasteryRows()+'<p>已探索且曾擊敗的區域首領可重複挑戰。每次召喚收費，擊殺後等待 15 秒。沿用掉落管理及自動補給；死亡、撤退、重新載入均停止，不計離線收益。</p>'+infoFields([['累計擊殺',c.bossRoomKill||0],['死亡',c.bossRoomDeath||0],['撤退',c.bossRoomRetreat||0]])+(active?'<div class="service-actions"><button id="bossRoomStop">停止並返回營地</button></div>':maps.map(m=>'<div class="itemrow"><span>'+m.name+' · '+DATA.monsters[m.boss][0]+'<br>Lv.'+Math.max(8,m.level)+' · 每次 '+bossRoomFee(m)+' 金幣 · '+bossBuildText({boss:true,id:m.boss})+' · '+regionalCounterText({boss:true,id:m.boss},playerStats())+(bossRoomEligible(m)?'':' · 尚未解鎖')+'<br><small>'+escapeLog(regionalClassGuideText({boss:true,id:m.boss,element:DATA.monsters[m.boss][8]}))+'</small><br><small>'+localized('限定裝備：','Exclusive gear: ')+escapeLog((m.exclusiveGear||[]).map(id=>itemName({item:id})).join(' / ')||localized('無','None'))+'</small><br><small>'+escapeLog(itemName({item:DATA.ecologyRoom[m.id]}))+localized(' · 1% · Lv.100 · 50 件 + '+roomSealGold(m).toLocaleString()+' 金幣兌換限定裝備',' · 1% · Lv.100 · 50 seals + '+roomSealGold(m).toLocaleString()+' gold for exclusive gear')+'</small></span><button data-bossroom="'+m.id+'" '+(!bossRoomEligible(m)||combatLocked()||dungeon||state.hero.gold<bossRoomFee(m)?'disabled':'')+'>開始</button></div>').join(''))+(masterBossAvailable(currentMap())?'<div class="service-actions"><button id="masterBossStart">當前區域首領試煉 · '+bossRoomFee(currentMap())*2+' 金幣</button></div><p>輪迴試煉階級 '+masterRebirthTier(state.hero.rebirth)+'：首領生命 +'+(55+15*masterRebirthTier(state.hero.rebirth))+'%、攻擊 +'+(25+6*masterRebirthTier(state.hero.rebirth))+'%、防禦 +'+(15+4*masterRebirthTier(state.hero.rebirth))+'%。蓄力更頻繁；第二階段未防禦蓄力命中會破甲。擊敗另得 3 枚遠征徽記，限定裝備掉率 5% → 10%。</p>':''));if($('masterBossStart'))$('masterBossStart').onclick=()=>{if(!startMasterBoss())addLog('無法開始首領試煉，請確認金幣、狀態與存檔。','bad')};if($('bossRoomStop'))$('bossRoomStop').onclick=()=>{bossRoomEnd('手動停止');closeModal();renderAll()};document.querySelectorAll('[data-bossroom]').forEach(b=>b.onclick=()=>{if(bossRoomStart(b.dataset.bossroom)){closeModal();renderAll()}else addLog('無法進入首領房間，請檢查條件及存檔。','bad')})}
let autoMapKills=0;
function autoMapDue(kills){return kills>=10;}
function autoMapCandidate(stats,hp,potions,s=state){
 let best=null,current=null;
 for(const map of maps){
  if(s.hero.level<map.level||(!potions&&map.id!==s.map))continue;
  const estimate=huntMapEstimate(map,stats,hp,s);
  if(!estimate.safe)continue;
  const r=s.huntMetrics?.[map.id];
  const observed=r&&r.kills>=30&&r.ticks>=1200&&Number.isFinite(r.exp)&&Number.isFinite(r.ticks)&&r.exp>0 ? r.exp/r.ticks*4*1.1/Math.max(.1,Number(stats.speed)||1) : null;
  const score=observed===null?estimate.efficiency:estimate.efficiency*.8+clamp(observed,estimate.efficiency*.5,estimate.efficiency*1.5)*.2;
  if(map.id===s.map)current={map,score};
  if(!best||score>best.score)best={map,score};
 }
 return (current&&best&&current.score*1.1>=best.score?current:best)?.map||null;
}
// Read-only estimates; deliberately independent of smart-map selection.
function huntMapEstimate(map,stats,hp,s=state){
 const growth=fieldHuntProfile(map,fieldMonsterScale(s.hero.level,map.level),true,s),weather=weatherWorst(map,basicAttackElement(s.hero.classId));
 let turns=0,damage=0,exp=0,worst=0,safe=true,maxTurns=0,maxLoss=0,maxHit=0;
 for(const id of map.monsters){
  const row=DATA.monsters[id],atk=Math.round(row[3]*growth.atk*(growth.exp>1?1.2:1));
  const reduction=row[8]?Math.max(0,1-(Number(s.hero.elementLevel)||0)*.02):1;
  const riskDamage=mult=>Math.max(1,Math.ceil(incomingDamageBase(atk*mult,stats.def,row[5])*reduction*weather.risk));
  const hit=riskDamage(1),skill=fieldSkills[id],peak=skill?riskDamage(skill[1]):hit;
  const dot=skill&&skill[3]==='poison'?Math.max(1,Math.round(stats.maxHp*.025)):skill&&skill[3]==='burn'?Math.max(1,Math.round(stats.maxHp*.02)):0;
  maxHit=Math.max(maxHit,peak+dot);
  const element=basicAttackElement(s.hero.classId),base=element?stats.magic:stats.atk;
  const crit=clamp(Number(stats.crit)||0,0,1),hitRate=clamp((Number(stats.hit??1)||0)*weather.hit,.05,1);
  const affinity=element&&row[8]?(element===row[8]?.75:((element==='fire'&&row[8]==='ice')||(element==='ice'&&row[8]==='fire')||(element==='holy'&&row[8]==='dark'))?1.35:1):1;
  const elemental=element?affinity*(1+Math.max(0,Number(stats.mastery)||0)*.015)*(1+Math.max(0,Number(s.hero.elementLevel)||0)*.03):1;
  const normal=Math.max(1,base*elemental*weather.power-row[4]),critical=Math.max(1,base*elemental*weather.power*Math.max(1,Number(stats.critDamage)||1)-row[4]);
  const expected=Math.max(1,(normal+(critical-normal)*crit*.75)*hitRate);
  // Auto skills occur after the enemy turn; never credit them for the first hit.
  const skills=s.settings?.autoSkill!==false?skillOrder(s.hero):[];
  let bonus=0,healing=0;
  for(const id of skills){
   const sk=DATA.skills[id]; if(!sk||!(sk.cost>0)||!(sk.cd>0)||!(s.hero.mp>=sk.cost))continue;
   const rank=clamp(Number(s.hero.skillLevels?.[id])||1,1,5),factor=1+(rank-1)*.12;
   const rate=Math.min(.25,1/Math.max(1,sk.cd),s.hero.mp/sk.cost/24);
   const e=sk.element,aff=e&&row[8]?(e===row[8]?.75:((e==='fire'&&row[8]==='ice')||(e==='ice'&&row[8]==='fire')||(e==='holy'&&row[8]==='dark'))?1.35:1):1;
   const mult=e?aff*(1+Math.max(0,Number(stats.mastery)||0)*.015)*(1+Math.max(0,Number(s.hero.elementLevel)||0)*.03):1;
   if(sk.power>0)bonus=Math.max(bonus,Math.max(1,(e?stats.magic:stats.atk)*sk.power*factor*mult*weatherWorst(map,e).power-row[4])*hitRate*rate*.5);
   if(sk.heal>0)healing=Math.max(healing,stats.maxHp*sk.heal*factor*rate*.5);
  }
  const health=row[2]*growth.hp*(growth.exp>1?1.25:1);
  const n=1+Math.ceil(Math.max(0,health-expected)/(expected+Math.min(expected*.5,bonus)));
  // Periodic enemy skills and up to two subsequent DoT ticks per application.
  const uses=skill?Math.floor(n/skill[2]):0;
  const gross=hit*n+uses*(Math.max(0,peak-hit)+2*dot),leech=clamp(Number(stats.specials?.lifesteal)||0,0,.5);
  const loss=Math.ceil(Math.max(gross*.5,gross-(expected*leech*.5+Math.min(hit*.25,healing))*Math.max(0,n-1)));
  turns+=n;damage+=loss;exp+=fieldHuntExperience(row[7],growth);worst=Math.max(worst,gross);
  if(n>12||peak+dot>=hp||gross>=hp||loss>Math.min(hp*.6,stats.maxHp*.45))safe=false;
  maxTurns=Math.max(maxTurns,n);maxLoss=Math.max(maxLoss,loss);
 }
 return {turns:turns/map.monsters.length,damage:damage/map.monsters.length,worst,efficiency:exp/Math.max(1,turns),safe,maxTurns,maxLoss,maxHit,risk:worst>=hp||maxHit>=hp};
}
function autoMapStatus(){
 const stats=playerStats(),hp=state.hero.hp,potions=usablePotionCount('healthPotion'),current=currentMap();
 const next=maps.find(m=>m.level>current.level&&!state.stats.explored.includes(m.id))||maps.find(m=>m.level>current.level);
 if(!next)return localized('目前已在最高區域。','Already in the highest region.');
 const prefix=regionName(next)+' · ';
 if(state.hero.level<next.level)return prefix+localized('等級 ','Level ')+state.hero.level+' / '+next.level;
 if(!potions)return prefix+localized('可用生命藥水 0，需至少 1 瓶。','Usable health potions 0; need at least 1.');
 const r=huntMapEstimate(next,stats,hp),limit=Math.min(hp*.6,stats.maxHp*.45),reasons=[];
 if(r.maxTurns>12)reasons.push(localized('最長戰鬥 ','Longest fight ')+r.maxTurns+' / 12');
 if(r.maxHit>=hp)reasons.push(localized('預估單次重擊 / 目前生命 ','Estimated peak hit / HP ')+r.maxHit+' / '+Math.floor(hp));
 if(r.worst>=hp)reasons.push(localized('預估總傷害 / 目前生命 ','Estimated gross damage / HP ')+r.worst+' / '+Math.floor(hp));
 if(r.maxLoss>limit)reasons.push(localized('預估淨傷害 / 安全上限 ','Estimated net damage / safe limit ')+r.maxLoss+' / '+Math.floor(limit));
 if(reasons.length)return prefix+reasons.join(' · ');
 const chosen=autoMapCandidate(stats,hp,potions);
 return prefix+localized('安全條件符合；下次評估優先區域：','Safety met; next evaluation prefers: ')+(chosen?regionName(chosen):localized('無','None'))+localized('（依經驗效率及換圖門檻）',' (XP efficiency and switching threshold)');
}
function huntMapEstimateRows(){
 const stats=playerStats(),hp=state.hero.hp;
 return '<details><summary>'+localized('各地圖狩獵能力預估','Regional hunt estimates')+'</summary><p>'+autoMapStatus()+'</p><p>'+localized('普通野外遭遇的保守估算，含強怪技能及天候；不含隨機世界事件，非通關保證。','Conservative field estimates including enemy skills and weather; excludes random world events and does not guarantee survival.')+'</p><p>'+localized('目前生命 ','Current HP ')+Math.round(hp)+' · '+localized('可用生命藥水 ','Usable health potions ')+usablePotionCount('healthPotion')+'</p>'+maps.filter(m=>state.hero.level>=m.level).map(m=>{const r=huntMapEstimate(m,stats,hp);return '<div class="notice"><b>'+regionName(m)+(m.id===state.map?localized('（目前）',' (current)'):'')+'</b> · '+(r.risk?localized('預估生命不足','Estimated HP insufficient'):r.safe?localized('符合智慧安全門檻','Meets smart safety threshold'):localized('未達智慧安全門檻','Below smart safety threshold'))+'<p>'+localized('平均 ','Average ')+r.turns.toFixed(1)+localized(' 回合 · 淨傷害 ',' turns · Net damage ')+Math.round(r.damage)+localized(' · 單次重擊 ',' · Peak hit ')+r.maxHit+localized(' · 最差總傷害 ',' · Worst total damage ')+r.worst+' · EXP/'+localized('回合 ','turn ')+r.efficiency.toFixed(1)+'</p></div>'}).join('')+'</details>';
}
function chooseAutoMap(){
 if(state.autoMap!==true||!auto||target||expedition||dungeon||state.bossRoom||lastSaveFailure||!autoMapDue(autoMapKills))return;
 autoMapKills=0;
 const map=autoMapCandidate(playerStats(),state.hero.hp,usablePotionCount('healthPotion'));
 if(!map){
  if(offlinePolicy().safe&&!huntMapEstimate(currentMap(),playerStats(),state.hero.hp).safe)safeHuntFallback();
  return;
 }
 if(map.id!==state.map)commitHuntMap(map);
}
function commitHuntMap(map,persist=true){
 const snapshot=persist?JSON.parse(JSON.stringify(state)):null;
 state.map=map.id;
 usageAdd("visit:"+map.id);
 if(!state.stats.explored.includes(map.id)){state.stats.explored.push(map.id);guildAward("map:"+map.id,25);}
 if(persist&&!saveGame(false,'智慧地圖切換')){restoreStateSnapshot(snapshot);return false;}
 addLog('智慧狩獵前往 '+map.name+'（依預估安全與經驗效率，並非原地圖無法通關）。','good');
 return true;
}
function safeHuntFallback(){
 const stats=playerStats(),hp=state.hero.hp,current=currentMap();
 const map=maps.filter(m=>m.id!==current.id&&m.level<=state.hero.level&&huntMapEstimate(m,stats,hp).safe)
 .sort((a,b)=>b.level-a.level)[0];
 return !!map&&commitHuntMap(map);
}
function spawnMonster(forceBoss,masterChallenge=false){if(state.huntRest>0&&auto&&!forceBoss&&!expedition&&!dungeon&&!state.bossRoom)return;if(!forceBoss)chooseAutoMap();if(lastSaveFailure&&auto)return;if(state.bossRoom&&!forceBoss)return;if(state.inCamp&&!auto&&!forceBoss){target=null;renderCamp();return}state.inCamp=false;let m=expedition&&expedition.mode==='kalima'?maps.find(x=>x.id==='desert'):currentMap(),id=expedition&&expedition.mode==='endless'?pick(endlessPool(m)):(forceBoss||(expedition&&expedition.stage===eventModes[expedition.mode].stages))?(expedition&&expedition.mode==='kalima'?'kalimaLord':m.boss):pick(m.monsters),d=DATA.monsters[id];let scale=Math.max(0,state.hero.level-(m.level+3)),growth=fieldMonsterScale(state.hero.level,m.level);target={id,name:monsterName(id),level:d[1]+Math.floor(scale*.7),maxHp:Math.round(d[2]*growth.hp),hp:Math.round(d[2]*growth.hp),atk:Math.round(d[3]*growth.atk),def:d[4],rank:d[5],icon:d[6],exp:d[7],element:d[8],boss: d[5]==='首領',marked:0,dot:0,phase:1,turn:0,stun:0};if(target.boss&&!expedition&&state.hero.level>=60){target.hp=target.maxHp=Math.round(target.maxHp*1.15);target.atk=Math.round(target.atk*1.1)}if(masterChallenge)applyMasterBoss(target);target.explicitChallenge=!!forceBoss&&!expedition&&!state.bossRoom;target.finalPhaseEligible=!expedition&&state.hero.level>=100&&['astralSentinel','sandColossus','divineGuardian'].includes(id)&&target.boss;if(expedition){eventStage(target,expedition);if(expedition.mode==='abyssExpedition'&&target.boss)target.finalPhaseEligible=true;}else if(!forceBoss){fieldWorldEncounter(target,Math.random(),auto);if(target.world)addLog('世界事件：'+target.name,'rare');if(!dungeon&&!state.bossRoom)applyFieldHuntProfile(target,m,growth,d)}$('sceneOverlay').textContent=target.boss?localized('首領現身！注意牠的攻擊徵兆。','Boss sighted. Watch for charged attacks.'):localized('發現敵人：','Enemy sighted: ')+target.name;renderTarget();$('sceneActors').innerHTML='<span class="actor heroactor">'+(DATA.classes.find(x=>x.id===state.hero.classId).icon)+'</span><span class="actor enemyactor">'+target.icon+'</span>';}
// R584 P3: optional tactical cues; never change rewards, combat or automation.
// R584 P4: show existing combo windows without changing combat or rewards.
function manualComboCue(t,sequence,at,automatic=false){
 if(automatic||!t||t.hp<=0||t.stun>0||!sequence.length)return '';
 const step=at<=(t.comboUntil||0)?Math.max(0,Math.min(sequence.length-1,t.comboStep||0)):0;
 const id=sequence[step],sk=DATA.skills[id];if(!sk)return '';
 const name=skillDisplayName(id);
 return localized('連擊 ','Combo ')+(step+1)+'/'+sequence.length+' · '+name+(step===sequence.length-1?localized('（終結技 ×1.5）',' (finisher ×1.5)'):'');
}
function manualTacticalCue(t,h,guard,automatic=auto,order=null){
 if(automatic||!t||t.hp<=0||t.stun>0)return '';
 if(t.boss&&t.warning){
  if(guard>0)return localized('防禦已就緒','Guard ready');
  const ready=DATA.classes.some(c=>c.id===h.classId)&&(order||skillOrder(h)).some(id=>{const sk=effectiveSkill(id);return sk?.guard&&h.mp>=sk.cost&&(cooldowns[id]||0)<=0;});
  return ready?localized('可用防禦技能應對蓄力','Guard skill ready for charge'):localized('蓄力中：留意生命與補給','Charge: watch HP and supplies');
 }
 if(t.marked>0)return localized('弱化破綻：傷害 ×1.35','Marked opening: damage ×1.35');
 if(bossBuildTrait(t)&&bossShieldRemaining(t)>0)return localized('護盾尚存：可嘗試攻速流派','Shield up: try a speed build');
 if(fieldSkillDue({...t,turn:t.turn+1}))return localized('強怪即將施技：留意生命','Enemy skill imminent: watch HP');
 return '';
}
function combatStatus(t,h,risk,guard,stats=null,order=null,build=undefined){if(!t)return {text:uiText('hud.safe','安全區域'),danger:false};let a=[];if(t.warning)a.push(uiText('hud.charge','首領蓄力：')+combatEnemySkillLabel(bossPattern(t).name));if(fieldSkillDue({...t,turn:t.turn+1}))a.push(uiText('hud.next','下回合：')+fieldSkillName(fieldSkill(t)));if(t.boss)a.push(uiText('hud.phase','階段 ')+(t.phase||1));const buildText=build===undefined?bossBuildText(t):build;if(buildText)a.push(buildText,regionalCounterText(t,stats||playerStats()));if(regionalFinalSkill(t,true,false))a.push(uiText('hud.finalCharge','終階蓄力：防禦可免除附加狀態'));const shield=bossShieldText(t);if(shield)a.push(shield);if(t.stun>0)a.push(combatMessage('hud.stun','控制 {turns} 回合',{turns:t.stun}));if(t.dot>0)a.push(combatMessage('hud.dot','持續傷害 {turns} 回合',{turns:t.dot}));if(t.marked>0)a.push(combatMessage('hud.marked','弱化 {turns} 回合',{turns:t.marked}));let ps=playerStatusText();if(ps)a.push(uiText('hud.player','角色狀態：')+ps);if(guard>0)a.push(combatMessage('hud.guard','防禦 {turns} 回合',{turns:guard}));a.push(uiText('hud.risk','預估受擊 ')+risk);let cue=manualTacticalCue(t,h,guard,auto,order);if(cue)a.push(cue);let combo=manualComboCue(t,auto?[]:comboSequence(order),Date.now(),auto);if(combo)a.push(combo);let danger=risk>=h.hp;if(danger)a.push(uiText('hud.lethal','致命風險'));return {text:a.join(" · "),danger:danger||!!t.warning}}
function renderCombatStatus(stats,order=null,build=undefined){let el=$("combatStatus");if(!el)return;const text=build===undefined&&target?bossBuildText(target):build;const view=stats||(target&&(!(target.stun>0)||text)?playerStats():null);let x=combatStatus(target,state.hero,expectedEnemyDamage(view),playerGuard,view,order,text);if(el.textContent!==x.text)el.textContent=x.text;el.classList.toggle("danger",x.danger)}
function encounterName(enemy){
 if(!DATA.monsters[enemy.id])return enemy.name;
 const world={boss:['世界首領 · ','World Boss - '],riot:['暴動 · ','Rampaging '],treasure:['藏寶 · ','Treasure ']}[enemy.world];
 const prefix=world?localized(...world):enemy.golden?localized('黃金 ','Golden '):'';
 return prefix+monsterName(enemy.id);
}
function renderTarget(stats,order=null){if(!target)return;const build=bossBuildText(target);setHudText('targetName',encounterName(target));setHudText('targetMeta',rankName(target.rank)+' · Lv.'+target.level+ (target.element?' · '+target.element:'')+(target.huntTier==='master'?' · 精銳':'')+(target.trait?' · '+target.trait:'')+(build?' · '+build:''));setHudText('targetHp',Math.max(0,target.hp)+'/'+target.maxHp);setHudStyle('enemyBar','width',clamp(target.hp/target.maxHp*100,0,100)+'%');setHudText('targetIcon',target.icon);renderCombatStatus(stats,order,build)}
// R584 P16: large workspaces; compact notices remain small.
function modalWorkspace(html,wide){return !!wide||String(html||'').length>1000||(String(html||'').match(/<(?:button|input|select|textarea|details)\b/gi)||[]).length>=3;}
// R584 P17: major features share the inventory's upper central workspace.
const inlineWorkspaceTitles=['冒險總覽','Adventure overview','個人紀錄','Personal records','冒險統計與開發回饋','寶石工坊','遠征夥伴與羈絆','每月終局挑戰','遠征活動','首領專屬狩獵房間','進階養成','物品來源與配方查詢','狩獵掉落管理','稀有裝備回收','帳號共用倉庫','批量存入共用倉庫','每週遠征','遠征路線','套裝搭配試算','裝備配置','混沌工坊','遠征徽記兌換','試煉徽記兌換','Trial token exchange','Trial exchange','材料提煉','Material refining','神秘商店','營地商店 · 遠征補給','祝福／靈魂／生命寶石強化','普通詞綴轉換','鐵匠鋪 · 裝備強化','隨機遠征副本','灰燼遠征公會','Ember Expedition Guild','版本資訊與社群','畫面、效能與存檔設定','狩獵與離線設定','Hunt and offline settings','強敵切磋','Boss sparring'];
function isInlineWorkspace(title,html,wide){const id=workspaceTitleId(title),canonical=id===null?title:workspaceTitleMessages[id][1];return !!state&&inlineWorkspaceTitles.indexOf(canonical)!==-1&&(canonical!=='強敵切磋'||modalWorkspace(html,wide));}
// Desktop feature switches keep the existing top navigation in view; mobile keeps its bottom navigation.
function focusWorkspace(el){if(!el)return;const desktop=typeof window.innerWidth==='number'&&window.innerWidth>760;const center=desktop&&document.querySelector?document.querySelector('.center'):null;if(desktop&&center&&center.contains&&center.contains(el)&&typeof window.scrollTo==='function'){window.scrollTo(0,0);return;}if(!el.scrollIntoView)return;try{el.scrollIntoView({block:'start'});}catch(e){el.scrollIntoView(true);}}
// Scroll only the feature pane for direct links, not the whole page or the top navigation.
function focusFeatureAnchor(el,align){if(!el)return;const pane=el.closest&&el.closest('#detailContent,#modalRoot.inline-workspace-root .modal');if(pane&&pane.getBoundingClientRect&&el.getBoundingClientRect){const a=el.getBoundingClientRect(),b=pane.getBoundingClientRect(),head=pane.querySelector('.modalhead'),inset=head?head.offsetHeight+8:8;let top=pane.scrollTop+a.top-b.top-inset;if(align==='center')top=pane.scrollTop+a.top-b.top-(pane.clientHeight-a.height)/2;pane.scrollTop=Math.max(0,top);return;}if(el.scrollIntoView){try{el.scrollIntoView({block:align||'start'});}catch(e){el.scrollIntoView(true);}}}
let workspaceReturnTop=null;
function placeWorkspace(root,inline){if(!root||!root.classList||!document.body||!document.querySelector)return false;const center=document.querySelector('.center');if(!center)return false;const was=root.classList.contains('inline-workspace-root');if(inline){if(!was)workspaceReturnTop=typeof window.scrollY==='number'?window.scrollY:0;if(root.parentNode!==center)center.insertBefore(root,center.firstChild);root.classList.add('inline-workspace-root');center.classList.add('workspace-open');}else{root.classList.remove('inline-workspace-root');center.classList.remove('workspace-open');if(root.parentNode!==document.body)document.body.appendChild(root);}return was;}
const workspaceTitleAliases=Object.freeze({"冒險總覽":"overview","Adventure overview":"overview","個人紀錄":"records","Personal records":"records","冒險統計與開發回饋":"feedback","Adventure statistics and feedback":"feedback","寶石工坊":"gems","Gem workshop":"gems","遠征夥伴與羈絆":"companions","Companions and bonds":"companions","每月終局挑戰":"finale","Monthly finale":"finale","遠征活動":"events","Expedition activities":"events","首領專屬狩獵房間":"bossRoom","Boss hunting rooms":"bossRoom","進階養成":"progression","Advanced growth":"progression","物品來源與配方查詢":"sources","Item sources and recipes":"sources","狩獵掉落管理":"huntPolicy","Hunt loot management":"huntPolicy","稀有裝備回收":"rareRecycle","Rare gear recycling":"rareRecycle","帳號共用倉庫":"warehouse","Shared account warehouse":"warehouse","批量存入共用倉庫":"deposit","Bulk shared warehouse deposit":"deposit","每週遠征":"weekly","Weekly expedition":"weekly","遠征路線":"route","Expedition route":"route","套裝搭配試算":"sets","Set planner":"sets","裝備配置":"loadout","Gear loadouts":"loadout","混沌工坊":"chaos","Chaos workshop":"chaos","遠征徽記兌換":"tokens","Expedition token exchange":"tokens","試煉徽記兌換":"trial","Trial token exchange":"trial","材料提煉":"refining","Material refining":"refining","神秘商店":"mystery","Mystery shop":"mystery","營地商店 · 遠征補給":"shop","Camp shop · Expedition supplies":"shop","祝福／靈魂／生命寶石強化":"jewels","Blessing / Soul / Life jewel enhancement":"jewels","普通詞綴轉換":"affix","Normal affix conversion":"affix","鐵匠鋪 · 裝備強化":"forge","Blacksmith · Gear enhancement":"forge","隨機遠征副本":"dungeon","Random Expedition Dungeon":"dungeon","灰燼遠征公會":"guild","Ember Expedition Guild":"guild","版本資訊與社群":"release","Version and community":"release","畫面、效能與存檔設定":"settings","Display, performance and save settings":"settings","狩獵與離線設定":"offline","Hunt and offline settings":"offline","強敵切磋":"spar","Boss sparring":"spar","分享裝備":"gearShare","Share gear":"gearShare","分享角色戰績":"characterShare","Share character records":"characterShare","建立遠征者":"create","Create adventurer":"create","每日登入獎勵":"daily","Daily login rewards":"daily","活動序號":"code","Event code":"code","裝備刊登":"listing","Gear listing":"listing","贈送碼":"gift","Gift code":"gift","輪迴確認":"rebirth","Confirm rebirth":"rebirth","臨時保留區":"reserve","Temporary reserve":"reserve","詞綴比較":"compare","Compare affixes":"compare","推薦設定":"recommend","Recommendations":"recommend","Trial exchange":"trial","Trial badge exchange":"trial","Expedition Companions & Bonds":"companions","Advanced Progression":"progression"});
const workspaceTitleMessages=Object.freeze({"overview":["workspace.title.overview","冒險總覽"],"records":["workspace.title.records","個人紀錄"],"feedback":["workspace.title.feedback","冒險統計與開發回饋"],"gems":["gem.title","寶石工坊"],"companions":["growth.workspace.companions","遠征夥伴與羈絆"],"finale":["workspace.title.finale","每月終局挑戰"],"events":["workspace.title.events","遠征活動"],"bossRoom":["workspace.title.bossRoom","首領專屬狩獵房間"],"progression":["growth.workspace.progression","進階養成"],"sources":["workspace.title.sources","物品來源與配方查詢"],"huntPolicy":["workspace.title.huntPolicy","狩獵掉落管理"],"rareRecycle":["workspace.title.rareRecycle","稀有裝備回收"],"warehouse":["workspace.title.warehouse","帳號共用倉庫"],"deposit":["workspace.title.deposit","批量存入共用倉庫"],"weekly":["workspace.title.weekly","每週遠征"],"route":["workspace.title.route","遠征路線"],"sets":["workspace.title.sets","套裝搭配試算"],"loadout":["workspace.title.loadout","裝備配置"],"chaos":["workspace.title.chaos","混沌工坊"],"tokens":["workspace.title.tokens","遠征徽記兌換"],"trial":["quality.r302.18","試煉徽記兌換"],"refining":["quality.r309.18","材料提煉"],"mystery":["workspace.title.mystery","神秘商店"],"shop":["workspace.title.shop","營地商店 · 遠征補給"],"jewels":["workspace.title.jewels","祝福／靈魂／生命寶石強化"],"affix":["workspace.title.affix","普通詞綴轉換"],"forge":["workspace.title.forge","鐵匠鋪 · 裝備強化"],"dungeon":["workspace.title.dungeon","隨機遠征副本"],"guild":["workspace.title.guild","灰燼遠征公會"],"release":["workspace.title.release","版本資訊與社群"],"settings":["workspace.title.settings","畫面、效能與存檔設定"],"offline":["display.offlineSettingsModal.1","狩獵與離線設定"],"spar":["workspace.title.spar","強敵切磋"],"gearShare":["workspace.title.gearShare","分享裝備"],"characterShare":["workspace.title.characterShare","分享角色戰績"],"create":["workspace.title.create","建立遠征者"],"daily":["workspace.title.daily","每日登入獎勵"],"code":["workspace.title.code","活動序號"],"listing":["workspace.title.listing","裝備刊登"],"gift":["workspace.title.gift","贈送碼"],"rebirth":["workspace.title.rebirth","輪迴確認"],"reserve":["workspace.title.reserve","臨時保留區"],"compare":["workspace.title.compare","詞綴比較"],"recommend":["workspace.title.recommend","推薦設定"]});
function workspaceTitleId(title){return Object.prototype.hasOwnProperty.call(workspaceTitleAliases,title)?workspaceTitleAliases[title]:null;}
function workspaceIdentity(title){const id=workspaceTitleId(title);return id===null?title:"workspace:"+id;}
function workspaceDisplayTitle(title){const id=workspaceTitleId(title);if(id===null)return title;const entry=workspaceTitleMessages[id];return uiText(entry[0],title);}
function showModal(title,html,wide){const displayTitle=workspaceDisplayTitle(title),identity=workspaceIdentity(title);let root=$('modalRoot'),previous=root.querySelector('.modal'),oldTitle=previous?.getAttribute?.('data-workspace-key')||workspaceIdentity(previous?.querySelector('.modalhead h2')?.textContent),oldTop=previous?.scrollTop||0, same=oldTitle===identity, controls=same&&previous.querySelectorAll?Array.from(previous.querySelectorAll('input[type="number"],select')).map(e=>({key:e.id||e.getAttribute('data-chaos-qty'),byId:!!e.id,value:e.value})).filter(e=>e.key):[], expanded=same&&previous.querySelectorAll?Array.from(previous.querySelectorAll('details')).map(e=>e.open):[],inline=isInlineWorkspace(title,html,wide),wasInline=placeWorkspace(root,inline);root.innerHTML='<div class="modalback" id="modalBack"><div class="modal '+(modalWorkspace(html,wide)||inline?'workspace-modal':'compact-modal')+'" '+(inline?'role="region"':'role="dialog" aria-modal="true"')+'><div class="modalhead"><h2>'+displayTitle+'</h2><button class="modalclose" id="modalClose">✕</button></div>'+html+'</div></div>';let next=root.querySelector('.modal');if(next&&next.setAttribute){next.setAttribute('data-workspace-key',identity);next.setAttribute('aria-label',String(displayTitle).replace(/<[^>]*>/g,''));}if(next&&same&&next.querySelectorAll){next.querySelectorAll('details').forEach((e,i)=>{if(i<expanded.length)e.open=expanded[i]});next.querySelectorAll('input[type="number"],select').forEach(e=>{let key=e.id||e.getAttribute('data-chaos-qty'),saved=controls.find(c=>c.key===key&&c.byId===!!e.id);if(saved)e.value=saved.value})}if(next)next.scrollTop=detailRefreshTop(oldTitle,identity,oldTop);$('modalClose').onclick=closeModal;$('modalBack').onclick=e=>{if(!inline&&e.target.id==='modalBack')closeModal()};if(inline&&(!same||!wasInline))focusWorkspace(root);refreshReminders()}
let offlineStartupNotice=false, compensationStartupNotice=false;
function closeModal(restorePosition){const root=$('modalRoot'),wasInline=placeWorkspace(root,false),top=workspaceReturnTop;root.innerHTML='';workspaceReturnTop=null;if(restorePosition!==false&&wasInline&&top!==null&&typeof window.scrollTo==='function')window.scrollTo(0,top);if(offlineStartupNotice){offlineStartupNotice=false;startupRewards()}else if(compensationStartupNotice){compensationStartupNotice=false;const account=accountRewardGuard();if(account&&(!account.dailyReward||dailyRewardDay()>account.dailyReward.day))openDailyReward();else maybeRecommendStartup()}else maybeRecommendStartup()}
function offlineSummaryRows(r){
 const time=seconds=>localized(Math.floor(seconds/3600)+' 小時 '+Math.floor(seconds/60)%60+' 分 '+seconds%60+' 秒',Math.floor(seconds/3600)+' h '+Math.floor(seconds/60)%60+' m '+seconds%60+' s');
 const rows=[
  ['離線時間','Time away',r.huntingSeconds===undefined?localized(Math.floor(Number(r.totalMinutes??r.minutes)/60)+' 小時 '+Number(r.totalMinutes??r.minutes)%60+' 分',time(Number(r.totalMinutes??r.minutes)*60)):time(r.totalSeconds??Number(r.totalMinutes??r.minutes)*60)],
  ['計算時間','Settlement window',r.elapsedSeconds===undefined?localized(r.minutes+' 分鐘',r.minutes+' min'):time(r.elapsedSeconds)],
  ['地圖','Region',r.mapId?regionName(maps.find(m=>m.id===r.mapId)||{name:r.map,id:r.mapId}):r.map],
  ['時間效率','Time efficiency',Math.round((r.efficiency??.4)*100)+'%'],
  ['擊殺','Kills',Number(r.kills)],['經驗','XP',Number(r.exp)],['金幣','Gold',Number(r.gold)]
 ];
 if(r.huntingSeconds!==undefined)rows.push(['實際狩獵時間','Hunting time',time(r.huntingSeconds)],['休整時間','Rest time',time(r.restSeconds)],['死亡次數','Deaths',r.deaths]);
 if(r.avoided>0)rows.push(['避開高風險遭遇','Risky encounters avoided',r.avoided],['搜尋耗時（無收益）','Search time (no rewards)',time(r.avoidSeconds||0)]);
 if(r.potions!==undefined)rows.push(['生命藥水','Health potions',r.potions.healthPotion||0],['藥草','Herbs',r.potions.herb||0],['結算生命','Final HP',r.hp]);
 if(r.skillCasts!==undefined)rows.push(['估算攻擊技能','Estimated attack skills',r.skillCasts],['消耗魔力','Mana spent',r.manaSpent],['魔力藥水','Mana potions',r.potions?.manaPotion||0],['結算魔力','Final MP',r.finalMp]);
 if(r.leechHealed!==undefined)rows.push(['估算吸血恢復','Estimated life leech',r.leechHealed]);
 if(r.healCasts!==undefined)rows.push(['估算治療技能','Estimated healing skills',r.healCasts],['技能恢復生命','Skill healing',r.skillHealed]);
 if(r.events&&Object.values(r.events).some(Boolean))rows.push(
  ['世界首領','World bosses',r.events.boss],['魔物暴動','Rampages',r.events.riot],
  ['藏寶魔物','Treasure encounters',r.events.treasure],['黃金魔物','Golden monsters',r.events.golden]
 );
 if(r.lootKills!==undefined)rows.push(['掉落計算擊殺','Loot rolls',r.lootKills+' / '+r.kills],['保留裝備（含待補領）','Gear kept (incl. pending)',r.gear],['新增材料（含分解）','Materials (incl. salvage)',r.materials],['自動出售','Auto-sold',r.sold],['出售金幣','Sale gold',r.saleGold],['自動分解','Auto-salvaged',r.dismantled],['略過裝備','Gear skipped',r.skipped],['新增待補領','Added to pending',r.pending]);
 return infoFields(rows.map(([zh,en,value])=>[localized(zh,en),value]));
}
function offlineRiskExplanation(report){
 if(report.pause!=='risk')return '';
 const d=report.riskDetail;
 const advice=localized('可降低野外難度、換到較安全的地圖，或在狩獵設定啟用冒險狩獵（可能死亡）。','Lower field difficulty, choose a safer region, or enable adventure hunting in settings (death is possible).');
 if(!d||!['noSafe','noHp','encounter','supplies'].includes(d.kind))return '<p class="muted">'+advice+'</p>';
 const reason=d.kind==='noSafe'?localized('沒有符合安全門檻的普通魔物。','No ordinary encounter met the safety threshold.'):d.kind==='noHp'?localized('角色生命不足，無法繼續。','The hero has no remaining HP.'):d.kind==='supplies'?localized('滿血及可用補給仍不足以安全完成遭遇。','Full HP and available supplies could not safely complete the encounter.'):localized('遇到超出安全預算的魔物。','An encounter exceeded the safety budget.');
 const fields=[];
 if(typeof d.monster==='string'&&DATA.monsters[d.monster])fields.push([localized(d.kind==='noSafe'?'最低風險魔物':'遭遇魔物',d.kind==='noSafe'?'Lowest-risk monster':'Encounter'),monsterName(d.monster)]);
 const variant={boss:localized('首領／世界首領','Boss / world boss'),riot:localized('魔物暴動','Rampage'),treasure:localized('藏寶魔物','Treasure encounter'),golden:localized('黃金魔物','Golden monster'),trait:localized('特殊詞綴魔物','Trait monster')};
 if(Object.prototype.hasOwnProperty.call(variant,d.variant))fields.push([localized('遭遇類型','Encounter type'),variant[d.variant]]);
 if(d.kind!=='noHp'&&Number.isFinite(d.damage)&&Number.isFinite(d.limit))fields.push([localized('預估承傷 / 安全預算','Estimated damage / safety budget'),Math.round(d.damage)+' / '+Math.round(d.limit)]);
 if(Number.isFinite(d.maxHp))fields.push([localized('當時最大生命','Maximum HP at pause'),Math.round(d.maxHp)]);
 return '<p class="notice">'+reason+'</p>'+infoFields(fields)+'<p class="muted">'+advice+'</p>';
}
function openOfflineSummary(startup=false){
 const report=state.offlineSummary;
 if(!report)return;
 offlineStartupNotice=startup;
 const legacyReasons={
  '冒險狩獵死亡，已返回營地。':'Died during adventure hunting and returned to camp.',
  '補給不足，已停止狩獵。':'Hunting stopped after running out of supplies.',
  '沒有符合安全條件的怪物。':'No encounters met the safety threshold.',
  '時間不足以完成擊殺。':'Remaining time was too short to finish an encounter.'
 };
 const reason=report.pause?offlinePauseText(report.pause):localized(report.reason,legacyReasons[report.reason]||report.reason);
 showModal(report.background?localized('背景狩獵結算','Background hunt summary'):localized('離線狩獵結算','Offline hunt summary'),
 offlineSummaryRows(report)+(report.skillCasts!==undefined?'<p class="muted">'+(report.rules==='r584-preview46'?localized('安全補算可避開新出現的高風險特殊魔物，扣除搜尋時間且無獎勵。沒有安全普通魔物、既有危險戰鬥及補給不足仍可暫停。','Safe settlement may avoid fresh risky special encounters, spending search time without rewards. No safe ordinary monster, dangerous existing combat or insufficient supplies may still pause hunting.'):report.rules==='r584-preview44'?localized('普通魔物依估算戰鬥回合判定風險，特殊遭遇保留較嚴格預算。攻擊、吸血、治療與共用 3 秒補給冷卻沿用原規則。','Ordinary encounters use estimated combat turns for risk; special encounters keep a stricter budget. Existing attack, leech, healing and shared 3-second supply cooldown rules remain.'):report.rules==='r584-preview41'?localized('一般遭遇最多估算一次攻擊或治療技能；普通魔物成功擊殺後估算少量吸血及治療，不折減安全預算。生命與魔力補給共用 3 秒冷卻；安全預算仍含週期技能。','At most one estimated attack or healing skill; ordinary kills grant conservative life leech and healing without reducing the safety budget. HP and MP supplies share a 3-second cooldown; the safety budget still includes periodic attacks.'):report.rules==='r584-preview40'?localized('一般遭遇最多估算一次攻擊技能；普通魔物成功擊殺後估算少量吸血，不折減安全預算。生命與魔力補給共用 3 秒冷卻；安全預算仍含週期技能。','At most one estimated attack skill; ordinary kills grant conservative life leech without reducing the safety budget. HP and MP supplies share a 3-second cooldown; the safety budget still includes periodic attacks.'):report.rules==='r584-preview39'?localized('一般遭遇最多估算一次攻擊技能；承傷按估算回合分配，生命與魔力補給共用 3 秒冷卻，安全預算仍含週期技能。','At most one estimated attack skill; damage is budgeted by estimated turn. HP and MP supplies share a 3-second cooldown; the safety budget still includes periodic attacks.'):report.rules==='r584-preview38'?localized('一般遭遇最多估算一次攻擊技能；承傷含防禦、元素減傷及週期技能，技能不折減安全預算。','At most one estimated attack skill per ordinary encounter; the damage budget includes defense, elemental reduction and periodic attacks. Skill credit does not reduce it.'):localized('一般遭遇最多估算一次攻擊技能；不降低安全傷害估算，不含完整技能效果。','At most one estimated attack skill per ordinary encounter; safety damage is unchanged and full skill effects are not simulated.'))+'</p>':'')+(reason?'<p>'+escapeLog(reason)+'</p>':'')+offlineRiskExplanation(report)+
 '<p class="notice">'+localized('收益已入帳，補給已扣除。','Rewards credited and supplies deducted.')+'</p>'+
 '<div class="service-actions"><button id="offlineConfirm">'+localized('確認','Confirm')+'</button>'+
 (report.pause==='risk'?'<button id="offlineRiskSettings">'+localized('狩獵設定','Hunt settings')+'</button>':'')+
 (startup&&expeditionReturnDays>=14?'<button id="offlineJournalOpen">'+localized('查看接續目標','View expedition goals')+'</button>':'')+'</div>');
 $('offlineConfirm').onclick=closeModal;
 if($('offlineRiskSettings'))$('offlineRiskSettings').onclick=()=>offlineSettingsModal(()=>openOfflineSummary(startup));
 if($('offlineJournalOpen'))$('offlineJournalOpen').onclick=()=>openExpeditionJournal();
}


// P70: fungible quest rewards can share stacks; equipment/protection rules remain unchanged.
function unifiedStack(id){return id==='goldenBox'||id==='survivorBadge'||id==='trialSeal'||['material','gem'].includes(DATA.items[id]?.type)||isPotion(id)}
function stackMatch(a,b){return a.item===b.item&&!a.locked&&!a.favorite&&!b.locked&&!b.favorite&&(unifiedStack(a.item)||originKey(a.origin)===originKey(b.origin))}
function mergeMaterialStacks(list){let groups=new Map(),out=[];for(let e of list){if(!unifiedStack(e.item)||e.locked||e.favorite){out.push(e);continue}let key=e.item+":"+pendingExpiryBucket(e),qty=e.qty,last=groups.get(key);if(last){let n=Math.min(qty,stackLimit(e.item)-last.qty);last.qty+=n;qty-=n}let first=true;while(qty>0){let n=Math.min(qty,stackLimit(e.item));let row={...e,uid:first?e.uid:uid(),qty:n};out.push(row);groups.set(key,row);qty-=n;first=false}}return out}
function trialRewardRows(storage,clock=Date.now()){let day=dailyRewardDay(clock),r=JSON.parse(storage.getItem('ember_survivors_daily_reward_v1')||'{}');if(!r||typeof r!=='object'||Array.isArray(r))return [];return Object.entries(r).filter(([k,v])=>/^\d+$/.test(k)&&Number(k)>=day-29&&Number(k)<=day&&v&&['normal','hard','hell'].includes(v.difficulty)&&typeof v.boss==='boolean').map(([k,v])=>({day:Number(k),gold:{normal:500,hard:1000,hell:1500}[v.difficulty],iron:{normal:10,hard:20,hell:30}[v.difficulty],boss:v.boss})).sort((a,b)=>a.day-b.day);}
const trialMilestoneRewards={'difficulty:normal':1,'difficulty:hard':2,'difficulty:hell':3,'role:knight':1,'role:mage':1,'role:archer':1,allRoles:5};
function otherTrialClaims(key){const account=accountRewardGuard();return account?new Set(account[key]||[]):null;}
// Trial claims commit the receipt only after every reward in the batch is delivered.
function commitTrialClaims(work,message){
 const before=JSON.parse(JSON.stringify(state));
 let n=0,saved=false;
 try{n=work();if(!n)return 0;saved=saveGame(false);}catch(e){}
 if(!saved){restoreStateSnapshot(before);return -1;}
 addLog(message(n),'good');return n;
}
function claimTrialMilestones(){
 if(!state||!mainWritable||checkExternalSave())return 0;
 const other=otherTrialClaims('trialMilestones');if(!other)return 0;
 let r;try{r=JSON.parse(localStorage.getItem('ember_survivors_milestones_v1')||'{}')}catch(e){return 0}
 if(!r||typeof r!=='object'||Array.isArray(r))return 0;
 const claimed=state.trialMilestones||[],keys=Object.keys(trialMilestoneRewards).filter(k=>r[k]===true&&!claimed.includes(k)&&!other.has(k));
 if(!keys.length)return 0;
 return Math.max(0,commitTrialClaims(()=>{for(const k of keys)if(!grantLoginReward('chaosCrystal',trialMilestoneRewards[k],'怪物潮首次挑戰'))throw Error('reward delivery');state.trialMilestones=[...claimed,...keys];return keys.length;},n=>'怪物潮：已領取 '+n+' 項首次挑戰獎勵。'));
}
function claimRotationBatch(){
 if(!state||!mainWritable||checkExternalSave())return -1;
 const other=otherTrialClaims('trialRotationDays');if(!other)return -1;
 let r;try{r=JSON.parse(localStorage.getItem('ember_survivors_rotation_v1')||'{}')}catch(e){return 0}
 if(!r||typeof r!=='object'||Array.isArray(r))return 0;
 const day=dailyRewardDay(),claimed=(state.trialRotationDays||[]).filter(d=>d>=day-29),days=[];
 for(let d=day-29;d<=day;d++)if(r[d]===true&&!claimed.includes(d)&&!other.has(d))days.push(d);
 if(!days.length)return 0;
 return commitTrialClaims(()=>{for(const d of days)if(!grantLoginReward('survivorBadge',1,'怪物潮輪替'))throw Error('reward delivery');state.trialRotationDays=[...claimed,...days];return days.length;},n=>'怪物潮：已領取 '+n+' 枚試煉徽記。');
}
function claimRotation(){return Math.max(0,claimRotationBatch())}
function claimTrialRewards(){
 if(!state||!mainWritable||checkExternalSave())return 0;
 const other=otherTrialClaims('trialRewardDays');if(!other)return 0;
 if(claimRotationBatch()<0)return 0;
 let rows;try{rows=trialRewardRows(localStorage)}catch(e){return 0}
 const claimed=state.trialRewardDays||[],eligible=rows.filter(r=>!other.has(r.day)&&!claimed.includes(r.day));
 if(!eligible.length)return 0;
 return Math.max(0,commitTrialClaims(()=>{let days=[];for(const r of eligible){if(state.hero.gold>Number.MAX_SAFE_INTEGER-r.gold)continue;goldChange(r.gold,'survivorsReward');if(!grantLoginReward('ironOre',r.iron,'怪物潮試煉')||(r.boss&&!grantLoginReward('chaosCrystal',1,'怪物潮試煉')))throw Error('reward delivery');days.push(r.day);usageAdd('survivorsReward');}if(days.length)state.trialRewardDays=[...claimed,...days].filter(d=>d>=dailyRewardDay()-29);return days.length;},n=>'怪物潮試煉：已領取 '+n+' 日獎勵。'));
}
function syncTrialRewards(){if(!mainWritable||!state||checkExternalSave())return 0;return claimTrialRewards()+claimTrialMilestones();}
function startGame(offlineNotice=false){recordLoginDay();recommendationStartupShown=false;selectedGear.clear();if(!state){showCharacterCreation();return}migrateUsage(state);initEconomy(state);state.inventory=mergeMaterialStacks(state.inventory);state.warehouse=mergeMaterialStacks(state.warehouse||[]);state.pendingLoot=mergeMaterialStacks(state.pendingLoot||[]);loadSettings();pendingExpiryCheck(now(),true);claimTrialRewards();claimTrialMilestones();if((state.huntRest>0&&offlinePolicy().enabled)||(offlineNotice&&state.offlineSummary?.resumeHunt))auto=true;renderAll();spawnMonster();addLog(uiText('combat.msg.start','遠征開始。願餘燼指引你的道路。'),'good');startLoops();if(offlineNotice)openOfflineSummary(true);else startupRewards()}
function showCharacterCreation(){let html='<p class="muted">'+escapeLog(uiText('class.ui.creationIntro','選擇你的初始職業。六種職業皆可於 Lv.20 完成轉職任務。'))+'</p><div class="classcards">'+DATA.classes.filter(c=>!c.parent).map(c=>'<div class="classcard '+(selectedClass===c.id?'selected':'')+'" data-class="'+c.id+'"><b>'+c.icon+' '+escapeLog(classDisplayName(c))+'</b><small>'+escapeLog(classDisplayRole(c))+'<br>'+escapeLog(classDisplayDescription(c))+'</small></div>').join('')+'</div><div style="margin-top:12px"><label class="fieldlabel">角色名稱</label><input id="newName" maxlength="32" aria-label="角色名稱，最多16字" value="灰燼旅人" style="width:100%;background:#100f13;color:#eee;border:1px solid #59483b;padding:9px"></div><div class="modalactions"><button class="goldbtn" id="createHero">踏上遠征</button><button id="createImport">匯入存檔 / Import save</button><input id="createImportFile" type="file" accept=".json,application/json" hidden></div>';showModal('建立遠征者',html,true);$('modalClose').hidden=true;$('modalBack').onclick=null;document.querySelectorAll('[data-class]').forEach(el=>el.onclick=()=>{selectedClass=el.dataset.class;document.querySelectorAll('[data-class]').forEach(x=>x.classList.toggle('selected',x===el))});$('createImport').onclick=()=>$('createImportFile').click();$('createImportFile').onchange=e=>{const f=e.target.files[0];e.target.value='';importEmptyAccount(f)};$('createHero').onclick=()=>{let n=$('newName').value.trim()||'灰燼旅人';if(!validHeroName(n)){alert('角色名稱須為 1–16 字，不可含控制字元或尖括號。');return}state=newState(selectedClass,n);recalc();closeModal();startGame();saveGame()}}
// P128: foreground-only bounded counters; fast downgrade, slow and backed-off upgrade.
let adaptiveTier=0,adaptiveSamples=0,adaptiveElapsed=0,adaptiveSlow=0,adaptiveActiveSamples=0,adaptiveBadWindows=0,adaptiveGoodWindows=0,adaptiveRecoveryWindows=12,adaptiveBase=null,adaptiveView=null;
function resetAdaptiveWindow(){adaptiveSamples=adaptiveElapsed=adaptiveSlow=adaptiveActiveSamples=adaptiveBadWindows=adaptiveGoodWindows=0;}
function resetAdaptiveVisuals(){adaptiveTier=0;adaptiveRecoveryWindows=12;adaptiveBase=adaptiveView=null;resetAdaptiveWindow();}
function effectiveVisualSettings(){
 if(!adaptiveTier||settings.autoEffects===false||settings.visualOff===true||settings.ultraLow===true)return settings;
 if(adaptiveBase!==settings||!adaptiveView){adaptiveBase=settings;adaptiveView=adaptiveTier===-1?{...settings,effects:'high',render:'high'}:{...settings,effects:'low',render:'low',weather:false,amount:Math.min(settings.amount,5),motionFx:false,ultraLow:adaptiveTier===2};}
 return adaptiveView;
}
function observeAdaptiveFrame(ms){
 if(!state||document.hidden||settings.autoEffects===false||settings.visualOff===true||settings.ultraLow===true)return;
 // Long discontinuities are not reliable load samples (sleep, tab switch, debugger).
 if(!Number.isFinite(ms)||ms<=0||ms>1000){resetAdaptiveWindow();return;}
 adaptiveSamples++;adaptiveElapsed+=ms;if(ms>50)adaptiveSlow++;if(!state.inCamp&&(auto||!!target))adaptiveActiveSamples++;else adaptiveGoodWindows=0;
 if(adaptiveElapsed<5000)return;
 const mean=adaptiveElapsed/adaptiveSamples,slow=adaptiveSlow/adaptiveSamples;
 const poor=adaptiveSamples>=10&&(mean>45||slow>=.25);
 // Only raise quality after sustained foreground field activity, not a quiet camp.
 const good=adaptiveSamples>=10&&mean<=25&&slow<=.02&&adaptiveActiveSamples===adaptiveSamples;
 adaptiveBadWindows=poor?Math.min(2,adaptiveBadWindows+1):0;
 adaptiveGoodWindows=good?Math.min(48,adaptiveGoodWindows+1):0;
 adaptiveSamples=adaptiveElapsed=adaptiveSlow=adaptiveActiveSamples=0;
 let next=adaptiveTier;
 if(adaptiveBadWindows>=2&&adaptiveTier<2){next++;adaptiveRecoveryWindows=Math.min(48,adaptiveRecoveryWindows*2);}
 else if(adaptiveGoodWindows>=adaptiveRecoveryWindows&&adaptiveTier>-1){
  if(adaptiveTier!==0||(settings.effects!=='high'||settings.render!=='high')&&settings.amount>0)next--;
 }
 if(next===adaptiveTier)return;
 adaptiveTier=next;adaptiveBase=adaptiveView=null;resetAdaptiveWindow();
 // Never alter gameplay, checkpoint scheduling, user intensity, FPS cap or manual switches.
 if(renderTimer!==null)scheduleRender();
 const status=$('adaptiveEffectsStatus');if(status)status.textContent=adaptiveEffectsLabel();
}
function adaptiveEffectsLabel(){return settings.autoEffects===false?localized('已關閉','Off'):settings.visualOff===true||settings.ultraLow===true?localized('手動最低負載優先','Manual low-load priority'):adaptiveTier===2?localized('極低負載','Minimum'):adaptiveTier===1?localized('低特效','Low effects'):adaptiveTier===-1||settings.effects==='high'&&settings.render==='high'?localized('高特效','High effects'):localized('原設定（監測中）','Original settings (monitoring)');}
function panelInterval(mode,ultra=false){return ultra?2000:mode==='low'?1000:mode==='high'?250:500}
// P129: automatic quality may reduce panel work, but never increase its baseline cadence.
function effectivePanelInterval(opts=effectiveVisualSettings()){return Math.max(panelInterval(settings.render,settings.ultraLow),panelInterval(opts.render,opts.ultraLow))}
// P133: idle foreground panels need at most one periodic refresh per second.
function scheduledPanelInterval(opts=effectiveVisualSettings()){const idle=state&&(state.inCamp||(!auto&&!target));return Math.max(effectivePanelInterval(opts),idle?1000:0)}
let lastPanelRender=0,syncPerfFrames=()=>{};
function startLoops(){if(gameTimer)clearInterval(gameTimer);gameTimer=setInterval(()=>{pendingExpiryCheck();logicTick();checkpointChanged();syncPerfFrames();if(state&&!document.hidden&&now()-lastPanelRender>=scheduledPanelInterval()){lastPanelRender=now();const started=perfClock();renderAll();recordDisplayCost('panel',started)}},250);syncPerfFrames();scheduleRender()}
function visualInterval(opts,inCamp,running,hidden){return hidden||opts.ultraLow||opts.visualOff===true?1000:1000/clamp(Math.min(inCamp&&!running?5:30,opts.render==='low'?15:opts.render==='medium'?30:120,Number(opts.fps)||60),1,120)}
// P126: no visual timer while hidden; independent logic/checkpoint interval stays active.
function scheduleRender(){if(renderTimer!==null)clearTimeout(renderTimer);renderTimer=null;if(document.hidden)return;renderTimer=setTimeout(()=>{renderTimer=null;if(state&&!document.hidden)updateVisuals();scheduleRender()},scheduledVisualInterval())}
// P131: cap idle polling; a resumed encounter is observed within 250 ms.
function scheduledVisualInterval(opts=effectiveVisualSettings()){const idle=state&&(state.inCamp||(!auto&&!target));return Math.max(visualInterval(opts,state&&state.inCamp,auto,document.hidden),idle?250:0)}
let lastTimedSave=now(),lastPotion=0;
function masterTrialPattern(t,p){return t.masterChallenge?{...p,name:t.phase>=2?"破甲裁決":"試煉重擊",period:Math.max(3,p.period-1),mult:p.mult*(t.phase>=2?1.1:1)}:p}
function bossPattern(t){if(t.endlessBoss)return {name:'魔潮重擊',mult:2,period:t.phase===2?3:4};if(t.world==='boss')return {name:'裂地重擊',mult:2.6,period:t.phase===2?3:4};let p=({ancientGuardian:{name:'岩石震擊',mult:2.1,period:4},elderTreant:{name:'荊棘連擊',mult:1.8,period:3},glacierWyrm:{name:'冰霜吐息',mult:2.3,period:5},cryptLord:{name:'亡魂衝擊',mult:2.2,period:4},astralSentinel:{name:'星界脈衝',mult:1.9,period:3},sandColossus:{name:'黃沙崩擊',mult:2.5,period:5},basaltMarshal:{name:localized('崩岩碎甲','Armorfall'),mult:2.1,period:4},
tempestKnight:{name:localized('雷脊突進','Thunder Charge'),mult:2.05,period:4},
eclipseOracle:{name:localized('蝕星射線','Eclipse Ray'),mult:2.25,period:5},
gateArbiter:{name:localized('霜誓封鎖','Frostbound Seal'),mult:2.3,period:5},
divineGuardian:{name:localized('終焉裁決','Final Judgment'),mult:2.55,period:5}})[t.id]||{name:'重擊',mult:2.1,period:4};return masterTrialPattern(t,t.phase===3?{...p,mult:p.mult*1.15,period:Math.max(3,p.period-2)}:t.phase===2?{...p,period:Math.max(3,p.period-1)}:p)}
const fieldSkills={
 basaltGuard:['破陣斬',1.48,4,'armorBreak'],forgeBrute:['鑄火',1.52,4,'burn'],
 stormHerald:['雷鳴束縛',1.55,4,'slow'],thunderIdol:['擾亂雷擊',1.56,4,'weaken'],
 voidHound:['影咬',1.6,4,'weaken'],starMirror:['星輝灼擊',1.64,4,'burn'],
 frostVotary:['霜誓束縛',1.68,4,'freeze'],lumenWarden:['逐光破甲',1.72,4,'armorBreak'],sanctumWatcher:['聖印破甲',1.7,4,'armorBreak'],sanctumHunter:['星輝束縛',1.74,4,'slow'],sanctumJudge:['裁決烈焰',1.8,4,'burn'],sanctumWarden:['永恆封鎖',1.86,4,'freeze'],wolf:['撕咬',1.35,3,'weaken'],forestStalker:['伏擊',1.5,3,'armorBreak'],frostBat:['冰翼突襲',1.3,3,'slow'],cryptMage:['亡語咒擊',1.5,3,'weaken'],voidArcher:['虛空箭',1.5,3,'armorBreak'],sandCrawler:['沙下突襲',1.35,3,'slow'],ashKnight:['灰燼斬',1.65,3,'burn'],venomDryad:['毒藤猛擊',1.65,3,'poison'],frostKnight:['冰刃斬',1.65,3,'freeze'],abyssGuard:['深淵重擊',1.7,3,'armorBreak'],fallenAngel:['墮天之刃',1.65,3,'weaken'],towerWarden:['星能衝擊',1.7,3,'slow'],sunCultist:['烈陽爆發',1.75,3,'burn']};
function fieldSkillName(skill){
 return localized(skill[0],({armorBreak:'Armor break',weaken:'Weaken',slow:'Slow',burn:'Burn',freeze:'Freeze',poison:'Poison'})[skill[3]]||skill[0]);
}
function fieldSkill(t){return !t.boss&&!t.world&&!t.golden&&fieldSkills[t.id]||null}
function fieldSkillDue(t){let p=t.endlessMechanic==='armorBreak'?['破甲打擊',1,3,'armorBreak']:fieldSkill(t);return p&&t.turn>0&&t.turn%p[2]===0?p:null}
function enemyAttackMultiplier(t){let p=fieldSkillDue(t);return t.warning?bossChargeMultiplier(t):p?p[1]:1}
function bossChargeMultiplier(t){return bossPattern(t).mult}
// P35: the actual battle and the read-only hunt estimate share the same damage floor.
function incomingDamageBase(atk,def,rank,boss=false,abyss=false){return Math.max(atk-def*.45,atk*(abyss?.35:boss?.25:rank==='精英'?.18:rank==='強力'?.08:0));}
function incomingDamage(t,s,guard,elementLevel){return Math.max(1,Math.round(incomingDamageBase(t.atk*enemyAttackMultiplier(t),s.def,t.rank,t.boss,t.abyss)*(guard?.48:1)*(t.element?1-elementLevel*.02:1)*bossBuildDefense(t,s)*fieldWeather(t.element).risk))}
function statusTickDamage(k,h){return Math.max(1,Math.round(h.maxHp*(k==='poison'?.025:.02)))}
function expectedEnemyDamage(stats){if(!target)return 0;let h=state.hero,dot=['poison','burn'].reduce((n,k)=>n+(playerStatus[k]>0?statusTickDamage(k,h):0),0);dot=Math.min(Math.max(0,h.hp-1),dot);if(target.stun>0)return dot;return dot+incomingDamage({...target,turn:target.turn+1},stats||playerStats(),playerGuard>0,h.elementLevel||0)}
function usablePotion(e,id){return e.item===id&&e.qty>0&&!e.locked&&!e.favorite}
function usablePotionCount(id){return state.inventory.reduce((n,e)=>n+(usablePotion(e,id)?e.qty:0),0)}
function potionPriority(h,bag){let has=id=>bag.some(e=>usablePotion(e,id));if(h.hp<h.maxHp*.65&&has('healthPotion'))return 'healthPotion';if(h.hp<h.maxHp*.25&&has('herb'))return 'herb';if(h.mp<h.maxMp*.35&&has('manaPotion'))return 'manaPotion';return null}
function smartPotion(){let h=state.hero;let id=potionPriority(h,state.inventory);let i=state.inventory.findIndex(e=>usablePotion(e,id));return i>=0&&useItem(i,true)}
function emergencyRetreat(risk){if(state.bossRoom){usageAdd("bossRoomRetreat");delete state.bossRoom;bossRoomReadyAt=0}usageAdd("retreat");if(expedition)finishEvent(false);let h=state.hero;auto=false;combatCounter=0;playerGuard=0;addLog("緊急撤退：剩餘生命 "+h.hp+"，預估敵方傷害 "+risk+"，返回勇者大陸營地。","bad");state.map="lorencia";target=null;state.inCamp=true;renderCamp();saveGame(false);renderAll()}
function renderCamp(){clearPlayerStatus();renderCombatStatus();setHudText('sceneOverlay','安全營地：可休息或重新出發。');setHudText('targetName','無敵人');setHudText('targetMeta','安全區域');setHudText('targetHp','—');setHudStyle('enemyBar','width','0%');setHudText('targetIcon','');if($('sceneActors').innerHTML)$('sceneActors').innerHTML='';}
function shouldRetreat(enabled,h,risk){return risk>=h.hp||!!enabled&&(h.hp<h.maxHp*.25||risk>=h.hp*.65)}
const HUNT_REST_SECONDS=30;
function wildAutoHunt(){return !!(auto&&!legacyHuntRules()&&!expedition&&!dungeon&&!state.bossRoom&&!target?.explicitChallenge)}
function beginHuntRest(){
 state.huntRest=HUNT_REST_SECONDS;
 state.inCamp=true;
 combatCounter=0;
 playerGuard=0;
 target=null;
 renderCamp();
}
function finishHuntRest(){
 const h=state.hero;
 delete state.huntRest;
 h.hp=h.maxHp;
 h.mp=h.maxMp;
 state.inCamp=false;
}
function huntRestTick(){
 if(!wildAutoHunt()||!(state.huntRest>0))return false;
 state.huntRest=Math.max(0,state.huntRest-.25);
 if(!state.huntRest){
  finishHuntRest();
  if(state.autoMap===true)autoMapKills=10;
  saveGame(false);
 }else if(!document.hidden){
  $('sceneOverlay').textContent=localized('狩獵休整 · ','Hunt recovery · ')+Math.ceil(state.huntRest)+' s';
 }
 return true;
}
let restedWithoutKill=false;
function huntDanger(h,risk){
 if(!wildAutoHunt()){
  if(!shouldRetreat($('safeHunt').checked,h,risk))return false;
  emergencyRetreat(risk);
  return true;
 }
 if(!offlinePolicy().safe){
  if(!(state.huntDeathCooldown>0)||risk<h.hp)return false;
  stopUnsafeHunt();
  return true;
 }
 const hpLeft=h.hp-risk;
 if(h.hp>=h.maxHp*.25&&hpLeft>=Math.ceil(h.maxHp*.25))return false;
 if(restedWithoutKill||(h.hp>=h.maxHp&&risk>h.maxHp-Math.ceil(h.maxHp*.25))){
  if(state.autoMap===true&&safeHuntFallback()){target=null;restedWithoutKill=false;return true}
  stopUnsafeHunt();
 }else{
  restedWithoutKill=true;
  beginHuntRest();
  saveGame(false);
 }
 return true;
}
function stopUnsafeHunt(){
 auto=false;
 target=null;
 state.inCamp=true;
 renderCamp();
 addLog(localized('風險過高，狩獵已暫停。','Hunt paused because the risk is too high.'),'bad');
 saveGame(false);
}
function logicTick(){if(!mainWritable||!state||lastSaveFailure)return;if(backgroundCatchup())return;markOnline();if(huntRestTick())return;if(!auto||expedition||dungeon||state.bossRoom)recordHuntWindow=null;if(releaseQueued&&releaseReady()){performRelease();return}if(eventExpired()){finishEvent(false);return}if(expedition?.finaleMonth!==undefined){const rotation=finaleRotation(expedition.finaleMonth);setHudText('sceneOverlay',rotation.name+' · 第 '+expedition.stage+' / '+rotation.goal+' 波')}else if(expedition&&expedition.mode==='endless')setHudText('sceneOverlay','無盡魔潮 · 第 '+expedition.stage+' 波 · 已擊敗 '+Math.floor(expedition.score/100)+' 隻 · 最高 '+endlessBest(expedition.difficulty||'normal')+' 波');else if(expedition)setHudText('sceneOverlay',eventModes[expedition.mode].name+' · '+expedition.stage+'/'+eventModes[expedition.mode].stages+' · 剩餘 '+Math.ceil((expedition.deadline-now())/1000)+' 秒 · 積分 '+expedition.score);let h=state.hero;Object.keys(cooldowns).forEach(k=>cooldowns[k]=Math.max(0,cooldowns[k]-.25));if(state.inCamp&&!auto)return;if(!target||target.hp<=0){target=null;if(state.bossRoom){if(now()<bossRoomReadyAt){bossRoomSpawn();return}if(huntBoundary()){bossRoomEnd("補給停止");return}if(!bossRoomSpawn())return}else{if(autoRebirthAtBoundary()||huntBoundary())return;spawnMonster()}}if(auto){usageAdd("autoTicks");huntMetric('ticks');if(!expedition&&!dungeon&&!state.bossRoom)trackMaterialHunt(state.map,'ticks',1);smartPotion();let risk=expectedEnemyDamage();if(huntDanger(h,risk))return;combatCounter+=.25;const attackInterval=1.1/playerStats().speed;if(combatCounter>=attackInterval){combatCounter-=attackInterval;let before=target;autoAttack();if(target===before&&target&&target.hp>0){let nextRisk=expectedEnemyDamage();if(huntDanger(h,nextRisk))return;enemyTurn();}if(auto&&target===before&&$('autoSkill').checked&&target)autoCast()}}}

function attackDamage(mult,element,critBonus,stats=null){let s=stats||playerStats(),crit=Math.random()<s.crit+(critBonus||0),base=(element?s.magic:s.atk)+rand(0,Math.max(2,state.hero.level*2));let dmg=Math.max(1,Math.round(base*(mult||1)*(crit?s.critDamage:1)*(target.marked?1.35:1)));if(element)dmg=Math.round(dmg*(1+s.mastery*.015)*(1+(state.hero.elementLevel||0)*.03)*(1+masterRank('element')*.01));let affinity="";if(element&&target.element){if((element==='fire'&&target.element==='ice')||(element==='ice'&&target.element==='fire')||(element==='holy'&&target.element==='dark')){dmg=Math.round(dmg*1.35);affinity=uiText('combat.affinity.weak','元素弱點 ×1.35')}if(element===target.element){dmg=Math.round(dmg*.75);affinity=uiText('combat.affinity.resist','元素抗性 ×0.75')}}let regional=regionalElementMultiplier(target,element);if(regional!==1)affinity+=(affinity?" · ":"")+combatMessage('combat.msg.regionalAffinity','首領元素特性 ×{amount}',{amount:regional});return {dmg:Math.round(dmg*fieldWeather(element).power*bossBuildDamage(target,s,crit,element)*regional*(1+regionalMasteryBonus(state,target))),crit,affinity}}
function bossPhase(){if(target&&target.boss&&target.hp>0&&target.hp<=target.maxHp*.5&&target.phase===1){target.phase=2;target.atk=Math.round(target.atk*1.35);addLog(uiText('combat.msg.bossPhase2','首領進入第二階段！攻勢變得更加猛烈。'),'bad')}if(target&&target.boss&&target.finalPhaseEligible&&target.hp>0&&target.hp<=target.maxHp*.2&&target.phase===2){target.phase=3;target.atk=Math.round(target.atk*1.15);addLog(uiText('combat.msg.bossPhase3','首領進入第三階段！注意強化蓄力攻擊。'),'bad')}}
function enemyDefense(element,specials=null){let pen=element&&element!=='physical'?(specials||gearSpecialStats()).penetration:0;return Math.max(0,Math.round(target.def*(1-pen))-(target.marked?2:0))}
function skillMultiplier(sk){return sk.power*(sk.execute&&target.hp<=target.maxHp*.3?1.5:sk.desperate&&state.hero.hp<=state.hero.maxHp*.3?1.5:1)}
function appliedDamage(hp,damage){return Math.max(0,Math.min(hp,damage))}
function playerHit(mult,element,critBonus){if(!target)return;if(playerStatus.freeze>0){addLog(uiText('combat.msg.frozenAttack','冰凍中，暫時無法攻擊。'),'bad');return}usageAdd("attack");const hitRoll=Math.random(),stats=playerStats();if(hitRoll>stats.hit*fieldWeather().hit){target.comboStep=0;combatSceneEvent('miss');addLog(combatMessage('combat.msg.miss','你的攻擊未命中 {enemy}',{enemy:combatEnemyLabel(target)}));return}let r=attackDamage(mult,element,critBonus,stats);r.dmg=encounterDamage(target,Math.max(1,r.dmg-enemyDefense(element,stats.specials)),true);target.hp-=r.dmg;combatSceneEvent('dealt',r.dmg,r.crit);hitUntil=now()+180;state.stats.damage+=r.dmg;recordDirectHit(r.dmg,r.crit);applyGearLeech(r.dmg,stats.specials);addLog(combatMessage('combat.msg.hit','{critical}你對 {enemy} 造成 {amount} 點傷害{element}{affinity}。',{critical:r.crit?uiText('combat.hit.critPrefix','暴擊！'):'',enemy:combatEnemyLabel(target),amount:r.dmg,element:combatElementSuffix(element),affinity:combatAffinitySuffix(r.affinity)}),r.crit?'rare':'');if(target.hp<=0){killTarget();return}bossPhase();renderTarget()}
function basicAttackElement(cls){let c=DATA.classes.find(x=>x.id===cls);return ({wizard:'arcane',cleric:'holy',summoner:'arcane'})[c&&(c.parent||c.id)]||null}
function autoAttack(){if(!target)return;playerHit(1,basicAttackElement(state.hero.classId),0)}
const talentDefs={might:['武勇', '物攻與魔攻 +3%／級'],guard:['堅韌','防禦與生命 +3%／級'],focus:['專注','魔力 +3%／級']};
function talentRank(k){return Number((state.hero.talentRanks||{})[k]||0)}
function growthPoints(){let h=state.hero;return Math.max(0,Math.floor((h.level-1)/5)+h.rebirth*12+(h.growthCarry||0)-(h.growthSpent||0))}
function effectiveSkill(id){let base=DATA.skills[id];if(!base)return null;let rank=Math.max(1,Math.min(5,Number((state.hero.skillLevels||{})[id]||1))),sk=Object.assign({},base),f=1+(rank-1)*.12;['power','heal','leech'].forEach(k=>{if(sk[k])sk[k]*=f});if(sk.guard)sk.guard+=Math.floor((rank-1)/2);if(sk.mark)sk.mark=3+Math.floor((rank-1)/2);return sk}
function upgradeGrowth(kind,id){let h=state.hero,c=DATA.classes.find(x=>x.id===h.classId);if(growthPoints()<1)return;if(kind==='skill'){if(!availableSkillChoices(c,h).includes(id))return;h.skillLevels=h.skillLevels||{};let r=h.skillLevels[id]||1;if(r>=5)return;h.skillLevels[id]=r+1}else{if(!talentDefs[id]||talentRank(id)>=5)return;h.talentRanks=h.talentRanks||{};h.talentRanks[id]=talentRank(id)+1}h.growthSpent=(h.growthSpent||0)+1;recalc();saveGame(false);renderAll();renderTab('skills')}
function classEligible(id){let h=state.hero,c=DATA.classes.find(x=>x.id===id);return !!(c&&c.parent===h.classId&&h.level>=20&&(state.stats.bosses||0)>=3&&!combatLocked())}
function promoteClass(id){if(!classEligible(id))return false;state.hero.classId=id;recalc();return true}
function advanceClass(id){if(!promoteClass(id)){addLog('轉職需要 Lv.20、累計擊敗 3 次首領及脫離戰鬥。','bad');return}saveGame(false);renderAll();renderTab('skills');addLog('轉職完成：'+DATA.classes.find(x=>x.id===id).name,'rare')}
// R434: cross-class conversion uses the existing single-main-save commit.
const CLASS_CHANGE_FEE=50000;
function classChangePlan(source,id){
 const h=source.hero,from=DATA.classes.find(c=>c.id===h.classId),to=DATA.classes.find(c=>c.id===id);
 if(!from||!to||from.id===to.id||(from.parent||from.id)===(to.parent||to.id)||!!from.parent!==!!to.parent||h.level<20||(source.stats.bosses||0)<3||!Number.isSafeInteger(h.gold)||h.gold<CLASS_CHANGE_FEE)return null;
 const next=JSON.parse(JSON.stringify(source)),n=next.hero;
 let refund=0,skillRefund=0;
 for(const k of ['str','agi','int','vit','spi','crit','mastery']){const v=(h.stats[k]??0)-(from.stats[k]??0);if(!Number.isSafeInteger(v)||v<0)return null;refund+=v;}
 for(const [k,r] of Object.entries(h.skillLevels||{})){if(!DATA.skills[k]||!Number.isSafeInteger(r)||r<0||r>5)return null;skillRefund+=Math.max(0,r-1);}
 if(!Number.isSafeInteger(h.freePoints+refund)||!Number.isSafeInteger(h.growthSpent||0)||skillRefund>(h.growthSpent||0))return null;
 // Legacy equipment is universal; restricted equipment must be removed before conversion.
 for(const [slot,e] of Object.entries(next.equipment||{})){if(e&&(DATA.items[e.item]?.slot!==slot||gearWearFailure(e,{...h,classId:id})))return null;}
 if(initEconomy(next))next.economy.since=source.lastSeen||source.created;n.gold-=CLASS_CHANGE_FEE;next.economy.expense.classChange=Math.min(Number.MAX_SAFE_INTEGER,(next.economy.expense.classChange||0)+CLASS_CHANGE_FEE);
 n.classId=id;n.stats={...to.stats};n.freePoints+=refund;n.skillLevels={};n.growthSpent=(h.growthSpent||0)-skillRefund;n.skillPresets={};n.activePreset=0;
 return next;
}
// R435: caller holds the account writer lock; durable intent rolls forward once.
function commitProfession(store,slot,id,before,owns=()=>true){try{
 if(!owns()||!Number.isInteger(slot)||slot<1||slot>6||!warehouseJournalClear(store)||store.getItem(ACCOUNT_IMPORT_JOURNAL)!==null)return 'rejected';
 const k=characterStorageKeys(slot).main;if(!before||store.getItem(k)!==before)return 'rejected';
 const c=validateSave(JSON.parse(before)),next=classChangePlan(c,id);if(!c.saveRevision||!next||c.bossRoom)return 'rejected';
 next.saveRevision=String(now())+'-'+uid();const after=packSave(next);validateSave(JSON.parse(after));
 const j={version:5,slot,id,identity:store.getItem(TRADE_ID_KEY),before,after,beforeDigest:importDigest(before),afterDigest:importDigest(after)},raw=JSON.stringify(j);
 if(!transactionSpaceAvailable(store,raw,[{before,after}])||!owns()||store.getItem(k)!==before||!warehouseJournalClear(store)||store.getItem(ACCOUNT_IMPORT_JOURNAL)!==null)return 'rejected';
 store.setItem(WAREHOUSE_JOURNAL,raw);if(store.getItem(WAREHOUSE_JOURNAL)!==raw||!owns())return 'pending';return recoverWarehouseJournal(store);
 }catch(e){return warehouseJournalClear(store)?'rejected':'pending';}}
function recoverProfessionJournal(store,j){
 if(!Number.isInteger(j.slot)||j.slot<1||j.slot>6||store.getItem(ACCOUNT_IMPORT_JOURNAL)!==null||j.identity!==store.getItem(TRADE_ID_KEY)||j.beforeDigest!==importDigest(j.before)||j.afterDigest!==importDigest(j.after))return 'conflict';
 const k=characterStorageKeys(j.slot).main,a=validateSave(JSON.parse(j.before)),b=validateSave(JSON.parse(j.after)),expected=classChangePlan(a,j.id);
 if(!expected||a.bossRoom||!a.saveRevision||!b.saveRevision||a.saveRevision===b.saveRevision||![j.before,j.after].includes(store.getItem(k)))return 'conflict';
 expected.saveRevision=b.saveRevision;if(packSave(expected)!==packSave(b))return 'conflict';
 if(store.getItem(k)!==j.after)store.setItem(k,j.after);if(store.getItem(k)!==j.after)return 'pending';
 store.removeItem(WAREHOUSE_JOURNAL);return warehouseJournalClear(store)?'committed':'pending';
}
function changeProfession(id){
 if(combatLocked()||!mainWritable||!recoveryLockValid()||!warehouseJournalClear(localStorage)||localStorage.getItem(ACCOUNT_IMPORT_JOURNAL)!==null||!classChangePlan(state,id))return false;
 if(!saveGame(false,'職業轉換前保存'))return false;
 const before=localStorage.getItem(SAVE_KEY),result=commitProfession(localStorage,activeSlot,id,before,recoveryLockValid);
 if(result!=='committed'){if(!warehouseJournalClear(localStorage))pauseStaleSave();return false;}
 const next=validateSave(JSON.parse(localStorage.getItem(SAVE_KEY)));next.history=state.history;next.combatEvents=state.combatEvents;state=next;recalc();cooldowns={};rememberCheckpoint();return true;
}
function classChangePanel(){const h=state.hero,c=DATA.classes.find(x=>x.id===h.classId);return '<h4>'+escapeLog(uiText('class.ui.changeHeading','跨職業轉換'))+'</h4><p class="muted">'+escapeLog(uiText('class.ui.changeDescription','Lv.20 · 首領 3 次 · 50,000 金幣 · 脫離戰鬥。保留裝備、天賦及養成；返還屬性與技能點，重置技能配置。職業套裝加成依新職業生效。不相容裝備請先卸下。'))+'</p>'+DATA.classes.filter(x=>!!x.parent===!!c.parent&&(x.parent||x.id)!==(c.parent||c.id)).map(x=>'<div class="itemrow"><span>'+escapeLog(classDisplayName(x))+'</span><button data-classchange="'+x.id+'" '+(h.level<20||(state.stats.bosses||0)<3||h.gold<CLASS_CHANGE_FEE||combatLocked()?'disabled':'')+'>'+escapeLog(uiText('class.ui.change','轉換'))+'</button></div>').join('');}
const wingRecipes={1:{level:30,training:5,gold:500,materials:{chaosCrystal:2}},2:{level:45,training:10,gold:1000,materials:{chaosCrystal:4}},3:{level:60,training:10,gold:100000,materials:{chaosCrystal:20,celestialRune:20,soulJewel:10}},4:{level:80,training:10,gold:500000,materials:{chaosCrystal:50,desertRelic:40,lifeJewel:25,kalimaSeal:5}}};
function wingUpgradeFailure(){let c=companion('wing'),tier=c.tier||1,r=wingRecipes[tier];if(!r)return uiText('growth.wingMax','翅膀已達最高階。');if(combatLocked())return uiText('growth.wingCombat','戰鬥中不可進階，請先停止自動狩獵並脫離戰鬥。');if(state.hero.level<r.level)return combatMessage('growth.wingHeroLevel','角色等級不足：目前 Lv.{current}，需要 Lv.{required}。',{current:state.hero.level,required:r.level});if(c.level<r.training)return combatMessage('growth.wingTrainLevel','翅膀培養不足：目前 Lv.{current}，需要 Lv.{required}。',{current:c.level,required:r.training});if(state.hero.gold<r.gold)return combatMessage('growth.wingGold','金幣不足：還差 {gold}。',{gold:r.gold-state.hero.gold});for(let id of Object.keys(r.materials)){let have=availableMaterial(id),need=r.materials[id];if(have<need)return combatMessage('growth.wingMaterial','{item}不足：可用 {have}/{need}（鎖定、收藏及待補領不計）。',{item:itemDisplayName(id),have,need})}return ''}
function wingUpgrade(){let c=companion('wing'),tier=c.tier||1,r=wingRecipes[tier];if(wingUpgradeFailure())return false;for(let id of Object.keys(r.materials))spendMaterial(id,r.materials[id]);goldChange(-(r.gold),'wing');c.tier=tier+1;usageAdd("wing");discoveryDone("wing");recalc();return true}
function wingRecipeText(tier){let r=wingRecipes[tier];return r?combatMessage('growth.wingRecipe','Lv.{level}、翅膀培養 Lv.{training}、{materials}、{gold} 金幣，必成。',{level:r.level,training:r.training,materials:Object.keys(r.materials).map(id=>itemDisplayName(id)+' '+availableMaterial(id)+'/'+r.materials[id]).join(' / '),gold:r.gold.toLocaleString()}):''}
function comboSequence(order=null){let c=DATA.classes.find(x=>x.id===state.hero.classId);let seq=c&&c.parent?c.skills.filter(id=>DATA.skills[id].power).slice(0,2).concat(c.skills[c.skills.length-1]):[];if(!seq.length)return seq;const skills=order||skillOrder();return seq.every(id=>skills.includes(id))?seq:[]}
function comboMultiplier(id,t,order=null){let seq=comboSequence(order);if(!seq.length)return 1;let nowTime=Date.now(),p=t.comboStep||0;if(nowTime>(t.comboUntil||0))p=0;if(id===seq[p])p++;else p=id===seq[0]?1:0;t.comboUntil=nowTime+15000;if(p===seq.length){t.comboStep=0;addLog(uiText('combat.msg.combo','技能連擊！傷害 ×1.5'),'rare');return 1.5}t.comboStep=p;return 1}
function upgradeElementBatch(amount=1){let n=state.hero.elementLevel||0,q=Number(amount);if(combatLocked()||state.hero.level<30||!Number.isSafeInteger(q)||q<1||q>10)return 0;q=Math.min(q,10-n,availableMaterial('elementScroll'));if(q<=0)return 0;const snapshot=JSON.parse(JSON.stringify(state));if(!spendMaterial('elementScroll',q)){restoreStateSnapshot(snapshot);return 0}state.hero.elementLevel=n+q;usageAdd("element",q);if(!saveGame(false)){restoreStateSnapshot(snapshot);return 0}return q}
function upgradeElement(){return upgradeElementBatch(1)>0}
function elementOverview(){let n=state.hero.elementLevel||0,qty=availableMaterial('elementScroll'),reason=n>=10?'已達最高階':state.hero.level<30?'需角色 Lv.30':combatLocked()?'請先結束戰鬥或自動狩獵':qty<1?'缺少可用元素卷軸':'';return {n,qty,reason,max:Math.max(0,Math.min(10-n,qty))}}
function elementReasonDisplay(reason){switch(reason){case '已達最高階':return uiText('growth.detail.reason.maxRank',reason);case '需角色 Lv.30':return uiText('growth.detail.reason.levelRequired',reason);case '請先結束戰鬥或自動狩獵':return uiText('growth.detail.reason.combat',reason);case '缺少可用元素卷軸':return uiText('growth.detail.reason.noScroll',reason);default:return reason;}}
// P108: non-combat visuals use existing view refreshes only.
// P109: master switch preserves category preferences; only decorative features consult this gate.
function visualEnabled(key){return settings.visualOff!==true&&settings[key]!==false;}
function visualProgress(label,value,max){
 if(!visualEnabled("growthFx"))return "";
 const n=Number(value),m=Number(max);if(!Number.isFinite(n)||!Number.isFinite(m)||m<=0)return '';
 return '<div class="growth-visual-progress"><label>'+escapeLog(label)+' <b>'+Math.max(0,n)+' / '+m+'</b><progress aria-label="'+escapeLog(label)+'" max="'+m+'" value="'+Math.max(0,Math.min(n,m))+'"></progress></label></div>';
}
function characterPortraitMarkup(){return !visualEnabled('gearFx')?'':'<canvas id="characterPortrait" class="character-portrait" width="128" height="112" aria-hidden="true" hidden></canvas>';}
function paintCharacterPortrait(){
 const canvas=$('characterPortrait');if(!canvas||document.hidden||!visualEnabled('gearFx'))return;
 try{const c=canvas.getContext('2d');if(!c)return;const cls=DATA.classes.find(x=>x.id===state.hero.classId),base=cls&&(cls.parent||cls.id),kind=['wizard','cleric','summoner'].includes(base)?'mage':base==='ranger'?'archer':'knight';
 c.clearRect(0,0,128,112);drawSceneActor(c,60,99,kind,'#beac79',false,0,1,sceneHeroAppearance(state.equipment||{}));canvas.hidden=false;}catch(_){canvas.hidden=true;}
}
function openProgression(){let el=elementOverview();let c=companion('wing'),tier=c.tier||1,seq=comboSequence();showModal('進階養成','<div class="growth-workspace"><section class="growth-card"><h4>'+uiText('growth.masterTitle','大師等級')+'</h4><p>'+uiText('growth.detail.masterIntro','Lv.60 起擊殺經驗同步累積，每 10,000 EXP 提升一級（上限 100），每級攻擊、防禦 +1、生命 +5。永久保留。')+'</p><p>'+combatMessage('growth.detail.masterLevel','大師 Lv.{level} · {exp} / 10000 EXP',{level:state.hero.masterLevel||0,exp:state.hero.masterExp||0})+'</p>'+visualProgress(uiText('growth.masterTitle','大師等級'),state.hero.masterLevel||0,100)+((state.hero.masterLevel||0)<100?visualProgress('EXP',state.hero.masterExp||0,10000):'')+masterRows()+'</section><section class="growth-card"><h4>'+uiText('growth.elementTitle','元素卷軸')+'</h4><p>'+combatMessage('growth.detail.elementIntro','Lv.30 解鎖 · 階級 {rank}/10 · 每級元素攻擊 +3%、元素承傷減少 2%。來源：Lv.30 起首領 25%，世界首領必掉；Lv.60 起可在混沌工坊兌換。',{rank:state.hero.elementLevel||0})+'</p>'+visualProgress(uiText('growth.elementTitle','元素卷軸'),el.n,10)+'<div class="info-entry">'+infoFields([[uiText('growth.detail.elementAtk','目前元素攻擊加成'),'+'+(el.n*3)+'%'],[uiText('growth.detail.elementDef','元素承傷減少'),(el.n*2)+'%'],[uiText('growth.detail.available','可用卷軸'),el.qty],[uiText('growth.detail.maxUpgrade','本次最多可升'),el.max],[uiText('growth.detail.status','狀態'),elementReasonDisplay(el.reason)||uiText('growth.detail.ready','可提升')]])+'</div><div class="quantity-actions"><input id="elementQty" type="number" min="1" max="10" value="1" aria-label="'+uiText('growth.detail.scrollQty','卷軸使用數量')+'" style="width:65px"><button id="elementUpgrade" '+(el.reason?'disabled':'')+'>' + uiText('growth.useScroll','使用元素卷軸') + '</button><button id="elementRecipe">'+uiText('growth.viewChaos','查看混沌工坊')+'</button></div><details class="info-section"><summary>'+uiText('growth.detail.elementDetails','元素養成說明')+'</summary><p>'+uiText('growth.detail.elementExplain','角色屬性「元素精通」每點增加元素傷害 1.5 個百分點，總倍率為 1 + 元素精通點數 × 1.5%；只對帶有元素標記的攻擊生效。現行普通攻擊：魔法師／星火法師為秘能、聖職者為神聖、召喚師為秘能；騎士／餘燼守衛、弓箭手、刺客的普通攻擊為物理。其他職業只有在使用帶元素標記的技能時才受益；目前這三個物理系職業的技能表沒有元素傷害技能。大師元素分支與元素卷軸另行乘算。')+'</p></details></section><section class="growth-card"><h4>'+uiText('growth.wingTitle','翅膀進階')+'</h4><p>'+combatMessage('growth.detail.wingTier','翅膀第 {tier} 代 · 培養 Lv.{level}',{tier,level:c.level})+'</p>'+visualProgress(uiText('growth.wingTitle','翅膀進階'),tier,Object.keys(wingRecipes).length+1)+'<p>'+combatMessage('growth.detail.wingBonus','啟用時額外生命 +{hp}、攻擊 +{atk}、防禦 +{def}',{hp:(tier-1)*60,atk:(tier-1)*8,def:(tier-1)*5})+'</p>'+(wingRecipes[tier]?'<p>'+uiText('growth.detail.nextTier','下一代：')+wingRecipeText(tier)+'</p><button id="wingUpgrade">'+uiText('growth.advanceWing','進階合成')+'</button>':'<p>'+uiText('growth.detail.maxTier','已達最高階。')+'</p>')+'</section><section class="growth-card"><h4>'+uiText('growth.classTitle','職業轉職')+'</h4><p>'+combatMessage('growth.detail.classIntro','Lv.20、累計擊敗 3 次首領（目前 {count}），技能面板轉職。',{count:state.stats.bosses||0})+'</p><h4>'+uiText('growth.detail.combo','技能連擊')+'</h4><p>'+(seq.length?seq.map(skillDisplayName).join(' → '):uiText('growth.detail.comboLocked','轉職後解鎖'))+'</p><p>'+uiText('growth.detail.comboExplain','同一敵人依序命中指定傷害技能，每步間隔最多 15 秒；最後一擊傷害 ×1.5。其他傷害技能或未命中會中斷，支援自動技能。')+'</p><button id="progressionSkills">'+uiText('growth.detail.goSkills','前往技能與天賦')+'</button></section></div>');$('progressionSkills').onclick=()=>{closeModal(false);mobileNavigate('skills')};document.querySelectorAll('[data-master]').forEach(b=>b.onclick=()=>{if(masterAllocate(b.dataset.master,$('masterQty-'+b.dataset.master).value)){renderAll();openProgression()}});$('masterReset').onclick=()=>{if(confirm(combatMessage('growth.detail.masterConfirm','重置全部大師點數？費用：{gold} 金幣',{gold:serviceFee('master')}))&&masterReset()){renderAll();openProgression()}};$('elementRecipe').onclick=openChaos;$('elementUpgrade').onclick=()=>{let n=upgradeElementBatch($('elementQty').value);if(n){addLog(combatMessage('growth.scrollUsed','已使用 {count} 張元素卷軸。',{count:n}),'good');renderAll();openProgression()}else addLog(uiText('growth.scrollInvalid','元素養成條件不足。'),'bad')};let b=$('wingUpgrade');if(b)b.onclick=()=>{if(wingUpgrade()){saveGame(false);renderAll();openProgression()}else addLog(wingUpgradeFailure(),'bad')}}
function useSkill(id){if(lastSaveFailure)return;let sk=effectiveSkill(id);if(!sk||!target)return;const order=skillOrder();if(!order.includes(id))return;if(playerStatus.freeze>0){addLog(uiText('combat.msg.frozenTurn','冰凍中，失去本回合行動。'),'bad');if(!auto){enemyTurn();renderAll()}return}let originalTarget=target;let h=state.hero;if((cooldowns[id]||0)>0){addLog(combatMessage('combat.msg.cooldown','{skill} 尚未冷卻完成。',{skill:combatSkillLabel(id,sk.name)}));return}if(h.mp<sk.cost){addLog(combatMessage('combat.msg.noMana','魔力不足，無法施放 {skill}。',{skill:combatSkillLabel(id,sk.name)}),'bad');return}usageAdd("skill");h.mp-=sk.cost;cooldowns[id]=sk.cd;if(sk.heal){let before=h.hp;h.hp=clamp(h.hp+Math.round(h.maxHp*sk.heal*(1+playerStats().spirit*.005)),0,h.maxHp);combatSceneEvent('heal',h.hp-before);addLog(combatMessage('combat.msg.heal','{skill} 恢復 {amount} 點生命。',{skill:combatSkillLabel(id,sk.name),amount:h.hp-before}),'good')}if(sk.guard){playerGuard=Math.max(playerGuard,sk.guard);addLog(combatMessage('combat.msg.guardSkill','{skill}：防禦姿態提升。',{skill:combatSkillLabel(id,sk.name)}),'good')}if(sk.mark){target.marked=sk.mark;addLog(combatMessage('combat.msg.mark','{enemy} 被施加弱化標記。',{enemy:combatEnemyLabel(target)}),'good')}if(sk.power){const hitRoll=Math.random(),stats=playerStats();if(hitRoll>stats.hit*fieldWeather().hit){target.comboStep=0;combatSceneEvent('miss');addLog(combatMessage('combat.msg.skillMiss','{skill} 未命中 {enemy}',{skill:combatSkillLabel(id,sk.name),enemy:combatEnemyLabel(target)}));if(!auto)enemyTurn();renderAll();return}let r=attackDamage(skillMultiplier(sk)*comboMultiplier(id,target,order),sk.element,sk.crit,stats);let dmg=encounterDamage(target,Math.max(1,r.dmg-enemyDefense(sk.element,stats.specials)),true);target.hp-=dmg;combatSceneEvent('dealt',dmg,r.crit);hitUntil=now()+180;state.stats.damage+=dmg;recordDirectHit(dmg,r.crit);applyGearLeech(dmg,stats.specials);addLog(combatMessage('combat.msg.skillHit','{skill}{critical}對 {enemy} 造成 {amount} 點傷害{element}{affinity}。',{skill:combatSkillLabel(id,sk.name),critical:r.crit?uiText('combat.hit.critSuffix','（暴擊）'):'',enemy:combatEnemyLabel(target),amount:dmg,element:combatElementSuffix(sk.element),affinity:combatAffinitySuffix(r.affinity)}),r.crit?'rare':'');if(sk.dot&&dmg>0){target.dot=sk.dot;target.dotDamage=Math.max(1,Math.round(dmg*.25));addLog(combatMessage('combat.msg.dot','{enemy} 受到持續傷害狀態。',{enemy:combatEnemyLabel(target)}))}if(sk.stagger){target.stun=Math.max(target.stun||0,1);addLog(combatMessage('combat.msg.stagger','{enemy} 被震懾 1 回合。',{enemy:combatEnemyLabel(target)}),"good")}if(sk.freeze&&Math.random()<.35){target.stun=2;addLog(combatMessage('combat.msg.freeze','{enemy} 被凍結 2 回合。',{enemy:combatEnemyLabel(target)}),'good')}if(sk.leech){let heal=Math.round(dmg*sk.leech),before=h.hp;h.hp=clamp(h.hp+heal,0,h.maxHp);combatSceneEvent('heal',h.hp-before);addLog(combatMessage('combat.msg.leech','汲取 {amount} 點生命。',{amount:h.hp-before}),'good')}bossPhase();if(target.hp<=0){killTarget();return}}if(!auto&&target===originalTarget&&target&&target.hp>0)enemyTurn();renderAll()}
function classSkillBranches(c){return DATA.skillBranches[c.parent||c.id]||[]}
function availableSkillChoices(c,h){return c.skills.concat(classSkillBranches(c).filter(([,level])=>h.level>=level).map(([id])=>id))}
function skillOrder(h=state.hero,preset=h.activePreset||0){
 let c=DATA.classes.find(x=>x.id===h.classId), choices=availableSkillChoices(c,h), saved=h.skillPresets?.[preset];
 let slots=Array.from({length:c.skills.length},(_,i)=>Array.isArray(saved)&&choices.includes(saved[i])?saved[i]:null);
 let seen=new Set();
 return slots.map((id,i)=>{
  if(id&&!seen.has(id)){seen.add(id);return id}
  let fallback=c.skills.find(k=>!seen.has(k)&&!slots.includes(k))||choices.find(k=>!seen.has(k));
  seen.add(fallback);return fallback;
 });
}
function saveSkillPreset(preset,order){
 if(combatLocked()||![0,1,2].includes(preset))return false;
 let h=state.hero,c=DATA.classes.find(x=>x.id===h.classId),choices=availableSkillChoices(c,h);
 if(order&&(order.length!==c.skills.length||new Set(order).size!==order.length||!order.every(id=>choices.includes(id))))return false;
 let before={active:h.activePreset,orders:h.skillPresets};
 h.activePreset=preset;if(order)h.skillPresets={...h.skillPresets,[preset]:order};
 if(saveGame(false))return true;
 h.activePreset=before.active;h.skillPresets=before.orders;return false;
}
function presetPanel(){
 let h=state.hero,c=DATA.classes.find(x=>x.id===h.classId),order=skillOrder(),choices=availableSkillChoices(c,h),disabled=combatLocked()?' disabled':'';
 return '<h4>技能配置</h4><p>依欄位順序使用快捷鍵及自動施放。脫離戰鬥即可切換配置。</p><div class="service-actions">'+[0,1,2].map(i=>'<button data-preset="'+i+'"'+disabled+' aria-pressed="'+((h.activePreset||0)===i)+'">配置 '+(i+1)+((h.activePreset||0)===i?'（使用中）':'')+'</button>').join('')+'</div>'+
 order.map((id,i)=>'<div class="itemrow"><label>'+ (i+1)+' <select data-skill-slot="'+i+'" aria-label="技能欄 '+(i+1)+'"'+disabled+'>'+choices.map(key=>'<option value="'+key+'"'+(key===id?' selected':'')+'>'+skillDisplayName(key)+'</option>').join('')+'</select></label><button data-skillmove="'+i+'" '+(!i||disabled?'disabled':'')+'>提前</button></div>').join('')+
 classSkillBranches(c).filter(([,level])=>h.level<level).map(([id,level])=>'<small class="skill-unlock">Lv.'+level+' 解鎖 '+skillDisplayName(id)+'</small>').join('');
}
function wirePresets(){
 let update=(preset,order)=>{if(!saveSkillPreset(preset,order))addLog(uiText('combat.msg.skillSaveFail','技能配置未保存。'),'bad');renderAll();renderTab('skills')};
 document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>update(Number(b.dataset.preset)));
 document.querySelectorAll('[data-skillmove]').forEach(b=>b.onclick=()=>{
  let i=Number(b.dataset.skillmove),a=skillOrder();if(i<1||i>=a.length)return;
  [a[i],a[i-1]]=[a[i-1],a[i]];update(state.hero.activePreset||0,a);
 });
 document.querySelectorAll('[data-skill-slot]').forEach(b=>b.onchange=()=>{
  let i=Number(b.dataset.skillSlot),a=skillOrder(),j=a.indexOf(b.value);
  if(j!==-1)a[j]=a[i];a[i]=b.value;update(state.hero.activePreset||0,a);
 });
}
function autoSkillChoice(){if(!target)return null;let h=state.hero;const order=skillOrder();let seq=comboSequence(order),step=Date.now()<=(target.comboUntil||0)?target.comboStep||0:0,next=seq[step];if(step>0&&next&&order.includes(next)){let sk=effectiveSkill(next);if(h.mp>=sk.cost&&(cooldowns[next]||0)<=0)return next;return order.find(id=>{let k=effectiveSkill(id);return !k.power&&h.mp>=k.cost&&(cooldowns[id]||0)<=0&&((k.heal&&h.hp<h.maxHp*.75)||(k.guard&&playerGuard<=0)||(k.mark&&!target.marked))})||null}return order.find(id=>{let sk=effectiveSkill(id);return sk&&h.mp>=sk.cost&&(cooldowns[id]||0)<=0&&(sk.power|| (sk.heal&&h.hp<h.maxHp*.75)||(sk.guard&&playerGuard<=0)||(sk.mark&&!target.marked))})||null}
function autoCast(){let id=autoSkillChoice();if(id)useSkill(id)}
function canResumeHunt(wasAuto,inEvent,inDungeon,enabled,kills){return wasAuto&&!inEvent&&!inDungeon&&enabled===true&&kills>=20}
function regionalFinalSkill(t,warning,guarded){if(!bossBuildTrait(t)||t.phase!==3||!warning||guarded)return null;let k={ancientGuardian:'armorBreak',elderTreant:'poison',glacierWyrm:'freeze',cryptLord:'weaken',astralSentinel:'slow',sandColossus:'armorBreak',divineGuardian:'burn',basaltMarshal:'armorBreak',tempestKnight:'slow',eclipseOracle:'burn',gateArbiter:'freeze'}[t.id];return k?['終階蓄力',1,1,k]:null}
function masterTrialBreak(t,warning,guarded){return t.masterChallenge&&t.phase>=2&&warning&&!guarded?["破甲裁決",1,1,"armorBreak"]:null}
function enemyTurn(){if(!target||target.hp<=0)return;target.turn++;for(let k of ['poison','burn'])if(playerStatus[k]>0){let tick=Math.min(Math.max(0,state.hero.hp-1),statusTickDamage(k,state.hero));state.hero.hp-=tick;combatSceneEvent('taken',tick);addLog(combatMessage('combat.msg.statusTick','{status}造成 {amount} 點持續傷害。',{status:combatStatusLabel(k,k==='poison'?'中毒':'燃燒'),amount:tick}),'bad')}Object.keys(playerStatus).forEach(k=>{if(playerStatus[k]>0)playerStatus[k]--});if(target.dot>0){target.dot--;let dmg=encounterDamage(target,target.dotDamage||1);target.hp-=dmg;combatSceneEvent('dealt',dmg);state.stats.damage+=dmg;addLog(combatMessage('combat.msg.enemyDot','{enemy} 中毒受到 {amount} 點傷害。',{enemy:combatEnemyLabel(target),amount:dmg}));if(!target.dot)addLog(uiText('combat.msg.poisonEnd','中毒狀態解除。'));if(target.hp<=0){killTarget();return}bossPhase()}if(target.marked>0){target.marked--;if(!target.marked)addLog(uiText('combat.msg.markEnd','弱化標記解除。'))}let h=state.hero;if(target.stun>0){target.stun--;addLog(combatMessage('combat.msg.enemyStun','{enemy} 受到控制，無法行動。',{enemy:combatEnemyLabel(target)}),'good');if(target.stun===0)addLog(combatMessage('combat.msg.enemyStunEnd','{enemy} 的控制狀態已解除。',{enemy:combatEnemyLabel(target)}));return}let warning=target.boss&&target.warning;if(!warning&&target.boss&&target.turn%bossPattern(target).period===2){target.warning=true;addLog(combatMessage('combat.msg.enemyCharge','⚠ {enemy} 正在準備{skill}（{amount} 倍攻擊）！',{enemy:combatEnemyLabel(target),skill:combatEnemySkillLabel(bossPattern(target).name),amount:bossPattern(target).mult}),'bad');$('sceneOverlay').textContent=combatMessage('combat.msg.chargeOverlay','⚠ {skill}！準備防禦或閃避。',{skill:combatEnemySkillLabel(bossPattern(target).name)});return}let s=playerStats(),guarded=playerGuard>0;let skill=masterTrialBreak(target,warning,guarded)||regionalFinalSkill(target,warning,guarded)||fieldSkillDue(target);let damage=incomingDamage(target,s,guarded,state.hero.elementLevel||0);if(warning)target.warning=false;playerGuard=Math.max(0,playerGuard-1);if(Math.random()<s.evade){combatSceneEvent('dodge');addLog(combatMessage('combat.msg.dodge','你成功閃避 {enemy} 的攻擊！',{enemy:combatEnemyLabel(target)}),'good');return}if(wildAutoHunt()&&huntDanger(h,damage))return;damage=appliedDamage(h.hp,damage);h.hp-=damage;combatSceneEvent('taken',damage);if(s.specials.reflect>0&&damage>0)applyGearReflect(damage,s.specials);if(h.hp>0&&target&&target.hp<=0){killTarget();return}if(h.hp>0)bossPhase();if(guarded)addLog(uiText('combat.msg.guard','防禦姿態生效：本次傷害倍率 48%。'),'good');if(warning&&guarded&&h.hp>0){target.marked=Math.max(target.marked||0,3);addLog(uiText('combat.msg.bossGuard','成功防禦首領蓄力：弱化標記 3 回合。'),'good')}if(h.hp>0&&skill&&skill[3]){let statusName={armorBreak:'破甲',slow:'遲緩',weaken:'虛弱',poison:'中毒',freeze:'冰凍',burn:'燃燒'}[skill[3]],res=statusResistance(skill[3],state.equipment,s.specials);if(res>0&&Math.random()<res)addLog(combatMessage('combat.msg.statusResist','裝備抗性生效：抵抗 {status}（{amount}%）。',{status:combatStatusLabel(skill[3],statusName),amount:Math.round(res*100)}),'good');else{if(skill[3]==='freeze')playerStatus.freeze=2;else playerStatus[skill[3]]=2;addLog(combatMessage('combat.msg.statusApply','受到 {status} 狀態，持續 2 回合。',{status:combatStatusLabel(skill[3],statusName)}),'bad')}}addLog(combatMessage('combat.msg.enemyAttack','{enemy}{action}，造成 {amount} 點傷害，剩餘生命 {hp}/{maxhp}。',{enemy:combatEnemyLabel(target),action:warning||skill?combatMessage('combat.msg.enemyCast','施展{skill}',{skill:combatEnemySkillLabel(warning?bossPattern(target).name:skill[0])}):uiText('combat.hit.enemyBasic','攻擊'),amount:damage,hp:Math.max(0,h.hp),maxhp:h.maxHp}),'bad');if(h.hp<=0){usageAdd("death");if(wildAutoHunt()&&!offlinePolicy().safe){
 h.hp=Math.max(1,Math.round(h.maxHp*.35));
 h.mp=Math.round(h.maxMp*.3);
 state.huntDeathCooldown=20;
 cooldowns={};
 beginHuntRest();
 addLog(localized('死亡後返回營地休整。','Returned to camp to recover after death.'),'bad');
 saveGame(false);
 return;
 }let resume=canResumeHunt(auto,!!expedition,!!dungeon||target.dungeonBoss===true||!!state.bossRoom,state.autoResumeHunt,resumeKills),oldMap=state.map;if(state.bossRoom){usageAdd("bossRoomDeath");delete state.bossRoom;bossRoomReadyAt=0}if(expedition){usageAdd("eventEnd:"+expedition.mode);if(expedition.mode==='endless')addLog("無盡魔潮：擊敗 "+Math.floor(expedition.score/100)+" 隻小怪後死亡。","bad");expedition=null;addLog(uiText('combat.msg.eventDeath','活動失敗：角色死亡。'),"bad")}h.hp=1;auto=false;addLog(uiText('combat.msg.death','你失去意識，被帶回營地並恢復部分生命。'),'bad');h.hp=Math.max(1,Math.round(h.maxHp*.35));h.mp=Math.round(h.maxMp*.3);target=null;state.map="lorencia";state.inCamp=true;combatCounter=0;playerGuard=0;cooldowns={};renderCamp();if(resume){usageAdd("resume");resumeKills=0;h.hp=h.maxHp;h.mp=h.maxMp;state.map=oldMap;state.inCamp=false;auto=true;if(state.autoMap===true)autoMapKills=10;addLog("死亡後自動續戰：重新評估狩獵區域；再擊敗 20 隻前若死亡將停止。","good")}else if(state.autoResumeHunt===true)addLog("自動續戰未啟動：非野外自動狩獵或尚未達安全擊殺門檻。","bad");saveGame(false)} }
function activityGearChance(mode,tier){if(!Object.prototype.hasOwnProperty.call(DATA.activityGear,mode))return 0;let rates=mode==='dungeon'?{normal:.015,hard:.04,nightmare:.08}:{normal:.025,hard:.05,hell:.09,abyss:.12};return Object.prototype.hasOwnProperty.call(rates,tier)?rates[tier]:0}
function activityGearDrop(mode,tier,random=Math.random){let chance=activityGearChance(mode,tier);if(!chance||random()>=chance)return null;let pool=DATA.activityGear[mode];return pool[Math.min(pool.length-1,Math.floor(random()*pool.length))]}
function grantActivityGear(mode,tier,source){let id=activityGearDrop(mode,tier);if(!id)return null;receiveLoot(id,{source,map:currentMap().name,excellentChance:.25});addLog('玩法專屬裝備：'+DATA.items[id].name,'rare');return id}
function recordDungeonVictory(dead){if(!dead||dead.dungeonBoss!==true||!Number.isFinite(dead.hp)||dead.hp>0||dead.dungeonSettled)return false;dead.dungeonSettled=true;state.stats.dungeons++;return true}
function killTarget(){
 if(!expedition&&!(target&&target.dungeonBoss))return killTargetCore();
 if(!target||target.hp>0)return;
 const tx=commitActivityWave(()=>killTargetCore());
 if(tx&&expedition&&!target)spawnMonster();
}
function killTargetCore(){if(eventExpired()){finishEvent(false);return}let dead=target;restedWithoutKill=false;if(wildAutoHunt()&&state.huntDeathCooldown>0)state.huntDeathCooldown--;const finaleBefore=!activitySettlement&&expedition?.finaleMonth!==undefined?JSON.parse(JSON.stringify(state)):undefined;if(!expedition&&!dungeon&&!dead.trial&&!dead.world&&!dead.dungeonBoss){const map=currentMap();if(dead.boss&&dead.id===map.boss)recordWeeklyExpedition('boss',map.id);else if(!dead.boss&&map.monsters.includes(dead.id))recordWeeklyExpedition('hunt',map.id);}if(state.autoMap===true&&auto&&!expedition&&!dungeon&&!state.bossRoom&&!dead.world&&!dead.boss&&!dead.trial)autoMapKills++;if(recordDungeonVictory(dead)){grantActivitySeal("dungeon",true,"隨機遠征副本");addLog(uiText('combat.msg.dungeonDone','地城守衛擊敗，副本完成！'),"good");grantActivityGear("dungeon",dead.dungeonTier||"normal","隨機遠征副本")}if(dead.bossRoom)usageAdd("bossRoomKill");if(dead.boss&&!expedition&&!dungeon&&!dead.world&&!dead.trial&&dead.turn>=0&&personalRecord(state,["boss",state.hero.classId,dead.id].join(":"),dead.turn+1,true))addLog(uiText('combat.msg.bossRecord','個人最佳首領回合紀錄！'),"good");usageAdd("kills");usageAdd("kill:"+state.map);if(dead.boss)usageAdd("boss");else if(dead.rank==='精英')usageAdd("elite");if(auto&&!expedition&&!dungeon&&!state.bossRoom)resumeKills=Math.min(20,resumeKills+1);grantFieldEncounterRewards(dead);if(dead.trial){goldChange((200),'event');receiveLoot('chaosCrystal',{source:'血色試煉',map:currentMap().name});addLog('血色試煉完成：額外獲得混沌結晶與 200 金幣。','rare')}if(dead.boss&&!dead.endlessBoss)guildAward(null,20);else if(!dead.endlessBoss&&dead.rank==='精英')guildAward('elite:'+dead.id,10);huntMetric('kills');huntMetric('exp',dead.exp);huntMetric('gold',killGold(dead.exp));state.hero.kills++;recordQuestKill();masterGain(dead.exp);recalc();state.hero.exp+=dead.exp;goldChange((killGold(dead.exp)),expedition?'event':(dungeon||dead.dungeonBoss)?'dungeon':'hunt');state.quests.kills[dead.id]=(state.quests.kills[dead.id]||0)+1;if(dead.boss&&!dead.endlessBoss){state.stats.bosses++;recordQuestMetric("boss");const tokens=dead.masterChallenge?5:2;state.hero.tokens+=tokens;addLog('首領擊破！獲得 '+tokens+' 枚遠征徽記。','rare')}addLog(combatMessage('combat.msg.defeat','擊敗 {enemy}，獲得 {amount} EXP。',{enemy:combatEnemyLabel(dead),amount:dead.exp}),'good');if(!dead.endlessBoss&&(dead.rank==='精英'||dead.boss))state.hero.tokens+=1;if(expedition?.flow)expedition.flow.gold+=killGold(dead.exp);let divineReceived=rollLoot(dead);if(!activitySettlement)refreshInventory();checkQuest();levelUp();if(state.smartAutoEquip===true&&auto&&smartEquipMode()!=='protect'&&commitSmartEquip(true,null,!!activitySettlement||!!finaleBefore)&&!activitySettlement)refreshInventory();state.hero.hp=clamp(state.hero.hp+Math.round(state.hero.maxHp*.035),0,state.hero.maxHp);state.hero.mp=clamp(state.hero.mp+Math.round(state.hero.maxMp*.04),0,state.hero.maxMp);logHistory('擊敗 '+dead.name);if(expedition){advanceEvent(finaleBefore);target=null;return}if(dead.dungeonBoss||stopAfterChallenge(dead)){auto=false;target=null;state.inCamp=true;combatCounter=0;playerGuard=0;importantLog("挑戰完成："+dead.name);addLog(uiText('combat.msg.challengeDone','挑戰完成，已停止自動狩獵。'),"good");if(!activitySettlement){renderCamp();saveGame(false)}return}target=null;if(releaseQueued&&!expedition&&!dungeon){performRelease();return}if(dead.bossRoom&&state.bossRoom){bossRoomReadyAt=now()+15000;renderCamp();$("sceneOverlay").textContent="首領重生倒數 15 秒"}else{const reborn=!dead.boss&&!dead.trial&&!dead.explicitChallenge&&autoRebirthAtBoundary();if(!reborn&&!huntBoundary()&&!lastSaveFailure)spawnMonster();}if(!lastSaveFailure&&(divineReceived||!auto||dead.boss||dead.world||dead.golden||now()-lastTimedSave>=30000)){lastTimedSave=now();saveGame(false,"戰鬥結算")}}
const huntMetricKeys=['ticks','kills','exp','gold','sales','supply','potions'];
let recordHuntWindow=null;
function recordHuntMetric(key,n){if(!["ticks","kills","exp"].includes(key))return;let cls=state.hero.classId,map=state.map,build=activeRecordBuild();if(!recordHuntWindow||recordHuntWindow.owner!==state||recordHuntWindow.cls!==cls||recordHuntWindow.map!==map||recordHuntWindow.build!==build){recordHuntWindow={owner:state,cls,map,build,ticks:0,kills:0,exp:0}}let w=recordHuntWindow;if(key==='ticks'&&w.ticks>=1200){for(let id of ['kills','exp']){let v=Math.round(w[id]*12);personalRecord(state,['hunt',cls,id,map].join(':'),v);personalRecord(state,['buildhunt',cls,build,id,map].join(':'),v)}w.ticks=w.kills=w.exp=0}if(['ticks','kills','exp'].includes(key))w[key]+=n}
function huntMetric(key,n=1){if(!auto||expedition||dungeon||!state||state.bossRoom||offlineLootBatch)return;recordHuntMetric(key,n);let all=state.huntMetrics||(state.huntMetrics={});let r=all[state.map]||(all[state.map]=Object.fromEntries(huntMetricKeys.map(k=>[k,0])));r[key]+=n}
function huntMetricRows(){let all=state.huntMetrics||{};return '<h4>'+localized('各地圖即時狩獵效率','Live hunt efficiency by region')+'</h4><p>'+localized('自 P36 起僅計即時野外自動狩獵，不含背景補算及離線；歷史統計可能混入舊版補算出售。淨額僅含擊殺、自動出售及自動補給，不等於總收支。','From P36, live automatic field hunting only; excludes background and offline settlement. Earlier records may include settlement sales. Net includes kill gold, automatic sales and resupply only.')+'</p>'+maps.filter(m=>all[m.id]).map(m=>{let r=all[m.id],hours=r.ticks/14400;return '<div class="notice"><b>'+escapeLog(regionName(m))+'</b><p>'+localized('有效狩獵 ','Active hunt ')+Math.floor(r.ticks/240)+localized(' 分鐘 · 擊殺 ',' min · Kills ')+r.kills+' · EXP '+r.exp+localized(' · 使用藥水 ',' · Potions used ')+r.potions+'</p><p>'+localized('擊殺收入 ','Kill gold ')+r.gold+localized(' · 出售 ',' · Sales ')+r.sales+localized(' · 補給 ',' · Resupply ')+r.supply+localized(' · 淨額 ',' · Net ')+(r.gold+r.sales-r.supply)+'</p><p>'+localized('每小時 EXP ','XP/hour ')+(hours>=1/60?Math.round(r.exp/hours):localized('樣本不足','Insufficient sample'))+localized(' · 每小時淨額 ',' · Net/hour ')+(hours>=1/60?Math.round((r.gold+r.sales-r.supply)/hours):localized('樣本不足','Insufficient sample'))+'</p></div>'}).join('')}
let selectedGear=new Set();
function selectedEntries(){return state.inventory.filter(e=>selectedGear.has(e.uid)&&DATA.items[e.item].slot)}
function bagFeedback(msg){let el=$('bagFeedback');if(el)el.textContent=msg;addLog(msg,'bad')}
function selectionSummary(){let entries=selectedEntries(),safe=entries.filter(manualGear).length;return '已勾選 '+entries.length+' 件｜可出售／分解 '+safe+' 件｜鎖定或不可處理 '+(entries.length-safe)+' 件'}
function updateSelection(){let el=$('selectionSummary');if(el)el.textContent=selectionSummary()}
function selectedAction(mode){let entries=selectedEntries();if(!entries.length){bagFeedback("尚未勾選裝備。");return}if(mode==='sell'||mode==='dismantle'){disposeGearBatch(entries.map(e=>e.uid),mode);return}if(!['locked','favorite'].includes(mode))return;entries.forEach(e=>e[mode]=true);saveGame(false);renderTab('inventory')}
function itemSourceRows(id){let out=[];for(const [key,[name,en]] of Object.entries(DATA.ecologyActivity)){if(id==='activitySeal_'+key)out.push(localized(name+'：對應玩法限定，50%（魔潮100波起每50波）',en+' : exclusive activity, 50% (endless every 50 waves from 100)'));}for(const map of maps){if(DATA.ecologyRoom[map.id]===id)out.push(regionName(map)+localized('：首領房間限定，1%',' : Boss room only, 1%'));if(DATA.ecologyField[map.id]&&id==='fieldSample_'+map.id)out.push(regionName(map)+localized('：野外限定，1%（含離線有效掉落判定）',' : Field only, 1% (eligible offline loot rolls)'));}if(id==="bossEmber")out.push("Lv.122 起：區域首領額外 1 個，精銳首領試煉 5 個（不含離線及活動）");for(let [mode,pool] of Object.entries(DATA.activityGear))if(pool.includes(id))out.push(mode==='dungeon'?'隨機遠征守衛擊敗：普通 1.5%／困難 4%／夢魘 8%，抽取一件（兩件等機率）':eventModes[mode].name+(mode==='endless'?'每50波':'成功通關')+'：普通 2.5%／困難 5%／地獄 9%／深淵 12%，無保底');if(id==='tideShard')out.push('無盡魔潮每10波：1件，100波起2件，500波起3件');if(id==='tideCore')out.push('無盡魔潮每50波：1件，500波起2件；百波首次突破額外獎勵');if(DATA.classRelicGear.includes(id))out.push("Lv.100 起區域首領 6%；暮星觀測臺、守誓之門、神聖領域野外魔物極低機率（含離線）（神聖領域普通 0.0002%、強力 0.0005%、精英 0.001%，其餘兩區減半）；18 件等機率，無保底");if(DATA.sanctumDivineGear.includes(id))out.push(DATA.divineGear.includes(id)?"Lv.100 起，失落之塔／死亡沙漠及神聖領域野外魔物，神聖池 0.005%，無保底。":"神聖領域限定，神聖池 0.005%，六件等機率，無保底。");if(id==='elementScroll')out.push('Lv.30 起擊敗任何首領（含野外、副本及活動首領）每次獨立 25%，一般首領無保底；世界首領固定 1 張，並另有 25% 首領掉落判定，因此可能額外再得 1 張');if(id==='goldenBox')out.push('世界首領、黃金魔物、藏寶事件固定掉落；可重複取得。黃金魔物出現率：手動 2%、自動 Lv.30 以下 2%、自動 Lv.30 起 1.5%（世界首領判定優先）；限野外普通魔物遭遇');if(id==='kalimaSeal')out.push('Lv.45 以上：擊敗任何區域首領，單次 30% 機率掉落（每次獨立判定；無保底）');for(let m of maps){if((m.exclusiveGear||[]).includes(id)){const percent=DATA.exclusiveBossGearChance*100,pool=m.exclusiveGear,affix=exclusiveBuildAffix[id],initial=DATA.bossAffixLabels[DATA.bossSingleAffix[id]];out.push(regionName(m)+'：Lv.100 野外區域首領限定，'+percent+'% '+(pool.length===1?'取得此裝備':'抽取一件（每件 '+percent/pool.length+'%）')+'，無保底'+(affix?'。新取得裝備必有'+(affix==='mastery'?'元素精通':'暴擊')+'詞綴':'')+(initial?localized('。新生成初始詞綴：'+initial[0]+'（可轉換；舊裝備不重抽）','. Initial generated affix: '+initial[1]+' (convertible; existing rolls unchanged)'):'') );}if(regionalBossMaterial(m,{id:m.boss,boss:true})===id)out.push(m.name+'：野外區域首領固定額外 1 件');if(bossRegionalBonus(m).includes(id))out.push(m.name+'：首領額外區域裝備池（35% 抽取一件）');for(let rank of ['普通','強力','精英']){let r=regionalMaterial(m,{id:m.monsters[0],rank});if(r&&r.id===id)out.push(m.name+'：'+rank+'魔物額外材料 '+Math.round(r.chance*100)+'%（精銳 '+Math.round(regionalMaterial(m,{id:m.monsters[0],rank,huntTier:'master'}).chance*100)+'%）')}if(m.drops.includes(id))out.push(m.name+'：強力／精英／首領掉落池'+(m.drops[0]===id?'；首領固定掉落':''))}for(let k of Object.keys(DATA.loot))if(DATA.loot[k].includes(id))out.push('通用掉落池：'+({ordinary:'普通',strong:'強力',elite:'精英',boss:'首領'}[k]||k));for(let r of Object.values(chaosRecipes))if(r.out===id)out.push('混沌工坊：Lv.'+r.level+'，產出 '+(r.qty||1)+' 件，'+r.gold+' 金幣');for(const [key,r] of Object.entries(materialExchangeStock))if((r.target||key)===id)out.push(refinementSourceText(r));if(shopStock.includes(id))out.push('商店：'+DATA.items[id].price+' 金幣');for(let m of maps)if(goldenBoxPool(m).includes(id))out.push(m.name+'：黃金寶箱卓越裝備池');if(Object.prototype.hasOwnProperty.call(tokenStock,id))out.push('遠征徽記兌換：'+tokenStock[id]+' 枚');if(['kalimaBlade','kalimaHelm','kalimaArmor','kalimaBoots'].includes(id))out.push('卡利瑪通關');if(['chaosCrystal'].includes(id))out.push('手動野外世界事件');if(['chaosCrystal','soulJewel'].includes(id))out.push('高難度副本額外獎勵');return out.length?out.join('；'):'未列入此查詢的特殊來源'}
function itemRecipeUses(id){return Object.values(chaosRecipes).filter(r=>Object.prototype.hasOwnProperty.call(r.materials,id)).map(r=>DATA.items[r.out].name+' ×'+(r.qty||1)+'（需 '+r.materials[id]+' 件，Lv.'+r.level+'，'+r.gold+' 金幣）').join('；')||'未列入混沌工坊材料配方（不代表沒有其他用途）'}
function itemOtherUses(id){let out=[];for(let [target,r] of Object.entries(materialExchangeStock))if(r.item===id)out.push(refinementSourceText(r)+' → '+itemName({item:r.target||target}));if(id==='survivorBadge')out.push('快捷服務 → 試煉徽記兌換');for(let d of Object.values(legacyTrainingDefs))if(d.item===id)out.push(localized("遠征研修：","Expedition training: ")+localized(d.name,d.english||d.name)+"（Lv."+(d.level||100)+"）");for(let [tier,r] of Object.entries(wingRecipes)){if(Object.prototype.hasOwnProperty.call(r.materials,id))out.push('翅膀 '+tier+' → '+(Number(tier)+1)+' 階：需 '+r.materials[id]+' 件，角色 Lv.'+r.level+'，培養 Lv.'+r.training+'，'+r.gold+' 金幣')}let jewel={blessingJewel:'祝福強化：+0 至 +5 裝備，每次 1 顆，必成',soulJewel:'靈魂強化：+6 至 +11 裝備，每次 1 顆，失敗保留裝備',lifeJewel:'生命強化：每件裝備最多 5 次，每次 1 顆',elementScroll:'元素精通：角色 Lv.30，每階 1 張，最高 10 階',goldenBox:'開啟黃金寶箱：依當前區域裝備池取得卓越裝備',trialSeal:'血色城堡：每次入場 1 張，基礎 Lv.'+eventModes.castle.level,kalimaSeal:'卡利瑪：每次入場 1 張，基礎 Lv.'+eventModes.kalima.level};if(Object.prototype.hasOwnProperty.call(jewel,id))out.push(jewel[id]);let item=DATA.items[id];if(item&&item.type==='gem'){let lv=Number(item.name.slice(-1));out.push('裝備鑲嵌：每次 1 顆');if(lv>=1&&lv<5)out.push('寶石合成：3 顆換 1 顆下一階寶石')}return out.join('；')||'未列入其他養成用途（不代表無用途）'}
function openItemSources(){showModal('物品來源與配方查詢','<p>選擇物品查看已知來源、混沌配方及其他養成用途。</p><select id="sourceItem">'+Object.keys(DATA.items).map(id=>'<option value="'+id+'">'+DATA.items[id].name+'</option>').join('')+'</select><p id="sourceResult"></p>');let q=$('sourceItem');let update=()=>$('sourceResult').textContent='來源：'+itemSourceRows(q.value)+'｜混沌配方用途：'+itemRecipeUses(q.value)+'｜其他養成用途：'+itemOtherUses(q.value);q.onchange=update;update()}
function autoSupplyPolicy(){return state.autoSupply||{enabled:false,hp:10,mp:10}}
function autoClaimEnabled(){return typeof state.autoClaim==='boolean'?state.autoClaim:autoSupplyPolicy().enabled}
// Opt-in existing bag cleanup; score rules only, never discard via loot filter.
function autoCleanBag(){let p=huntPolicy();if(p.potentialOnly!==true||state.autoCleanBag!==true||(!validScoreLimit(p.scoreLimit)&&!validScoreLimit(p.dismantleScoreLimit))||lastSaveFailure==='SaveConflict')return 0;let context=new Map(),potentialContext={memo:state.smartAutoEquip===true&&state.inventory.length>=32?new Map():null},entries=[];for(let e of state.inventory){if(e.qty!==1||!DATA.items[e.item]?.slot||scoreProtected(e))continue;let action=scoreBelow(e,p.scoreLimit,context)?'sell':scoreBelow(e,p.dismantleScoreLimit,context)?'dismantle':null;if(action&&!autoPotentialProtected(e,potentialContext))entries.push([e,action]);if(entries.length>=20)break}if(!entries.length)return 0;let snapshot=JSON.stringify(state),gold=0,count=0;for(let [e,action] of entries){let g=action==='sell'?Math.max(1,Math.floor((DATA.items[e.item].price||10)*.5)):0;if(!Number.isSafeInteger(state.hero.gold+g))continue;let i=state.inventory.indexOf(e);if(i<0)continue;state.inventory.splice(i,1);if(action==='dismantle'&&!giveItem('ironOre',1,{source:'背包自動分解',map:currentMap().name})){state.inventory.splice(i,0,e);continue}let r=state.registry[e.uid];if(r){r.status=action==='sell'?'sold':'dismantled';(r.history||(r.history=[])).push('背包自動整理')}if(g){goldChange(g,'sale');huntStats().sold++;huntStats().gold+=g;usageAdd('autoSellGear');gold+=g}else usageAdd('autoDismantleGear');count++}if(!count)return 0;if(!saveGame(false)){state=JSON.parse(snapshot);return 0}for(let [e] of entries)if(!state.inventory.includes(e))selectedGear.delete(e.uid);addLog('背包自動整理：'+count+' 件，金幣 '+gold+'。','good');return count}
// P52: automatic inventory operations are committed before the next hunt action.
function huntInventoryCandidate(store, potions, other){
 if(store&&state.autoWarehouse){const totals=new Map(),keep=state.materialKeep===undefined?99:state.materialKeep;for(const e of state.inventory)totals.set(e.item,(totals.get(e.item)||0)+e.qty);const candidates=state.inventory.filter(e=>DATA.items[e.item]?.type==='material'&&!DATA.items[e.item].slot&&!e.locked&&!e.favorite&&totals.get(e.item)>keep);if(candidates.length){const b=warehouse(),cap=sharedLocalCapacity();if(b.length<cap||candidates.some(e=>b.some(x=>stackMatch(x,e)&&x.qty<stackLimit(e.item))))return true;}}
 if(!potions&&!other)return false;
 const free=bagCapacity()-state.inventory.length,rooms=new Map();
 return (state.pendingLoot||[]).some(e=>{const it=DATA.items[e.item],potion=e.item==='healthPotion'||e.item==='manaPotion';if(!it||e.qty<=0||!((potions&&potion)||other))return false;const reserve=potions&&potion?0:2;if(free>reserve)return true;if(it.slot||e.locked||e.favorite)return false;if(!rooms.has(e.item))rooms.set(e.item,stackRoom(e.item));return rooms.get(e.item)>0;});
}
function commitHuntInventory(store,potions,other){
 if(!huntInventoryCandidate(store,potions,other))return true;
 if(!mainWritable||checkExternalSave()){auto=false;return false;}
 const snapshot=JSON.parse(JSON.stringify(state));let moved=0,claimed=0;
 try{if(store)moved=autoStoreMaterials();if(potions)claimed+=collectPending(undefined,'healthPotion')+collectPending(undefined,'manaPotion');if(other)claimed+=collectPending(undefined,undefined,2);if(!moved&&!claimed)return true;if(!saveGame(false,'自動存倉與補領'))throw Error('save');}
 catch(e){restoreStateSnapshot(snapshot);auto=false;addLog(localized('自動存倉／補領未保存，已還原本次物品轉移。','Automatic storage/claim not saved; item transfers rolled back.'),'bad');return false;}
 if(moved)addLog(combatMessage('combat.msg.autoStore','自動存倉：{amount} 件材料。',{amount:moved}),'good');if(claimed)addLog(combatMessage('combat.msg.autoClaim','自動補領：{amount} 件。',{amount:claimed}),'good');return true;
}
function huntBoundary(){
 if(!auto||expedition||target)return false;autoCleanBag();if(lastSaveFailure)return true;
 const p=autoSupplyPolicy(),claim=autoClaimEnabled();
 if(!commitHuntInventory(true,p.enabled||claim,!p.enabled&&claim))return true;
 if(!p.enabled)return false;
 let goal=state.supply||{hp:30,mp:30};let low=usablePotionCount('healthPotion')<=p.hp||usablePotionCount('manaPotion')<=p.mp;
 if(!low)return claim&&!commitHuntInventory(false,false,true);
 let map=state.map,priorGold=state.hero.gold;auto=false;combatCounter=0;playerGuard=0;state.inCamp=true;state.map='lorencia';renderCamp();let failure=supplyFailure(goal,p);
 if(failure||!resupply(goal.hp,goal.mp)){addLog('自動補給停止：'+(failure||'補給未完成，請檢查設定。'),'bad');if(!lastSaveFailure)saveGame(false);return true;}
 // The purchase has already committed in camp. Roll back only the uncommitted return/claim.
 const supplied=JSON.parse(JSON.stringify(state));
 try{if(claim)collectPending(undefined,undefined,2);let h=state.hero;h.hp=h.maxHp;h.mp=h.maxMp;state.map=map;state.inCamp=false;auto=true;huntMetric('supply',priorGold-h.gold);if(!saveGame(false,'自動補給返回'))throw Error('save');}
 catch(e){restoreStateSnapshot(supplied);auto=false;addLog(localized('補給已保存，但返回狩獵未保存；角色留在營地。','Supplies saved, but return to hunting not saved; character remains in camp.'),'bad');return true;}
 addLog(uiText('combat.msg.supplyDone','自動補給完成，返回原狩獵區域。'),'good');return false;
}
function huntPolicy(){return state.huntPolicy||{sell:false,filter:'all'}}
function huntStats(){return state.huntStats||(state.huntStats={sold:0,gold:0,skipped:0})}
function validScoreLimit(n){return Number.isFinite(n)&&n>=0&&n<=1e9}
const SCORE_GROUPS=[['rare','稀有'],['epic','史詩'],['legendary','傳說'],['set','套裝'],['enhance','強化'],['special','特殊']];
function scoreAllow(k){return state.scoreAllow&&typeof state.scoreAllow==='object'?state.scoreAllow[k]===true:state.scoreRelaxed===true}
function scoreProtectionReasons(e){if(e&&DATA.classRelicGear.includes(e.item))return [localized("聖物保護","Relic protection")];if(!e||!DATA.items[e.item]?.slot)return ['非裝備'];return manualGear(e)?[]:['鎖定或不可處理']}
function scoreProtected(e){return scoreProtectionReasons(e).length>0}
function pendingScoreDiagnostics(){let limit=huntPolicy().scoreLimit,enabled=validScoreLimit(limit),out={gear:0,protected:0,eligible:0,other:0,reasons:{},enabled,limit},context=new Map();for(let e of state.pendingLoot||[]){if(!DATA.items[e.item]?.slot)continue;out.gear++;let reasons=scoreProtectionReasons(e);if(reasons.length){out.protected++;for(let r of reasons)out.reasons[r]=(out.reasons[r]||0)+1}else if(enabled&&e.qty===1&&scoreBelow(e,limit,context))out.eligible++;else out.other++}return out}
function pendingScoreDiagnosticsRows(){let d=pendingScoreDiagnostics();return '<details class="pending-detail"><summary>'+escapeLog(combatMessage("loot90.diagnosis","待補領評分清理診斷（{count} 件裝備）",{count:d.gear}))+'</summary><p class="muted">'+escapeLog(combatMessage("loot90.current","目前門檻：{limit}；依目前設定估算，非歷史掉落原因。",{limit:d.enabled?d.limit:uiText("loot90.unset","未設定")}))+'</p><div class="inventory-overview">'+[[uiText("loot90.protected","鎖定或不可處理"),d.protected],[uiText("loot90.eligible","符合門檻"),d.eligible],[uiText("loot90.other","其餘未符合"),d.other]].map(([k,v])=>'<div class="inventory-metric"><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div><p class="muted">'+escapeLog(uiText("loot90.overlap","保護原因可重疊，以下數量不可直接相加。"))+'</p>'+Object.entries(d.reasons).map(([k,v])=>'<div class="itemrow"><span>'+escapeLog(k==='鎖定或不可處理'?uiText('loot90.protected','鎖定或不可處理'):k)+'</span><b>'+escapeLog(combatMessage('pending89.items','{count} 件',{count:v}))+'</b></div>').join('')+'<p class="muted">'+escapeLog(uiText("loot90.diagnosisNote","診斷不會出售物品；請使用評分出售確認操作。"))+'</p></details>'}
function scoreOptions(){return ''}
function scoreBelow(e,n,context){if(!validScoreLimit(n)||scoreProtected(e))return false;let r=gearRatings(e,context,'potential');return !!r&&Number.isFinite(r.potential)&&Number(r.potential.toFixed(1))<n}
function scoreSaleEntries(list,n,limit=Infinity){let context=new Map(),out=[];for(let e of list){if(out.length>=limit)break;if(e.qty===1&&scoreBelow(e,n,context))out.push(e)}return out}
function scoreSale(where,n,limit=Infinity){if(combatLocked()||!['inventory','pendingLoot','warehouse'].includes(where)||!validScoreLimit(n)||!(limit===Infinity||Number.isSafeInteger(limit)&&limit>0))return 0;let entries=scoreSaleEntries(state[where],n,limit),gold=entries.reduce((a,e)=>a+Math.max(1,Math.floor((DATA.items[e.item].price||10)*.5)),0);let protectedCount=state[where].filter(e=>DATA.items[e.item]?.slot&&scoreProtected(e)).length;if(!entries.length){alert(combatMessage("loot90.noSale","沒有符合門檻的可出售裝備。鎖定或不可處理：{count} 件（全部評分）。",{count:protectedCount}));return 0}if(!Number.isSafeInteger(state.hero.gold+gold)||!confirm(combatMessage("loot90.saleConfirm","出售 {count} 件潛力評分低於 {limit} 的可處理裝備？收益 {gold} 金幣。鎖定或不可處理：{protected} 件（全部評分，不會出售）。",{count:entries.length,limit:n,gold,protected:protectedCount})))return 0;let snapshot=JSON.stringify(state),selection=[...selectedGear];let ids=new Set(entries.map(e=>e.uid));state[where]=state[where].filter(e=>!ids.has(e.uid));goldChange((gold),'sale');for(let e of entries){selectedGear.delete(e.uid);let r=state.registry[e.uid];if(r){r.status='sold';(r.history||(r.history=[])).push('評分出售')}}usageAdd(where==='pendingLoot'?'pendingSell':'sellGear',entries.length);if(!saveGame(false)){state=JSON.parse(snapshot);selectedGear.clear();selection.forEach(id=>selectedGear.add(id));return 0}return entries.length}
function pendingPotentialEntries(list,n,mode,context=new Map(),limit=Infinity){if(!validScoreLimit(n)||!['sell','dismantle','take'].includes(mode))return [];let out=[];for(let e of list){if(out.length>=limit)break;if(e.qty!==1||!DATA.items[e.item]?.slot)continue;if(mode!=='take'){if(scoreBelow(e,n,context))out.push(e);continue}let r=gearRatings(e,context,'potential');if(r&&Number.isFinite(r.potential)&&Number(r.potential.toFixed(1))>=n)out.push(e)}return out}
function pendingPotentialAction(mode,n){if(combatLocked()||!['sell','dismantle','take'].includes(mode)||!validScoreLimit(n))return 0;let entries=pendingPotentialEntries(state.pendingLoot,n,mode,new Map(),mode==='take'?Math.max(0,bagCapacity()-state.inventory.length):Infinity);if(!entries.length)return 0;let gold=entries.reduce((a,e)=>a+Math.max(1,Math.floor((DATA.items[e.item].price||10)*.5)),0),qty=entries.reduce((a,e)=>a+1+(e.enhance||0),0);if(mode==='sell'&&!Number.isSafeInteger(state.hero.gold+gold))return 0;if(!confirm((mode==='sell'?combatMessage("loot90.pendingSell","出售 {count} 件裝備？ 收益 {gold} 金幣",{count:entries.length,gold}):mode==='dismantle'?combatMessage("loot90.pendingDismantle","分解 {count} 件裝備？ 收益 {qty} 鐵礦",{count:entries.length,qty}):combatMessage("loot90.pendingTake","取出 {count} 件裝備？",{count:entries.length}))))return 0;let snapshot=JSON.stringify(state),ids=new Set();for(let e of entries){if(mode==='take'&&!movePending(e))continue;ids.add(e.uid);if(mode!=='take'){let r=state.registry[e.uid];if(r){r.status=mode==='sell'?'sold':'dismantled';(r.history||(r.history=[])).push('待補領潛力整理')}}}state.pendingLoot=state.pendingLoot.filter(e=>!ids.has(e.uid));if(mode==='sell')goldChange(gold,'sale');if(mode==='dismantle'&&!giveItem('ironOre',qty,{source:'補領裝備分解'})){let left=qty;while(left>0){let n=Math.min(left,stackLimit('ironOre'));queuePending({uid:uid(),item:'ironOre',qty:n,origin:{source:'補領裝備分解'}});left-=n}};usageAdd(mode==='sell'?'pendingSell':mode==='dismantle'?'pendingDismantle':'pendingCollect',ids.size);if(!saveGame(false)){state=JSON.parse(snapshot);return 0}return ids.size}
let pendingPotentialInputs={sell:'',dismantle:'',take:''};
function pendingPotentialPanel(){return '<section class="pending-cleanup"><strong>'+escapeLog(uiText("loot90.quick","待補領快速整理"))+'</strong>'+[['sell',uiText("loot90.sellLabel","出售低於潛力")],['dismantle',uiText("loot90.dismantleLabel","分解低於潛力")],['take',uiText("loot90.takeLabel","取出大於等於潛力")]].map(([k,label])=>'<div class="score-tools"><label>'+escapeLog(label)+' <input id="pending-potential-'+k+'" type="number" min="0" max="1000000000" step="0.1" value="'+escapeLog(pendingPotentialInputs[k])+'"></label><button data-pendingpotential="'+k+'">'+(k==='sell'?uiText('pending89.sell','出售'):k==='dismantle'?uiText('pending89.dismantle','分解'):uiText('loot90.take','取出'))+'</button></div>').join('')+'<small>'+escapeLog(uiText("loot90.quickNote","出售與分解不經背包；鎖定裝備保留。取出至背包滿為止。"))+'</small></section>'}
function scoreSalePanel(where){return '<div class="score-tools"><label>'+escapeLog(uiText("loot90.below","潛力評分低於"))+' <input id="score-'+where+'" type="number" min="0" max="1000000000" step="0.1" placeholder="'+escapeLog(uiText("loot90.threshold","輸入門檻"))+'"></label><label>'+escapeLog(uiText("loot90.maximum","最多件數"))+' <input id="score-count-'+where+'" type="number" min="1" step="1" placeholder="'+escapeLog(uiText("loot90.allBlank","留空全部"))+'"></label><button id="sell-'+where+'">'+escapeLog(uiText("loot90.previewSell","預覽並出售"))+'</button><small>'+escapeLog(uiText("loot90.saleNote","鎖定及穿戴裝備不處理；等於門檻保留。"))+'</small></div>'}
// P95: automatic disposal is subordinate to long-term equipment potential when
// smart auto-equip is enabled. No persistent lock, no pending scan, no actual equip.
const autoPotentialPerf={checked:0,kept:0,reused:0};
function autoPotentialProtected(e,context={}){
 if(state.smartAutoEquip!==true||e.qty!==1)return false;
 const slot=DATA.items[e.item]?.slot;if(!slot)return false;
 autoPotentialPerf.checked++;
 const old=state.equipment[slot];
 // A locked worn item or a current level restriction must not hide future potential.
 // Keep missing set pieces as individual utility may not capture group bonuses.
 let keep=!!(e.favorite||!old||(pendingExpirySetGear.has(e.item)&&old.item!==e.item));
 if(!keep){
  // Only the synchronous, read-only bag scan supplies a memo. No cross-scan reuse.
  const memo=context.memo,key=memo?smartEquipScoreKey(e,smartEquipMode()==='power'):null;
  if(memo&&memo.has(key)){autoPotentialPerf.reused++;keep=memo.get(key);if(keep)autoPotentialPerf.kept++;return keep;}
  const score=eq=>classUtilityScore(eq,smartEquipStrategy());
  if(!Object.prototype.hasOwnProperty.call(context,'base'))context.base=score(state.equipment);
  const next=score({...state.equipment,[slot]:e});
  keep=!Number.isFinite(context.base)||!Number.isFinite(next)||next>context.base+1e-7;
  // A power-mode candidate that improves current strategy utility is also worth keeping.
  if(!keep&&smartEquipMode()==='power'){
   const power=eq=>classUtilityScore(eq,smartEquipStrategy(),target,true);
   if(!Object.prototype.hasOwnProperty.call(context,'powerBase'))context.powerBase=power(state.equipment);
   const powerNext=power({...state.equipment,[slot]:e});
   keep=!Number.isFinite(context.powerBase)||!Number.isFinite(powerNext)||powerNext>context.powerBase+1e-7;
  }
  if(memo&&memo.size<256)memo.set(key,keep);
 }
 if(keep)autoPotentialPerf.kept++;
 return keep;
}
function huntLootDecision(e,offline=false){if((!auto&&!offline)||expedition)return 'keep';let p=huntPolicy();if(p.potentialOnly!==true)return 'keep';let action=scoreBelow(e,p.scoreLimit)?'sell':scoreBelow(e,p.dismantleScoreLimit)?'dismantle':'keep';return action!=='keep'&&autoPotentialProtected(e)?'keep':action}
function huntMode(p){if(p.smart==='sell'||p.smart==='dismantle')return p.smart;if(p.smart==='mark')return 'keep';return p.sell?'sell':p.filter==='rare'?'rare':p.filter==='uncommon'?'uncommon':'keep'}
function huntModePolicy(mode){return {sell:mode==='sell',filter:['rare','uncommon'].includes(mode)?mode:'all',smart:mode==='sell'||mode==='dismantle'?mode:mode==='keep'?'mark':'legacy'}}
function openHuntPolicy(){let p=huntPolicy(),t=huntStats(),r=autoSupplyPolicy();showModal('狩獵掉落管理',veteranFieldControls()+'<div class="setting"><label><input id="autoMapEnabled" type="checkbox" '+(state.autoMap===true?'checked':'')+'> '+escapeLog(uiText("loot90.smart","智慧地圖選擇"))+'</label><small>'+escapeLog(uiText("loot90.smartNote","開始狩獵、輪迴或死亡續戰後立即評估，其後每 10 次野外擊殺評估符合等級的地圖（含未探索區域），依戰力與現有補給調整。手動選圖不會變更此設定；若要固定地圖，請取消勾選並儲存。"))+'</small><small>'+(state.autoMap===true?autoMapStatus():localized("智慧選圖已關閉","Smart map disabled"))+'</small><label><input id="autoRebirthEnabled" type="checkbox" '+(state.autoRebirth===true?'checked':'')+'> '+escapeLog(uiText("loot90.rebirth","自動輪迴"))+'</label><small>'+localized('達條件後於安全狩獵結算輪迴（重置等級）；週月挑戰不阻擋。','Rebirth at a safe hunting boundary (resets level); weekly and monthly progress does not block it.')+'</small><small id="autoRebirthStatus">'+escapeLog(rebirthStatus())+'</small><label><input id="autoRebirthStow" type="checkbox" '+(state.autoRebirthStow===true?'checked':'')+'> '+escapeLog(uiText("loot90.stow","輪迴時將不符等級的裝備移入背包"))+'</label><small>'+escapeLog(uiText("loot90.stowNote","背包空間不足時暫緩輪迴，繼續原狩獵。"))+'</small></div><p>'+escapeLog(uiText("loot90.scope","僅自動野外狩獵的普通掉落適用；材料保留；裝備依潛力評分門檻處理。"))+'</p><section class="hunt-score-panel"><h4>'+escapeLog(uiText("loot90.autoPotential","潛力評分自動處理"))+'</h4><div class="hunt-score-grid"><label for="huntScore"><span>'+escapeLog(uiText("loot90.sellBelow","自動出售潛力評分低於"))+'</span><input id="huntScore" type="number" min="0" max="1000000000" step="0.1" value="'+(p.potentialOnly===true&&validScoreLimit(p.scoreLimit)?p.scoreLimit:'')+'" placeholder="'+escapeLog(uiText("loot90.disabled","留空停用"))+'"></label><label for="huntDismantleScore"><span>'+escapeLog(uiText("loot90.dismantleBelow","自動分解潛力評分低於"))+'</span><input id="huntDismantleScore" type="number" min="0" max="1000000000" step="0.1" value="'+(p.potentialOnly===true&&validScoreLimit(p.dismantleScoreLimit)?p.dismantleScoreLimit:'')+'" placeholder="'+escapeLog(uiText("loot90.disabled","留空停用"))+'"></label></div><p>'+escapeLog(uiText("loot90.rules","線上及離線普通狩獵適用。低於門檻才處理；留空停用；同時符合時出售優先。分解取得鐵礦。"))+'</p><p>'+escapeLog(uiText("loot90.reset","更新後請重新設定門檻。"))+'</p><label><input id="autoCleanBag" type="checkbox" '+(state.autoCleanBag===true?'checked':'')+'> '+escapeLog(uiText("loot90.cleanBag","自動整理背包既有裝備（每次最多20件）"))+'</label><p>'+escapeLog(uiText("loot90.cleanNote","預設關閉；野外自動狩獵擊殺後依上述評分門檻整理。"))+'</p></section><p>'+escapeLog(uiText("loot90.locked","鎖定及穿戴裝備不會自動處理。"))+'</p><p>'+escapeLog(uiText('smart95.protection','啟用智慧自動換裝時，優先保留有換裝潛力的裝備；待補領期限及手動清理規則不變。'))+'</p><p>'+escapeLog(combatMessage("loot90.totals","累計自動出售 {sold} 件 · 自動分解 {dismantled} 件 · 收益 {gold} 金幣 · 略過 {skipped} 件",{sold:t.sold,dismantled:state.usageStats?.counts?.autoDismantleGear||0,gold:t.gold,skipped:t.skipped}))+'</p>'+huntMapEstimateRows()+huntMetricRows()+'<div class="service-actions"><button id="huntModeSettings">'+localized('狩獵模式設定','Hunt mode settings')+'</button></div><h4>'+escapeLog(uiText("loot90.claim","自動補領"))+'</h4><label><input id="autoClaim" type="checkbox" '+(autoClaimEnabled()?'checked':'')+'> '+escapeLog(uiText("loot90.claimRule","整理背包及野外擊殺後自動補領（普通道具預留兩格）"))+'</label><h4>'+escapeLog(uiText("loot90.store","自動材料存倉"))+'</h4><label><input id="autoWarehouse" type="checkbox" '+(state.autoWarehouse?'checked':'')+'> '+escapeLog(uiText("loot90.storeRule","野外擊殺後將超額材料存入倉庫"))+'</label><label>'+escapeLog(uiText("loot90.keep","每種材料背包保留"))+' <input id="materialKeep" type="number" min="0" max="999999" value="'+(state.materialKeep===undefined?99:state.materialKeep)+'"></label><h4>'+escapeLog(uiText("loot90.resupply","自動回城補給"))+'</h4><label><input id="autoSupply" type="checkbox" '+(r.enabled?'checked':'')+'> '+escapeLog(uiText("loot90.resupplyOn","啟用（僅野外擊殺後）"))+'</label><p>'+escapeLog(uiText("loot90.resupplyNote","低於或等於以下庫存時補給，目標沿用商店一鍵補給（預設各30瓶）。"))+'</p><label>'+escapeLog(uiText("loot90.hp","生命"))+' <input id="autoHp" type="number" min="0" max="7919" value="'+r.hp+'"></label><label>'+escapeLog(uiText("loot90.mp","魔力"))+' <input id="autoMp" type="number" min="0" max="7919" value="'+r.mp+'"></label><p id="huntSaveFeedback" role="status" aria-live="polite"></p><button id="huntApply">'+escapeLog(uiText("loot90.save","儲存設定"))+'</button>');for(const tier of Object.keys(fieldDifficultyLabels))$('fieldTier-'+tier).onclick=()=>{
 const map=currentMap(),result=$('fieldVeteranResult');
 const changed=tier==='master'?setFieldDifficulty(map,tier):setVeteranField(map,tier==='veteran');
 if(!changed){result.textContent=uiText("loot90.tierFail","無法切換難度，請停止戰鬥並確認存檔。");return;}
 for(const key of Object.keys(fieldDifficultyLabels))$('fieldTier-'+key).disabled=!fieldTierAvailable(map,key)||tier===key;
 result.textContent=fieldDifficultyText(map);
};$('huntModeSettings').onclick=()=>offlineSettingsModal(openHuntPolicy);$('huntApply').onclick=()=>{let hp=Number($('autoHp').value),mp=Number($('autoMp').value),goal=state.supply||{hp:30,mp:30};if(![hp,mp].every(n=>Number.isInteger(n)&&n>=0&&n<7920)||($('autoSupply').checked&&(hp>=goal.hp||mp>=goal.mp))){addLog(uiText('combat.msg.supplyThreshold','補給門檻必須低於目標庫存。'),'bad');return}let keep=Number($('materialKeep').value);if(!Number.isInteger(keep)||keep<0||keep>999999){addLog(uiText('combat.msg.materialQtyInvalid','材料保留數量無效。'),'bad');return}let raw=$('huntScore').value.trim(),limit=raw===''?null:Number(raw);if(limit!==null&&!validScoreLimit(limit)){addLog(uiText('combat.msg.scoreInvalid','評分門檻無效。'),'bad');return}let dr=$('huntDismantleScore').value.trim(),dl=dr===''?null:Number(dr);if(dl!==null&&!validScoreLimit(dl)){addLog(uiText('combat.msg.dismantleScoreInvalid','分解評分門檻無效。'),'bad');return}let allow={};if((limit!==null||dl!==null)&&!confirm(uiText("loot90.confirm","確認啟用潛力評分自動處理？稀有、套裝及強化裝備也可能被處理。")))return;let prior=Object.fromEntries(['autoMap','autoRebirth','autoRebirthStow','autoCleanBag','scoreAllow','autoResumeHunt','autoWarehouse','materialKeep','autoClaim','autoSupply','huntPolicy','recommendationConfigured'].map(k=>[k,state[k]]));state.recommendationConfigured={...state.recommendationConfigured,map:true,rebirth:true,supply:true};state.autoMap=$('autoMapEnabled').checked;state.autoRebirth=$('autoRebirthEnabled').checked;state.autoRebirthStow=$('autoRebirthStow').checked;lastAutoRebirthBlock='';state.autoCleanBag=$('autoCleanBag').checked;state.scoreAllow=allow;state.autoWarehouse=$('autoWarehouse').checked;state.materialKeep=keep;state.autoClaim=$('autoClaim').checked;state.autoSupply={enabled:$('autoSupply').checked,hp,mp};state.huntPolicy={potentialOnly:true,sell:false,filter:'all'};if(limit!==null)state.huntPolicy.scoreLimit=limit;if(dl!==null)state.huntPolicy.dismantleScoreLimit=dl;if(!saveGame(false)){for(let [k,v] of Object.entries(prior)){if(v===undefined)delete state[k];else state[k]=v} $('huntSaveFeedback').textContent=uiText("loot90.saveFail","儲存失敗：已恢復原設定，請匯出備份並排查存檔問題。");return}discoveryDone("loot");closeModal()}}
function fieldLoot(id,origin,offline=false){if((!auto&&!offline)||expedition||!DATA.items[id].slot)return receiveLoot(id,origin);let e={uid:uid(),item:id,qty:1,enhance:0,origin,created:now(),history:[]};rollGear(e);rollExcellent(e,origin);let decision=huntLootDecision(e,offline);if(decision==='sell'){let g=Math.max(1,Math.floor((DATA.items[id].price||10)*.5));goldChange((g),'sale');huntStats().sold++;usageAdd("autoSellGear");huntStats().gold+=g;huntMetric('sales',g);addLog('自動出售 '+itemName(e)+'：'+g+' 金幣');return false}if(decision==='dismantle'){usageAdd('autoDismantleGear');receiveLoot('ironOre',{source:'智慧分解',map:currentMap().name});addLog('智慧分解 '+itemName(e)+'：1 鐵礦');return false}if(decision==='skip'){huntStats().skipped++;addLog('略過 '+itemName(e));return false}if(canReceive(id,1)){state.inventory.push(e);state.registry[e.uid]={uid:e.uid,item:id,created:e.created,origin,owner:state.hero.name,status:'valid',history:['取得：'+origin.source]};return true}queuePending(e);addLog('背包已滿，'+itemName(e)+' 已暫存。','rare');return false}
// Merge only plain stacks with identical metadata; never merge equipment or protected items.
const PENDING_EXPIRY_HOUR=3600000,PENDING_EXPIRY_DAYS=7;
// Announce at least seven days before this date. If publication slips, move the date before deploying.
const PENDING_CAP_START=Date.parse('2026-12-17T00:00:00+08:00'),PENDING_CAP_LIMIT=1000;
const PENDING_CAP_FIRST_BUCKET=PENDING_CAP_START/PENDING_EXPIRY_HOUR+PENDING_EXPIRY_DAYS*24+1;
function pendingCapActive(at=now()){return at>=PENDING_CAP_START}
function pendingCapCohort(e,at=now()){const until=pendingExpiryBucket(e);return pendingCapActive(at)&&until>=PENDING_CAP_FIRST_BUCKET&&until<=Math.ceil(at/PENDING_EXPIRY_HOUR)+PENDING_EXPIRY_DAYS*24+(at===PENDING_CAP_START?1:0)&&pendingExpiryEligible(e)}
function pendingCapNotice(at=now()){
 const date=new Date(PENDING_CAP_START+8*PENDING_EXPIRY_HOUR).toISOString().slice(0,16).replace('T',' ');
 return localized('待補領容量新制'+(pendingCapActive(at)?'已生效':'預告')+'：'+date+'（台灣時間）起新增的一般物品上限 '+PENDING_CAP_LIMIT+' 筆，超額優先回收低品質、低評分、較早入列物品；預告期及舊物品不受容量限制，原有到期規則不變，聖物及受保護物品不回收。','Pending loot cap '+(pendingCapActive(at)?'active':'notice')+': from '+date+' (UTC+8), '+PENDING_CAP_LIMIT+' new eligible entries; lower rarity, lower rating, then oldest entries recovered first. Earlier entries are exempt from the cap; existing expiry rules and protected items are unchanged.');
}
const pendingExpirySetGear=new Set(Object.values(DATA.sets).flatMap(d=>d.pieces));
function pendingExpiryEligible(e){
 const it=e&&DATA.items[e.item];
 if(!it||!Number.isFinite(it.price)||it.price<=0||it.bound||e.bound||e.locked||e.favorite||e.enhance||e.gem||e.excellent||e.lucky||e.lifeBonus||e.pendingReforge||(e.specials&&e.specials.length))return false;
 if(it.slot)return e.qty===1&&it.rarity!=='divine'&&!pendingExpirySetGear.has(e.item)&&!DATA.classRelicGear.includes(e.item);
 // Only ordinary materials and consumables. Keep jewels, seals, samples, gems and quest rewards.
 return (it.type==='material'||it.type==='consumable')&&(!it.rarity||it.rarity==='common')&&Number.isSafeInteger(e.qty)&&e.qty>0;
}
function validPendingExpiry(v){return Number.isSafeInteger(v)&&v>0&&v<=2400000000}
function pendingExpiryHour(e){return validPendingExpiry(e.pendingUntil)&&pendingExpiryEligible(e)?e.pendingUntil:0}
function pendingExpiryBucket(e){return validPendingExpiry(e.pendingUntil)?e.pendingUntil:0}
function pendingExpiryNew(e,at=now()){const copy={...e};delete copy.pendingUntil;if(pendingExpiryEligible(copy))copy.pendingUntil=Math.ceil(at/PENDING_EXPIRY_HOUR)+PENDING_EXPIRY_DAYS*24+(at===PENDING_CAP_START?1:0);return copy}
function withoutPendingExpiry(e){if(!e||e.pendingUntil===undefined)return e;const copy={...e};delete copy.pendingUntil;return copy}
function pendingExpiryMode(){return state.pendingExpiryMode==='dismantle'?'dismantle':'sell'}
let pendingExpiryOwner=null,pendingExpiryNext=0,pendingExpiryLast=null,pendingCapNext=0,pendingCapDirty=false;
// P67: group by rarity; rate only the boundary group that actually needs selection.
const pendingRecoveryRarity={common:0,uncommon:2,rare:3,epic:4,legendary:5,divine:6};
function pendingRecoveryPriority(e){const it=DATA.items[e.item];return it.slot?(pendingRecoveryRarity[it.rarity]??5):1}
function pendingRecoveryOrder(candidates,excess){
 const groups=Array.from({length:7},()=>[]),out=[];
 for(const row of candidates)groups[pendingRecoveryPriority(row.e)].push(row);
 const age=(a,b)=>a.e.pendingUntil-b.e.pendingUntil||((Number.isFinite(a.e.created)?a.e.created:0)-(Number.isFinite(b.e.created)?b.e.created:0))||a.i-b.i;
 for(const group of groups){
  if(excess<=0)break;
  if(group.length>excess){
   const context=new Map(),memo=new Map();
   for(const row of group){const e=row.e,it=DATA.items[e.item];
    if(!it.slot){row.rating=Math.max(1,Math.floor(it.price*.5))*e.qty;continue}
    // Eligible gear has no enhancements, special affixes, gems or other invested attributes.
    const key=JSON.stringify([e.item,e.roll||1,e.affixes||{}]);
    let score=memo.get(key);if(score===undefined){score=gearRatings(e,context,'potential')?.potential;if(!Number.isFinite(score))score=Infinity;if(memo.size<256)memo.set(key,score)}row.rating=score;
   }
   group.sort((a,b)=>a.rating-b.rating||age(a,b));
  }
  // If the entire rarity group must go, no scoring or sorting is needed.
  const n=Math.min(excess,group.length);for(let i=0;i<n;i++)out.push(group[i]);excess-=n;
 }
 return out;
}
const pendingRecoveryNoticeFields=['qty','rows','capRows','gold','iron'];
function validPendingRecoveryNotice(n){return !!n&&typeof n==='object'&&pendingRecoveryNoticeFields.every(k=>Number.isSafeInteger(n[k])&&n[k]>=0)&&(n.rows>0||n.gold>0)&&n.qty>=n.rows&&n.capRows<=n.rows}
function mergePendingRecoveryNotice(previous,plan){const old=validPendingRecoveryNotice(previous)?previous:{};const values={qty:plan.qty,rows:plan.removed.length,capRows:plan.capRows,gold:plan.gold,iron:plan.iron};return Object.fromEntries(pendingRecoveryNoticeFields.map(k=>[k,Math.min(Number.MAX_SAFE_INTEGER,(old[k]||0)+values[k])]))}
let pendingRecoveryNoticeRendered=null,pendingRecoveryNoticeLang='',pendingRecoveryNoticeCacheIssue=false;
function pendingRecoveryNoticeText(n){return uiText('display.pendingRecoveryNoticeText.1',"到期回收 ")+(n.rows-n.capRows)+uiText('display.pendingRecoveryNoticeText.2'," 筆 · 容量回收 ")+n.capRows+uiText('display.pendingRecoveryNoticeText.3'," 筆 · 共 ")+n.qty+uiText('display.pendingRecoveryNoticeText.4'," 件 · 金幣 +")+n.gold.toLocaleString()+(n.iron?uiText('display.pendingRecoveryNoticeText.5'," · 鐵礦 +")+n.iron.toLocaleString():'')}
function acknowledgePendingRecoveryNotice(){if(!state||!mainWritable||saving||!validPendingRecoveryNotice(state.pendingRecoveryNotice))return false;const notice=state.pendingRecoveryNotice;delete state.pendingRecoveryNotice;if(!saveGame(false,'確認待補領回收通知')){state.pendingRecoveryNotice=notice;return false}renderPendingRecoveryNotice();return true}
function renderPendingRecoveryNotice(){const el=$('pendingRecoveryNotice');if(!el)return;const n=state&&state.pendingRecoveryNotice,lang=document.documentElement?.lang||'';if(!validPendingRecoveryNotice(n)){if(!el.hidden)el.hidden=true;pendingRecoveryNoticeRendered=null;return}if(pendingRecoveryNoticeRendered===n&&pendingRecoveryNoticeLang===lang&&pendingRecoveryNoticeCacheIssue===pendingBuybackIssue&&!el.hidden)return;pendingRecoveryNoticeRendered=n;pendingRecoveryNoticeLang=lang;pendingRecoveryNoticeCacheIssue=pendingBuybackIssue;el.hidden=false;el.innerHTML='<div><b>'+uiText('display.renderPendingRecoveryNotice.1',"待補領自動回收通知")+'</b><small>'+pendingRecoveryNoticeText(n)+'</small><small>'+uiText('display.renderPendingRecoveryNotice.2',"舊物品、聖物及受保護物品不會因新容量規則回收。")+'</small><small>'+uiText('display.renderPendingRecoveryNotice.3',"待補領臨時保留區可免費取回；正式出售才發放金幣。")+'</small>'+(pendingBuybackIssue?'<small role="status">'+uiText('display.renderPendingRecoveryNotice.4',"本機暫存曾發生錯誤；未結算金額保留，待資料庫可讀取時結算。")+'</small>':'')+'</div><div class="unlock-notice-actions"><button type="button" id="pendingRecoveryView">'+uiText('display.renderPendingRecoveryNotice.5',"查看待補領")+'</button><button type="button" id="pendingRecoveryAck">'+uiText('display.renderPendingRecoveryNotice.6',"已閱讀")+'</button></div><small id="pendingRecoveryNoticeFeedback" role="status"></small>';if($('pendingRecoveryView'))$('pendingRecoveryView').onclick=()=>renderTab('inventory');if($('pendingRecoveryAck'))$('pendingRecoveryAck').onclick=()=>{if(!acknowledgePendingRecoveryNotice()&&$('pendingRecoveryNoticeFeedback'))$('pendingRecoveryNoticeFeedback').textContent=uiText('display.renderPendingRecoveryNotice.7',"儲存失敗，通知保留。")};}
function planPendingExpiry(at=now()){
 const cutoff=Math.floor(at/PENDING_EXPIRY_HOUR),mode=pendingExpiryMode(),removed=[],keep=[];
 const ore=(state.materialVault||[]).find(e=>e.item==='ironOre');let gold=0,iron=0,qty=0,capRows=0;
 function recover(e){
  const dismantle=mode==='dismantle'&&!!DATA.items[e.item].slot;
  const value=dismantle?0:Math.max(1,Math.floor(DATA.items[e.item].price*.5))*e.qty;
  if(!Number.isSafeInteger(qty+e.qty)||!Number.isSafeInteger(gold+value)||!Number.isSafeInteger(state.hero.gold+gold+value)||(dismantle&&!Number.isSafeInteger((ore?ore.qty:0)+iron+1)))return false;
  removed.push(e);qty+=e.qty;gold+=value;if(dismantle)iron++;return true;
 }
 for(const e of state.pendingLoot||[]){
  const until=pendingExpiryBucket(e);
  if(!until||until>cutoff||!pendingExpiryEligible(e)||!recover(e))keep.push(e);
 }
 // Only sort the new cohort on overflow, never the entire legacy queue per drop.
 if(pendingCapActive(at)){
  const candidates=[];
  for(let i=0;i<keep.length;i++)if(pendingCapCohort(keep[i],at))candidates.push({e:keep[i],i});
  const excess=candidates.length-PENDING_CAP_LIMIT;
  if(excess>0){
   const recovered=new Set();
   for(const candidate of pendingRecoveryOrder(candidates,excess)){const row=candidate.e;if(!recover(row))break;recovered.add(row);capRows++;}
   return {removed,keep:keep.filter(e=>!recovered.has(e)),qty,gold,iron,capRows};
  }
 }
 return {removed,keep,qty,gold,iron,capRows};
}
function pendingExpiryCheck(at=now(),force=false){
 if(!state||!mainWritable||saving||lastSaveFailure||activitySettlement||settlementPendingStacks||pendingBuybackBusy||holdSyncBusy||buybackArchiveScheduled)return false;
 if(pendingExpiryOwner!==state){pendingExpiryOwner=state;pendingExpiryNext=0;pendingExpiryLast=null;pendingCapNext=0;pendingCapDirty=true}
 const expiryDue=force||at>=pendingExpiryNext,capDue=pendingCapActive(at)&&(force||(pendingCapDirty&&at>=pendingCapNext));
 if(!expiryDue&&!capDue)return false;
 if(expiryDue)pendingExpiryNext=at+10*60*1000;
 if(pendingCapActive(at)){pendingCapNext=at+60*1000;pendingCapDirty=false}
 const cutoff=Math.floor(at/PENDING_EXPIRY_HOUR);let capCount=0;
 // No full snapshot or save unless expired or over capacity; quiet ticks do no scans.
 if(!(state.pendingLoot||[]).some(e=>(pendingExpiryBucket(e)>0&&e.pendingUntil<=cutoff&&pendingExpiryEligible(e))||(pendingCapActive(at)&&pendingCapCohort(e,at)&&++capCount>PENDING_CAP_LIMIT))){if(expiryDue&&state.pendingHoldGold)syncPendingHold();return false;}
 const mode=pendingExpiryMode(),plan=planPendingExpiry(at);if(!plan.removed.length){pendingCapDirty=true;return false}
 const snapshot=JSON.parse(JSON.stringify(state));
 let rows=[],held=0;
 if(typeof indexedDB!=='undefined')try{rows=buybackBatch(plan,mode,at).map(r=>({...r,held:true}));held=holdTotal(rows);if(!Number.isSafeInteger((state.pendingHoldGold||0)+held)||!Number.isSafeInteger(state.hero.gold+plan.gold+(state.pendingHoldGold||0))){rows=[];held=0}}catch(e){rows=[];held=0;markBuybackIssue()}
 const credited=plan.gold-held;
 try{
  state.pendingLoot=plan.keep;
  if(held)state.pendingHoldGold=(state.pendingHoldGold||0)+held;
  if(credited)goldChange(credited,'sale');
  if(plan.iron){const vault=materialVaultRows(),row=vault.find(e=>e.item==='ironOre');if(row)row.qty+=plan.iron;else vault.push({uid:uid(),item:'ironOre',qty:plan.iron,origin:{source:'待補領回收分解'},created:at})}
  for(const e of plan.removed)if(state.registry&&Object.prototype.hasOwnProperty.call(state.registry,e.uid))delete state.registry[e.uid];
  state.pendingRecoveryNotice=mergePendingRecoveryNotice(state.pendingRecoveryNotice,{...plan,gold:credited});
  if(!saveGame(false,plan.capRows?'待補領容量回收':'待補領到期回收'))throw Error('pending recovery save failed');
 }catch(e){restoreStateSnapshot(snapshot);pendingCapDirty=true;return false}
 for(const e of plan.removed)selectedGear.delete(e.uid);
 if(rows.length)archivePendingBuyback(rows,at);
 overviewRewardCache=null;pendingExpiryLast={qty:plan.qty,gold:credited,iron:plan.iron,capRows:plan.capRows};if(typeof document!=='undefined'&&!document.hidden)renderPendingRecoveryNotice();return true;
}
function pendingCapStats(at=now()){
 const counts={legacy:0,protected:0,expiryOnly:0,cap:0};
 for(const e of state.pendingLoot||[]){if(!pendingExpiryEligible(e))counts.protected++;else if(!pendingExpiryBucket(e))counts.legacy++;else if(pendingCapCohort(e,at))counts.cap++;else counts.expiryOnly++}
 return counts;
}
// P68: local, bounded buyback cache. No item records enter the character save.
let holdSyncBusy=false;
const PENDING_BUYBACK_LIMIT=200,PENDING_BUYBACK_TTL=24*PENDING_EXPIRY_HOUR,PENDING_BUYBACK_PAGE=20;
let pendingBuybackTail=Promise.resolve(),pendingBuybackIssue=false,pendingBuybackBusy=false,pendingBuybackClear=null;
function markBuybackIssue(){if(pendingBuybackIssue)return;pendingBuybackIssue=true;if(typeof document!=='undefined'&&!document.hidden)renderPendingRecoveryNotice()}
function holdTotal(rows){return rows.reduce((sum,r)=>sum+(r.held===true?r.price:0),0)}
// The save holds only a gold aggregate. Cache eviction happens first; a missing
// row is then paid once by reducing this aggregate in the same character save.
function settlePendingHold(owner,slot,rows){
 if(!buybackSameCharacter(owner,slot)||!mainWritable||saving||lastSaveFailure||activitySettlement||settlementPendingStacks)return false;
 const reserve=state.pendingHoldGold||0,kept=holdTotal(rows),gold=reserve-kept;
 if(!gold)return true;if(gold<0||!Number.isSafeInteger(state.hero.gold+gold))return false;
 const snapshot=JSON.parse(JSON.stringify(state));
 try{if(kept)state.pendingHoldGold=kept;else delete state.pendingHoldGold;goldChange(gold,'sale');state.pendingRecoveryNotice=mergePendingRecoveryNotice(state.pendingRecoveryNotice,{qty:0,removed:[],capRows:0,gold,iron:0});if(!saveGame(false,'臨時保留區結算'))throw Error('hold settlement save');}catch(e){try{const core=JSON.parse(localStorage.getItem(characterStorageKeys(slot).main));if(core.created===owner.created&&(core.pendingHoldGold||0)===kept&&core.hero.gold===snapshot.hero.gold+gold)return true}catch(_){}restoreStateSnapshot(snapshot);return false}
 renderPendingRecoveryNotice();return true;
}
function syncPendingHold(owner=state,slot=activeSlot){
 if(!owner||holdSyncBusy||!owner.pendingHoldGold||typeof indexedDB==='undefined')return;
 holdSyncBusy=true;void buybackSerial(async()=>{if(!buybackSameCharacter(owner,slot))return;const rows=await buybackStore(slot,owner.created,r=>({value:r.rows}));settlePendingHold(owner,slot,rows)}).catch(markBuybackIssue).finally(()=>{holdSyncBusy=false});
}
function buybackToken(){return uid()+'-'+uid()}
function buybackPrice(e){return Math.max(1,Math.floor(DATA.items[e.item].price*.5))*e.qty}
function validBuybackRow(row,at){const e=row?.e;return !!e&&typeof e.uid==='string'&&pendingExpiryEligible(e)&&Number.isSafeInteger(row.at)&&row.at>=0&&Number.isSafeInteger(row.at+PENDING_BUYBACK_TTL)&&row.at+PENDING_BUYBACK_TTL>at&&Number.isSafeInteger(row.price)&&row.price===buybackPrice(e)&&row.price>0&&(row.held===undefined||row.held===true)}
function buybackTrim(rows,at=now()){
 const valid=rows.filter(r=>validBuybackRow(r,at)),unique=[...new Map(valid.map(r=>[r.e.uid,r])).values()];
 if(unique.length<=PENDING_BUYBACK_LIMIT)return unique;
 const candidates=unique.map((r,i)=>({e:r.e,i})),drop=new Set(pendingRecoveryOrder(candidates,unique.length-PENDING_BUYBACK_LIMIT).map(r=>r.i));
 return unique.filter((r,i)=>!drop.has(i));
}
function buybackBatch(plan,mode,at){
 // Two passes over the recovered rows, no full sort or copies. Only the boundary
 // rarity is rated; a bounded min-heap keeps its best (at most 200) candidates.
 const eligible=e=>!(mode==='dismantle'&&DATA.items[e.item].slot),counts=Array(7).fill(0);
 for(const e of plan.removed)if(eligible(e))counts[pendingRecoveryPriority(e)]++;
 let boundary=0,left=PENDING_BUYBACK_LIMIT;for(let p=6;p>=0;p--){boundary=p;if(counts[p]>=left)break;left-=counts[p]}
 const selected=[],heap=[],context=new Map(),memo=new Map();
 function rate(e){if(!DATA.items[e.item].slot)return buybackPrice(e);const k=JSON.stringify([e.item,e.roll||1,e.affixes||{}]);let v=memo.get(k);if(v===undefined){v=gearRatings(e,context,'potential')?.potential;if(!Number.isFinite(v))v=Infinity;if(memo.size<256)memo.set(k,v)}return v}
 const cmp=(a,b)=>a.rating===b.rating?(a.e.pendingUntil||0)-(b.e.pendingUntil||0)||(a.e.created||0)-(b.e.created||0)||a.i-b.i:a.rating>b.rating?1:-1;
 function keep(r){if(heap.length<left){let i=heap.length;heap.push(r);while(i){const p=(i-1)>>1;if(cmp(heap[p],heap[i])<=0)break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}return}if(!left||cmp(r,heap[0])<=0)return;heap[0]=r;let i=0;for(;;){let k=i*2+1;if(k>=heap.length)break;if(k+1<heap.length&&cmp(heap[k+1],heap[k])<0)k++;if(cmp(heap[i],heap[k])<=0)break;[heap[i],heap[k]]=[heap[k],heap[i]];i=k}}
 for(let i=0;i<plan.removed.length;i++){const e=plan.removed[i];if(!eligible(e))continue;const p=pendingRecoveryPriority(e);if(p>boundary||p===boundary&&counts[p]<=left)selected.push({e,i});else if(p===boundary)keep({e,i,rating:rate(e)})}
 return selected.concat(heap).sort((a,b)=>a.i-b.i).map(({e})=>({e:JSON.parse(JSON.stringify(e)),at,price:buybackPrice(e)}));
}
function buybackSerial(fn){const task=pendingBuybackTail.then(fn);pendingBuybackTail=task.catch(()=>{});return task}
function openBuybackDB(){return new Promise((resolve,reject)=>{let blocked=false;const r=indexedDB.open('ember-pending-buyback',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('slots'))r.result.createObjectStore('slots')};r.onsuccess=()=>{if(blocked)r.result.close();else resolve(r.result)};r.onerror=()=>reject(r.error);r.onblocked=()=>{blocked=true;reject(Error('buyback database blocked'))}})}
function resolveBuybackIntent(record,receipt){
 if(!record.intent)return false;
 if(receipt===record.intent.token){const ids=new Set(record.intent.uids||[record.intent.uid]);record.rows=record.rows.filter(r=>!ids.has(r.e.uid))}
 delete record.intent;return true;
}
function buybackDiskReceipt(slot,owner){const raw=localStorage.getItem(characterStorageKeys(slot).main);if(!raw)throw Error('missing character save');const core=JSON.parse(raw);if(core.created!==owner)throw Error('character changed');return core.pendingBuybackReceipt}
// One bounded record per character slot. Intent resolution uses the durable main save,
// not the live state. No polling or extra save is required to clear a completed intent.
async function buybackStore(slot,owner,mutate,at=now()){
 if(!mainWritable||!recoveryLockValid())throw Error('character writer unavailable');const db=await openBuybackDB();try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction('slots','readwrite'),os=tx.objectStore('slots'),req=os.get(slot);let result,err;
  tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(err||tx.error||Error('buyback read/write failed'));tx.onabort=()=>reject(err||tx.error||Error('buyback transaction aborted'));
  req.onsuccess=()=>{try{
   if(!mainWritable||!recoveryLockValid())throw Error('character writer unavailable');const old=req.result,record=old&&old.owner===owner&&Array.isArray(old.rows)?old:{owner,rows:[]};
   let dirty=false;
   if(record.intent)dirty=resolveBuybackIntent(record,buybackDiskReceipt(slot,owner));
   let kept=buybackTrim(record.rows,at);
   if(holdTotal(kept)>0){const raw=localStorage.getItem(characterStorageKeys(slot).main),core=raw&&JSON.parse(raw);if(!core||core.created!==owner)throw Error('character changed');if(holdTotal(kept)>(core.pendingHoldGold||0))kept=kept.filter(r=>r.held!==true)}
   if(kept.length!==record.rows.length)dirty=true;record.rows=kept;
   const change=mutate(record)||{};result=change.value;
   if(dirty||change.dirty){if(record.rows.length||record.intent)os.put(record,slot);else os.delete(slot)}
  }catch(e){err=e;try{tx.abort()}catch(_){}reject(e)}};
 })}finally{db.close()}
}
function buybackSameCharacter(owner,slot){return !!state&&state===owner&&activeSlot===slot}
let buybackArchiveScheduled=false;
function buybackOwnerExists(slot,owner){if(state&&activeSlot===slot&&state.created===owner)return true;try{return JSON.parse(localStorage.getItem(characterStorageKeys(slot).main))?.created===owner}catch(e){return false}}
function archivePendingBuyback(rows,at,owner=state,slot=activeSlot){
 if(!rows.length)return;
 buybackArchiveScheduled=true;
 void buybackSerial(async()=>{if(!buybackOwnerExists(slot,owner.created))return;const kept=await buybackStore(slot,owner.created,record=>{record.rows=buybackTrim([...record.rows,...rows],at);return {dirty:true,value:record.rows}},at);settlePendingHold(owner,slot,kept)}).catch(markBuybackIssue).finally(()=>{buybackArchiveScheduled=false});
}
function buybackCanCommit(owner,slot,row,at=now()){
 return buybackSameCharacter(owner,slot)&&mainWritable&&!saving&&!lastSaveFailure&&!activitySettlement&&!settlementPendingStacks&&!combatLocked()&&validBuybackRow(row,at)&&(row.held===true?(state.pendingHoldGold||0)>=row.price:state.hero.gold>=row.price)&&canReceive(row.e.item,row.e.qty)&&(!DATA.items[row.e.item].slot||!state.inventory.some(e=>e.uid===row.e.uid)&&!state.pendingLoot.some(e=>e.uid===row.e.uid)&&!state.registry?.[row.e.uid]);
}
function commitPendingBuyback(owner,slot,rowOrRows,token,sell=false){
 const rows=Array.isArray(rowOrRows)?rowOrRows:[rowOrRows];
 if(!rows.length||!buybackSameCharacter(owner,slot)||!mainWritable||saving||lastSaveFailure||activitySettlement||settlementPendingStacks||combatLocked())return false;
 const snapshot=JSON.parse(JSON.stringify(state));
 try{
  for(const row of rows){
   if(sell){if(!validBuybackRow(row,now())||row.held!==true||(state.pendingHoldGold||0)<row.price||!Number.isSafeInteger(state.hero.gold+row.price))throw Error('hold sale unavailable');goldChange(row.price,'sale');}
   else {if(!buybackCanCommit(owner,slot,row)||movePending(row.e)!==row.e.qty)throw Error('hold delivery failed');if(row.held!==true)goldChange(-row.price,'buyback');}
   if(row.held===true){state.pendingHoldGold-=row.price;if(!state.pendingHoldGold)delete state.pendingHoldGold;}
  }
  state.pendingBuybackReceipt=token;
  if(!saveGame(false,sell?'臨時保留區出售':'待補領取回'))throw Error('hold save failed');return true;
 }catch(e){try{if(buybackDiskReceipt(slot,owner.created)===token)return true}catch(_){}restoreStateSnapshot(snapshot);return false;}
}
async function purchasePendingBuyback(rowId,owner=state,slot=activeSlot,sell=false){
 if(pendingBuybackBusy||!owner||typeof indexedDB==='undefined')return 'unavailable';pendingBuybackBusy=true;
 try{return await buybackSerial(async()=>{
  if(!buybackSameCharacter(owner,slot)||combatLocked())return 'blocked';
  const ids=[...new Set(Array.isArray(rowId)?rowId:[rowId])],token=buybackToken();if(!ids.length||ids.length>PENDING_BUYBACK_PAGE)return 'blocked';
  const rows=await buybackStore(slot,owner.created,record=>{
   const selected=ids.map(id=>record.rows.find(r=>r.e.uid===id));
   if(selected.some(r=>!r||(sell?r.held!==true:!buybackCanCommit(owner,slot,r))))return {value:null};
   record.intent={token,uids:ids};return {dirty:true,value:selected};
  });
  if(!rows)return 'blocked';
  const committed=commitPendingBuyback(owner,slot,rows,token,sell);
  try{const kept=await buybackStore(slot,owner.created,r=>({value:r.rows}));if(buybackSameCharacter(owner,slot)&&state.pendingBuybackReceipt===token)pendingBuybackClear={created:owner.created,slot,token};settlePendingHold(owner,slot,kept)}
  catch(e){markBuybackIssue();return committed?'committed-cache-error':'failed-cache-error'}
  return committed?'ok':'failed';
 })}catch(e){markBuybackIssue();return 'unavailable'}finally{pendingBuybackBusy=false}
}
function pendingBuybackDescription(){return uiText('display.pendingBuybackDescription.1',"臨時保留 200 筆／24 小時，可免費取回。超額或到期才正式出售；舊版已入帳物品仍須原價買回。本機物品不隨 JSON 備份；未結算金額仍保留於角色存檔。")}
function pendingBuybackHTML(rows,page=0){
 const context=new Map(),pages=Math.max(1,Math.ceil(rows.length/PENDING_BUYBACK_PAGE));page=Math.max(0,Math.min(page,pages-1));
 const visible=rows.slice(page*PENDING_BUYBACK_PAGE,(page+1)*PENDING_BUYBACK_PAGE),held=visible.filter(r=>r.held===true);
 return '<p>'+pendingBuybackDescription()+'</p><small>'+uiText('display.pendingBuybackHTML.1',"未結算金額：")+(state.pendingHoldGold||0).toLocaleString()+' G</small><small>'+uiText('display.pendingBuybackHTML.2',"請先停止戰鬥或自動狩獵，並預留背包空間。")+'</small><div class="pending-buyback-nav"><b>'+rows.length+' / '+PENDING_BUYBACK_LIMIT+'</b><button id="pendingBuybackPrev" '+(page===0?'disabled':'')+'>'+uiText('display.pendingBuybackHTML.3',"上一頁")+'</button><span>'+(page+1)+' / '+pages+'</span><button id="pendingBuybackNext" '+(page+1>=pages?'disabled':'')+'>'+uiText('display.pendingBuybackHTML.4',"下一頁")+'</button><button id="pendingBuybackRefresh">'+uiText('display.pendingBuybackHTML.5',"重新整理")+'</button></div>'+(held.length?'<div class="pending-buyback-nav"><button id="holdTakePage">'+uiText('display.pendingBuybackHTML.6',"免費取回本頁")+' ('+held.length+')</button><button id="holdSellPage">'+uiText('display.pendingBuybackHTML.7',"出售本頁")+' ('+held.length+')</button></div>':'')+(visible.length?visible.map((r,i)=>'<div class="pending-buyback-row"><div><b>'+escapeLog(itemName(r.e))+' ×'+r.e.qty.toLocaleString()+'</b><small>'+(DATA.items[r.e.item].slot?uiText('display.pendingBuybackHTML.8',"潛力 ")+(gearRatings(r.e,context,'potential')?.potential??0).toFixed(1)+' · ':'')+(r.held===true?uiText('display.pendingBuybackHTML.9',"出售價 "):uiText('display.pendingBuybackHTML.10',"舊版買回 "))+r.price.toLocaleString()+' G · '+uiText('display.pendingBuybackHTML.11',"期限 ")+escapeLog(new Date(r.at+PENDING_BUYBACK_TTL).toLocaleString())+'</small></div><div class="pending-hold-actions"><button data-buyback-index="'+(page*PENDING_BUYBACK_PAGE+i)+'">'+(r.held===true?uiText('display.pendingBuybackHTML.12',"取回"):uiText('display.pendingBuybackHTML.13',"買回"))+'</button>'+(r.held===true?'<button data-hold-sell="'+(page*PENDING_BUYBACK_PAGE+i)+'">'+uiText('display.pendingBuybackHTML.14',"出售")+'</button>':'')+'</div></div>').join(''):'<p>'+uiText('display.pendingBuybackHTML.15',"目前沒有可取回的物品。")+'</p>')+'<small id="pendingBuybackFeedback" role="status"></small>';
}
function openPendingBuyback(){
 const owner=state,slot=activeSlot;if(!owner)return;
 showModal(localized('臨時保留區','Temporary reserve'),'<div id="pendingBuybackContent" class="pending-buyback"><p>'+localized('讀取本機暫存…','Loading local cache…')+'</p></div>');const pane=$('pendingBuybackContent');if(!pane)return;
 let rows=[],page=0,busy=false;
 const current=()=>buybackSameCharacter(owner,slot)&&$('pendingBuybackContent')===pane;
 const feedback=msg=>{if(current()&&$('pendingBuybackFeedback'))$('pendingBuybackFeedback').textContent=msg};
 async function act(selected,sell=false){if(busy||!selected.length)return;const cost=selected.reduce((n,r)=>n+(sell||r.held!==true?r.price:0),0);if(!confirm((sell?localized('確定出售 ','Sell '):localized('確定取回 ','Retrieve '))+selected.length+localized(' 筆',' entries')+(cost?' / '+cost.toLocaleString()+' G':'')+'?'))return;busy=true;for(const b of pane.querySelectorAll('button'))b.disabled=true;const result=await purchasePendingBuyback(selected.length===1?selected[0].e.uid:selected.map(r=>r.e.uid),owner,slot,sell);busy=false;if(!current())return;const ok=result==='ok'||result==='committed-cache-error';if(ok){const ids=new Set(selected.map(r=>r.e.uid));rows=rows.filter(r=>!ids.has(r.e.uid));renderAll()}await load(ok?(sell?localized('出售成功。','Sold successfully.'):localized('取回成功。','Retrieved successfully.'))+(result==='committed-cache-error'?localized(' 本機暫存待復原。',' Cache cleanup pending.'):''):localized('操作未完成，請確認空間、戰鬥狀態及存檔。','Not completed; check space, combat and save.'))}
 function paint(msg=''){if(!current())return;page=Math.max(0,Math.min(page,Math.max(0,Math.ceil(rows.length/PENDING_BUYBACK_PAGE)-1)));pane.innerHTML=pendingBuybackHTML(rows,page);$('pendingBuybackPrev').onclick=()=>{page--;paint()};$('pendingBuybackNext').onclick=()=>{page++;paint()};$('pendingBuybackRefresh').onclick=()=>void load();const held=()=>rows.slice(page*PENDING_BUYBACK_PAGE,(page+1)*PENDING_BUYBACK_PAGE).filter(r=>r.held===true);if($('holdTakePage'))$('holdTakePage').onclick=()=>void act(held());if($('holdSellPage'))$('holdSellPage').onclick=()=>void act(held(),true);for(const b of pane.querySelectorAll('[data-buyback-index]'))b.onclick=()=>void act([rows[Number(b.dataset.buybackIndex)]].filter(Boolean));for(const b of pane.querySelectorAll('[data-hold-sell]'))b.onclick=()=>void act([rows[Number(b.dataset.holdSell)]].filter(Boolean),true);feedback(msg)}
 async function load(msg=''){if(busy||!current())return;busy=true;for(const button of pane.querySelectorAll('button'))button.disabled=true;try{if(typeof indexedDB==='undefined')throw Error('unavailable');rows=await buybackSerial(async()=>{const rows=await buybackStore(slot,owner.created,record=>({value:record.rows.slice().reverse()}));if(!buybackArchiveScheduled)settlePendingHold(owner,slot,rows);return rows});if(current())paint(msg||(pendingBuybackIssue?localized('本機暫存曾發生錯誤，請確認未結算金額。','Local cache error; check unsettled gold.'):''))}catch(e){rows=[];paint(localized('無法讀取本機暫存，未結算金額保留。','Local cache unavailable; unsettled gold remains reserved.'))}finally{busy=false}}
 void load();
}

function pendingExpirySettings(){
 const label=uiText('display.pendingExpirySettings.1',"一般新物品 7 天到期回收；生效後新增物品也可能因容量提前回收。舊物品及受保護物品不受新制影響。");
 const counts=pendingCapStats();
 const last=pendingExpiryOwner===state&&pendingExpiryLast;
 return '<section class="pending-cleanup"><strong>'+uiText('display.pendingExpirySettings.2',"待補領期限")+'</strong><small>'+label+'</small><small>'+pendingCapNotice()+'</small><small>'+uiText('display.pendingExpirySettings.3',"原有 ")+counts.legacy+uiText('display.pendingExpirySettings.4'," 筆 · 受保護 ")+counts.protected+uiText('display.pendingExpirySettings.5'," 筆 · 僅限期 ")+counts.expiryOnly+uiText('display.pendingExpirySettings.6'," 筆 · 容量 ")+counts.cap+' / '+PENDING_CAP_LIMIT+'</small>'+(counts.cap>=PENDING_CAP_LIMIT*.9?'<small role="status">'+uiText('display.pendingExpirySettings.7',"容量接近上限，請整理待補領。")+'</small>':'')+'<div class="score-tools"><label>'+uiText('display.pendingExpirySettings.8',"回收裝備")+' <select id="pendingExpiryMode"><option value="sell" '+(pendingExpiryMode()==='sell'?'selected':'')+'>'+uiText('display.pendingExpirySettings.9',"出售（預設）")+'</option><option value="dismantle" '+(pendingExpiryMode()==='dismantle'?'selected':'')+'>'+uiText('display.pendingExpirySettings.10',"分解入材料保管箱")+'</option></select></label><button id="pendingExpiryApply">'+uiText('display.pendingExpirySettings.11',"儲存設定")+'</button></div><small>'+uiText('display.pendingExpirySettings.12',"一般材料與藥水到期出售；寶石、封印、特殊／鎖定／收藏／強化裝備等保留。")+'</small>'+(last?'<small role="status">'+uiText('display.pendingExpirySettings.13',"最近一次回收：")+last.qty+uiText('display.pendingExpirySettings.14'," 件 · 金幣 ")+last.gold+(last.iron?uiText('display.pendingExpirySettings.15'," · 鐵礦 ")+last.iron:'')+(last.capRows?uiText('display.pendingExpirySettings.16'," · 容量回收 ")+last.capRows:'')+'</small>':'')+'<div class="score-tools"><button id="pendingBuybackOpen">'+uiText('display.pendingExpirySettings.17',"臨時保留區")+'</button><small>'+uiText('display.pendingExpirySettings.18',"本機暫存 200 筆／24 小時，免費取回，最終出售才給金幣。")+'</small></div><small id="pendingExpiryFeedback" role="status"></small></section>';
}
function pendingExpiryGroupText(g){const at=g.until;return at?uiText('display.pendingExpiryGroupText.1',"最早到期：")+new Date(at*PENDING_EXPIRY_HOUR).toLocaleString()+(g.permanent?uiText('display.pendingExpiryGroupText.2'," · 永久保留 ")+g.permanent:''):uiText('display.pendingExpiryGroupText.3',"永久保留")}
function compactPending(list){list=mergeMaterialStacks(list);let out=[],byKey=new Map();for(let e of list){let it=DATA.items[e.item];if(!it||it.slot||e.locked||e.favorite||unifiedStack(e.item)){out.push(e);continue}let key=JSON.stringify(Object.keys(e).filter(k=>!['uid','qty','created'].includes(k)).sort().map(k=>[k,e[k]]));let old=byKey.get(key);if(old&&Number.isSafeInteger(old.qty+e.qty)){old.qty+=e.qty}else{let copy={...e};out.push(copy);byKey.set(key,copy)}}return out}
let pendingPage=0,pendingFilter="all",pendingSearch="";const PENDING_PAGE_SIZE=40;
function pendingPageSlice(rows,page){let pages=Math.max(1,Math.ceil(rows.length/PENDING_PAGE_SIZE));let index=Math.max(0,Math.min(pages-1,Number.isInteger(page)?page:0));return {pages,index,rows:rows.slice(index*PENDING_PAGE_SIZE,(index+1)*PENDING_PAGE_SIZE)}}
function originKey(value){if(value===undefined||value===null)return '{}';if(Array.isArray(value))return '['+value.map(originKey).join(',')+']';if(typeof value==='object'){return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+originKey(value[k])).join(',')+'}'}return JSON.stringify(value)}
// The synchronous settlement only appends or increments pending items until save.
let settlementPendingStacks=null;
function indexPendingStacks(list){
 const groups=new Map();
 for(const entry of list||[]){
  if(!DATA.items[entry.item]||DATA.items[entry.item].slot||entry.locked||entry.favorite)continue;
  const key=entry.item+":"+pendingExpiryBucket(entry),group=groups.get(key)||[];
  group.push(entry);
  groups.set(key,group);
 }
 return groups;
}
function queuePending(e){
 e=pendingExpiryNew(e);
 if(pendingCapCohort(e))pendingCapDirty=true;
 const list=state.pendingLoot||(state.pendingLoot=[]),it=DATA.items[e.item];
 if(!it||it.slot||e.locked||e.favorite){list.push(e);return}
 const key=e.item+":"+pendingExpiryBucket(e),group=settlementPendingStacks?(settlementPendingStacks.get(key)||[]):list;
 const append=entry=>{
  list.push(entry);
  if(settlementPendingStacks){
   group.push(entry);
   settlementPendingStacks.set(key,group);
  }
 };
 if(unifiedStack(e.item)){
  let qty=e.qty;
  for(const old of group){
   if(pendingExpiryBucket(old)!==pendingExpiryBucket(e)||!stackMatch(old,e))continue;
   const n=Math.min(qty,Math.max(0,stackLimit(e.item)-old.qty));
   old.qty+=n;qty-=n;
   if(!qty)return;
  }
  while(qty>0){
   const n=Math.min(qty,stackLimit(e.item));
   append({...e,uid:qty===n?e.uid:uid(),qty:n});
   qty-=n;
  }
  return;
 }
 const old=group.find(x=>pendingExpiryBucket(x)===pendingExpiryBucket(e)&&stackMatch(x,e));
 if(old&&Number.isSafeInteger(old.qty+e.qty)){old.qty+=e.qty;return}
 append(e);
}
function receiveLoot(id,origin){if(expedition?.flow){const f=expedition.flow;f.loot++;const item=DATA.items[id];const key=item?.slot?"gear":item?.type==="material"?"materials":"other";f[key]=(f[key]||0)+1;}if(target&&(target.explicitChallenge||target.dungeonBoss||target.bossRoom||expedition))importantLog("挑戰掉落："+DATA.items[id].name);if(canReceive(id,1)){const received=giveItem(id,1,origin);if(activitySettlement&&!received)throw Error("activity loot delivery");return received}let e={uid:uid(),item:id,qty:1,enhance:0,origin:origin,created:now(),history:[]};if(DATA.items[id].slot){rollGear(e);rollExcellent(e,origin)}queuePending(e);addLog('背包已滿，'+itemName(e)+' 已暫存，請至背包補領。','rare');return false}
function movePending(e,reserve=0){let it=DATA.items[e.item];if(!it)return 0;let room=it.slot?Math.max(0,bagCapacity()-reserve-state.inventory.length):stackRoom(e.item)+Math.max(0,bagCapacity()-reserve-state.inventory.length)*stackLimit(e.item);let n=Math.min(e.qty,room);if(n<=0)return 0;if(it.slot){if(e.qty!==1)return 0;state.inventory.push(withoutPendingExpiry(e));state.registry[e.uid]={uid:e.uid,item:e.item,created:e.created,origin:e.origin,owner:state.hero.name,status:'valid',history:['補領：'+(e.origin&&e.origin.source||'未知來源')]}}else if(e.locked||e.favorite){n=Math.min(e.qty,Math.max(0,bagCapacity()-reserve-state.inventory.length)*stackLimit(e.item));if(!n)return 0;let left=n;while(left){let q=Math.min(left,stackLimit(e.item));state.inventory.push({...withoutPendingExpiry(e),uid:left===q&&n===e.qty?e.uid:uid(),qty:q});left-=q}}else if(!giveItem(e.item,n,e.origin))return 0;return n}
// P64: capacity checks are lazy and local to one synchronous claim. A full bag
// cannot gain space during this operation; an exhausted stack type stays exhausted.
function pendingClaimMatch(e,uidValue,itemId,stackOnly){const it=DATA.items[e.item];return !!it&&(!stackOnly||!it.slot)&&(itemId!==undefined?e.item===itemId:uidValue===undefined||e.uid===uidValue)}
function pendingClaimPossible(uidValue,itemId,reserve=0,stackOnly=false){const free=bagCapacity()-reserve-state.inventory.length,rooms=new Map();for(const e of state.pendingLoot||[]){if(!pendingClaimMatch(e,uidValue,itemId,stackOnly)||e.qty<=0)continue;const it=DATA.items[e.item];if(it.slot){if(free>0&&e.qty===1)return true;continue}if(free>0)return true;if(e.locked||e.favorite)continue;if(!rooms.has(e.item))rooms.set(e.item,stackRoom(e.item));if(rooms.get(e.item)>0)return true}return false}
function collectPending(uidValue,itemId,reserve=0,stackOnly=false){const list=state.pendingLoot||[],blocked=new Set();let remaining=null,count=0;for(let i=0;i<list.length;i++){const e=list[i];let n=0;if(pendingClaimMatch(e,uidValue,itemId,stackOnly)){const free=bagCapacity()-reserve-state.inventory.length,it=DATA.items[e.item];if(free>0)n=movePending(e,reserve);else if(!it.slot&&!e.locked&&!e.favorite&&!blocked.has(e.item)){n=movePending(e,reserve);if(n<e.qty)blocked.add(e.item)}}if(n){count+=n;if(!remaining)remaining=list.slice(0,i);if(n<e.qty)remaining.push({...e,qty:e.qty-n})}else if(remaining)remaining.push(e)}if(remaining)state.pendingLoot=remaining;usageAdd("pendingCollect",count);return count}
function claimPending(uidValue,itemId,stackOnly=false){overviewRewardCache=null;if(!pendingClaimPossible(uidValue,itemId,0,stackOnly)){addLog('背包空間不足或沒有可補領物品。','bad');bagFeedback(uiText("pending89.noRoom","背包空間不足或沒有可補領物品。"));return false}const snapshot=JSON.parse(JSON.stringify(state));let n=collectPending(uidValue,itemId,0,stackOnly);if(!n){addLog('背包空間不足，請整理後補領。','bad');return false}if(!saveGame(false)){restoreStateSnapshot(snapshot);bagFeedback('儲存失敗 / Save failed');return false}addLog('已補領 '+n+' 件物品，剩餘 '+state.pendingLoot.reduce((a,e)=>a+e.qty,0)+' 件。','good');renderAll();renderTab('inventory');return true}
function pendingWarehouse(){let b=warehouse(),cap=sharedLocalCapacity(),left=[],count=0;for(let e of [...state.pendingLoot].sort((a,b)=>Number(!!DATA.items[a.item]?.slot)-Number(!!DATA.items[b.item]?.slot))){let it=DATA.items[e.item];if(!it){left.push(e);continue}if(it.slot){if(e.qty!==1||b.length>=cap){left.push(e);continue}b.push(withoutPendingExpiry(e));state.registry[e.uid]={uid:e.uid,item:e.item,created:e.created,origin:e.origin,owner:state.hero.name,status:'valid',history:['補領至倉庫']};count++;continue}let qty=e.qty,matches=e.locked||e.favorite?[]:b.filter(x=>x.item===e.item&&x.qty<stackLimit(x.item)&&!x.locked&&!x.favorite&&stackMatch(x,e));for(let x of matches){let n=Math.min(qty,Math.max(0,stackLimit(x.item)-x.qty));x.qty+=n;qty-=n;if(!qty)break}while(qty>0&&b.length<cap){let n=Math.min(stackLimit(e.item),qty);b.push({...withoutPendingExpiry(e),uid:qty===n?e.uid:uid(),qty:n});qty-=n}count+=e.qty-qty;if(qty)left.push({...e,qty})}state.pendingLoot=left;usageAdd("pendingStore",count);return count}
function pendingDispose(mode,weakOnly=false,limit=Infinity){if(combatLocked()||!(limit===Infinity||Number.isSafeInteger(limit)&&limit>0))return 0;if(mode!=='sell'&&mode!=='dismantle')return 0;let entries=state.pendingLoot.filter(e=>e.qty===1&&!protectedGear(e)&&manualGear(e)&&!DATA.classRelicGear.includes(e.item)&&(!weakOnly||weakerSafeGear(e))).slice(0,limit);if(!entries.length)return 0;let gold=entries.reduce((n,e)=>n+Math.max(1,Math.floor((DATA.items[e.item].price||10)*.5)),0);if(mode==='sell'&&!Number.isSafeInteger(state.hero.gold+gold))return 0;if(!confirm((mode==='sell'?'出售':'分解')+' '+entries.length+' 件未受保護的普通／優秀裝備？（不依潛力評分篩選）'+(mode==='sell'?' 獲得 '+gold+' 金幣':' 獲得 '+entries.length+' 鐵礦（空間不足時暫存）')))return 0;let ids=new Set(entries.map(e=>e.uid));state.pendingLoot=state.pendingLoot.filter(e=>!ids.has(e.uid));if(mode==='sell')goldChange((gold),'sale');else if(!canReceive('ironOre',entries.length)||!giveItem('ironOre',entries.length,{source:'補領裝備分解',map:currentMap().name}))queuePending({uid:uid(),item:'ironOre',qty:entries.length,origin:{source:'補領裝備分解',map:currentMap().name}});for(let e of entries){let r=state.registry[e.uid];if(r){r.status=mode==='sell'?'sold':'dismantled';r.history.push(mode==='sell'?'出售':'分解')}}usageAdd(mode==="sell"?"pendingSell":"pendingDismantle",entries.length);return entries.length}
function disposePendingOne(id,mode){if(combatLocked()||!['sell','dismantle'].includes(mode))return 0;let e=state.pendingLoot.find(x=>x.uid===id);if(!e||e.qty!==1||!manualGear(e))return 0;let gold=Math.max(1,Math.floor((DATA.items[e.item].price||10)*.5)),qty=1+(e.enhance||0);if(!confirm((mode==='sell'?'出售':'分解')+' '+itemName(e)+'？'+(mode==='sell'?' 獲得 '+gold+' 金幣':' 獲得 '+qty+' 鐵礦')))return 0;state.pendingLoot=state.pendingLoot.filter(x=>x!==e);if(mode==='sell')goldChange((gold),'sale');else if(!giveItem('ironOre',qty,{source:'補領裝備分解',map:currentMap().name}))queuePending({uid:uid(),item:'ironOre',qty,origin:{source:'補領裝備分解',map:currentMap().name}});let r=state.registry[e.uid];if(r){r.status=mode==='sell'?'sold':'dismantled';r.history.push(mode==='sell'?'出售':'分解')}usageAdd(mode==="sell"?"pendingSell":"pendingDismantle");return 1}
function pendingManualAction(id,mode){const snapshot=JSON.parse(JSON.stringify(state));if(!disposePendingOne(id,mode)){bagFeedback(uiText("pending89.manualNone","未處理：已取消、戰鬥中或物品鎖定或不可處理。"));return}if(!saveGame(false)){restoreStateSnapshot(snapshot);bagFeedback('儲存失敗 / Save failed');return false}renderAll();renderTab('inventory');bagFeedback(uiText("pending89.manualDone","已處理補領裝備。"))}
function pendingAction(mode){if(combatLocked()){bagFeedback(uiText("pending89.stop","請停止狩獵並離開戰鬥後整理補領。"));return}let limit=Infinity,field=$('pendingBatchLimit');if(['sell','dismantle','weak-sell','weak-dismantle'].includes(mode)&&field&&field.value.trim()){limit=Number(field.value);if(!Number.isSafeInteger(limit)||limit<1){bagFeedback(uiText("pending89.integer","請輸入正整數件數，或留空處理全部。"));return}}let snapshot=JSON.stringify(state);let n=mode==='vault-pending'?pendingDepositMaterials(true):mode==='vault-deposit'?pendingDepositMaterials():mode==='warehouse'?pendingWarehouse():pendingDispose(mode.replace('weak-',''),mode.startsWith('weak-'),limit);if(!n){bagFeedback(uiText("pending89.none","沒有可處理物品、空間不足或已取消。"));return}if(!saveGame(false)){restoreStateSnapshot(JSON.parse(snapshot));renderAll();renderTab('inventory');bagFeedback(uiText("pending89.restore","儲存失敗，已恢復整理前資料；請匯出備份並重新載入。"));return}renderAll();renderTab('inventory');bagFeedback(combatMessage("pending89.processed","已處理 {count} 件補領物品。",{count:n}))}
function pendingGroups(){let groups=[],byItem=new Map();for(let e of state.pendingLoot||[]){let it=DATA.items[e.item];if(!it)continue;const until=pendingExpiryHour(e);if(it.slot){groups.push({e,qty:e.qty,ids:[e.uid],until,permanent:until?0:e.qty});continue}let g=byItem.get(e.item);if(!g){g={e,qty:0,ids:[],until:0,permanent:0};byItem.set(e.item,g);groups.push(g)}g.qty+=e.qty;g.ids.push(e.uid);if(until)g.until=g.until?Math.min(g.until,until):until;else g.permanent+=e.qty}return groups}
function pendingCleanupStats(){
let stats={total:0,gear:0,stackable:0,weakGear:0,safeGear:0,protectedGear:0,byCategory:[0,0,0,0,0,0]};
for(let e of state.pendingLoot||[]){
let it=DATA.items[e.item];if(!it)continue;
let qty=Math.max(0,Number(e.qty)||0);stats.total+=qty;stats.byCategory[bagCategory(it)]+=qty;
if(it.slot){stats.gear+=qty;if(e.qty===1){if(manualGear(e))stats.safeGear++;else stats.protectedGear++}}
else stats.stackable+=qty;
}
return stats;
}
function materialVaultRows(){return state.materialVault||(state.materialVault=[])}
function autoSortPendingMaterials(){if(!state.autoPendingMaterials)return 0;const vault=materialVaultRows(),pending=state.pendingLoot||[];let byItem=null,keep=null,moved=0;for(let i=0;i<pending.length;i++){const e=pending[i],it=DATA.items[e.item];if(!it||it.type!=='material'||it.slot||e.locked||e.favorite||!Number.isSafeInteger(e.qty)||e.qty<1){if(keep)keep.push(e);continue}if(!byItem)byItem=new Map(vault.map(e=>[e.item,e]));let row=byItem.get(e.item);if(row&&!Number.isSafeInteger(row.qty+e.qty)){if(keep)keep.push(e);continue}if(!keep)keep=pending.slice(0,i);if(row)row.qty+=e.qty;else{row={uid:e.uid,item:e.item,qty:e.qty,origin:{source:'自動整理材料保管箱'},created:e.created||now()};vault.push(row);byItem.set(e.item,row)}moved+=e.qty}if(moved){state.pendingLoot=keep;usageAdd('pendingStore',moved)}return moved}
function pendingDepositMaterials(pendingOnly=false){if(combatLocked())return 0;let vault=materialVaultRows(),byItem=new Map();for(let row of vault)if(!byItem.has(row.item))byItem.set(row.item,row);let moved=0;function deposit(e,source){let it=DATA.items[e.item],row=byItem.get(e.item);if(!it||it.type!=='material'||it.slot||e.locked||e.favorite||!Number.isSafeInteger(e.qty)||e.qty<1||!Number.isSafeInteger(moved+e.qty)||(row&&!Number.isSafeInteger(row.qty+e.qty)))return true;if(row)row.qty+=e.qty;else{row={uid:uid(),item:e.item,qty:e.qty,origin:{source},created:now()};vault.push(row);byItem.set(e.item,row)}moved+=e.qty;return false}state.pendingLoot=(state.pendingLoot||[]).filter(e=>deposit(e,'待補領材料保管箱'));if(!pendingOnly)state.inventory=state.inventory.filter(e=>deposit(e,'背包材料保管箱'));if(moved)usageAdd('pendingStore',moved);return moved}
function commitVaultWithdraw(id){const snapshot=JSON.parse(JSON.stringify(state));const n=materialVaultWithdraw(id);if(!n)return 0;if(!saveGame(false)){restoreStateSnapshot(snapshot);return 0}return n}
function materialVaultWithdraw(id){if(combatLocked())return 0;let vault=materialVaultRows(),row=vault.find(x=>x.item===id);if(!row)return 0;let it=DATA.items[id],room=it?Math.max(0,bagCapacity()-state.inventory.length)*stackLimit(id)+stackRoom(id):0,n=Math.min(row.qty,room);if(n<=0)return 0;if(!giveItem(id,n,{source:'材料保管箱',map:currentMap().name}))return 0;row.qty-=n;if(!row.qty)state.materialVault=vault.filter(x=>x!==row);usageAdd('pendingCollect',n);return n}
function materialVaultPanel(){let rows=materialVaultRows(),total=rows.reduce((n,x)=>n+x.qty,0);return '<div class="pending-cleanup"><strong>材料保管箱（不占用背包與 120 格一般倉庫）</strong><div class="quantity-actions"><label><input type="checkbox" id="autoPendingMaterials" '+(state.autoPendingMaterials?'checked':'')+'>存檔時自動整理待補領材料</label><button data-pendingaction="vault-deposit">手動整理背包及待補領材料</button><button data-pendingaction="vault-pending">只整理待補領材料</button></div><p>製作可直接使用保管箱材料，依背包、倉庫、保管箱順序扣除。只收納未鎖定、未收藏的材料；按材料種類合併數量。來源明細不逐筆保留，裝備、寶石、任務物品及鎖定或不可處理材料不會自動移入。</p><div class="inventory-overview"><div class="inventory-metric"><small>材料種類</small><b>'+rows.length+'</b></div><div class="inventory-metric"><small>材料總數</small><b>'+total.toLocaleString()+'</b></div></div>'+(rows.length?rows.map(x=>'<div class="itemrow"><span>'+escapeLog(itemName(x))+' × '+x.qty.toLocaleString()+'</span><button data-vaultwithdraw="'+escapeLog(x.item)+'">領取可放入背包的數量</button></div>').join(''):'<p class="muted">保管箱目前是空的。</p>')+'</div>'}
function filterPendingGroups(groups,category,query){let q=String(query||'').trim().toLowerCase();return groups.filter(g=>(category==='all'||String(bagCategory(DATA.items[g.e.item]))===category)&&(!q||itemName(g.e).toLowerCase().includes(q)))}
// Default ordering needs only category buckets, not a full decorated sort.
function pendingGroupPage(groups,mode,page,ratingContext){if(mode!=='default')return pendingPageSlice(sortedItems(groups.map(g=>g.qty===g.e.qty?g.e:{...g.e,qty:g.qty}),mode,undefined,ratingContext).map(x=>groups[x.i]),page);const buckets=Array.from({length:6},()=>[]);for(const g of groups)buckets[bagCategory(DATA.items[g.e.item])].push(g);return pendingPageSlice(buckets.flat(),page)}
// P120: only the visible summary requires a count when the item details are closed.
let pendingItemsOpen=true;
function pendingItemTotals(rows,grouped=false){let total=0,stats={gear:0,stackable:0};for(const row of rows){const e=grouped?row.e:row,it=DATA.items[e.item];if(!it)continue;total+=row.qty;stats[it.slot?"gear":"stackable"]+=row.qty}return {total,stats};}
function pendingItemsSummary(total){return '<summary>'+escapeLog(combatMessage("pending89.details","逐項檢視待補領物品（{count} 件）",{count:total}))+'</summary>'}
function pendingItemsBody(all){
let setContext={},ratingContext=new Map(),filtered=filterPendingGroups(all,pendingFilter,pendingSearch),page=pendingGroupPage(filtered,bagSort,pendingPage,ratingContext),groups=page.rows;pendingPage=page.index;
let names=[uiText("pending89.gear","裝備"),uiText("pending89.materials","材料"),uiText("pending89.potions","藥水"),uiText("pending89.gems","寶石"),uiText("pending89.quest","任務物品"),uiText("pending89.special","收藏／特殊")];
return '<div class="score-tools"><label>'+escapeLog(uiText("pending89.category","分類"))+' <select id="pendingFilter">'+[['all',uiText("pending89.all","全部")],...names.map((n,i)=>[String(i),n])].map(([v,n])=>'<option value="'+v+'" '+(pendingFilter===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>'+escapeLog(uiText("pending89.name","名稱"))+' <input id="pendingSearch" value="'+escapeLog(pendingSearch)+'" placeholder="'+escapeLog(uiText("pending89.search","搜尋物品"))+'"></label><button id="pendingSearchApply">'+escapeLog(uiText("pending89.filter","篩選"))+'</button></div><p>'+escapeLog(combatMessage("pending89.match","符合 {count} 筆；批量操作仍適用全部。",{count:filtered.length}))+'</p><p class="muted">'+escapeLog(uiText("pending89.groupNote","相同堆疊物品合併顯示，裝備個別保留。限期物品顯示最早到期時間。"))+'</p>'+(groups.length?'<div class="batch-panel"><div class="batch-grid"><button data-claimall="1">'+escapeLog(uiText("pending89.claimAll","全部補領"))+'</button><button data-claimstacks="1">'+escapeLog(uiText("pending89.claimStacks","只補領堆疊物品"))+'</button></div></div>' +(page.pages>1?'<div class="batch-panel"><div class="batch-grid"><button data-pendingpage="-1" '+(!page.index?'disabled':'')+'>'+escapeLog(uiText("pending89.prev","上一頁"))+'</button><button data-pendingpage="1" '+(page.index+1>=page.pages?'disabled':'')+'>'+escapeLog(uiText("pending89.next","下一頁"))+'</button></div><p>'+escapeLog(combatMessage("pending89.page","第 {page} / {pages} 頁 · 全部 {count} 筆（批量操作適用全部）",{page:page.index+1,pages:page.pages,count:all.length}))+'</p><div class="score-tools"><label>'+escapeLog(uiText("pending89.jumpLabel","跳至第"))+' <input id="pendingJumpPage" type="number" min="1" max="'+page.pages+'" step="1" value="'+(page.index+1)+'" inputmode="numeric">'+escapeLog(uiText("pending89.pageSuffix"," 頁"))+'</label><button id="pendingJumpApply">'+escapeLog(uiText("pending89.jump","跳頁"))+'</button></div></div>':'')+names.map((name,i)=>{let rows=groups.filter(g=>bagCategory(DATA.items[g.e.item])===i);return rows.length?'<h4>'+name+'（'+rows.reduce((n,g)=>n+g.qty,0)+'）</h4>'+rows.map(g=>'<div class="itemrow manage-row pending-row"><span class="manage-info"><span class="manage-name">'+itemInfo({...g.e,qty:g.qty})+'</span><small>'+pendingExpiryGroupText(g)+'</small>'+(DATA.items[g.e.item].slot?'<small>'+gearSummary(g.e,setContext)+'</small>':'')+(DATA.items[g.e.item].slot?' <small>'+gearRatingText(g.e,null,ratingContext)+'</small>':'')+''+'</span>'+shareGearButton(g.e)+'<button '+(DATA.items[g.e.item].slot?'data-claimloot="'+escapeLog(g.e.uid)+'"':'data-claimitem="'+escapeLog(g.e.item)+'"')+'>'+escapeLog(uiText("pending89.claim","補領"))+'</button>'+(manualGear(g.e)?'<div class="pending-tools"><button data-pendingsell="'+escapeLog(g.e.uid)+'">'+escapeLog(uiText("pending89.sell","出售"))+'</button><button data-pendingdismantle="'+escapeLog(g.e.uid)+'">'+escapeLog(uiText("pending89.dismantle","分解"))+'</button></div>':'')+'</div>').join(''):''}).join(''):'<p class="muted">'+escapeLog(uiText("pending89.empty","沒有待補領物品。"))+'</p>');
}
function pendingRows(){
let all=pendingItemsOpen?pendingGroups():null,rows=all||state.pendingLoot||[],{total,stats}=pendingItemTotals(rows,!!all);
let summary='<div class="pending-cleanup"><strong>'+escapeLog(uiText("pending89.cleanup","待補領整理"))+'</strong><div class="inventory-overview">'+[[uiText("pending89.gear","裝備"),combatMessage("pending89.items","{count} 件",{count:stats.gear}),false],[uiText("pending89.stackable","可堆疊物品"),combatMessage("pending89.items","{count} 件",{count:stats.stackable}),false]].map(v=>'<div class="inventory-metric"><small>'+v[0]+'</small><b>'+v[1]+'</b></div>').join('')+'</div><div class="batch-grid"><button data-pendingaction="warehouse" '+(!stats.stackable&&!stats.gear?'disabled':'')+'>'+escapeLog(uiText("pending89.deposit","全部存入倉庫（堆疊優先）"))+'</button></div><div class="score-tools"><label>'+escapeLog(uiText("pending89.batch","批量件數"))+' <input id="pendingBatchLimit" type="number" min="1" step="1" inputmode="numeric" placeholder="'+escapeLog(uiText("pending89.blank","留空全部"))+'"></label><button data-pendingaction="sell">'+escapeLog(uiText("pending89.sellNormal","出售普通／優秀裝備"))+'</button><button data-pendingaction="dismantle">'+escapeLog(uiText("pending89.dismantleNormal","分解普通／優秀裝備"))+'</button><small>'+escapeLog(uiText("pending89.protectedNote","僅處理未受保護裝備，不依評分篩選；確認後才執行。稀有以上、套裝、強化、鎖定、收藏與特殊裝備保留。也可使用潛力門檻整理。"))+'</small></div></div>';
let detail='<details id="pendingItemDetails" class="pending-detail"'+(pendingItemsOpen?' open':'')+'>'+pendingItemsSummary(total)+(pendingItemsOpen&&rows.length?pendingItemsBody(all):'')+'</details>';
return '<h4 id="overviewPendingAnchor">'+escapeLog(combatMessage("pending89.title","待補領戰利品（{count} 件）",{count:total}))+'</h4>'+pendingExpirySettings()+materialVaultPanel()+(rows.length?summary+detail:'<p class="muted">'+escapeLog(uiText("pending89.empty","沒有待補領物品。"))+'</p>');
}
// A toggle only updates this details subtree; unrelated input, scroll and save state stay intact.
function wirePendingItemActions(scope=document){if($('pendingFilter'))$('pendingFilter').onchange=()=>{pendingFilter=$('pendingFilter').value;pendingSearch=$('pendingSearch').value;pendingPage=0;renderTab('inventory')};if($('pendingSearchApply'))$('pendingSearchApply').onclick=()=>{pendingSearch=$('pendingSearch').value;pendingPage=0;renderTab('inventory')};for(let mode of ["sell","dismantle"])scope.querySelectorAll("[data-pending"+mode+"]").forEach(b=>b.onclick=()=>pendingManualAction(b.getAttribute("data-pending"+mode),mode));scope.querySelectorAll("[data-pendingpage]").forEach(b=>b.onclick=()=>{pendingPage+=Number(b.dataset.pendingpage);renderTab("inventory")});scope.querySelectorAll("[data-claimall]").forEach(b=>b.onclick=()=>claimPending());scope.querySelectorAll("[data-claimstacks]").forEach(b=>b.onclick=()=>claimPending(undefined,undefined,true));if($("pendingJumpApply"))$("pendingJumpApply").onclick=()=>{const f=$("pendingJumpPage"),n=Number(f.value);if(!Number.isSafeInteger(n)||n<1||n>Number(f.max)){bagFeedback("請輸入有效頁碼。");return}pendingPage=n-1;renderTab("inventory")};scope.querySelectorAll("[data-claimitem]").forEach(b=>b.onclick=()=>claimPending(undefined,b.dataset.claimitem));scope.querySelectorAll("[data-claimloot]").forEach(b=>b.onclick=()=>claimPending(b.dataset.claimloot));if(scope!==document)scope.querySelectorAll("[data-sharegear]").forEach(b=>b.onclick=()=>openGearShare(b.dataset.sharegear));}
function wirePendingItemsFold(){const el=$('pendingItemDetails');if(!el||el.ontoggle)return;let draft=null;el.ontoggle=()=>{if($('pendingItemDetails')!==el)return;pendingItemsOpen=el.open;if(!el.open){const search=$('pendingSearch'),jump=$('pendingJumpPage');if(search)draft={search:search.value,jump:jump?jump.value:null};while(el.lastElementChild&&el.lastElementChild.tagName!=='SUMMARY')el.lastElementChild.remove();return}if($('pendingFilter'))return;const all=pendingGroups();el.firstElementChild.textContent=combatMessage('pending89.details','逐項檢視待補領物品（{count} 件）',{count:pendingItemTotals(all,true).total});el.insertAdjacentHTML('beforeend',pendingItemsBody(all));if(draft){$('pendingSearch').value=draft.search;const jump=$('pendingJumpPage');if(jump&&draft.jump!==null)jump.value=draft.jump;draft=null}wirePendingItemActions(el);};}

function bossRegionalBonus(map){return (map.regionalGear||[]).filter(id=>DATA.items[id]&&DATA.items[id].slot)}
function regionalMaterial(map,monster){
 if(!map||!monster||monster.boss||monster.world||!map.monsters.includes(monster.id))return null;
 const ids=map.drops.filter(id=>DATA.items[id].type==='material');
 if(!ids.length)return null;
 const elite=monster.rank==='精英',strong=monster.rank==='強力';
 const chance=elite?45:strong?30:15;
 return {id:elite?ids[ids.length-1]:ids[0],chance:(chance+(monster.huntTier==='master'?10:0))/100};
}
function regionalBossMaterial(map,m){if(!map||!m||!m.boss||m.world||m.id!==map.boss)return null;return map.drops.filter(id=>DATA.items[id].type==='material').slice(-1)[0]||null}
function exclusiveBossGear(map,m,level){return map&&m&&m.boss&&!m.world&&!m.trial&&m.id===map.boss&&level>=100?map.exclusiveGear||[]:[]}
function divineDrop(map,m,level,random=Math.random){return level>=100&&map&&(map.id!=="sanctum"||level>=120)&&["tower","desert","sanctum"].includes(map.id)&&m&&map.monsters.includes(m.id)&&!m.boss&&!m.world&&random()<0.00005}
// R582: conservative field relic trial; independent of existing boss rate.
function fieldRelicChance(map,m,level){if(level<100||!map||!m||m.boss||m.world||m.trial||!map.monsters.includes(m.id)||map.level<94)return 0;return (m.rank==='精英'?.00001:m.rank==='強力'?.000005:.000002)* (map.id==='sanctum'?1:0.5)}
function classRelicPool(map,m,level){return map&&m&&m.boss&&!m.world&&!m.trial&&m.id===map.boss&&level>=100?DATA.classRelicGear:[];}
function exclusiveTrialChance(m){return DATA.exclusiveBossGearChance*(m.masterChallenge?2:1)}
const bossMasteryMilestones=[10,50,100,250,500];
function bossMasteryRank(n){return bossMasteryMilestones.filter(v=>n>=v).length}
function bossMasteryCount(s,map){return s.bossMastery?.[map.id]||0}
function recordBossMastery(s,map,m,level){if(!endgameEmberReward(map,m,level)||!map.id)return 0;let old=bossMasteryCount(s,map),next=Math.min(Number.MAX_SAFE_INTEGER,old+1);(s.bossMastery||(s.bossMastery={}))[map.id]=next;return bossMasteryRank(next)>bossMasteryRank(old)?bossMasteryRank(next)*5:0}
function regionalMasteryBonus(s,t){if(!s||!t||!t.boss||t.world||t.trial||t.dungeonBoss||t.endlessBoss)return 0;let map=maps.find(m=>m.boss===t.id);return map?bossMasteryRank(bossMasteryCount(s,map))*.01:0}
function bossMasteryRows(){return '<h4>終局首領精熟（Lv.122）</h4><p>每區獨立累計，輪迴保留。10／50／100／250／500 次達成時額外獲得 5／10／15／20／25 首領餘燼。</p>'+infoFields(maps.map(m=>{let n=bossMasteryCount(state,m),r=bossMasteryRank(n);return [m.name,'精熟 '+r+'/5 · '+n+' 次 · 對應首領傷害 +'+r+'%'+(r<5?'／下一階 '+bossMasteryMilestones[r]:' · 已滿階')]}))}
function endgameEmberReward(map,m,level){return level>=122&&map&&m&&m.boss&&!m.world&&!m.trial&&!m.dungeonBoss&&!m.endlessBoss&&m.id===map.boss?(m.masterChallenge?5:1):0}
// Separate low-volume reward rolls; no changes to existing rare gear probabilities.
function ecologyReward(map,m,room,offline,random=Math.random){
 if(!map||!m||m.world||m.trial||m.dungeonBoss||m.endlessBoss||m.masterChallenge)return null;
 if(room&&!offline&&m.boss&&m.bossRoom&&m.id===map.boss)return random()<.01?DATA.ecologyRoom[map.id]:null;
 if(!room&&!m.boss&&map.monsters.includes(m.id)&&DATA.ecologyField[map.id])return random()<.01?'fieldSample_'+map.id:null;
 return null;
}
function ecologyFieldRows(map){const spec=DATA.ecologyField[map.id];if(!spec)return '';return '<p>'+localized('區域限定材料：','Regional material: ')+escapeLog(itemName({item:'fieldSample_'+map.id}))+localized(' · 野外 1%（含離線有效掉落判定） · Lv.100 永久研修／材料提煉',' · Field 1% (including eligible offline loot rolls) · Lv.100 permanent training / refinement')+'</p>'; }
function rollLoot(m,offline=false,materialMode=offline?"offline":"online"){if(!offline&&!expedition&&!dungeon){let n=endgameEmberReward(currentMap(),m,state.hero.level);let bonus=recordBossMastery(state,currentMap(),m,state.hero.level);n+=bonus;if(bonus)addLog("首領精熟里程碑：額外首領餘燼 ×"+bonus,"rare");for(let i=0;i<n;i++)receiveLoot("bossEmber",{source:"終局首領精熟",map:currentMap().name});if(n)addLog("終局首領精熟：首領餘燼 ×"+n,"rare");}let divineReceived=false;if(!expedition&&!dungeon&&divineDrop(currentMap(),m,state.hero.level)){let id=pick(currentMap().id==='sanctum'?DATA.sanctumDivineGear:DATA.divineGear);receiveLoot(id,{source:m.name,map:currentMap().name});divineReceived=true;addLog("神聖裝備："+DATA.items[id].name,"rare")}let exclusive=!expedition&&!dungeon?exclusiveBossGear(currentMap(),m,state.hero.level):[];if(exclusive.length&&Math.random()<exclusiveTrialChance(m)){let id=pick(exclusive);receiveLoot(id,{source:m.name,map:currentMap().name,excellentChance:.25});addLog("首領限定裝備："+DATA.items[id].name,"rare")}let regionalBoss=!expedition&&!dungeon&&regionalBossMaterial(currentMap(),m);if(regionalBoss){receiveLoot(regionalBoss,{source:m.name,map:currentMap().name});usageAdd("regionalBossMaterial:"+currentMap().id);addLog("區域首領材料："+DATA.items[regionalBoss].name,"good")}if(m.boss&&state.hero.level>=30&&Math.random()<.25)receiveLoot('elementScroll',{source:m.name,map:currentMap().name});if(m.boss&&state.hero.level>=45&&Math.random()<.3)receiveLoot('kalimaSeal',{source:m.name,map:currentMap().name});let tier=m.boss?'boss':m.rank==='精英'?'elite':m.rank==='強力'?'strong':'ordinary';let pool=DATA.loot[tier].slice();let map=currentMap();let regional=!expedition&&!dungeon&&regionalMaterial(map,m);if(regional&&Math.random()<regional.chance){receiveLoot(regional.id,{source:m.name,map:map.name});if(offline||auto&&!state.bossRoom)trackMaterialHunt(map.id,materialMode,1,regional.id);addLog('區域材料掉落：'+DATA.items[regional.id].name,'good')}if(m.boss||m.rank==='精英'||m.rank==='強力')pool=pool.concat(map.drops);else pool=pool.concat(map.regionalGear||[]);let chance=m.boss?.98:m.rank==='精英'?.72:m.rank==='強力'?.48:.27;if(Math.random()<chance){let id=pick(pool);let received=fieldLoot(id,{source:m.name,map:map.name,excellentChance:m.boss?.25:m.rank==='精英'?.10:0},offline);let item=DATA.items[id];if(received)addLog('取得 '+item.name+'！'+((m.boss||m.rank==='精英')?'（稀有掉落）':''),(m.boss||m.rank==='精英')?'rare':'good')}if(m.boss){let id=map.drops[0];let bonus=bossRegionalBonus(map);if(bonus.length&&Math.random()<.35){let extra=pick(bonus);receiveLoot(extra,{source:m.name,map:map.name,excellentChance:.25});addLog('首領額外區域裝備：'+DATA.items[extra].name,'rare')}if(receiveLoot(id,{source:m.name,map:map.name,excellentChance:m.boss?.25:m.rank==='精英'?.10:0}))addLog('首領專屬掉落：'+DATA.items[id].name+'！','rare')}let relic=!expedition&&!dungeon?classRelicPool(currentMap(),m,state.hero.level):[];if(!expedition&&!dungeon&&!relic.length){let chance=fieldRelicChance(map,m,state.hero.level);if(chance>0&&Math.random()<chance)relic=DATA.classRelicGear;else relic=[];}else if(relic.length&&Math.random()>=.06)relic=[];if(relic.length){let id=pick(relic);receiveLoot(id,{source:m.name,map:currentMap().name});addLog("職業套裝："+DATA.items[id].name,"rare");}if(!expedition&&!dungeon){const reward=ecologyReward(map,m,state.bossRoom===map.id,offline);if(reward){receiveLoot(reward,{source:m.name,map:map.name});if(!state.bossRoom&&(offline||auto))trackMaterialHunt(map.id,materialMode,1,reward);}}return divineReceived}
function isPotion(id){return ['healthPotion','manaPotion','herb'].includes(id)}
function stackLimit(id){return unifiedStack(id)?999999:99}
function stackRoom(id){const limit=stackLimit(id);let room=0;for(const e of state.inventory)if(e.item===id&&!e.locked&&!e.favorite)room+=Math.max(0,limit-e.qty);return room}
function canReceive(id,qty){let it=DATA.items[id];if(!it||!Number.isInteger(qty)||qty<1)return false;let room=it.slot?0:stackRoom(id);return Math.max(0,qty-room)<=Math.max(0,bagCapacity()-state.inventory.length)*(it.slot?1:stackLimit(id))}
function giveItem(id,qty,origin){let item=DATA.items[id];if(!canReceive(id,qty)){addLog('背包空間不足，無法取得物品。','bad');return false}const limit=item.slot?1:stackLimit(id);if(!item.slot)for(let e of state.inventory){if(e.item===id&&!e.locked&&!e.favorite){let n=Math.min(qty,Math.max(0,limit-e.qty));e.qty+=n;qty-=n;if(!qty)break}}while(qty>0){let n=Math.min(qty,limit);let entry={uid:uid(),item:id,qty:n,enhance:0,origin:origin||{source:'未知來源',map:currentMap().name},created:now(),history:[]};if(item.slot){rollGear(entry);rollExcellent(entry,origin)}state.inventory.push(entry);qty-=n;if(item.slot)state.registry[entry.uid]={uid:entry.uid,item:id,created:entry.created,origin:entry.origin,owner:state.hero.name,status:'valid',history:['取得：'+(origin?origin.source:'獲得')]}}return true}
let bagSearch='',bagSort='default',bagQuality='all',bagMaxScore='';
function bagMatches(e){let it=DATA.items[e.item];return !!it&&itemName(e).toLowerCase().includes(bagSearch.toLowerCase())&&(bagQuality==='all'||it.slot&&(DATA.classRelicGear.includes(e.item)?'relic':it.rarity)===bagQuality)&&(!bagMaxScore||it.slot&&gearRatings(e,undefined,'potential').potential<Number(bagMaxScore))}
function quickGearEntries(){return state.inventory.filter(e=>!DATA.classRelicGear.includes(e.item)&&manualGear(e)&&!!bagMaxScore&&bagMatches(e))}
function stackSale(id,qty){let it=DATA.items[id];if(!it||it.type!=='material'||combatLocked()||!Number.isSafeInteger(qty)||qty<1)return false;let entries=state.inventory.filter(e=>e.item===id&&!e.locked&&!e.favorite),total=entries.reduce((n,e)=>n+e.qty,0),gold=qty*Math.max(1,Math.floor((it.price||10)*.5));if(qty>total||!Number.isSafeInteger(state.hero.gold+gold))return false;if(!confirm('出售 '+it.name+' ×'+qty+'？可得 '+gold+' 金幣。'))return false;const snapshot=JSON.parse(JSON.stringify(state));let left=qty;for(let e of entries){let n=Math.min(left,e.qty);e.qty-=n;left-=n}state.inventory=state.inventory.filter(e=>e.qty>0);goldChange(gold,'sale');usageAdd('materialSell',qty);cleanupClaim();if(!saveGame(false)){restoreStateSnapshot(snapshot);return false;}return true}
function materialSaleRows(){let ids=[...new Set(state.inventory.filter(e=>DATA.items[e.item]?.type==='material'&&!e.locked&&!e.favorite).map(e=>e.item))];return ids.length?'<details class="batch-panel"><summary>'+uiText('bag.r289.37','材料批量出售')+'</summary>'+ids.map(id=>{let n=state.inventory.filter(e=>e.item===id&&!e.locked&&!e.favorite).reduce((a,e)=>a+e.qty,0);return '<div class="itemrow manage-row"><span>'+DATA.items[id].name+' · '+uiText('bag.r289.40','可售')+' '+n+'</span><div class="quantity-actions"><input style="width:7em;max-width:100%" aria-label="'+uiText('bag.r289.38','出售數量')+'" type="number" min="1" max="'+n+'" value="1" data-materialqty="'+id+'"><button data-materialsell="'+id+'">'+uiText('bag.r289.39','出售')+'</button></div></div>'}).join('')+'</details>':''}

function bagCategory(it){return it.slot?0:it.type==='material'?1:it.type==='consumable'?2:it.type==='gem'?3:it.type==='quest'?4:5}
function compareGear(e){let it=DATA.items[e.item],old=state.equipment[it.slot],before=playerStats(),after=playerStats(Object.assign({},state.equipment,{[it.slot]:e}));let labels={atk:'物攻',magic:'魔攻',def:'防禦',maxHp:'生命',maxMp:'魔力',crit:'暴擊率',hit:'命中率',evade:'閃避率',speed:'攻速',mastery:'元素精通（角色屬性）',spirit:'精神'};let changes=Object.keys(labels).map(k=>{let percent=['crit','hit','evade','speed'].includes(k),d=Math.round((after[k]-before[k])*(percent?100:1)*100)/100;return d?labels[k]+' '+(d>0?'+':'')+d+(percent?'%':''):''}).filter(Boolean);return '目前：'+(old?itemName(old):'未裝備')+'｜換裝：'+(changes.join('、')||'無面板差異')}
function gearScore(s,classId){let magic=!!basicAttackElement(classId),c=DATA.classes.find(x=>x.id===classId),id=c&&c.parent||classId,base=magic?s.magic:s.atk,expected=base*s.hit*(1+s.crit*(s.critDamage-1))*s.speed*(magic?1+s.mastery*.015:1);let special=s.specials||{},leech=special.lifesteal||0,reflect=special.reflect||0,pen=magic?(special.penetration||0):0;let resist=(special.resistPoison||0)+(special.resistFreeze||0)+(special.resistBurn||0);return expected*2*(1+pen*.5)+expected*leech*2+s.maxHp*(reflect*.2+resist*.12)+(magic?s.atk:s.magic)*.15+s.def*(id==='knight'?2:1)+s.maxHp*.12+s.maxMp*(magic?.18:.05)+s.evade*60+s.spirit*(magic?1:.3)}
// R90: strictly improving, bounded whole-character equipment search.
function smartEquipMode(value=state.smartEquipMode){return ['potential','power','protect'].includes(value)?value:'power'}
function smartEquipStrategy(value=state.smartEquipStrategy){return ['balanced','damage','survival','critical','speed','element','sustain'].includes(value)?value:'balanced'}
function regionalSkillAffinity(s,classId,enemy){
 let c=DATA.classes.find(x=>x.id===classId);
 let skills=(c?(classId===state.hero.classId?skillOrder():c.skills):[]).map(id=>DATA.skills[id]).filter(sk=>sk?.power>0);
 let weight=0,delta=0;
 for(let sk of skills){
  let w=sk.power/Math.max(1,sk.cd||1),affinity=regionalSkillMultiplier(enemy,sk.element)-1;
  weight+=w;if(affinity)delta+=w*s.magic*affinity;
 }
 return weight?2*s.hit*(1+s.crit*(s.critDamage-1))*s.speed*(1+s.mastery*.015)*delta/weight:0;
}
function regionalEquipAffinity(s,classId,enemy){let element=basicAttackElement(classId),mult=regionalSkillMultiplier(enemy,element);return (mult===1?0:2*s.magic*s.hit*(1+s.crit*(s.critDamage-1))*s.speed*(1+s.mastery*.015)*(mult-1))*.7+regionalSkillAffinity(s,classId,enemy)*.3}
function smartEquipScore(s,classId,strategy,enemy=null){let base=gearScore(s,classId),magic=!!basicAttackElement(classId),offense=(magic?s.magic:s.atk)*s.hit*(1+s.crit*(s.critDamage-1))*s.speed*(magic?1+s.mastery*.015:1)*2,defense=s.def*2+s.maxHp*.12+s.evade*60;let special=s.specials||{},attack=magic?s.magic:s.atk,hit=attack*s.hit;let extra={damage:offense*2,survival:defense*3,critical:hit*s.crit*Math.max(0,s.critDamage-1)*6,speed:hit*Math.max(0,s.speed-1)*5,element:hit*(Math.max(0,s.mastery)*.03+(special.penetration||0)*4),sustain:defense+offense*(special.lifesteal||0)*8+s.maxMp*.35};let k=bossBuildTrait(enemy),match=k&&s.sources?.focusedBuild?.id===k;return base+(extra[strategy]||0)+regionalEquipAffinity(s,classId,enemy)+(match?base*(bossShieldRemaining(enemy)>0?.08:enemy.phase>=3?.08:enemy.phase>=2?.06:.04):0)}
function classUtilityScore(equipment,strategy=smartEquipStrategy(),enemy=target,includeEnhancement=false){
 return smartEquipScore(playerStats(equipment,includeEnhancement),state.hero.classId,strategy,enemy);
}
function classGearDelta(e,baseline=classUtilityScore(state.equipment)){
 let slot=DATA.items[e.item]?.slot;
 return slot&&!gearWearFailure(e)?classUtilityScore({...state.equipment,[slot]:e})-baseline:null;
}
function classUtilityText(e,baseline){
 let value=classGearDelta(e,baseline);
 return value===null?localized('職業實用：未達穿戴條件','Class utility: requirements unmet'):localized('職業實用（不計強化）：','Class utility (ignores enhancement): ')+(value>0.05?'+':'')+value.toFixed(1);
}
function smartEquipImproves(e){let it=DATA.items[e.item];if(!it||!it.slot||e.qty!==1)return false;let old=state.equipment[it.slot];if(old&&(old.locked||old.favorite))return false;let strategy=smartEquipStrategy(),score=eq=>classUtilityScore(eq,strategy);let before=score(state.equipment),after=score({...state.equipment,[it.slot]:e});return !Number.isFinite(before)||!Number.isFinite(after)||after>before+1e-7}
// P93: identical score inputs within ONE synchronous search pass only. UID, expiry,
// origin and enhancement are intentionally not part of classUtilityScore's existing rule.
// Keep candidate order and every physical item; no score is retained across kills or passes.
const SMART_EQUIP_SCORE_LIMIT=2048;
const smartEquipPerf={plans:0,scored:0,reused:0,protected:0,totalMs:0,maxMs:0};
function smartEquipScoreKey(e,includeEnhancement=false){const key=[e.item,e.roll||1,e.affixes||{},e.excellent||{},e.gem||null,e.lifeBonus||0,e.specials||[]];if(includeEnhancement)key.push(Math.max(0,Number(e.enhance)||0));return JSON.stringify(key);}
function smartEquipPlan(reuseEquivalent=true,mode=smartEquipMode()){
 const includeEnhancement=mode==='power';
 const started=perfClock();smartEquipPerf.plans++;
 let eq={...state.equipment},bag=state.inventory.slice(),pending=(state.pendingLoot||[]).slice(),moves=[];
 let strategy=smartEquipStrategy(),score=equipment=>classUtilityScore(equipment,strategy,target,includeEnhancement),base=score(eq),initial=base;
 let eligible=e=>{const slot=DATA.items[e.item]?.slot;if(!slot||e.qty!==1||e.locked||e.favorite)return false;
  return !gearWearFailure(e);};
 let candidates=new Map();
 for(let source of [bag,pending])for(let e of source)if(eligible(e))candidates.set(e,source);
 let passLimit=Math.max(5,new Set([...candidates.keys()].map(e=>DATA.items[e.item].slot)).size*2);
 for(let pass=0;pass<passLimit;pass++){
  let best=[],bestScore=base,byItem=new Map();
  const scoreMemo=reuseEquivalent&&candidates.size>=128?new Map():null;
  for(let [e,source] of candidates){
   let slot=DATA.items[e.item].slot,old=eq[slot];
   if(old&&(old.locked||old.favorite)){smartEquipPerf.protected++;continue;}
   let move={e,slot,old,fromPending:source===pending};
   let next,key=scoreMemo?smartEquipScoreKey(e,includeEnhancement):null;
   if(scoreMemo&&scoreMemo.has(key)){next=scoreMemo.get(key);smartEquipPerf.reused++;}
   else{next=score({...eq,[slot]:e});smartEquipPerf.scored++;if(scoreMemo&&scoreMemo.size<SMART_EQUIP_SCORE_LIMIT)scoreMemo.set(key,next);}
   if(!Number.isFinite(next))continue;
   if(next>bestScore+1e-7){best=[move];bestScore=next}
   if(!byItem.has(e.item)||next>byItem.get(e.item).net)byItem.set(e.item,{move,net:next});
  }
  // Also test set thresholds that individual replacements cannot reach.
  for(let set of Object.values(DATA.sets)){
   let held=set.pieces.filter(item=>eq[DATA.items[item].slot]?.item===item).length;
   let options=set.pieces.filter(item=>eq[DATA.items[item].slot]?.item!==item&&byItem.has(item))
    .map(item=>byItem.get(item)).sort((a,b)=>b.net-a.net);
   for(let threshold of [...Object.keys(set.tiers),...Object.keys(set.classBonus?.tiers||{})]){
    let needed=Number(threshold)-held;if(needed<2||needed>options.length)continue;
    let group=options.slice(0,needed).map(x=>x.move),next=score({...eq,...Object.fromEntries(group.map(m=>[m.slot,m.e]))});
    if(Number.isFinite(next)&&next>bestScore+1e-7){best=group;bestScore=next}
   }
  }
  if(!best.length)break;
  for(let move of best){
   let source=candidates.get(move.e);
   source.splice(source.indexOf(move.e),1);candidates.delete(move.e);
  }
  for(let move of best){
   if(move.old){
    let source=bag.length<bagCapacity()?bag:pending;
    source.push(move.old);if(eligible(move.old))candidates.set(move.old,source);
   }
   eq[move.slot]=move.e;moves.push(move);
  }
  base=bestScore;
 }
 const elapsed=perfClock()-started;smartEquipPerf.totalMs+=elapsed;smartEquipPerf.maxMs=Math.max(smartEquipPerf.maxMs,elapsed);
 return {eq,bag,pending,moves,gain:base-initial};
}
function smartEquipApply(boundary=false,preview=null){if(!boundary&&combatLocked())return 0;let p=preview||smartEquipPlan();if(!p.moves.length||Object.values(p.eq).some(e=>gearWearFailure(e)))return 0;usageAdd("smartEquip",p.moves.length);state.equipment=Object.fromEntries(Object.entries(p.eq).map(([k,e])=>[k,withoutPendingExpiry(e)]));state.inventory=p.bag.map(withoutPendingExpiry);state.pendingLoot=p.pending;for(let m of p.moves)if(m.fromPending&&!Object.prototype.hasOwnProperty.call(state.registry,m.e.uid)){let e=m.e;state.registry[e.uid]={uid:e.uid,item:e.item,created:e.created,origin:e.origin,owner:state.hero.name,status:'valid',history:['智慧換裝：待補領裝備']}}recalc();addLog('智慧換裝：'+p.moves.length+' 次替換，職業實用提升 '+p.gain.toFixed(1),'good');return p.moves.length}
function commitSmartEquip(boundary,plan=null,settlesWithEvent=false){
 if(boundary&&smartEquipMode()==='protect')return 0;
 if(!boundary&&combatLocked())return 0;
 let candidate=plan||smartEquipPlan();
 if(!candidate.moves.length)return 0;
 let snapshot=settlesWithEvent?null:JSON.parse(JSON.stringify(state));
 let count=smartEquipApply(boundary,candidate);
 if(!count||settlesWithEvent||saveGame(false))return count;
 restoreStateSnapshot(snapshot);
 return 0;
}

function gearGain(e,baseline){let it=DATA.items[e.item];return gearScore(playerStats(Object.assign({},state.equipment,{[it.slot]:e})),state.hero.classId)-(baseline===undefined?gearScore(playerStats(),state.hero.classId):baseline)}
function intrinsicGear(e){return {...e,enhance:0,gem:null,lifeBonus:0}}
function gearRatings(e,context,only=false){let it=DATA.items[e.item];if(!it||!it.slot)return null;let base={...state.equipment};delete base[it.slot];let score=x=>gearScore(playerStats(x),state.hero.classId),zero=context&&context.has(it.slot)?context.get(it.slot):score(base);if(context)context.set(it.slot,zero);if(only==='potential')return {potential:score({...base,[it.slot]:intrinsicGear(e)})-zero};const current=score({...base,[it.slot]:e})-zero;return only===true?{current}:{current,potential:score({...base,[it.slot]:intrinsicGear(e)})-zero}}
function gearRatingText(e,r,context){r=r||gearRatings(e,context);let delta=r?setSwapText(e):'';return r?'當前評分：'+r.current.toFixed(1)+'｜潛力評分：'+r.potential.toFixed(1)+(e.lucky?'｜幸運：強化率 +5 百分點':'')+(delta?'｜'+delta:''):''}
function gearRecommendation(e){let r=gearRatings(e),old=state.equipment[DATA.items[e.item].slot],o=old?gearRatings(old):{current:0,potential:0},d=r.current-o.current,fit=gearAffixFit(e),names={str:'力量',agi:'敏捷',int:'智力',vit:'體力',spi:'精神',crit:'暴擊',mastery:'元素精通（角色屬性）'},fitText=fit.total?'｜職業詞綴契合：'+fit.matched+'/'+fit.total+'（'+(fit.stats.length?fit.stats.map(k=>names[k]).join('、'):'無')+'）':'';let resonance=fit.resonance;let before=gearBuild(),after=gearBuild({...state.equipment,[DATA.items[e.item].slot]:e}),delta=Object.keys(after.tiers).filter(k=>after.tiers[k]!==before.tiers[k]).map(k=>specialAffixes[k].name+" 階 "+before.tiers[k]+"→"+after.tiers[k]).join("、");let specialText=e.specials&&e.specials.length?'｜特殊詞綴：'+e.specials.map(k=>specialAffixes[k].name).join('、'):'';return gearRatingText(e,r)+specialText+(delta?"｜換裝流派："+delta:"")+'｜流派共鳴：'+resonance.matched+' 個適配詞綴／'+(resonance.tier===2?'共鳴 II +6% 攻魔':resonance.tier===1?'共鳴 I +3% 攻魔':'未啟動')+'｜職業評估：'+(d>0?'推薦換裝':d<0?'目前裝備較適合':'相近')+'（評分差：'+(d>0?'+':'')+d.toFixed(1)+'）｜潛力評分差：'+((r.potential-o.potential)>0?'+':'')+(r.potential-o.potential).toFixed(1)+fitText}

function forgeProjection(e){let it=DATA.items[e&&e.item];if(!it||!it.slot)return null;let base=Object.assign({},state.equipment,{[it.slot]:e}),next=Object.assign({},base,{[it.slot]:Object.assign({},e,{enhance:(e.enhance||0)+1})}),before=playerStats(base),after=playerStats(next),labels={atk:'物攻',magic:'魔攻',def:'防禦',maxHp:'生命上限',maxMp:'魔力上限'},changes=Object.keys(labels).map(k=>({key:k,label:labels[k],delta:after[k]-before[k]})).filter(x=>x.delta);return {changes,gain:gearScore(after,state.hero.classId)-gearScore(before,state.hero.classId)}}
function forgeAdvice(e){let it=DATA.items[e.item],equipped=state.equipment[it.slot]===e,p=forgeProjection(e),panel=p&&p.changes.length?p.changes.map(x=>x.label+' '+(x.delta>0?'+':'')+x.delta).join('、'):'面板數值不變';return (equipped?'已穿戴｜':'')+compareGear(e)+'｜'+gearRecommendation(e)+'｜下級強化面板收益：'+panel+'｜評分收益 '+(p?p.gain:0).toFixed(1)}
function protectedGear(e){if(!e)return true;let it=DATA.items[e.item];return !it||!it.slot||it.rarity==='divine'||e.locked||e.favorite||e.gem||e.excellent||e.lucky||e.lifeBonus||e.enhance||(e.specials&&e.specials.length>0)||Object.values(DATA.sets).some(d=>d.pieces.includes(e.item))||['rare','epic','legendary'].includes(it.rarity)}
function manualGear(e){let it=DATA.items[e.item];return !!(it&&it.slot&&!e.locked&&!validReforgeOffer(e)&&!Object.values(state.equipment||{}).some(w=>w&&w.uid===e.uid))}
function disposeGear(id,mode){disposeGearBatch([id],mode)}
function batchGearNames(entries){return entries.slice(0,5).map(itemName).join("、")+(entries.length>5?" 等 "+entries.length+" 件":"")}
// Explicit recycling only: keep one copy of each item and protect invested gear.
function rareRecyclePlan(n,rarity='all',source='all'){
 if(!state||!Number.isSafeInteger(n)||n<1||n>100||!['all','inventory','pendingLoot'].includes(source))return [];
 const counts=new Map(),out=[],rates={rare:1,epic:2,legendary:4},context=new Map(),candidates=[];
 for(const e of [...Object.values(state.equipment||{}),...state.inventory,...(state.warehouse||[]),...(state.pendingLoot||[])])if(e?.item)counts.set(e.item,(counts.get(e.item)||0)+1);
 for(const where of ['inventory','pendingLoot']){if(source!=='all'&&source!==where)continue;for(const e of state[where]||[]){const it=DATA.items[e.item];if(!it?.slot||!rates[it.rarity]||(rarity!=='all'&&it.rarity!==rarity)||e.qty!==1||!manualGear(e)||e.favorite||e.enhance||e.gem||e.excellent||e.lucky||e.lifeBonus||e.specials?.length||counts.get(e.item)<2)continue;
 const score=gearRatings(e,context,'potential')?.potential;if(Number.isFinite(score))candidates.push({entry:e,where,qty:rates[it.rarity],score});}}
 candidates.sort((a,b)=>a.score-b.score);for(const x of candidates){if(out.length>=n)break;const id=x.entry.item;if(counts.get(id)<2)continue;counts.set(id,counts.get(id)-1);out.push(x);}return out;
}
function redeemRareRecycle(n,rarity,expected,source='all'){
 if(!mainWritable||combatLocked()||checkExternalSave())return false;
 const plan=rareRecyclePlan(n,rarity,source);if(!plan.length||plan.map(x=>x.entry.uid).join('|')!==expected)return false;
 const before=JSON.parse(JSON.stringify(state)),removed=new Set(plan.map(x=>x.entry)),qty=plan.reduce((a,x)=>a+x.qty,0);
 try{state.inventory=state.inventory.filter(e=>!removed.has(e));state.pendingLoot=(state.pendingLoot||[]).filter(e=>!removed.has(e));if(!giveItem('bossEmber',qty,{source:'稀有裝備回收',map:'營地'}))throw Error('capacity');for(const {entry:e} of plan){const r=state.registry[e.uid];if(r){r.status='dismantled';(r.history||(r.history=[])).push('稀有裝備回收')}}if(!saveGame(false))throw Error('save');for(const e of removed)selectedGear.delete(e.uid);return true;}catch(e){restoreStateSnapshot(before);return false;}
}
function openRareRecycle(){showModal('稀有裝備回收','<p>回收背包及待補領重複裝備（低潛力優先），至少保留一件同名裝備。強化、特殊、鎖定、收藏及穿戴裝備不回收。</p><div class="quantity-actions"><select id="rareRecycleSource" aria-label="回收來源"><option value="all">背包＋待補領</option><option value="inventory">背包</option><option value="pendingLoot">待補領</option></select><select id="rareRecycleQuality"><option value="all">全部品質</option><option value="rare">稀有</option><option value="epic">史詩</option><option value="legendary">傳說</option></select><input id="rareRecycleQty" type="number" min="1" max="100" value="10" aria-label="回收件數"><button id="rareRecycleCommit">確認回收</button></div><div id="rareRecyclePreview"></div>');const source=$('rareRecycleSource'),q=$('rareRecycleQty'),r=$('rareRecycleQuality'),b=$('rareRecycleCommit'),p=$('rareRecyclePreview');let plan=[];function update(){plan=rareRecyclePlan(Number(q.value),r.value,source.value);p.textContent='預計回收 '+plan.length+' 件，取得首領餘燼 '+plan.reduce((a,x)=>a+x.qty,0)+' 個。'+plan.map(x=>(x.where==='pendingLoot'?'待補領：':'背包：')+itemName(x.entry)).join('、');b.disabled=!plan.length||combatLocked()}q.oninput=r.onchange=source.onchange=update;b.onclick=()=>{if(!confirm(p.textContent+'\n確定回收？'))return;if(redeemRareRecycle(Number(q.value),r.value,plan.map(x=>x.entry.uid).join('|'),source.value)){renderAll();renderTab('inventory');openRareRecycle()}else{alert('回收失敗，請確認存檔及背包空間。');update()}};update()}
function disposeGearBatch(ids,mode){if(combatLocked()||(mode!=='sell'&&mode!=='dismantle'))return;let wanted=new Set(ids);let entries=state.inventory.filter(e=>wanted.has(e.uid)&&manualGear(e));if(!entries.length){bagFeedback("沒有可處理的裝備，請確認鎖定或穿戴狀態。");return}let skipped=wanted.size-entries.length;let gold=entries.reduce((n,e)=>n+Math.max(1,Math.floor((DATA.items[e.item].price||10)*0.5)),0),qty=entries.reduce((n,e)=>n+1+(e.enhance||0),0);if(!confirm((mode==='sell'?'出售':'分解')+' '+entries.length+' 件裝備？（略過鎖定或不可處理 '+skipped+' 件）\n'+batchGearNames(entries)+'\n'+(mode==='sell'?gold+' 金幣':qty+' 鐵礦')))return;if(mode==='sell'&&!Number.isSafeInteger(state.hero.gold+gold))return false;let snapshot=JSON.parse(JSON.stringify(state)),selection=[...selectedGear];let old=state.inventory;let removed=new Set(entries);state.inventory=old.filter(e=>!removed.has(e));if(mode==='dismantle'&&!canReceive('ironOre',qty)){state.inventory=old;bagFeedback('背包空間不足，取消分解。');return}if(mode==='sell')goldChange((gold),'sale');else if(!giveItem('ironOre',qty,{source:'裝備分解',map:currentMap().name})){restoreStateSnapshot(snapshot);return false}usageAdd(mode==="sell"?"sellGear":"dismantleGear",entries.length);entries.forEach(e=>{selectedGear.delete(e.uid);let r=state.registry[e.uid];if(r){r.status=mode==='sell'?'sold':'dismantled';r.history.push(mode==='sell'?'出售':'分解')}});cleanupClaim();if(!saveGame(false)){restoreStateSnapshot(snapshot);selectedGear.clear();selection.forEach(id=>selectedGear.add(id));bagFeedback(localized('存檔失敗，已取消操作。','Save failed; operation cancelled.'));return false}renderAll();renderTab('inventory');bagFeedback('已'+(mode==='sell'?'出售':'分解')+' '+entries.length+' 件，略過 '+skipped+' 件。')}
// Account capacity includes live active-slot contents; existing overflow is retained.
function sharedLocalCapacity(){try{let used=0;for(let slot=1;slot<=6;slot++){if(slot===activeSlot)continue;const r=readCharacterSlot(localStorage,slot);if(r.status==='empty'){if(existingSaveEvidence(localStorage,slot))return warehouse().length;continue}if(r.status!=='ready')return warehouse().length;used+=r.candidate.warehouse.length}return Math.max(warehouse().length,accountWarehouseCapacity(localStorage)-used)}catch(e){return warehouse().length}}
function autoStoreMaterials(){if(!state.autoWarehouse)return 0;let b=warehouse(),cap=sharedLocalCapacity(),count=0,totals=new Map();for(let e of state.inventory)totals.set(e.item,(totals.get(e.item)||0)+e.qty);for(let e of state.inventory.slice()){let it=DATA.items[e.item];if(!it||it.slot||it.type!=='material'||e.locked||e.favorite)continue;let keep=state.materialKeep===undefined?99:state.materialKeep;let room=b.filter(x=>stackMatch(x,e)).reduce((n,x)=>n+Math.max(0,stackLimit(e.item)-x.qty),0)+Math.max(0,cap-b.length)*stackLimit(e.item);let qty=Math.min(e.qty,room,Math.max(0,totals.get(e.item)-keep));if(qty>0){let n=moveStackQuantity(state.inventory,b,e,qty,cap);count+=n;totals.set(e.item,totals.get(e.item)-n)}}usageAdd('warehouseAuto',count);return count;}
function warehouse(){return state.warehouse||(state.warehouse=[])}
function cleanupClaim(){if(combatLocked()||!autoClaimEnabled())return 0;let n=collectPending(undefined,'healthPotion')+collectPending(undefined,'manaPotion');n+=collectPending(undefined,undefined,2);if(n)addLog('整理後自動補領：'+n+' 件。','good');return n}
function moveStackQuantity(a,b,e,qty,cap){if(!a.includes(e)||!Number.isSafeInteger(qty)||qty<1||qty>e.qty)return 0;let it=DATA.items[e.item];if(!it||it.slot&&(qty!==1||e.qty!==1))return 0;let matches=it.slot?[]:b.filter(x=>stackMatch(x,e)&&!x.locked&&!x.favorite&&!e.locked&&!e.favorite&&x.qty<stackLimit(e.item));let room=matches.reduce((n,x)=>n+stackLimit(e.item)-x.qty,0)+Math.max(0,cap-b.length)*(it.slot?1:stackLimit(e.item));if(qty>room)return 0;let left=qty;for(let x of matches){let n=Math.min(left,stackLimit(e.item)-x.qty);x.qty+=n;left-=n;}while(left){let n=Math.min(left,stackLimit(e.item));b.push({...e,uid:qty===e.qty&&left===n?e.uid:uid(),qty:n});left-=n;}e.qty-=qty;if(!e.qty)a.splice(a.indexOf(e),1);return qty;}
function transferItem(id,out,qty){
 if(!mainWritable||combatLocked()||checkExternalSave())return 0;
 const snapshot=JSON.parse(JSON.stringify(state));
 const a=out?warehouse():state.inventory,b=out?state.inventory:warehouse(),e=a.find(x=>x.uid===id);
 if(!e)return 0;
 let n=0;
 try{
  n=moveStackQuantity(a,b,e,qty===undefined?e.qty:qty,out?bagCapacity():sharedLocalCapacity());
  if(!n){bagFeedback(localized('數量無效或目標空間不足。','Invalid quantity or insufficient destination space.'));return 0;}
  usageAdd(out?'warehouseOut':'warehouseIn',n);if(!out)cleanupClaim();
  if(!saveGame(false,'個人倉庫轉移'))throw Error('save');
 }catch(err){restoreStateSnapshot(snapshot);renderAll();renderTab('inventory');bagFeedback(localized('存檔失敗，已還原倉庫轉移。','Save failed; warehouse transfer rolled back.'));return 0;}
 renderAll();renderTab('inventory');bagFeedback(localized('已轉移 ','Transferred ')+n+localized(' 件物品。',' items.'));return n;
}
function transferQuantityField(e){return DATA.items[e.item].slot?'':'<label>'+uiText('bag.r289.6','數量')+' <input class="transfer-qty" type="number" min="1" max="'+e.qty+'" value="'+e.qty+'" data-transfer-qty="'+escapeLog(e.uid)+'"></label>';}
function sharedWarehouseRows(){return '<div class="batch-panel"><h4>'+escapeLog(uiText("pending89.shared","帳號共用倉庫"))+'</h4><small>'+escapeLog(uiText("pending89.sharedNote","其他角色存放的物品可整堆領取。請先停止狩獵。"))+'</small><div class="service-actions"><button id="sharedWarehouseOpen">'+escapeLog(uiText("pending89.sharedOpen","查看共用倉庫"))+'</button><button id="expandWarehouse">'+escapeLog(uiText("pending89.expand","永久擴充 +20 格（角色 1）"))+'</button></div></div>';}
function openSharedWarehouse(){
 if(!mainWritable||combatLocked()||!recoveryLockValid()||!saveGame(false,'共用倉庫檢查'))return;
 let snapshot;try{snapshot=accountWarehouseSnapshot(localStorage)}catch(e){alert(uiText("services91.accountError","帳號存檔異常，請先救援。"));return}
 const rows=snapshot.items.filter(r=>r.slot!==activeSlot),blocked=r=>r.item.bound||DATA.items[r.item.item].bound||r.item.locked||r.item.favorite;
 showModal('帳號共用倉庫','<p>全部角色 '+snapshot.items.length+' / '+snapshot.capacity+' 格 · 剩餘 '+Math.max(0,snapshot.capacity-snapshot.items.length)+' 格'+(snapshot.overCapacity?'（超額：保留物品，請先取出）':'')+'</p><div class="service-actions"><input id="sharedSearch" placeholder="'+escapeLog(uiText("services91.search","搜尋物品"))+'"><select id="sharedCategory"><option value="all">'+escapeLog(uiText("services91.all","全部"))+'</option><option value="gear">'+escapeLog(uiText("services91.gear","裝備"))+'</option><option value="material">'+escapeLog(uiText("services91.material","材料"))+'</option><option value="other">'+escapeLog(uiText("services91.other","其他"))+'</option></select><select id="sharedSource"><option value="all">'+escapeLog(uiText("services91.allCharacters","全部角色"))+'</option>'+[1,2,3,4,5,6].filter(n=>n!==activeSlot).map(n=>'<option value="'+n+'">角色 '+n+'</option>').join('')+'</select><input id="sharedQuantity" type="number" min="1" placeholder="'+escapeLog(uiText("services91.quantity","單堆領取數量（留空整堆）"))+'"><button id="sharedSelectAll">'+escapeLog(uiText("services91.selectResults","勾選目前結果"))+'</button><button id="sharedBatch">'+escapeLog(uiText("services91.claimSelected","領取勾選"))+'</button><button id="sharedDeposit">'+escapeLog(uiText("services91.deposit","批量存入"))+'</button></div><div id="sharedList"></div>');
 const draw=()=>{const q=$('sharedSearch').value.trim().toLowerCase(),cat=$('sharedCategory').value,slot=$('sharedSource').value;$('sharedList').innerHTML=rows.map((r,i)=>{const it=DATA.items[r.item.item],kind=it.slot?'gear':it.type==='material'?'material':'other';if((cat!=='all'&&cat!==kind)||(slot!=='all'&&Number(slot)!==r.slot)||!(it.name.toLowerCase().includes(q)||itemDisplayName(r.item.item).toLowerCase().includes(q)))return '';return '<div class="itemrow manage-row"><label><input type="checkbox" data-shared-pick="'+i+'" '+(blocked(r)?'disabled':'')+'> 角色 '+r.slot+' · '+escapeLog(itemDisplayName(r.item.item))+' × '+r.item.qty+'</label></div>'}).join('')||'<p>'+escapeLog(uiText("services91.noItems","沒有符合的物品。"))+'</p>'};
 $('sharedSelectAll').onclick=()=>document.querySelectorAll('[data-shared-pick]:not(:disabled)').forEach(b=>b.checked=true);$('sharedSearch').oninput=draw;$('sharedCategory').onchange=draw;$('sharedSource').onchange=draw;draw();
 $('sharedDeposit').onclick=()=>{const entries=state.inventory.filter(e=>!blocked({item:e})&&!readTradeLedger().outgoing.includes(e.uid));showModal('批量存入共用倉庫','<p>剩餘 '+Math.max(0,snapshot.capacity-snapshot.items.length)+' 格；整堆存入，不自動合併。</p><div class="service-actions"><button id="depositAll">'+escapeLog(uiText("services91.selectAll","全選"))+'</button><button id="depositApply">'+escapeLog(uiText("services91.depositSelected","存入勾選"))+'</button></div>'+entries.map((e,i)=>'<div class="itemrow manage-row"><label><input type="checkbox" data-deposit="'+i+'"> '+escapeLog(itemDisplayName(e.item))+' × '+e.qty+'</label></div>').join(''));$('depositAll').onclick=()=>document.querySelectorAll('[data-deposit]').forEach(b=>b.checked=true);$('depositApply').onclick=()=>{const ids=[...document.querySelectorAll('[data-deposit]:checked')].map(b=>entries[Number(b.dataset.deposit)].uid);if(!ids.length||!mainWritable||combatLocked()||!recoveryLockValid()||!confirm(combatMessage("services91.confirmDeposit","存入 {count} 堆物品？",{count:ids.length})))return;if(!saveGame(false,'批量存倉前保存'))return;let fresh;try{fresh=accountWarehouseSnapshot(localStorage)}catch(e){alert(uiText("services91.saveError","存檔異常"));return}if(!accountWarehouseTransfer(localStorage,fresh,activeSlot,ids,false)){alert(uiText("services91.depositFail","存入失敗：請檢查容量、物品及儲存空間。"));return}mainWritable=false;auto=false;location.reload();};};
 $('sharedBatch').onclick=()=>{const picked=[...document.querySelectorAll('[data-shared-pick]:checked')].map(b=>rows[Number(b.dataset.sharedPick)]);if(!picked.length)return;const rawQty=$('sharedQuantity').value.trim(),qty=rawQty?Number(rawQty):undefined;if(qty!==undefined&&(picked.length!==1||!Number.isSafeInteger(qty)||qty<1||qty>picked[0].item.qty)){alert(uiText("services91.quantityError","指定數量時請只勾選一堆，並輸入有效數量。"));return}if(!mainWritable||combatLocked()||!recoveryLockValid()||!confirm(combatMessage("services91.confirmClaim","確認領取 {count} 堆物品？",{count:picked.length})))return;if(!saveGame(false,'共用倉庫交易前保存'))return;let fresh;try{fresh=accountWarehouseSnapshot(localStorage)}catch(e){alert(uiText("services91.saveError","存檔異常"));return}if(!picked.every(r=>fresh.items.some(x=>x.slot===r.slot&&JSON.stringify(x.item)===JSON.stringify(r.item)))){alert(uiText("services91.changed","物品已變更，請重新開啟倉庫。"));return}const result=crossSlotWarehouseTransfer(localStorage,fresh,[...new Set(picked.map(r=>r.slot))],activeSlot,picked.map(r=>r.item.uid),qty);if(result==='rejected'){alert(uiText("services91.claimFail","領取失敗，請確認背包容量及物品狀態。"));return}auto=false;mainWritable=false;alert(result==='committed'?uiText("services91.claimed","領取完成，重新載入角色。"):uiText("services91.pending","交易待確認，重新載入以恢復交易。"));location.reload();};
}
function warehouseRows(){let setContext={},ratingContext=new Map();return '<h4>'+uiText('ops.r292.6','個人倉庫')+' '+escapeLog(combatMessage('pending89.slots','{used} / {capacity} 格',{used:warehouse().length,capacity:sharedLocalCapacity()}))+'</h4>'+scoreSalePanel('warehouse')+sortedItems(warehouse(),bagSort,undefined,ratingContext).map(({e})=>'<div class="itemrow manage-row"><span class="manage-info"><span class="manage-name">'+itemInfo(e)+'</span>'+(DATA.items[e.item].slot?'<small>'+gearSummary(e,setContext)+'</small><small class="manage-score">'+gearRatingText(e,null,ratingContext)+'</small>':'')+'</span>'+shareGearButton(e)+transferQuantityField(e)+'<button data-withdraw="'+escapeLog(e.uid)+'">'+uiText('ops.r292.5','取出倉庫')+'</button></div>').join('')}
const bagExpansionCosts=[[30,50000],[50,150000],[70,300000,'blessingJewel',20],[90,600000,'soulJewel',30],[100,1000000,'tokens',100],[120,2000000,'sanctumShard',100],[135,5000000,'sanctumCore',30],[150,10000000,'sanctumCore',100]];
function bagCapacity(s=state){return 80+10*(Number.isInteger(s?.bagExpansion)&&s.bagExpansion>=0&&s.bagExpansion<=8?s.bagExpansion:0)}
function bagExpansionFailure(){let r=bagExpansionCosts[(bagCapacity()-80)/10];if(!r)return '已達上限';if(combatLocked()||lastSaveFailure||!mainWritable)return '請先停止戰鬥並確認存檔正常';if(state.hero.level<r[0])return '需要 Lv.'+r[0];if(state.hero.gold<r[1])return '金幣不足';if(r[2]&&(r[2]==='tokens'?state.hero.tokens:availableMaterial(r[2]))<r[3])return '材料不足';return ''}
function expandBag(){if(bagExpansionFailure()||checkExternalSave())return false;let old=JSON.stringify(state),r=bagExpansionCosts[(bagCapacity()-80)/10];if(r[2]==='tokens')state.hero.tokens-=r[3];else if(r[2]&&!spendMaterial(r[2],r[3]))return false;goldChange(-r[1],'bagExpansion');state.bagExpansion=(bagCapacity()-80)/10+1;if(!saveGame(false)){state=JSON.parse(old);return false}return true}
function bagExpansionPanel(){let r=bagExpansionCosts[(bagCapacity()-80)/10],reason=bagExpansionFailure();return '<div class="pending-cleanup"><b>背包擴充 '+bagCapacity()+' / 160 格</b>'+(r?'<p>下一階 +10 格 · Lv.'+r[0]+' · '+r[1].toLocaleString()+' 金幣'+(r[2]?' · '+(r[2]==='tokens'?'遠征徽記':DATA.items[r[2]].name)+' ×'+r[3]:'')+'</p><button id="expandBag" '+(reason?'disabled':'')+'>擴充背包</button><small>'+reason+'</small>':'<p>已達上限</p>')+'</div>'}
function inventoryOverview(){let pending=(state.pendingLoot||[]).reduce((n,e)=>n+e.qty,0),bag=state.inventory.length,stored=warehouse().length;return {bag,stored,pending}}
function inventoryOverviewRows(){let x=inventoryOverview();return '<div class="inventory-overview">'+[[uiText("pending89.bag","背包"),combatMessage("pending89.slots","{used} / {capacity} 格",{used:x.bag,capacity:bagCapacity()}),x.bag>=bagCapacity()],[uiText("pending89.warehouse","倉庫"),combatMessage("pending89.slots","{used} / {capacity} 格",{used:x.stored,capacity:sharedLocalCapacity()}),x.stored>=sharedLocalCapacity()],[uiText("pending89.pending","待補領"),combatMessage("pending89.items","{count} 件",{count:x.pending}),false]].map(v=>'<div class="inventory-metric'+(v[2]?' full':'')+'"><small>'+v[0]+'</small><b>'+v[1]+'</b></div>').join('')+'</div><p class="muted">'+escapeLog(uiText("pending89.autoClaim","自動補領："))+''+(autoClaimEnabled()?uiText("pending89.on","開啟"):uiText("pending89.off","關閉"))+' · '+escapeLog(uiText("pending89.autoStore","自動材料存倉："))+''+(state.autoWarehouse?combatMessage("pending89.keep","開啟（保留 {count} 個）",{count:state.materialKeep===undefined?99:state.materialKeep}):uiText("pending89.off","關閉"))+'</p>'}
function sortedItems(entries,mode,include,context){let utilityBase, recommendBase,rows=[],ranks={common:0,uncommon:1,rare:2,epic:3,legendary:4,divine:5};for(let i=0;i<entries.length;i++){let e=entries[i],it=e&&DATA.items[e.item];if(!it||(include&&!include(e)))continue;let rank=0;if(it.slot&&mode==='utility'){if(utilityBase===undefined)utilityBase=classUtilityScore(state.equipment);rank=classGearDelta(e,utilityBase)??-Number.MAX_VALUE}else if(it.slot&&(mode==='current'||mode==='potential')){if(!context)context=new Map();let rating=gearRatings(e,context,mode==='current'?true:'potential');rank=mode==='current'?rating.current:rating.potential}else if(it.slot&&mode==='recommend'){if(recommendBase===undefined)recommendBase=gearScore(playerStats(),state.hero.classId);rank=gearGain(e,recommendBase)}else if(mode==='enhance')rank=e.enhance||0;else if(mode==='qty')rank=e.qty;else if(mode==='quality')rank=ranks[it.rarity]||0;let row={e,i,it,rank:Number.isFinite(rank)?rank:0,category:bagCategory(it)};if(mode==='name')row.name=itemName(e);rows.push(row)}return rows.sort((a,b)=>a.category-b.category||(mode==='name'?a.name.localeCompare(b.name,'zh-Hant'):b.rank-a.rank)||a.i-b.i)}
function potionBulk(id,mode,qty){if(!isPotion(id)||!['sell','deposit','withdraw'].includes(mode)||!Number.isSafeInteger(qty)||qty<1||combatLocked())return false;let a=mode==='withdraw'?warehouse():state.inventory,b=mode==='withdraw'?state.inventory:warehouse(),eligible=e=>e.item===id&&!e.locked&&!e.favorite,available=a.reduce((n,e)=>n+(eligible(e)?e.qty:0),0);if(qty>available)return false;let price=Math.max(1,Math.floor(DATA.items[id].price*.5));if(mode==='sell'&&!Number.isSafeInteger(state.hero.gold+qty*price))return false;const snapshot=JSON.parse(JSON.stringify(state));if(mode!=='sell'){let room=b.reduce((n,e)=>n+(eligible(e)?Math.max(0,stackLimit(id)-e.qty):0),0)+Math.max(0,(mode==='withdraw'?bagCapacity():sharedLocalCapacity())-b.length)*stackLimit(id);if(qty>room)return false;let left=qty;for(let e of b){if(!eligible(e))continue;let n=Math.min(left,Math.max(0,stackLimit(id)-e.qty));e.qty+=n;left-=n}while(left){let n=Math.min(left,stackLimit(id));b.push({uid:uid(),item:id,qty:n,enhance:0,created:now(),origin:{source:'倉庫轉移'},history:[]});left-=n}}let left=qty;for(let e of a){if(!eligible(e))continue;let n=Math.min(left,e.qty);e.qty-=n;left-=n}let kept=a.filter(e=>e.qty>0);if(mode==='withdraw')state.warehouse=kept;else state.inventory=kept;if(mode==='sell')goldChange((qty*price),'sale');usageAdd(mode==='sell'?'potionSell':mode==='deposit'?'warehouseIn':'warehouseOut',qty);if(!saveGame(false)){restoreStateSnapshot(snapshot);return false;}return true}
function potionBulkRows(){return '<div class="batch-panel potion-bulk-panel"><h4>'+uiText('ops.r292.0','藥水整理')+'</h4><small>'+uiText('ops.r292.1','出售時輸入保留量；存入、領出時輸入轉移量。鎖定及收藏不受影響。')+'</small>'+['healthPotion','manaPotion','herb'].map(id=>{let count=list=>list.reduce((n,e)=>n+(e.item===id&&!e.locked&&!e.favorite?e.qty:0),0);return '<div class="itemrow manage-row"><div class="manage-info"><b>'+DATA.items[id].name+'</b><small>'+uiText('ops.r292.12','可整理：背包')+' '+count(state.inventory)+' · 倉庫 '+count(warehouse())+'</small></div><div class="potion-controls"><label>'+uiText('ops.r292.14','數量')+'<input type="number" min="0" step="1" inputmode="numeric" data-potionqty="'+id+'" placeholder="輸入數量"></label><div class="inv-actions"><button data-potionbulk="sell:'+id+'" '+(count(state.inventory)?'':'disabled')+'>'+uiText('ops.r292.2','出售多餘')+'</button><button data-potionbulk="deposit:'+id+'" '+(count(state.inventory)?'':'disabled')+'>'+uiText('ops.r292.3','批量存入')+'</button><button data-potionbulk="withdraw:'+id+'" '+(count(warehouse())?'':'disabled')+'>'+uiText('ops.r292.4','批量領出')+'</button></div></div></div>'}).join('')+'</div>'}
function wirePotionBulk(){document.querySelectorAll('[data-potionbulk]').forEach(b=>b.onclick=()=>{let [mode,id]=b.dataset.potionbulk.split(':');let list=mode==='withdraw'?warehouse():state.inventory,total=list.reduce((n,e)=>n+(e.item===id&&!e.locked&&!e.favorite?e.qty:0),0);let field=document.querySelector('[data-potionqty="'+id+'"]'),raw=field?field.value:'';if(!/^\d+$/.test(raw.trim())){bagFeedback('請輸入有效的整數數量。');return}let qty=mode==='sell'?total-Number(raw):Number(raw);if(!Number.isSafeInteger(qty)||qty<0||qty>total){bagFeedback('數量超出可整理範圍。');return}if(qty===0){bagFeedback('沒有需要整理的藥水。');return}let price=Math.max(1,Math.floor(DATA.items[id].price*.5));if(!confirm(b.textContent+' '+DATA.items[id].name+' '+qty+' 瓶？'+(mode==='sell'?' 可得 '+qty*price+' 金幣。':'')))return;if(!potionBulk(id,mode,qty)){bagFeedback('無法整理：請確認安全狀態、數量及容量。');return}renderAll();renderTab('inventory')})}
function potionRows(){let ids=["healthPotion","manaPotion","herb"];return '<section class="inv-section"><h4>藥水與補給</h4><small>背包補給 · 共用 3 秒冷卻。</small>'+ids.map(id=>{let it=DATA.items[id],i=state.inventory.findIndex(e=>e.item===id&&e.qty>0);return '<div class="itemrow manage-row"><div class="manage-info"><b>'+itemDisplayName(id)+'</b><small>持有：'+gemCount(id)+(gemCount(id)===0?'（已用完）':'')+' · '+itemDescription(id)+' · '+potionBreakdown(id,state.hero)+'</small></div><button data-use="'+i+'" '+(i<0?'disabled':'')+'>使用</button></div>'}).join('')+'</section>'}
function bagRows(){let names=['裝備','材料','藥水','寶石','任務物品','收藏／特殊'];let setContext={},rows=sortedItems(state.inventory,bagSort,bagMatches),utilityBase=rows.some(x=>x.it.slot)?classUtilityScore(state.equipment):undefined;return names.map((name,c)=>'<h4>'+name+'</h4>'+ (rows.filter(x=>x.category===c).map(({e,i,it})=>'<div class="itemrow inv-card"><div class="inv-info">'+(it.slot?'<label><input type="checkbox" data-selectgear="'+escapeLog(e.uid)+'" '+(selectedGear.has(e.uid)?'checked':'')+'> 勾選</label>':'')+'<div class="inv-name">'+itemLabel(e)+'</div><small>數量 '+e.qty+(it.slot?' · '+it.slot:'')+'</small>'+(it.slot?'<small class="inv-stats">'+gearSummary(e,setContext)+'</small><small class="inv-rating">'+(gearRecommendation(e)+'｜'+classUtilityText(e,utilityBase)).split('｜').map(v=>'<span class="inv-rating-part">'+escapeLog(v)+'</span>').join('')+''+'</small><small class="inv-compare">'+compareGear(e)+'</small>':'')+'</div><div class="inv-actions">'+(it.slot?shareGearButton(e)+'<button data-equip="'+i+'" '+(gearWearFailure(e)?'disabled':'')+'>裝備</button><button data-lock="'+i+'">'+(e.locked?'解鎖':'鎖定')+'</button><button data-favorite="'+i+'">'+(e.favorite?'取消收藏':'收藏')+'</button>':it.type==='consumable'?'<button data-use="'+i+'">使用</button>':'')+transferQuantityField(e)+'<button data-deposit="'+escapeLog(e.uid)+'">存入倉庫</button>'+(!manualGear(e)?(it.slot?'<small>處理受限：'+(e.locked?'已鎖定 ': '')+(e.favorite?'已收藏 ': '')+(e.gem?'已鑲嵌':'')+'</small>':''):'<button data-sell="'+escapeLog(e.uid)+'">出售</button><button data-dismantle="'+escapeLog(e.uid)+'">分解</button>')+'</div></div>').join('')||'<small>無物品</small>')).join('')}
function potentialGearGain(e){let it=DATA.items[e.item],slot=it.slot,old=hEquipment(slot),base={...state.equipment},next={...base};if(old)base[slot]=intrinsicGear(old);next[slot]=intrinsicGear(e);return gearScore(playerStats(next),state.hero.classId)-gearScore(playerStats(base),state.hero.classId)}
function weakerSafeGear(e){if(protectedGear(e)||e.qty!==1)return false;let it=DATA.items[e.item],w=hEquipment(it.slot);if(!w||w.qty!==1||!DATA.items[w.item]||DATA.items[w.item].slot!==it.slot)return false;let a=gearValues(e),b=gearValues({...w,excellent:null,lifeBonus:0}),keys=Object.keys(a);if([e,w].some(x=>Object.keys(x.affixes||{}).some(k=>!keys.includes(k))))return false;if(!keys.every(k=>Number.isFinite(a[k])&&Number.isFinite(b[k])&&a[k]<=b[k])||!keys.some(k=>a[k]<b[k]))return false;if(w.item===e.item)return true;return potentialGearGain(e)<0}
function selectWeakerGear(){selectedGear.clear();state.inventory.filter(e=>weakerSafeGear(e)&&bagMatches(e)).forEach(e=>selectedGear.add(e.uid));return selectedGear.size}
function lowerPotentialGear(e){if(protectedGear(e)||e.qty!==1)return false;let w=hEquipment(DATA.items[e.item].slot);if(!w||w.qty!==1)return false;let d=potentialGearGain(e);return Number.isFinite(d)&&d<-1e-7&&!smartEquipImproves(e)}
function selectLowerPotentialGear(){selectedGear.clear();state.inventory.filter(e=>lowerPotentialGear(e)&&bagMatches(e)).forEach(e=>selectedGear.add(e.uid));return selectedGear.size}
function selectSafeGear(){selectedGear.clear();state.inventory.filter(e=>!protectedGear(e)&&manualGear(e)&&bagMatches(e)).forEach(e=>selectedGear.add(e.uid));return selectedGear.size}
function wireBag(){if($('pendingBuybackOpen'))$('pendingBuybackOpen').onclick=openPendingBuyback;if($('pendingExpiryApply'))$('pendingExpiryApply').onclick=()=>{const mode=$('pendingExpiryMode').value;if(!['sell','dismantle'].includes(mode))return;if(mode===pendingExpiryMode())return;if(mode==='dismantle'&&!confirm(localized('到期裝備將分解成鐵礦並直接存入材料保管箱，確定？','Expired gear will be dismantled into iron ore in the material vault. Confirm?')))return;const snapshot=JSON.parse(JSON.stringify(state));if(mode==='sell')delete state.pendingExpiryMode;else state.pendingExpiryMode=mode;if(!saveGame(false,'待補領期限設定')){restoreStateSnapshot(snapshot);$('pendingExpiryMode').value=pendingExpiryMode();$('pendingExpiryFeedback').textContent=localized('儲存失敗，設定已還原。','Save failed; setting restored.');return}$('pendingExpiryFeedback').textContent=localized('設定已儲存。','Setting saved.');};if($('expandWarehouse'))$('expandWarehouse').onclick=()=>{const r=warehouseExpansionCosts[(accountWarehouseCapacity(localStorage)-120)/20];if(activeSlot!==1||!r){alert('請使用角色 1，或已達上限。');return}if(confirm('Lv.'+r[0]+'，消耗 '+r[1].toLocaleString()+' 金幣擴充 20 格？')){if(expandAccountWarehouse()){renderAll();renderTab('inventory')}else alert('擴充失敗，請確認資源及存檔。')}};if($('sharedWarehouseOpen'))$('sharedWarehouseOpen').onclick=openSharedWarehouse;if($('expandBag'))$('expandBag').onclick=()=>{if(confirm('確認消耗資源永久擴充 10 格？')){if(expandBag()){renderAll();renderTab('inventory')}else alert('擴充未完成，請確認存檔及資源。')}};if($('bagQuality')){$('bagQuality').value=bagQuality;$('bagQuality').onchange=()=>{bagQuality=$('bagQuality').value;selectedGear.clear();renderTab('inventory')}}if($('bagMaxScore')){$('bagMaxScore').value=bagMaxScore;$('bagMaxScore').onchange=()=>{let v=$('bagMaxScore').value.trim();bagMaxScore=v&&Number.isFinite(Number(v))&&Number(v)>=0?v:'';selectedGear.clear();renderTab('inventory')}}document.querySelectorAll('[data-materialsell]').forEach(b=>b.onclick=()=>{let id=b.dataset.materialsell,field=document.querySelector('[data-materialqty="'+id+'"]');if(stackSale(id,Number(field.value))){renderAll();renderTab('inventory')}else bagFeedback('未出售：請確認數量及安全狀態。')});for(let where of ['inventory','pendingLoot','warehouse']){let b=$('sell-'+where);if(b)b.onclick=()=>{let raw=$('score-'+where).value.trim();if(!raw||!validScoreLimit(Number(raw))){bagFeedback('請輸入有效評分門檻。');return}let count=$('score-count-'+where).value.trim(),limit=count?Number(count):Infinity;if(!(limit===Infinity||Number.isSafeInteger(limit)&&limit>0)){bagFeedback('件數須為正整數，或留空全部。');return}let n=scoreSale(where,Number(raw),limit);if(n){renderAll();renderTab('inventory');bagFeedback('已出售 '+n+' 件。')}else bagFeedback('沒有符合條件的裝備、已取消或戰鬥中。')}}if($("autoPendingMaterials"))$("autoPendingMaterials").onchange=()=>{state.autoPendingMaterials=$("autoPendingMaterials").checked;saveGame(false);renderAll();renderTab("inventory")};if($('selectLowerPotentialGear'))$('selectLowerPotentialGear').onclick=()=>{selectLowerPotentialGear();renderTab('inventory')};if($('selectWeakerGear'))$('selectWeakerGear').onclick=()=>{selectWeakerGear();renderTab('inventory')};if($('selectSafeGear'))$('selectSafeGear').onclick=()=>{selectSafeGear();renderTab('inventory')};document.querySelectorAll('[data-selectgear]').forEach(b=>b.onchange=()=>{if(b.checked)selectedGear.add(b.dataset.selectgear);else selectedGear.delete(b.dataset.selectgear);updateSelection()});document.querySelectorAll('[data-selected]').forEach(b=>b.onclick=()=>selectedAction(b.dataset.selected));if($('clearSelected'))$('clearSelected').onclick=()=>{selectedGear.clear();renderTab('inventory')};if($('sourceLookup'))$('sourceLookup').onclick=openItemSources;let q=$('bagSearch'),sort=$('bagSort');if(q){q.value=bagSearch;q.oninput=()=>{bagSearch=q.value;selectedGear.clear();updateSelection();$('bagRows').innerHTML=bagRows();wireDetail()}}if(sort){sort.value=bagSort;sort.onchange=()=>{bagSort=sort.value;pendingPage=0;renderTab('inventory')}}for(let key of ['lock','favorite'])document.querySelectorAll('[data-'+key+']').forEach(b=>b.onclick=()=>{let e=state.inventory[Number(b.dataset[key])],k=key==='lock'?'locked':'favorite';if(e){e[k]=!e[k];saveGame(false);renderTab('inventory')}})}
function masterGain(exp){if(state.hero.level<60)return;let h=state.hero;h.masterExp=(h.masterExp||0)+exp;while(h.masterExp>=10000&&(h.masterLevel||0)<100){h.masterExp-=10000;h.masterLevel=(h.masterLevel||0)+1}if(h.masterLevel===100)h.masterExp=0}
function levelUp(){let h=state.hero;while(h.exp>=expNeed()){h.exp-=expNeed();h.level++;h.freePoints+=3;applyAutoStat();recalc();h.hp=h.maxHp;h.mp=h.maxMp;addLog('等級提升！現在 Lv.'+h.level+'，獲得 3 點屬性點。','rare');logHistory('角色升至 Lv.'+h.level)}}function expNeed(){let l=state.hero.level;return Math.floor(80+l*l*22*(1+Math.min(2,Math.max(0,l-30)*.025))*(1+Math.min(.5,Math.max(0,(state.hero.rebirth||0)-4)*.01)))}
function questPeriod(kind){let d=new Date();d.setHours(0,0,0,0);if(kind==='week')d.setDate(d.getDate()-(d.getDay()+6)%7);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
function recordQuestMetric(metric,count=1){let q=state.quests;q.periods=q.periods||{};for(const kind of ['day','week']){let key=questPeriod(kind);if(!q.periods[kind]||q.periods[kind].key!==key)q.periods[kind]={key,kills:0};let r=q.periods[kind];r[metric]=(r[metric]||0)+count}}
function recordQuestKill(count=1){recordQuestMetric('kills',count)}
function challengeReceiptId(id){return typeof id==='string'&&/^(?:challenge-(?:day|week)-(?:[0-9]+|(?:boss|rebirth)-[0-9]+):[0-9]{4}-[0-9]{1,2}-[0-9]{1,2}|career:(?:hunt|rebirth|boss):[0-9]+)$/.test(id)}
function challengeClaimed(id){if(state.quests.done.includes(id)||(state.challengeClaims||[]).includes(id))return true;if(!challengeReceiptId(id))return false;try{const r=readReceipt(localStorage,activeSlot);return !!(r&&r.created===state.created&&r.challengeClaims?.includes(id))}catch(e){return true}}
// P57: view-only snapshot, never used to authorize reward transactions.
function questViewClaimChecker(){const local=new Set([...state.quests.done,...(state.challengeClaims||[])]);let receiptChecked=false,receiptClaims=null,receiptInvalid=false;return id=>{if(local.has(id))return true;if(!challengeReceiptId(id))return false;if(!receiptChecked){receiptChecked=true;try{const r=readReceipt(localStorage,activeSlot);if(r&&r.created===state.created)receiptClaims=new Set(r.challengeClaims||[]);}catch(e){receiptInvalid=true;}}return receiptInvalid||!!(receiptClaims&&receiptClaims.has(id));};}
// P100: current receipt-backed challenges award gold only. One durable transaction.
function claimAllChallenges(){
 overviewRewardCache=null;if(!mainWritable||checkExternalSave())return false;
 const rows=expeditionQuests().filter(q=>challengeReceiptId(q.id)&&!challengeClaimed(q.id)&&q.progress>=q.need);
 if(!rows.length)return false;
 // Future non-gold rewards retain the fully validated individual path until reviewed.
 if(rows.some(q=>q.exp!==0||q.potion||q.rep)){for(const q of rows)if(!claimExpedition(q.id))return false;return true}
 let gold=state.hero.gold;const ids=new Set();
 for(const q of rows){if(ids.has(q.id)||!Number.isSafeInteger(q.gold)||q.gold<0||!Number.isSafeInteger(gold+q.gold)){addLog(uiText('quest100.limit','獎勵超出安全上限，未領取。'),'bad');return false}ids.add(q.id);gold+=q.gold}
 const snapshot=JSON.parse(JSON.stringify(state));
 try{for(const q of rows)applyExpeditionReward(q);if(!saveGame(false,'批量挑戰領獎'))throw Error('challenge save failed')}
 catch(e){restoreStateSnapshot(snapshot);addLog(uiText('quest100.fail','挑戰獎勵未保存，可重新領取。'),'bad');return false}
 addLog(combatMessage('quest100.success','已領取 {count} 項挑戰獎勵。',{count:rows.length}),'rare');renderAll();renderTab('quests');return true;
}
function extraQuests(kills=totalKills()){let q=state.quests,periods=q.periods||{};let out=[];['day','week'].forEach(kind=>{let key=questPeriod(kind),r=periods[kind];out.push({id:kind+':'+key,name:kind==='day'?'每日 · 自由狩獵':'每週 · 遠征委託',progress:r&&r.key===key?r.kills:0,need:kind==='day'?10:50,gold:kind==='day'?120:600,exp:kind==='day'?80:400})});for(const [kind,need,gold] of [['day',100,1500],['day',500,5000],['week',1000,12000],['week',5000,40000]]){let key=questPeriod(kind),r=periods[kind];out.push({id:'challenge-'+kind+'-'+need+':'+key,name:(kind==='day'?'每日':'每週')+' · 狩獵 '+need+' 隻',progress:r&&r.key===key?r.kills:0,need,gold,exp:0})}for(const [kind,metric,need,gold] of [["day","boss",1,1000],["week","boss",10,10000],["day","rebirth",1,2000],["week","rebirth",5,12000]]){let key=questPeriod(kind),r=periods[kind];out.push({id:"challenge-"+kind+"-"+metric+"-"+need+":"+key,name:(kind==="day"?"每日":"每週")+" · "+(metric==="boss"?"首領討伐":"輪迴")+" "+need+" 次",progress:r?.key===key?(r[metric]||0):0,need,gold,exp:0})}[10,20,40,60].forEach(l=>out.push({id:'career:'+l,name:'職業成長 · Lv.'+l,progress:state.hero.level,need:l,gold:l*20,exp:l*10}));out.push({id:'collection:maps',name:'收藏 · 六地圖探索紀念',progress:state.stats.explored.length,need:6,gold:1000,exp:500});out.push({id:'event:ember-expedition',name:'常駐活動 · 餘燼遠征',progress:state.stats.bosses||0,need:3,gold:750,exp:450,rep:30});for(const n of [100,500,2000,10000,50000,200000])out.push({id:'career:hunt:'+n,name:'長期 · 累計擊殺 '+n,progress:kills,need:n,gold:n*5,exp:0});for(const n of [5,10,25,50,100,250,500])out.push({id:'career:rebirth:'+n,name:'長期 · 輪迴 '+n+' 次',progress:state.hero.rebirth||0,need:n,gold:n*1000,exp:0});for(const n of [10,50,200,1000,5000])out.push({id:'career:boss:'+n,name:'長期 · 首領討伐 '+n+' 次',progress:state.stats.bosses||0,need:n,gold:n*100,exp:0});return out}
const weeklyRoutes={
 hunt:{name:'地區巡獵',goal:100},
 boss:{name:'區域首領討伐',goal:3},
 endless:{name:'無盡魔潮挑戰',goal:25}
};
const weeklyRewards={chaosCrystal:3,soulJewel:1,lifeJewel:1};
function expeditionWeek(clock=Date.now()){return Math.floor((dailyRewardDay(clock)+3)/7);}
function validWeeklyReceipt(value){
 return !!value&&Number.isSafeInteger(value.week)&&value.week>=0&&Number.isSafeInteger(value.total)&&value.total>0;
}
function validWeeklyExpedition(value){
 if(!value||!Object.prototype.hasOwnProperty.call(weeklyRoutes,value.route)||!Number.isSafeInteger(value.week)||value.week<0)return false;
 const validMap=value.route==='endless'?value.map===null:maps.some(map=>map.id===value.map);
 return validMap&&Number.isInteger(value.progress)&&value.progress>=0&&value.progress<=weeklyRoutes[value.route].goal;
}
function weeklyOffers(week,s=state){
 if(!s||s.hero.level<20)return [];
 const available=maps.filter(map=>s.stats.explored.includes(map.id)&&s.hero.level>=map.level);
 const rotate=choices=>choices.length?choices[week%choices.length]:null;
 const hunt=rotate(available);
 const boss=rotate(available.filter(map=>bossRoomEligible(map,s)));
 const offers=[];
 if(hunt)offers.push({route:'hunt',map:hunt.id});
 if(boss)offers.push({route:'boss',map:boss.id});
 offers.push({route:'endless',map:null});
 return offers;
}
function acceptWeeklyExpedition(route,map,clock=Date.now()){
 if(!state||!mainWritable||combatLocked()||checkExternalSave())return false;
 const week=expeditionWeek(clock),account=accountRewardGuard(),current=state.weeklyExpedition;
 if(!account||account.weeklyExpeditionReceipt?.week>=week||current?.week>=week||
    !weeklyOffers(week).some(offer=>offer.route===route&&offer.map===map))return false;
 const snapshot=JSON.parse(JSON.stringify(state));
 state.weeklyExpedition={week,route,map,progress:0};
 if(saveGame(false,'接取每週遠征'))return true;
 restoreStateSnapshot(snapshot);
 return false;
}
function abandonWeeklyExpedition(clock=Date.now()){
 if(!state||!mainWritable||lastSaveFailure||combatLocked()||checkExternalSave()||state.weeklyExpedition?.week!==expeditionWeek(clock)||state.weeklyExpedition.progress>=weeklyRoutes[state.weeklyExpedition.route].goal)return false;
 const before=JSON.parse(JSON.stringify(state));delete state.weeklyExpedition;
 if(saveGame(false,'放棄每週遠征'))return true;
 restoreStateSnapshot(before);return false;
}
function recordWeeklyExpedition(route,map,amount=1,clock=Date.now()){
 const current=state?.weeklyExpedition;
 if(!current||current.week!==expeditionWeek(clock)||current.route!==route||current.map!==map||
    !Number.isSafeInteger(amount)||amount<1)return;
 const goal=weeklyRoutes[route].goal;
 // Endless requires the wave to be reached in a single run.
 current.progress=Math.min(goal,route==='endless'?Math.max(current.progress,amount):current.progress+amount);
}
function claimWeeklyExpedition(reward,clock=Date.now()){overviewRewardCache=null;
 const current=state?.weeklyExpedition,week=expeditionWeek(clock);
 if(!current||current.week!==week||current.progress<weeklyRoutes[current.route].goal||!Object.prototype.hasOwnProperty.call(weeklyRewards,reward)||
    !mainWritable||combatLocked()||checkExternalSave())return false;
 const account=accountRewardGuard(),receipt=account?.weeklyExpeditionReceipt;
 if(!account||receipt?.week>=week||receipt?.total===Number.MAX_SAFE_INTEGER)return false;
 const snapshot=JSON.parse(JSON.stringify(state));
 try{
  if(!grantLoginReward(reward,weeklyRewards[reward],'每週遠征'))throw Error('reward delivery');
  state.weeklyExpeditionReceipt={week,total:(receipt?.total||0)+1};
  if(saveGame(false,'每週遠征領獎'))return true;
 }catch(e){}
 restoreStateSnapshot(snapshot);
 return false;
}
function weeklyRouteText(offer){
 const route=weeklyRoutes[offer.route],map=maps.find(m=>m.id===offer.map);
 return offer.route==='endless'?route.name+' · 單次擊敗 '+route.goal+' 波':route.name+' · '+map.name+' · '+route.goal+(offer.route==='boss'?' 次':' 隻');
}
function openWeeklyExpedition(message=''){
 const week=expeditionWeek(),account=accountRewardGuard(),receipt=account?.weeklyExpeditionReceipt;
 const current=state.weeklyExpedition?.week===week?state.weeklyExpedition:null;
 const offers=weeklyOffers(week),total=receipt?.total||0,milestones=[4,12,26,52,104,156];
 const next=milestones.find(goal=>goal>total),locked=combatLocked()?'disabled':'';
 const rewards=Object.entries(weeklyRewards).map(([id,n])=>'<button data-weekly-reward="'+id+'" '+locked+'>'+DATA.items[id].name+' ×'+n+'</button>').join('');
 let body='<p>台灣時間每週一 00:00 更新。任選一條路線，完成後三選一領獎。同瀏覽器帳號每週限領一次。</p>';
 if(!account)body+='<p>帳號資料暫時無法驗證。</p>';
 else if(receipt?.week>=week)body+='<p>本期領獎已結算。</p>';
 else if(current)body+='<p>'+weeklyRouteText(current)+' · '+current.progress+' / '+weeklyRoutes[current.route].goal+'</p>'+
  (current.progress>=weeklyRoutes[current.route].goal?'<div class="service-actions">'+rewards+'</div>':'<p>'+localized('可在不同時段接續進度，自動輪迴不受任務進度限制。','Progress can be resumed later; this quest does not block auto rebirth.')+'</p><div class="service-actions"><button id="weeklyAbandon" '+locked+'>'+localized('放棄任務','Abandon quest')+'</button></div>');
 else if(!offers.length)body+='<p>角色達 Lv.20 開放。</p>';
 else body+=offers.map((offer,index)=>'<div class="itemrow"><span>'+weeklyRouteText(offer)+'</span><button data-weekly-accept="'+index+'" '+locked+'>接取</button></div>').join('');
 body+='<p>累計完成 '+total+' 週'+(next?' · 下一里程碑 '+next+' 週':'')+'。無須連續完成。</p><p role="status">'+escapeLog(message)+'</p>';
 showModal('每週遠征',body);
 if($('weeklyAbandon'))$('weeklyAbandon').onclick=()=>{if(confirm(localized('放棄後本次進度將清除，確定？','Abandon and reset this quest progress?')))openWeeklyExpedition(abandonWeeklyExpedition()?localized('已放棄','Abandoned'):localized('未能保存','Unable to save'));};
 document.querySelectorAll('[data-weekly-accept]').forEach(button=>button.onclick=()=>{
  const offer=offers[Number(button.dataset.weeklyAccept)];
  if(!offer||!confirm('接取後本期將採用此路線。確定接取？'))return;
  openWeeklyExpedition(acceptWeeklyExpedition(offer.route,offer.map)?'已接取。':'未能接取，請確認本期、戰鬥狀況及存檔。');
 });
 document.querySelectorAll('[data-weekly-reward]').forEach(button=>button.onclick=()=>{
  openWeeklyExpedition(claimWeeklyExpedition(button.dataset.weeklyReward)?'獎勵已保存。':'未能領獎，請確認本期、戰鬥狀況及存檔。');
 });
}
let expeditionReturnDays=0;
function returningExpeditionDays(s,at=now()){
 return Number.isFinite(s?.lastSeen)&&s.lastSeen>0?Math.max(0,Math.floor((at-s.lastSeen)/86400000)):0;
}
function validExpeditionFocus(focus){
 return !!focus&&['collection','mastery'].includes(focus.kind)&&maps.some(map=>map.id===focus.map);
}
function saveExpeditionFocus(kind,map){
 const next={kind,map};
 if(!state||!mainWritable||combatLocked()||state.bossRoom||!validExpeditionFocus(next)||checkExternalSave())return false;
 if(state.expeditionFocus?.kind===kind&&state.expeditionFocus.map===map)return true;
 const snapshot=JSON.parse(JSON.stringify(state));
 state.expeditionFocus=next;
 if(saveGame(false,'保存遠征目標'))return true;
 restoreStateSnapshot(snapshot);
 return false;
}
function expeditionJournal(s=state){
 const seen=new Set(Object.values(s.registry||{}).map(row=>row.item));
 for(const item of s.pendingLoot||[])seen.add(item.item);
 const explored=new Set(s.stats.explored);
 return maps.map(map=>{
  const pool=map.exclusiveGear||[],missing=pool.filter(id=>!seen.has(id));
  const kills=bossMasteryCount(s,map),next=bossMasteryMilestones.find(n=>n>kills);
  const accessible=s.hero.level>=Math.max(1,map.level-2);
  return {map,missing,found:pool.length-missing.length,total:pool.length,kills,next,explored:explored.has(map.id),accessible};
 });
}
function expeditionNextStep(s,journal,account,clock=now()){
 const week=expeditionWeek(clock),active=s.weeklyExpedition;
 const weeklyAvailable=active?.week===week&&account&&!(account.weeklyExpeditionReceipt?.week>=week);
 const goal=weeklyAvailable?weeklyRoutes[active.route].goal:0;
 if(weeklyAvailable&&active.progress>=goal)return {action:'weekly',text:'本週遠征 · '+active.progress+' / '+goal+' · 可領取'};
 const past=(s.finaleHistory||[]).find(row=>row.month<=finaleMonth(clock)&&row.best>=finaleRotation(row.month).goal&&account&&!account.finaleClaims?.includes(row.month));
 if(past)return {action:'finale',text:'有已通關的月度挑戰獎勵可補領。'};
 if(weeklyAvailable)return {action:'weekly',text:'本週遠征 · '+active.progress+' / '+goal};
 if(s.expeditionFocus){
  const row=journal.find(entry=>entry.map.id===s.expeditionFocus.map);
  if(row){
   const master=s.expeditionFocus.kind==='mastery',level=Math.max(master?122:100,row.map.level),complete=master?row.next===undefined:row.missing.length===0;
   if(complete)return {action:'focus',text:row.map.name+' · 已達目標，可在下方改追蹤其他區域。'};
   const requirement=s.hero.level<level?' · Lv.'+level+' 開放':'';
   const progress=master?row.kills+' / '+row.next:row.found+' / '+row.total;
   return {action:'focus',text:row.map.name+' · '+(master?'首領精熟':'首領限定收藏')+' '+progress+requirement};
  }
 }
 if(s.hero.level<20)return {action:'quests',text:'接續主線與區域探索；Lv.20 開放每週遠征。'};
 return {action:'weekly',text:account?.weeklyExpeditionReceipt?.week>=week?'本週遠征已結算；可追蹤區域收藏或首領精熟。':'選擇本週遠征，或在下方設定長期追蹤目標。'};
}
function openExpeditionJournal(message=''){
 const journal=expeditionJournal(),account=accountRewardGuard(),next=expeditionNextStep(state,journal,account);
 const returning=expeditionReturnDays>=14?'<p>離開 '+expeditionReturnDays+' 天後回到遠征。從目前角色進度接續即可。</p>':'';
 const locked=combatLocked()||state.bossRoom?'disabled':'';
 const summaries=journal.map(row=>{
  const id=row.map.id,focus=state.expeditionFocus;
  const tracked=kind=>focus?.map===id&&focus.kind===kind;
  return '<div class="itemrow"><div><b>'+row.map.name+'</b>'+
   '<small>'+(!row.accessible?'前往需 Lv.'+Math.max(1,row.map.level-2):row.explored?'已探索':'尚未探索')+' · 首領限定 '+row.found+' / '+row.total+'</small>'+
   (row.missing.length?'<small>缺少 '+row.missing.map(id=>DATA.items[id].name).join('、')+'</small>':'')+
   '<small>首領精熟 '+row.kills+(row.next===undefined?' · 已滿階':' / '+row.next)+'</small></div>'+
   '<div class="service-actions"><button data-journal-collection="'+id+'" '+(locked||tracked('collection')?'disabled':'')+'>'+(tracked('collection')?'已追蹤收藏':'追蹤收藏')+'</button>'+
   '<button data-journal-mastery="'+id+'" '+(locked||tracked('mastery')?'disabled':'')+'>'+(tracked('mastery')?'已追蹤精熟':'追蹤精熟')+'</button></div></div>';
 }).join('');
 const tracked=journal.find(row=>row.map.id===state.expeditionFocus?.map);
 const route=tracked&&tracked.accessible&&tracked.map.id!==state.map?'<button id="journalTravel" '+locked+'>前往 '+tracked.map.name+'</button>':'';
 const shortcuts='<div class="service-actions">'+route+'<button id="journalWeekly">每週遠征</button><button id="journalFinale">終局回顧</button>'+
   '<button id="journalRefine">材料提煉</button></div>';
 showModal('遠征路線',returning+'<h4>接續目標</h4><p>'+escapeLog(next.text)+'</p>'+shortcuts+
  '<details class="info-section" '+(next.action==='focus'?'open':'')+'><summary>各區收藏與首領精熟</summary>'+summaries+'</details>'+
  '<p role="status">'+escapeLog(message)+'</p>',true);
 $('journalWeekly').onclick=()=>openWeeklyExpedition();
 $('journalFinale').onclick=()=>openFinale();
 $('journalRefine').onclick=openMaterialExchange;
 if($('journalTravel'))$('journalTravel').onclick=()=>{if(!combatLocked()&&!state.bossRoom&&!checkExternalSave()){closeModal();travel(tracked.map.id);}};
 for(const kind of ['collection','mastery'])document.querySelectorAll('[data-journal-'+kind+']').forEach(button=>button.onclick=()=>{
  const id=button.getAttribute('data-journal-'+kind);
  openExpeditionJournal(saveExpeditionFocus(kind,id)?'已保存追蹤目標。':'未保存追蹤，請確認戰鬥狀態與存檔。');
 });
}
function expeditionQuests(){const kills=totalKills(),regionalNames=new Map(maps.map(m=>[m,regionName(m)]));let q=[{id:'intro',name:'灰燼的徵兆',progress:kills,need:3,gold:100,exp:50},{id:'hunt10',name:'自由狩獵委託',progress:kills,need:10,gold:150,exp:0,potion:2}];maps.forEach(m=>{let i=regionQuestRank(m);let visited=state.stats.explored.includes(m.id),hunt=m.monsters.reduce((n,k)=>n+(state.quests.kills[k]||0),0);q.push({id:'explore:'+m.id,name:localized('探索 · ','Explore · ')+regionalNames.get(m),progress:visited?1:0,need:1,gold:80*(i+1),exp:40*(i+1)});q.push({id:'hunt:'+m.id,name:localized('主線 · ','Survey · ')+regionalNames.get(m) +localized(' 魔物調查',''),progress:hunt,need:5+i*3,gold:150*(i+1),exp:100*(i+1)});q.push({id:'boss:'+m.id,name:localized('首領挑戰 · ','Boss Hunt · ')+regionalNames.get(m),progress:state.quests.kills[m.boss]||0,need:1,gold:300*(i+1),exp:200*(i+1),rep:15});q.push({id:'ecology:'+m.id,name:localized('生態調查 · ','Field Ecology · ')+regionalNames.get(m),progress:m.monsters.filter(k=>(state.quests.kills[k]||0)>=3+i).length,need:m.monsters.length,gold:250*(i+1),exp:150*(i+1),rep:5, hint:'每種普通魔物各擊敗 '+(3+i)+' 次'});q.push({id:'expert:'+m.id,name:localized('區域專精 · ','Regional Expertise · ')+regionalNames.get(m),progress:m.monsters.filter(k=>(state.quests.kills[k]||0)>=15+i*5).length+Math.min(1,state.quests.kills[m.boss]||0),need:m.monsters.length+1,gold:500*(i+1),exp:300*(i+1),rep:10,hint:'每種普通魔物各擊敗 '+(15+i*5)+' 次，並擊敗區域首領'}) ;q.push({id:'regional:hunt:'+m.id,name:localized('區域精熟 · ','Regional Mastery · ')+regionalNames.get(m),progress:hunt,need:30+i*10,gold:400*(i+1),exp:250*(i+1),rep:10})});maps.forEach(m=>{let i=regionQuestRank(m);for(let tier of [1,2,3]){let need=(100+i*50)*tier*tier;q.push({id:'veteran:'+m.id+':'+tier,name:localized('遠征精英 ','Expedition Veteran ')+tier+' · '+regionalNames.get(m),progress:m.monsters.filter(k=>(state.quests.kills[k]||0)>=need).length+Math.min(1,state.quests.kills[m.boss]||0),need:m.monsters.length+1,gold:1000*(i+1)*tier,exp:600*(i+1)*tier,rep:15*tier,hint:'每種普通魔物各擊敗 '+need+' 次，並擊敗區域首領'})}});maps.forEach(m=>{let i=regionQuestRank(m);for(let n of [10,50,200,500,1000])q.push({id:'bossMastery:'+m.id+':'+n,name:localized('首領精熟 · ','Boss Mastery · ')+regionalNames.get(m)+' '+n+localized(' 次',' kills'),progress:state.quests.kills[m.boss]||0,need:n,gold:0,exp:100*n*(i+1),rep:Math.ceil(n/2),hint:'累計擊敗區域首領 '+n+' 次'})});const defeatedRegions=maps.filter(m=>(state.quests.kills[m.boss]||0)>0).length;[2,4,6].forEach(n=>q.push({id:"regional:mastery:"+n,name:"遠征里程碑 · 征服 "+n+" 個區域首領",progress:defeatedRegions,need:n,gold:500*n,exp:300*n,rep:10*n}));return q.concat(extraQuests(kills))}
function regionalChallengeReady(m){return !!(m&&m.id===state.map&&state.hero.level>=Math.max(8,m.level)&&!combatLocked()&&!dungeon&&(state.quests.kills[m.boss]||0)===0&&m.monsters.reduce((n,id)=>n+(state.quests.kills[id]||0),0)>=5+regionQuestRank(m)*3)}
function startRegionalChallenge(id){let m=maps.find(x=>x.id===id);if(!regionalChallengeReady(m)){addLog('請在指定區域完成魔物調查、達到挑戰等級並脫離戰鬥。','bad');return false}auto=false;spawnMonster(true);addLog('區域首領挑戰開始：'+target.name,'rare');renderAll();return true}
function bossQuestHint(q){let m=questMap(q);return m&&q.id.indexOf('boss:')===0?'目標：擊敗 '+DATA.monsters[m.boss][0]+' 1 次。完成區域魔物調查且達 Lv.'+Math.max(8,m.level)+'，可於任務頁免費挑戰（首次擊敗前可重試）；亦可在 '+m.name+' 進入混沌工坊血色試煉（Lv.8、入場券 ×1），或探索隨機地城至最後房間。':''}
function questMap(q){let parts=q.id.split(':');return ['explore','hunt','boss','ecology','expert','veteran','bossMastery'].includes(parts[0])?maps.find(m=>m.id===parts[1]):null}
function trackedQuest(rows=expeditionQuests(),claimed=questViewClaimChecker()){let first;for(const q of rows){if(claimed(q.id))continue;if(q.id===state.quests.tracked)return q;if(!first)first=q;}return first;}
function updateQuestGuide(rows,claimed){let q=trackedQuest(rows,claimed),hint=q&&q.progress<q.need?bossQuestHint(q):'';setHudText('mainQuest',q?q.name:'目前任務皆已領取');setHudText('questProgress',q?Math.min(q.progress,q.need)+'/'+q.need+(q.progress>=q.need?' · 可領獎':(hint?' · '+hint:'')):'');let m=q&&questMap(q),nav=$('questNavigate'),disabled=!m||combatLocked();if(nav.disabled!==disabled)nav.disabled=disabled;setHudText('questNavigate',m?localized('前往 ','Travel to ')+regionName(m):localized('無指定地圖','No destination'));}
function navigateQuest(){let q=trackedQuest(),m=q&&questMap(q);if(!m)return;if(auto||(target&&(target.turn>0||target.hp<target.maxHp))){addLog('請先結束戰鬥再導航。','bad');return}if(state.map!==m.id)travel(m.id);renderTab('quests')}
const guideSteps=['使用普通攻擊或技能擊敗魔物。空白鍵可普通攻擊。','背包可查看裝備、比較屬性及穿戴。','技能頁可升級技能並設定自動施放順序。','任務頁可追蹤任務、導航至指定地圖及領取獎勵。','安全時可休息；危險時請停止自動狩獵。重要事件會自動存檔。','設定可匯出 JSON 備份；不同瀏覽器或裝置不會同步。版本／社群可查看公告及回報問題。'];
function updateGuide(){let g=state.guide||(state.guide={step:0,done:false}),box=$('tutorialBox');if(box.hidden!==!!g.done)box.hidden=!!g.done;setHudText('tutorialText',guideSteps[Math.min(g.step,guideSteps.length-1)]);setHudText('tutorialNext',g.step>=guideSteps.length-1?'完成':'下一步');}
function advanceGuide(skip){if(!state)return;let g=state.guide||(state.guide={step:0,done:false});if(skip||g.step>=guideSteps.length-1)g.done=true;else g.step++;updateGuide();saveGame(false)}
function orderedExpeditionQuests(quests,claimed){let done=new Set(claimed),ready=[],active=[],finished=[];for(let q of quests)(done.has(q.id)?finished:q.progress>=q.need?ready:active).push(q);return ready.concat(active,finished)}
function refreshQuestPanel(rows,claimed){let el=$('detailContent');if(currentTab!=='quests'||!el||el.dataset.view!=='quests')return;let html=questPanel(rows,claimed);if(el._questHTML===html)return;let top=el.scrollTop;el.innerHTML=html;el._questHTML=html;wireDetail();el.scrollTop=top}
function questPanel(rows=expeditionQuests(),claimed=questViewClaimChecker()){return '<div class="service-actions"><button id="weeklyExpeditionOpen">每週遠征</button><button id="expeditionJournalOpen">遠征路線</button><button data-action="claimAllChallenges">領取全部挑戰</button></div><h4>遠征任務追蹤</h4><p class="muted">可領獎任務置頂，已領取置底；委託依本機日期更新。</p>'+orderedExpeditionQuests(rows,[...state.quests.done,...(state.challengeClaims||[])]).map(q=>{let done=claimed(q.id),hint=q.hint||bossQuestHint(q);return '<div class="itemrow"><span>'+q.name+' · '+Math.min(q.progress,q.need)+'/'+q.need+(!done&&q.progress>=q.need?' · 可領獎':'')+(hint?'<br><small>'+hint+'</small>':'')+'<br>獎勵：'+q.gold+' 金幣、'+q.exp+' EXP'+(q.potion?'、'+itemLabel({item:'healthPotion'})+' ×2':'')+(q.rep?'、聲望 '+q.rep:'')+'</span>'+(q.id==='boss:'+state.map&&!(q.progress>=q.need)?'<button data-action="regionalBoss:'+state.map+'" '+(regionalChallengeReady(questMap(q))?'':'disabled')+'>挑戰首領</button>':'')+'<button data-action="track:'+q.id+'" '+(done?'disabled':'')+'>'+(state.quests.tracked===q.id?'追蹤中':'追蹤')+'</button><button data-action="quest:'+q.id+'" '+(done||q.progress<q.need?'disabled':'')+'>'+(done?'已領取':'領取')+'</button></div>'}).join('')}
function applyExpeditionReward(q){const id=q.id;if(/^(day|week|challenge-(day|week)-[0-9]+):/.test(id)){let prefix=id.split(':')[0]+':';state.quests.done=state.quests.done.filter(x=>x.indexOf(prefix)!==0)}state.quests.done.push(id);if(challengeReceiptId(id))state.challengeClaims=[...new Set([...(state.challengeClaims||[]),id])];usageAdd("questClaim");if(id.startsWith('ecology:'))usageAdd('questEcologyClaim');if(id.startsWith('expert:'))usageAdd('questExpertClaim');if(id.startsWith('veteran:'))usageAdd('questVeteranClaim');if(id.startsWith('bossMastery:'))usageAdd('questBossMasteryClaim');goldChange((q.gold),'quest');state.hero.exp+=q.exp;if(q.rep)guildAward('quest:'+id,q.rep);levelUp();}
function claimExpedition(id){overviewRewardCache=null;let q=expeditionQuests().find(x=>x.id===id);if(!mainWritable||checkExternalSave()||!q||challengeClaimed(id)||q.progress<q.need)return false;if(!Number.isSafeInteger(state.hero.gold+q.gold)||!Number.isSafeInteger(state.hero.exp+q.exp))return false;if(q.potion&&!canReceive('healthPotion',q.potion)){addLog('請先整理背包再領取任務獎勵。','bad');return}const snapshot=JSON.parse(JSON.stringify(state));if(q.potion&&!giveItem('healthPotion',q.potion,{source:q.name,map:currentMap().name}))return;applyExpeditionReward(q);if(!saveGame(false,'任務領獎')){restoreStateSnapshot(snapshot);addLog('任務獎勵未保存，可重新領取。','bad');return false;}addLog(q.name+'：獎勵已領取。','rare');renderAll();renderTab('quests');return true}
function checkQuest(){let q=state.quests;if(q.main===0&&totalKills()>=3){q.main=1;addLog('主線完成：初探勇者大陸。請前往仙蹤林追查異常魔氣。','rare')}if(q.main===1&&state.hero.level>=8){q.main=2;addLog('主線更新：你已具備前往仙蹤林的實力。','rare')}}function totalKills(){return Object.keys(state.quests.kills).reduce((n,k)=>n+state.quests.kills[k],0)}
// Visual-only state; never used by combat or loot calculations.
const weatherPools={basaltMarch:['晴朗','沙塵','強風'],stormCauseway:['雷雨','強風','小雨'],duskObservatory:['幽暗','薄霧','晴朗'],oathGate:['飄雪','暴雪','晴朗'],sanctum:['晴朗','幽暗','雷雨'],lorencia:['晴朗','晴朗','小雨','雷雨'],elfland:['薄霧','小雨','晴朗'],ice:['飄雪','飄雪','暴雪'],dungeon:['幽暗','薄霧'],tower:['強風','雷雨','晴朗'],desert:['晴朗','沙塵','沙塵']};
// R571: world-clock weather, independent of rendering and save state.
const WEATHER_SLOT=90000;
const weatherRules={晴朗:['Clear',{},1,1],小雨:['Rain',{fire:.94,ice:1.06},1,1],雷雨:['Thunderstorm',{arcane:1.10},1,1.04],薄霧:['Mist',{},.94,1],飄雪:['Snow',{ice:1.06},1,1],暴雪:['Blizzard',{ice:1.12,fire:.94},.96,1.05],幽暗:['Gloom',{holy:1.10},1,1],強風:['Wind',{},1,1.04],沙塵:['Dust',{},.94,1.04]};
function weatherPool(map){return weatherPools[map.id]||weatherPools[map.terrain]||({forest:weatherPools.elfland,grass:weatherPools.lorencia}[map.terrain])||weatherPools.lorencia}
function worldWeather(map,at=now()){let pool=weatherPool(map),slot=Math.floor(at/WEATHER_SLOT),offset=Array.from(map.id).reduce((n,c)=>n+c.charCodeAt(0),0);return {name:pool[((slot+offset)%pool.length+pool.length)%pool.length],until:(slot+1)*WEATHER_SLOT}}
function weatherEffect(name,element){let r=weatherRules[name]||weatherRules.晴朗;return {power:r[1][element]||1,hit:r[2],risk:r[3]}}
function fieldWeather(element){return weatherEffect(!state||expedition||dungeon||state.bossRoom?'晴朗':worldWeather(currentMap()).name,element)}
function weatherWorst(map,element){let effects=weatherPool(map).map(n=>weatherEffect(n,element));return {power:Math.min(...effects.map(e=>e.power)),hit:Math.min(...effects.map(e=>e.hit)),risk:Math.max(...effects.map(e=>e.risk))}}
function weatherAverage(map,element,start,end){
 let sum={power:0,hit:0,risk:0},duration=end-start;if(!(duration>0))return weatherEffect(worldWeather(map,end).name,element);
 const min={power:Infinity,hit:Infinity,risk:Infinity},max={power:-Infinity,hit:-Infinity,risk:-Infinity};
 for(let t=start;t<end;){let w=worldWeather(map,t),next=Math.min(end,w.until),e=weatherEffect(w.name,element);for(let k of Object.keys(sum)){sum[k]+=e[k]*(next-t)/duration;min[k]=Math.min(min[k],e[k]);max[k]=Math.max(max[k],e[k]);}t=next}
 // Floating point accumulation must not exceed any actual weather effect.
 for(const k of Object.keys(sum))sum[k]=Math.max(min[k],Math.min(max[k],sum[k]));return sum;
}
function weatherLabel(w){let r=weatherRules[w.name],parts=Object.entries(r[1]).map(([k,v])=>localized(({fire:'火',ice:'冰',arcane:'秘法',holy:'神聖'})[k],k)+' '+(v>1?'+':'')+Math.round((v-1)*100)+'%');if(r[2]!==1)parts.push(localized('命中','Hit')+' ×'+r[2]);if(r[3]!==1)parts.push(localized('承傷','Damage taken')+' +'+Math.round((r[3]-1)*100)+'%');return localized(w.name,r[0])+' · '+(parts.join(' / ')||localized('無修正','Neutral'))}
let visualSignature='',hitUntil=0;
// P103: bounded, ephemeral combat feedback. No independent timer or persisted state.
const sceneFeedback=[null,null,null,null]; // damage dealt, damage taken, healing, misses
let scenePaintKey='',scenePaints=0,sceneCanvasContext=null,sceneCanvasFailed=false,sceneOwner=null;
let sceneEncounter=null,sceneMapId='',sceneApproachAt=-1,sceneApproachPaints=0;
function clearSceneFeedback(){for(let i=0;i<sceneFeedback.length;i++)sceneFeedback[i]=null;scenePaintKey='';sceneEncounter=null;sceneMapId='';sceneApproachAt=-1;}
function combatSceneEvent(kind,amount=0,critical=false){
 if(!state||document.hidden||offlineLootBatch||!visualEnabled('combatFx')||!visualEnabled('damageFx'))return;
 if(kind!=='miss'&&kind!=='dodge'&&(!Number.isFinite(amount)||amount<=0))return;
 if(sceneOwner!==state){sceneOwner=state;clearSceneFeedback()}
 const slot=kind==='dealt'?0:kind==='taken'?1:kind==='heal'?2:3;
 sceneFeedback[slot]={kind,amount,critical:!!critical,at:now()};
}
// P106: stable visual IDs and equipped-slot appearance; no gameplay or persistent visual state.
const sceneMonsterKinds=Object.freeze({slime:'slime',wolf:'beast',iceWolf:'beast',plagueHound:'beast',voidHound:'beast',forestStalker:'beast',galeStalker:'beast',emberRam:'beast',frostBat:'winged',glacierWyrm:'winged',fallenAngel:'winged',thornSprite:'plant',mushroom:'mushroom',venomDryad:'plant',elderTreant:'plant',boneSoldier:'skeleton',snowGhoul:'skeleton',sandCrawler:'scorpion',scorpion:'scorpion',ancientGuardian:'golem',sandColossus:'golem',thunderIdol:'golem',starMirror:'golem',cryptMage:'mage',sunCultist:'mage',duskScribe:'mage',eclipseOracle:'mage',frostVotary:'mage',voidArcher:'archer'});
const sceneWeaponKinds=Object.freeze({woodSword:'sword',elfBow:'bow',frostBlade:'sword',graveScepter:'staff',starSpear:'spear',sunCrescent:'crescent',ironSword:'sword',chaosBlade:'sword',chaosStaff:'staff',kalimaBlade:'sword',astralFocus:'staff',sunfang:'dagger',divineBlade:'sword',divineStaff:'staff',sanctumSword:'sword'});
const sceneRarityColors=Object.freeze({common:'#a9a39a',uncommon:'#91b68a',rare:'#82b8d6',epic:'#b6a0d8',legendary:'#e1bb71',divine:'#eee0ab'});
let sceneAppearanceWeapon,sceneAppearanceArmor,sceneAppearanceHelm,sceneAppearanceValue=null;
function sceneAppearance(equipment){const w=equipment['武器']?.item,a=equipment['盔甲']?.item,h=equipment['頭盔']?.item;if(sceneAppearanceValue===null||w!==sceneAppearanceWeapon||a!==sceneAppearanceArmor||h!==sceneAppearanceHelm){sceneAppearanceWeapon=w;sceneAppearanceArmor=a;sceneAppearanceHelm=h;sceneAppearanceValue=sceneHeroAppearance(equipment);}return sceneAppearanceValue;}
function sceneHeroAppearance(equipment){
 const weapon=DATA.items[equipment['武器']?.item],armor=DATA.items[equipment['盔甲']?.item],helm=DATA.items[equipment['頭盔']?.item];
 return {weapon:weapon?(sceneWeaponKinds[equipment['武器'].item]||'sword'):'none',weaponColor:sceneRarityColors[weapon?.rarity]||'#d3ced1',armorColor:sceneRarityColors[armor?.rarity]||'#beac79',helmet:!!helm,helmColor:sceneRarityColors[helm?.rarity]||'#bdb0a0'};
}
function drawSceneActor(c,x,y,kind,color,boss,step,facing=1,appearance=null){
 c.save();c.translate(x+step,y);const scale=boss?1.22:1;c.scale(scale*facing,scale);
 const poly=(points,fill)=>{c.fillStyle=fill;c.beginPath();c.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)c.lineTo(points[i][0],points[i][1]);c.closePath();c.fill()};
 const oval=(x,y,rx,ry,fill)=>{c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()};
 oval(0,1,27,5,'#100d16');
 if(kind==='slime'){oval(0,-17,26,23,color);oval(-9,-21,3,4,'#f1d98d');oval(9,-21,3,4,'#f1d98d');}
 else if(kind==='beast'){poly([[-32,-19],[-20,-38],[9,-33],[25,-44],[34,-35],[29,-17],[17,-11],[-19,-10]],color);c.fillStyle='#191722';c.fillRect(-20,-12,7,12);c.fillRect(14,-12,7,12);oval(26,-32,2,2,'#f8c06e');}
 else if(kind==='winged'){poly([[-4,-33],[-38,-56],[-34,-31],[-18,-37],[-12,-16],[0,-23],[12,-16],[18,-37],[34,-31],[38,-56],[4,-33]],color);oval(0,-33,10,19,'#454352');oval(0,-52,10,9,color);poly([[-9,-56],[-13,-67],[-3,-60],[3,-60],[13,-67],[9,-56]],color);oval(4,-52,3,2,'#f8c06e');}
 else if(kind==='plant'){poly([[-13,0],[-8,-24],[-20,-40],[-30,-46],[-10,-44],[-7,-61],[0,-72],[7,-61],[12,-44],[31,-53],[23,-32],[10,-24],[15,0]],'#635142');oval(-12,-51,16,13,color);oval(14,-51,17,15,color);oval(0,-66,14,12,color);oval(5,-37,3,3,'#f1d98d');}
 else if(kind==='mushroom'){poly([[-13,0],[-9,-39],[9,-39],[13,0]],'#b4a798');oval(0,-47,29,18,color);oval(-13,-50,5,4,'#e4ccac');oval(14,-55,6,4,'#e4ccac');oval(5,-23,3,3,'#332733');}
 else if(kind==='skeleton'){const bone='#d7d3bd';oval(0,-62,12,13,bone);oval(-4,-64,3,4,'#201c25');oval(5,-64,3,4,'#201c25');c.fillStyle=bone;c.fillRect(-3,-48,6,29);for(const yy of [-43,-36,-29])c.fillRect(-13,yy,26,4);poly([[-11,-19],[-13,0],[-6,0],[0,-18],[6,0],[13,0],[11,-19]],bone);poly([[-15,-44],[-24,-23],[-19,-20],[-10,-40],[10,-40],[18,-21],[24,-24],[15,-44]],bone);}
 else if(kind==='scorpion'){oval(0,-17,24,12,color);for(const xx of [-17,-6,6,17]){poly([[xx,-15],[xx-9,-3],[xx-3,0],[xx+3,-13]],color);}poly([[-18,-20],[-30,-35],[-27,-48],[-15,-58],[-3,-53],[-17,-49],[-20,-38],[-9,-26]],color);poly([[18,-17],[29,-27],[39,-29],[33,-19],[39,-13],[28,-9]],color);oval(12,-22,2,2,'#f8c06e');}
 else if(kind==='golem'){poly([[-27,-50],[-15,-59],[15,-59],[27,-50],[24,-22],[14,-18],[-14,-18],[-24,-22]],color);poly([[-12,-66],[-9,-77],[9,-77],[12,-66],[8,-58],[-8,-58]],color);c.fillStyle='#302c37';c.fillRect(-12,-20,9,20);c.fillRect(3,-20,9,20);poly([[-26,-48],[-36,-41],[-30,-18],[-20,-24]],'#a59a91');poly([[26,-48],[36,-41],[30,-18],[20,-24]],'#a59a91');oval(0,-37,7,9,'#f1c778');}
 else {poly([[-18,-40],[-28,-10],[-8,-15],[8,-15],[28,-10],[18,-40]],'#272333');poly([[-18,-52],[18,-52],[23,-35],[12,-18],[-12,-18],[-23,-35]],appearance?appearance.armorColor:color);c.fillStyle='#171723';c.fillRect(-12,-20,9,20);c.fillRect(3,-20,9,20);oval(0,-61,13,13,appearance?'#c5b49b':color);
 if(appearance&&kind==='mage')poly([[-22,-40],[-31,-5],[31,-5],[22,-40]],appearance.armorColor);
 if(appearance&&kind==='archer'){poly([[-20,-52],[-27,-40],[-16,-36],[-9,-50]],'#756749');poly([[20,-52],[27,-40],[16,-36],[9,-50]],'#756749');}
 if(!appearance||appearance.helmet){poly([[-13,-64],[-18,-76],[0,-70],[18,-76],[13,-64]],appearance?appearance.helmColor:'#bdb0a0');c.fillStyle='#201c25';c.fillRect(-9,-62,18,5);}else{oval(-4,-62,2,2,'#332733');oval(5,-62,2,2,'#332733');}
 const weapon=appearance?appearance.weapon:kind==='mage'?'staff':kind==='archer'?'bow':'sword',wc=appearance?appearance.weaponColor:'#d3ced1';
 if(weapon==='staff'){c.fillStyle='#ad9870';c.fillRect(23,-71,4,68);oval(25,-75,8,8,wc);}
 else if(weapon==='bow'){c.strokeStyle=wc;c.lineWidth=3;c.beginPath();c.arc(24,-35,21,-Math.PI/2,Math.PI/2);c.stroke();c.beginPath();c.moveTo(24,-56);c.lineTo(24,-14);c.stroke();}
 else if(weapon==='spear'){c.fillStyle='#ad9870';c.fillRect(25,-72,4,74);poly([[20,-67],[27,-88],[34,-67]],wc);}
 else if(weapon==='crescent'){poly([[19,-19],[28,-61],[39,-67],[47,-56],[35,-48],[31,-26],[25,-18]],wc);c.fillStyle='#c6a46d';c.fillRect(17,-25,15,4);}
 else if(weapon==='dagger'){poly([[21,-21],[29,-47],[39,-51],[35,-37],[26,-20]],wc);c.fillStyle='#c6a46d';c.fillRect(17,-25,15,4);}
 else if(weapon==='sword'){poly([[21,-22],[34,-64],[39,-68],[40,-59],[26,-20]],wc);c.fillStyle='#c6a46d';c.fillRect(17,-25,15,4);}
 }
 c.restore();
}
// P104: static deterministic scenery, no extra canvas or background work.
function drawSceneTerrain(c,terrain,camp){
 const palette=({grass:['#485b3b','#728258'],forest:['#243f35','#466854'],ice:['#6a8297','#a2bcc8'],dungeon:['#39323e','#625664'],tower:['#45445b','#77788c'],desert:['#866044','#be9562']})[terrain]||['#485b3b','#728258'];
 c.save();c.globalAlpha=.78;c.fillStyle=palette[0];c.fillRect(0,115,480,29);c.fillStyle=palette[1];c.fillRect(0,115,480,2);
 const poly=(points,color)=>{c.fillStyle=color;c.beginPath();c.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)c.lineTo(points[i][0],points[i][1]);c.closePath();c.fill()};
 for(const x of [16,55,425,464]){
  if(camp){poly([[x-13,122],[x,94],[x+13,122]],palette[1]);c.fillStyle=palette[0];c.fillRect(x-2,111,4,11);}
  else if(terrain==='forest'){c.fillStyle=palette[1];c.fillRect(x-3,86,6,36);poly([[x-16,99],[x,58],[x+16,99]],palette[0]);poly([[x-12,79],[x,49],[x+12,79]],palette[1]);}
  else if(terrain==='ice'){poly([[x-13,122],[x-7,95],[x+3,86],[x+12,122]],palette[1]);poly([[x+3,86],[x+12,122],[x+3,122]],palette[0]);}
  else if(terrain==='dungeon'||terrain==='tower'){c.fillStyle=palette[0];c.fillRect(x-8,73,16,49);c.fillStyle=palette[1];c.fillRect(x-11,70,22,5);c.fillRect(x-11,117,22,5);}
  else if(terrain==='desert'){poly([[x-17,122],[x-3,108],[x+15,122]],palette[1]);}
  else {poly([[x-7,122],[x-10,110],[x,117],[x+5,105],[x+9,122]],palette[1]);}
 }
 c.fillStyle=palette[1];for(let x=28;x<480;x+=84)c.fillRect(x,135,28,2);c.restore();
}
function updateCombatScene(t,ultra,amount,opts=settings){
 const canvas=$('combatCanvas'),actors=$('sceneActors');if(!canvas||!actors||document.hidden)return;
 if(sceneOwner!==state){sceneOwner=state;clearSceneFeedback()}
 if(!visualEnabled('combatFx')||sceneCanvasFailed){if(canvas.style.display!=='none')canvas.style.display='none';if(actors.style.display==='none')actors.style.display='';if(sceneCanvasContext){canvas.width=0;canvas.height=0;sceneCanvasContext=null;}if(scenePaintKey||sceneFeedback.some(Boolean)||sceneEncounter)clearSceneFeedback();return;}
 if(!visualEnabled('damageFx')&&sceneFeedback.some(Boolean))clearSceneFeedback();
 if(canvas.width!==480||canvas.height!==144){canvas.width=480;canvas.height=144;scenePaintKey='';}
 if(!sceneCanvasContext){try{sceneCanvasContext=canvas.getContext('2d')}catch(_){sceneCanvasFailed=true}if(!sceneCanvasContext){sceneCanvasFailed=true;return;}}
 const c=sceneCanvasContext,enemy=target&&target.hp>0?target:null,heroClass=DATA.classes.find(x=>x.id===state.hero.classId),base=heroClass&&(heroClass.parent||heroClass.id),heroKind=['wizard','cleric','summoner'].includes(base)?'mage':base==='ranger'?'archer':'knight';
 const duration=ultra?2000:1300;
 for(let i=0;i<sceneFeedback.length;i++){const e=sceneFeedback[i];if(e&&(t-e.at>=duration||t<e.at))sceneFeedback[i]=null;}
 // 4 fixed lanes, never accumulate floating objects. Only animate in a short event window.
 const map=currentMap(),camp=!!state.inCamp,scenery=visualEnabled('envFx'),live=sceneFeedback.some(Boolean);
 const needsMotion=live||sceneApproachAt>=0||(sceneMapId===map.id&&sceneEncounter!==enemy&&!!enemy&&!camp);
 const canMove=needsMotion&&visualEnabled('motionFx')&&!ultra&&amount>0&&opts.motionFx!==false&&opts.effects!=='low'&&opts.render!=='low'&&!(typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 // Observe actual target transitions, including consecutive monsters of the same type.
 if(sceneMapId!==map.id){sceneMapId=map.id;sceneEncounter=enemy;sceneApproachAt=-1;}
 else if(sceneEncounter!==enemy){sceneEncounter=enemy;sceneApproachAt=canMove&&enemy&&!camp?t:-1;}
 if(!canMove||camp||!enemy||t<sceneApproachAt||t-sceneApproachAt>=600)sceneApproachAt=-1;
 const approaching=sceneApproachAt>=0,animated=canMove&&(live||approaching),phase=animated?Math.floor(t/100):0;
 const searching=!!(auto&&!enemy&&!camp&&!state.huntRest&&!state.bossRoom&&!expedition&&!dungeon&&!lastSaveFailure);
 const appearance=sceneAppearance(state.equipment||{});
 const key=[state.map,base,appearance.weapon,appearance.weaponColor,appearance.armorColor,appearance.helmet,appearance.helmColor,enemy&&enemy.id,!!(enemy&&enemy.boss),camp,scenery,map.terrain,searching,approaching,animated,document.documentElement.lang,phase,...sceneFeedback.map(e=>e?[e.kind,e.amount,e.critical,e.at].join(':'):'')].join('|');
 if(canvas.style.display!=='block'){canvas.style.display='block';actors.style.display='none';scenePaintKey='';}
 if(key===scenePaintKey)return;
 scenePaintKey=key;scenePaints++;c.clearRect(0,0,480,144);
 if(scenery)drawSceneTerrain(c,map.terrain,camp);
 const enemyKind=enemy&&(sceneMonsterKinds[enemy.id]||'knight');
 const dealt=sceneFeedback[0],taken=sceneFeedback[1],motion=e=>animated&&e&&t-e.at<300?Math.round(9*(1-(t-e.at)/300)):0;
 const approach=approaching?Math.round(28*(1-(t-sceneApproachAt)/600)):0;if(approaching)sceneApproachPaints++;
 drawSceneActor(c,enemy?125:searching?170:240,115,heroKind,'#beac79',false,motion(dealt)-approach,1,appearance);
 if(enemy)drawSceneActor(c,355,115,enemyKind,enemy.boss?'#a86a76':'#738c85',enemy.boss,approach-motion(taken),-1);
 if(searching&&!live){c.save();c.textAlign='center';c.textBaseline='middle';c.font='16px sans-serif';c.lineWidth=3;c.strokeStyle='#18141e';c.fillStyle='#eee0c1';const label=uiText('scene.searching',localized('搜尋目標','Seeking target'));c.strokeText(label,240,16,210);c.fillText(label,240,16,210);c.restore();}
 const labels=[uiText('scene.dealt',localized('造成','Dealt')),uiText('scene.taken',localized('承受','Taken')),uiText('scene.heal',localized('治療','Heal'))];
 c.textAlign='center';c.textBaseline='middle';
 for(let i=0;i<sceneFeedback.length;i++){const e=sceneFeedback[i];if(!e)continue;const x=[355,125,125,240][i],y=[16,16,34,15][i]-(animated?Math.min(5,Math.floor((t-e.at)/220)):0),label=i===3?(e.kind==='dodge'?uiText('scene.dodge',localized('閃避','Dodge')):uiText('scene.miss',localized('未命中','Miss'))):labels[i]+' '+(e.critical?'★ ':'')+(i===2?'+':'')+String(e.amount);
 c.font=(e.critical?'bold ':'')+'20px sans-serif';c.lineWidth=3;c.strokeStyle='#18141e';c.fillStyle=i===0?(e.critical?'#ffe28a':'#f3e8d3'):i===1?'#ff9b9b':i===2?'#a7e4a2':'#dfd7c9';c.strokeText(label,x,y,i===3?94:150);c.fillText(label,x,y,i===3?94:150);}
}

let weatherTextKey='',weatherTextBase='',visualWeatherMap=null,visualWeatherSlot=null,visualWeatherValue=null;
let weatherViewMap=null,weatherViewSecond=null,weatherViewChallenge=null,weatherViewLang=null,weatherViewEnabled=null,weatherViewAmount=null,weatherViewEffects=null,weatherViewSuppressed=null;
function sceneWeather(map,t){const slot=Math.floor(t/WEATHER_SLOT);if(visualWeatherMap!==map||visualWeatherSlot!==slot){visualWeatherMap=map;visualWeatherSlot=slot;visualWeatherValue=worldWeather(map,t);}return visualWeatherValue;}
const panelReusePerf={questPasses:0,statsPasses:0};
const displayPerf={weather:{count:0,total:0,max:0},visual:{count:0,total:0,max:0},panel:{count:0,total:0,max:0}};
function recordDisplayCost(key,at){const p=displayPerf[key],ms=Math.max(0,perfClock()-at);p.count++;p.total+=ms;p.max=Math.max(p.max,ms)}
function setVisualClass(el,name,value){const on=!!value,cl=el.classList;if(!cl.contains||cl.contains(name)!==on)cl.toggle(name,on);}
function updateVisuals(){
 if(!state)return;const started=perfClock(),t=now(),scene=$('scene'),layer=$('weatherLayer'),weatherNode=$('weather');
 if(!scene||!layer||!weatherNode)return;
 const opts=effectiveVisualSettings();
 const ultra=opts.ultraLow===true,off=opts.visualOff===true,amount=ultra||off?0:clamp(Number(opts.amount)||0,0,100),quality=opts.effects==='low'?.4:opts.effects==='high'?1:.7,active=amount>0;
 const map=currentMap(),challenge=!!(expedition||dungeon||state.bossRoom),lang=document.documentElement.lang;
 // Compare primitive inputs before constructing weather strings or reading the countdown.
 const idle=!!(state.inCamp||(!auto&&!target)),second=Math.floor(t/1000),suppressed=ultra||off||idle;
 // P132: release decorative weather while idle; countdown and combat rules remain live.
 setVisualClass(scene,'fx-scene-idle',idle);
 if(weatherViewMap!==map||weatherViewSecond!==second||weatherViewChallenge!==challenge||weatherViewLang!==lang||weatherViewEnabled!==opts.weather||weatherViewAmount!==amount||weatherViewEffects!==opts.effects||weatherViewSuppressed!==suppressed){
  const config=[opts.weather,amount,quality,opts.effects].join(':');
  const weatherStarted=perfClock(),visualWeather=sceneWeather(map,t),textKey=[map.id,visualWeather.name,challenge,lang].join(':');
  if(weatherTextKey!==textKey){weatherTextKey=textKey;weatherTextBase=challenge?localized('天候不影響本挑戰','Weather inactive in challenge'):weatherLabel(visualWeather)}
  const label=weatherTextBase+(challenge?'':' · '+Math.ceil((visualWeather.until-t)/1000)+'s');
  if(weatherNode.textContent!==label)weatherNode.textContent=label;
  weatherViewMap=map;weatherViewSecond=second;weatherViewChallenge=challenge;weatherViewLang=lang;weatherViewEnabled=opts.weather;weatherViewAmount=amount;weatherViewEffects=opts.effects;weatherViewSuppressed=suppressed;
  const w=opts.weather&&!suppressed?visualWeather.name:'天候關閉',sig=config+'|'+w;
  if(sig!==visualSignature){visualSignature=sig;layer.textContent='';const type={'小雨':'rain','雷雨':'rain','飄雪':'snow','暴雪':'snow','沙塵':'dust','薄霧':'mist','強風':'dust'}[w];if(active&&type){const count=Math.max(1,Math.round(36*amount/100*quality));if(w==='雷雨'&&opts.effects!=='low'){const flash=document.createElement('i');flash.className='weather-flash';flash.style.opacity=String(amount/100*.25);layer.appendChild(flash)}for(let i=0;i<count;i++){const e=document.createElement('i');e.className='weather-particle '+type;e.style.left=(i*37%100)+'%';e.style.animationDelay=-(i%9)*.43+'s';layer.appendChild(e)}}}
  recordDisplayCost('weather',weatherStarted);
 }
 setVisualClass(document.body,'ultra-low',ultra);
 setVisualClass(document.body,'visual-all-off',off);
 setVisualClass(scene,'fx-scene-decor-off',!visualEnabled('envFx'));
 setVisualClass(scene,'fx-motion-off',!visualEnabled('combatFx')||!visualEnabled('motionFx')||opts.motionFx===false);
 setVisualClass(document.body,'fx-ui-off',!active||opts.uiFx===false);
 setVisualClass(scene,'fx-env-off',!active||opts.envFx===false);
 setVisualClass(scene,'fx-low',ultra||opts.effects==='low'||opts.render==='low');
 setVisualClass(scene,'fx-hit',active&&opts.combatFx!==false&&t<hitUntil);
 setVisualClass(scene,'fx-gear',active&&opts.gearFx!==false&&slots.some(sl=>{let e=hEquipment(sl);return e&&Number(e.plus||e.enhance||0)>0}));
 updateCombatScene(t,ultra,amount,opts);
 recordDisplayCost('visual',started);
}
function displayDiagnostics(){const opts=effectiveVisualSettings(),ultra=opts.ultraLow===true,weather=state?worldWeather(currentMap()):null,challenge=!!(state&&(expedition||dungeon||state.bossRoom)),layer=$('weatherLayer');return ['自動效能調節：'+adaptiveEffectsLabel(),'實際視覺設定：'+[effectiveVisualSettings().render,effectiveVisualSettings().amount+'%',effectiveVisualSettings().effects].join(' / '),'極低負載模式：'+(ultra?'開啟':'關閉'),'全部裝飾視覺關閉：'+(settings.visualOff===true?'是':'否'),'目前區域／天候／天候戰鬥效果：'+(state?state.map:'無')+' / '+(weather?weather.name:'無')+' / '+(challenge?'挑戰中不生效':'一般規則'),'畫質／特效強度／品質／FPS 設定：'+[settings.render,settings.amount+'%',settings.effects,settings.fps].join(' / '),'天候動畫設定／實際啟用／粒子及閃光元素：'+[settings.weather?'開啟':'關閉',!document.hidden&&state&&!state.inCamp&&(auto||target)&&!ultra&&opts.visualOff!==true&&opts.weather&&opts.amount>0?'開啟':'關閉',layer&&layer.children?layer.children.length:0].join(' / '),'視覺更新間隔／定期全局面板間隔 ms：'+scheduledVisualInterval(opts).toFixed(1)+' / '+scheduledPanelInterval(opts),'自動狩獵／分頁：'+(auto?'開啟':'關閉')+' / '+(document.hidden?'背景':'前景'),'程式戰鬥場景重繪：'+scenePaints,'接敵短動畫重繪：'+sceneApproachPaints,'面板任務快照／角色屬性重用：'+panelReusePerf.questPasses+' / '+panelReusePerf.statsPasses,'畫面階段次數／平均／最高 ms：'+Object.entries(displayPerf).map(([k,v])=>k+' '+v.count+' / '+(v.count?v.total/v.count:0).toFixed(1)+' / '+v.max.toFixed(1)).join('；')].join('\n')}

function setStableHTML(id,html){let el=$(id);if(el._renderHTML===html)return false;let folds=new Map(Array.from(el.querySelectorAll?el.querySelectorAll('details[data-stat-fold]'):[],d=>[d.dataset.statFold,d.open]));el.innerHTML=html;for(let d of (el.querySelectorAll?el.querySelectorAll('details[data-stat-fold]'):[]))if(folds.has(d.dataset.statFold))d.open=folds.get(d.dataset.statFold);el._renderHTML=html;return true;}
function buildOverview(s){let r=s.sources.resonance,sp=s.specials,b=s.sources.build;let rows=[['職業詞綴共鳴',r.matched+' 項 · 攻擊 +'+Math.round(r.bonus*100)+'%']];for(let [k,label] of [['lifesteal','汲血流'],['reflect','荊棘流'],['penetration','元素穿透流']])rows.push([label,b.counts[k]+' 件 · '+(b.tiers[k]?'階 '+b.tiers[k]:'未啟動')+' · '+Math.round(sp[k]*100)+'%（共鳴 +'+Math.round(b.bonus[k]*100)+'%）']);let a=s.sources.advancedBuild;for(let [k,label,bonus] of [['crit','暴擊流','暴傷 +'+Math.round(a.critDamage*100)+'%'],['agi','攻速流','攻速 +'+Math.round(a.speed*100)+'%'],['mastery','元素流','精通 +'+a.mastery],['vit','生存流','生命 +'+Math.round(a.hp*100)+'%'],['str','力量流','物攻 +'+Math.round(a.physical*100)+'%'],['int','智力流','魔攻 +'+Math.round(a.magic*100)+'%']])rows.push([label,a.counts[k]+' 件 · '+bonus]);return '<details class="fold-section stat-fold" data-stat-fold="build" open><summary>裝備流派概覽</summary><div class="stat-fold-grid">'+rows.map(([k,v])=>'<div class="stat"><span>'+k+'</span><b>'+v+'</b></div>').join('')+'<p class="muted">同類特殊詞綴穿戴 3／4 件啟動 I／II 階；吸血額外 +1／2%，反傷與穿透 +2／4%。總上限 15／25／25%。可混搭，無需重置。正值的普通詞綴分別穿戴 3／5 件啟動新流派；攻速仍受原上限限制。</p></div></details>'}
function statPanelRows(s,h){let rows=[['攻速',s.speed.toFixed(3)+' 倍'],['攻擊間隔',(1.1/s.speed).toFixed(3)+' 秒'],['物攻',s.atk],['魔攻',s.magic],['命中率',Math.round(s.hit*100)+'%'],['閃避率',Math.round(s.evade*100)+'%'],['防禦',s.def],['暴擊率',Math.round(s.crit*100)+'%'],['力量',s.attributes.str],['敏捷',s.attributes.agi],['智力',s.attributes.int],['體力',s.attributes.vit],['精神',s.attributes.spi],['元素精通（角色屬性）',s.mastery],['暴擊屬性',s.attributes.crit],['可用點數',h.freePoints]];return buildOverview(s)+[['攻擊能力',[2,3,0,1,4,7]],['防禦能力',[6,5]],['基礎屬性與養成',[8,9,10,11,12,13,14,15]]].map((g,i)=>'<details class="fold-section stat-fold" data-stat-fold="group'+i+'" open><summary>'+g[0]+'</summary><div class="stat-fold-grid">'+g[1].map(i=>{let x=rows[i];return '<div class="stat"><span>'+x[0]+'</span><b>'+x[1]+'</b></div>'}).join('')+'</div></details>').join('')}
function detailVisible(id){let el=$(id);if(!el)return false;for(let p=el.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS'&&!p.open)return false;return true;}
// P111: collapsed side panels never build display markup. Preserve nested fold choices in their existing DOM.
function bindDetailFold(id,render){const node=$(id),fold=node&&node.parentElement;if(!fold||fold.tagName!=='DETAILS'||fold._p111Bound)return;fold._p111Bound=true;fold.addEventListener('toggle',()=>{if(state&&!document.hidden&&fold.open)render();});}
function renderSideStats(s=null){if(!detailVisible('statGrid'))return;const view=s||playerStats();setStableHTML('statGrid',statPanelRows(view,state.hero));if(detailVisible('statSources'))renderStatSources(view);}
function renderSideSources(){if(detailVisible('statSources'))renderStatSources(playerStats());}
function renderSideEquipment(){if(detailVisible('equipSlots'))setStableHTML('equipSlots',slots.map(sl=>{let e=hEquipment(sl);return '<div class="equip"><span>'+sl+'</span>'+(e?itemLabel(e):'<b>空</b>')+'</div>'}).join(''));}
function renderSideDetails(s){bindDetailFold('statGrid',renderSideStats);bindDetailFold('equipSlots',renderSideEquipment);bindDetailFold('statSources',renderSideSources);renderSideStats(s);renderSideEquipment();}
function renderRegionDetails(){if(!detailVisible('regionProgress'))return;setStableHTML('regionProgress',explorationRows(currentMap()));setStableHTML('regionMonsters',regionMonsterRows(currentMap()));}

// Format only the newly generated message, never rewrite saved history.
function combatMessage(key,fallback,values){return uiText(key,fallback).replace(/\{([a-zA-Z]+)\}/g,(token,name)=>Object.prototype.hasOwnProperty.call(values,name)?String(values[name]):token)}
function combatElementSuffix(element){return element?combatMessage('combat.msg.elementSuffix','（元素：{element}）',{element:uiText('combat.element.'+element,element)}):''}
function combatAffinitySuffix(affinity){return affinity?combatMessage('combat.msg.affinitySuffix','【{affinity}】',{affinity}):''}
function combatStatusLabel(id,fallback){return uiText('combat.status.'+id,fallback)}
function combatEnemySkillLabel(name){const id=({'Armorfall':'崩岩碎甲','Thunder Charge':'雷脊突進','Eclipse Ray':'蝕星射線','Frostbound Seal':'霜誓封鎖','Final Judgment':'終焉裁決'})[name]||name;return uiText('combat.enemySkill.'+id,name)}
function combatEnemyLabel(enemy){return typeof window!=='undefined'&&window.EmberLanguage&&document.documentElement?.lang==='en'?encounterName(enemy):enemy.name}
function combatSkillLabel(id,name){return typeof window!=='undefined'&&window.EmberLanguage&&document.documentElement?.lang==='en'?skillDisplayName(id):name}
function uiText(k,fallback){return typeof window!=='undefined'&&window.EmberLanguage?window.EmberLanguage.text(k,fallback):fallback}
const discoveryDefs=[['loot',1,'huntPolicy','自動整理','Auto sorting','設定掉落、出售及離線收益。','Configure loot, sales and offline rewards.'],['gems',1,'gems','寶石工坊','Gem workshop','合成寶石與提升裝備。','Combine gems and improve equipment.'],['castle',8,'events','血色城堡','Blood Castle','活動入口；仍需符合入場條件。','Event entry; other requirements apply.'],['mount',10,'companions','坐騎','Mount','啟用及培養防禦夥伴。','Activate and train a defensive companion.'],['wing',20,'companions','翅膀','Wings','啟用及培養生命夥伴。','Activate and train a health companion.'],['kalima',45,'events','卡利瑪','Kalima','活動入口；仍需符合入場條件。','Event entry; other requirements apply.'],['rebirth',60,'rebirth','輪迴','Rebirth','重置等級並保留長期成長。','Reset level while retaining long-term growth.'],['legacy',100,'legacy','遠征研修','Expedition training','消耗金幣與材料取得永久加成。','Spend gold and materials for permanent bonuses.'],['shop',1,'shop','營地商店','Shop','購買補給與寶石。','Buy supplies and gems.'],['forge',1,'forge','裝備強化','Forge','提升裝備能力。','Improve equipment.'],['arena',10,'events','惡魔廣場','Devil Square','挑戰限時波次。','Challenge timed waves.'],['endless',10,'events','無盡魔潮','Endless waves','挑戰持續成長的敵人。','Challenge escalating enemies.'],['abyssExpedition',eventModes.abyssExpedition.level,'events','深淵遠征','Abyss Expedition','神聖領域，8 波；仍需符合入場條件。','Sanctum, 8 waves; entry requirements apply.']];
// R288 independent, bounded discovery counters; never infer historical exposure.
function discoveryStats(s){if(!s.discoveryStats)s.discoveryStats={since:now(),rows:{}};return s.discoveryStats}
function discoveryCount(s,id,key){if(!discoveryDefs.some(d=>d[0]===id)||!['exposed','opened','used','completed','attempted','direct'].includes(key))return false;let rows=discoveryStats(s).rows,r=rows[id]||(rows[id]={});if(key==='used'||key==='completed')rememberDiscovery(s,id);if(key==='exposed'&&r[key])return false;r[key]=Math.min(Number.MAX_SAFE_INTEGER,(r[key]||0)+1);return true}
function validateDiscoveryStats(s){let d=s.discoveryStats;if(!d)return;if(!Number.isSafeInteger(d.since)||d.since<0||d.since>8640000000000000||!d.rows||typeof d.rows!=='object'||Array.isArray(d.rows)){delete s.discoveryStats;return}d.rows=Object.fromEntries(Object.entries(d.rows).filter(([id,r])=>discoveryDefs.some(x=>x[0]===id)&&r&&typeof r==='object'&&!Array.isArray(r)).map(([id,r])=>[id,Object.fromEntries(Object.entries(r).filter(([k,v])=>['exposed','opened','used','completed','attempted','direct'].includes(k)&&Number.isSafeInteger(v)&&v>=0).map(([k,v])=>[k,k==='exposed'?Math.min(1,v):v]))]))}
function discoveryReport(s){let d=s.discoveryStats;return ['--- 功能發現統計（R288 起） ---','起點：'+(d?new Date(d.since).toISOString():'尚無紀錄'),'首次可見 / 指南前往 / 有效操作 / 完成 / 嘗試 / 直接入口；共用活動入口不推定個別活動。',...discoveryDefs.map(x=>{let r=d?.rows[x[0]]||{};return x[3]+' ['+x[0]+']：'+['exposed','opened','used','completed','attempted','direct'].map(k=>r[k]||0).join(' / ')})].join('\n')}
function discoveryDone(id){discoveryCount(state,id,'used');discoveryCount(state,id,'completed')}
function discoverySeen(s){return Array.isArray(s.discoverySeen)?s.discoverySeen.filter(k=>discoveryDefs.some(d=>d[0]===k)):[]}
function discoveryRows(s){let seen=discoverySeen(s);return discoveryDefs.map(d=>({id:d[0],level:d[1],action:d[2],name:d[3],en:d[4],desc:d[5],descEn:d[6],ready:s.hero.level>=d[1],fresh:s.hero.level>=d[1]&&!seen.includes(d[0])}))}
function acknowledgeDiscovery(s,id){if(!discoveryRows(s).some(r=>r.id===id&&r.ready))return false;let seen=discoverySeen(s);if(seen.includes(id))return false;s.discoverySeen=seen.concat(id);return true}
function discoveryOverview(s,view=discoveryView(s)){return view.rows().map(r=>({...r,status:!r.ready?'locked':!view.experienced(r.id)?'untried':'used'})).sort((a,b)=>['untried','used','locked'].indexOf(a.status)-['untried','used','locked'].indexOf(b.status)||a.level-b.level)}
// P123: reuse only within one synchronous refresh. Never retain character evidence between frames.
function discoveryView(s){let rows=null;const evidence=new Map();return {rows:()=>rows||(rows=discoveryRows(s)),experienced:id=>{if(!evidence.has(id))evidence.set(id,discoveryEvidence(s,id));return evidence.get(id)}};}
function discoveryRowsByStatus(s,status){const rows=discoveryRows(s);return rows.filter(r=>status==='locked'?!r.ready:r.ready&&(!!discoveryEvidence(s,r.id)===(status==='used'))).map(r=>({...r,status})).sort((a,b)=>a.level-b.level);}
function discoveryProgress(rows){let total=rows.length,used=rows.filter(r=>r.status==='used').length,untried=rows.filter(r=>r.status==='untried').length;return {total,used,untried,locked:total-used-untried,ready:used+untried}}
function discoveryFilter(rows,filter){return filter==='all'?rows:rows.filter(r=>r.status===filter)}
// R579: one shared non-modal unlock reminder, derived from existing save evidence.
function unlockReminderDeadline(s){const t=s.unlockReminderLaterUntil;return Number.isSafeInteger(t)&&t>0&&t<=now()+15*60*1000?t:0;}
function deferUnlockReminder(){if(!mainWritable||checkExternalSave())return false;const old=state.unlockReminderLaterUntil;state.unlockReminderLaterUntil=now()+15*60*1000;if(saveGame(false))return true;state.unlockReminderLaterUntil=old;return false;}
function pendingUnlockNotices(s,view=discoveryView(s)){return view.rows().filter(r=>r.fresh&&!view.experienced(r.id)).sort((a,b)=>b.level-a.level)}
function renderUnlockNotice(view){let el=$('unlockNotice');if(!el)return;if(now()<unlockReminderDeadline(state)){el.hidden=true;return}let rows=pendingUnlockNotices(state,view),r=rows[0];if(!r){el.hidden=true;return}el.hidden=false;let en=document.documentElement.lang==='en';let html='<div><b>'+uiText('display.renderUnlockNotice.1',"新玩法可探索")+' · '+(en?r.en:r.name)+'</b><small>Lv.'+r.level+' · '+(en?r.descEn:r.desc)+(rows.length>1?' · +'+(rows.length-1):'')+'</small></div><div class="unlock-notice-actions"><button id="unlockNoticeOpen">'+uiText('display.renderUnlockNotice.2',"前往")+'</button><button id="unlockNoticeLater">'+uiText('display.renderUnlockNotice.3',"稍後提醒")+'</button></div>';if(setStableHTML('unlockNotice',html)){ $('unlockNoticeLater').onclick=()=>{if(deferUnlockReminder())renderUnlockNotice();else addLog(uiText('display.renderUnlockNotice.4',"提醒設定儲存失敗"),"bad")};$('unlockNoticeOpen').onclick=()=>{let next=pendingUnlockNotices(state)[0];if(!next||next.id!==r.id)return;if(combatLocked()||$('modalRoot')?.querySelector('.modal')){if(!$('modalRoot')?.querySelector('.modal'))openAdventureOverview();return}if(!mainWritable||checkExternalSave())return;let old=state.discoverySeen,oldStats=JSON.stringify(state.discoveryStats||null);acknowledgeDiscovery(state,r.id);discoveryCount(state,r.id,'opened');if(!saveGame(false)){state.discoverySeen=old;state.discoveryStats=JSON.parse(oldStats);return}renderDiscovery();action(r.action,true)}}}
function renderDiscovery(view){let el=$('featureGuideRows');if(!el)return;let rows=discoveryOverview(state,view),en=document.documentElement.lang==='en',count=rows.filter(r=>r.status==='untried').length;$('featureGuideCount').textContent=' · '+count+'/'+rows.filter(r=>r.ready).length+' '+uiText('guide.untried','尚未體驗');let progress=discoveryProgress(rows),summary=$('featureGuideProgress');if(summary){summary.textContent=uiText('guide.used','已體驗')+' '+progress.used+'/'+progress.total+' · '+uiText('guide.untried','尚未體驗')+' '+progress.untried+' · '+uiText('guide.locked','未解鎖')+' '+progress.locked;let bar=$('featureGuideBar');if(bar){bar.max=progress.total||1;bar.value=progress.used;}}let filter=$('featureGuideFilter');if(filter)filter.onchange=()=>renderDiscovery();let visible=discoveryFilter(rows,filter?.value||'all');let html=visible.map(r=>'<div class="feature-guide-row"><div><b>'+(en?r.en:r.name)+''+'</b><small>'+(en?r.descEn:r.desc)+' · Lv.'+r.level+(r.ready&&r.fresh?' · '+localized('新解鎖','Newly unlocked'):'')+'</small><small class="discovery-status" data-status="'+r.status+'">'+uiText('guide.'+r.status,{untried:'尚未體驗',used:'已體驗',locked:'未解鎖'}[r.status])+'</small></div><button data-discovery="'+r.id+'" '+(r.ready?'':'disabled')+'>'+(r.ready?(en?'Open':'前往'):(en?'Locked':'未解鎖'))+'</button></div>').join('')||'<p class="muted">'+uiText('guide.empty','此分類目前沒有功能')+'</p>';if(setStableHTML('featureGuideRows',html))el.querySelectorAll('[data-discovery]').forEach(b=>b.onclick=()=>{let r=discoveryRows(state).find(x=>x.id===b.dataset.discovery);if(!r||!r.ready)return;acknowledgeDiscovery(state,r.id);discoveryCount(state,r.id,"opened");saveGame(false);renderDiscovery();action(r.action,true)});let guide=$('featureGuide');if(guide&&guide.open&&!document.hidden){let changed=false;el.querySelectorAll('[data-discovery]').forEach(b=>{let rect=b.getBoundingClientRect();if(rect.width>0&&rect.height>0&&rect.bottom>0&&rect.top<window.innerHeight&&rect.right>0&&rect.left<window.innerWidth)changed=discoveryCount(state,b.dataset.discovery,'exposed')||changed});if(changed)saveGame(false);}}
// R318: shared, derived reminders; no save fields or independent timer.
function rememberDiscovery(s,id){if(!discoveryDefs.some(d=>d[0]===id))return;let a=Array.isArray(s.discoveryExperienced)?s.discoveryExperienced:[];s.discoveryExperienced=Array.from(new Set([...a,id]))}
function discoveryEvidence(s,id){let r=s.discoveryStats?.rows?.[id],u=s.usageStats?.counts||{};if(r?.used>0||r?.completed>0||s.discoveryExperienced?.includes(id))return true;if(id==='mount'||id==='wing'){let c=s[id];return !!(c&&(c.active===true||c.level>1||(id==='wing'&&c.tier>1)))}if(id==='rebirth')return s.hero.rebirth>0;if(id==='legacy')return Object.values(s.hero.legacyTraining||{}).some(n=>n>0);if(id==='gems')return u.gemCombine>0;if(id==='forge')return u.safeTry>0||u.riskTry>0||u.jewelTry>0;if(id==='shop')return u.shopBuy>0;if(['castle','kalima','arena','endless','abyssExpedition'].includes(id))return u['event:'+id]>0||u['eventOK:'+id]>0;return false}
function preserveDiscovery(s){const known=new Set(discoveryDefs.map(d=>d[0])),seen=new Set(Array.isArray(s.discoveryExperienced)?s.discoveryExperienced.filter(id=>known.has(id)):[]);s.discoveryExperienced=[...seen];for(const d of discoveryDefs){const id=d[0];if(!seen.has(id)&&discoveryEvidence(s,id)){seen.add(id);s.discoveryExperienced.push(id)}}}
function discoveryUntried(s,id){let d=discoveryDefs.find(x=>x[0]===id);return !!d&&s.hero.level>=d[1]&&!discoveryEvidence(s,id)}
function reminderState(difficulty='normal',clock=Date.now(),questRows=null,material=viewMaterialLookup(),view=null,locked=combatLocked(),eventButtons=null){
 if(!state)return {};
 let h=state.hero,c=DATA.classes.find(x=>x.id===h.classId),out={};
 out.character=h.freePoints>0;
 out.skills=growthPoints()>0&&(availableSkillChoices(c,h).some(id=>((h.skillLevels||{})[id]||1)<5)||Object.keys(talentDefs).some(k=>talentRank(k)<5));
 out.inventory=!!(state.pendingLoot||[]).length;
 out.quests=(questRows||expeditionQuests()).some(q=>q.progress>=q.need&&!state.quests.done.includes(q.id)&&(!q.potion||canReceive('healthPotion',q.potion)));
 out.daily=!state.dailyReward||dailyRewardDay(clock)>state.dailyReward.day;
 out.golden=!locked&&material('goldenBox')>0;
 out.progression=!locked&&masterFree()>0&&Object.keys(masterBranches).some(k=>masterRank(k)<30);
 let guide=false;
 const discovery=view||discoveryView(state);for(const r of discovery.rows()){const untried=r.ready&&!discovery.experienced(r.id);out['explore:'+r.id]=untried;if(r.fresh||untried)guide=true;}
 out.guide=guide;
 // P125: only derive individual event reminders for present buttons; keep aggregate readiness lazy.
 const eligible=k=>{const key='event:'+k;if(!Object.prototype.hasOwnProperty.call(out,key))out[key]=eventEligible(k,difficulty,material,locked);return out[key];};
 for(let k of Object.keys(eventModes))if(eventButtons===null||eventButtons.has(k))eligible(k);
 out.events=out.daily||out.golden||(!locked&&['castle','kalima','abyssExpedition'].some(k=>Object.keys(eventDifficulties).some(d=>d===difficulty?eligible(k):eventEligible(k,d,material,locked))));
 out.events=out.events||Object.keys(eventModes).some(k=>out["explore:"+k]);
 out.progression=out.progression||out["explore:legacy"]||out["explore:rebirth"];
 return out;
}
function refreshReminders(questRows=null,view=null){
 if(!state||!document.querySelectorAll)return;
 const material=viewMaterialLookup(),locked=combatLocked(),difficulty=$('eventDifficulty');
 const eventButtons=new Map();document.querySelectorAll('[data-event]').forEach(el=>{const mode=el.getAttribute('data-event');if(!eventButtons.has(mode))eventButtons.set(mode,[]);eventButtons.get(mode).push(el)});
 const r=reminderState(difficulty?difficulty.value:'normal',Date.now(),questRows,material,view,locked,difficulty?null:eventButtons);
 if(difficulty)refreshEventCards(material,r,eventButtons,locked);
 let rules={'[data-tab="character"]':'character','[data-tab="skills"]':'skills','[data-tab="inventory"]':'inventory','[data-tab="quests"]':'quests','[data-action="events"]':'events','[data-action="progression"]':'progression','#dailyRewardOpen':'daily','#goldenOpen':'golden','#featureGuide > summary':'guide'};
 for(let d of discoveryDefs){rules['[data-discovery="'+d[0]+'"]']='explore:'+d[0];if(["huntPolicy","gems","shop","forge","rebirth"].includes(d[2]))rules['[data-action="'+d[2]+'"]']='explore:'+d[0];}
 r.companions=r["explore:mount"]||r["explore:wing"];rules['[data-action="companions"]']='companions';
 for(let k of ["mount","wing"])rules['[data-train="'+k+'"]']='explore:'+k;
 for(let k of Object.keys(eventModes))rules['[data-event="'+k+'"]']='event:'+k;
 let exploreLabel,readyLabel;
 for(let selector of Object.keys(rules)){const key=rules[selector];(key.startsWith("event:")?(eventButtons.get(key.slice(6))||[]):document.querySelectorAll(selector)).forEach(el=>{let explore=key.startsWith("explore:")?r[key]:key.startsWith("event:")?r["explore:"+key.slice(6)]:false,active=!!(r[key]||explore);if(el.classList.contains('action-reminder')!==active)el.classList.toggle('action-reminder',active);if(active){const label=explore?(exploreLabel===undefined?exploreLabel=uiText("reminder.explore","尚無有效體驗紀錄"):exploreLabel):(readyLabel===undefined?readyLabel=uiText("reminder.ready","有待處理事項"):readyLabel);if(el.getAttribute('data-reminder-label')!==label)el.setAttribute('data-reminder-label',label);if(el.getAttribute('aria-description')!==label)el.setAttribute('aria-description',label)}else if(el.hasAttribute('data-reminder-label')){el.removeAttribute('data-reminder-label');el.removeAttribute('aria-description')}});}
}
let regionRailSelection=null;
function syncRegionRail(){
 const rail=document.getElementById('mapStrip'),prev=document.getElementById('mapPrev'),next=document.getElementById('mapNext');
 if(!rail||!prev||!next)return;
 const refresh=()=>{const overflow=rail.scrollWidth>rail.clientWidth+1;prev.hidden=next.hidden=!overflow;prev.disabled=rail.scrollLeft<=1;next.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-1;};
 if(!rail.dataset.railReady){rail.dataset.railReady='1';prev.onclick=()=>rail.scrollBy({left:-Math.max(80,rail.clientWidth*.65),behavior:'smooth'});next.onclick=()=>rail.scrollBy({left:Math.max(80,rail.clientWidth*.65),behavior:'smooth'});rail.addEventListener('scroll',refresh,{passive:true});rail.addEventListener('wheel',e=>{if(rail.scrollWidth<=rail.clientWidth+1||Math.abs(e.deltaX)>Math.abs(e.deltaY)||e.ctrlKey)return;const old=rail.scrollLeft;rail.scrollLeft+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?rail.clientWidth:1);if(old!==rail.scrollLeft)e.preventDefault();},{passive:false});window.addEventListener('resize',refresh);if(typeof ResizeObserver!=='undefined')new ResizeObserver(refresh).observe(rail);}
 const active=rail.querySelector('.active');if(active&&regionRailSelection!==active.dataset.map){regionRailSelection=active.dataset.map;const a=active.getBoundingClientRect(),r=rail.getBoundingClientRect();if(a.left<r.left)rail.scrollLeft+=a.left-r.left;else if(a.right>r.right)rail.scrollLeft+=a.right-r.right;}
 prev.setAttribute('aria-label',localized('向左捲動區域','Previous regions'));next.setAttribute('aria-label',localized('向右捲動區域','Next regions'));refresh();
}
// P105: schematic exploration route. No simulated positions, timers or saved visual state.
function routeTerrainIcon(terrain){
 const shape=({grass:'<path d="M2 17l5-9 4 9 5-13 6 13z"/>',forest:'<path d="M2 15l5-10 5 10H9v5H5v-5z M12 12l5-10 5 10h-3v8h-4v-8z"/>',ice:'<path d="M3 19L9 4l3 7 5-9 4 17z"/>',dungeon:'<path d="M3 20V9a9 9 0 0 1 18 0v11H15V10H9v10z"/>',tower:'<path d="M7 22V9H4V2h4v4h2V2h4v4h2V2h4v7h-3v13z"/>',desert:'<path d="M1 20L8 7l5 9 4-7 6 11z"/>'})[terrain]||'<circle cx="12" cy="12" r="8"/>';
 return '<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="currentColor" style="flex:none;opacity:.85">'+shape+'</svg>';
}
function renderExplorationRoute(){
 const fold=$('explorationRoute'),body=$('explorationRouteBody');if(!fold||!body||!state||document.hidden)return;
 if(!fold._routeReady){fold._routeReady=true;fold.ontoggle=()=>renderExplorationRoute();}
 const enabled=visualEnabled('routeFx');fold.hidden=!enabled;if(!enabled){if(fold.open)fold.open=false;if(body._routeKey!==undefined){body.replaceChildren();body._routeKey=undefined;}return;}
 if(!fold.open){if(body._routeKey!==undefined){body.replaceChildren();body._routeKey=undefined;}return;}
 const level=state.hero.level,visited=state.stats.explored||[],locked=combatLocked(),lang=document.documentElement.lang;
 const statuses=maps.map(m=>[m.id===state.map,visited.includes(m.id),level<Math.max(1,m.level-2)]);
 const key=JSON.stringify([lang,level,locked,statuses]);if(body._routeKey===key)return;
 const label=(k,zh,en)=>escapeLog(uiText(k,localized(zh,en)));
 const current=label('route.current','目前位置','Current location'),explored=label('route.explored','已探索','Explored'),unknown=label('route.unexplored','未探索','Unexplored'),required=label('route.required','前往需 Lv.','Travel requires Lv.');
 const note=locked?label('route.combat','戰鬥或狩獵中暫不可移動。','Stop hunting or finish combat before travelling.') : label('route.select','選擇區域即可前往。','Select a region to travel.');
 body.innerHTML='<p class="muted" style="margin:6px 0">'+label('route.schematic','依原有區域順序排列，非實際地理地圖。','Region order only; not a geographic map.')+'</p><p class="muted" style="margin:4px 0 8px">'+note+'</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,136px),1fr));gap:6px">'+maps.map((m,i)=>{const [here,seen,gated]=statuses[i];const status=here?current:gated?required+Math.max(1,m.level-2):seen?explored:unknown;return '<button type="button" data-route-map="'+escapeLog(m.id)+'" '+(here?'aria-current="location" class="active" ':'')+((locked||gated)?'disabled ':'')+'style="min-width:0;min-height:64px;display:flex;align-items:center;gap:7px;text-align:left;padding:6px 8px;white-space:normal;overflow-wrap:anywhere;'+(here?'border-color:var(--gold);':'')+'">'+routeTerrainIcon(m.terrain)+'<span style="min-width:0;flex:1"><b style="display:block">'+(i+1)+'. '+escapeLog(regionName(m))+'</b><small style="display:block;color:inherit;opacity:.86">'+status+'</small></span></button>';}).join('')+'</div>';
 body.querySelectorAll('[data-route-map]').forEach(b=>b.onclick=()=>{if(!state||combatLocked()||b.disabled)return;travel(b.dataset.routeMap);});body._routeKey=key;
}
// P121: compare actual DOM values; do not retain character or combat snapshots.
function setHudText(id,value){const el=$(id),text=String(value);if(el&&el.textContent!==text)el.textContent=text;}
function setHudStyle(id,key,value){const el=$(id);if(el&&el.style[key]!==value)el.style[key]=value;}
let regionListLanguageRevision=0;
function renderRegionLists(h){
 const key=JSON.stringify([document.documentElement.lang,regionListLanguageRevision,h.level,state.map]);
 const rail=$('mapStrip'),hunt=$('huntArea');
 if(rail&&rail._regionListKey!==key){
  if(setStableHTML('mapStrip',maps.map(m=>'<button data-map="'+m.id+'" class="'+(m.id===state.map?'active':'')+'" '+(h.level<m.level?'title="'+localized('前往需 Lv.','Travel at Lv.')+Math.max(1,m.level-2)+'"':'')+'>'+regionName(m)+' · Lv.'+m.level+'</button>').join('')))document.querySelectorAll('[data-map]').forEach(b=>b.onclick=()=>travel(b.dataset.map));
  rail._regionListKey=key;
 }
 if(hunt&&hunt._regionListKey!==key){
  setStableHTML('huntArea',maps.filter(m=>h.level>=m.level-3||m.id===state.map).map(m=>'<option value="'+m.id+'" '+(m.id===state.map?'selected':'')+'>'+regionName(m)+'</option>').join(''));
  hunt._regionListKey=key;
 }
}
function renderAll(){if(!state||document.hidden)return;renderPendingRecoveryNotice();renderAdventureEntry();renderRecommendationEntry();refreshRebirthStatus();let exit=$('quitActiveEvent');if(exit)exit.hidden=!expedition;let h=state.hero,s=playerStats();if(!target&&!state.inCamp)renderCombatStatus(s);if(target&&!(target.stun>0)&&$("combatStatus"))panelReusePerf.statsPasses++;const honor=activeHonor(),heroClass=DATA.classes.find(c=>c.id===h.classId),need=expNeed();setHudText('heroName',h.name+(honor?' · '+honor:''));setHudText('heroClass',classDisplayName(heroClass)+' · '+classDisplayRole(heroClass));setHudText('avatar',heroClass.icon);setHudText('level',h.level);setHudText('expText',h.exp+' / '+need+' EXP');setHudText('hpText',Math.ceil(h.hp)+'/'+h.maxHp);setHudText('mpText',Math.ceil(h.mp)+'/'+h.maxMp);setHudStyle('hpBar','width',clamp(h.hp/h.maxHp*100,0,100)+'%');setHudStyle('mpBar','width',clamp(h.mp/h.maxMp*100,0,100)+'%');setHudStyle('xpBar','width',clamp(h.exp/need*100,0,100)+'%');setHudText('gold',h.gold);setHudText('tokens',h.tokens);setHudText('kills',h.kills);for(const [id,value] of [['sideAttack',s.atk],['sideMagic',s.magic],['sideDefense',s.def]]){const el=$(id);if(el&&el.textContent!==String(value))el.textContent=value;}renderSideDetails(s);setHudText('mapName',regionName(currentMap())+(state.bossRoom?' · 首領房間':''));setHudText('mapDesc',regionDescription(currentMap()));bindDetailFold('regionProgress',renderRegionDetails);renderRegionDetails();renderRegionLists(h);syncRegionRail();renderExplorationRoute();const questRows=expeditionQuests(),claimed=questViewClaimChecker();updateQuestGuide(questRows,claimed);refreshQuestPanel(questRows,claimed);updateGuide();const discoveryPass=discoveryView(state);renderDiscovery(discoveryPass);renderUnlockNotice(discoveryPass);refreshReminders($('featureGuide')?.open?null:questRows,discoveryPass);panelReusePerf.questPasses++;const quickOrder=skillOrder();if(setStableHTML('quickSkills',quickOrder.map((id,i)=>{let sk=DATA.skills[id];return '<button class="skillkey" data-skill="'+id+'"><span class="key">'+(i+1)+'</span><b>'+sk.icon+'</b>'+escapeLog(skillDisplayName(id))+'</button>'}).join('')))document.querySelectorAll('[data-skill]').forEach(b=>b.onclick=()=>useSkill(b.dataset.skill));if(target)renderTarget(s,quickOrder);else if(state.inCamp)renderCamp();$('attackBtn').disabled=!!state.bossRoom&&!target;setHudText('autoBtn',state.bossRoom?'■ 停止首領狩獵':uiText(auto?'battle.autoOn':'battle.autoOff',auto?'■ 自動狩獵：開':'▶ 自動狩獵：關'));$('autoBtn').classList.toggle('on',auto);$('scene').classList.toggle('render-low',settings.ultraLow===true||settings.render==='low');$('scene').classList.toggle('weather-on',!settings.ultraLow&&settings.weather);$('scene').classList.toggle('weather-off',settings.ultraLow===true||!settings.weather);setHudStyle('scene','filter',settings.ultraLow?'none':settings.render==='low'?'saturate(.72) contrast(.92)':settings.render==='high'?'saturate(1.12)':'none');syncSafety();setHudText('clock','遠征日誌 · '+new Date().toLocaleDateString());}
function hEquipment(slot){return state.equipment[slot]||null}function itemName(e){let i=DATA.items[e.item];return (DATA.classRelicGear.includes(e.item)?localized('聖物 · ','Relic · '):'')+(e.excellent?'卓越 · ':'')+(e.lucky?'幸運 · ':'')+itemDisplayName(e.item)+(e.enhance?' +'+e.enhance:'')}
function gemEffect(id){let i=DATA.items[id]||{},labels={atk:uiText('gem.stat.atk','物理／魔法攻擊'),def:uiText('gem.stat.def','防禦'),hp:uiText('gem.stat.hp','生命'),mp:uiText('gem.stat.mp','魔力')};return Object.keys(labels).filter(k=>i[k]).map(k=>labels[k]+' +'+i[k]).join(' · ')}
function gemDescription(id){return itemDisplayName(id)+'（'+gemEffect(id)+'）'}
function itemLabel(e,name){let i=DATA.items[e.item]||{},q=DATA.classRelicGear.includes(e.item)?'relic':i.rarity||'common',quality=affixQuality(e);return '<b class="rarity-'+q+'">'+escapeLog(name||itemName(e))+'</b>'+gearRequirementText(e)+(quality.length?' <span class="tag" title="'+affixQualityText(e,quality)+'">詞綴 '+quality.filter(r=>r.percent===100).length+'/'+quality.length+' 完美</span>':'')+(e.specials&&e.specials.length?' <span class="tag">特殊：'+e.specials.map(k=>specialAffixes[k].name).join('、')+'</span>':'')+(validReforgeOffer(e)?' <span class="tag">'+localized('重鑄待選','Reforge pending')+'</span>':'')+(e.excellent?' <span class="tag">卓越：'+excellentText(e)+'</span>':'')+(e.lucky?' <span class="tag">幸運：強化率 +5 百分點</span>':'')+(e.lifeBonus?' <span class="tag">生命追加 +'+e.lifeBonus*10+'</span>':'')+(e.locked?' <span class="tag">🔒 已鎖定</span>':'')+(e.favorite?' <span class="tag">★ 已收藏</span>':'')+(i.type==='gem'?' · '+gemEffect(e.item):'')+(e.gem&&DATA.items[e.gem]?' · '+gemDescription(e.gem):'')}
function gearShareText(e){let i=e&&DATA.items[e.item];if(!i||!i.slot)return '';let v=gearValues(e),labels={atk:'物理／魔法攻擊',def:'防禦',hp:'生命',mp:'魔力',str:'力量',agi:'敏捷',int:'智力',vit:'體力',spi:'精神',crit:'暴擊屬性',mastery:'元素精通（角色屬性）'};let lines=['【燼途紀元｜裝備分享】',itemName(e)+'｜'+(rarityNames[i.rarity]||'普通')+'｜'+i.slot,'裝備屬性（含詞綴）：'+(Object.keys(labels).filter(k=>v[k]).map(k=>labels[k]+' +'+v[k]).join(' · ')||'無')];if(affixQualityText(e))lines.push('詞綴品質：'+affixQualityText(e));if(e.enhance){let b=enhancementBonus(e);lines.push('強化額外：'+['atk','def','hp'].filter(k=>b[k]).map(k=>labels[k]+' +'+b[k]).join(' · '));}if(e.specials&&e.specials.length)lines.push('特殊詞綴：'+e.specials.map(k=>specialAffixes[k].name+'（'+specialAffixes[k].text+'）').join('、'));if(e.excellent)lines.push('卓越（已計入裝備屬性）：'+excellentText(e));if(e.lucky)lines.push('幸運：強化率 +5 百分點');if(e.lifeBonus)lines.push('生命追加（已計入裝備屬性）：+'+e.lifeBonus*10);if(e.gem&&DATA.items[e.gem])lines.push('鑲嵌額外：'+gemDescription(e.gem));for(let d of Object.values(DATA.sets))if(d.pieces.includes(e.item))lines.push('套裝：'+d.name);lines.push('僅供交流，非交易憑證。');return lines.join('\n')}
function shareGearButton(e){return e&&DATA.items[e.item]&&DATA.items[e.item].slot?'<button data-sharegear="'+escapeLog(e.uid)+'">分享裝備</button>':''}
function bindShareCopy(textId,resultId,buttonId,value){let t=$(textId),result=$(resultId);t.value=value;$(buttonId).onclick=()=>{let fallback=()=>{if(!t.isConnected)return;t.focus();t.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}result.textContent=ok?uiText("trade88.copy.copied","已複製。"):uiText("trade88.copy.manual","請按 Ctrl+C 或長按選取文字複製。")};try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t.value).then(()=>{if(t.isConnected)result.textContent=uiText("trade88.copy.copied","已複製。")},fallback);else fallback()}catch(e){fallback()}}}
function openGearShare(id){let e=state.inventory.concat(Object.values(state.equipment),state.warehouse||[],state.pendingLoot||[]).find(x=>x&&x.uid===id),value=gearShareText(e);if(!value)return;showModal('分享裝備','<p>僅複製裝備公開資訊，不含存檔、識別碼或角色資料。</p><textarea id="gearShareText" readonly rows="9" style="width:100%"></textarea><button id="gearShareCopy">複製文字</button><p id="gearShareResult" role="status"></p><a href="tavern.html" target="_blank" rel="noopener noreferrer">前往冒險者酒館</a>',true);bindShareCopy('gearShareText','gearShareResult','gearShareCopy',value)}

function characterShareText(){let h=state.hero,p=playerStats(),c=DATA.classes.find(x=>x.id===h.classId);return ['【燼途紀元｜角色戰績】','職業：'+c.name+'｜Lv.'+h.level+'｜輪迴 '+(h.rebirth||0),'物攻 '+p.atk+' · 魔攻 '+p.magic+' · 防禦 '+p.def,'生命上限 '+p.maxHp+' · 魔力上限 '+p.maxMp,'暴擊率 '+Math.round(p.crit*1000)/10+'%','累計擊殺 '+(h.kills||0)+' · 首領 '+(state.stats.bosses||0)+' · 副本 '+(state.stats.dungeons||0),...(activeHonor()?['紀念稱號：'+activeHonor()]:[]),'僅供交流，非官方認證戰績。'].join('\n')}
function openCharacterShare(){let value=characterShareText();showModal('分享角色戰績','<p>不包含角色名稱、存檔或識別碼。</p><textarea id="characterShareText" readonly rows="8" style="width:100%"></textarea><button id="characterShareCopy">複製文字</button><p id="characterShareResult" role="status"></p><a href="tavern.html" target="_blank" rel="noopener noreferrer">前往冒險者酒館</a>',true);bindShareCopy('characterShareText','characterShareResult','characterShareCopy',value)}
function itemInfo(e){return itemLabel(e)+(e.qty>1?' × '+e.qty:'')}
function refreshInventory(){if(currentTab!=='inventory')return;let el=$('detailContent'),top=el.scrollTop,focus=document.activeElement,search=focus&&focus.id==='bagSearch',start=search?focus.selectionStart:null,end=search?focus.selectionEnd:null;renderTab('inventory');el.scrollTop=top;if(search&&$('bagSearch')){$('bagSearch').focus();$('bagSearch').setSelectionRange(start,end)}}
function registryItemName(r){let e=state.inventory.concat(Object.values(state.equipment),state.pendingLoot||[]).find(x=>x&&x.uid===r.uid);let last=(r.history||[]).reduce((n,h)=>{let m=String(h).match(/強化至 \+(\d+)/);return m?Number(m[1]):n},0);return itemName(e||{item:r.item,enhance:r.enhance||last})}
function huntTravelNotice(s){return s.autoMap===true?'智慧選圖已啟用，狩獵時可能自動換圖；若要固定地圖，請在掉落管理關閉智慧選圖。':'固定狩獵地圖。';}
function travel(id){if(!state)return;if(combatLocked()){addLog(localized('戰鬥或追擊中不可移動。','Finish combat before travelling.'),'bad');return}let m=maps.find(x=>x.id===id);if(!m)return;if(state.hero.level<m.level-2){addLog(localized('前往此區域需 Lv.','Travel requires Lv.')+Math.max(1,m.level-2),'bad');return}const snapshot=JSON.parse(JSON.stringify(state)),previousTarget=target,previousMapKills=autoMapKills;auto=false;autoMapKills=0;state.inCamp=false;state.map=id;usageAdd("visit:"+id);if(!state.stats.explored.includes(id)){state.stats.explored.push(id);guildAward('map:'+id,25)}target=null;addLog(localized('你抵達 ','Arrived at ')+regionName(m)+localized('。','. ')+huntTravelNotice(state),'good');logHistory('探索地圖：'+m.name);if(!saveGame(false)){restoreStateSnapshot(snapshot);target=previousTarget;autoMapKills=previousMapKills;renderAll();return false}spawnMonster();renderAll();return true}
let statAmount='1',customStatAmount='10';
const autoStatKeys=['str','agi','int','vit','spi','crit','mastery'];
function autoStatConfig(h){let c=h.autoStat;return c&&autoStatKeys.includes(c.key)&&Number.isSafeInteger(c.reserve)&&c.reserve>=0?c:{enabled:false,key:'str',reserve:0}}
function autoStatPlan(n,c){
 if(c.mode!=='ratio')return {points:[[c.key,n]],cursor:0};
 const weights=autoStatKeys.map(key=>c.weights?.[key]);
 if(weights.some(w=>!Number.isInteger(w)||w<0||w>100)||!weights.some(Boolean))return null;
 const total=weights.reduce((sum,w)=>sum+w,0),schedule=[],credits=weights.map(()=>0);
 // A full cycle assigns each attribute exactly its weight in points.
 for(let i=0;i<total;i++){
  let chosen=0;
  for(let j=0;j<weights.length;j++){
   credits[j]+=weights[j];
   if(credits[j]>credits[chosen])chosen=j;
  }
  credits[chosen]-=total;
  schedule.push(chosen);
 }
 const start=Number.isInteger(c.cursor)&&c.cursor>=0&&c.cursor<total?c.cursor:0;
 const remainder=n%total,counts=weights.map(w=>Math.floor(n/total)*w);
 for(let i=0;i<remainder;i++)counts[schedule[(start+i)%total]]++;
 return {points:autoStatKeys.map((key,i)=>[key,counts[i]]).filter(([,count])=>count>0),cursor:(start+remainder)%total};
}
function applyAutoStat(retrySave=false){
 const h=state.hero,c=autoStatConfig(h),n=h.freePoints-c.reserve;
 if(c.enabled!==true||!mainWritable||(lastSaveFailure&&!retrySave)||!Number.isSafeInteger(h.freePoints)||n<1)return 0;
 const plan=autoStatPlan(n,c);
 if(!plan||plan.points.some(([key,count])=>!Number.isSafeInteger((h.stats[key]||0)+count)))return 0;
 for(const [key,count] of plan.points)h.stats[key]=(h.stats[key]||0)+count;
 h.freePoints-=n;
 if(c.mode==='ratio')c.cursor=plan.cursor;
 usageAdd('stat',n);
 recalc();
 return n;
}
function configureAutoStat(config,applyNow=false){
 if(!mainWritable||!state||checkExternalSave()||
    typeof config.enabled!=='boolean'||!autoStatKeys.includes(config.key)||
    !['single','ratio'].includes(config.mode)||!Number.isSafeInteger(config.reserve)||config.reserve<0||
    !autoStatPlan(0,config)||(applyNow&&(!config.enabled||combatLocked())))return null;
 const old=autoStatConfig(state.hero),snapshot=JSON.parse(JSON.stringify(state));
 const keepCursor=old.mode==='ratio'&&config.mode==='ratio'&&autoStatKeys.every(key=>old.weights?.[key]===config.weights[key]);
 state.recommendationConfigured={...state.recommendationConfigured,stat:true};state.hero.autoStat={...config,cursor:keepCursor?old.cursor||0:0};
 const spent=applyNow?applyAutoStat(true):0;
 if(saveGame(false,'自動配點設定'))return spent;
 restoreStateSnapshot(snapshot);
 return null;
}
function autoStatPanel(h){
 const c=autoStatConfig(h),names=['力量','敏捷','智力','體力','精神','暴擊','元素精通'];
 return '<div class="batch-panel"><strong>自動配點</strong><p>適用線上與離線升級、輪迴。保留點數可手動分配。</p>'+
  '<div class="service-actions"><label><input id="autoStatEnabled" type="checkbox" '+(c.enabled?'checked':'')+'> 啟用</label>'+
  '<label>模式 <select id="autoStatMode"><option value="single">單一</option><option value="ratio" '+(c.mode==='ratio'?'selected':'')+'>比例</option></select></label>'+
  '<label id="autoStatSingle">屬性 <select id="autoStatKey">'+autoStatKeys.map((k,i)=>'<option value="'+k+'" '+(k===c.key?'selected':'')+'>'+names[i]+'</option>').join('')+'</select></label>'+
  '<label>保留點數 <input id="autoStatReserve" type="number" min="0" step="1" value="'+c.reserve+'"></label></div>'+
  '<div id="autoStatWeights" class="auto-stat-weights">'+autoStatKeys.map((k,i)=>'<label>'+names[i]+' <input id="autoStatWeight_'+k+'" type="number" min="0" max="100" step="1" value="'+(Number.isInteger(c.weights?.[k])&&c.weights[k]>=0&&c.weights[k]<=100?c.weights[k]:1)+'"></label>').join('')+'</div>'+
  '<div class="service-actions"><button id="autoStatSave">儲存設定</button><button id="autoStatApplyNow">儲存並配點</button></div><p id="autoStatFeedback" role="status"></p></div>';
}
function wireAutoStat(){
 const save=$('autoStatSave');
 if(!save)return;
 const mode=$('autoStatMode'),enabled=$('autoStatEnabled'),apply=$('autoStatApplyNow');
 const sync=()=>{
  const ratio=mode.value==='ratio';
  $('autoStatSingle').hidden=ratio;
  $('autoStatWeights').hidden=!ratio;
  apply.disabled=!enabled.checked||combatLocked();
 };
 mode.onchange=enabled.onchange=sync;
 sync();
 const commit=applyNow=>{
  const reserve=$('autoStatReserve').value.trim();
  const weights=Object.fromEntries(autoStatKeys.map(key=>{const value=$('autoStatWeight_'+key).value.trim();return [key,value===''?NaN:Number(value)];}));
  const spent=configureAutoStat({enabled:enabled.checked,mode:mode.value,key:$('autoStatKey').value,reserve:reserve===''?NaN:Number(reserve),weights:mode.value==='ratio'?weights:undefined},applyNow);
  if(spent===null){$('autoStatFeedback').textContent='未保存，請確認輸入、戰鬥狀態及存檔空間。';return;}
  renderAll();
  renderTab('character');
  $('autoStatFeedback').textContent=spent?'已分配 '+spent+' 點。':'設定已保存。';
 };
 save.onclick=()=>commit(false);
 apply.onclick=()=>commit(true);
}
function allocateStat(k,amount){let h=state.hero;if(!['str','agi','int','vit','spi','crit','mastery'].includes(k)||!Number.isSafeInteger(h.freePoints)||h.freePoints<1)return 0;let n=amount==='all'?h.freePoints:Number(amount);if(!Number.isSafeInteger(n)||n<1)return 0;n=Math.min(n,h.freePoints);let next=(h.stats[k]||0)+n;if(!Number.isSafeInteger(next))return 0;h.stats[k]=next;h.freePoints-=n;usageAdd("stat",n);recalc();return n}
function detailRefreshTop(previous,next,top){return previous===next?Math.max(0,Number(top)||0):0}
// Preserve keyboard focus on the same repeatable growth control after rendering.
function growthFocusKey(pane,previous,next){
 if(previous!==next||(next!=='character'&&next!=='skills'))return null;
 const el=document.activeElement;
 if(!el||!pane.contains||!pane.contains(el)||!el.getAttribute)return null;
 for(const attr of ['data-stat','data-upskill','data-talent']){const value=el.getAttribute(attr);if(value!==null)return [attr,value];}
 return null;
}
function restoreGrowthFocus(pane,key,top){
 if(!key||!pane.querySelectorAll)return;
 const buttons=pane.querySelectorAll('button['+key[0]+']');
 for(let i=0;i<buttons.length;i++){const b=buttons[i];if(b.getAttribute(key[0])!==key[1]||b.disabled||!b.focus)continue;
  const x=window.pageXOffset||0,y=window.pageYOffset||0;
  try{b.focus({preventScroll:true});}catch(e){b.focus();}
  pane.scrollTop=top;if(typeof window.scrollTo==='function'&&(window.pageXOffset!==x||window.pageYOffset!==y))window.scrollTo(x,y);return;
 }
}
// P24: section navigation is presentation-only; no character save or reward mutation.
const WORKSPACE_PREF_KEY='ember-ui-workspace-v1';
const workspaceSectionKeys={collection:['catalogue','exploration','milestones','titles'],journal:['personal','history','important','combat','registry']};
function readWorkspacePreferences(){const result={collection:'catalogue',journal:'personal'};try{const raw=localStorage.getItem(WORKSPACE_PREF_KEY);if(!raw||raw.length>256)return result;const saved=JSON.parse(raw);if(saved&&typeof saved==='object')Object.keys(result).forEach(k=>{if(workspaceSectionKeys[k].indexOf(saved[k])!==-1)result[k]=saved[k]})}catch(e){}return result;}
const workspaceSections=readWorkspacePreferences();
function persistWorkspacePreferences(){try{localStorage.setItem(WORKSPACE_PREF_KEY,JSON.stringify(workspaceSections))}catch(e){/* UI preferences must never block gameplay or saves. */}}
function workspaceSectionPanel(view,sections){
 let selected=workspaceSections[view];if(!sections.some(x=>x[0]===selected))selected=sections[0][0];
 return '<div class="workspace-section-nav" role="group" aria-label="'+localized('內容分類','Content categories')+'">'+sections.map(x=>'<button type="button" data-workspace-section="'+x[0]+'" aria-pressed="'+(x[0]===selected)+'" class="'+(x[0]===selected?'section-active':'')+'">'+x[1]+'</button>').join('')+'</div>'+sections.map(x=>'<section class="workspace-section-content" data-workspace-content="'+x[0]+'" '+(x[0]===selected?'':'hidden')+'>'+x[2]+'</section>').join('');
}
function wireWorkspaceSections(pane,view){
 if(!pane||!pane.querySelectorAll||!Object.prototype.hasOwnProperty.call(workspaceSections,view))return;
 let buttons=Array.from(pane.querySelectorAll('[data-workspace-section]')),panels=Array.from(pane.querySelectorAll('[data-workspace-content]'));
 buttons.forEach(b=>b.onclick=()=>{let key=b.getAttribute('data-workspace-section');if(!panels.some(p=>p.getAttribute('data-workspace-content')===key))return;workspaceSections[view]=key;persistWorkspacePreferences();buttons.forEach(x=>{let active=x===b;x.setAttribute('aria-pressed',String(active));x.classList.toggle('section-active',active)});panels.forEach(p=>p.hidden=p.getAttribute('data-workspace-content')!==key);pane.scrollTop=0;});
}
function workspaceCard(title,body){return '<section class="workspace-card"><h4>'+title+'</h4>'+body+'</section>'}
// P118: a refresh must not activate the default character tab before the player selects a detail page.
function refreshSelectedDetail(){const detail=$('detailContent');if(!state||!detail||detail.dataset.view!==currentTab)return false;renderTab(currentTab);return true;}
function renderTab(tab){if(!state)return;const pendingFold=$('pendingItemDetails');if(pendingFold)pendingItemsOpen=pendingFold.open;let detail=$('detailContent'),oldTop=detailRefreshTop(currentTab,tab,detail.scrollTop),focusKey=growthFocusKey(detail,currentTab,tab);currentTab=tab;detail.dataset.view=tab;let panel=detail.parentNode,grid=panel&&panel.parentNode;if(grid&&grid.setAttribute)grid.setAttribute('data-detail-view',tab);let title={character:'角色資訊',inventory:'背包與裝備',skills:'技能與天賦',quests:'遠征任務',collection:'收藏與探索榮耀',journal:'遠征紀錄',trade:'遠征者交易所'}[tab]||'遠征情報';$('detailTitle').textContent=uiText('detail.'+tab,title);$('detailHint').textContent=uiText('detail.live','即時資料');let html='';if(tab==='character'){let h=state.hero;html='<div class="growth-workspace"><section class="growth-card">'+'<h4 id="overviewStatAnchor">'+localized('自由屬性點：','Unspent stat points: ')+h.freePoints+'</h4><div class="statamount batch-panel"><label for="statAmount">每次配點</label><select id="statAmount"><option value="1">1 點</option><option value="5">5 點</option><option value="10">10 點</option><option value="50">50 點</option><option value="100">100 點</option><option value="all">全部剩餘點數</option><option value="custom">自訂</option></select><input id="statCustom" type="number" inputmode="numeric" min="1" step="1" placeholder="自訂點數" hidden></div><p class="muted">不足指定點數時使用剩餘點數；全部配點需確認。</p>'+[['str','力量'],['agi','敏捷'],['int','智力'],['vit','體力'],['spi','精神'],['crit','暴擊'],['mastery','元素精通（角色屬性）']].map(x=>'<div class="itemrow"><span>'+x[1]+'：<b>'+(h.stats[x[0]]||0)+'</b></span><button data-stat="'+x[0]+'" '+(!h.freePoints?'disabled':'')+'>'+localized('分配','Allocate')+'</button></div>').join('')+'</section><section class="growth-card">'+autoStatPanel(h)+'</section><section class="growth-card growth-wide"><h4>'+localized('角色資訊與服務','Character & services')+'</h4>'+characterPortraitMarkup()+'<div class="notice">角色成長：每次升級獲得 3 點屬性點。依職業定位分配，強化你的戰鬥風格。</div><p>職業：'+escapeLog(classDisplayName(DATA.classes.find(c=>c.id===h.classId)))+'　等級：Lv.'+h.level+'　輪迴：'+h.rebirth+'</p><p>攻擊 '+playerStats().atk+' · 防禦 '+playerStats().def+' · 暴擊 '+Math.round(playerStats().crit*100)+'%</p><button id="characterShare">分享角色戰績</button><div class="batch-panel service-actions">'+serviceButton("rename","修改名稱")+serviceButton("stat","重置屬性")+'</div>'+(state.offlineSummary?'<div class="notice">最近離線結算：'+escapeLog(state.offlineSummary.map)+' · '+Number(state.offlineSummary.minutes)+' 分鐘 · EXP '+Number(state.offlineSummary.exp)+' · 金幣 '+Number(state.offlineSummary.gold)+' <button id="offlineHistory">查看結算</button></div>':'')+'<div class="quicklinks"><button data-action="rest">休息恢復</button><button data-action="rebirth">輪迴（Lv.'+rebirthPlan(h.rebirth).level+'）</button><button data-action="companions">夥伴（寵物／坐騎／翅膀）</button></div>'+'</section></div>'}
else if(tab==='inventory'){html='<div class="inventory-layout">'+inventoryOverviewRows()+'<div class="service-actions"><button id="gearLoadoutsOpen">裝備配置</button><button id="rareRecycleOpen">稀有裝備回收</button></div>'+pendingPotentialPanel()+bagExpansionPanel()+potionBulkRows()+'<section class="inv-section"><h4>'+uiText('bag.r289.1','搜尋與排序')+'</h4><div class="inv-tools"><input id="bagSearch" placeholder="'+uiText('bag.r289.0','搜尋物品')+'"><label for="bagSort">'+uiText('bag.r289.2','背包／待補領／倉庫排序')+'</label><select id="bagSort"><option value="default">'+uiText('bag.r289.3','原始順序')+'</option><option value="name">'+uiText('bag.r289.4','名稱')+'</option><option value="utility">'+localized('職業實用（不計強化）','Class utility (ignores enhancement)')+'</option><option value="enhance">'+uiText('bag.r289.5','強化等級')+'</option><option value="qty">'+uiText('bag.r289.6','數量')+'</option><option value="quality">'+uiText('bag.r289.7','品質')+'</option><option value="recommend">'+uiText('bag.r289.8','職業推薦')+'</option><option value="current">'+uiText('bag.r289.9','當前評分')+'</option><option value="potential">'+uiText('bag.r289.10','潛力評分')+'</option></select></div></section><section class="inv-section"><h4>'+uiText('bag.r289.11','批量出售／分解')+'</h4><p>'+uiText('bag.r289.12','不必逐件操作：先篩選，再一鍵出售或分解安全裝備。')+'</p><div class="inv-tools"><label>'+uiText('bag.r289.7','品質')+' <select id="bagQuality"><option value="all">'+uiText('bag.r289.13','全部')+'</option><option value="common">'+uiText('bag.r289.14','普通')+'</option><option value="uncommon">'+uiText('bag.r289.15','優良')+'</option><option value="rare">'+uiText('bag.r289.16','稀有')+'</option><option value="epic">'+uiText('bag.r289.17','史詩')+'</option><option value="legendary">'+uiText('bag.r289.18','傳說')+'</option><option value="divine">'+uiText('r393.divine','神聖')+'</option><option value="relic">'+localized('聖物','Relic')+'</option></select></label><label>'+uiText('bag.r289.19','潛力評分低於')+' <input id="bagMaxScore" type="number" min="0" step="any" placeholder="'+uiText('bag.r289.20','不限')+'"></label></div>'+materialSaleRows()+scoreSalePanel('inventory')+'<div class="batch-panel"><strong>'+uiText('bag.r289.21','篩選結果 · 一鍵安全整理')+'</strong><div class="batch-grid"><button data-batch="sell">'+uiText('bag.r289.22','出售低潛力裝備')+'</button><button data-batch="dismantle">'+uiText('bag.r289.23','分解低潛力裝備')+'</button></div></div><button id="sourceLookup">'+uiText('bag.r289.24','物品來源與配方查詢')+'</button><div class="batch-panel"><strong>'+uiText('bag.r289.25','勾選管理（僅搜尋結果）')+'</strong><p>'+uiText('bag.r289.41','依潛力評分篩選；勾選後確認處理。')+'</p><div class="batch-grid"><button data-selected="sell">'+uiText('bag.r289.26','出售勾選')+'</button><button data-selected="dismantle">'+uiText('bag.r289.27','分解勾選')+'</button><button data-selected="locked">'+uiText('bag.r289.28','鎖定勾選')+'</button><button data-selected="favorite">'+uiText('bag.r289.29','收藏勾選')+'</button><button id="clearSelected">'+uiText('bag.r289.33','清除勾選')+'</button></div><p id="selectionSummary">'+selectionSummary()+'</p></div><p id="bagFeedback" role="status"></p></section><section class="inv-section"><h4>'+uiText('bag.r289.34','背包物品')+'</h4><div id="bagRows">'+bagRows()+'</div></section>'+potionRows()+'<section class="inv-section"><h4>'+uiText('bag.r289.35','智慧換裝')+'</h4><div class="inv-tools"><button id="setPlanOpen">套裝搭配試算</button><label for="smartEquipStrategy">'+escapeLog(uiText('smart96.strategy','換裝策略'))+'</label><select id="smartEquipStrategy">'+[["balanced","均衡型"],["damage","輸出型"],["survival","防禦型"],["critical","爆擊型"],["speed","攻速型"],["element","元素型"],["sustain","續航型"]].map(([v,n])=>'<option value="'+v+'" '+(smartEquipStrategy()===v?"selected":"")+'>'+n+'</option>').join("")+'</select><button id="smartEquipNow">'+escapeLog(uiText('smart96.recommend','一鍵推薦換裝'))+'</button><label><input type="checkbox" id="smartAutoEquip" '+(state.smartAutoEquip===true?'checked':'')+'> '+escapeLog(uiText('smart96.enable','啟用智慧換裝／保護'))+'</label><label for="smartEquipMode">'+escapeLog(uiText('smart96.mode','運作模式'))+'</label><select id="smartEquipMode">'+[['power',uiText('smart97.recommended','戰力優先（推薦）')],['potential',uiText('smart96.potential','潛力優先')],['protect',uiText('smart96.protect','僅保護')]].map(([v,n])=>'<option value="'+v+'" '+(smartEquipMode()===v?'selected':'')+'>'+escapeLog(n)+'</option>').join('')+'</select></div><small>'+escapeLog(smartEquipMode()==='power'?uiText('smart96.powerHelp','計入強化，策略評分提升才自動換裝；同時保護高潛力裝備。'):smartEquipMode()==='protect'?uiText('smart96.protectHelp','不自動換裝；保護高潛力裝備，手動推薦仍不計強化。'):uiText('smart96.potentialHelp','不計一般強化，依長期潛力自動換裝。'))+'</small><small>'+escapeLog(uiText('smart96.scope','推薦搜尋背包及待補領，保留鎖定／收藏裝備。'))+'</small><small>'+escapeLog(uiText('smart95.protection','啟用智慧自動換裝時，優先保留有換裝潛力的裝備；待補領期限及手動清理規則不變。'))+'</small></section>'+'<section class="inv-section inv-equipped">'+'<h4>'+uiText('bag.r289.36','目前裝備')+'</h4>'+slots.map(sl=>{let e=hEquipment(sl);return '<div class="itemrow"><span>'+sl+'：'+(e?itemInfo(e):'空')+'</span>'+(e?shareGearButton(e)+'<button data-unequip="'+sl+'">卸下</button>':'')+'</div>'}).join('')+'</section>'+'<section class="inv-section">'+pendingRows()+'</section><section class="inv-section">'+sharedWarehouseRows()+warehouseRows()+'</section>'+'</div>'}
else if(tab==='skills'){let c=DATA.classes.find(x=>x.id===state.hero.classId),h=state.hero;html='<div class="growth-workspace"><div class="growth-wide growth-shared">'+'<div class="notice">'+localized('可用成長點：','Shared growth points: ')+growthPoints()+localized('（每五級取得一點，輪迴額外取得）',' (one per five levels, plus rebirth points)')+'</div>'+'</div><section class="growth-card">'+'<h4 id="overviewSkillAnchor">'+localized('可用技能','Available skills')+'</h4>'+availableSkillChoices(c,h).map(id=>{let sk=effectiveSkill(id),r=(h.skillLevels||{})[id]||1;return '<div class="itemrow"><div><b>'+sk.icon+' '+skillDisplayName(id)+' Lv.'+r+'</b><small>MP '+sk.cost+' · 冷卻 '+sk.cd+' 秒'+(sk.power?' · 傷害倍率 '+sk.power.toFixed(2):'')+(sk.heal?' · 基礎恢復 '+Math.round(sk.heal*100)+'%':'')+'</small><small>'+skillDescription(id)+'</small></div><button data-cast="'+id+'" '+(!skillOrder().includes(id)?'disabled':'')+'>'+localized('施放','Cast')+'</button><button data-upskill="'+id+'" '+(r>=5||!growthPoints()?'disabled':'')+'>'+localized('升級','Upgrade')+'</button></div>'}).join('')+'</section><section class="growth-card">'+'<h4 id="overviewTalentAnchor">'+localized('永久天賦','Permanent talents')+'</h4>'+Object.keys(talentDefs).map(k=>'<div class="itemrow"><div><b>'+talentDefs[k][0]+' Lv.'+talentRank(k)+'</b><small>'+talentDefs[k][1]+'</small></div><button data-talent="'+k+'" '+(talentRank(k)>=5||!growthPoints()?'disabled':'')+'>'+localized('投入','Invest')+'</button></div>').join('')+'</section><section class="growth-card">'+'<div class="batch-panel service-actions">'+serviceButton("skill","重置技能")+serviceButton("talent","重置天賦")+'</div>'+presetPanel()+'</section><section class="growth-card">'+'<h4>'+localized('職業進階','Class advancement')+'</h4>'+DATA.classes.filter(x=>x.parent===c.id).map(x=>'<div class="itemrow"><span>'+escapeLog(classDisplayName(x))+' · '+escapeLog(uiText('class.ui.advancementRequirements','Lv.20／首領 3 次／脫離戰鬥'))+'</span><button data-advance="'+x.id+'" '+(!classEligible(x.id)?'disabled':'')+'>'+localized('轉職','Advance')+'</button></div>').join('')+classChangePanel()+'</section></div>'}
else if(tab==='quests'){html=questPanel()}
else if(tab==='trade'){html=tradePanel()+'<div class="notice">交易準備：請先建立身分、備份紀錄並檢查裝備資格。尚未開放實際轉移。</div>'}
else if(tab==='collection'){
 let c=collectionCatalogue(state),metrics=[[localized('裝備圖鑑','Gear catalogue'),c.done+'/'+c.total],[localized('已探索地圖','Areas explored'),state.stats.explored.length+'/'+maps.length],[localized('擊敗首領','Boss victories'),state.stats.bosses],[localized('地城完成','Dungeon clears'),state.stats.dungeons]];
 html='<div class="workspace-metrics">'+metrics.map(x=>'<div><small>'+x[0]+'</small><b>'+x[1]+'</b></div>').join('')+'</div>'+visualProgress(metrics[0][0],c.done,c.total)+visualProgress(metrics[1][0],state.stats.explored.length,maps.length)+workspaceSectionPanel('collection',[
 ['catalogue',localized('裝備收藏','Gear collection'),'<p class="muted">'+localized('歷史裝備登記：','Historical gear entries: ')+Object.keys(state.registry).length+'</p>'+collectionCataloguePanel(c)],
 ['exploration',localized('探索進度','Exploration'),'<div class="workspace-card-grid">'+maps.map(m=>'<section class="workspace-card exploration-detail">'+explorationRows(m)+'</section>').join('')+'</div>'],
 ['milestones',localized('長期成就','Milestones'),'<div class="service-actions"><button id="finaleCollectionOpen">'+localized('終局徽章與回顧','Endgame badges and review')+'</button></div>'+lifetimeMilestonePanel()],
 ['titles',localized('稱號與榮譽','Titles and honors'),titlePanel()+achievementHonorPanel()+honorPanel()]
 ]);
}
else if(tab==='journal'){
 html=workspaceSectionPanel('journal',[
 ['personal',localized('個人紀錄','Personal records'),'<div class="service-actions"><button id="journalEventsOpen">'+localized('遠征活動','Expeditions')+'</button><button id="journalSparringOpen">'+localized('強敵切磋','Sparring')+'</button></div>'+personalOverview()+worldRecordRows()],
 ['history',localized('近期遠征','Recent adventures'),'<h4>近期遠征紀錄</h4>'+state.history.slice(0,15).map(x=>'<div class="itemrow"><span>'+escapeLog(x.msg)+'</span><small>'+new Date(x.t).toLocaleString()+'</small></div>').join('')],
 ['important',localized('重要事件','Important events'),'<details class="info-section" open><summary>重要挑戰與掉落（最近 100 筆）</summary>'+ (state.importantCombat||[]).map(e=>'<div class="itemrow"><span>'+escapeLog(new Date(e.t).toLocaleString())+' · '+escapeLog(e.msg)+'</span></div>').join('')+'</details>'],
 ['combat',localized('戰鬥事件','Combat log'),'<h4>戰鬥事件（最近 100 筆／最多保存 1000 筆）</h4><button id="refreshEvents">更新紀錄</button><button id="exportEvents">匯出戰鬥事件 JSON</button>'+ (state.combatEvents||[]).slice(0,100).map(e=>'<div class="itemrow"><div><small>'+escapeLog(new Date(e.t).toLocaleString())+' · '+escapeLog(e.map)+' · 回合 '+escapeLog(e.round)+' · '+escapeLog(e.enemy||'—')+'</small><span>'+escapeLog(e.msg)+'</span></div></div>').join('')],
 ['registry',localized('裝備來源','Gear origins'),'<h4>裝備來源登記簿</h4>'+Object.keys(state.registry).slice(-8).reverse().map(k=>{let r=state.registry[k];return '<div class="itemrow"><div>'+itemLabel(r,registryItemName(r))+'<small>'+escapeLog(r.uid)+' · '+escapeLog((r.origin||{}).map||'')+' · '+escapeLog((r.origin||{}).source||'')+'</small></div><span class="tag">'+escapeLog(r.status)+'</span></div>'}).join('')]
 ]);
}
else {html='<h4>裝備來源登記簿</h4>'+Object.keys(state.registry).slice(-8).reverse().map(k=>{let r=state.registry[k];return '<div class="itemrow"><div>'+itemLabel(r,registryItemName(r))+'<small>'+escapeLog(r.uid)+' · '+escapeLog((r.origin||{}).map||'')+' · '+escapeLog((r.origin||{}).source||'')+'</small></div><span class="tag">'+escapeLog(r.status)+'</span></div>'}).join('')+'<h4>近期遠征紀錄</h4>'+state.history.slice(0,15).map(x=>'<div class="itemrow"><span>'+escapeLog(x.msg)+'</span><small>'+new Date(x.t).toLocaleString()+'</small></div>').join('')}
$('detailContent').innerHTML=html;if(tab==='character')paintCharacterPortrait();detail._questHTML=tab==='quests'?html:null;wireDetail();wireWorkspaceSections(detail,tab);if($('journalEventsOpen'))$('journalEventsOpen').onclick=openEvents;if($('journalSparringOpen'))$('journalSparringOpen').onclick=openSparring;detail.scrollTop=oldTop;restoreGrowthFocus(detail,focusKey,oldTop);if($('refreshEvents'))$('refreshEvents').onclick=()=>renderTab('journal');if($('exportEvents'))$('exportEvents').onclick=()=>{let url=URL.createObjectURL(new Blob([JSON.stringify(state.combatEvents||[],null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='ember-combat-events.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}}
function wireDetail(){wirePendingItemActions();wirePendingItemsFold();if($('expeditionJournalOpen'))$('expeditionJournalOpen').onclick=()=>openExpeditionJournal();if($('rareRecycleOpen'))$('rareRecycleOpen').onclick=openRareRecycle;wireAutoStat();if($('finaleCollectionOpen'))$('finaleCollectionOpen').onclick=()=>openFinale();if($('gearLoadoutsOpen'))$('gearLoadoutsOpen').onclick=()=>openGearLoadouts();if($('weeklyExpeditionOpen'))$('weeklyExpeditionOpen').onclick=()=>openWeeklyExpedition();document.querySelectorAll("[data-pendingpotential]").forEach(b=>{let k=b.dataset.pendingpotential,f=$("pending-potential-"+k);f.oninput=()=>pendingPotentialInputs[k]=f.value;b.onclick=()=>{let raw=f.value.trim();if(!raw||!validScoreLimit(Number(raw))){bagFeedback("請輸入有效潛力門檻。");return}let n=pendingPotentialAction(k,Number(raw));renderAll();renderTab("inventory");bagFeedback(n?"已處理 "+n+" 件裝備。":"未處理：空間不足、無符合裝備、戰鬥中或儲存失敗。")}});if($("honorBackup"))$("honorBackup").onclick=exportTradeBackup;if($("honorRestore"))$("honorRestore").onclick=()=>$("honorBackupFile").click();if($("honorBackupFile"))$("honorBackupFile").onchange=e=>{let f=e.target.files[0];e.target.value="";if(f)importTradeBackup(f,"collection")};if($("honorApply"))$("honorApply").onclick=()=>{try{let value="【紀念稱號申請】\n交易識別碼："+tradeIdentity()+"\n申請稱號：\n貢獻說明：";showModal("紀念稱號申請",'<textarea id="honorText" readonly rows="5" style="width:100%"></textarea><button id="honorCopy">複製文字</button><p id="honorResult" role="status"></p>');bindShareCopy("honorText","honorResult","honorCopy",value)}catch(e){alert(tradeMessage("交易身分異常"))}};document.querySelectorAll("[data-honor]").forEach(b=>b.onclick=()=>{if(selectHonor(b.dataset.honor)){renderAll();renderTab("collection")}});wireTradeGifts();document.querySelectorAll("[data-trade-listing]").forEach(b=>b.onclick=()=>openTradeListing(b.dataset.tradeListing));wireServices();wirePotionBulk();if($("smartEquipStrategy"))$("smartEquipStrategy").onchange=()=>{let previous=state.smartEquipStrategy;state.smartEquipStrategy=smartEquipStrategy($("smartEquipStrategy").value);if(!saveGame(false))state.smartEquipStrategy=previous;renderTab("inventory")};if($("smartAutoEquip"))$("smartAutoEquip").onchange=()=>{let previous=state.smartAutoEquip;state.smartAutoEquip=$("smartAutoEquip").checked;if(!saveGame(false))state.smartAutoEquip=previous;renderTab("inventory")};if($("smartEquipMode"))$("smartEquipMode").onchange=()=>{let previous=state.smartEquipMode;state.smartEquipMode=smartEquipMode($("smartEquipMode").value);if(!saveGame(false)){if(previous===undefined)delete state.smartEquipMode;else state.smartEquipMode=previous;}renderTab("inventory")};if($("smartEquipNow"))$("smartEquipNow").onclick=()=>{if(combatLocked()){alert(uiText('smart96.leave','請先離開戰鬥再換裝。'));return}let p=smartEquipPlan();if(!p.moves.length){alert(uiText('smart96.none','背包及待補領區沒有可提升評分的裝備。'));return}if(confirm(combatMessage('smart96.confirm','推薦換裝：{items}；策略評分提升 {gain}。確認換裝？',{items:p.moves.map(m=>itemName(m.e)).join('、'),gain:p.gain.toFixed(1)}))){commitSmartEquip(false,p);renderAll();renderTab("inventory")}};if($("setPlanOpen"))$("setPlanOpen").onclick=()=>showModal("套裝搭配試算",setPlanPanel().replace("<details>","<details open>"));if($("characterShare"))$("characterShare").onclick=openCharacterShare;document.querySelectorAll("[data-sharegear]").forEach(b=>b.onclick=()=>openGearShare(b.dataset.sharegear));if($("tradeRecipientCheck"))$("tradeRecipientCheck").onclick=()=>{$("tradeRecipientResult").textContent=tradeMessage(tradeRecipientStatus($("tradeRecipient").value,localStorage.getItem(TRADE_ID_KEY)))};if($("tradeCreate"))$("tradeCreate").onclick=()=>{try{tradeIdentity();renderTab("trade")}catch(e){alert(tradeMessage("交易身分異常"))}};if($("tradeExport"))$("tradeExport").onclick=exportTradeBackup;if($("tradeImport"))$("tradeImport").onchange=()=>importTradeBackup($("tradeImport").files[0]);if($("tradeEligibleOnly"))$("tradeEligibleOnly").onchange=()=>{tradeEligibleOnly=$("tradeEligibleOnly").checked;tradePage=0;renderTab("trade")};if($("tradePrev"))$("tradePrev").onclick=()=>{tradePage--;renderTab("trade")};if($("tradeNext"))$("tradeNext").onclick=()=>{tradePage++;renderTab("trade")};if($("tradeRefresh"))$("tradeRefresh").onclick=()=>renderTab("trade");document.querySelectorAll("[data-pendingaction]").forEach(b=>b.onclick=()=>pendingAction(b.dataset.pendingaction));document.querySelectorAll("[data-vaultwithdraw]").forEach(b=>b.onclick=()=>{let n=commitVaultWithdraw(b.dataset.vaultwithdraw);if(n){renderAll();renderTab("inventory");bagFeedback("已從材料保管箱領取 "+n+" 件。")}else bagFeedback("背包沒有足夠空間，或保管箱沒有可領取材料。")});document.querySelectorAll("[data-title]").forEach(b=>b.onclick=()=>{if(selectTitle(b.dataset.title)){saveGame(false);renderAll();renderTab("collection")}});syncSafety();wirePresets();wireBag();document.querySelectorAll("[data-batch]").forEach(b=>b.onclick=()=>disposeGearBatch(quickGearEntries().map(e=>e.uid),b.dataset.batch));for(let k of ["deposit","withdraw","sell","dismantle"])document.querySelectorAll("[data-"+k+"]").forEach(b=>b.onclick=()=>k==="deposit"||k==="withdraw"?transferItem(b.dataset[k],k==="withdraw",(()=>{let f=Array.from(document.querySelectorAll("[data-transfer-qty]")).find(x=>x.dataset.transferQty===b.dataset[k]);return f?Number(f.value):undefined})()):disposeGear(b.dataset[k],k));document.querySelectorAll("[data-upskill]").forEach(b=>b.onclick=()=>upgradeGrowth("skill",b.dataset.upskill));document.querySelectorAll("[data-talent]").forEach(b=>b.onclick=()=>upgradeGrowth("talent",b.dataset.talent));document.querySelectorAll("[data-advance]").forEach(b=>b.onclick=()=>advanceClass(b.dataset.advance));document.querySelectorAll("[data-classchange]").forEach(b=>b.onclick=()=>{if(confirm("消耗 50,000 金幣轉換職業？屬性及技能點返還。")){if(changeProfession(b.dataset.classchange)){renderAll();renderTab("skills");addLog("職業轉換完成。","good")}else addLog("職業轉換失敗，請確認條件及存檔。","bad")}});let amountSelect=$('statAmount'),custom=$('statCustom');if(amountSelect&&custom){amountSelect.value=statAmount;custom.hidden=statAmount!=='custom';custom.value=String(customStatAmount);amountSelect.onchange=()=>{statAmount=amountSelect.value;custom.hidden=statAmount!=='custom'};custom.oninput=()=>{customStatAmount=custom.value}}document.querySelectorAll('[data-stat]').forEach(b=>b.onclick=()=>{let amount=statAmount==='custom'?customStatAmount:statAmount;if(amount==='all'&&!confirm('將全部剩餘 '+state.hero.freePoints+' 點分配至此屬性？'))return;let n=allocateStat(b.dataset.stat,amount);if(n){saveGame(false);renderAll();renderTab('character')}else addLog('請輸入有效的正整數配點數量。','bad')});document.querySelectorAll('[data-equip]').forEach(b=>b.onclick=()=>equip(Number(b.dataset.equip)));document.querySelectorAll('[data-unequip]').forEach(b=>b.onclick=()=>unequip(b.dataset.unequip));document.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>useItem(Number(b.dataset.use)));document.querySelectorAll('[data-cast]').forEach(b=>b.onclick=()=>useSkill(b.dataset.cast));document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>action(b.dataset.action))}
const gearLoadoutCount=3;
const gearLoadoutSlots=new Set(Object.values(DATA.items).map(item=>item.slot).filter(Boolean));
function validGearLoadout(profile){
 if(!profile||!validHeroName(profile.name)||!profile.slots||typeof profile.slots!=='object'||Array.isArray(profile.slots))return false;
 const entries=Object.entries(profile.slots),uids=entries.map(([,id])=>id);
 return new Set(uids).size===uids.length&&entries.every(([slot,id])=>gearLoadoutSlots.has(slot)&&typeof id==='string'&&id.length>0);
}
function gearLoadoutIndex(index){return Number.isInteger(index)&&index>=0&&index<gearLoadoutCount;}
function saveGearLoadout(index,name){
 if(!state||!mainWritable||!gearLoadoutIndex(index)||!validHeroName(name)||combatLocked()||state.bossRoom||checkExternalSave())return false;
 const profile={name:name.trim(),slots:Object.fromEntries(Object.entries(state.equipment).map(([slot,item])=>[slot,item.uid]))};
 if(!validGearLoadout(profile))return false;
 const before=JSON.parse(JSON.stringify(state));
 const profiles=state.gearLoadouts?.slice()||Array(gearLoadoutCount).fill(null);
 profiles[index]=profile;
 state.gearLoadouts=profiles;
 if(saveGame(false,'保存裝備配置'))return true;
 restoreStateSnapshot(before);
 return false;
}
function gearLoadoutPlan(profile){
 if(!validGearLoadout(profile))return {error:'配置資料不完整。'};
 let outgoing;
 try{outgoing=new Set(readTradeLedger().outgoing);}catch(e){return {error:'交易紀錄無法讀取。'};}
 const equipped=Object.values(state.equipment);
 const owned=new Map([...state.inventory,...equipped].map(item=>[item.uid,item]));
 const selected=new Set(),equipment={};
 for(const [slot,uid] of Object.entries(profile.slots)){
  const item=owned.get(uid);
  if(!item||outgoing.has(uid)||DATA.items[item.item]?.slot!==slot||item.qty!==1)return {error:'「'+slot+'」的裝備不在背包或穿戴欄。'};
  const failure=gearWearFailure(item);
  if(failure)return {error:itemName(item)+'：'+failure};
  selected.add(uid);
  equipment[slot]=item;
 }
 const inventory=[...state.inventory.filter(item=>!selected.has(item.uid)),...equipped.filter(item=>!selected.has(item.uid))];
 if(inventory.length>bagCapacity()&&inventory.length>state.inventory.length)return {error:'背包空間不足以收回原裝備。'};
 return {equipment,inventory};
}
function applyGearLoadout(index){
 if(!state||!mainWritable||!gearLoadoutIndex(index)||combatLocked()||state.bossRoom||checkExternalSave())return false;
 const plan=gearLoadoutPlan(state.gearLoadouts?.[index]);
 if(plan.error)return false;
 const changed=Object.keys({...state.equipment,...plan.equipment}).some(slot=>state.equipment[slot]?.uid!==plan.equipment[slot]?.uid);
 if(!changed)return true;
 const before=JSON.parse(JSON.stringify(state));
 state.equipment=plan.equipment;
 state.inventory=plan.inventory;
 recalc();
 if(saveGame(false,'切換裝備配置'))return true;
 restoreStateSnapshot(before);
 return false;
}
function openGearLoadouts(message=''){
 const worn=playerStats(),blocked=combatLocked()||state.bossRoom;
 const comparisons=[['物攻','atk'],['魔攻','magic'],['防禦','def'],['生命','maxHp']];
 const cards=Array.from({length:gearLoadoutCount},(_,index)=>{
  const profile=state.gearLoadouts?.[index];
  const plan=profile?gearLoadoutPlan(profile):null;
  const view=plan&&!plan.error?playerStats(plan.equipment):null;
  const stats=view?comparisons.map(([label,key])=>label+' '+worn[key]+(worn[key]!==view[key]?' → '+view[key]:'')).join(' · '):'';
  const names=view?Object.values(plan.equipment).map(item=>escapeLog(itemName(item))).join('、'):'';
  return '<section class="batch-panel"><label for="gearLoadoutName-'+index+'">配置 '+(index+1)+'</label>'+
   '<input id="gearLoadoutName-'+index+'" value="'+escapeLog(profile?.name||'配置 '+(index+1))+'" maxlength="32">'+
   (profile?'<p>'+ (plan.error?escapeLog(plan.error):names||'沒有設定穿戴裝備')+'</p>':'')+
   (stats?'<p>'+stats+'</p>':'')+
   '<div class="service-actions"><button data-save-gear-loadout="'+index+'" '+(blocked?'disabled':'')+'>'+(profile?'覆寫為目前穿戴':'保存目前穿戴')+'</button>'+
   '<button data-apply-gear-loadout="'+index+'" '+(blocked||!view?'disabled':'')+'>套用配置</button></div></section>';
 }).join('');
 showModal('裝備配置','<p>保存整套穿戴；空欄會卸下原裝備。套用時從背包和穿戴欄取用。若開啟智慧自動換裝，狩獵中仍可能替換裝備。</p>'+cards+
  '<p role="status">'+escapeLog(message)+'</p>',true);
 document.querySelectorAll('[data-save-gear-loadout]').forEach(button=>button.onclick=()=>{
  const index=Number(button.dataset.saveGearLoadout);
  if(state.gearLoadouts?.[index]&&!confirm('覆寫已保存的配置？'))return;
  const saved=saveGearLoadout(index,$('gearLoadoutName-'+index).value);
  openGearLoadouts(saved?'已保存目前穿戴。':'未保存，請確認名稱、戰鬥及存檔狀態。');
 });
 document.querySelectorAll('[data-apply-gear-loadout]').forEach(button=>button.onclick=()=>{
  const applied=applyGearLoadout(Number(button.dataset.applyGearLoadout));
  if(applied){renderAll();renderTab('inventory');}
  openGearLoadouts(applied?'已套用配置。':'未套用，請確認裝備、戰鬥及存檔狀態。');
 });
}
function commitEquipmentChange(change){const snapshot=JSON.parse(JSON.stringify(state));try{change();recalc();if(saveGame(false))return true}catch(e){}restoreStateSnapshot(snapshot);addLog(localized('存檔失敗，裝備未變更。','Save failed; equipment unchanged.'),'bad');return false}
function equip(index){let e=state.inventory[index];if(!e)return false;let it=DATA.items[e.item];if(!it||!it.slot)return false;let failure=gearWearFailure(e);if(failure){addLog(failure,"bad");return false}let old=state.equipment[it.slot];if(!commitEquipmentChange(()=>{usageAdd("equip");state.equipment[it.slot]=e;state.inventory.splice(index,1);if(old)state.inventory.push(old)}))return false;addLog('已裝備 '+itemName(e)+'。','good');renderAll();renderTab('inventory');return true}
function unequip(slot){let e=state.equipment[slot];if(!e)return false;if(state.inventory.length>=bagCapacity()){addLog("背包已滿，無法卸下。","bad");return false}if(!commitEquipmentChange(()=>{usageAdd("unequip");state.inventory.push(e);delete state.equipment[slot]}))return false;renderAll();renderTab('inventory');return true}

function potionBreakdown(id,h){let total=potionAmount(id,h),base=id==='healthPotion'?80:id==='manaPotion'?50:35,max=id==='manaPotion'?h.maxMp:h.maxHp;return '單瓶恢復 '+total+' 點'+(id==='herb'?'':'（固定 '+base+' ＋ 最大'+(id==='manaPotion'?'魔力':'生命')+' '+max+' × 10%，加成 '+(total-base)+'，小數捨去）')+' · 實際恢復不超過缺少量'}
function potionAmount(id,h){return id==='healthPotion'?80+Math.floor(h.maxHp*.1):id==='manaPotion'?50+Math.floor(h.maxMp*.1):id==='herb'?35:0}
function useItem(index,silent){let e=state.inventory[index],it=e&&DATA.items[e.item],h=state.hero;if(!it||e.qty<=0||silent&&!usablePotion(e,e.item))return false;let hp=e.item==='healthPotion'||e.item==='herb',mp=e.item==='manaPotion';if(!hp&&!mp)return false;if(now()-lastPotion<3000){if(!silent)addLog('藥水冷卻中。','bad');return false}let key=hp?'hp':'mp',max=hp?h.maxHp:h.maxMp,before=h[key];if(before>=max)return false;h[key]=clamp(before+potionAmount(e.item,h),0,max);lastPotion=now();usageAdd("potion");if(silent)usageAdd("autoPotion");huntMetric('potions');if(expedition?.flow)expedition.flow.supply+=it.price||0;e.qty--;if(e.qty<=0)state.inventory.splice(index,1);addLog('使用 '+it.name+'，恢復 '+(h[key]-before)+' 點'+(hp?'生命':'魔力')+'，目前 '+h[key]+'/'+max+'。','good');renderAll();refreshInventory();saveGame(false);return true}

function combatLocked(){return !!(dungeon||expedition||auto||(target&&(target.boss||target.turn>0||target.hp<target.maxHp)))}
function syncSafety(){document.querySelectorAll('[data-action^="regionalBoss:"]').forEach(b=>{b.disabled=!regionalChallengeReady(maps.find(m=>m.id===b.dataset.action.slice(13)))});document.querySelectorAll('[data-action="rest"]').forEach(b=>{b.disabled=combatLocked();b.title=b.disabled?"戰鬥或追擊中不可休息":"恢復生命與魔力"});}

const chaosRecipes={sanctumBlessing:{out:"blessingJewel",qty:5,materials:{sanctumShard:100,sanctumCore:10},gold:150000,level:120},sanctumSoul:{out:"soulJewel",qty:5,materials:{sanctumShard:120,sanctumCore:15},gold:200000,level:120},sanctumRefine:{out:"elementScroll",materials:{sanctumShard:30,sanctumCore:5},gold:30000,level:120},expeditionScroll:{out:"elementScroll",materials:{voidEssence:60,celestialRune:12,sunstone:40,chaosCrystal:5},gold:12000,level:60},expeditionSeal:{out:"kalimaSeal",materials:{ancientSeal:30,desertRelic:12,soulShard:40,chaosCrystal:3},gold:8000,level:50},forestHealth:{out:"healthPotion",qty:2,materials:{moonHerb:2},gold:4,level:8},forestMana:{out:"manaPotion",qty:2,materials:{livingBark:1},gold:4,level:8},emberLife:{out:"lifeJewel",materials:{bossEmber:2,chaosCrystal:1},gold:500,level:25},lateSoul:{out:'soulJewel',materials:{voidEssence:10,celestialRune:2,chaosCrystal:1},gold:1000,level:40},lateLife:{out:'lifeJewel',materials:{sunstone:10,desertRelic:2,chaosCrystal:1},gold:1500,level:50},frostForge:{out:'frostBlade',materials:{frozenCore:3,iceCrystal:6,chaosCrystal:1},gold:900,level:20},graveForge:{out:'graveScepter',materials:{ancientSeal:3,soulShard:6,chaosCrystal:1},gold:1400,level:30},starForge:{out:'starSpear',materials:{celestialRune:3,voidEssence:6,chaosCrystal:2},gold:3200,level:40},sunForge:{out:'sunCrescent',materials:{desertRelic:3,sunstone:6,chaosCrystal:2},gold:5200,level:50},blessing:{out:'blessingJewel',materials:{ironOre:12,chaosCrystal:1},gold:300,level:15},soul:{out:'soulJewel',materials:{iceCrystal:8,chaosCrystal:2},gold:650,level:25},life:{out:'lifeJewel',materials:{soulShard:8,chaosCrystal:2},gold:650,level:25},blade:{out:'chaosBlade',materials:{chaosCrystal:2,ironOre:3},gold:350,level:8},staff:{out:'chaosStaff',materials:{chaosCrystal:2,ironOre:3},gold:350,level:8},seal:{out:'trialSeal',materials:{chaosCrystal:1,ironOre:2},gold:100,level:8}};
function materialSources(id){let it=DATA.items[id];return [state.inventory,...(it&&!it.slot?[warehouse()]:[]),...(it&&it.type==='material'&&!it.slot?[materialVaultRows()]:[])]}
function availableMaterial(id){return materialSources(id).reduce((total,list)=>total+list.reduce((n,e)=>n+(e.item===id&&!e.locked&&!e.favorite?e.qty:0),0),0)}
function spendMaterial(id,n){if(!Number.isSafeInteger(n)||n<0||availableMaterial(id)<n)return false;const spent=n;for(let list of materialSources(id)){for(let i=list.length-1;i>=0&&n;i--){let e=list[i];if(e.item!==id||e.locked||e.favorite)continue;let k=Math.min(n,e.qty);e.qty-=k;n-=k;if(!e.qty)list.splice(i,1)}}if(spent)flowAdd(materialFlow().spent,id,spent);return true}
function materialCountText(id){let count=list=>list.reduce((n,e)=>n+(e.item===id&&!e.locked&&!e.favorite?e.qty:0),0),sources=materialSources(id);return availableMaterial(id)+'（背包 '+count(sources[0])+'／倉庫 '+(sources[1]?count(sources[1]):0)+'／保管箱 '+(sources[2]?count(sources[2]):0)+'）'}
function chaosBatchPreview(key,amount){let r=chaosRecipes[key];let n=Number(amount);if(!r||!Number.isSafeInteger(n)||n<1||n>100)return '請輸入 1–100 次';return '總計：金幣 '+(r.gold*n)+' · '+Object.keys(r.materials).map(id=>DATA.items[id].name+' ×'+(r.materials[id]*n)+'（可用 '+materialCountText(id)+'）').join('、')+' · 產出 '+DATA.items[r.out].name+' ×'+(n*(r.qty||1))+' · '+(chaosFailure(key)||'單次合成條件符合')}
function chaosFailure(key){if(!Object.prototype.hasOwnProperty.call(chaosRecipes,key))return localized('無效配方','Invalid recipe');let r=chaosRecipes[key],h=state.hero;if(combatLocked())return auto?localized('請停止自動狩獵並脫離戰鬥','Stop auto-hunting and leave combat'):expedition?localized('請先結束遠征活動','Finish the expedition first'):localized('仍在戰鬥中，請先脫離戰鬥','Leave combat first');let errors=[];if(h.level<r.level)errors.push(localized('等級不足：目前 ','Level too low: ')+h.level+localized('，需要 ','; required ')+r.level);if(h.gold<r.gold)errors.push(localized('金幣不足：缺 ','Missing gold: ')+(r.gold-h.gold));for(let [id,n] of Object.entries(r.materials)){let have=availableMaterial(id);if(have<n)errors.push(itemName({item:id})+localized(' 不足：可用 ',' shortage: available ')+have+'/'+n+localized('（鎖定、收藏及待補領不計）',' (excludes protected and pending items)'))}if(errors.length)return errors.join(localized('；','; '));let remaining={...r.materials},slots=state.inventory.length,room=0;for(let i=state.inventory.length-1;i>=0;i--){let e=state.inventory[i],qty=e.qty;if(!e.locked&&!e.favorite){let take=Math.min(qty,remaining[e.item]||0);remaining[e.item]=(remaining[e.item]||0)-take;qty-=take;if(!qty){slots--;continue}if(e.item===r.out&&!DATA.items[r.out].slot)room+=Math.max(0,stackLimit(r.out)-qty)}}if(Math.max(0,(r.qty||1)-room)>Math.max(0,bagCapacity()-slots)*(DATA.items[r.out].slot?1:stackLimit(r.out)))return localized('背包空間不足：扣除材料後仍無法容納產出（目前 ','Not enough bag space after spending materials (')+state.inventory.length+'/'+bagCapacity()+localized(' 格）',' slots)');return ''}
// P48: commit the entire completed batch once; no rewards or usage survive a failed write.
let lastChaosFailure='';
function craftChaos(key){return craftChaosBatch(key,1)===1}
function craftChaosBatch(key,amount){
 const n=Number(amount);lastChaosFailure='';
 if(!Object.prototype.hasOwnProperty.call(chaosRecipes,key)||!Number.isSafeInteger(n)||n<1||n>100){lastChaosFailure=localized('無效配方或數量。','Invalid recipe or quantity.');return 0;}
 if(!mainWritable||checkExternalSave()){lastChaosFailure=localized('存檔不可寫入，請備份並重新載入。','Save unavailable; back up and reload.');return 0;}
 const r=chaosRecipes[key],snapshot=JSON.parse(JSON.stringify(state));let done=0;
 const initialFailure=chaosFailure(key);if(initialFailure){lastChaosFailure=initialFailure;return 0;}
 try{
  for(;done<n;done++){
   const failure=chaosFailure(key);if(failure){lastChaosFailure=failure;break;}
   for(const [id,qty] of Object.entries(r.materials))if(!spendMaterial(id,qty))throw Error('material debit');
   goldChange(-r.gold,'craft');
   if(!giveItem(r.out,r.qty||1,{source:'混沌工坊',map:currentMap().name}))throw Error('craft delivery');
   usageAdd('chaos');usageAdd('recipe:'+key);usageAdd('chaosOutput',r.qty||1);usageAdd('chaosGold',r.gold);
  }
  if(done&&saveGame(false))return done;
 }catch(e){}
 restoreStateSnapshot(snapshot);lastChaosFailure=localized('合成未保存，已還原本批資源，請確認存檔後重試。','Craft not saved. Batch resources restored; check the save before retrying.');return 0;
}
function openChaos(message=''){showModal('混沌工坊','<p id="chaosResult" role="status" class="muted"'+(message?'':' hidden')+'>'+escapeLog(message)+'</p><details class="info-section"><summary>'+uiText('chaos.rules',localized('合成規則','Crafting rules'))+'</summary><p>'+escapeLog(uiText('chaos.intro',localized('精英與首領有機會掉落混沌結晶。合成成功率 100%，背包、倉庫與材料保管箱皆可使用，依序扣除；鎖定或收藏材料不會消耗。需脫離戰鬥，背包須有空間。','Elites and bosses may drop Chaos Crystals. Crafting success is 100%. Materials are taken from bag, warehouse and material vault in order; locked and favorite materials are excluded. Leave combat and ensure bag space.')))+'</p></details><div class="chaos-workspace">'+Object.keys(chaosRecipes).map(k=>{let r=chaosRecipes[k];let same=Object.keys(chaosRecipes).filter(other=>other!==k&&chaosRecipes[other].out===r.out);let tier=({expeditionScroll:uiText('chaos.expedition',localized('遠征材料兌換','Expedition material exchange')),expeditionSeal:uiText('chaos.expedition',localized('遠征材料兌換','Expedition material exchange')),forestHealth:uiText('chaos.forest',localized('森林補給配方','Forest supply recipe')),forestMana:uiText('chaos.forest',localized('森林補給配方','Forest supply recipe')),emberLife:uiText('chaos.boss',localized('首領材料替代配方','Boss material alternative')),lateSoul:uiText('chaos.advanced',localized('高階替代配方','Advanced alternative')),lateLife:uiText('chaos.advanced',localized('高階替代配方','Advanced alternative')),soul:uiText('chaos.basic',localized('基礎配方','Basic recipe')),life:uiText('chaos.basic',localized('基礎配方','Basic recipe')),blessing:uiText('chaos.basic',localized('基礎配方','Basic recipe'))})[k]||uiText('chaos.exclusive',localized('專屬配方','Exclusive recipe'));return '<div class="itemrow manage-row"><div class="manage-info">'+itemLabel({item:r.out})+'<small>每次產出 ×'+(r.qty||1)+'</small><small>'+tier+' · Lv.'+r.level+' · '+r.gold+' 金幣 · '+Object.keys(r.materials).map(id=>itemDisplayName(id)+' '+availableMaterial(id)+'/'+r.materials[id]).join('、')+'</small>'+(same.length?'<small class="muted">另有 '+same.map(other=>({emberLife:uiText('chaos.boss',localized('首領材料替代配方','Boss material alternative')),lateSoul:uiText('chaos.advanced',localized('高階替代配方','Advanced alternative')),lateLife:uiText('chaos.advanced',localized('高階替代配方','Advanced alternative')),soul:uiText('chaos.basic',localized('基礎配方','Basic recipe')),life:uiText('chaos.basic',localized('基礎配方','Basic recipe'))}[other]||uiText('chaos.other',localized('其他配方','Other recipe')))).join('、')+'；產出相同物品 ID，效果完全相同，請比較材料成本後選擇。</small>':'')+'</div><div class="quantity-actions"><label>數量 <input data-chaos-qty="'+k+'" type="number" min="1" max="100" step="1" inputmode="numeric" value="1"></label><small class="muted" data-chaos-preview="'+k+'">'+chaosBatchPreview(k,1)+'</small><button data-chaos="'+k+'">'+escapeLog(uiText('chaos.batch',localized('批量合成','Batch craft')))+'</button></div></div>'}).join('')+'</div><h4>'+escapeLog(uiText('chaos.trial',localized('血色試煉','Blood trial')))+'</h4><p>'+escapeLog(uiText('chaos.trialRule',localized('Lv.8 起，消耗一張入場券，召喚目前區域的強化首領（生命及攻擊 +25%）。擊敗後額外獲得混沌結晶及 200 金幣。離開或死亡不退券；重新載入會結束挑戰。','From Lv.8, spend one ticket to summon an enhanced regional boss (HP and attack +25%). Defeat it for extra Chaos Crystal and 200 gold. No ticket refund on leaving or death; reloading ends the challenge.')))+'</p><button id="trialEnter">挑戰守衛（持有 '+availableMaterial('trialSeal')+' 張）</button>',true);document.querySelectorAll('[data-chaos-qty]').forEach(input=>{input.oninput=()=>{let k=input.dataset.chaosQty,preview=document.querySelector('[data-chaos-preview="'+k+'"]');if(preview)preview.textContent=chaosBatchPreview(k,Number(input.value))};input.oninput()});document.querySelectorAll('[data-chaos]').forEach(b=>b.onclick=()=>{let k=b.dataset.chaos,n=Number(document.querySelector('[data-chaos-qty="'+k+'"]').value);if(!Number.isSafeInteger(n)||n<1||n>100){addLog(uiText('chaos.invalid',localized('合成數量須為 1–100。','Craft quantity must be 1–100.')),'bad');return}if(n>1&&!confirm('批量合成 '+n+' 次？材料與金幣會逐次扣除，條件不足時停止。'))return;let done=craftChaosBatch(k,n);let message=uiText('chaos.done',localized('合成完成 ','Crafted '))+done+'/'+n+(done<n?' · '+lastChaosFailure:'');if(done){addLog('批量合成完成：'+DATA.items[chaosRecipes[k].out].name+' ×'+(done*(chaosRecipes[k].qty||1))+'。','rare');renderAll();refreshInventory()}if(done<n)addLog(message,'bad');openChaos(message)});$('trialEnter').onclick=()=>{if(!canEnterTrial()){addLog(trialEntryFailure(),'bad');return}if(!confirm(uiText('chaos.trialConfirm',localized('消耗一張入場券挑戰強化首領？','Spend one ticket to challenge the enhanced boss?'))))return;spendMaterial('trialSeal',1);spawnMonster(true);target.trial=true;target.maxHp=target.hp=Math.round(target.maxHp*1.25);target.atk=Math.round(target.atk*1.25);closeModal();saveGame(false);renderAll()}}
function trialEntryFailure(){if(combatLocked())return '戰鬥中不可進入血色試煉，請先停止自動狩獵並脫離戰鬥。';if(state.hero.level<8)return '角色等級不足：需要 Lv.8。';if(availableMaterial('trialSeal')<1)return '缺少血色試煉入場券 ×1，可透過混沌工坊製作。';return ''}
function canEnterTrial(){return !trialEntryFailure()}

function action(a,fromGuide=false){if(!state||checkExternalSave())return;if(a==='quitActiveEvent'){if(expedition&&confirm('結束活動並返回營地？已取得戰利品保留。')){finishEvent(false);renderAll()}return;}if(a==="bossRoom"){openBossRoom();return}if(!fromGuide&&["huntPolicy","gems","legacy","rebirth","shop","forge"].includes(a)){let d=discoveryDefs.find(x=>x[2]===a);if(d){discoveryCount(state,d[0],"direct");saveGame(false)}}if(a.indexOf('regionalBoss:')===0){startRegionalChallenge(a.slice(13));return}if(a==='survivors'){if(!saveGame(false)){alert('存檔失敗，請先處理存檔問題。');return}window.open('survivors.html','_blank','noopener,noreferrer');return}if(a==='huntPolicy')openHuntPolicy();if(a==='progression')openProgression();if(a==='chaos')openChaos();if(a==='events')openEvents();if(a.indexOf("track:")===0){state.quests.tracked=a.slice(6);saveGame(false);renderAll();renderTab("quests");return}if(a==='companions')openCompanions();if(a==='legacy'){openCompanions();let el=$('legacyQty-power');focusFeatureAnchor(el,'center');}if(a==='hunt'){if(!auto)resumeKills=20;auto=true;addLog('自動狩獵開始：'+currentMap().name+' · '+(state.autoMap===true?'智慧選關':'固定地圖'),'good');renderAll()}if(a==='rest'){if(combatLocked()){addLog('戰鬥或追擊中不可休息。','bad');return}clearPlayerStatus();state.hero.hp=state.hero.maxHp;state.hero.mp=state.hero.maxMp;addLog('在營地休息後，生命與魔力完全恢復。','good');renderAll();saveGame(false)}if(a==='gems')openGems();if(a==='shop')openShop();if(a==='tokenShop')openTokenShop();if(a==='trialShop')openTrialShop();if(a==='materialExchange')openMaterialExchange();if(a==='forge')openForge();if(a==='jewelForge')openJewelForge();if(a==='dungeon')enterDungeon();if(a==='guild')openGuild();if(a==='rebirth')rebirth();if(a==='claimAllChallenges')claimAllChallenges();if(a==='claimQuest')claimExpedition('intro');if(a==='claimHunt')claimExpedition('hunt10');if(a.indexOf('quest:')===0)claimExpedition(a.slice(6))}
const tokenStock={chaosCrystal:8,blessingJewel:12,soulJewel:20,lifeJewel:24};
function tokenShopMax(id){if(!Object.prototype.hasOwnProperty.call(tokenStock,id)||!state||combatLocked())return 0;return Math.max(0,Math.min(7920,Math.floor(state.hero.tokens/tokenStock[id]),stackRoom(id)+Math.max(0,bagCapacity()-state.inventory.length)*stackLimit(id)))}
function redeemTokens(id,qty){if(!Number.isSafeInteger(qty)||qty<1||qty>tokenShopMax(id))return false;const snapshot=JSON.parse(JSON.stringify(state));if(!giveItem(id,qty,{source:'遠征徽記兌換',map:'營地'})){restoreStateSnapshot(snapshot);return false}state.hero.tokens-=tokenStock[id]*qty;usageAdd("tokenBuy",qty);if(!saveGame(false)){restoreStateSnapshot(snapshot);return false}return true}
function openTokenShop(){showModal('遠征徽記兌換',(combatLocked()?'<p class="notice">狩獵中可查看，離開戰鬥後即可兌換。</p>':'')+'<p>持有徽記：<b id="tokenBalance">'+state.hero.tokens+'</b> 枚 · 精英 +1，首領 +3。可兌換養成材料。</p>'+Object.keys(tokenStock).map(id=>'<div class="itemrow manage-row"><div class="manage-info">'+itemLabel({item:id})+'<small>'+itemDescription(id)+' · '+tokenStock[id]+' 枚／個</small></div><div class="quantity-actions"><input id="tokenQty-'+id+'" type="number" aria-label="兌換數量" min="1" max="7920" value="1" style="width:80px"><small id="tokenCost-'+id+'"></small><button data-token-buy="'+id+'">兌換</button></div></div>').join(''));function update(){ $('tokenBalance').textContent=state.hero.tokens;document.querySelectorAll('[data-token-buy]').forEach(b=>{let id=b.dataset.tokenBuy,n=Number($('tokenQty-'+id).value),max=tokenShopMax(id);b.disabled=!Number.isSafeInteger(n)||n<1||n>max;$('tokenCost-'+id).textContent='可換 '+max+' · '+(Number.isSafeInteger(n)&&n>0&&n<=7920?'需 '+n*tokenStock[id]+' 枚':'數量無效')})}document.querySelectorAll('[data-token-buy]').forEach(b=>{let id=b.dataset.tokenBuy;$('tokenQty-'+id).oninput=update;b.onclick=()=>{let n=Number($('tokenQty-'+id).value);if(redeemTokens(id,n)){addLog('兌換 '+DATA.items[id].name+' ×'+n+'。','good');refreshInventory();renderAll()}update()}});update()}
// R300: separate trial currency; locked/favorite stacks are excluded.
const trialStock={chaosCrystal:2,elementScroll:3,lifeJewel:2,goldenBox:4};
function trialShopMax(id){if(!state||combatLocked()||!Object.prototype.hasOwnProperty.call(trialStock,id))return 0;return Math.max(0,Math.min(7920,Math.floor(availableMaterial('survivorBadge')/trialStock[id]),stackRoom(id)+Math.max(0,bagCapacity()-state.inventory.length)*stackLimit(id)))}
function redeemTrial(id,qty){if(!Number.isSafeInteger(qty)||qty<1||qty>trialShopMax(id))return false;let before=JSON.stringify(state);if(!spendMaterial('survivorBadge',qty*trialStock[id]))return false;if(!giveItem(id,qty,{source:'試煉徽記兌換',map:'營地'})||!saveGame(false)){state=JSON.parse(before);return false}return true}
function openTrialShop(){showModal('試煉徽記兌換','<p>'+uiText('quality.r302.19',"可用試煉徽記：")+'<b id="trialBalance"></b>'+uiText('quality.r302.20'," 枚（背包及倉庫）")+'</p><p class="muted">'+uiText('quality.r302.21',"每日輪替挑戰取得；戰鬥中不可兌換。")+'</p>'+Object.keys(trialStock).map(id=>'<div class="itemrow manage-row"><div class="manage-info">'+itemLabel({item:id})+'<small>'+trialStock[id]+uiText('quality.r302.22',' 枚／個')+'</small></div><div class="quantity-actions"><input id="trialQty-'+id+'" type="number" aria-label="'+uiText('quality.r302.23',"兌換數量")+'" min="1" max="7920" value="1" style="width:80px"><small id="trialCost-'+id+'"></small><button data-trial-buy="'+id+'">'+uiText('quality.r302.24',"兌換")+'</button></div></div>').join(''));function update(){$('trialBalance').textContent=availableMaterial('survivorBadge');document.querySelectorAll('[data-trial-buy]').forEach(b=>{let id=b.dataset.trialBuy,n=Number($('trialQty-'+id).value),max=trialShopMax(id);b.disabled=!Number.isSafeInteger(n)||n<1||n>max;$('trialCost-'+id).textContent=uiText('quality.r302.25',"可換 ")+max+' · '+(Number.isSafeInteger(n)&&n>0&&n<=7920?uiText('quality.r302.26',"需 ")+n*trialStock[id]+uiText('quality.r302.27'," 枚"):uiText('quality.r302.28',"數量無效"))})}document.querySelectorAll('[data-trial-buy]').forEach(b=>{let id=b.dataset.trialBuy;$('trialQty-'+id).oninput=update;b.onclick=()=>{if(redeemTrial(id,Number($('trialQty-'+id).value))){addLog('試煉兌換：'+DATA.items[id].name,'good');refreshInventory();renderAll()}update()}});update()}
// R305: optional material and gold sink, no passive deductions.
const materialExchangeStock={sanctumShardLife:{target:"lifeJewel",item:"sanctumShard",qty:80,gold:150000},sanctumCoreSoul:{target:"soulJewel",item:"sanctumCore",qty:10,gold:200000},tideSoul:{target:"soulJewel",item:"tideShard",qty:20,gold:750000},tideScroll:{target:"elementScroll",item:"tideShard",qty:10,gold:250000},tideLife:{target:"lifeJewel",item:"tideCore",qty:5,gold:500000},chaosCrystal:{item:'ironOre',qty:100,gold:50000},elementScroll:{item:'iceCrystal',qty:100,gold:75000},lifeJewel:{item:'sunstone',qty:100,gold:50000},blessingJewel:{item:'livingBark',qty:50,gold:20000},soulJewel:{item:'frozenCore',qty:50,gold:35000},goldenBox:{item:'desertRelic',qty:50,gold:100000},kalimaSeal:{item:'ancientSeal',qty:50,gold:150000},trialSeal:{item:'soulShard',qty:50,gold:100000},voidScroll:{target:'elementScroll',item:'voidEssence',qty:50,gold:100000},celestialLife:{target:'lifeJewel',item:'celestialRune',qty:30,gold:125000},emberLife:{target:'lifeJewel',item:'bossEmber',qty:20,gold:150000}};
Object.assign(materialExchangeStock,{
 regionalLorencia:{region:'lorencia',level:60,target:'blessingJewel',item:'bossEmber',qty:12,gold:30000},
 regionalElfland:{region:'elfland',level:60,target:'lifeJewel',item:'livingBark',qty:80,gold:70000},
 regionalIce:{region:'ice',level:60,target:'blessingJewel',item:'frozenCore',qty:35,gold:35000},
 regionalDungeon:{region:'dungeon',level:80,target:'elementScroll',item:'ancientSeal',qty:40,gold:100000},
 regionalTower:{region:'tower',level:100,target:'soulJewel',item:'celestialRune',qty:40,gold:160000},
 regionalDesert:{region:'desert',level:100,target:'lifeJewel',item:'desertRelic',qty:35,gold:140000},
 regionalSanctum:{region:'sanctum',level:122,target:'elementScroll',item:'sanctumCore',qty:12,gold:190000}
});
Object.assign(materialExchangeStock,{
 finaleBlessing:{level:122,target:'blessingJewel',item:'tideShard',qty:15,gold:180000},
 finaleScroll:{level:122,target:'elementScroll',item:'tideCore',qty:3,gold:300000},
 finaleChaos:{level:122,target:'chaosCrystal',item:'sanctumShard',qty:100,gold:180000}
});
Object.assign(materialExchangeStock,{
 eliteTrial:{level:122,target:'trialSeal',item:'bossEmber',qty:60,gold:2000000},
 eliteLife:{level:122,target:'lifeJewel',item:'tideCore',qty:8,gold:3000000},
 eliteSoul:{level:122,target:'soulJewel',item:'sanctumCore',qty:20,gold:1500000}
});
// R523: optional late-game sinks for surplus early-region materials.
Object.assign(materialExchangeStock,{
 veteranOre:{level:122,target:'trialSeal',item:'ironOre',qty:500,gold:500000},
 veteranIce:{level:122,target:'soulJewel',item:'iceCrystal',qty:300,gold:350000},
 veteranShard:{level:122,target:'lifeJewel',item:'soulShard',qty:250,gold:500000},
 veteranVoid:{level:122,target:'elementScroll',item:'voidEssence',qty:150,gold:400000}
});
// R572: optional surplus sinks, using existing materials and rewards.
Object.assign(materialExchangeStock,{
 veteranHerb:{level:122,target:'trialSeal',item:'moonHerb',qty:500,gold:500000},
 veteranBark:{level:122,target:'lifeJewel',item:'livingBark',qty:400,gold:450000},
 bridgeBasalt:{region:'basaltMarch',level:100,target:'blessingJewel',item:'sunstone',qty:200,gold:180000},
 bridgeStorm:{region:'stormCauseway',level:100,target:'soulJewel',item:'voidEssence',qty:180,gold:300000},
 bridgeDusk:{region:'duskObservatory',level:110,target:'lifeJewel',item:'celestialRune',qty:120,gold:400000},
 bridgeOath:{region:'oathGate',level:122,target:'blessingJewel',item:'sanctumShard',qty:200,gold:300000}
});
// R579: optional mid-game jewel recipes; existing recipes and item IDs unchanged.
Object.assign(materialExchangeStock,{
 r579OreBlessing:{level:60,target:'blessingJewel',item:'ironOre',qty:100,gold:30000},
 r579HerbSoul:{level:60,target:'soulJewel',item:'moonHerb',qty:120,gold:60000},
 r579ShardLife:{level:80,target:'lifeJewel',item:'soulShard',qty:100,gold:80000},
 r579RuneSoul:{level:122,target:'soulJewel',item:'celestialRune',qty:100,gold:250000},
 r579SunLife:{level:122,target:'lifeJewel',item:'sunstone',qty:150,gold:250000}
});
// Room seals provide a slow, optional path to existing region-exclusive equipment.
for(const map of maps){for(const target of map.exclusiveGear||[]){materialExchangeStock['room_'+target]={region:map.id,level:100,target,item:DATA.ecologyRoom[map.id],qty:50,gold:roomSealGold(map)};}}
for(const [region,spec] of Object.entries(DATA.ecologyField).filter(([region])=>['basaltMarch','stormCauseway','duskObservatory','oathGate'].includes(region))){materialExchangeStock['sample_'+region]={region,level:100,target:spec[2],item:'fieldSample_'+region,qty:20,gold:50000};}
// P30: all field samples have an optional repeatable use; existing four recipes unchanged.
const earlySampleRewards={lorencia:'blessingJewel',elfland:'lifeJewel',ice:'soulJewel',dungeon:'chaosCrystal',tower:'soulJewel',desert:'lifeJewel',sanctum:'blessingJewel'};
for(const [region,target] of Object.entries(earlySampleRewards)){materialExchangeStock['sample_'+region]={region,level:100,target,item:'fieldSample_'+region,qty:20,gold:50000};}
// P31: activity seals retain their exclusive sources and gain an optional repeatable sink.
const activityRefinement={world:['世界首領','World boss','chaosCrystal'],endless:['無盡魔潮','Endless tide','soulJewel'],abyssExpedition:['深淵遠征','Abyss expedition','lifeJewel'],dungeon:['隨機地城','Random dungeon','blessingJewel'],kalima:['卡利瑪','Kalima','soulJewel'],arena:['惡魔廣場','Devil square','blessingJewel'],castle:['血色城堡','Blood castle','lifeJewel']};
for(const [activity,spec] of Object.entries(activityRefinement)){materialExchangeStock['activity_'+activity]={activity,level:100,target:spec[2],item:'activitySeal_'+activity,qty:5,gold:50000};}
let refinementView='general';
function refinementGroup(id,r){return id.startsWith('sample_')?'field':id.startsWith('room_')?'room':r.activity?'activity':r.region?'regional':'general'}
function refinementTrainingText(id,r){const group=refinementGroup(id,r);if(group!=='field'&&group!=='room'&&group!=='activity')return '';const k=group==='activity'?'activity_'+r.activity:'ecology_'+group+'_'+r.region;if(!legacyTrainingDefs[k])return '';const rank=legacyRank(k),cap=legacyCap(k),remaining=legacyMaterialTotal(k,cap)-legacyMaterialTotal(k,rank);return localized('研修 ','Training ')+rank+'/'+cap+' · '+(remaining?localized('滿級尚需 ','To max ')+remaining.toLocaleString():localized('已滿級','Completed'));}
function refinementSourceText(r){return localized('材料提煉','Material refinement')+' (Lv.'+materialExchangeLevel(r)+'): '+itemName({item:r.item})+' ×'+r.qty+' + '+r.gold.toLocaleString()+' '+localized('金幣','gold');}
function materialExchangeLevel(recipe){return recipe.level??100;}
// P34: capacity must be evaluated after consuming the actual unprotected input stacks.
function materialExchangeFits(id,r,n){
 let remaining=n*r.qty,freed=0;const output=r.target||id;
 for(let i=state.inventory.length-1;i>=0&&remaining>0;i--){const e=state.inventory[i];if(e.item!==r.item||e.locked||e.favorite)continue;const used=Math.min(remaining,e.qty);remaining-=used;if(used===e.qty)freed++;}
 const slots=Math.max(0,bagCapacity()-state.inventory.length+freed);
 return n<=(DATA.items[output].slot?slots:stackRoom(output)+slots*stackLimit(output));
}
function materialExchangeFailure(id,n){
 if(!state||!Object.prototype.hasOwnProperty.call(materialExchangeStock,id))return localized('無效配方','Invalid recipe');
 if(!Number.isSafeInteger(n)||n<1||n>100)return localized('請輸入 1–100 件','Enter 1–100 items');
 if(combatLocked())return localized('請先停止狩獵並結束戰鬥','Stop hunting and finish combat first');
 const r=materialExchangeStock[id],level=materialExchangeLevel(r);
 if(state.hero.level<level)return localized('需達 Lv.','Requires Lv.')+level;
 const owned=availableMaterial(r.item),cost=n*r.qty;
 if(owned<cost)return localized('材料不足：尚缺 ','Materials missing: ')+(cost-owned).toLocaleString();
 const gold=n*r.gold;
 if(state.hero.gold<gold)return localized('金幣不足：尚缺 ','Gold missing: ')+(gold-state.hero.gold).toLocaleString();
 if(!materialExchangeFits(id,r,n))return localized('消耗材料後背包仍無足夠空間','Not enough bag space after consuming materials');
 return '';
}
function materialExchangeMax(id){
 if(!state||combatLocked()||!Object.prototype.hasOwnProperty.call(materialExchangeStock,id))return 0;
 const r=materialExchangeStock[id];if(state.hero.level<materialExchangeLevel(r))return 0;
 // Feasibility is not monotone: a larger batch can empty a material stack when a smaller batch cannot.
 const limit=Math.max(0,Math.min(100,Math.floor(availableMaterial(r.item)/r.qty),Math.floor(state.hero.gold/r.gold)));
 for(let n=limit;n>0;n--)if(materialExchangeFits(id,r,n))return n;
 return 0;
}
function redeemMaterialExchange(id,n){if(!Number.isSafeInteger(n)||n<1||!mainWritable||checkExternalSave()||materialExchangeFailure(id,n))return false;let r=materialExchangeStock[id],before=JSON.stringify(state);if(!spendMaterial(r.item,n*r.qty))return false;goldChange(-n*r.gold,'materialExchange');usageAdd('refinementOutput',n);if(!giveItem(r.target||id,n,{source:'材料提煉',map:'營地'})||!saveGame(false)){restoreStateSnapshot(JSON.parse(before));return false}return true}
function openMaterialExchange(){const groups=[['general','通用提煉','General'],['regional','區域材料','Regional'],['field','野外樣本','Field samples'],['room','首領印記','Boss seals'],['activity','活動印記','Activity seals']];showModal(uiText('quality.r309.18','材料提煉'),'<p>'+localized('各配方依角色等級解鎖；每次最多 100 個。鎖定或收藏物品不列入消耗。','Recipes unlock by level; up to 100 per batch. Locked or favorite items are excluded.')+'</p><div class="legacy-tabs" role="group" aria-label="'+localized('提煉分類','Refinement category')+'">'+groups.map(([key,zh,en])=>'<button type="button" data-refine-view="'+key+'" aria-pressed="'+(refinementView===key)+'">'+localized(zh,en)+'</button>').join('')+'</div>'+(['field','room','activity'].includes(refinementView)?'<p class="muted">'+localized('提煉與永久研修共用材料。可自由選擇，不必先完成研修。','Refinement and permanent training share materials. Training completion is not required.')+'</p>':'')+'<div class="refine-list">'+Object.entries(materialExchangeStock).filter(([id,r])=>refinementGroup(id,r)===refinementView).sort((a,b)=>refinementView==='field'||refinementView==='room'?maps.findIndex(m=>m.id===a[1].region)-maps.findIndex(m=>m.id===b[1].region):0).map(([id,r])=>'<div class="itemrow manage-row refine-row"><div class="manage-info">'+itemLabel({item:r.target||id})+'<small>Lv.'+materialExchangeLevel(r)+(r.region?' · '+regionName(maps.find(map=>map.id===r.region)):r.activity?' · '+localized(activityRefinement[r.activity][0],activityRefinement[r.activity][1]):'')+'</small><small>'+itemName({item:r.item})+' ×'+r.qty+' ＋ '+r.gold.toLocaleString()+''+uiText('quality.r309.10',' 金幣／個')+'</small><small id="refineOwned-'+id+'"></small>'+(refinementTrainingText(id,r)?'<small class="muted">'+refinementTrainingText(id,r)+'</small>':'')+'</div><div class="quantity-actions"><input id="refineQty-'+id+'" type="number" min="1" max="100" value="1" aria-label="'+uiText('quality.r309.11','提煉數量')+'"><small id="refineCost-'+id+'"></small><button type="button" data-refine-max="'+id+'">'+ uiText('quality.r309.19','最大') +'</button><button data-refine="'+id+'">'+uiText('quality.r309.12','提煉')+'</button></div></div>').join('')+'</div>');document.querySelectorAll('[data-refine-view]').forEach(b=>b.onclick=()=>{const v=b.dataset.refineView;if(groups.some(g=>g[0]===v)){refinementView=v;openMaterialExchange()}});function update(){document.querySelectorAll('[data-refine]').forEach(b=>{let id=b.dataset.refine,r=materialExchangeStock[id],n=Number($('refineQty-'+id).value),max=materialExchangeMax(id);$('refineOwned-'+id).textContent=localized('可用材料 ','Available materials ')+availableMaterial(r.item).toLocaleString();const reason=materialExchangeFailure(id,n);b.disabled=!!reason;b.title=reason;$('refineCost-'+id).textContent=uiText('quality.r309.13','可換 ')+max+(Number.isSafeInteger(n)&&n>=1&&n<=100?' · '+n*r.qty+uiText('quality.r309.14',' 材料 / ')+(n*r.gold).toLocaleString()+uiText('quality.r309.15',' 金幣'):uiText('quality.r309.16',' · 數量無效'))+(reason?' · '+reason:'')})}document.querySelectorAll('[data-refine]').forEach(b=>{let id=b.dataset.refine;$('refineQty-'+id).oninput=update;b.onclick=()=>{if(redeemMaterialExchange(id,Number($('refineQty-'+id).value))){addLog(uiText('quality.r309.17','材料提煉：')+DATA.items[materialExchangeStock[id].target||id].name,'good');refreshInventory();renderAll();update()}else{update();const status=$('refineCost-'+id);if(status&&!materialExchangeFailure(id,Number($('refineQty-'+id).value)))status.textContent+=' · '+localized('提煉未完成，請檢查存檔狀態','Refinement not completed; check save status');}}});document.querySelectorAll('[data-refine-max]').forEach(b=>{b.onclick=()=>{let id=b.dataset.refineMax,max=materialExchangeMax(id);if(max>0)$('refineQty-'+id).value=max;update()}});update()}
const shopStock=['healthPotion','manaPotion','ironSword','ironHelm','ironGloves','ironBoots','ruby','sapphire'];
function shopMax(id){if(!shopStock.includes(id)||!state)return 0;let it=DATA.items[id],room=it.slot?Math.max(0,bagCapacity()-state.inventory.length):stackRoom(id)+Math.max(0,bagCapacity()-state.inventory.length)*stackLimit(id);return Math.max(0,Math.min(it.slot?1:it.type==='gem'?999999:7920,room,Math.floor(state.hero.gold/it.price)))}
function buyShop(id,qty){if(discoveryCount(state,"shop","attempted"))saveGame(false);if(!Number.isSafeInteger(qty)||qty<1||qty>shopMax(id))return false;let it=DATA.items[id],snapshot=JSON.parse(JSON.stringify(state));if(!giveItem(id,qty,{source:'營地商店',map:'營地'})){restoreStateSnapshot(snapshot);return false}goldChange(-(it.price*qty),'shop');usageAdd("shopBuy",qty);usageAdd("shopGold",it.price*qty);discoveryDone("shop");if(!saveGame(false)){restoreStateSnapshot(snapshot);return false}return true}
function supplyPlan(hp,mp){if(![hp,mp].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=7920))return null;let ids=['healthPotion','manaPotion'],counts=[hp,mp].map((n,i)=>Math.max(0,n-usablePotionCount(ids[i]))),cost=counts.reduce((n,q,i)=>n+q*DATA.items[ids[i]].price,0),slots=counts.reduce((n,q,i)=>n+Math.ceil(Math.max(0,q-stackRoom(ids[i]))/stackLimit(ids[i])),0);return {counts,cost,slots,ok:!combatLocked()&&cost<=state.hero.gold&&slots<=bagCapacity()-state.inventory.length}}
function supplyFailure(goal,policy){if(goal.hp<=policy.hp||goal.mp<=policy.mp)return '目標庫存必須高於自動補給門檻。';let p=supplyPlan(goal.hp,goal.mp);if(!p)return '目標庫存設定無效。';let reasons=[];if(p.cost>state.hero.gold)reasons.push('金幣不足（需要 '+p.cost+'，持有 '+state.hero.gold+'）');if(p.slots>bagCapacity()-state.inventory.length)reasons.push('背包容量不足（需要 '+p.slots+' 格，剩餘 '+Math.max(0,bagCapacity()-state.inventory.length)+' 格）');if(combatLocked())reasons.push('尚未脫離戰鬥');return reasons.join('；')||''}
function supplyTargetCompatible(hp,mp,policy=autoSupplyPolicy()){return !policy.enabled||(hp>policy.hp&&mp>policy.mp)}
function resupply(hp,mp){if(!mainWritable||checkExternalSave()||!supplyTargetCompatible(hp,mp))return false;let p=supplyPlan(hp,mp);if(!p||!p.ok)return false;const snapshot=JSON.parse(JSON.stringify(state));try{for(const [i,id] of ['healthPotion','manaPotion'].entries()){if(p.counts[i]&&!giveItem(id,p.counts[i],{source:'一鍵補給'}))throw Error('Supply delivery failed')}goldChange(-p.cost,'shop');state.supply={hp,mp};if(p.counts.some(n=>n>0))discoveryDone("shop");if(saveGame(false))return true;}catch(e){}restoreStateSnapshot(snapshot);return false}
// R449: rotating limited material shop, separate from normal supplies.
const mysteryStock=['blessingJewel','soulJewel','lifeJewel','chaosCrystal','elementScroll','ruby','sapphire'];
const mysteryPrices=[15000,22500,30000,11250,18750,7500,7500];
function mysteryOffers(day,refresh){let offset=(day%7+refresh*3)%7;return Array.from({length:4},(_,i)=>{let k=(offset+i)%7;return {id:mysteryStock[k],price:mysteryPrices[k],limit:3}})}
function mysteryValid(m){return !!m&&Number.isSafeInteger(m.day)&&m.day>=0&&Number.isInteger(m.refresh)&&m.refresh>=0&&m.refresh<=5&&Array.isArray(m.bought)&&m.bought.length===4&&m.bought.every(n=>Number.isInteger(n)&&n>=0&&n<=3)}
function mysteryView(day=dailyRewardDay()){let m=state.mysteryShop;return mysteryValid(m)&&m.day>=day?m:{day,refresh:0,bought:[0,0,0,0]}}
function mysteryFee(m){return 15000*(m.refresh+1)}
function mysteryCommit(fn){if(combatLocked()||checkExternalSave())return false;let before=JSON.stringify(state);if(fn()&&saveGame(false))return true;state=JSON.parse(before);return false}
function mysteryBuy(day,refresh,index,qty){let m=mysteryView();if(day!==m.day||refresh!==m.refresh||!Number.isInteger(index)||index<0||index>=4||!Number.isInteger(qty)||qty<1||qty>3-m.bought[index])return false;let o=mysteryOffers(m.day,m.refresh)[index],cost=o.price*qty;if(state.hero.gold<cost||!canReceive(o.id,qty))return false;return mysteryCommit(()=>{if(!giveItem(o.id,qty,{source:'神秘商店',map:'營地'}))return false;state.mysteryShop={...m,bought:m.bought.slice()};state.mysteryShop.bought[index]+=qty;goldChange(-cost,'mysteryShop');return true})}
function mysteryRefresh(day,refresh){let m=mysteryView(),fee=mysteryFee(m);if(day!==m.day||refresh!==m.refresh||m.refresh>=5||state.hero.gold<fee)return false;return mysteryCommit(()=>{state.mysteryShop={day:m.day,refresh:m.refresh+1,bought:[0,0,0,0]};goldChange(-fee,'mysteryRefresh');return true})}
function openMysteryShop(message=''){let m=mysteryView(),locked=combatLocked();showModal('神秘商店','<p>'+escapeLog(uiText("shop.ui.mysteryGold","金幣 "))+state.hero.gold+escapeLog(uiText("shop.ui.rotation"," · 每日 00:00（UTC+8）輪替 · 刷新 "))+m.refresh+'/5</p><p class="muted">'+escapeLog(uiText("shop.ui.limit","每款限購 3 件，刷新後重新補貨。"))+(locked?escapeLog(uiText("shop.ui.combat"," 戰鬥中不可購買。")):'')+'</p><p>'+escapeLog(message)+'</p>'+mysteryOffers(m.day,m.refresh).map((o,i)=>'<div class="itemrow manage-row"><div class="manage-info">'+itemLabel({item:o.id})+'<small> · '+o.price+escapeLog(uiText("shop.ui.remaining"," G／件 · 剩餘 "))+(3-m.bought[i])+'</small></div><div class="quantity-actions"><input type="number" min="1" max="'+Math.max(1,3-m.bought[i])+'" value="1" aria-label="'+escapeLog(uiText("shop.ui.purchaseQty","購買數量"))+'" id="mysteryQty'+i+'"><button data-mystery-buy="'+i+'" '+(locked||m.bought[i]>=3||state.hero.gold<o.price?'disabled':'')+'>'+escapeLog(uiText("shop.ui.buy","購買"))+'</button></div></div>').join('')+'<div class="quantity-actions"><button id="mysteryRefresh" '+(locked||m.refresh>=5||state.hero.gold<mysteryFee(m)?'disabled':'')+'>'+escapeLog(uiText("shop.ui.refresh","刷新 "))+mysteryFee(m)+' G</button><button id="mysteryBack">'+escapeLog(uiText("shop.ui.back","返回營地商店"))+'</button></div>');document.querySelectorAll('[data-mystery-buy]').forEach(b=>b.onclick=()=>{let i=Number(b.dataset.mysteryBuy),n=Number($('mysteryQty'+i).value);let ok=mysteryBuy(m.day,m.refresh,i,n);renderAll();refreshInventory();openMysteryShop(ok?uiText("shop.ui.bought","購買成功"):uiText("shop.ui.buyFailed","購買失敗：請確認金幣、容量及剩餘數量"))});$('mysteryRefresh').onclick=()=>{if(confirm(combatMessage("shop.ui.refreshConfirm","消耗 {fee} 金幣刷新商品？",{fee:mysteryFee(m)}))){let ok=mysteryRefresh(m.day,m.refresh);renderAll();openMysteryShop(ok?uiText("shop.ui.refreshOk","刷新成功"):uiText("shop.ui.refreshFailed","刷新失敗"))}};$('mysteryBack').onclick=openShop}
function openShop(){showModal('營地商店 · 遠征補給','<button id="openMysteryShop">'+escapeLog(uiText("shop.ui.mystery","神秘商店"))+'</button><p>'+escapeLog(uiText("shop.ui.gold","持有金幣："))+'<b id="shopGold">'+state.hero.gold+'</b> · '+escapeLog(uiText("shop.ui.shopIntro","裝備單件購買，其他商品可批量購買。"))+'</p><div class="batch-panel"><strong>'+uiText("shop.ui.oneClick","一鍵補給（補至可用庫存）")+'</strong><p class="muted">'+uiText("shop.ui.protected","鎖定及收藏藥水不計入自動使用與補給庫存。")+'</p><div class="batch-grid"><label>'+escapeLog(uiText("shop.ui.hp","生命"))+' <input id="supplyHp" type="number" min="0" max="7920" value="'+(state.supply?state.supply.hp:30)+'"></label> <label>'+escapeLog(uiText("shop.ui.mp","魔力"))+' <input id="supplyMp" type="number" min="0" max="7920" value="'+(state.supply?state.supply.mp:30)+'"></label> <span id="supplyCost"></span> <button id="supplyBuy">'+escapeLog(uiText("shop.ui.supply","補給"))+'</button></div></div>'+shopStock.map(id=>{let i=DATA.items[id];return '<div class="itemrow manage-row" style="flex-wrap:wrap"><div class="manage-info"><div class="manage-name">'+itemLabel({item:id})+'</div><small>'+(itemDescription(id)||i.slot||i.type)+escapeLog(uiText("shop.ui.unit"," · 單價 "))+i.price+escapeLog(uiText("shop.ui.goldUnit"," 金幣"))+'</small></div><div class="batch-panel shop-amount">'+(i.slot?'<input id="qty-'+id+'" type="hidden" value="1">':'<label>'+escapeLog(uiText("shop.ui.quantity","數量"))+' <input id="qty-'+id+'" aria-label="'+escapeLog(uiText("shop.ui.purchaseQty","購買數量"))+'" inputmode="numeric" type="number" min="1" max="'+(i.type==='gem'?999999:7920)+'" step="1" value="1"></label> <button data-qty="最大" data-for="'+id+'">'+escapeLog(uiText("shop.ui.maximum","最大"))+'</button>')+' <span id="total-'+id+'"></span> <button data-buy="'+id+'">'+escapeLog(uiText("shop.ui.buy","購買"))+'</button></div></div>'}).join(''));function update(){let p=supplyPlan(Number($('supplyHp').value),Number($('supplyMp').value));let compatible=supplyTargetCompatible(Number($('supplyHp').value),Number($('supplyMp').value));$('supplyCost').textContent=!compatible?uiText("shop.ui.target","目標庫存必須高於自動補給門檻。"):p?combatMessage("shop.ui.supplyQuote","補 {counts} 瓶 · {cost} G",{counts:p.counts.join(' / '),cost:p.cost})+(p.ok?'':uiText("shop.ui.insufficient"," · 條件不足")):uiText("shop.ui.invalid","數量無效");$('supplyBuy').disabled=!compatible||!p||!p.ok; $('shopGold').textContent=state.hero.gold;document.querySelectorAll('[data-buy]').forEach(b=>{let id=b.dataset.buy,n=Number($('qty-'+id).value),max=shopMax(id),valid=Number.isSafeInteger(n)&&n>0&&n<=max;b.disabled=!valid;let q=$('qty-'+id);if(q.type==='number')q.max=Math.max(1,max);$('total-'+id).textContent=(Number.isSafeInteger(n)&&n>0&&n<=(DATA.items[id].type==='gem'?999999:7920)?combatMessage("shop.ui.total","合計 {cost} G",{cost:n*DATA.items[id].price}):uiText("shop.ui.invalid","數量無效"))+combatMessage("shop.ui.canBuy"," · 可買 {max}",{max})})}document.querySelectorAll('[data-qty]').forEach(b=>b.onclick=()=>{$('qty-'+b.dataset.for).value=b.dataset.qty==='最大'?shopMax(b.dataset.for):b.dataset.qty;update()});document.querySelectorAll('[data-buy]').forEach(b=>{let id=b.dataset.buy;$('qty-'+id).oninput=update;b.onclick=()=>{let n=Number($('qty-'+id).value);if(!buyShop(id,n)){update();return}addLog(combatMessage("shop.ui.purchaseLog","購買 {item} ×{count}。",{item:itemDisplayName(id),count:n}),'good');renderAll();refreshInventory();update()}});$('openMysteryShop').onclick=()=>openMysteryShop();$('supplyHp').oninput=$('supplyMp').oninput=update;$('supplyBuy').onclick=()=>{if(resupply(Number($('supplyHp').value),Number($('supplyMp').value))){renderAll();refreshInventory();update()}else{update();$('supplyCost').textContent+=' · '+uiText("shop.ui.supplyFailed","補給未完成，請檢查存檔或容量。")}};update()}

function forgeCost(e,mode){let n=e.enhance||0,base=Math.min(Number.MAX_SAFE_INTEGER,60+n*75+Math.pow(Math.max(0,n-10),3)*45);return mode==='risk'?Math.ceil(base*.4):base}
function forgeFailureLevel(n){return n>=16? n-1:n}
function forgeChance(e,mode){return (e.pity||0)>=5?1:Math.min(1,Math.max(.15,.96-Math.max(0,(e.enhance||0)-3)*.055)+(e.pity||0)*.08+(mode==='risk'?.30:0)+(e.lucky?.05:0))}
const forgeSupportMaterials={ironOre:80,chaosCrystal:1};
function forgeSupportQuote(e){
 if(!e||!Number.isSafeInteger(e.enhance)||e.enhance<25)return null;
 const base=forgeCost(e,'safe'),discount=Math.min(600000,Math.floor(base*.15));
 return {cost:base-discount,discount};
}
function forgeSafeBatch(e,amount,limits=null,support=false,assist={}){
 const n=Number(amount),result={attempted:0,success:0,failed:0,spent:0,stopped:''};
 if(!state||!mainWritable||combatLocked()||checkExternalSave()||!e||!workshopGear().includes(e)||!Number.isSafeInteger(n)||n<1||n>100)return result;
 if(limits&&(!Number.isSafeInteger(limits.target)||limits.target<1||!Number.isSafeInteger(limits.budget)||limits.budget<0)){
  result.stopped='設定無效';
  return result;
 }
 const snapshot=JSON.parse(JSON.stringify(state));
 for(let i=0;i<n;i++){
  if(limits&&(e.enhance||0)>=limits.target){result.stopped='達到目標';break;}
  const quote=support?forgeSupportQuote(e):null;
  if(support&&!quote){result.stopped='輔材強化需裝備 +25 以上';break;}
  const cost=quote?.cost??forgeCost(e,'safe');
  if(limits&&cost>limits.budget-result.spent){result.stopped='金幣預算上限';break;}
  if(state.hero.gold<cost){result.stopped='金幣不足';break;}
  if((assist.bless&&availableMaterial('blessingJewel')<1)||(assist.soul&&availableMaterial('soulJewel')<1)){result.stopped='寶石不足';break;}
  if(support){
   const materials=Object.entries(forgeSupportMaterials);
   if(materials.some(([id,qty])=>availableMaterial(id)<qty)){result.stopped='輔材不足';break;}
   for(const [id,qty] of materials)spendMaterial(id,qty);
  }
  if(assist.bless)spendMaterial('blessingJewel',1);
  if(assist.soul)spendMaterial('soulJewel',1);
  goldChange(-cost,'forge');
  result.spent+=cost;
  result.attempted++;
  const entry=state.registry[e.uid],ok=(e.pity||0)>=5||Math.random()<Math.min(1,forgeChance(e,'safe')+(assist.bless?.15:0));
  const old=e.enhance||0;
  if(ok){e.enhance=old+1;e.pity=0;result.success++;}
  else{e.enhance=assist.soul?old:forgeFailureLevel(old);e.pity=(e.pity||0)+1;result.failed++;}
  if(entry){entry.enhance=e.enhance;entry.history.push((ok?'安全強化成功：':'安全強化失敗：')+'+'+old+' → +'+e.enhance);}
 }
 if(limits&&!result.stopped)result.stopped=(e.enhance||0)>=limits.target?'達到目標':'嘗試次數上限';
 if(!result.attempted)return result;
 discoveryCount(state,'forge','attempted');
 discoveryCount(state,'forge','used');
 if(result.success)discoveryCount(state,'forge','completed');
 usageAdd('safeTry',result.attempted);usageAdd('safeOK',result.success);usageAdd('safeFail',result.failed);usageAdd('forgeGold',result.spent);
 recalc();
 if(!saveGame(false,'安全強化')){
  restoreStateSnapshot(snapshot);
  return {attempted:0,success:0,failed:0,spent:0,stopped:'存檔失敗，已回復材料與強化'};
 }
 addLog((support?'輔材強化 ':'安全強化 ')+itemName(e)+'：成功 '+result.success+'、失敗 '+result.failed+'、金幣 '+result.spent.toLocaleString(),'good');
 return result;
}

// Risk mode retains its original probability and downgrade rule, but commits before reporting.
function forgeRiskOnce(e){
 if(!mainWritable||combatLocked()||checkExternalSave()||!e||!workshopGear().includes(e)||DATA.items[e.item].rarity==='divine'||e.locked||e.favorite)return null;
 const cost=forgeCost(e,'risk');if(state.hero.gold<cost)return null;
 const snapshot=JSON.parse(JSON.stringify(state));
 try{goldChange(-cost,'forge');const old=e.enhance||0,success=(e.pity||0)>=5||Math.random()<forgeChance(e,'risk');
 usageAdd('riskTry');usageAdd(success?'riskOK':'riskFail');usageAdd('forgeGold',cost);discoveryCount(state,'forge','used');if(success)discoveryCount(state,'forge','completed');
 e.enhance=success?old+1:Math.max(0,old-2);e.pity=success?0:Math.min(5,(e.pity||0)+1);
 const r=state.registry[e.uid];if(r){r.enhance=e.enhance;r.history.push(success?'強化至 +'+e.enhance:'冒險強化失敗：+'+old+' → +'+e.enhance)}
 recalc();if(saveGame(false))return {success};}catch(err){}
 restoreStateSnapshot(snapshot);return null;
}
function jewelUpgrade(e,id){if(combatLocked()||!e||!workshopGear().includes(e)||!DATA.items[e.item].slot||availableMaterial(id)<1)return false;let n=e.enhance||0;if(id==='blessingJewel'&&n<6){spendMaterial(id,1);e.enhance=n+1}else if(id==='soulJewel'&&n>=6&&n<12){spendMaterial(id,1);if(Math.random()<(e.lucky?.75:.7))e.enhance=n+1}else if(id==='lifeJewel'&&(e.lifeBonus||0)<5){spendMaterial(id,1);e.lifeBonus=(e.lifeBonus||0)+1}else return false;let r=state.registry[e.uid];if(r){r.enhance=e.enhance||0;r.history.push('寶石強化：'+DATA.items[id].name)}return true}
function jewelUpgradeBatch(e,id,amount){
 gemWorkshopMessage='';let n=Number(amount),attempted=0,success=0;
 if(!gemWritable()||!Number.isSafeInteger(n)||n<1||n>100||combatLocked()||!e||!workshopGear().includes(e))return {attempted,success};
 const snapshot=JSON.parse(JSON.stringify(state));
 try{for(let i=0;i<n;i++){let before=e.enhance||0,life=e.lifeBonus||0;if(!jewelUpgrade(e,id))break;attempted++;if(id==='lifeJewel'?(e.lifeBonus||0)>life:(e.enhance||0)>before)success++}
 if(!attempted)return {attempted,success};usageAdd('jewelTry',attempted);usageAdd('jewelOK',success);discoveryCount(state,'forge','used');if(success)discoveryCount(state,'forge','completed');recalc();if(saveGame(false))return {attempted,success};}catch(err){}
 restoreStateSnapshot(snapshot);gemWorkshopMessage=gemSaveFailure();return {attempted:0,success:0};
}
function workshopGear(){return [...Object.values(state.equipment),...state.inventory,...(state.warehouse||[])].filter(e=>e&&DATA.items[e.item]&&DATA.items[e.item].slot)}
function workshopRows(gear,render){return [['已穿戴裝備',Object.values(state.equipment)],['背包裝備',state.inventory],['倉庫裝備',state.warehouse||[]]].map(([name,entries])=>{let rows=gear.filter(e=>entries.includes(e));return '<h4>'+name+'（'+rows.length+'）</h4>'+(rows.map(render).join('')||'<p class="muted">無裝備</p>')}).join('')}
function forgeItems(entries,mode,previous){let rows=sortedItems(entries.filter(e=>e&&DATA.items[e.item]&&DATA.items[e.item].slot),mode).map(x=>x.e);if(!previous)return rows;let order=new Map(previous.map((id,i)=>[id,i]));return rows.map((e,i)=>({e,i})).sort((a,b)=>(order.has(a.e.uid)?order.get(a.e.uid):previous.length+a.i)-(order.has(b.e.uid)?order.get(b.e.uid):previous.length+b.i)).map(x=>x.e)}
function openJewelForge(previous,top,message=''){let gear=forgeItems(workshopGear(),bagSort,previous);let ids=['blessingJewel','soulJewel','lifeJewel'];showModal('祝福／靈魂／生命寶石強化','<p id="jewelWorkshopStatus" role="status">'+escapeLog(message)+'</p><p>'+escapeLog(uiText("service.ui.jewel.rules","祝福：+0～+5 必成；靈魂：+6～+11 成功率 70%（幸運 75%），失敗只消耗寶石；生命：每顆 +10 生命及 +0.2% 最大生命，最多五次。可批量使用 1–100 顆，逐顆獨立判定。需脫離戰鬥。"))+'</p><label>'+escapeLog(uiText("service.ui.jewel.qty","批量數量"))+' <input id="jewelBatchQty" type="number" min="1" max="100" value="10" ></label><p>'+ids.map(id=>itemDisplayName(id)+' ×'+availableMaterial(id)).join(' · ')+'</p>'+workshopRows(gear,e=>'<div class="itemrow manage-row"><div class="manage-info"><div class="manage-name">'+itemLabel(e)+'</div><small>'+gearSummary(e)+'</small><small>'+gearRatingText(e)+'</small></div>'+ids.map(id=>'<button data-jewel="'+id+'" data-gear="'+escapeLog(e.uid)+'">'+itemDisplayName(id)+'</button>').join('')+'</div>'));document.querySelectorAll('[data-jewel]').forEach(b=>b.onclick=()=>{let n=Number($('jewelBatchQty').value),e=gear.find(x=>x.uid===b.dataset.gear),id=b.dataset.jewel;if(!Number.isSafeInteger(n)||n<1||n>100){addLog(uiText("service.ui.jewel.invalid","批量數量須為 1–100。"),'bad');return}if(n>1&&!confirm(combatMessage("service.ui.jewel.confirm","批量使用 {count} 顆 {item}？每顆仍獨立判定，失敗只消耗該顆。",{count:n,item:itemDisplayName(id)})))return;let result=jewelUpgradeBatch(e,id,n);let msg=result.attempted?combatMessage("service.ui.jewel.result","消耗 {count} 顆，成功提升 {success}",{count:result.attempted,success:result.success}):gemWorkshopMessage||uiText("service.ui.jewel.failure","寶石不足、裝備未達條件或戰鬥中。");let modal=$('modalRoot').querySelector('.modal'),pos=modal?modal.scrollTop:0;renderAll();refreshInventory();openJewelForge(gear.map(e=>e.uid),pos,msg)});if(typeof top==='number'){let modal=$('modalRoot').querySelector('.modal');if(modal)modal.scrollTop=top}}
// Paid offers travel with the owned gear and are committed atomically with their fee.
function validReforgeOffer(e){const o=e&&e.pendingReforge,it=e&&DATA.items[e.item];return !!(o&&it&&it.slot&&['rare','epic','legendary'].includes(it.rarity)&&typeof o==='object'&&!Array.isArray(o)&&Array.isArray(o.old)&&Array.isArray(o.next)&&JSON.stringify(o.old)===JSON.stringify(e.specials||[])&&o.next.length>=1&&o.next.length<=2&&new Set(o.next).size===o.next.length&&o.next.every(k=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(specialAffixes,k)))}
function reforgeGearSpecial(e){if(!mainWritable||checkExternalSave()||!e||combatLocked()||!workshopGear().includes(e))return false;if(validReforgeOffer(e))return e.pendingReforge.next.slice();if(e.locked||e.favorite)return false;let it=DATA.items[e.item],rank=({rare:1,epic:2,legendary:3})[it&&it.rarity]||0;if(rank<1)return false;let cost=rank===1?1200:rank===2?2400:4800,crystals=2;if(state.hero.gold<cost||availableMaterial('chaosCrystal')<crystals)return false;let count=Math.max(1,Math.min(2,(e.specials||[]).length||1)),pool=Object.keys(specialAffixes),next=[];while(next.length<count&&pool.length){let k=pool.splice(rand(0,pool.length-1),1)[0];next.push(k)}if(!next.length)return false;let old=e.specials||[];if(old.length===next.length&&next.every(k=>old.includes(k))){let alternatives=Object.keys(specialAffixes).filter(k=>!old.includes(k));if(alternatives.length)next[next.length-1]=alternatives[rand(0,alternatives.length-1)]}const snapshot=JSON.parse(JSON.stringify(state));try{if(!spendMaterial('chaosCrystal',crystals))throw Error('material');goldChange(-cost,'reforge');usageAdd('reforge');e.pendingReforge={old:old.slice(),next:next.slice()};if(saveGame(false,'詞綴重鑄費用及預覽'))return next.slice()}catch(err){}restoreStateSnapshot(snapshot);return false}
function resolveReforgeSpecial(e,next,accept){if(!mainWritable||combatLocked()||checkExternalSave()||!workshopGear().includes(e)||!validReforgeOffer(e)||JSON.stringify(e.pendingReforge.next)!==JSON.stringify(next)||(accept&&(e.locked||e.favorite)))return false;const snapshot=JSON.parse(JSON.stringify(state));try{if(accept){e.specials=e.pendingReforge.next.slice();recalc()}delete e.pendingReforge;if(saveGame(false,accept?'採用新詞綴':'保留原詞綴'))return true}catch(err){}restoreStateSnapshot(snapshot);return false}
function acceptReforgeSpecial(e,next){return resolveReforgeSpecial(e,next,true)}
function openReforgeComparison(e,next,previous,message=''){
 const en=document.documentElement.lang==='en', translations={lifesteal:['Life steal','Recover 3% of attack damage'],reflect:['Thorns','Reflect 5% of damage taken'],penetration:['Element penetration','Element penetration +4%'],resistPoison:['Poison resistance','Poison resistance +10%'],resistFreeze:['Freeze resistance','Freeze resistance +10%'],resistBurn:['Burn resistance','Burn resistance +10%']};
 const rows=xs=>xs.map(k=>{const a=specialAffixes[k];if(!a)return '';const t=en?translations[k]:[a.name,a.text];return '<p><b>'+escapeLog(t[0])+'</b><br>'+escapeLog(t[1])+'</p>'}).join('')||localized('無','None');
 const id=e.uid;
 showModal(localized('詞綴比較','Compare affixes'),'<p>'+itemLabel(e)+'</p><p>'+localized('費用已保存；關閉視窗可稍後免費繼續比較。確認保留原詞綴後，本次預覽結束。','Cost saved. Close to resume comparison later at no cost. Keeping original ends this offer.')+'</p><p role="status" id="reforgeStatus">'+escapeLog(message)+'</p><div class="reforge-compare"><section><h3>'+localized('原詞綴','Original')+'</h3>'+rows(e.specials||[])+'</section><section><h3>'+localized('新詞綴','New')+'</h3>'+rows(next)+'</section></div><div class="service-actions"><button id="reforgeKeep">'+localized('保留原詞綴','Keep original')+'</button><button id="reforgeAccept" '+(e.locked||e.favorite?'disabled':'')+'>'+localized('採用新詞綴','Accept new')+'</button></div>',true);
 const finish=accept=>{let live=workshopGear().find(x=>x.uid===id);if(resolveReforgeSpecial(live,next,accept)){renderAll();refreshInventory();openForge(previous);return}live=workshopGear().find(x=>x.uid===id);if(validReforgeOffer(live)){openReforgeComparison(live,live.pendingReforge.next,previous,localized('操作未保存或目前不允許操作；已保留付費預覽。','Not saved or currently unavailable; paid offer retained.'));return}openForge(previous)};
 $('reforgeKeep').onclick=()=>finish(false);$('reforgeAccept').onclick=()=>finish(true);
}
const reforgeStats={str:'力量',agi:'敏捷',int:'智力',vit:'體力',spi:'精神',crit:'暴擊',mastery:'精通'};
const reforgeCost={gold:15000,crystals:3,iron:20};
function reforgeableStats(e){
 if(!e||e.locked||e.favorite||!['rare','epic','legendary','divine'].includes(DATA.items[e.item]?.rarity))return [];
 return Object.keys(reforgeStats).filter(key=>Number.isSafeInteger(e.affixes?.[key])&&e.affixes[key]>0&&exclusiveBuildAffix[e.item]!==key);
}
function convertGearAffix(e,from,to){
 if(!mainWritable||combatLocked()||checkExternalSave()||!workshopGear().includes(e)||!reforgeableStats(e).includes(from)||
    !Object.prototype.hasOwnProperty.call(reforgeStats,to)||Object.prototype.hasOwnProperty.call(e.affixes,to))return false;
 const cost=reforgeCost,snapshot=JSON.parse(JSON.stringify(state));
 if(state.hero.gold<cost.gold||availableMaterial('chaosCrystal')<cost.crystals||availableMaterial('ironOre')<cost.iron){
  restoreStateSnapshot(snapshot);
  return false;
 }
 if(spendMaterial('chaosCrystal',cost.crystals)&&spendMaterial('ironOre',cost.iron)){
  goldChange(-cost.gold,'reforge');
  e.affixes[to]=e.affixes[from];
  delete e.affixes[from];
  usageAdd('reforge');
  recalc();
  if(saveGame(false))return true;
 }
 restoreStateSnapshot(snapshot);
 return false;
}
function openAffixConversion(){
 const gear=workshopGear().filter(e=>reforgeableStats(e).length&&Object.keys(reforgeStats).some(key=>!Object.prototype.hasOwnProperty.call(e.affixes,key)));
 const options=keys=>keys.map(key=>'<option value="'+key+'">'+reforgeStats[key]+'</option>').join('');
 showModal('普通詞綴轉換','<p>'+escapeLog(uiText('affix.intro',localized('保留原數值。每次消耗 15,000 金幣、混沌結晶 ×3、鐵礦 ×20。限定裝備的固定詞綴受保護。','Keep the original stat value. Costs 15,000 gold, 3 Chaos Crystals and 20 Iron Ore. Fixed affixes on exclusive gear are protected.')))+'</p>'+
  workshopRows(gear,e=>'<div class="itemrow manage-row"><div class="manage-info">'+itemLabel(e)+'<small>'+gearSummary(e)+'</small></div>'+
  '<div class="service-actions"><select aria-label="原詞綴">'+options(reforgeableStats(e))+'</select>'+
  '<select aria-label="目標詞綴">'+options(Object.keys(reforgeStats).filter(key=>!Object.prototype.hasOwnProperty.call(e.affixes,key)))+'</select>'+
  '<button data-convert-affix="'+escapeLog(e.uid)+'">'+escapeLog(uiText('affix.convert',localized('轉換','Convert')))+'</button></div></div>')+
  '<p id="affixConversionStatus" role="status"></p><div class="service-actions"><button id="affixConversionBack">'+escapeLog(uiText('affix.back',localized('返回鐵匠鋪','Back to blacksmith')))+'</button></div>',true);
 $('affixConversionBack').onclick=()=>openForge();
 document.querySelectorAll('[data-convert-affix]').forEach(button=>button.onclick=()=>{
  const [from,to]=button.parentElement.querySelectorAll('select');
  const item=gear.find(e=>e.uid===button.dataset.convertAffix);
  const done=convertGearAffix(item,from.value,to.value);
  if(done)openAffixConversion();
  $('affixConversionStatus').textContent=done?uiText('affix.success',localized('已保存詞綴轉換。','Affix conversion saved.')):uiText('affix.fail',localized('無法轉換，請確認資源、戰鬥狀態及存檔。','Cannot convert; check resources, combat and save status.'));
 });
}
function openForge(previous){let gear=forgeItems(workshopGear(),bagSort,Array.isArray(previous)?previous:null);function info(e,mode){return '費用 '+forgeCost(e,mode)+' 金幣 · 成功率 '+Math.round(forgeChance(e,mode)*100)+'% · 保底 '+(e.pity||0)+'/5'}showModal('鐵匠鋪 · 裝備強化','<div class="service-actions"><button id="jewelForgeEntry">'+escapeLog(uiText('forge.jewel',localized('祝福／靈魂／生命寶石強化','Jewel enhancement')))+'</button><button id="affixConversionOpen">'+escapeLog(uiText('forge.affix',localized('普通詞綴轉換','Affix conversion')))+'</button></div><div class="quantity-actions"><label>'+escapeLog(uiText('forge.target',localized('自動目標','Target level')))+' <input id="forgeTarget" type="number" min="1" value="20"></label><label>'+escapeLog(uiText('forge.budget',localized('金幣上限','Gold budget')))+' <input id="forgeBudget" type="number" min="0" value="100000"></label><label>'+escapeLog(uiText('forge.attempts',localized('最多次數','Max attempts')))+' <input id="forgeAttempts" type="number" min="1" max="100" value="100"></label></div><small>'+escapeLog(uiText('forge.supportRule',localized('安全自動強化每批最多 100 次。+25 起可選單次輔材強化，消耗 80 鐵礦與 1 混沌結晶，金幣減免 15%（上限 600,000）。','Safe auto enhancement: up to 100 attempts per batch. From +25, one supported attempt costs 80 Iron Ore and 1 Chaos Crystal, reducing the gold cost by 15% (up to 600,000).')))+'</small><div class="quantity-actions"><label><input type="checkbox" id="forgeBless">'+escapeLog(uiText('forge.bless',localized('祝福寶石 ×1：單次安全強化成功率 +15%','Blessing Jewel ×1: safe enhancement chance +15%')))+'</label><label><input type="checkbox" id="forgeSoul">'+escapeLog(uiText('forge.soul',localized('靈魂寶石 ×1：單次安全強化失敗不降級','Soul Jewel ×1: prevent level loss on one safe attempt')))+'</label></div><select id="forgeMode"><option value="safe">'+escapeLog(uiText('forge.safe',localized('安全模式','Safe mode')))+'</option><option value="risk">'+escapeLog(uiText('forge.risk',localized('冒險模式','Risk mode')))+'</option></select><details class="info-section"><summary>'+uiText('forge.rules',localized('強化與重鑄規則','Enhancement and reforge rules'))+'</summary><p>'+escapeLog(uiText('forge.safeRules',localized('安全模式失敗不消失，+16 起失敗降 1 級（保底仍累積）；冒險模式只需安全模式 40% 金幣（向上取整），成功率額外 +30 個百分點，但失敗降 2 級（最低 +0），裝備保留。連續失敗五次後下次必定成功。','Safe mode keeps gear; from +16, failure lowers enhancement by 1 (pity still accumulates). Risk mode costs 40% of safe gold cost (rounded up), adds 30 percentage points to success chance, and lowers enhancement by 2 on failure (minimum +0). Gear is retained. After five consecutive failures, the next attempt is guaranteed.')))+'</p><p>特殊詞綴重鑄：稀有以上裝備可重骰 1–2 條特殊詞綴；付費後比較新舊詞綴，自選保留或採用；關閉視窗保留付費預覽，可免費繼續比較；消耗混沌結晶 ×2 與金幣，鎖定／收藏裝備不可重鑄。</p></details>'+workshopRows(gear,e=>'<div class="itemrow manage-row"><div class="manage-info"><div class="manage-name">'+itemLabel(e)+'</div><small class="manage-cost">'+info(e,'safe')+'</small><small class="forge-advice">'+forgeAdvice(e)+'</small></div><button data-forge="'+escapeLog(e.uid)+'">'+escapeLog(uiText('forge.once',localized('強化一次','Enhance once')))+'</button><div class="quantity-actions"><label>'+escapeLog(uiText('forge.batchLabel',localized('安全批量','Safe batch')))+' <input data-forge-qty="'+escapeLog(e.uid)+'" type="number" min="1" max="100" value="10" style="width:58px"></label><button data-forge-batch="'+escapeLog(e.uid)+'">'+escapeLog(uiText('forge.batch',localized('批量強化','Batch enhance')))+'</button><button data-forge-auto="'+escapeLog(e.uid)+'">'+escapeLog(uiText('forge.auto',localized('自動強化','Auto enhance')))+'</button></div><button data-reforge="'+escapeLog(e.uid)+'" '+((validReforgeOffer(e)||(['rare','epic','legendary'].includes(DATA.items[e.item].rarity)&&!e.locked&&!e.favorite))?'':'disabled')+'>'+ (validReforgeOffer(e)?uiText('forge.resume',localized('繼續比較（已付費）','Resume comparison (paid)')):'重鑄（2 結晶／'+({rare:1200,epic:2400,legendary:4800}[DATA.items[e.item].rarity]||0)+' G）')+'</button>'+(forgeSupportQuote(e)?'<button data-forge-support="'+escapeLog(e.uid)+'" '+(combatLocked()?'disabled':'')+'>輔材強化 · '+forgeSupportQuote(e).cost.toLocaleString()+' G</button>':'')+'</div>'));document.querySelectorAll('[data-forge-support]').forEach(button=>button.onclick=()=>{
 if($('forgeMode').value!=='safe'||combatLocked())return;
 const item=gear.find(e=>e.uid===button.dataset.forgeSupport),quote=forgeSupportQuote(item);
 if(!quote||!confirm('消耗 80 鐵礦、1 混沌結晶與 '+quote.cost.toLocaleString()+' 金幣進行安全強化？失敗仍可能降級。'))return;
 const result=forgeSafeBatch(item,1,null,true);
 if(!result.attempted)addLog(result.stopped||uiText('forge.unavailable',localized('目前無法強化。','Enhancement unavailable.')),'bad');
 renderAll();refreshInventory();openForge(gear.map(e=>e.uid));
});$('affixConversionOpen').onclick=openAffixConversion;$('jewelForgeEntry').onclick=openJewelForge;let mode=$('forgeMode');function refresh(){document.querySelectorAll('[data-forge]').forEach(b=>{let e=gear.find(x=>x.uid===b.dataset.forge);b.parentElement.querySelector('small').textContent=info(e,mode.value);b.parentElement.querySelector('.forge-advice').textContent=forgeAdvice(e)});document.querySelectorAll('[data-forge-batch]').forEach(b=>{b.disabled=combatLocked()||mode.value!=='safe';b.title=mode.value==='safe'?uiText('forge.batchHint',localized('逐次判定，遇到金幣不足停止','Independent attempts; stop when gold runs out')):uiText('forge.riskHint',localized('冒險模式有降級風險，僅提供單次操作','Risk mode may lower the level; single attempts only'))})}mode.onchange=()=>{refresh();document.querySelectorAll('[data-forge-auto],[data-forge-support]').forEach(b=>b.disabled=mode.value!=='safe'||combatLocked())};document.querySelectorAll('[data-forge-auto]').forEach(b=>b.onclick=()=>{if(mode.value!=='safe'||combatLocked())return;let e=gear.find(x=>x.uid===b.dataset.forgeAuto),target=Number($('forgeTarget').value),budget=Number($('forgeBudget').value),n=Number($('forgeAttempts').value);if(!e||!Number.isSafeInteger(target)||target<1||!Number.isSafeInteger(budget)||budget<0||!Number.isSafeInteger(n)||n<1||n>100){addLog(uiText('forge.invalid',localized('自動強化設定無效。','Invalid auto enhancement settings.')),'bad');return}if(!confirm('安全強化至 +'+target+'，最多 '+n+' 次，金幣上限 '+budget+'？失敗可能降級。'))return;let r=forgeSafeBatch(e,n,{target,budget});let msg='自動強化：成功 '+r.success+'、失敗 '+r.failed+'、金幣 '+r.spent+'、材料 0；'+r.stopped;addLog(msg,'good');let pos=document.querySelector('#modalBack .modal')?.scrollTop||0;renderAll();refreshInventory();openForge(gear.map(x=>x.uid));$('forgeTarget').value=target;$('forgeBudget').value=budget;$('forgeAttempts').value=n;let modal=document.querySelector('#modalBack .modal');if(modal){modal.insertAdjacentHTML('afterbegin','<p class="notice">'+escapeLog(msg)+'</p>');modal.scrollTop=pos}});document.querySelectorAll('[data-reforge]').forEach(b=>b.onclick=()=>{let e=gear.find(x=>x.uid===b.dataset.reforge);if(!e)return;if(validReforgeOffer(e)){openReforgeComparison(e,e.pendingReforge.next.slice(),gear.map(x=>x.uid));return}let rank=({rare:1200,epic:2400,legendary:4800})[DATA.items[e.item].rarity]||0;if(!rank||e.locked||e.favorite)return;if(!confirm('重鑄將消耗混沌結晶 ×2 與 '+rank+' 金幣，重新隨機 '+Math.max(1,Math.min(2,(e.specials||[]).length||1))+' 條特殊詞綴；裝備本體、強化、普通詞綴及 UID 保留。確定？'))return;const next=reforgeGearSpecial(e);if(!next){addLog(localized('重鑄未完成：請確認資源、裝備及存檔狀態。','Reforge not completed: check resources, gear and save status.'),'bad');openForge(gear.map(x=>x.uid));let pane=$('modalRoot').querySelector('.modal');if(pane)pane.insertAdjacentHTML('afterbegin','<p role="status" class="notice">'+localized('重鑄未完成，請確認條件及存檔狀態後重試。','Reforge not completed; check requirements and save status before retrying.')+'</p>');return}openReforgeComparison(e,next,gear.map(x=>x.uid))});document.querySelectorAll('[data-forge-batch]').forEach(b=>b.onclick=()=>{if(mode.value!=='safe'||combatLocked())return;let e=gear.find(x=>x.uid===b.dataset.forgeBatch),n=Number(document.querySelector('[data-forge-qty="'+b.dataset.forgeBatch+'"]').value);if(!e||!Number.isSafeInteger(n)||n<1||n>100){addLog(uiText('forge.batchInvalid',localized('批量強化次數須為 1–100。','Enter 1–100 attempts.')),'bad');return}if(!confirm('對 '+itemName(e)+' 進行最多 '+n+' 次安全強化？每次都會獨立判定成功／失敗，失敗可能降級；金幣不足時停止。'))return;let result=forgeSafeBatch(e,n);if(result.attempted){let pos=document.querySelector('#modalBack .modal')?.scrollTop||0;renderAll();if(currentTab==='inventory'||currentTab==='journal')renderTab(currentTab);refreshInventory();openForge(gear.map(x=>x.uid));let modal=document.querySelector('#modalBack .modal');if(modal)modal.scrollTop=pos}});document.querySelectorAll('[data-forge]').forEach(b=>b.onclick=()=>{if(combatLocked())return;let e=gear.find(x=>x.uid===b.dataset.forge);if(!workshopGear().includes(e))return;
 if(mode.value==='safe'){
  const result=forgeSafeBatch(e,1,null,false,{bless:$('forgeBless').checked,soul:$('forgeSoul').checked});
  if(!result.attempted)addLog(result.stopped||uiText('forge.unavailable',localized('目前無法強化。','Enhancement unavailable.')),'bad');
  const top=document.querySelector('#modalBack .modal')?.scrollTop||0;
  renderAll();refreshInventory();openForge(gear.map(item=>item.uid));
  const modal=document.querySelector('#modalBack .modal');if(modal)modal.scrollTop=top;
  return;
 }
 let cost=forgeCost(e,'risk');if(state.hero.gold<cost){addLog(uiText('forge.gold',localized('金幣不足。','Not enough gold.')),'bad');return}if(DATA.items[e.item].rarity==='divine'||e.locked||e.favorite){addLog(uiText('forge.protected',localized('神聖、鎖定、收藏裝備不可使用冒險模式。','Divine, locked and favorite gear cannot use risk mode.')),'bad');return}if(!confirm('冒險強化：'+cost+' 金幣，成功率 '+Math.round(forgeChance(e,'risk')*100)+'%；失敗降 2 級，保留 '+itemName(e)+'，確定？'))return;
 const result=forgeRiskOnce(e),msg=result?result.success?uiText('forge.success',localized('強化成功！','Upgrade succeeded!')):uiText('forge.riskFail',localized('冒險強化失敗，裝備保留。','Risk upgrade failed; equipment retained.')):uiText('forge.notDone',localized('未完成強化，請確認存檔及資源。','Upgrade not completed; check save and resources.'));
 const top=document.querySelector('#modalBack .modal')?.scrollTop||0;renderAll();refreshInventory();openForge(gear.map(item=>item.uid));$('forgeMode').value='risk';$('forgeMode').onchange();const modal=document.querySelector('#modalBack .modal');if(modal){modal.insertAdjacentHTML('afterbegin','<p role="status" class="notice">'+escapeLog(msg)+'</p>');modal.scrollTop=top}
});if(combatLocked()){document.querySelectorAll('[data-forge],[data-forge-batch],[data-forge-auto],[data-reforge]').forEach(b=>{b.disabled=true;b.title='請先停止狩獵並脫離戰鬥'});let m=$('modalRoot').querySelector('.modal');if(m)m.insertAdjacentHTML('afterbegin','<p class="notice">狩獵中可查看，離開戰鬥後重新開啟即可操作。</p>')}}
const dungeonTiers={normal:{name:'普通',hp:.75,atk:1,exp:1,trap:12,count:0},hard:{name:'困難',hp:1.35,atk:1.3,exp:1.35,trap:20,count:1},nightmare:{name:'夢魘',hp:1.9,atk:1.6,exp:1.75,trap:32,count:2}};
const dungeonAffixes={fortified:{name:'堅韌',desc:'守衛生命 +30%',hp:1.3},fury:{name:'狂暴',desc:'守衛攻擊 +20%',atk:1.2},armored:{name:'鐵壁',desc:'守衛防禦 +25%',def:1.25},trapped:{name:'險境',desc:'陷阱傷害 +50%',trap:1.5}};
function dungeonTier(id){return Object.prototype.hasOwnProperty.call(dungeonTiers,id)?id:'normal'}
function dungeonRoute(tier='normal'){tier=dungeonTier(tier);let pool=Object.keys(dungeonAffixes),order=[];while(pool.length)order.push(pool.splice(rand(0,pool.length-1),1)[0]);let affixes=order.slice(0,dungeonTiers[tier].count);return {room:1,rooms:rand(4,6),secret:Math.random()<.3,treasure:false,busy:false,layout:pick(['深淵迴廊','失落墓穴','灰燼遺跡']),tier,affixes,order}}
function dungeonModifiers(d){let t=dungeonTiers[dungeonTier(d.tier)],m={hp:t.hp,atk:t.atk,def:1,exp:t.exp,trap:t.trap};for(let id of new Set(d.affixes||[])){if(!Object.prototype.hasOwnProperty.call(dungeonAffixes,id))continue;let a=dungeonAffixes[id];for(let k of ['hp','atk','def','trap'])m[k]*=a[k]||1}return m}
function applyDungeonGuard(target,d){let m=dungeonModifiers(d);for(let k of ['maxHp','atk','def','exp'])target[k]=Math.max(k==='def'?0:1,Math.round(target[k]*m[k==='maxHp'?'hp':k]));target.hp=target.maxHp;target.dungeonBoss=true;target.dungeonTier=dungeonTier(d.tier);target.dungeonAffixes=(d.affixes||[]).slice();target.name=dungeonTiers[target.dungeonTier].name+' · '+target.name;return target}
function changeDungeonTier(tier){if(!dungeon||dungeon.busy||dungeon.room!==1||lastSaveFailure)return false;tier=dungeonTier(tier);if(tier===dungeon.tier)return false;dungeon.tier=tier;dungeon.affixes=dungeon.order.slice(0,dungeonTiers[tier].count);showDungeonRoom();return true}
function dungeonRefreshFee(level){return Math.max(100,Math.min(100000,Math.floor(level)*30))}
function enterDungeon(){if(combatLocked()||dungeon){addLog('戰鬥中不可進入地城。','bad');return}usageAdd("dungeon");auto=false;target=null;state.inCamp=true;dungeon=dungeonRoute();showDungeonRoom()}
function abandonDungeon(){if(!dungeon)return;dungeon=null;closeModal();renderCamp();saveGame(false)}
function refreshDungeon(){let d=dungeon;if(!d||d.busy||d.room!==1||lastSaveFailure)return false;let fee=dungeonRefreshFee(state.hero.level);if(state.hero.gold<fee)return false;const committed=commitActivityWave(()=>{goldChange(-fee,'dungeon');dungeon=dungeonRoute(d.tier);},true);if(!committed){closeModal();return false}showDungeonRoom();return true}
function advanceDungeon(kind,automatic=false){let d=dungeon;if(!d||d.busy||lastSaveFailure||!['explore','left','right'].includes(kind))return false;
 const final=d.room>=d.rooms;
 const committed=commitActivityWave(()=>{
  d.busy=true;
  if(kind==='explore'&&d.secret&&!d.treasure&&Math.random()<.7){d.treasure=true;let received=receiveLoot('celestialRune',{source:'地城隱藏房間',map:d.layout});addLog(received?localized('發現隱藏密室！取得天界符文。','Hidden chamber found! Celestial Rune received.'):localized('發現隱藏密室！天界符文已暫存。','Hidden chamber found! Celestial Rune queued.'),'rare')}
  else if(Math.random()<.28){let damage=Math.min(Math.max(0,state.hero.hp-1),Math.round(dungeonModifiers(d).trap));state.hero.hp-=damage;addLog(localized('觸發古老陷阱，損失 '+damage+' 點生命。','Ancient trap: lost '+damage+' HP.'),'bad')}
  else if(Math.random()<.35){goldChange(rand(35,90),'dungeon');addLog(localized('找到寶箱，獲得金幣。','Treasure chest found: gold received.'),'good')}
  if(final){dungeon=null;spawnMonster(true);if(!target)throw Error('missing dungeon guard');applyDungeonGuard(target,d);auto=automatic;addLog(localized('地城守衛甦醒！','The dungeon guard awakens!'),'bad')}
  else{d.room++;d.busy=false}
 },true);
 if(!committed){closeModal();return false}
 if(final){closeModal();renderTarget();renderAll()}else if(!automatic)showDungeonRoom();return true
}
function autoExploreDungeon(){let d=dungeon;if(!d)return;for(let i=0;i<6&&dungeon===d;i++){if(!advanceDungeon('explore',true))break}}
function showDungeonRoom(){let d=dungeon;if(!d)return;let fee=dungeonRefreshFee(state.hero.level),tr=localized;
 const tierNames={normal:'Normal',hard:'Hard',nightmare:'Nightmare'},layoutNames={'深淵迴廊':'Abyssal Corridor','失落墓穴':'Lost Crypt','灰燼遺跡':'Ashen Ruins'},affixNames={fortified:'Fortified: guard HP +30%',fury:'Fury: guard attack +20%',armored:'Armored: guard defense +25%',trapped:'Trapped: trap damage +50%'};
 showModal(tr('隨機遠征副本','Random Expedition Dungeon'),'<div class="notice">'+tr(d.layout,layoutNames[d.layout]||d.layout)+tr(' · 房間 ',' · Room ')+d.room+' / '+d.rooms+'</div><div class="quicklinks"><label>'+tr('難度','Difficulty')+' <select id="dTier" '+(d.room!==1?'disabled':'')+'>'+Object.keys(dungeonTiers).map(k=>'<option value="'+k+'" '+(k===d.tier?'selected':'')+'>'+tr(dungeonTiers[k].name,tierNames[k])+'</option>').join('')+'</select></label></div><p class="muted">'+(d.affixes.length?d.affixes.map(k=>tr(dungeonAffixes[k].name+'：'+dungeonAffixes[k].desc,affixNames[k])).join(' · '):tr('無特殊詞綴','No special affixes'))+tr(' · 經驗 ',' · EXP ')+Math.round(dungeonModifiers(d).exp*100)+tr('% · 專屬裝備 ','% · Exclusive gear ')+(activityGearChance('dungeon',d.tier)*100).toFixed(1).replace(/\.0$/,'')+'%</p><div class="quicklinks"><button id="dExplore">'+tr('探索房間','Explore room')+'</button><button id="dLeft">'+tr('左側通道','Left passage')+'</button><button id="dRight">'+tr('右側通道','Right passage')+'</button><button id="dAuto">'+tr('自動探索','Auto explore')+'</button><button id="dRefresh" '+(d.room!==1||state.hero.gold<fee?'disabled':'')+'>'+tr('刷新 · ','Refresh · ')+fee+tr(' 金幣',' gold')+'</button><button id="dQuit">'+tr('撤離副本','Leave dungeon')+'</button></div><p class="muted">'+tr('刷新僅限入口；自動探索會前進至守衛並開始自動戰鬥。存檔失敗將停止探索並還原本次操作。重新載入不保留路線，已保存收益保留。','Refresh at the entrance only. Auto explore advances to the guard and starts combat. A save failure stops exploration and rolls back the current action. Reloading ends the route; saved rewards are retained.')+'</p>');
 for(let [id,kind] of [['dExplore','explore'],['dLeft','left'],['dRight','right']])$(id).onclick=()=>advanceDungeon(kind);$('dTier').onchange=()=>changeDungeonTier($('dTier').value);$('dAuto').onclick=autoExploreDungeon;$('dRefresh').onclick=refreshDungeon;$('dQuit').onclick=abandonDungeon;$('modalClose').onclick=abandonDungeon;$('modalBack').onclick=e=>{if(e.target.id==='modalBack')abandonDungeon()};}

function explorationProgress(m){let q=expeditionQuests().filter(x=>['explore:','hunt:','boss:'].some(k=>x.id===k+m.id));return {percent:Math.round(100*q.filter(x=>x.progress>=x.need).length/q.length),rows:q}}
function explorationRows(m){let p=explorationProgress(m);return '<b>'+m.name+' · 探索里程碑 '+p.percent+'%</b>'+p.rows.map(q=>'<small>'+q.name+' '+Math.min(q.progress,q.need)+'/'+q.need+(state.quests.done.includes(q.id)?' · 已領獎':q.progress>=q.need?' · 可領獎':'')+'</small>').join('')}
function chanceAtLeastOne(rate,attempts){if(!Number.isFinite(rate)||rate<0||rate>1||!Number.isInteger(attempts)||attempts<0)return 0;return 1-Math.pow(1-rate,attempts)}
function rareDropGuideRows(){let lv=state.hero.level,misses=worldBossProgress(),bossP=[4,8,12].map(n=>n+' 次首領至少取得一張：'+(chanceAtLeastOne(.25,n)*100).toFixed(1)+'%');return '<details class="info-section"><summary>稀有掉落機率與目前進度</summary>'+infoFields([['元素卷軸','Lv.30 起，擊敗任何野外／副本／活動首領，每次獨立 25%；一般首領沒有保底。'+(lv>=30?'四／八／十二次首領至少取得一張的機率：'+bossP.join('；')+'。':'目前尚未達 Lv.30，首領掉落尚未解鎖。')],['世界首領元素卷軸','擊敗世界首領固定取得 1 張，並另外進行一次 25% 首領掉落判定；因此有機會額外取得第 2 張。'],['黃金寶箱','世界首領、黃金魔物及藏寶事件固定掉落，可重複取得。黃金魔物出現率：手動 2%；自動 Lv.30 以下 2%、Lv.30 起 1.5%（世界首領判定優先）。'],['世界首領保底','Lv.30 起，每次野外普通魔物遭遇累積一次；基礎機率 0.5%，連續未出現達 99 次後，下一次符合條件的遭遇必出。目前 '+misses+'/100。']])+'</details>'}
function bossGuideRows(){return '<details class="info-section"><summary>首領出現條件</summary>'+infoFields([['首領戰鬥','第二階段蓄力間隔縮短（最少 3 回合）；防禦蓄力攻擊並存活可施加 3 回合弱化標記。'],['世界首領','Lv.30 起，手動、自動及離線狩獵生成普通魔物時有 0.5% 機率，第 100 次符合條件的遭遇必出。當前保底進度：'+worldBossProgress()+'/100。'],['卡利瑪封印','角色 Lv.45 以上，擊敗任何區域首領時有 30% 機率掉落；每次獨立判定，沒有保底。普通、強力及精英魔物不會掉落。'],['血色試煉','混沌工坊：Lv.8，血色試煉入場券 ×1。'],...['castle','arena','kalima'].map(k=>{let d=eventModes[k];return [d.name,'普通難度 Lv.'+d.level+'，'+(k==='castle'?'血色試煉入場券 ×1':k==='kalima'?'卡利瑪封印 ×1':d.fee+' 金幣')+'，第 '+d.stages+' 階段出現首領。']}),['隨機地城','探索至最後一個房間。'],['無盡魔潮','不出現首領。']])+'</details>'}
function regionMonsterRows(m){let labels=localized({fire:'火',ice:'冰',dark:'暗',holy:'神聖',earth:'土',nature:'自然',arcane:'秘能',poison:'毒'},
 {fire:'Fire',ice:'Ice',dark:'Dark',holy:'Holy',earth:'Earth',nature:'Nature',arcane:'Arcane',poison:'Poison'});return '<p class="muted">'+localized('基礎等級與數值。實戰可能隨角色等級調整。','Base levels and stats. Encounters can scale with character level.')+'</p><p>'+localized('區域天候：','Regional weather: ')+weatherPool(m).map(name=>weatherLabel({name})).join('；')+'</p>'+ecologyFieldRows(m)+bossGuideRows()+m.monsters.concat(m.boss).map(id=>{let d=DATA.monsters[id],weak=labels[({ice:'fire',fire:'ice',dark:'holy'})[d[8]]],skill=fieldSkills[id];return '<div class="itemrow"><div><b>'+monsterName(id)+' · Lv.'+d[1]+' · '+rankName(d[5])+'</b><small>'+localized('生命 ','HP ')+d[2]+localized(' · 攻擊 ',' · ATK ')+d[3]+localized(' · 防禦 ',' · DEF ')+d[4]+localized(' · 元素 ',' · Element ')+(labels[d[8]]||localized('無','None'))+'</small><small>'+localized('弱點：','Weakness: ')+(weak?weak+' ×1.35':localized('無已定義弱點','None'))+localized(' · 抗性：',' · Resistance: ')+(labels[d[8]]?labels[d[8]]+' ×0.75':localized('無','None'))+'</small>'+(skill?'<small>'+fieldSkillName(skill)+localized(' · 每 ',' · Every ')+skill[2]+localized(' 回合',' turns')+'</small>':'')+(id===m.boss&&bossBuildLabels[bossBuildTraits[id]]?'<small>'+bossBuildLabels[bossBuildTraits[id]]+'；第三階段蓄力可附加狀態，防禦可免除。</small>':'')+'</div></div>'}).join('')}
function guildAchievementRows(){let keys=state.guild.achievements||[],quests=expeditionQuests();return maps.map(m=>{let rows=[];if(m.id!=='lorencia')rows.push(['map:'+m.id,uiText("service.ui.guild.explore","首次探索 ")+regionName(m),25]);m.monsters.filter(id=>DATA.monsters[id][5]==='精英').forEach(id=>rows.push(['elite:'+id,uiText("service.ui.guild.defeat","首次擊敗 ")+monsterName(id),10]));for(const q of quests.filter(q=>q.rep&&q.id.split(':').includes(m.id)))rows.push(['quest:'+q.id,q.name,q.rep]);let done=rows.filter(r=>keys.includes(r[0])).length;return '<details'+(m.id===state.map?' open':'')+'><summary>'+regionName(m)+' · '+done+'/'+rows.length+'</summary>'+rows.map(r=>'<div class="itemrow"><span>'+r[1]+' · '+uiText("service.ui.guild.rep","聲望")+' +'+r[2]+'</span><b>'+(keys.includes(r[0])?uiText('service.ui.guild.earned','已取得'):uiText('service.ui.guild.pending','未取得'))+'</b></div>').join('')+'</details>'}).join('')}
function openGuild(){let g=state.guild;showModal(localized('灰燼遠征公會','Ember Expedition Guild'),'<p>'+uiText("service.ui.guild.level","公會等級")+'：Lv.'+g.level+' · '+uiText("service.ui.guild.rep","聲望")+' '+g.exp+' / '+g.level*50+'</p><p>'+uiText("service.ui.guild.bonus","永久加成：物攻、魔攻、防禦、最大生命及魔力")+' +'+(g.level-1)+'%</p><p>'+uiText("service.ui.guild.boss","每次擊敗首領 +20 聲望（可重複）；初始勇者大陸不計首次探索聲望。")+'</p><h4>'+uiText("service.ui.guild.regional","區域成就與委託")+'</h4>'+guildAchievementRows(),true)}
function rebirthPlan(count){let n=Math.max(0,Math.floor(Number(count)||0)),tier=Math.min(8,Math.floor(n/5));return {level:60+tier*5,bonus:Math.min(20,Math.floor(n/5))*2,next:(Math.floor(n/5)+1)*5};}
function rebirthBonus(count){return Math.min(20,Math.floor(Math.max(0,Number(count)||0)/5))*2;}
function rebirthVitality(count){
 return Math.min(10,Math.floor(Math.max(0,Number(count)||0)/10))*.01;
}
function rebirthEndurance(count){
 const n=Math.max(0,Math.floor(Number(count)||0));
 return Math.min(10,Math.floor(n/25))*.01;
}
function rebirthGearToStow(){
 const next={...state.hero,level:1};
 return Object.entries(state.equipment).filter(([,item])=>gearWearFailure(item,next));
}
function rebirthFailure(stow=false){
 if(state.hero.level<rebirthPlan(state.hero.rebirth).level)return '需要達到 Lv.'+rebirthPlan(state.hero.rebirth).level;
 if(combatLocked()||state.bossRoom)return '請先停止狩獵並脫離戰鬥';
 const gear=rebirthGearToStow();
 if(gear.length&&!stow)return '請先卸下輪迴後等級不足的裝備';
 if(gear.length&&state.inventory.length+gear.length>bagCapacity())return '背包空間不足以收回裝備';
 return '';
}
function commitRebirth(enterCamp=true,stow=false){
 if(!state||!mainWritable||checkExternalSave()||rebirthFailure(stow))return false;
 const snapshot=JSON.parse(JSON.stringify(state));
 if(stow){
  for(const [slot,item] of rebirthGearToStow()){
   state.inventory.push(item);
   delete state.equipment[slot];
  }
 }
 if(!applyRebirth()){
  restoreStateSnapshot(snapshot);
  return false;
 }
 if(enterCamp){
  state.inCamp=true;
  state.map=maps[0].id;
 }
 if(saveGame(false,'輪迴')){
  if(enterCamp){target=null;autoMapKills=0;}
  return true;
 }
 restoreStateSnapshot(snapshot);
 return false;
}
let lastAutoRebirthBlock='';
// R584 P21: optional quests and recent UI interactions never block automation.
function rebirthPauseReason(){
 if(expedition||dungeon||state?.bossRoom)return 'challenge';
 return '';
}
function rebirthStatus(){
 if(!state)return '';
 if(state.autoRebirth!==true)return localized('已關閉','Disabled');
 const h=state.hero,need=rebirthPlan(h.rebirth).level,rows=[];
 if(!mainWritable||lastSaveFailure)rows.push(localized('存檔不可寫入，請先恢復存檔','Saving unavailable; restore saving first'));
 if(rebirthPauseReason())rows.push(localized('正式挑戰進行中','Formal challenge active'));
 if(!auto)rows.push(localized('尚未開始自動狩獵','Start auto hunting'));
 if(h.level<need)rows.push(localized('等級 Lv.','Level Lv.')+h.level+' / '+need);
 else {
  const gear=rebirthGearToStow();
  if(gear.length&&state.autoRebirthStow!==true)rows.push(localized('需卸下等級不足裝備 ','Unequip level-restricted gear: ')+gear.length);
  else if(gear.length&&state.inventory.length+gear.length>bagCapacity())rows.push(localized('背包需額外空格 ','Additional bag slots required: ')+(state.inventory.length+gear.length-bagCapacity()));
 }
 if(rows.length)return localized('已啟用 · 等待：','Enabled · Waiting: ')+rows.join(' · ');
 return target?localized('已達條件，等待安全戰鬥結算','Ready; waiting for a safe battle boundary'):localized('已達條件，下一次安全狩獵結算執行','Ready; rebirth at the next safe hunting boundary');
}
function refreshRebirthStatus(){
 const nodes=[$('autoRebirthStatus'),$('overviewRebirthStatus')];
 if(!nodes.some(Boolean))return;
 const text=rebirthStatus();
 nodes.forEach(el=>{if(el&&el.textContent!==text)el.textContent=text;});
}

function autoRebirthAtBoundary(){
 if(!mainWritable||state.autoRebirth!==true||rebirthPauseReason()||!auto||target||expedition||dungeon||state.bossRoom||lastSaveFailure||
    state.hero.level<rebirthPlan(state.hero.rebirth).level)return false;
 auto=false;
 const stow=state.autoRebirthStow===true,reason=rebirthFailure(stow);
 if(reason){
  if(reason!==lastAutoRebirthBlock)addLog('暫停自動輪迴：'+reason+'。','bad');
  lastAutoRebirthBlock=reason;
  auto=true;
  return false;
 }
 lastAutoRebirthBlock='';
 if(commitRebirth(true,stow)){
  auto=true;resumeKills=20;combatCounter=0;playerGuard=0;
  if(state.autoMap===true)autoMapKills=10;
  addLog('自動輪迴完成，將繼續狩獵。','rare');
 }
 else addLog('自動輪迴未保存，進度已復原並停止狩獵。','bad');
 renderCamp();
 return true;
}
function applyRebirth(){
 const h=state.hero;
 if(rebirthFailure())return false;
 const c=DATA.classes.find(x=>x.id===h.classId);
 if(!c)return false;
 sampleGrowth();
 h.growthCarry=(h.growthCarry||0)+Math.floor((h.level-1)/5);
 h.rebirth++;recordQuestMetric("rebirth");
 h.level=1;
 h.exp=0;
 h.stats={...c.stats};
 h.freePoints=h.rebirth*5+rebirthBonus(h.rebirth);
 if(h.autoStat?.mode==='ratio')h.autoStat.cursor=0;
 applyAutoStat();
 recalc();
 h.hp=h.maxHp;
 h.mp=h.maxMp;
 discoveryDone('rebirth');
 return true;
}
function rebirth(){let reason=rebirthFailure();showModal('輪迴確認',(reason?'<p class="notice">'+reason+'，目前可查看輪迴說明。</p>':'')+'<p>輪迴重置等級及基礎屬性，保留裝備、職業、技能、天賦、收藏與探索紀錄。每次輪迴累積 5 點永久屬性點及 12 點額外成長額度，保留已取得的成長額度。</p><p>本次需求 Lv.'+rebirthPlan(state.hero.rebirth).level+'｜下一里程碑：輪迴 '+rebirthPlan(state.hero.rebirth).next+' 次。每 5 次額外永久屬性點 +2（最多 +40），於下次輪迴重置時套用。</p><p>每 10 次輪迴額外增加最大生命 1%，上限 10%。目前 +'+Math.round(rebirthVitality(state.hero.rebirth)*100)+'% 。</p><p>長期輪迴：每 25 次增加防禦 1%，最多 10%。目前 +'+Math.round(rebirthEndurance(state.hero.rebirth)*100)+'%。</p><div class="modalactions"><button id="confirmRebirth" class="goldbtn" '+(reason?'disabled':'')+'>確認輪迴</button></div>');$('confirmRebirth').onclick=()=>{if(!commitRebirth()){alert('輪迴未完成，請確認條件及存檔。');return;}closeModal();renderCamp();addLog('輪迴完成，已返回勇者大陸營地。','rare');renderAll();renderTab('character')}}
function normalizeSettings(input){let x=input||{},o={fps:[30,60,120].includes(x.fps)?x.fps:60,effects:['high','medium','low'].includes(x.effects)?x.effects:'medium',weather:x.weather!==false,ultraLow:x.ultraLow===true,render:['high','medium','low'].includes(x.render)?x.render:'medium',amount:Number.isFinite(x.amount)?clamp(x.amount,0,100):10,lang:['zh-Hant','zh-Hans','en'].includes(x.lang)?x.lang:'zh-Hant'};for(let k of ['autoEffects','visualOff','damageFx','motionFx','growthFx','routeFx','combatFx','envFx','gearFx','uiFx','autoSkill','autoLoot','safeHunt','stopChallenge'])if(typeof x[k]==='boolean')o[k]=x[k];return o}
function storageDiagnostics(store){let groups=[['主存檔',SAVE_KEY],['備份存檔',BACKUP_KEY],['歷史紀錄',HISTORY_KEY],['戰鬥紀錄',HISTORY_KEY+'_combat'],['重置前備份',RESET_ARCHIVE_KEY],['交易紀錄',TRADE_LEDGER_KEY],['交易身分',TRADE_ID_KEY],['怪物潮紀錄','ember_survivors_records_v1'],['語言設定','ember_ui_language_v1']];let sizes=groups.map(()=>0),others=[],total=0,raw=null;for(let i=0;i<store.length;i++){let k=store.key(i);if(typeof k!=='string')continue;let v=store.getItem(k);if(v===null)continue;let n=(k.length+v.length)*2;total+=n;let j=groups.findIndex(g=>g[1]===k);if(j<0)others.push(n);else sizes[j]+=n;if(k===SAVE_KEY)raw=v}let fmt=n=>(n/1048576).toFixed(3)+' MiB',lines=groups.map((g,i)=>g[0]+'：'+fmt(sizes[i]));if(total>=4*1048576)lines.push('容量預警：同來源估算已達 4 MiB；請先匯出備份，實際配額依瀏覽器而異。');lines.push('其他同來源資料：'+fmt(others.reduce((a,b)=>a+b,0))+'（'+others.length+' 筆）');others.sort((a,b)=>b-a).slice(0,5).forEach((n,i)=>lines.push('  匿名容量 #'+(i+1)+'：'+fmt(n)));if(raw!==null){try{let core=JSON.parse(raw);if(!core||typeof core!=='object'||Array.isArray(core))throw Error('invalid');let fields=[['裝備登記簿','registry'],['待補領','pendingLoot'],['背包','inventory'],['倉庫','warehouse'],['穿戴','equipment'],['角色','hero'],['功能統計','usageStats']];let known=new Set(fields.map(x=>x[1])),rest=0;lines.push('主存檔區塊（JSON 估算，不含外層鍵名及分隔符）：');for(let [label,k] of fields){let v=core[k],n=Object.prototype.hasOwnProperty.call(core,k)?JSON.stringify(v).length*2:0;let count=Array.isArray(v)?v.length:k==='pendingLoot'&&[2,3,4].includes(core.saveSchema===5?core.pendingSchema:core.saveSchema)&&v&&Array.isArray(v.rows)?v.rows.length:k==='registry'&&v&&typeof v==='object'?(core.saveSchema===5&&Array.isArray(v.rows)?v.rows.length:Object.keys(v).length):null;lines.push('  '+label+'：'+fmt(n)+(count===null?'':'（'+count+' 筆）'))}for(let k of Object.keys(core))if(!known.has(k))rest+=JSON.stringify(core[k]).length*2;lines.push('  其餘區塊：'+fmt(rest))}catch(e){lines.push('主存檔區塊：無法解析')}}return fmt(total)+'（同來源 UTF-16 估算，非配額）\n'+lines.join('\n')}

function releaseDiagnostics(){let heap='不可用（瀏覽器未公開 JS Heap API）';try{let m=performance&&performance.memory;if(m&&Number.isFinite(m.usedJSHeapSize))heap='已用 '+(m.usedJSHeapSize/1048576).toFixed(1)+' MB / 配額 '+(m.jsHeapSizeLimit/1048576).toFixed(0)+' MB'}catch(e){}let storage='不可用';try{storage=storageDiagnostics(localStorage)}catch(e){}return '燼途紀元 v2.9 R'+RELEASE_BUILD+(RELEASE_PREVIEW>0?' P'+RELEASE_PREVIEW:'')+' Public Beta\n瀏覽器：'+navigator.userAgent+'\n畫面：'+window.innerWidth+'×'+window.innerHeight+'\n模式：'+(location.protocol==='file:'?'離線':'網頁')+'\nJS Heap：'+heap+'\nLocal Storage：'+storage+'\n最後成功存檔：'+(state&&state.saveRevision?new Date(Number(state.saveRevision.split('-')[0])).toLocaleString():'未知')+'\n最近存檔錯誤：'+(lastSaveFailure||'無')+'\n待補領筆數：'+(state&&state.pendingLoot?state.pendingLoot.length:0)+'\n'+displayDiagnostics()+'\n'+performanceReport()+'\n診斷數值僅供排查，不會自動傳送。\n請描述重現步驟、預期結果、實際結果。請勿貼上完整存檔或個人資料。'}
function contributionRecords(){return [{version:"R584 P70",name:"蝴蝶",source:"Discord",feature:"黃金寶箱堆疊",detail:"黃金寶箱堆疊上限提高至 999999，並檢查同類特殊道具"},{version:"R375",name:"蝴蝶",source:"Discord",feature:"背景狩獵補算",detail:"普通自動狩獵背景節流時間差依離線規則補算"},{version:"R374",name:"蝴蝶",source:"Discord",feature:"背包自動整理",detail:"可選擇將評分出售及分解套用既有背包裝備"},{version:"R373",name:"蝴蝶",source:"Discord",feature:"大型介面區塊收合",detail:"裝備流派、能力、裝備欄、遠征控制及快捷服務可收合"},{version:"R372",name:"蝴蝶",source:"Discord",feature:"稱號跨裝置備份入口",detail:"收藏頁新增交易身分備份匯出及匯入；背景節流說明"},{version:"R371",name:"蝴蝶",source:"Discord",feature:"遠征任務完成置頂",detail:"完成且未領獎任務自動置頂，已領取置底"},{version:"R265",name:"妤紫",source:"玩家回饋",feature:"怪物潮試煉火柴人",detail:"提議將角色與怪物全部改為火柴人造型（R266 補登）"},{version:"R243",name:"蝴蝶",source:"Discord",feature:"藥水堆疊與整理",detail:"建議處理大量藥水"},{version:"R239",name:"蝴蝶",source:"Discord",feature:"倉庫評分出售",detail:"建議倉庫直接批量出售低評分裝備"},{version:"R111",name:"蝴蝶",source:"Discord",feature:"藥水續航改善",detail:"建議提高藥水恢復或新增吸血被動，促成比例恢復"},{version:"R110",name:"蝴蝶",source:"Discord",feature:"自動狩獵續戰",detail:"詢問死亡後自動繼續狩獵"},{version:"R110",name:"蝴蝶",source:"Discord",feature:"盔甲與飾品掉落",detail:"反映盔甲與飾品取得不足"},{version:"R80",name:"蝴蝶",source:"Discord",feature:"無盡魔潮",detail:"無限小怪關卡"},{version:"R82",name:"蝴蝶",source:"Discord",feature:"智慧換裝",detail:"自動穿戴適合職業的裝備"},{version:"R104",name:"蝴蝶",source:"Discord",feature:"掉落管理優化",detail:"反映自動出售操作不便，促成單一處理模式"},{version:"R105",name:"蝴蝶",source:"Discord",feature:"工坊裝備分類",detail:"建議鑲嵌與強化區分已穿戴、背包及倉庫裝備"},{version:"R106",name:"蝴蝶",source:"Discord",feature:"世界首領遭遇改善",detail:"反映難以遇到首領，促成自動狩獵遭遇與保底機制"},{version:"R107",name:"蝴蝶",source:"Discord",feature:"背包一鍵勾選",detail:"詢問較弱判定並反映滿包，促成低潛力裝備勾選及說明改善"},{version:"R108",name:"蝴蝶",source:"Discord",feature:"雙攻屬性說明",detail:"詢問赤焰寶石是否增加雙攻，促成共用攻擊屬性標示改善"},{version:"R109",name:"蝴蝶",source:"Discord",feature:"藥水獨立補給區",detail:"建議藥水分開顯示，促成背包上方快速補給區"},{version:"R99",name:"太妃",source:"玩家回饋",feature:"首領情報",detail:"詢問首領出現條件，促成首領情報及地城說明改善"}, {version:"R213",name:"蝴蝶",source:"Discord",feature:"大量待補領清理",detail:"回報待補領累積 6011 件，促成評分批次清理"},{version:"R213",name:"蝴蝶",source:"Discord",feature:"裝備評分出售",detail:"建議自動狩獵、背包及待補領依評分出售"},{version:"R219",name:"蝴蝶",source:"Discord",feature:"倉庫材料連動",detail:"回報製作需先取出倉庫材料，促成直接使用倉庫材料"},{version:"R220",name:"蝴蝶",source:"Discord",feature:"評分出售保護調整",detail:"回報保護規則導致爆倉，促成可選擇放寬評分出售保護"},{version:"R236",name:"阿渡（adu07166）",source:"玩家回饋",feature:"出售操作改善",detail:"反映出售物品不方便，促成整理入口集中"},{version:"R236",name:"阿渡（adu07166）",source:"玩家回饋",feature:"背包版面改善",detail:"建議背包上移及加長，改善觀察與操作"},{version:"R362",name:"蝴蝶",source:"Discord",feature:"自動分解潛力評分",detail:"狩獵掉落管理新增自動分解潛力評分（R362 實裝，R365 介面優化）"},{version:"R363",name:"蝴蝶",source:"Discord",feature:"首領專屬狩獵房間",detail:"有沒有專門掛首領房間的XD（已實裝）"},{version:"R364",name:"貓貓貓貓貓",source:"玩家回饋",feature:"老虎機小遊戲",detail:"可以出老虎機嗎（已實裝）"}]}
function infoFields(fields){return '<dl class="info-fields">'+fields.map(v=>'<dt>'+escapeLog(String(v[0]))+'：</dt><dd>'+escapeLog(String(v[1]))+'</dd>').join('')+'</dl>'}
function contributionGroups(records){let groups=new Map();for(let v of records.slice().reverse()){let key=JSON.stringify([v.source,v.name]);if(!groups.has(key))groups.set(key,{name:v.name,source:v.source,entries:[]});groups.get(key).entries.push(v)}return Array.from(groups.values())}
function contributionRows(records=contributionRecords(),page=0){let groups=contributionGroups(records),size=5,count=Math.max(1,Math.ceil(groups.length/size));page=Math.max(0,Math.min(count-1,Number.isFinite(page)?Math.floor(page):0));return '<div class="info-count">共 '+records.length+' 項 · '+groups.length+' 位玩家 · 第 '+(page+1)+' / '+count+' 頁</div>'+groups.slice(page*size,(page+1)*size).map(g=>'<details class="info-section"><summary>'+escapeLog(g.name)+'（'+g.entries.length+' 項）</summary>'+infoFields([['來源',g.source]])+'<div class="contribution-items">'+g.entries.map(v=>'<article class="info-entry"><h4>'+escapeLog(v.feature)+'</h4>'+infoFields([[v.planned?'已採納／預計版本':'實裝版本',v.version],['貢獻內容',v.detail]])+'</article>').join('')+'</div></details>').join('')+(count>1?'<div class="modalactions"><button id="contribPrev" '+(page===0?'disabled':'')+'>上一頁</button><button id="contribNext" '+(page===count-1?'disabled':'')+'>下一頁</button></div>':'')}
function wireContributionPage(page=0){let root=$('contributionList');if(!root)return;root.innerHTML=contributionRows(contributionRecords(),page);let prev=$('contribPrev'),next=$('contribNext');if(prev)prev.onclick=()=>wireContributionPage(page-1);if(next)next.onclick=()=>wireContributionPage(page+1)}
function developmentCredits(){return '<details class="info-section"><summary>開發貢獻</summary><article class="info-entry"><h4>秋菟</h4>'+infoFields([['身分','原作者'],['貢獻內容','專案建立、發行及玩家回饋整理']])+'</article><article class="info-entry"><h4>ChatGPT</h4>'+infoFields([['身分','AI 開發協作'],['貢獻內容','遊戲設計、程式開發、介面優化、測試與文件整理']])+'</article></details>'}
function releaseModal(){showModal('版本資訊與社群','<div class="info-entry"><b>燼途紀元</b><p>原名：餘燼遠征。遊戲網址與原有存檔不變。</p><p><a href="about.html" target="_blank" rel="noopener">遊戲介紹 / About</a></p>'+infoFields([['版本','v2.9 R'+RELEASE_BUILD+(RELEASE_PREVIEW>0?' P'+RELEASE_PREVIEW:'')+' · Public Beta'],['作者','秋菟']])+'</div><p>免費單機 ARPG。遊戲不主動傳送存檔或分析資料；GitHub 與 Discord 依各自服務政策運作。</p><h4>官方來源與授權</h4><p>官方版免費遊玩。未經授權不得商業利用鎖定或不可處理內容；詳見授權聲明。</p><p><a href="https://r3111453.github.io/EmberExpedition/" target="_blank" rel="noopener noreferrer">官方遊戲網址</a></p><h4>'+escapeLog(uiText('visualNews.announcement',"版本公告｜視覺更新"))+'</h4><p>'+escapeLog(uiText('visualNews.summary',"P103–P106：真實傷害數字、敵我模型、接敵移動、區域地形、探索路線圖與裝備外觀。全部由程式繪製，不新增圖檔。"))+'</p><p>'+escapeLog(uiText('visualNews.settings',"極低負載模式保留靜態模型與數字；關閉分類特效「戰鬥」可回到原圖示，關閉「環境」可停用新增地形。"))+'</p><p>'+escapeLog(uiText('visualNews.route',"在戰鬥區的區域切換列下展開「探索路線圖」，查看位置、探索進度與前往條件。"))+'</p><p><a href="about.html#visual-update" target="_blank" rel="noopener noreferrer">'+escapeLog(uiText('visualNews.link',"查看改動與設定"))+'</a></p><h4>待補領公告</h4><p>'+pendingCapNotice()+'</p><div class="notice">進度儲存在目前瀏覽器。請定期匯出備份；更換裝置或瀏覽器時，使用匯入轉移進度。</div><div class="release-links"><a href="tavern.html" target="_blank" rel="noopener noreferrer">冒險者酒館</a><a class="discord-button" href="https://discord.gg/pMu4SHqDgN" target="_blank" rel="noopener noreferrer"><svg class="discord-mark" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="currentColor"><path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515c-.21.375-.456.88-.625 1.28a18.27 18.27 0 0 0-5.614 0 12.4 12.4 0 0 0-.625-1.28A19.74 19.74 0 0 0 3.68 4.373C.586 8.947-.252 13.408.167 17.806a19.91 19.91 0 0 0 5.993 3.03c.483-.655.914-1.35 1.285-2.08a12.8 12.8 0 0 1-2.024-.966c.17-.125.336-.255.496-.389 3.903 1.814 8.14 1.814 11.997 0 .162.134.328.264.496.389-.647.38-1.325.705-2.027.968.371.728.8 1.424 1.285 2.078a19.86 19.86 0 0 0 5.993-3.028c.492-5.1-.838-9.52-3.344-13.438ZM8.02 15.102c-1.17 0-2.12-1.06-2.12-2.361 0-1.302.93-2.363 2.12-2.363 1.2 0 2.15 1.07 2.13 2.363 0 1.3-.94 2.36-2.13 2.36Zm7.96 0c-1.17 0-2.12-1.06-2.12-2.361 0-1.302.93-2.363 2.12-2.363 1.2 0 2.15 1.07 2.13 2.363 0 1.3-.93 2.36-2.13 2.36Z"/></svg><span>Discord 社群</span></a><a href="wiki.html" target="_blank" rel="noopener noreferrer">遊戲百科</a><a href="CHANGELOG.md" target="_blank" rel="noopener noreferrer">完整更新紀錄</a><a href="LICENSE.txt" target="_blank" rel="noopener noreferrer">授權聲明</a></div>'+developmentCredits()+'<details class="info-section"><summary>玩家貢獻（'+contributionRecords().length+' 項）</summary><p>促成實際改善的玩家建議、提問及問題回報。</p><div id="contributionList"></div></details><details class="info-section"><summary>回報診斷資訊（不含存檔）</summary><textarea id="releaseDiag" readonly rows="5" style="width:100%"></textarea><button id="copyDiag">複製診斷資訊</button><p class="muted" id="copyResult"></p></details>',true);wireContributionPage();$('releaseDiag').value=releaseDiagnostics();$('copyDiag').onclick=()=>{let t=$('releaseDiag');t.focus();t.select();let fallback=()=>{let ok=false;try{ok=document.execCommand('copy')}catch(e){}$('copyResult').textContent=ok?'已複製。':'請按 Ctrl+C 或長按選取文字複製。'};if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t.value).then(()=>$('copyResult').textContent='已複製。',fallback);else fallback()}}
function applyDisplaySettings(values){
 if(!state)return false;
 const previous=settings,snapshot=JSON.parse(JSON.stringify(state));
 settings=normalizeSettings({...settings,...values});
 if(saveGame(false)){resetAdaptiveVisuals();return true;}
 settings=previous;
 restoreStateSnapshot(snapshot);
 return false;
}
// R519: recommendations never change existing choices without consent.
function recommendationItems(s=state,pendingOnly=false,countOnly=false){
 if(!s?.hero)return countOnly?0:[];
 const h=s.hero, goal=s.supply||{hp:30,mp:30};
 let count=0;const rows=countOnly?null:[];
 const row=(id,zh,en,enabled,eligible,detailZh,detailEn)=>{if(pendingOnly&& (s.recommendationDismissed?.[id]||s.recommendationConfigured?.[id]))return;enabled=typeof enabled==='function'?enabled():enabled;eligible=typeof eligible==='function'?eligible():eligible;if(pendingOnly&&(!eligible||enabled))return;if(countOnly){count++;return}rows.push({id,label:localized(zh,en),enabled,eligible,detail:localized(detailZh,detailEn)})};
 row('map','智慧選關','Smart map',s.autoMap===true,true,'依戰力及天候評估安全區域。','Evaluates safe maps using combat strength and weather.');row('stat','自動配點','Auto stats',h.autoStat?.enabled===true,true,'沿用目前配點方案，不重置屬性。','Keeps your current allocation plan.');row('offline','離線狩獵（24 小時）','Offline hunt (24 h)',()=>offlinePolicy(s).enabled,true,'保留原有危險停止設定。','Keeps your existing safety preference.');row('supply','自動補給','Auto supplies',s.autoSupply?.enabled===true,Number(goal.hp)>0&&Number(goal.mp)>0,'會消耗金幣；沿用庫存目標。','Spends gold; keeps stock targets.');row('rebirth','自動輪迴（重置等級）','Auto rebirth (resets level)',s.autoRebirth===true,()=>h.rebirth>0||h.level>=rebirthPlan(h.rebirth).level,'於安全狩獵結算執行，不受週月任務進度限制。','Runs at safe hunting boundaries, independent of weekly and monthly progress.');return countOnly?count:rows;
}
function pendingRecommendations(s=state){return recommendationItems(s,true);}
function pendingRecommendationCount(s=state){return recommendationItems(s,true,true)}
function renderRecommendationEntry(){const e=$('recommendationEntry');if(e){const n=pendingRecommendationCount(),text=localized('推薦設定','Recommendations')+(n?'（'+n+'）':'');if(e.textContent!==text)e.textContent=text;}}
function recommendationChange(ids,dismiss=false){
 if(!state||lastSaveFailure||!mainWritable)return false;
 const snapshot=JSON.parse(JSON.stringify(state)),allowed=new Set(pendingRecommendations().map(x=>x.id));
 for(const id of ids){if(!allowed.has(id))continue;
  if(dismiss){state.recommendationDismissed={...state.recommendationDismissed,[id]:true};continue;}
  if(id==='map')state.autoMap=true;
  if(id==='stat')state.hero.autoStat={...autoStatConfig(state.hero),enabled:true};
  if(id==='offline')state.offlinePolicy={...offlinePolicy(),enabled:true};
  if(id==='supply'){const goal=state.supply||{hp:30,mp:30};state.autoSupply={...autoSupplyPolicy(),enabled:true,hp:Math.max(0,Math.min(autoSupplyPolicy().hp,goal.hp-1)),mp:Math.max(0,Math.min(autoSupplyPolicy().mp,goal.mp-1))};}
  if(id==='rebirth')state.autoRebirth=true;
  state.recommendationConfigured={...state.recommendationConfigured,[id]:true};
 }
 if(!saveGame(false)){state=snapshot;return false;}
 renderRecommendationEntry();return true;
}
function openRecommendations(){
 recommendationStartupShown=true;
 const items=pendingRecommendations();
 showModal(localized('推薦設定','Recommendations'),'<p>'+localized('僅套用所選功能，保留既有設定。','Only selected features are enabled; existing preferences are kept.')+'</p>'+ (items.length?items.map(x=>'<div class="setting"><label><input type="checkbox" id="rec_'+x.id+'"> '+x.label+'</label><small>'+x.detail+'</small></div>').join(''):'<p>'+localized('目前沒有待設定項目。','No pending recommendations.')+'</p>')+'<div class="modalactions"><button id="recLater">稍後設定</button><button id="recDismiss">所選不再提醒</button><button id="recApply" class="goldbtn">套用所選</button></div><p id="recFeedback" role="status"></p>');
 const selected=()=>items.filter(x=>$('rec_'+x.id).checked).map(x=>x.id);
 $('recLater').onclick=closeModal;
 for(const [id,dismiss] of [['recApply',false],['recDismiss',true]])$(id).onclick=()=>{const ids=selected();if(!ids.length){$('recFeedback').textContent=localized('請先選擇項目。','Select an option first.');return;}if(recommendationChange(ids,dismiss))openRecommendations();else $('recFeedback').textContent=localized('保存失敗，設定未變更。','Save failed; preferences unchanged.');};
}
function settingsModal(){let html='<div class="settings-workspace">'+workspaceCard(uiText('display.settingsModal.1',"狩獵與自動化"),'<div class="setting"><label><input type="checkbox" id="stopChallenge"> 單次守衛／首領挑戰完成後停止狩獵</label><small>不影響專屬首領狩獵房間或野外隨機遭遇。</small></div><div class="settings-service-grid"><button id="recommendationSettings">推薦設定</button><button id="huntSettingsShortcut">自動狩獵／輪迴／補給設定</button><button id="offlineSettings">'+uiText('display.settingsModal.2',"狩獵與離線設定")+'</button></div>')+workspaceCard(uiText('display.settingsModal.3',"存檔與版本"),'<div class="setting"><div class="modalactions"><button id="settingsSave">手動存檔</button><button id="settingsExport">匯出存檔</button><button id="settingsImport">匯入存檔</button><button id="resetArchive">匯出重置前備份</button></div></div><div class="setting"><label>版本更新</label><button id="checkUpdateNow" type="button">檢查更新</button><small id="updateCheckStatus" role="status"></small></div>')+'<section class="workspace-card settings-wide"><h4>'+uiText('display.settingsModal.4',"畫面、效能與語言")+'</h4><div class="setting"><label><input type="checkbox" id="ultraLowSetting"> '+uiText('display.settingsModal.5',"極低負載掛機模式")+'</label><small>'+uiText('display.settingsModal.6',"暫停裝飾動畫，每秒更新天候，定期全局面板每兩秒更新；不變更戰鬥、收益、存檔或原畫質設定。")+'</small></div><div class="setting"><label><input type="checkbox" id="visualOff"> '+uiText('visual109.master','關閉全部裝飾視覺效果')+'</label><small>'+uiText('visual109.masterHint','停止繪圖及動畫，保留重要提示、原有功能與個別偏好。')+'</small><div class="modalactions"><button type="button" id="visualMinimum">'+uiText('visual109.minimum','最低負載預設')+'</button></div><small>'+uiText('visual109.minimumHint','全部效果關閉、極低負載、低畫質、30 FPS；套用後生效。')+'</small></div><div class="setting"><label><input type="checkbox" id="autoEffects"> '+localized('自動效能調節','Auto effects adjustment')+'</label><small>'+localized('卡頓時降級，持續流暢時逐級提升品質。升級不超過設定強度，保留個別開關及 FPS 上限。','Lowers quality during lag and raises it after sustained smooth play. Respects the configured intensity ceiling, individual switches and FPS cap.')+'</small><small>'+localized('目前：','Current: ')+'<b id="adaptiveEffectsStatus" role="status">'+adaptiveEffectsLabel()+'</b></small></div><div class="modalgrid"><div class="setting"><label>全域特效強度：<b id="amountVal">'+settings.amount+'%</b></label><input id="fxAmount" type="range" min="0" max="100" step="5" value="'+settings.amount+'"><small>控制裝飾性特效。首領警告及稀有掉落提示永遠顯示。</small></div><div class="setting"><label>效果品質</label><select id="fxQuality"><option value="high">高</option><option value="medium">中</option><option value="low">低</option></select><small>只影響視覺，不影響傷害與判定。</small></div><div class="setting"><label>'+uiText('display.settingsModal.7',"天候動畫")+'</label><select id="weatherSetting"><option value="true">開啟</option><option value="false">關閉</option></select><small>'+uiText('display.settingsModal.8',"關閉後停止天氣粒子與動畫，實際天候效果仍生效。")+'</small></div><div class="setting"><label>分類特效</label><label><input type="checkbox" id="combatFx"> 戰鬥</label><label><input type="checkbox" id="envFx"> 環境</label><label><input type="checkbox" id="gearFx"> 裝備光效</label><label><input type="checkbox" id="uiFx"> 介面動畫</label><label><input type="checkbox" id="damageFx"> '+uiText('visual109.damage','戰鬥飄字與靜態傷害數字')+'</label><label><input type="checkbox" id="motionFx"> '+uiText('visual109.motion','戰鬥與接敵動態')+'</label><label><input type="checkbox" id="growthFx"> '+uiText('visual109.growth','養成與收藏進度圖')+'</label><label><input type="checkbox" id="routeFx"> '+uiText('visual109.route','探索路線圖')+'</label><small>'+escapeLog(uiText('visualNews.settings',"極低負載模式保留靜態模型與數字；關閉分類特效「戰鬥」可回到原圖示，關閉「環境」可停用新增地形。"))+'</small></div><div class="setting"><label>解析度／渲染品質</label><select id="renderQuality"><option value="high">高</option><option value="medium">中</option><option value="low">低</option></select><small>介面文字與重要資訊不受影響。</small></div><div class="setting"><label>FPS 上限</label><select id="fpsSetting"><option>30</option><option>60</option><option>120</option></select><small>每秒最大影格數。遊戲邏輯採獨立時間步進。</small></div><div class="setting"><label>語言 / Language / 语言</label><select id="langSetting"><option value="zh-Hant">繁體中文</option><option value="zh-Hans">简体中文</option><option value="en">English</option></select><small>語言設定會保存；目前主要內容以繁體中文為完整基準。</small></div></div><div class="notice">畫質設定不會隱藏首領危險區域、重要技能提示、裝備掉落及稀有物品提示。</div></section><div class="settings-apply settings-wide"><small>'+uiText('display.settingsModal.9',"套用狩獵停止選項及畫面、效能、語言設定。")+'</small><div class="modalactions"><button id="settingsDefault">'+uiText('display.settingsModal.10',"恢復預設")+'</button><button id="applySettings" class="goldbtn">'+uiText('display.settingsModal.11',"套用設定")+'</button></div></div><section class="workspace-card"><h4>'+uiText('display.settingsModal.12',"資訊與支援")+'</h4><div class="settings-service-grid"><button id="usageEntry">'+uiText('display.settingsModal.13',"冒險統計／開發回饋")+'</button><button id="expeditionJournalSettings">'+uiText('display.settingsModal.14',"遠征路線")+'</button></div></section><section class="workspace-card"><h4>'+uiText('display.settingsModal.15',"重置角色")+'</h4><div class="settings-danger"><button id="restartGame" style="color:#ff8585">'+uiText('display.settingsModal.16',"重新開始遊戲")+'</button><small>'+uiText('display.settingsModal.17',"需二次確認，保留最近一次重置前備份（不會自動還原）。")+'</small></div></section></div>';showModal('畫面、效能與存檔設定',html,true);$('checkUpdateNow').onclick=()=>checkRelease(true);$('recommendationSettings').onclick=openRecommendations;$('huntSettingsShortcut').onclick=openHuntPolicy;$('offlineSettings').onclick=offlineSettingsModal;$('usageEntry').onclick=openUsageStats;$('expeditionJournalSettings').onclick=()=>openExpeditionJournal();$('settingsSave').onclick=()=>saveGame(true);$('settingsExport').onclick=exportSave;$('settingsImport').onclick=()=>$('importFile').click();$('resetArchive').onclick=downloadResetArchive;$('restartGame').onclick=confirmRestart;const effectKeys=['combatFx','envFx','gearFx','uiFx','damageFx','motionFx','growthFx','routeFx'];
 const fill=values=>{
  for(const key of [...effectKeys,'stopChallenge','autoEffects'])$(key).checked=values[key]!==false;
  $('ultraLowSetting').checked=values.ultraLow===true;
  $('visualOff').checked=values.visualOff===true;
  $('fxQuality').value=values.effects;
  $('weatherSetting').value=String(values.weather);
  $('renderQuality').value=values.render;
  $('fpsSetting').value=String(values.fps);
  $('langSetting').value=values.lang;
  $('fxAmount').value=String(values.amount);
  $('amountVal').textContent=values.amount+'%';
 };
 fill({...settings,lang:document.documentElement.lang==='en'?'en':settings.lang});
 $('fxAmount').oninput=()=>$('amountVal').textContent=$('fxAmount').value+'%';
 $('settingsDefault').onclick=()=>fill(normalizeSettings({}));
 $('visualMinimum').onclick=()=>{ $('visualOff').checked=true;$('ultraLowSetting').checked=true;$('fxQuality').value='low';$('renderQuality').value='low';$('fpsSetting').value='30';$('fxAmount').value='0';$('amountVal').textContent='0%'; };
 $('applySettings').onclick=()=>{
  const values={visualOff:$('visualOff').checked,ultraLow:$('ultraLowSetting').checked,fps:Number($('fpsSetting').value),effects:$('fxQuality').value,weather:$('weatherSetting').value==='true',
   render:$('renderQuality').value,amount:Number($('fxAmount').value),lang:$('langSetting').value};
  for(const key of [...effectKeys,'stopChallenge','autoEffects'])values[key]=$(key).checked;
  if(!applyDisplaySettings(values)){alert('設定保存失敗，請匯出存檔後重試。');return;}
  if(typeof window!=='undefined')window.EmberLanguage?.set?.(values.lang);
  closeModal();updateVisuals();startLoops();renderAll();refreshSelectedDetail();addLog(uiText('display.settingsModal.18',"畫面與效能設定已即時套用。"),'good');
 };
}
let BACKUP_KEY=SAVE_KEY+'_backup', HISTORY_KEY=SAVE_KEY+'_history', RESET_ARCHIVE_KEY=SAVE_KEY+'_reset_archive';
function resetProgress(){if(activeSlot!==1||[2,3,4,5,6].some(n=>existingSaveEvidence(localStorage,n)))return false;if(!state||checkExternalSave())return false;let keys=[SAVE_KEY,BACKUP_KEY,HISTORY_KEY,HISTORY_KEY+'_combat'];let snapshot;try{snapshot=keys.map(k=>localStorage.getItem(k));let archive=JSON.stringify(state);validateSave(JSON.parse(archive));localStorage.setItem(RESET_ARCHIVE_KEY,archive);for(let k of keys)localStorage.removeItem(k);if(keys.some(k=>localStorage.getItem(k)!==null))throw Error('reset incomplete');}catch(e){if(snapshot)keys.forEach((k,i)=>{try{if(snapshot[i]===null)localStorage.removeItem(k);else localStorage.setItem(k,snapshot[i])}catch(e){}});return false}state=null;auto=false;target=null;expedition=null;return true}
function downloadResetArchive(){try{let raw=localStorage.getItem(RESET_ARCHIVE_KEY);if(!raw){alert('沒有重置前備份。');return}downloadJson(raw,'ashen-expedition-before-reset.json')}catch(e){alert('無法讀取備份。')}}
async function confirmRestart(){if(!state)return;if(!confirm('重新開始將清除目前角色、裝備、背包、公會、成就及探索進度。確定繼續？'))return;if(prompt('最後確認：請輸入「重新開始」。')!=='重新開始')return;try{if(!saveGame(false))throw Error("save");await majorCheckpoint("reset")}catch(e){alert("重大操作前備份失敗，已取消重置");return}if(!resetProgress()){alert('重置失敗，請先匯出存檔並確認瀏覽器儲存空間。');return}location.reload()}
function downloadJson(raw,name){let blob=new Blob([raw],{type:'application/json'}),url=URL.createObjectURL(blob);try{const a=document.createElement('a');a.href=url;a.download=name;a.click();}finally{setTimeout(()=>URL.revokeObjectURL(url),1000)}}
let saving=false;
// Lossless storage-only encoding; exported saves remain schema 1.
// P59: serialize dictionary candidates once per field. Keep identical schema and tie-breaking.
function packDictionaryKeys(rows,offset,minLength){
 const counts=new Map(),primitive=new Map();
 // P102: build the final per-row key arrays directly, without a temporary slice.
 const keys=new Array(rows.length);
 for(let n=0;n<rows.length;n++){
  const row=rows[n],out=new Array(row.length-offset);keys[n]=out;
  for(let j=offset;j<row.length;j++){
   const v=row[j];let raw;const scalar=v===null||typeof v==='string'||typeof v==='number'||typeof v==='boolean';
   if(scalar&&primitive.has(v))raw=primitive.get(v);else{raw=JSON.stringify(v);if(scalar&&primitive.size<2048)primitive.set(v,raw);}
   if(!raw||raw.length<minLength){out[j-offset]=null;continue;}
   counts.set(raw,(counts.get(raw)||0)+1);out[j-offset]=raw;
  }
 }
 const dict=[],lookup=new Map();for(const [raw,count] of counts)if(count>=4){lookup.set(raw,dict.length);dict.push(JSON.parse(raw));}
 return {keys,dict,lookup};
}
// Reuse the most recent shape within a single encoding pass. Exact key order is required.
function packedShapeIndex(keys,shapes,ids,last){const prior=shapes[last.index];if(prior&&prior.length===keys.length&&keys.every((k,i)=>k===prior[i]))return last.index;const key=JSON.stringify(keys);let i=ids.get(key);if(i===undefined){i=shapes.length;ids.set(key,i);shapes.push(keys)}last.index=i;return i;}
function packPendingSave(core,selection=null){let plain=JSON.stringify(core);if(!Array.isArray(core.pendingLoot)||!core.pendingLoot.length)return plain;if(core.pendingLoot.some(e=>!e||Object.getPrototypeOf(e)!==Object.prototype||typeof e.toJSON==='function'))core=JSON.parse(plain);let shapes=[],ids=new Map(),last={index:-1},rows=core.pendingLoot.map(e=>{let keys=Object.keys(e).filter(k=>e[k]!==undefined&&typeof e[k]!=='function'&&typeof e[k]!=='symbol'),i=packedShapeIndex(keys,shapes,ids,last);return [i,...keys.map(k=>e[k])]});let packed={...core,saveSchema:2,pendingLoot:{shapes,rows}};let raw=JSON.stringify(packed);let best=raw.length<plain.length?raw:plain;if(selection){selection.schema=best===raw?2:1;selection.payload=best===raw?packed.pendingLoot:null;}if(rows.length<8000)return best;
 const {keys,dict,lookup}=packDictionaryKeys(rows,1,12);if(!dict.length)return best;
 // Sparse schema 4 removes brackets from unmatched non-number/non-array fields.
 // It is strictly smaller than schema 3 iff at least one such field exists; otherwise retain schema 3 on ties.
 let sparse=false;const encoded=new Array(rows.length);for(let n=0;n<rows.length;n++){const r=rows[n],out=new Array(r.length),rk=keys[n];encoded[n]=out;out[0]=r[0];for(let j=1;j<r.length;j++){const v=r[j],i=lookup.get(rk[j-1]);if(i!==undefined)out[j]=i;else if(typeof v==='number'||Array.isArray(v))out[j]=[v];else{sparse=true;out[j]=v;}}}
 const dictionaryPayload={shapes,rows:encoded,dict},schema=sparse?4:3;const candidate=JSON.stringify({...packed,saveSchema:schema,pendingLoot:dictionaryPayload});if(candidate.length<best.length){if(selection){selection.schema=schema;selection.payload=dictionaryPayload;}return candidate;}return best;
}
// P57: reuse serialized dictionary values within one decode; never share mutable decoded objects.
function dictionaryDecoder(dict){const serialized=new Map();let chars=0;return i=>{const v=dict[i];if(v===null||typeof v==='string'||typeof v==='boolean')return v;if(typeof v==='number')return Number.isFinite(v)?(v===0?0:v):null;if(serialized.has(i))return JSON.parse(serialized.get(i));const raw=JSON.stringify(dict[i]);if(typeof raw==='string'&&serialized.size<2048&&chars+raw.length<=1048576){serialized.set(i,raw);chars+=raw.length;}return JSON.parse(raw);};}
function unpackShapeRow(keys,row,offset,decode,uid){const result={};for(let i=0;i<keys.length;i++){const key=keys[i],v=decode(row[i+offset]);const value=uid!==undefined&&key==='uid'&&v===null?uid:v;if(key==='__proto__')Object.defineProperty(result,key,{value,writable:true,enumerable:true,configurable:true});else result[key]=value;}return result;}
function unpackPendingSave(s){if(!s||![2,3,4].includes(s.saveSchema))return s;const p=s.pendingLoot,dictMode=s.saveSchema===3||s.saveSchema===4,sparseMode=s.saveSchema===4;if(!p||!Array.isArray(p.shapes)||!Array.isArray(p.rows)||p.shapes.some(k=>!Array.isArray(k)||k.some(x=>typeof x!=='string')||new Set(k).size!==k.length))throw Error('invalid packed pending');if(dictMode&&!Array.isArray(p.dict))throw Error('invalid pending dictionary');const cloneEntry=dictMode?dictionaryDecoder(p.dict):null;const decode=v=>{if(!dictMode)return v;if(Array.isArray(v)&&v.length===1)return v[0];if(sparseMode&&!Array.isArray(v)&&typeof v!=='number')return v;if(!Number.isInteger(v)||v<0||v>=p.dict.length)throw Error('invalid dictionary index');return cloneEntry(v)};const pending=p.rows.map(r=>{if(!Array.isArray(r)||!Number.isInteger(r[0])||r[0]<0||r[0]>=p.shapes.length||r.length!==p.shapes[r[0]].length+1)throw Error('invalid packed row');return unpackShapeRow(p.shapes[r[0]],r,1,decode)});return {...s,saveSchema:1,pendingLoot:pending}}
// R584 P10: compact the growing equipment registry without deleting any record.
// P92: opt-in memo for the active checkpoint only. Exact serialized equality (not identity/hash)
// catches in-place edits, additions, removals and reordering; nothing persisted or used for validation.
const pendingCodecMemo={entry:null,hits:0,misses:0,bypassed:0};
const PENDING_CODEC_MEMO_CHARS=4*1024*1024; // at most 8 MiB estimated UTF-16 strings
function packCheckpointPending(core,memo){
 if(core.saveSchema!==1||!Array.isArray(core.pendingLoot)||core.pendingLoot.length<8000){memo.entry=null;memo.bypassed++;return packPendingSave(core);}
 const length=core.pendingLoot.length,prior=memo.entry,changedLength=memo.created===core.created&&memo.length!==undefined&&memo.length!==length;
 memo.created=core.created;memo.length=length;
 // Loot is often appended while hunting. Do not pay for a cache probe on a known length change.
 if(changedLength){memo.entry=null;memo.bypassed++;return packPendingSave(core);}
 const source=JSON.stringify(core.pendingLoot);
 if(source.length>PENDING_CODEC_MEMO_CHARS){memo.entry=null;memo.bypassed++;return packPendingSave(core);}
 if(prior&&prior.created===core.created&&prior.source===source){
  memo.hits++;
  // Restore the selected schema and preserve top-level property order. Registry compression follows normally.
  return prior.schema===1?JSON.stringify(core):JSON.stringify({...core,saveSchema:prior.schema,pendingLoot:JSON.parse(prior.payload)});
 }
 memo.misses++;memo.entry=null;
 const selection={},raw=packPendingSave(core,selection),schema=selection.schema;
 if([1,2,3,4].includes(schema)){
  const payload=schema===1?'':JSON.stringify(selection.payload);
  if(source.length+payload.length<=PENDING_CODEC_MEMO_CHARS)memo.entry={created:core.created,source,schema,payload};
  else memo.bypassed++;
 }
 return raw;
}
function packSave(core,memo=null){
 const pendingRaw=memo?packCheckpointPending(core,memo):packPendingSave(core), registry=core.registry;
 if(!registry||Array.isArray(registry)||Object.keys(registry).length<512)return pendingRaw;
 const base=JSON.parse(pendingRaw),shapes=[],shapeIds=new Map(),rows=[],last={index:-1};
 for(const key of Object.keys(registry)){
  const record=registry[key];if(!record||typeof record!=='object'||Array.isArray(record))return pendingRaw;
  const keys=Object.keys(record).filter(k=>record[k]!==undefined&&typeof record[k]!=='function'&&typeof record[k]!=='symbol'),i=packedShapeIndex(keys,shapes,shapeIds,last);
  const values=keys.map(k=>k==='uid'&&record[k]===key?null:record[k]);
  rows.push([key,i,...values]);
 }
 const {keys,dict,lookup}=packDictionaryKeys(rows,2,6);
 const encoded=new Array(rows.length);for(let n=0;n<rows.length;n++){const r=rows[n],out=new Array(r.length),rk=keys[n];encoded[n]=out;out[0]=r[0];out[1]=r[1];for(let j=2;j<r.length;j++){const v=r[j],i=lookup.get(rk[j-2]);out[j]=i===undefined?(typeof v==='number'||Array.isArray(v)?[v]:v):i;}}
 // Null is a UID shorthand only when the record UID equals the registry key (valid records always have string UIDs).
 const packed=JSON.stringify({...base,saveSchema:5,pendingSchema:base.saveSchema===undefined?1:base.saveSchema,registry:{shapes,rows:encoded,dict}});
 return packed.length<pendingRaw.length?packed:pendingRaw;
}
function unpackSave(s){
 if(!s||s.saveSchema!==5)return unpackPendingSave(s);
 const p=s.registry;if(![1,2,3,4].includes(s.pendingSchema)||!p||!Array.isArray(p.shapes)||!Array.isArray(p.rows)||!Array.isArray(p.dict)||p.shapes.some(a=>!Array.isArray(a)||a.some(k=>typeof k!=='string')||new Set(a).size!==a.length))throw Error('invalid packed registry');
 const cloneEntry=dictionaryDecoder(p.dict),decode=v=>{let value;if(typeof v==='number'){if(!Number.isInteger(v)||v<0||v>=p.dict.length)throw Error('invalid registry dictionary');value=cloneEntry(v);}else if(Array.isArray(v)){if(v.length!==1)throw Error('invalid registry value');value=v[0];}else value=v;return value;},seen=new Set(),entries=p.rows.map(r=>{
  if(!Array.isArray(r)||typeof r[0]!=='string'||seen.has(r[0])||!Number.isInteger(r[1])||r[1]<0||r[1]>=p.shapes.length||r.length!==p.shapes[r[1]].length+2)throw Error('invalid registry row');seen.add(r[0]);
  return [r[0],unpackShapeRow(p.shapes[r[1]],r,2,decode,r[0])];
 });
 const out={...s,saveSchema:s.pendingSchema,registry:Object.fromEntries(entries)};delete out.pendingSchema;return unpackPendingSave(out);
}
function validateSave(s){
 if(s?.firstCharacterAt!==undefined&&(!Number.isSafeInteger(s.firstCharacterAt)||s.firstCharacterAt<=0||s.firstCharacterAt>s.created))throw Error("invalid first character evidence");
 if(s?.loginDays!==undefined&&(!Array.isArray(s.loginDays)||!s.loginDays.every(x=>Number.isSafeInteger(x)&&x>=0)))throw Error("invalid login days");
 for(const key of ['backupRewardDay','lastExportAt'])if(s?.[key]!==undefined&&(!Number.isSafeInteger(s[key])||s[key]<0))throw Error('invalid backup evidence');
 if(s&&s.bossMastery!==undefined){let r=s.bossMastery;if(!r||typeof r!=="object"||Array.isArray(r))return false;s.bossMastery=Object.fromEntries(Object.entries(r).filter(([k,v])=>maps.some(m=>m.id===k)&&Number.isSafeInteger(v)&&v>=0));}
 s=unpackSave(s);
 if(s?.smartEquipMode!==undefined&&!['potential','power','protect'].includes(s.smartEquipMode))delete s.smartEquipMode;
 if(s?.expeditionFocus!==undefined&&!validExpeditionFocus(s.expeditionFocus))delete s.expeditionFocus;
 if(s?.finaleAcceptedMonth!==undefined&&!validFinaleMonth(s.finaleAcceptedMonth))throw Error('invalid finale acceptance');
 if(s?.finaleHistory!==undefined&&!validFinaleHistory(s.finaleHistory))throw Error('invalid finale history');
 if(s?.finaleClaims!==undefined&&(!Array.isArray(s.finaleClaims)||new Set(s.finaleClaims).size!==s.finaleClaims.length||!s.finaleClaims.every(validFinaleMonth)))throw Error('invalid finale claims');
 if(s?.materialFlow!==undefined&&!validMaterialFlow(s.materialFlow))delete s.materialFlow;
 if(s?.gearLoadouts!==undefined&&(!Array.isArray(s.gearLoadouts)||s.gearLoadouts.length!==gearLoadoutCount||s.gearLoadouts.some(profile=>profile!==null&&!validGearLoadout(profile))))throw Error('invalid gear loadouts');
 if(s?.weeklyExpedition!==undefined&&!validWeeklyExpedition(s.weeklyExpedition))throw Error('invalid weekly expedition');
 if(s?.weeklyExpeditionReceipt!==undefined&&!validWeeklyReceipt(s.weeklyExpeditionReceipt))throw Error('invalid weekly expedition receipt');
 if(['autoMap','autoRebirth','autoRebirthStow'].some(key=>s?.[key]!==undefined&&typeof s[key]!=='boolean'))throw Error('invalid hunt automation');
 for(const key of ['fieldVeteran','fieldMaster'])if(s?.[key]!==undefined&&(!Array.isArray(s[key])||new Set(s[key]).size!==s[key].length||s[key].some(id=>!maps.some(m=>m.id===id))))throw Error('invalid field difficulty');
 if(s?.fieldMaster?.some(id=>s.fieldVeteran?.includes(id)))throw Error('conflicting field difficulty');
 if(s&&s.mysteryShop!==undefined&&!mysteryValid(s.mysteryShop))throw Error("invalid mystery shop");if(s&&s.warehouseExpansion!==undefined&&(!Number.isInteger(s.warehouseExpansion)||s.warehouseExpansion<0||s.warehouseExpansion>6))throw Error("invalid warehouse expansion");if(s)unlockedCharacterSlots(s);if(s&&s.bagExpansion!==undefined&&(!Number.isInteger(s.bagExpansion)||s.bagExpansion<0||s.bagExpansion>8))throw Error("invalid bag expansion");if(s&&s.importantCombat!==undefined)s.importantCombat=Array.isArray(s.importantCombat)?s.importantCombat.filter(e=>e&&Number.isFinite(e.t)&&Math.abs(e.t)<=8640000000000000&&typeof e.msg==='string').slice(0,100).map(e=>({t:e.t,msg:e.msg.slice(0,240)})):[];if(s&&s.compensationClaims!==undefined&&(!Array.isArray(s.compensationClaims)||s.compensationClaims.some(x=>typeof x!=='string'||!/^[a-z0-9-]{1,80}$/.test(x))||new Set(s.compensationClaims).size!==s.compensationClaims.length))throw Error('invalid compensation claims');if(s)validateHonorHistory(s);if(s&&s.portableTrade!==undefined)validatePortableTrade(s.portableTrade);if(s&&s.bossRoom!==undefined&&(!maps.some(m=>m.id===s.bossRoom)||s.bossRoom!==s.map))delete s.bossRoom;if(s)validatePersonalRecords(s);if(s&&s.trialRotationDays!==undefined&&(!Array.isArray(s.trialRotationDays)||s.trialRotationDays.length>30||new Set(s.trialRotationDays).size!==s.trialRotationDays.length||s.trialRotationDays.some(d=>!Number.isSafeInteger(d)||d<0)))throw Error("invalid rotation days");if(s&&s.trialMilestones!==undefined&&(!Array.isArray(s.trialMilestones)||new Set(s.trialMilestones).size!==s.trialMilestones.length||s.trialMilestones.some(k=>!Object.prototype.hasOwnProperty.call(trialMilestoneRewards,k))))throw Error("invalid trial milestones");if(s&&s.trialRewardDays!==undefined&&(!Array.isArray(s.trialRewardDays)||s.trialRewardDays.length>30||new Set(s.trialRewardDays).size!==s.trialRewardDays.length||s.trialRewardDays.some(d=>!Number.isSafeInteger(d)||d<0)))throw Error("invalid trial rewards");if(s){validateEconomy(s);validateDiscoveryStats(s);if(s.discoverySeen!==undefined)s.discoverySeen=Array.from(new Set(discoverySeen(s)));}if(s&&s.hero&&s.hero.honorTitle!==undefined&&s.hero.honorTitle!==''&&!Object.prototype.hasOwnProperty.call(honorDefs,s.hero.honorTitle)&&!Object.prototype.hasOwnProperty.call(achievementHonors,s.hero.honorTitle))delete s.hero.honorTitle;
 if(s&&s.hero&&s.hero.legacyTraining!==undefined){let r=s.hero.legacyTraining;if(!r||typeof r!=='object'||Array.isArray(r)||Object.entries(r).some(([k,v])=>!Object.prototype.hasOwnProperty.call(legacyTrainingDefs,k)||!Number.isInteger(v)||v<0||v>legacyCap(k)))throw Error('invalid legacy training')}
 if(s?.huntModesMigrated!==true){delete s.huntModesMigrated;delete s.huntModeIntroSeen;delete s.huntRest;delete s.huntDeathCooldown;}
 if(s?.huntRest!==undefined&&(!Number.isFinite(s.huntRest)||s.huntRest<=0||s.huntRest>30))delete s.huntRest;
 if(s?.huntDeathCooldown!==undefined&&(!Number.isInteger(s.huntDeathCooldown)||s.huntDeathCooldown<0||s.huntDeathCooldown>20))delete s.huntDeathCooldown;
 if(s&&s.offlinePolicy!==undefined)s.offlinePolicy=offlinePolicy(s);
 if(s&&s.dailyShuffle!==undefined&&(!s.dailyShuffle||!Number.isSafeInteger(s.dailyShuffle.day)||s.dailyShuffle.day<0||!Number.isInteger(s.dailyShuffle.index)||s.dailyShuffle.index<1||s.dailyShuffle.index>=dailyChoices.length))throw Error('invalid daily shuffle');if(s&&s.huntPolicy&&s.huntPolicy.scoreLimit!==undefined&&!validScoreLimit(s.huntPolicy.scoreLimit))throw Error('invalid score limit');if(s&&s.huntPolicy&&s.huntPolicy.dismantleScoreLimit!==undefined&&!validScoreLimit(s.huntPolicy.dismantleScoreLimit))throw Error('invalid dismantle score limit');
 if(s&&s.dailyReward!==undefined&&(!s.dailyReward||!Number.isSafeInteger(s.dailyReward.day)||s.dailyReward.day<0||!Number.isSafeInteger(s.dailyReward.count)||s.dailyReward.count<1))throw Error("invalid daily reward");
 if(s.dailyReward&&s.dailyReward.claimed!==undefined&&(!Array.isArray(s.dailyReward.claimed)||new Set(s.dailyReward.claimed).size!==s.dailyReward.claimed.length||s.dailyReward.claimed.some(d=>!loginMilestones.some(m=>m[0]===d)||d>s.dailyReward.count)))throw Error("invalid login milestones");
 if(s&&s.usageStats!==undefined){let u=s.usageStats;if(!u||!Number.isSafeInteger(u.since)||u.since<0||u.since>8640000000000000||!u.counts||typeof u.counts!=="object"||Array.isArray(u.counts))delete s.usageStats;else {let keys=usageKeys(false);u.counts=Object.fromEntries(Object.entries(u.counts).filter(([k,v])=>Object.prototype.hasOwnProperty.call(keys,k)&&Number.isSafeInteger(v)&&v>=0))}}
 if(s&&s.activityClaims!==undefined&&(!Array.isArray(s.activityClaims)||s.activityClaims.some(x=>typeof x!=='string'||!/^[a-f0-9]{32}$/.test(x))||new Set(s.activityClaims).size!==s.activityClaims.length))throw Error('invalid activity claims');
 if(s&&s.worldBossMisses!==undefined&&(!Number.isInteger(s.worldBossMisses)||s.worldBossMisses<0||s.worldBossMisses>=100))throw Error("invalid world boss progress");
 if(s&&s.endlessRecords!==undefined&&(!s.endlessRecords||typeof s.endlessRecords!=='object'||Array.isArray(s.endlessRecords)||Object.entries(s.endlessRecords).some(([k,v])=>!Object.prototype.hasOwnProperty.call(eventDifficulties,k)||!Number.isSafeInteger(v)||v<0)))throw Error('invalid endless records');
 if(s&&s.worldRecord!==undefined&&(!s.worldRecord||!["boss","riot","treasure"].every(k=>Number.isSafeInteger(s.worldRecord[k])&&s.worldRecord[k]>=0)))throw Error("invalid world record");
 if(s&&s.huntMetrics!==undefined&&(!s.huntMetrics||typeof s.huntMetrics!=='object'||Array.isArray(s.huntMetrics)||Object.entries(s.huntMetrics).some(([id,r])=>!maps.some(m=>m.id===id)||!r||!huntMetricKeys.every(k=>Number.isSafeInteger(r[k])&&r[k]>=0))))throw Error('invalid hunt metrics');
 if(!s||!s.hero||!Array.isArray(s.inventory)||!s.equipment||typeof s.equipment!=='object'||!DATA.classes.some(c=>c.id===s.hero.classId)||!maps.some(m=>m.id===s.map))throw Error('invalid save');
 if(![2.2,2.9].includes(s.version)||s.saveSchema!==undefined&&s.saveSchema!==1)throw Error('unsupported version');
 if(s.autoCleanBag!==undefined&&typeof s.autoCleanBag!=='boolean')throw Error('invalid auto clean bag');if(s.autoPendingMaterials!==undefined&&typeof s.autoPendingMaterials!=='boolean')throw Error('invalid auto pending materials');if(s.autoResumeHunt!==undefined&&typeof s.autoResumeHunt!=='boolean')throw Error('invalid auto resume');if(s.autoWarehouse!==undefined&&typeof s.autoWarehouse!=='boolean')throw Error('invalid auto warehouse');if(s.materialKeep!==undefined&&(!Number.isInteger(s.materialKeep)||s.materialKeep<0||s.materialKeep>999999))throw Error('invalid material keep');if(s.autoClaim!==undefined&&typeof s.autoClaim!=='boolean')throw Error('invalid auto claim');if(s.autoSupply!==undefined&&(!s.autoSupply||typeof s.autoSupply.enabled!=='boolean'||![s.autoSupply.hp,s.autoSupply.mp].every(n=>Number.isInteger(n)&&n>=0&&n<7920)))throw Error('invalid auto supply');if(s.huntPolicy!==undefined&&(!s.huntPolicy||typeof s.huntPolicy.sell!=='boolean'||!['all','uncommon','rare'].includes(s.huntPolicy.filter)||(s.huntPolicy.smart!==undefined&&!['legacy','mark','sell','dismantle'].includes(s.huntPolicy.smart))))throw Error('invalid hunt policy');if(s.huntStats!==undefined&&(!s.huntStats||!['sold','gold','skipped'].every(k=>Number.isSafeInteger(s.huntStats[k])&&s.huntStats[k]>=0)))throw Error('invalid hunt stats');s.saveSchema=1;if(s.hero.elementLevel===undefined)s.hero.elementLevel=0;if(!Number.isInteger(s.hero.elementLevel)||s.hero.elementLevel<0||s.hero.elementLevel>10)throw Error('invalid element level');if(s.supply!==undefined&&(!s.supply||![s.supply.hp,s.supply.mp].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=7920)))throw Error('invalid supply');for(let k of ['masterLevel','masterExp']){if(s.hero[k]===undefined)s.hero[k]=0;if(!Number.isInteger(s.hero[k])||s.hero[k]<0||s.hero[k]>(k==='masterLevel'?100:9999))throw Error('invalid master progression')}
 if(s.hero.masterRanks===undefined)s.hero.masterRanks={};let mr=s.hero.masterRanks;if(!mr||typeof mr!=='object'||Array.isArray(mr)||Object.entries(mr).some(([k,v])=>!Object.prototype.hasOwnProperty.call(masterBranches,k)||!Number.isInteger(v)||v<0||v>30)||Object.values(mr).reduce((a,b)=>a+b,0)>s.hero.masterLevel)throw Error('invalid master ranks');
 for(let k of ['level','exp','gold','hp','mp','freePoints'])if(!Number.isFinite(s.hero[k])||s.hero[k]<0)throw Error('invalid hero '+k);
 if(s.pendingRecoveryNotice!==undefined){if(!validPendingRecoveryNotice(s.pendingRecoveryNotice))delete s.pendingRecoveryNotice;else s.pendingRecoveryNotice=Object.fromEntries(pendingRecoveryNoticeFields.map(k=>[k,s.pendingRecoveryNotice[k]]));}
 if(s.pendingHoldGold!==undefined&&(!Number.isSafeInteger(s.pendingHoldGold)||s.pendingHoldGold<0))throw Error('invalid pending hold gold');
 if(s.pendingBuybackReceipt!==undefined&&(typeof s.pendingBuybackReceipt!=='string'||!/^EQ-[A-F0-9]{8}-EQ-[A-F0-9]{8}$/.test(s.pendingBuybackReceipt)))delete s.pendingBuybackReceipt;
 if(s.pendingExpiryMode!==undefined&&!["dismantle","sell"].includes(s.pendingExpiryMode))delete s.pendingExpiryMode;
 if(s.pendingLoot!==undefined&&!Array.isArray(s.pendingLoot))throw Error("invalid pending loot");s.pendingLoot=s.pendingLoot||[];for(const e of s.pendingLoot)if(e&&e.pendingUntil!==undefined&&!validPendingExpiry(e.pendingUntil))delete e.pendingUntil;if(s.warehouse!==undefined&&!Array.isArray(s.warehouse))throw Error("invalid warehouse");s.warehouse=s.warehouse||[];if(s.materialVault!==undefined&&(!Array.isArray(s.materialVault)||s.materialVault.some(e=>!e||!DATA.items[e.item]||DATA.items[e.item].type!=='material'||typeof e.uid!=='string'||!Number.isSafeInteger(e.qty)||e.qty<1)))throw Error('invalid material vault');s.materialVault=s.materialVault||[];let ids=new Set();for(const rows of [s.inventory,Object.values(s.equipment),s.pendingLoot,s.warehouse,s.materialVault])for(let e of rows){if(!e||!Object.prototype.hasOwnProperty.call(DATA.items,e.item)||typeof e.uid!=='string'||ids.has(e.uid)||!Number.isInteger(e.qty)||e.qty<1)throw Error('invalid item');ids.add(e.uid);if(e.requirement!==undefined){let r=e.requirement;if(!DATA.items[e.item].slot||!r||!Number.isInteger(r.level)||r.level<1||r.level>50||!(r.classId===null||DATA.classes.some(c=>!c.parent&&c.id===r.classId)))throw Error('invalid gear requirement')}if(e.pity!==undefined&&(!Number.isInteger(e.pity)||e.pity<0||e.pity>5))throw Error('invalid pity');if(e.enhance!==undefined&&(!Number.isInteger(e.enhance)||e.enhance<0))throw Error('invalid enhancement');if(e.gem&&(!DATA.items[e.gem]||DATA.items[e.gem].type!=='gem'))throw Error('invalid gem')}
 // Normalize legacy English equipment keys and reject conflicting or non-equipment entries.
 if(Array.isArray(s.equipment))throw Error('invalid equipment');
 let normalizedEquipment={};for(let e of Object.values(s.equipment)){let slot=DATA.items[e.item].slot;if(!slot||e.qty!==1||gearWearFailure(e,s.hero)||Object.prototype.hasOwnProperty.call(normalizedEquipment,slot))throw Error('invalid equipment slot');normalizedEquipment[slot]=e} s.equipment=normalizedEquipment;
 const obj=v=>v&&typeof v==='object'&&!Array.isArray(v), num=v=>Number.isFinite(v)&&v>=0&&v<=Number.MAX_SAFE_INTEGER;
 if(!obj(s.hero.stats)||!obj(s.quests)||!obj(s.quests.kills)||!obj(s.guild)||!Number.isInteger(s.guild.level)||s.guild.level<1||!num(s.guild.exp))throw Error('missing or invalid core data');
 if(!Number.isInteger(s.hero.level)||s.hero.level<1||typeof s.hero.name!=='string')throw Error('invalid hero');
 for(let k of ['str','agi','int','vit','spi','crit','mastery']){if(s.hero.stats[k]===undefined&&['crit','mastery'].includes(k))continue;if(!num(s.hero.stats[k]))throw Error('invalid attribute '+k)}
 for(let k of ['kills','tokens','rebirth','growthSpent','growthCarry']){if(s.hero[k]===undefined)s.hero[k]=0;if(!num(s.hero[k]))throw Error('invalid hero '+k)}
 for(let k of ['skillLevels','talentRanks'])if(s.hero[k]!==undefined&&(!obj(s.hero[k])||Object.values(s.hero[k]).some(v=>!Number.isInteger(v)||v<0||v>5)))throw Error('invalid ranks');
 if(!Array.isArray(s.quests.done)||!num(s.quests.main)||Object.values(s.quests.kills).some(v=>!num(v)))throw Error('invalid quests');
 if(!obj(s.stats)||!Array.isArray(s.stats.explored)||s.stats.explored.some(id=>!maps.some(m=>m.id===id)))throw Error('invalid exploration');
 for(let k of ['damage','bosses','dungeons'])if(!num(s.stats[k]))throw Error('invalid statistics');
 for(let k of ['pet','mount','wing'])if(s[k]!==undefined&&(!obj(s[k])||!Number.isInteger(s[k].level)||s[k].level<1||s[k].level>10||typeof s[k].active!=='boolean'))throw Error('invalid companion');
 if(s.challengeClaims!==undefined&&(!Array.isArray(s.challengeClaims)||!s.challengeClaims.every(challengeReceiptId)))throw Error("invalid challenge claims");
 if(s.quests.periods!==undefined&&(!obj(s.quests.periods)||Object.values(s.quests.periods).some(r=>!obj(r)||typeof r.key!=='string'||!num(r.kills)||["boss","rebirth"].some(k=>r[k]!==undefined&&!num(r[k])))))throw Error('invalid quest periods');
 if(!Array.isArray(s.collections)||s.guild.achievements!==undefined&&!Array.isArray(s.guild.achievements))throw Error('invalid collections');
 for(const rows of [s.inventory,Object.values(s.equipment),s.pendingLoot,s.warehouse])for(let e of rows){if(e.pendingReforge!==undefined&&!validReforgeOffer(e))delete e.pendingReforge;if(e.lucky!==undefined&&typeof e.lucky!=='boolean')throw Error('invalid luck');if(e.excellent!==undefined&&(!obj(e.excellent)||Object.keys(e.excellent).length!==1||Object.keys(e.excellent).some(k=>!Object.prototype.hasOwnProperty.call(excellentOptions,k)||e.excellent[k]!==excellentOptions[k]))||e.lifeBonus!==undefined&&(!Number.isInteger(e.lifeBonus)||e.lifeBonus<0||e.lifeBonus>5))throw Error('invalid special gear');if(e.roll!==undefined&&(!Number.isFinite(e.roll)||e.roll<=0)||e.affixes!==undefined&&(!obj(e.affixes)||Object.values(e.affixes).some(v=>!num(v)))||e.specials!==undefined&&(!Array.isArray(e.specials)||new Set(e.specials).size!==e.specials.length||e.specials.some(k=>!Object.prototype.hasOwnProperty.call(specialAffixes,k))))throw Error('invalid gear stats')}

 if(s.wing&&s.wing.tier!==undefined&&(!Number.isInteger(s.wing.tier)||s.wing.tier<1||s.wing.tier>5))throw Error('invalid wing tier');s.version=2.9;s.registry=s.registry||{};if(!obj(s.registry)||Object.values(s.registry).some(r=>!obj(r)||typeof r.uid!=='string'||!Object.prototype.hasOwnProperty.call(DATA.items,r.item)||r.history!==undefined&&!Array.isArray(r.history)))throw Error('invalid registry');s.stats=s.stats||{explored:['lorencia'],bosses:0,dungeons:0};s.history=Array.isArray(s.history)?s.history.slice(0,100):[];s.settings=normalizeSettings(s.settings);preserveDiscovery(s);return s;
}
// Independent local trade ledger foundation; no trade issuance UI in R40.
const TRADE_LEDGER_KEY='ashen_expedition_trade_ledger_v1';
function readTradeLedger(){let raw=localStorage.getItem(TRADE_LEDGER_KEY);if(raw===null)return {version:1,outgoing:[],claimed:[]};let l=JSON.parse(raw);if(!l||l.version!==1||!['outgoing','claimed'].every(k=>Array.isArray(l[k])&&l[k].every(v=>typeof v==='string'&&v.length>0)))throw Error('invalid trade ledger');return {version:1,outgoing:Array.from(new Set(l.outgoing)),claimed:Array.from(new Set(l.claimed)),gifts:tradeGiftRecords(l.gifts,l.outgoing)}}
const TRADE_ID_KEY='ashen_expedition_trade_identity_v1';
function tradeIdentity(){let id=localStorage.getItem(TRADE_ID_KEY);if(id!==null){if(!/^EX-[0-9A-F]{32}$/.test(id))throw Error('invalid trade identity');return id}let bytes=new Uint8Array(16);if(typeof crypto==='undefined'||!crypto.getRandomValues)throw Error('secure random unavailable');crypto.getRandomValues(bytes);id='EX-'+Array.from(bytes,b=>('0'+b.toString(16)).slice(-2)).join('').toUpperCase();localStorage.setItem(TRADE_ID_KEY,id);if(localStorage.getItem(TRADE_ID_KEY)!==id)throw Error('identity write failed');return id}
// R378: portable identity and replay ledger; local ledger remains the anti-rollback authority.
function validatePortableTrade(b){if(!b||b.format!=='ember-trade-backup'||b.version!==1||typeof b.identity!=='string'||!/^EX-[0-9A-F]{32}$/.test(b.identity)||!b.ledger||b.ledger.version!==1||!['outgoing','claimed'].every(k=>Array.isArray(b.ledger[k])&&b.ledger[k].every(v=>typeof v==='string'&&v.length>0)))throw Error('invalid portable trade');tradeGiftRecords(b.ledger.gifts,b.ledger.outgoing);return b}
function snapshotPortableTrade(s){capturePermanentHonors(s,honorHistory(s));let id=localStorage.getItem(TRADE_ID_KEY);if(id!==null){if(s.portableTrade)rememberHonorIdentity(s,s.portableTrade.identity);rememberHonorIdentity(s,id);s.portableTrade=tradeBackup();}else if(s.portableTrade)throw Error('missing local identity');return s}
function restorePortableTrade(s,allowReplace=false){let b=s.portableTrade;if(!b)return s;validatePortableTrade(b);validateHonorHistory(s);let id=localStorage.getItem(TRADE_ID_KEY),l=readTradeLedger();if(id!==null&&id!==b.identity){if(!allowReplace||!/^EX-[0-9A-F]{32}$/.test(id)||l.outgoing.length||l.claimed.length||Object.prototype.hasOwnProperty.call(honorAwards,id))throw Error('identity mismatch');}else if(id===null&&(l.outgoing.length||l.claimed.length))throw Error('missing identity');let merged={version:1,outgoing:[...new Set(l.outgoing.concat(b.ledger.outgoing))],claimed:[...new Set(l.claimed.concat(b.ledger.claimed))],gifts:Object.assign(Object.create(null),l.gifts,tradeGiftRecords(b.ledger.gifts,b.ledger.outgoing))};let old=localStorage.getItem(TRADE_LEDGER_KEY),raw=JSON.stringify(merged);try{if(id!==b.identity)localStorage.setItem(TRADE_ID_KEY,b.identity);if(old!==raw)localStorage.setItem(TRADE_LEDGER_KEY,raw);if(localStorage.getItem(TRADE_ID_KEY)!==b.identity||localStorage.getItem(TRADE_LEDGER_KEY)!==raw)throw Error('portable write failed')}catch(e){try{if(id===null)localStorage.removeItem(TRADE_ID_KEY);else localStorage.setItem(TRADE_ID_KEY,id);if(old===null)localStorage.removeItem(TRADE_LEDGER_KEY);else localStorage.setItem(TRADE_LEDGER_KEY,old)}catch(_){}throw e}rememberHonorIdentity(s,b.identity);return s}
function tradeBackup(){return {format:'ember-trade-backup',version:1,identity:tradeIdentity(),ledger:readTradeLedger()}}
function mergeTradeBackup(b){if(!b||b.format!=='ember-trade-backup'||b.version!==1||typeof b.identity!=='string'||!/^EX-[0-9A-F]{32}$/.test(b.identity)||!b.ledger||b.ledger.version!==1||!['outgoing','claimed'].every(k=>Array.isArray(b.ledger[k])&&b.ledger[k].every(v=>typeof v==='string'&&v.length>0)))throw Error('invalid backup');let id=localStorage.getItem(TRADE_ID_KEY),l=readTradeLedger();if(id!==null&&id!==b.identity)throw Error('identity mismatch');if(id===null&&(l.outgoing.length||l.claimed.length))throw Error('missing identity');let merged={version:1,outgoing:Array.from(new Set(l.outgoing.concat(b.ledger.outgoing))),claimed:Array.from(new Set(l.claimed.concat(b.ledger.claimed))),gifts:Object.assign(Object.create(null),l.gifts,tradeGiftRecords(b.ledger.gifts,b.ledger.outgoing))};if(id===null){localStorage.setItem(TRADE_ID_KEY,b.identity);if(localStorage.getItem(TRADE_ID_KEY)!==b.identity)throw Error('identity write failed')}let raw=JSON.stringify(merged);localStorage.setItem(TRADE_LEDGER_KEY,raw);if(localStorage.getItem(TRADE_LEDGER_KEY)!==raw)throw Error('ledger write failed');return merged}
function exportTradeBackup(){try{let blob=new Blob([JSON.stringify(tradeBackup(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ember-trade-backup.json';a.click();URL.revokeObjectURL(url)}catch(e){alert(uiText("trade88.backup.trade.export","交易備份失敗，請保留原始資料。"))}}
function importTradeBackup(file,returnTab="trade"){if(!file)return;if(file.size>10*1024*1024){alert(uiText("trade88.backup.trade.size","交易備份超過 10 MB，請確認檔案。"));return}let r=new FileReader();r.onerror=()=>alert(uiText("trade88.backup.trade.read","無法讀取交易備份。"));r.onload=()=>{try{if(combatLocked())throw Error('combat');if(checkExternalSave())throw Error("save conflict");let b=JSON.parse(r.result);if(!confirm(uiText("trade88.backup.trade.confirm","合併交易紀錄？已轉出的裝備將從角色資料排除，無法透過舊備份取消。")))return;let l=mergeTradeBackup(b);reconcileTradeSave(state,l);recalc();let ok=saveGame(false);renderAll();renderTab(returnTab);alert(ok?uiText("trade88.backup.trade.merged","交易紀錄已合併。"):uiText("trade88.backup.trade.mergeSave","交易紀錄已合併，但角色存檔失敗，請重新保存。"))}catch(e){alert(uiText("trade88.backup.trade.import","交易備份匯入失敗：身分不符、資料異常或正在戰鬥。"))}};r.readAsText(file)}
function tradeGiftRecords(gifts,outgoing){let result=Object.create(null);if(gifts===undefined)return result;if(!gifts||typeof gifts!=='object'||Array.isArray(gifts))throw Error('invalid gift records');for(let [id,code] of Object.entries(gifts)){if(!outgoing.includes(id)||typeof code!=='string'||code.length>512)throw Error('invalid gift record');result[id]=code}return result}
function tradeWrite(l){let raw=JSON.stringify(l);localStorage.setItem(TRADE_LEDGER_KEY,raw);if(localStorage.getItem(TRADE_LEDGER_KEY)!==raw)throw Error('交易紀錄寫入失敗')}
function tradeStackAllowed(id){let it=Object.prototype.hasOwnProperty.call(DATA.items,id)&&DATA.items[id];return !!(it&&!it.slot&&!it.bound&&(isPotion(id)||it.type==='material'||it.type==='gem'||['goldenBox','trialSeal'].includes(id)))}
let lastTradeClaim=null;
function tradeSave(){if(!saveGame(false,'物品交易'))throw Error('交易存檔失敗，物品已還原');}
function tradeStackSend(uidValue,to,qty){if(combatLocked())throw Error('請先停止戰鬥');let own=tradeIdentity();to=String(to||'').trim().toUpperCase();let e=state.inventory.find(v=>v.uid===uidValue);if(!e||e.locked||e.favorite||e.bound||!tradeStackAllowed(e.item)||!Number.isSafeInteger(qty)||qty<1||qty>e.qty||qty>stackLimit(e.item))throw Error('物品或數量不符合資格');let bytes=new Uint8Array(16);crypto.getRandomValues(bytes);let id='EX-'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase(),code='EEG2:'+JSON.stringify({from:own,to,id,item:e.item,qty});tradeGiftParse(code);let inv=state.inventory.slice(),before=e.qty;try{e.qty-=qty;if(!e.qty)state.inventory=state.inventory.filter(v=>v!==e);tradeSave();return code}catch(err){e.qty=before;state.inventory=inv;throw err}}
function tradeStackReceive(x){let inv=state.inventory.map(e=>({...e}));try{if(!giveItem(x.item,x.qty,{source:'玩家贈送',map:currentMap().name}))throw Error('背包已滿');tradeSave();return {item:x.item,qty:x.qty}}catch(err){state.inventory=inv;throw err}}
function tradeGiftParse(code){if(typeof code!=='string'||code.length>512||!/^EEG[123]:/.test(code.trim()))throw Error('贈送碼格式錯誤');let x=JSON.parse(code.trim().slice(5));if(code.trim().startsWith('EEG2:')){if(!x||!/^EX-[0-9A-F]{32}$/.test(x.from)||!/^EX-[0-9A-F]{32}$/.test(x.to)||x.from===x.to||!/^EX-[0-9A-F]{32}$/.test(x.id)||typeof x.item!=='string'||!tradeStackAllowed(x.item)||!Number.isSafeInteger(x.qty)||x.qty<1||x.qty>stackLimit(x.item))throw Error('不支援的贈送資料');return {...x,stack:true}}if(!x||!/^EX-[0-9A-F]{32}$/.test(x.from)||!/^EX-[0-9A-F]{32}$/.test(x.to)||x.from===x.to||!/^EX-[0-9A-F]{32}$/.test(x.id)||typeof x.item!=='string'||!Object.prototype.hasOwnProperty.call(DATA.items,x.item)||!Number.isInteger(x.roll)||x.roll<90||x.roll>110||tradeEligibility({item:x.item,qty:1,affixes:x.affixes,...(code.trim().startsWith('EEG3:')?tradeGearFields(x):{})}))throw Error('不支援的贈送資料');return {...x,stack:false,...(code.trim().startsWith('EEG3:')?tradeGearFields(x):{enhance:0,pity:0,specials:[],lucky:false,lifeBonus:0,excellent:undefined})}}
function tradeGiftSend(id,to){if(combatLocked())throw Error('請先停止戰鬥');let own=tradeIdentity();to=String(to||'').trim().toUpperCase();if(!/^EX-[0-9A-F]{32}$/.test(to)||to===own)throw Error('接收者識別碼錯誤');let l=readTradeLedger(),e=state.inventory.find(x=>x.uid===id);if(l.outgoing.includes(id)||tradeEligibility(e))throw Error('裝備不符合贈送資格');let roll=Math.round((e.roll||1)*100);let bytes=new Uint8Array(16);crypto.getRandomValues(bytes);let code='EEG3:'+JSON.stringify({from:own,to,id:'EX-'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase(),item:e.item,roll,affixes:e.affixes||{},...tradeGearFields(e)});tradeGiftParse(code);let inv=state.inventory.slice(),had=Object.prototype.hasOwnProperty.call(state.registry,id),entry=state.registry[id];try{state.inventory=state.inventory.filter(v=>v!==e);delete state.registry[id];tradeSave();return code}catch(err){state.inventory=inv;if(had)state.registry[id]=entry;throw err}}
function tradeGiftCheck(code){let x=tradeGiftParse(code),own=localStorage.getItem(TRADE_ID_KEY);if(x.to!==own)throw Error('非指定接收者');if(lastTradeClaim===own+':'+x.id||readTradeLedger().claimed.includes(x.id))throw Error('已領取');if(!canReceive(x.item,x.stack?x.qty:1))throw Error('背包已滿');return x}
function tradeGiftReceive(code){if(combatLocked())throw Error('請先停止戰鬥');let x=tradeGiftCheck(code),result;if(x.stack){result=tradeStackReceive(x)}else{let id='GIFT-'+x.id.slice(3);if(state.registry[id]||state.inventory.some(e=>e.uid===id))throw Error('已存在的裝備');let e={uid:id,item:x.item,qty:1,...tradeGearFields(x),roll:x.roll/100,affixes:{...(x.affixes||{})},origin:{source:'玩家贈送',map:currentMap().name},created:now(),history:[]},inv=state.inventory.slice();try{state.inventory.push(e);state.registry[id]={uid:id,item:e.item,created:e.created,origin:e.origin,status:'owned'};tradeSave();result=e}catch(err){state.inventory=inv;delete state.registry[id];throw err}}lastTradeClaim=x.to+':'+x.id;return result}
function showGiftCode(code){showModal('贈送碼','<p>'+escapeLog(uiText("service.ui.trade.giftHelp","物品已轉出。請立即複製贈送碼並交給接收者；新贈送碼不保存，關閉視窗或重新整理後無法取回。"))+'</p><textarea id="giftCode" readonly rows="5" style="width:100%"></textarea><button id="giftCopy">'+escapeLog(uiText("service.ui.trade.copy","複製贈送碼"))+'</button><p id="giftResult" role="status"></p>',true);bindShareCopy('giftCode','giftResult','giftCopy',code)}
function wireTradeGifts(){document.querySelectorAll('[data-stack-send]').forEach(b=>b.onclick=()=>{try{let e=state.inventory.find(v=>v.uid===b.dataset.stackSend),qty=Number(b.parentElement.querySelector('input').value),to=$('tradeRecipient').value;if(!e||!confirm(combatMessage("trade88.confirm.stack","贈送 {item} ×{qty}？轉出後請立即複製贈送碼。",{item:itemDisplayName(e.item),qty})))return;let code=tradeStackSend(e.uid,to,qty);renderAll();renderTab('trade');showGiftCode(code)}catch(e){alert(tradeMessage(e.message))}});if($("tradeRecipient"))$("tradeRecipient").oninput=()=>{tradeRecipientDraft=$("tradeRecipient").value};document.querySelectorAll('[data-gift-send]').forEach(b=>b.onclick=()=>{try{let e=state.inventory.find(v=>v.uid===b.dataset.giftSend),to=$('tradeRecipient').value.trim().toUpperCase();if(!e||tradeEligibility(e))throw Error('裝備不符合資格');if(!confirm(combatMessage("trade88.confirm.gear","贈送 {item} 給 {to}？轉出後不可取消，請立即複製贈送碼。",{item:itemName(e),to})))return;let code=tradeGiftSend(e.uid,to);renderAll();renderTab('trade');showGiftCode(code)}catch(e){alert(tradeMessage(e.message))}});document.querySelectorAll('[data-gift-copy]').forEach(b=>b.onclick=()=>{try{showGiftCode(readTradeLedger().gifts[b.dataset.giftCopy])}catch(e){alert(tradeMessage(e.message))}});if($('giftReceive'))$('giftReceive').onclick=()=>{try{let code=$('giftInput').value,x=tradeGiftCheck(code);if(!confirm(combatMessage("trade88.confirm.receive","領取 {item}？",{item:x.stack?itemDisplayName(x.item)+' ×'+x.qty:gearShareText({...x,roll:x.roll/100,qty:1})})))return;tradeGiftReceive(code);renderAll();renderTab('trade');alert(uiText("trade88.receive","已領取物品。"))}catch(e){alert(tradeMessage(e.message))}}}
function tradeGiftAffixes(e){let a=e.affixes;if(a===undefined)return true;if(!a||typeof a!=='object'||Array.isArray(a))return false;let entries=Object.entries(a),n=({common:0,uncommon:1,rare:2,epic:3,legendary:4,divine:5})[DATA.items[e.item].rarity]||0;return entries.length<=n&&entries.every(([k,v])=>['str','agi','int','vit','spi','crit','mastery'].includes(k)&&Number.isInteger(v)&&v>=1&&v<=n+1)}
function tradeGearFields(e){return {enhance:e.enhance===undefined?0:e.enhance,pity:e.pity===undefined?0:e.pity,specials:e.specials===undefined?[]:e.specials,lucky:e.lucky===undefined?false:e.lucky,lifeBonus:e.lifeBonus===undefined?0:e.lifeBonus,excellent:e.excellent}}
function tradeEligibility(e){if(!e||!Object.prototype.hasOwnProperty.call(DATA.items,e.item)||!DATA.items[e.item].slot||e.qty!==1)return '非單件裝備';if(validReforgeOffer(e))return '尚有付費重鑄預覽';if(e.requirement!==undefined)return '新版限制裝備暫不支援贈送';if(e.locked||e.favorite)return '鎖定或收藏';if(e.gem)return '尚有鑲嵌';if(e.bound||DATA.items[e.item].bound)return '綁定裝備';let f=tradeGearFields(e);if(!['common','uncommon','rare','epic','legendary'].includes(DATA.items[e.item].rarity)||!tradeGiftAffixes(e)||!Number.isSafeInteger(f.enhance)||f.enhance<0||!Number.isInteger(f.pity)||f.pity<0||f.pity>5||typeof f.lucky!=='boolean'||!Number.isInteger(f.lifeBonus)||f.lifeBonus<0||f.lifeBonus>5||!Array.isArray(f.specials)||f.specials.length>2||new Set(f.specials).size!==f.specials.length||f.specials.some(k=>!Object.prototype.hasOwnProperty.call(specialAffixes,k))||f.excellent!==undefined&&(!f.excellent||typeof f.excellent!=='object'||Array.isArray(f.excellent)||Object.keys(f.excellent).length!==1||Object.keys(f.excellent).some(k=>!Object.prototype.hasOwnProperty.call(excellentOptions,k)||f.excellent[k]!==excellentOptions[k])))return '裝備資料不符合資格';return ''}
function tradeListingText(e){if(tradeEligibility(e))return '';return '【燼途紀元｜裝備交易交流】\n'+gearShareText(e)+'\n僅為刊登資訊，不會轉移物品；請勿付款或提供存檔。'}
function openTradeListing(id){let e=state.inventory.find(x=>x.uid===id);let value;try{if(readTradeLedger().outgoing.includes(id))return;value=tradeListingText(e)}catch(err){return}if(!value)return;showModal('裝備刊登','<p>'+escapeLog(uiText("service.ui.trade.listingHelp","此刊登文字不會轉移裝備；贈送請使用交易頁面。"))+'</p><textarea id="tradeListingText" readonly rows="9" style="width:100%"></textarea><button id="tradeListingCopy">'+escapeLog(uiText("service.ui.trade.listingCopy","複製刊登文字"))+'</button><p id="tradeListingResult" role="status"></p><a class="discord-button" href="https://discord.gg/pMu4SHqDgN" target="_blank" rel="noopener noreferrer"><svg class="discord-mark" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="currentColor"><path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515c-.21.375-.456.88-.625 1.28a18.27 18.27 0 0 0-5.614 0 12.4 12.4 0 0 0-.625-1.28A19.74 19.74 0 0 0 3.68 4.373C.586 8.947-.252 13.408.167 17.806a19.91 19.91 0 0 0 5.993 3.03c.483-.655.914-1.35 1.285-2.08a12.8 12.8 0 0 1-2.024-.966c.17-.125.336-.255.496-.389 3.903 1.814 8.14 1.814 11.997 0 .162.134.328.264.496.389-.647.38-1.325.705-2.027.968.371.728.8 1.424 1.285 2.078a19.86 19.86 0 0 0 5.993-3.028c.492-5.1-.838-9.52-3.344-13.438ZM8.02 15.102c-1.17 0-2.12-1.06-2.12-2.361 0-1.302.93-2.363 2.12-2.363 1.2 0 2.15 1.07 2.13 2.363 0 1.3-.94 2.36-2.13 2.36Zm7.96 0c-1.17 0-2.12-1.06-2.12-2.361 0-1.302.93-2.363 2.12-2.363 1.2 0 2.15 1.07 2.13 2.363 0 1.3-.93 2.36-2.13 2.36Z"/></svg><span>'+escapeLog(uiText("trade88.discord","前往 Discord"))+'</span></a>',true);bindShareCopy('tradeListingText','tradeListingResult','tradeListingCopy',value)}
function tradeMessage(reason){switch(reason){case "識別碼格式不正確":return uiText("trade88.reason.format","識別碼格式不正確");case "請先建立自己的交易身分":return uiText("trade88.reason.own","請先建立自己的交易身分");case "不可指定自己為接收者":return uiText("trade88.reason.self","不可指定自己為接收者");case "格式符合；離線無法驗證對方身分或是否存在":return uiText("trade88.reason.offline","格式符合；離線無法驗證對方身分或是否存在");case "非單件裝備":return uiText("trade88.reason.single","非單件裝備");case "尚有付費重鑄預覽":return uiText("trade88.reason.reforge","尚有付費重鑄預覽");case "新版限制裝備暫不支援贈送":return uiText("trade88.reason.requirement","新版限制裝備暫不支援贈送");case "鎖定或收藏":return uiText("trade88.reason.locked","鎖定或收藏");case "尚有鑲嵌":return uiText("trade88.reason.gem","尚有鑲嵌");case "綁定裝備":return uiText("trade88.reason.bound","綁定裝備");case "裝備資料不符合資格":return uiText("trade88.reason.invalidGear","裝備資料不符合資格");case "已轉出":return uiText("trade88.reason.sent","已轉出");case "贈送碼格式錯誤":return uiText("trade88.reason.badGift","贈送碼格式錯誤");case "不支援的贈送資料":return uiText("trade88.reason.unsupported","不支援的贈送資料");case "請先停止戰鬥":return uiText("trade88.reason.combat","請先停止戰鬥");case "接收者識別碼錯誤":return uiText("trade88.reason.recipient","接收者識別碼錯誤");case "裝備不符合贈送資格":return uiText("trade88.reason.gearGift","裝備不符合贈送資格");case "裝備不符合資格":return uiText("trade88.reason.gear","裝備不符合資格");case "已存在的裝備":return uiText("trade88.reason.exists","已存在的裝備");case "物品或數量不符合資格":return uiText("trade88.reason.qty","物品或數量不符合資格");case "背包已滿":return uiText("trade88.reason.full","背包已滿");case "交易存檔失敗，物品已還原":return uiText("trade88.reason.save","交易存檔失敗，物品已還原");case "非指定接收者":return uiText("trade88.reason.wrong","非指定接收者");case "已領取":return uiText("trade88.reason.claimed","已領取");case "交易身分異常":return uiText("trade88.reason.identity","交易身分異常");case "invalid trade ledger":return uiText("trade88.reason.ledger","交易紀錄異常，請保留原始資料。");case "invalid trade identity":case "secure random unavailable":case "identity write failed":return uiText("trade88.reason.identityFail","交易身分無法讀取或保存。");default:return uiText("trade88.reason.unknown","交易操作失敗，請檢查資料後重試。");}}
function tradeRecipientStatus(value,own){let id=String(value||'').trim().toUpperCase();if(!/^EX-[0-9A-F]{32}$/.test(id))return '識別碼格式不正確';if(!/^EX-[0-9A-F]{32}$/.test(own||''))return '請先建立自己的交易身分';if(id===own)return '不可指定自己為接收者';return '格式符合；離線無法驗證對方身分或是否存在'}
let tradePage=0,tradeEligibleOnly=false,tradeRecipientDraft="";
function tradePanel(){let ledger;try{ledger=readTradeLedger()}catch(e){return '<div class="notice">'+escapeLog(uiText("trade88.ledgerError","交易紀錄異常，請保留原始資料；目前無法檢視交易紀錄。"))+'</div>'}let identity;try{identity=localStorage.getItem(TRADE_ID_KEY)===null?uiText("service.ui.trade.identityMissing","尚未建立交易身分"):tradeIdentity()}catch(e){identity=uiText("service.ui.trade.identityError","無法建立或讀取交易身分，請保留原始資料")}let rows=sortedItems(state.inventory.filter(e=>DATA.items[e.item]?.slot),bagSort).map(x=>x.e),blocked=new Set(ledger.outgoing);let total=rows.length,eligible=rows.filter(e=>!blocked.has(e.uid)&&!tradeEligibility(e)).length;if(tradeEligibleOnly)rows=rows.filter(e=>!blocked.has(e.uid)&&!tradeEligibility(e));let pages=Math.max(1,Math.ceil(rows.length/50));tradePage=Math.max(0,Math.min(tradePage,pages-1));let visible=rows.slice(tradePage*50,tradePage*50+50),nav=pages>1?'<div class="batch-panel"><button id="tradePrev" '+(tradePage===0?'disabled':'')+'>'+uiText('trade.tradePrev','上一頁')+'</button> <span>'+(tradePage+1)+' / '+pages+'</span> <button id="tradeNext" '+(tradePage===pages-1?'disabled':'')+'>'+uiText('trade.tradeNext','下一頁')+'</button></div>':'';return '<div class="notice">'+escapeLog(uiText("service.ui.trade.warning","交易交割測試 · 可刊登或贈送普通至傳說裝備（含強化及特殊屬性）。新交易僅保存物品變動，不保存贈送碼。請勿付款。"))+'</div><div class="batch-panel"><strong>'+escapeLog(uiText("service.ui.trade.identity","本機交易身分"))+'</strong><p><input readonly aria-label="'+escapeLog(uiText("trade88.idLabel","交易識別碼"))+'" value="'+escapeLog(identity)+'" style="width:100%;box-sizing:border-box"></p><small>'+escapeLog(uiText("service.ui.trade.identityHelp","可選取複製；新版 JSON 可跨裝置繼承身分；有交易紀錄的不同身分不可混用。"))+'</small><hr><strong>'+escapeLog(uiText("service.ui.trade.oldLedger","舊版交易紀錄（不再新增）"))+'</strong><p>'+escapeLog(combatMessage("service.ui.trade.ledgerCounts","已轉出 UID：{sent} · 已領取紀錄：{claimed}",{sent:blocked.size,claimed:new Set(ledger.claimed).size}))+'</p><button id="tradeRefresh">'+uiText('trade.tradeRefresh','重新檢查')+'</button><button id="tradeCreate">'+uiText('trade.tradeCreate','建立交易身分')+'</button><button id="tradeExport">'+uiText('trade.tradeExport','匯出交易備份')+'</button><label>'+escapeLog(uiText("trade88.mergeLabel","合併交易備份"))+' <input id="tradeImport" type="file" accept=".json,application/json"></label><small>'+escapeLog(uiText("service.ui.trade.backupHelp","僅合併相同身分的紀錄；請勿分享備份。新裝置請先匯入交易備份再建立交易身分。"))+'</small></div><h4>'+escapeLog(uiText("service.ui.trade.receive","領取贈送物品"))+'</h4><div class="batch-panel"><label for="giftInput">'+escapeLog(uiText("service.ui.trade.code","贈送碼"))+'</label><textarea id="giftInput" rows="3" maxlength="512" style="width:100%;box-sizing:border-box"></textarea><button id="giftReceive">'+uiText('trade.giftReceive','預覽並領取')+'</button></div><details><summary>'+escapeLog(uiText("service.ui.trade.oldCodes","舊版贈送碼（可補交）"))+'</summary>'+Object.entries(ledger.gifts||{}).map(([id,code])=>'<p><button data-gift-copy="'+escapeLog(id)+'">'+escapeLog(uiText("service.ui.trade.copyAgain","重新複製贈送碼"))+'</button></p>').join('')+'</details><h4>'+escapeLog(uiText("service.ui.trade.preview","接收者資格預覽"))+'</h4><div class="batch-panel"><label for="tradeRecipient">'+escapeLog(uiText("service.ui.trade.recipient","接收者識別碼"))+'</label><input id="tradeRecipient" maxlength="35" autocomplete="off" placeholder="EX-…" value="'+escapeLog(tradeRecipientDraft)+'"><button id="tradeRecipientCheck">'+uiText('trade.tradeRecipientCheck','檢查格式')+'</button><p id="tradeRecipientResult" aria-live="polite">'+escapeLog(uiText("service.ui.trade.checkHelp","僅檢查格式，不會轉移裝備。"))+'</p></div><h4>'+escapeLog(uiText("service.ui.trade.stack","堆疊物品贈送"))+'</h4><p class="muted">'+escapeLog(uiText("service.ui.trade.stackHelp","未綁定材料、藥水、寶石、黃金寶箱及血色試煉入場券；請先移入背包。"))+'</p>'+state.inventory.filter(e=>tradeStackAllowed(e.item)&&!e.locked&&!e.favorite&&!e.bound).map(e=>'<div class="itemrow"><span>'+itemLabel(e)+' ×'+e.qty+'</span><div class="batch-panel"><input type="number" min="1" max="'+e.qty+'" value="1" aria-label="'+escapeLog(uiText("trade88.qtyLabel","贈送數量"))+'"><button data-stack-send="'+escapeLog(e.uid)+'">'+escapeLog(uiText("service.ui.trade.send","贈送"))+'</button></div></div>').join('')+'<h4>'+escapeLog(uiText("service.ui.trade.gear","背包裝備資格預覽"))+'</h4><p class="muted">'+escapeLog(uiText("service.ui.trade.gearHelp","穿戴、倉庫及補領裝備不在候選清單；須先移入背包。"))+'</p>'+ '<div class="batch-panel"><label><input type="checkbox" id="tradeEligibleOnly" '+(tradeEligibleOnly?'checked':'')+'> '+escapeLog(uiText("trade88.eligibleOnly","僅顯示符合資格"))+'</label><small>'+escapeLog(combatMessage("trade88.count.eligible","符合 {eligible} / {total} 件",{eligible,total}))+'</small></div>'+ (rows.length?'<p>'+escapeLog(combatMessage("trade88.count.total","共 {count} 件裝備",{count:rows.length}))+'</p>'+nav+visible.map(e=>{let reason=blocked.has(e.uid)?'已轉出':tradeEligibility(e);return '<div class="itemrow"><div>'+itemLabel(e)+'<small>'+gearRatingText(e)+'</small></div><span class="tag">'+(reason?escapeLog(tradeMessage(reason)):uiText("service.ui.trade.eligible","符合初步資格"))+'</span>'+(!reason?'<button data-trade-listing="'+escapeLog(e.uid)+'">'+uiText('trade.list','刊登文字')+'</button><button data-gift-send="'+escapeLog(e.uid)+'">'+uiText('trade.send','贈送')+'</button>':'')+'</div>'}).join(''):'<p>'+escapeLog(uiText("service.ui.trade.empty","目前沒有符合篩選的裝備。"))+'</p>')}
function reconcileTradeSave(s,l){if(!l.outgoing.length)return 0;let blocked=new Set(l.outgoing),removed=[];let keep=e=>{if(DATA.items[e.item].slot&&blocked.has(e.uid)){removed.push(e.uid);return false}return true};for(let k of ['inventory','warehouse','pendingLoot'])if(Array.isArray(s[k])){const rows=s[k];let retained=null;for(let i=0;i<rows.length;i++){if(!(i in rows)||!keep(rows[i])){if(retained===null)retained=rows.slice(0,i)}else if(retained!==null)retained.push(rows[i])}if(retained!==null)s[k]=retained;}for(let k of Object.keys(s.equipment))if(!keep(s.equipment[k]))delete s.equipment[k];for(let id of removed){if(Object.prototype.hasOwnProperty.call(s.registry,id))s.registry[id].status='traded'}return removed.length}
function checkTradeSave(s){let n=reconcileTradeSave(s,readTradeLedger());if(n)s.history=['交易紀錄比對：已排除 '+n+' 件已轉出裝備。'].concat(s.history||[]).slice(0,100);return s}
function isSaveQuota(e){return !!e&&(e.name==='QuotaExceededError'||e.name==='NS_ERROR_DOM_QUOTA_REACHED'||e.code===22||e.code===1014)}
let lastSaveFailure="";
function saveConflictError(){let e=new Error("存檔已由其他分頁更新或重置，請匯出備份後重新載入");e.name="SaveConflict";return e}
// P56: reuse only fully validated, byte-identical save evidence. Never cache a mutable character.
const saveEvidenceCache=new Map(),saveEvidenceLimit=6*1024*1024;
function cacheValidatedSaveEvidence(raw,c){
 if(!c||typeof c!=='object')throw Error('invalid save evidence');
 const summary={created:c.created,saveRevision:c.saveRevision,warehouseExpansion:c.warehouseExpansion,unlockedSlots:c.unlockedSlots,firstCharacterAt:c.firstCharacterAt,quests:{done:c.quests.done}};
 for(const key of [...receiptLists,'weeklyExpeditionReceipt','backupRewardDay','lastExportAt','dailyReward','dailyShuffle'])summary[key]=c[key];
 const evidence=JSON.parse(JSON.stringify(summary));
 if(typeof raw==='string'&&raw.length<=saveEvidenceLimit){
  saveEvidenceCache.delete(raw);saveEvidenceCache.set(raw,evidence);
  let size=0;for(const key of saveEvidenceCache.keys())size+=key.length;
  while(saveEvidenceCache.size>3||size>saveEvidenceLimit){const key=saveEvidenceCache.keys().next().value;size-=key.length;saveEvidenceCache.delete(key);}
 }
 return evidence;
}
function readSaveEvidence(raw){
 if(typeof raw!=='string')throw Error('missing save evidence');
 if(saveEvidenceCache.has(raw)){const evidence=saveEvidenceCache.get(raw);saveEvidenceCache.delete(raw);saveEvidenceCache.set(raw,evidence);return evidence;}
 return cacheValidatedSaveEvidence(raw,validateSave(JSON.parse(raw)));
}
let cachedDiskSave=null;
function diskSaveMetadata(raw){
 if(cachedDiskSave?.raw===raw)return cachedDiskSave;
 let revision=null,valid=false;
 if(raw!==null)try{revision=readSaveEvidence(raw).saveRevision;valid=true;}catch(e){}
 cachedDiskSave={raw,revision,valid};
 return cachedDiskSave;
}
function diskSaveConflict(store,current,raw){
 if(!current)return false;
 if(raw===null){
  if(!current.saveRevision)return false;
  try{
   const backup=diskSaveMetadata(store.getItem(BACKUP_KEY));
   return !backup.valid||backup.revision!==current.saveRevision;
  }catch(e){return true;}
 }
 const disk=diskSaveMetadata(raw);
 return !!disk.revision&&disk.revision!==current.saveRevision;
}
function pauseStaleSave(){auto=false;lastSaveFailure="SaveConflict";let el=$('saveState');if(el)el.textContent='存檔衝突：請匯出後重新載入';}
function checkExternalSave(){
 if(!warehouseJournalClear(localStorage)){pauseStaleSave();return true;}
 if(!state)return false;
 try{
  if(diskSaveConflict(localStorage,state,localStorage.getItem(SAVE_KEY))){
   if(lastSaveFailure!=="SaveConflict")addLog('其他分頁已更新或重置存檔，自動狩獵已停止。請匯出備份後重新載入。','bad');
   pauseStaleSave();
  }
 }catch(e){pauseStaleSave();}
 return lastSaveFailure==="SaveConflict";
}
// R401: optional asynchronous mirror, never authoritative. One in-flight and one latest pending snapshot.
const mirrorStatus={ok:0,failed:0,last:0,busy:false,pending:new Map()};
function openMirror(){return new Promise((resolve,reject)=>{const r=indexedDB.open('ember-save-mirror',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('snapshots'))r.result.createObjectStore('snapshots')};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('blocked'))})}
// R495: isolated migration staging; never changes authoritative local storage.
function splitPendingSnapshot(raw){const core=JSON.parse(raw);readSaveEvidence(raw);if(!Object.prototype.hasOwnProperty.call(core,'pendingLoot'))throw Error('missing pending loot');const position=Object.keys(core).indexOf("pendingLoot"),pending=JSON.stringify(core.pendingLoot);delete core.pendingLoot;return {core:JSON.stringify(core),pending,position,digest:importDigest(raw),revision:core.saveRevision}}
function joinPendingSnapshot(parts){const core=JSON.parse(parts.core);if(Object.prototype.hasOwnProperty.call(core,'pendingLoot')||core.saveRevision!==parts.revision)throw Error('invalid split core');core.pendingLoot=JSON.parse(parts.pending);const raw=JSON.stringify(core);validateSave(JSON.parse(raw));return raw}
// R499: reconstruct the exact serialized snapshot without relying on a local copy.
function reconstructPendingRaw(slot,entry){if(!entry||entry.slot!==slot||!Number.isInteger(entry.position))throw Error('invalid stage identity');const core=JSON.parse(entry.core),keys=Object.keys(core);if(entry.position<0||entry.position>keys.length||Object.prototype.hasOwnProperty.call(core,'pendingLoot')||core.saveRevision!==entry.revision)throw Error('invalid stage metadata');const pairs=Object.entries(core);pairs.splice(entry.position,0,['pendingLoot',JSON.parse(entry.pending)]);return JSON.stringify(Object.fromEntries(pairs))}
function readIndependentPending(slot,entry){const raw=reconstructPendingRaw(slot,entry);if(importDigest(raw)!==entry.digest)throw Error('stage checksum mismatch');validateSave(JSON.parse(raw));return raw}
function shouldStagePending(raw){return typeof raw==='string'&&raw.length>=512*1024}
// P58: the independent split snapshot is supplementary, not the authoritative save or rolling mirror.
const pendingStageStatus={ok:0,failed:0,skipped:0,attemptAt:new Map(),totalMs:0,maxMs:0};
const PENDING_STAGE_INTERVAL=60000;
function reservePendingStage(entry){if(!shouldStagePending(entry.raw))return false;const previous=pendingStageStatus.attemptAt.get(entry.slot),at=entry.at;if(previous!==undefined&&at>=previous&&at-previous<PENDING_STAGE_INTERVAL){pendingStageStatus.skipped++;return false;}pendingStageStatus.attemptAt.set(entry.slot,at);return true;}
// R500: independently stored payload and metadata, committed in the same IDB transaction.
function pendingStageRecords(entry){const {pending,...meta}=entry;return {meta,payload:{slot:meta.slot,revision:meta.revision,digest:meta.digest,pending}}}
function combinePendingStageRecords(meta,payload){if(!meta||!payload||meta.slot!==payload.slot||meta.revision!==payload.revision||meta.digest!==payload.digest||typeof payload.pending!=='string')throw Error('split records mismatch');return {...meta,pending:payload.pending}}
async function stagePendingSnapshot(slot,raw){const parts=splitPendingSnapshot(raw),restored=reconstructPendingRaw(slot,{...parts,slot});if(restored!==raw)throw Error('split mismatch');const db=await openMirror();try{await new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readwrite'),os=tx.objectStore('snapshots'),key=mirrorSlotKey(slot)+'-pending-stage';const entry={...parts,slot};const {meta,payload}=pendingStageRecords(entry);for(const [k,v] of [[key+'-meta',meta],[key+'-payload',payload]]){os.put(v,k);const r=os.get(k);r.onsuccess=()=>{if(!r.result||Object.keys(v).some(f=>r.result[f]!==v[f]))tx.abort()}};os.delete(key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||Error('stage error'));tx.onabort=()=>reject(tx.error||Error('stage aborted'))});return true}finally{db.close()}}
// R497: read-only startup verification; local save remains authoritative.
function verifyPendingStage(slot,raw,entry){if(!entry||entry.slot!==slot||entry.digest!==importDigest(raw))return false;try{const expected=splitPendingSnapshot(raw);return entry.core===expected.core&&entry.pending===expected.pending&&entry.revision===expected.revision&&(entry.position===undefined?!!joinPendingSnapshot(entry):readIndependentPending(slot,entry)===raw)}catch(e){return false}}
const pendingReadStatus={ok:0,miss:0,failed:0,stale:0,missing:0};
// R503: read the independent pair in one consistent readonly transaction.
function selectPendingStage(meta,payload,legacy){if(meta!==undefined||payload!==undefined)return combinePendingStageRecords(meta,payload);return legacy}
async function readPendingStage(slot){let db;try{db=await openMirror();return await new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readonly'),os=tx.objectStore('snapshots'),key=mirrorSlotKey(slot)+'-pending-stage',values=[];for(const [i,suffix] of ['', '-meta','-payload'].entries()){const r=os.get(key+suffix);r.onsuccess=()=>{values[i]=r.result}}tx.oncomplete=()=>{try{resolve(selectPendingStage(values[1],values[2],values[0]))}catch(e){reject(e)}};tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('read aborted'))});}finally{if(db)db.close()}}
function chooseVerifiedPendingRaw(slot,raw,entry){try{const restored=readIndependentPending(slot,entry);return restored===raw?restored:raw}catch(e){return raw}}
function inspectPendingStage(slot,raw,entry){try{const restored=readIndependentPending(slot,entry);if(restored===raw)return {ok:true,raw:restored};}catch(e){}return {ok:false,raw}}
function classifyPendingStage(slot,raw,entry){if(entry===undefined||entry===null)return {status:'missing',raw};const metadata=diskSaveMetadata(raw);if(metadata.valid&&entry.slot===slot&&typeof entry.revision==='string'&&entry.revision!==metadata.revision)return {status:'stale',raw};const selected=inspectPendingStage(slot,raw,entry);return {status:selected.ok?'ok':'miss',raw:selected.raw};}
async function checkPendingStage(slot,raw){if(!shouldStagePending(raw)||typeof indexedDB==='undefined')return raw;try{const entry=await readPendingStage(slot);if(localStorage.getItem(characterStorageKeys(slot).main)!==raw)return null;const result=classifyPendingStage(slot,raw,entry);pendingReadStatus[result.status]++;return result.raw}catch(e){pendingReadStatus.failed++;return raw}}

let quotaReliefBusy=false;
// R494: never discard a local backup unless the durable archive matches all identity fields.
function verifiedArchiveEntry(actual,expected){return !!actual&&actual.raw===expected.raw&&actual.digest===expected.digest&&actual.slot===expected.slot&&actual.revision===expected.revision&&actual.at===expected.at;}

async function relieveSaveQuota(slot,main,backup){
 if(quotaReliefBusy||backup===null||typeof indexedDB==='undefined')return false;
 quotaReliefBusy=true;let db;
 try{const keys=characterStorageKeys(slot);const validated=validateSave(JSON.parse(backup));db=await openMirror();
 const entry={raw:backup,revision:validated.saveRevision,at:Date.now(),slot,digest:importDigest(backup)};
 await new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readwrite'),os=tx.objectStore('snapshots'),key=mirrorSlotKey(slot)+'-quota-archive-'+entry.digest.replace(':','-');const prior=os.get(key);prior.onsuccess=()=>{if(prior.result&&prior.result.raw!==backup){tx.abort();return}os.put(entry,key);const r=os.get(key);r.onsuccess=()=>{if(!verifiedArchiveEntry(r.result,entry))tx.abort()}};tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('archive aborted'))});
 // Verify the committed archive in a separate transaction before freeing local capacity.
 const committed=await new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readonly'),r=tx.objectStore('snapshots').get(mirrorSlotKey(slot)+'-quota-archive-'+entry.digest.replace(':','-'));let value;r.onsuccess=()=>{value=r.result};tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('archive read aborted'))});
 if(!verifiedArchiveEntry(committed,entry))return false;
 if(!mainWritable||activeSlot!==slot||!recoveryLockValid()||localStorage.getItem(keys.main)!==main||localStorage.getItem(keys.backup)!==backup)return false;
 localStorage.removeItem(keys.backup);addLog('舊備份已安全移至 IndexedDB。','good');return true;
 }catch(e){return false}finally{if(db)db.close();quotaReliefBusy=false}
}
// Retry only ordinary checkpoints, never a failed reward or transactional operation.
async function recoverQuotaAndRetry(slot,original,main,backup,reason){
 const revision=original.saveRevision;
 if(!await relieveSaveQuota(slot,main,backup))return false;
 if(reason!=="定時檢查"&&reason!=="手動保存")return false;
 if(!mainWritable||saving||activeSlot!==slot||state!==original||state.saveRevision!==revision||!isSaveQuota({name:lastSaveFailure})||!recoveryLockValid()||localStorage.getItem(characterStorageKeys(slot).main)!==main)return false;
 return saveGame(false,"容量救援重試");
}
// R490: proactively archive large duplicate backups after a committed checkpoint.
function largeLocalBackup(raw){return typeof raw==='string'&&raw.length>=512*1024}
function archiveLargeBackup(slot,main){try{const keys=characterStorageKeys(slot),backup=localStorage.getItem(keys.backup);if(largeLocalBackup(backup)&&!quotaReliefBusy&&typeof indexedDB!=='undefined')void relieveSaveQuota(slot,main,backup)}catch(e){}}
function enqueueMirror(queue,entry){queue.set(entry.slot,entry)}
function takeMirror(queue){const key=queue.keys().next().value;const entry=queue.get(key);queue.delete(key);return entry}
function queueMirror(raw,revision){if(typeof indexedDB==='undefined')return;enqueueMirror(mirrorStatus.pending,{raw,revision,at:Date.now(),slot:activeSlot});if(!mirrorStatus.busy)drainMirror()}
// R402: six rolling hourly snapshots, atomically committed with the mirror.
function mirrorSlotKey(slot=1){if(!Number.isSafeInteger(slot)||slot<1||slot>DATA.classes.filter(c=>!c.parent).length)throw new RangeError('Invalid character slot');return 'slot'+slot}
function mirrorHistoryKey(at,slot=1){if(!Number.isFinite(at)||at<0)throw new RangeError('Invalid snapshot time');return mirrorSlotKey(slot)+'-hour-'+(Math.floor(at/3600000)%6)}
// R456: five independent ten-second buckets, preserving existing hourly backups.
function mirrorRecentKey(at,slot=1){if(!Number.isFinite(at)||at<0)throw new RangeError('Invalid snapshot time');return mirrorSlotKey(slot)+'-recent-'+(Math.floor(at/10000)%5)}
function mirrorDailyKey(at,slot=1){if(!Number.isFinite(at)||at<0)throw new RangeError("Invalid snapshot time");return mirrorSlotKey(slot)+"-day-"+(Math.floor(at/86400000)%7)}
async function drainMirror(){if(mirrorStatus.busy)return;mirrorStatus.busy=true;try{while(mirrorStatus.pending.size){const entry=takeMirror(mirrorStatus.pending);entry.digest=importDigest(entry.raw);let db;try{db=await openMirror();await new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readwrite'),store=tx.objectStore('snapshots');const verifiedPut=(key)=>{store.put(entry,key);const check=store.get(key);check.onsuccess=()=>{const v=check.result;if(!v||v.raw!==entry.raw||v.digest!==entry.digest||v.slot!==entry.slot||v.at!==entry.at){tx.abort()}}};const r=store.get(mirrorSlotKey(entry.slot));r.onsuccess=()=>{if(!r.result||r.result.at<=entry.at){verifiedPut(mirrorSlotKey(entry.slot));verifiedPut(mirrorRecentKey(entry.at,entry.slot));const dk=mirrorDailyKey(entry.at,entry.slot),d=store.get(dk);d.onsuccess=()=>{if(!d.result||Math.floor(d.result.at/86400000)<Math.floor(entry.at/86400000))verifiedPut(dk)};const key=mirrorHistoryKey(entry.at,entry.slot),h=store.get(key);h.onsuccess=()=>{if(!h.result||Math.floor(h.result.at/3600000)<Math.floor(entry.at/3600000))verifiedPut(key)}}};tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)});mirrorStatus.ok++;mirrorStatus.last=Date.now();if(reservePendingStage(entry)){const stageAt=perfClock();try{await stagePendingSnapshot(entry.slot,entry.raw);pendingStageStatus.ok++}catch(e){pendingStageStatus.failed++}finally{const ms=perfClock()-stageAt;pendingStageStatus.totalMs+=ms;pendingStageStatus.maxMs=Math.max(pendingStageStatus.maxMs,ms);}}}catch(e){mirrorStatus.failed++}finally{if(db)db.close()}}}finally{mirrorStatus.busy=false}}
// R400: bounded session-only diagnostics; no extra storage writes.
const perfSession={start:Date.now(),samples:[],count:0,failed:0,total:0,max:0,last:0,checks:0,checkMs:0,headChanged:0,largeChecks:0,skipped:0,frames:0,slowFrames:0,maxFrame:0,frameMs:0,saveStages:{}};
function recordSaveStage(name,at){const end=perfClock(),ms=Math.max(0,end-at),p=perfSession.saveStages[name]||(perfSession.saveStages[name]={count:0,total:0,max:0});p.count++;p.total+=ms;p.max=Math.max(p.max,ms);return end;}
function saveStageSummary(){return Object.entries(perfSession.saveStages).map(([k,p])=>k+' '+(p.total/p.count).toFixed(1)+' / '+p.max.toFixed(1)+' ('+p.count+')').join('；')||'無';}
function perfClock(){return typeof performance!=="undefined"&&typeof performance.now==="function"?performance.now():Date.now()}
function recordSavePerf(ms,ok,reason){let p=perfSession;p.count++;p.failed+=ok?0:1;p.total+=ms;p.max=Math.max(p.max,ms);p.last=ms;p.samples.push({at:Date.now(),ms,reason,ok});if(p.samples.length>512)p.samples.shift()}
function recordFramePerf(ms){if(ms<=0)return;let p=perfSession;p.frames++;p.frameMs+=ms;p.slowFrames+=ms>50?1:0;p.maxFrame=Math.max(p.maxFrame,ms);observeAdaptiveFrame(ms)}
function saveReasonSummary(samples){const counts=new Map();for(const sample of samples)counts.set(sample.reason,(counts.get(sample.reason)||0)+1);return [...counts].map(([reason,count])=>reason+' ×'+count).join('；')||'無';}
function performanceReport(){let p=perfSession,recent=p.samples.filter(x=>Date.now()-x.at<60000),f=x=>x.toFixed(1),last=p.samples[p.samples.length-1];return ['效能統計（本次開啟，非存檔資料）','IndexedDB 備份完成／失敗：'+mirrorStatus.ok+' / '+mirrorStatus.failed,'待補領暫存讀回符合／舊版本／未找到／不符／失敗：'+[pendingReadStatus.ok,pendingReadStatus.stale,pendingReadStatus.missing,pendingReadStatus.miss,pendingReadStatus.failed].join(' / '),'待補領分離暫存完成／失敗／略過重複：'+[pendingStageStatus.ok,pendingStageStatus.failed,pendingStageStatus.skipped].join(' / '),'分離暫存總耗時／最高 ms（含非同步等待）：'+f(pendingStageStatus.totalMs)+' / '+f(pendingStageStatus.maxMs),'IndexedDB 狀態：'+(typeof indexedDB==='undefined'?'不支援':mirrorStatus.busy?'處理中':'待命'),'統計秒數：'+Math.round((Date.now()-p.start)/1000),'存檔嘗試／失敗：'+p.count+' / '+p.failed,'最近60秒存檔：'+recent.length+(recent.length===512?'（至少）':''),'存檔耗時（最近／平均／最高 ms）：'+f(p.last)+' / '+f(p.count?p.total/p.count:0)+' / '+f(p.max),'存檔分段耗時（平均／最高 ms（完成次數））：'+saveStageSummary(),'待補領編碼重用／重算／略過：'+[pendingCodecMemo.hits,pendingCodecMemo.misses,pendingCodecMemo.bypassed].join(' / '),'智慧換裝搜尋／實算／重用／保護略過：'+[smartEquipPerf.plans,smartEquipPerf.scored,smartEquipPerf.reused,smartEquipPerf.protected].join(' / '),'自動清理潛力檢查／保留：'+autoPotentialPerf.checked+' / '+autoPotentialPerf.kept,'自動清理潛力評分重用：'+autoPotentialPerf.reused,'智慧換裝搜尋平均／最高 ms：'+f(smartEquipPerf.plans?smartEquipPerf.totalMs/smartEquipPerf.plans:0)+' / '+f(smartEquipPerf.maxMs),'最近存檔原因：'+(last?last.reason:'無'),'最近60秒存檔原因分布：'+saveReasonSummary(recent),'資料比對次數／累計 ms：'+p.checks+' / '+f(p.checkMs),'資料比對小區變動／大型區塊比對：'+p.headChanged+' / '+p.largeChecks,'略過無變動保存：'+p.skipped,'前景野外自動調節取樣／超過50ms：'+p.frames+' / '+p.slowFrames,'取樣期間平均畫面 FPS：'+(p.frameMs?f(p.frames*1000/p.frameMs):'尚無樣本'),'最長畫面間隔 ms：'+f(p.maxFrame)].join('\n')}
function startPerfFrames(){if(typeof requestAnimationFrame!=="function")return;let prev=null,handle=null,active=false;
 // P130: use the existing game loop to wake the sampler; no new timer or idle rAF.
 function wanted(){return !!(state&&!document.hidden&&!state.inCamp&&(auto||target)&&settings.autoEffects!==false&&settings.visualOff!==true&&settings.ultraLow!==true)}
 function queue(){if(handle===null&&active)handle=requestAnimationFrame(frame)}
 function sync(){const next=wanted();if(next!==active){active=next;prev=null;resetAdaptiveWindow();}if(!active){if(handle!==null&&typeof cancelAnimationFrame==='function'){cancelAnimationFrame(handle);handle=null}return}queue()}
 function frame(t){handle=null;if(!wanted()){sync();return}if(prev!==null)recordFramePerf(t-prev);prev=t;queue()}
 syncPerfFrames=sync;document.addEventListener('visibilitychange',sync);sync();}
// R395: checkpoint complete operations, never write on every property assignment.
let checkpointState=null,checkpointSignature=null,checkpointAt=0,checkpointTimer=null;
function persistentSignature(s,opts){if(!s)return null;const {lastSeen,saveRevision,history,combatEvents,...core}=s;return JSON.stringify([core,opts]);}
// P94: compare the small, frequently changing fields first. Large sections are still
// compared by exact JSON whenever the small section matches; no dirty flags or hashes.
function checkpointParts(s,opts){
 if(!s||!Array.isArray(s.pendingLoot)||s.pendingLoot.length<1024||typeof s.toJSON==='function')return {head:persistentSignature(s,opts),large:false};
 const {lastSeen,saveRevision,history,combatEvents,...core}=s;
 const keys=Object.keys(core),pending=core.pendingLoot,registry=core.registry;
 delete core.pendingLoot;delete core.registry;
 return {head:JSON.stringify([core,opts,keys]),large:true,pending,registry};
}
function checkpointLargeParts(parts){return {pending:JSON.stringify({pendingLoot:parts.pending}),registry:JSON.stringify({registry:parts.registry})};}
function checkpointSnapshot(s,opts){const parts=checkpointParts(s,opts);return parts.large?{head:parts.head,large:true,...checkpointLargeParts(parts)}:parts;}
function checkpointMatches(previous,s,opts,counters=null){
 const parts=checkpointParts(s,opts);
 if(!previous||previous.large!==parts.large||previous.head!==parts.head){if(counters)counters.headChanged++;return false;}
 if(!parts.large)return true;
 if(counters)counters.largeChecks++;
 // Short-circuit the registry comparison as well when pending loot already differs.
 return previous.pending===JSON.stringify({pendingLoot:parts.pending})&&previous.registry===JSON.stringify({registry:parts.registry});
}
function rememberCheckpoint(){checkpointState=state;checkpointSignature=checkpointSnapshot(state,settings);checkpointAt=now();}
function checkpointChanged(force=false){if(!mainWritable||!state||saving||lastSaveFailure)return false;if(!force&&now()-checkpointAt<10000)return false;checkpointAt=now();let t=perfClock(),same=checkpointState===state&&checkpointMatches(checkpointSignature,state,settings,perfSession);perfSession.checks++;perfSession.checkMs+=perfClock()-t;if(same){perfSession.skipped++;return false}return saveGame(false,force?"操作檢查":"定時檢查");}
// During auto hunting, incidental UI events share a checkpoint within five seconds. Explicit transactions and lifecycle flushes are unchanged.
function interactionCheckpointDelay(running,elapsed){return running?Math.max(0,5000-Math.max(0,elapsed)):0;}
function scheduleCheckpoint(){if(checkpointTimer!==null)return;const delay=checkpointState===state?interactionCheckpointDelay(auto,now()-checkpointAt):0;checkpointTimer=setTimeout(()=>{checkpointTimer=null;checkpointChanged(true)},delay);}
function toggleHunt(){if(!state||!mainWritable||lastSaveFailure||dungeon)return false;if(state.bossRoom){bossRoomEnd('手動停止',false);return saveGame(false)}const priorUsage=JSON.parse(JSON.stringify(state.usageStats||{})),priorResume=resumeKills,priorMap=autoMapKills;auto=!auto;if(!auto&&state.huntRest>0)delete state.huntRest;if(auto){restedWithoutKill=false;target=state.autoMap===true&&target?.turn===0&&target.hp===target.maxHp&&!target.boss?null:target;usageAdd('autoStart');resumeKills=20;if(state.autoMap===true)autoMapKills=10}if(!saveGame(false)){state.usageStats=priorUsage;resumeKills=priorResume;autoMapKills=priorMap;auto=false;return false}if(auto)addLog('自動狩獵開始：'+currentMap().name+' · '+(state.autoMap===true?'智慧選關':'固定地圖'),'good');else addLog('自動狩獵已停止。');return true;}
function saveGame(show,reason=show?"手動保存":"功能保存"){if(!mainWritable||!state||saving)return false;let perfAt=perfClock(),stageAt=perfAt,perfOk=false;saving=true;try{if(!recoveryLockValid()||!warehouseJournalClear(localStorage))throw saveConflictError();let disk=localStorage.getItem(SAVE_KEY);if(lastSaveFailure==="SaveConflict"||diskSaveConflict(localStorage,state,disk))throw saveConflictError();if(pendingBuybackClear?.created===state.created&&pendingBuybackClear.slot===activeSlot&&pendingBuybackClear.token===state.pendingBuybackReceipt){delete state.pendingBuybackReceipt;pendingBuybackClear=null}autoSortPendingMaterials();if(show)usageAdd("manualSave");let removed=reconcileTradeSave(state,readTradeLedger());if(removed){recalc();addLog('交易紀錄比對：已排除 '+removed+' 件已轉出裝備。','bad')}preserveDiscovery(state);migrateUsage(state);sampleGrowth();let saveAt=now();state.settings=Object.assign({},settings);state.version=2.9;let revision=String(now())+"-"+Math.random().toString(36).slice(2);if(activeSlot===1){state.unlockedSlots=permanentSlots(localStorage,state);state.warehouseExpansion=permanentWarehouseExpansion(localStorage,state)}let core=Object.assign({},snapshotPortableTrade(state),{saveRevision:revision,lastSeen:saveAt});delete core.history;delete core.combatEvents;stageAt=recordSaveStage("前置",stageAt);let raw=packSave(core,pendingCodecMemo);stageAt=recordSaveStage("壓縮",stageAt);let next=validateSave(JSON.parse(raw));cacheValidatedSaveEvidence(raw,next);stageAt=recordSaveStage("驗證",stageAt);writeMainWithReceipts(localStorage,activeSlot,disk,raw,next);stageAt=recordSaveStage("交易寫入",stageAt);state.lastSeen=saveAt;state.saveRevision=revision;lastSaveFailure="";markOnline(true);try{localStorage.setItem(HISTORY_KEY,JSON.stringify({revision:revision,entries:state.history||[]}));localStorage.setItem(HISTORY_KEY+"_combat",JSON.stringify({revision:revision,entries:state.combatEvents||[]}))}catch(e){}$('saveState').textContent='已保存 '+new Date().toLocaleTimeString();if(show)addLog('遊戲進度已保存。','good');rememberCheckpoint();stageAt=recordSaveStage("紀錄及快照",stageAt);queueMirror(raw,revision);archiveLargeBackup(activeSlot,raw);recordSaveStage("備份排程",stageAt);perfOk=true;return true}catch(e){lastSaveFailure=String(e&&e.name||'未知錯誤');if(isSaveQuota(e))void recoverQuotaAndRetry(activeSlot,state,localStorage.getItem(SAVE_KEY),localStorage.getItem(BACKUP_KEY),reason);if(lastSaveFailure==="SaveConflict")pauseStaleSave();else {auto=false;$('saveState').textContent='存檔失敗：請立即匯出 JSON';}addLog('存檔失敗（'+(isSaveQuota(e)?'儲存容量不足':String(e&&e.name||'未知錯誤'))+'），請匯出 JSON 備份。','bad');return false}finally{saving=false;recordSavePerf(perfClock()-perfAt,perfOk,reason)}}
// Internal slot writer: caller must hold the account writer lock. Not exposed in UI.
function writeCharacterSlot(store,slot,candidate,expectedRaw){
 const keys=characterStorageKeys(slot);
 try{
  if(!warehouseJournalClear(store)||typeof expectedRaw!=='string'&&expectedRaw!==null)return false;
  const raw=packSave(candidate),next=validateSave(JSON.parse(raw));
  if(!next.saveRevision||store.getItem(keys.main)!==expectedRaw)return false;
  if(expectedRaw===null){if(store.getItem(keys.backup)!==null)return false;}
  else{const old=validateSave(JSON.parse(expectedRaw));if(old.created!==next.created||old.saveRevision===next.saveRevision)return false;}
  writeMainWithReceipts(store,slot,expectedRaw,raw,next,{strictBackup:true});
  return true;
 }catch(e){return false;}
}
// The receipt journal is small. The main save is the commit point for both rewards and receipts.
const RECEIPT_JOURNAL='ashen_expedition_receipt_journal_v1';
const receiptLists=['loginDays','activityClaims','compensationClaims','trialRewardDays','trialRotationDays','trialMilestones','finaleClaims','challengeClaims'];
function receiptKey(slot){return characterStorageKeys(slot).main+'_receipts_v1';}
function mergeReceipts(...sources){
 const out={};
 const creationEvidence=sources.flatMap(s=>[s?.firstCharacterAt,s?.created]).filter(x=>Number.isSafeInteger(x)&&x>0);
 if(creationEvidence.length)out.firstCharacterAt=Math.min(...creationEvidence);
 for(const key of receiptLists){
  const values=[...new Set(sources.flatMap(s=>key==='challengeClaims'?[...(s?.[key]||[]),...(s?.quests?.done||[]).filter(challengeReceiptId)]:s?.[key]||[]))].sort((a,b)=>typeof a==='number'?a-b:String(a).localeCompare(String(b)));
  if(values.length)out[key]=values;
 }
 for(const s of sources){
  const weekly=s?.weeklyExpeditionReceipt,priorWeekly=out.weeklyExpeditionReceipt;
  if(weekly)out.weeklyExpeditionReceipt={week:Math.max(weekly.week,priorWeekly?.week??0),total:Math.max(weekly.total,priorWeekly?.total??0)};
  for(const key of ['backupRewardDay','lastExportAt'])if(Number.isSafeInteger(s?.[key])&&s[key]>=0)out[key]=Math.max(out[key]??0,s[key]);
  const d=s?.dailyReward,previous=out.dailyReward;
  if(d)out.dailyReward={day:Math.max(d.day,previous?.day||0),count:Math.max(d.count,previous?.count||0),claimed:[...new Set([...(previous?.claimed||[]),...(d.claimed||[])])].sort((a,b)=>a-b)};
  const sh=s?.dailyShuffle;
  if(sh&&sh.day===out.dailyShuffle?.day&&sh.index!==out.dailyShuffle.index)throw Error('account shuffle conflict');
  if(sh&&(!out.dailyShuffle||sh.day>out.dailyShuffle.day))out.dailyShuffle={...sh};
 }
 return out;
}
function parseReceipt(raw){
 if(raw===null)return null;
 const r=JSON.parse(raw);
 if(!r||r.version!==1||!Number.isSafeInteger(r.created)||r.created<=0)throw Error('invalid character evidence');
 if(r.firstCharacterAt!==undefined&&(!Number.isSafeInteger(r.firstCharacterAt)||r.firstCharacterAt<=0||r.firstCharacterAt>r.created))throw Error('invalid first character evidence');
 const checks={loginDays:x=>Number.isSafeInteger(x)&&x>=0,challengeClaims:challengeReceiptId,activityClaims:x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x),
  compensationClaims:x=>typeof x==='string'&&/^[a-z0-9-]{1,80}$/.test(x),
  trialRewardDays:x=>Number.isSafeInteger(x)&&x>=0,trialRotationDays:x=>Number.isSafeInteger(x)&&x>=0,
  finaleClaims:validFinaleMonth,trialMilestones:x=>typeof x==='string'&&Object.prototype.hasOwnProperty.call(trialMilestoneRewards,x)};
 for(const key of receiptLists)if(r[key]!==undefined&&(!Array.isArray(r[key])||!r[key].every(checks[key])))throw Error('invalid receipt list');
 if(r.weeklyExpeditionReceipt!==undefined&&!validWeeklyReceipt(r.weeklyExpeditionReceipt))throw Error('invalid weekly expedition receipt');
 for(const key of ['backupRewardDay','lastExportAt'])if(r[key]!==undefined&&(!Number.isSafeInteger(r[key])||r[key]<0))throw Error('invalid backup receipt');
 const d=r.dailyReward,sh=r.dailyShuffle;
 if(d!==undefined&&(!d||!Number.isSafeInteger(d.day)||d.day<0||!Number.isSafeInteger(d.count)||d.count<1||!Array.isArray(d.claimed)||d.claimed.some(x=>x>d.count||!loginMilestones.some(m=>m[0]===x))))throw Error('invalid login receipt');
 if(sh!==undefined&&(!sh||!Number.isSafeInteger(sh.day)||sh.day<0||!Number.isInteger(sh.index)||sh.index<1||sh.index>=dailyChoices.length))throw Error('invalid shuffle receipt');
 return r;
}
function readReceipt(store,slot){return parseReceipt(store.getItem(receiptKey(slot)));}
function matchesResetArchive(store,slot,receipt){
 if(slot!==1)return false;
 try{
  const archive=validateSave(JSON.parse(store.getItem(characterStorageKeys(slot).reset)));
  return archive.created===receipt.created;
 }catch(e){return false;}
}
function saveFingerprint(raw){return raw===null?null:importDigest(raw);}
function recoverReceipts(store){
 try{
  const raw=store.getItem(RECEIPT_JOURNAL);if(raw===null)return true;
  const j=JSON.parse(raw);
  const validDigest=value=>typeof value==='string'&&/^\d+:[0-9a-f]{8}$/.test(value);
  if(![1,2].includes(j.version)||!Number.isInteger(j.slot)||j.slot<1||j.slot>6||!validDigest(j.after)||(j.before!==null&&!validDigest(j.before))||j.before===j.after||typeof j.next!=='string'||(j.previous!==null&&typeof j.previous!=='string'))return false;
  const next=parseReceipt(j.next),key=receiptKey(j.slot),receipt=store.getItem(key);
  if(!next||![j.previous,j.next].includes(receipt))return false;
  parseReceipt(j.previous);
  const main=store.getItem(characterStorageKeys(j.slot).main),digest=saveFingerprint(main);
  if(j.version===2){
   const k=characterStorageKeys(j.slot),backup=store.getItem(k.backup);
   if(j.backup!==null&&!validDigest(j.backup))return false;
   if(j.before!==null&&saveFingerprint(store.getItem(portableArchiveKey(k,'main',j.before)))!==j.before)return false;
   if(j.backup!==null&&saveFingerprint(store.getItem(portableArchiveKey(k,'backup',j.backup)))!==j.backup)return false;
   if(digest===j.after){
    if(backup!==null&&saveFingerprint(backup)!==j.backup)return false;
   }else if(saveFingerprint(backup)!==j.backup)return false;
  }
  if(digest===j.after){
   if(readSaveEvidence(main).created!==next.created)return false;
   if(j.version===2){const k=characterStorageKeys(j.slot);if(store.getItem(k.backup)!==null)store.removeItem(k.backup);if(store.getItem(k.backup)!==null)return false;}
   if(receipt!==j.next)store.setItem(key,j.next);
   if(store.getItem(key)!==j.next)return false;
  }else if(digest!==j.before||receipt!==j.previous)return false;
  store.removeItem(RECEIPT_JOURNAL);
  return store.getItem(RECEIPT_JOURNAL)===null;
 }catch(e){return false;}
}
function prepareSaveTransaction(store,slot,before,after,next,{strictBackup=false}={}){
 const keys=characterStorageKeys(slot),key=receiptKey(slot),oldBackup=store.getItem(keys.backup),previous=store.getItem(key);
 const record=parseReceipt(previous),evidence=[];let mainValid=false;
 for(const raw of [before,oldBackup]){
  if(raw===null)continue;
  let c;try{c=readSaveEvidence(raw);}catch(e){continue;}
  if(raw===before)mainValid=true;
  if(c.created===next.created)evidence.push(c);
 }
 if(record&&record.created!==next.created&&(before!==null||oldBackup!==null||!matchesResetArchive(store,slot,record)))throw Error('character evidence conflict');
 const receipt=JSON.stringify({version:1,created:next.created,...mergeReceipts(record,...evidence,next)});
 parseReceipt(receipt);
 if(store.getItem(keys.main)!==before)throw saveConflictError();
 return {slot,keys,before,after,oldBackup,previous,receipt,mainValid,strictBackup};
}
function commitSaveTransaction(store,plan){
 const {slot,keys,before,after,oldBackup,previous,receipt,mainValid,strictBackup}=plan;
 if(store.getItem(keys.main)!==before||store.getItem(keys.backup)!==oldBackup||store.getItem(receiptKey(slot))!==previous||store.getItem(RECEIPT_JOURNAL)!==null)throw saveConflictError();
 if(receipt!==previous){
  const journal=JSON.stringify({version:1,slot,before:saveFingerprint(before),after:saveFingerprint(after),previous,next:receipt});
  store.setItem(RECEIPT_JOURNAL,journal);
  if(store.getItem(RECEIPT_JOURNAL)!==journal)throw Error('receipt journal write failed');
 }
 try{
  if(strictBackup&&before!==null){
   store.setItem(keys.backup,before);
   if(store.getItem(keys.backup)!==before)throw Error('backup verification failed');
  }
  store.setItem(keys.main,after);
  if(store.getItem(keys.main)!==after)throw Error('save verification failed');
 }catch(e){
  if(strictBackup&&store.getItem(keys.backup)!==oldBackup){
   if(oldBackup===null)store.removeItem(keys.backup);else store.setItem(keys.backup,oldBackup);
  }
  recoverReceipts(store);
  throw e;
 }
 // Once the main write commits, a failed finalization is completed on the next startup.
 recoverReceipts(store);
 if(!strictBackup&&mainValid)try{
  // Keep local backup when small; do not recreate a large duplicate after quota relief.
  if(oldBackup!==null||before.length<512*1024)store.setItem(keys.backup,before);
 }catch(e){}
}
function writeMainWithReceipts(store,slot,before,after,next,options){
 return commitSaveTransaction(store,prepareSaveTransaction(store,slot,before,after,next,options));
}
function accountRewardGuard(){
 try{
  if(localStorage.getItem(RECEIPT_JOURNAL)!==null&&(!mainWritable||!recoveryLockValid()||!recoverReceipts(localStorage)))return null;
  return accountClaimSnapshot(localStorage,activeSlot,state);
 }catch(e){return null;}
}
function accountClaimSnapshot(store,currentSlot,current){
 const id=store.getItem(TRADE_ID_KEY);
 if(id!==null&&!/^EX-[0-9A-F]{32}$/.test(id))throw Error('invalid account identity');
 let identity=id;
 const sources=[];
 for(let slot=1;slot<=6;slot++){
  const row=readCharacterSlot(store,slot),receipt=readReceipt(store,slot);
  if(row.status!=='ready'&&row.status!=='empty'&&!receipt&&slot!==currentSlot)throw Error('account claims require valid main save');
  const c=row.candidate;
  if(c){
   if(receipt&&receipt.created!==c.created)throw Error('character evidence conflict');
   const trade=c.portableTrade?.identity;
   if(trade){if(identity&&identity!==trade)throw Error('account identity conflict');identity=trade;}
   sources.push(c);
   if(!receipt&&row.status==='ready'){
    let backup;try{backup=validateSave(JSON.parse(store.getItem(characterStorageKeys(slot).backup)));}catch(e){}
    if(backup?.created===c.created)sources.push(backup);
   }
  }
  if(receipt)sources.push(receipt);
  try{const archive=validateSave(JSON.parse(store.getItem(characterStorageKeys(slot).reset)));sources.push({created:archive.created,firstCharacterAt:archive.firstCharacterAt});}catch(e){}
  if(slot===currentSlot&&current)sources.push(current);
 }
 return {version:1,identity,activityClaims:[],compensationClaims:[],dailyReward:null,dailyShuffle:null,...mergeReceipts(...sources)};
}
// Read-only account warehouse projection; no item migration or second write.
const warehouseExpansionCosts=[[30,100000],[50,300000],[70,600000],[90,1000000],[120,3000000],[150,6000000]];
function warehouseEntitlementKey(c){return characterStorageKeys(1).main+'_warehouse_expansion_'+String(c.created)}
function entitlementCandidates(store,c){const out=[c],keys=characterStorageKeys(1);for(const key of [keys.main,keys.backup]){try{const raw=store.getItem(key);if(raw!==null){const v=readSaveEvidence(raw);if(v.created===c.created)out.push(v)}}catch(e){}}return out}
function permanentWarehouseExpansion(store,c){const raw=store.getItem(warehouseEntitlementKey(c));const candidates=entitlementCandidates(store,c);let n=Math.max(...candidates.map(v=>v.warehouseExpansion||0));if(raw!==null){try{const v=JSON.parse(raw);if(!Number.isInteger(v)||v<0||v>6)throw Error('invalid warehouse entitlement');n=Math.max(n,v)}catch(e){if(!n)throw Error('warehouse entitlement recovery requires evidence')}}return n}
function preserveWarehouseExpansion(store,c){const n=permanentWarehouseExpansion(store,c),key=warehouseEntitlementKey(c),raw=JSON.stringify(n);if((n||store.getItem(key)!==null)&&store.getItem(key)!==raw){store.setItem(key,raw);if(store.getItem(key)!==raw)throw Error('warehouse entitlement write failed')}return n}
function accountWarehouseCapacity(store){const r=readCharacterSlot(store,1);if(r.status==='empty')return 120;if(r.status!=='ready')throw Error('invalid warehouse owner');return 120+20*permanentWarehouseExpansion(store,r.candidate);}
// Expansion uses the existing durable warehouse journal; once prepared, recovery rolls forward.
function expandAccountWarehouse(){
 if(activeSlot!==1||!mainWritable||combatLocked()||checkExternalSave()||localStorage.getItem(ACCOUNT_IMPORT_JOURNAL)!==null)return false;
 try{const n=permanentWarehouseExpansion(localStorage,state),r=warehouseExpansionCosts[n];if(!r||state.hero.level<r[0]||state.hero.gold<r[1])return false;
 initEconomy(state);if(!saveGame(false,'倉庫擴充前保存'))return false;
 const k=characterStorageKeys(1).main,before=localStorage.getItem(k),c=validateSave(JSON.parse(before)),key=warehouseEntitlementKey(c);
 if(permanentWarehouseExpansion(localStorage,c)!==n||c.hero.gold<r[1]||c.hero.level<r[0])return false;
 const mirror=localStorage.getItem(key);initEconomy(c);c.hero.gold-=r[1];c.economy.expense.warehouseExpansion=Math.min(Number.MAX_SAFE_INTEGER,(c.economy.expense.warehouseExpansion||0)+r[1]);c.warehouseExpansion=n+1;c.saveRevision=String(now())+'-'+uid();
 const after=packSave(c);validateSave(JSON.parse(after));const j={version:3,identity:localStorage.getItem(TRADE_ID_KEY),before,after,mirror,mirrorDigest:mirror===null?null:importDigest(mirror),level:n,beforeDigest:importDigest(before),afterDigest:importDigest(after)};const raw=JSON.stringify(j);
 if(!transactionSpaceAvailable(localStorage,raw,[{before,after},{before:mirror,after:JSON.stringify(n+1)}])||localStorage.getItem(k)!==before||localStorage.getItem(key)!==mirror||!warehouseJournalClear(localStorage))return false;
 localStorage.setItem(WAREHOUSE_JOURNAL,raw);if(localStorage.getItem(WAREHOUSE_JOURNAL)!==raw||recoverWarehouseJournal(localStorage)!=='committed'){pauseStaleSave();return false;}
 state.hero.gold=c.hero.gold;state.economy=c.economy;state.warehouseExpansion=c.warehouseExpansion;state.saveRevision=c.saveRevision;return true;
 }catch(e){if(!warehouseJournalClear(localStorage))pauseStaleSave();return false;}
}
function recoverExpansionJournal(store,j){
 const k=characterStorageKeys(1).main,a=validateSave(JSON.parse(j.before)),b=validateSave(JSON.parse(j.after)),key=warehouseEntitlementKey(a),r=warehouseExpansionCosts[j.level],next=JSON.stringify(j.level+1);
 if(store.getItem(ACCOUNT_IMPORT_JOURNAL)!==null||j.mirrorDigest!==(j.mirror===null?null:importDigest(j.mirror))||j.identity!==store.getItem(TRADE_ID_KEY)||j.beforeDigest!==importDigest(j.before)||j.afterDigest!==importDigest(j.after)||!r||a.created!==b.created||a.saveRevision===b.saveRevision||!b.saveRevision||a.hero.level<r[0]||a.hero.gold<r[1]||a.warehouseExpansion!==j.level||b.warehouseExpansion!==j.level+1||b.hero.gold!==a.hero.gold-r[1]||![j.before,j.after].includes(store.getItem(k))||![j.mirror,next].includes(store.getItem(key)))return 'conflict';
 const expected=validateSave(JSON.parse(j.before));initEconomy(expected);expected.hero.gold-=r[1];expected.economy.expense.warehouseExpansion=Math.min(Number.MAX_SAFE_INTEGER,(expected.economy.expense.warehouseExpansion||0)+r[1]);expected.warehouseExpansion=j.level+1;expected.saveRevision=b.saveRevision;
 if(packSave(expected)!==packSave(b))return 'conflict';
 if(store.getItem(k)!==j.after)store.setItem(k,j.after);if(store.getItem(k)!==j.after)return 'pending';
 if(store.getItem(key)!==next)store.setItem(key,next);if(store.getItem(key)!==next)return 'pending';
 store.removeItem(WAREHOUSE_JOURNAL);return warehouseJournalClear(store)?'committed':'pending';
}
function accountWarehouseSnapshot(store){
 const claims=accountClaimSnapshot(store), seen=new Set(), items=[], revisions=[];
 for(let slot=1;slot<=DATA.classes.filter(c=>!c.parent).length;slot++){
  const row=readCharacterSlot(store,slot);if(row.status==='empty'){if(existingSaveEvidence(store,slot))throw Error('unresolved slot');continue;}
  if(row.status!=='ready')throw Error('warehouse requires valid main save');
  const c=row.candidate; revisions.push({slot,created:c.created,revision:c.saveRevision||null});
  for(const e of c.inventory.concat(Object.values(c.equipment),c.pendingLoot,c.materialVault,c.warehouse)){
   if(seen.has(e.uid))throw Error('cross-slot item identity conflict');seen.add(e.uid);
  }
  for(const e of c.warehouse)items.push({slot,item:JSON.parse(JSON.stringify(e))});
 }
 return {version:1,identity:claims.identity,revisions,items,capacity:accountWarehouseCapacity(store),overCapacity:items.length>accountWarehouseCapacity(store)};
}
function verifyAccountWarehouse(store,snapshot){try{return JSON.stringify(accountWarehouseSnapshot(store))===JSON.stringify(snapshot);}catch(e){return false;}}
// Single-slot warehouse transaction: one main-save commit, no cross-slot writes.
// Caller must hold the account writer lock. Cross-slot transfers remain disabled.
function accountWarehouseTransfer(store,snapshot,slot,id,out){
 try{
  if(typeof out!=='boolean'||(!Array.isArray(id)&&typeof id!=='string')||store.getItem(ACCOUNT_IMPORT_JOURNAL)!==null||!verifyAccountWarehouse(store,snapshot))return false;
  const keys=characterStorageKeys(slot),raw=store.getItem(keys.main);if(!raw)return false;
  const c=validateSave(JSON.parse(raw));if(!c.saveRevision||c.bossRoom)return false;
  const a=out?c.warehouse:c.inventory,b=out?c.inventory:c.warehouse;
  const ids=Array.isArray(id)?id:[id];if(!ids.length||new Set(ids).size!==ids.length)return false;
  if(out?b.length+ids.length>bagCapacity(c):snapshot.items.length+ids.length>snapshot.capacity)return false;
  for(const uid of ids){const i=a.findIndex(e=>e.uid===uid);if(i<0)return false;const e=a[i];if(e.bound||DATA.items[e.item].bound||e.locked||e.favorite||readTradeLedger().outgoing.includes(uid))return false;a.splice(i,1);b.push(e);}
  c.saveRevision=String(now())+'-'+Math.random().toString(36).slice(2);
  if(!verifyAccountWarehouse(store,snapshot))return false;
  return writeCharacterSlot(store,slot,c,raw);
 }catch(e){return false;}
}
// Internal write-ahead journal. Caller must hold the exclusive account writer lock.
// Recovery runs under the account writer lock before loading any character.
const WAREHOUSE_JOURNAL='ashen_expedition_warehouse_journal_v1';
function warehouseJournalClear(store){try{return [WAREHOUSE_JOURNAL,RECEIPT_JOURNAL,ACCOUNT_IMPORT_JOURNAL].every(key=>store.getItem(key)===null)}catch(e){return false}}
function startupWarehouseRecovery(store){const result=recoverWarehouseJournal(store);return (result==='empty'||result==='committed')&&warehouseJournalClear(store)}
function recoverWarehouseJournal(store){
 try{
  const raw=store.getItem(WAREHOUSE_JOURNAL);if(raw===null)return 'empty';
  const j=JSON.parse(raw);if(j.version===3)return recoverExpansionJournal(store,j);if(j.version===4)return recoverUnlockJournal(store,j);if(j.version===5)return recoverProfessionJournal(store,j);if(![1,2].includes(j.version)||!Array.isArray(j.rows)||j.rows.length<2||j.rows.length>6||new Set(j.rows.map(r=>r.slot)).size!==j.rows.length|| (j.version===1&&j.rows.length!==2))return 'conflict';
  for(const r of j.rows){const k=characterStorageKeys(r.slot).main;const a=validateSave(JSON.parse(r.before)),b=validateSave(JSON.parse(r.after));if(a.created!==b.created||!b.saveRevision||a.saveRevision===b.saveRevision||![r.before,r.after].includes(store.getItem(k)))return 'conflict';}
  if(j.rows.some(r=>!Number.isInteger(r.slot)||r.slot<1||r.slot>6))return 'conflict';
  if(j.version===2&&(j.identity!==store.getItem(TRADE_ID_KEY)||j.rows.some(r=>r.beforeDigest!==importDigest(r.before)||r.afterDigest!==importDigest(r.after))))return 'conflict';
  // Validate both complete account projections before touching either save.
  for(const phase of ['before','after']){
   const projection={getItem:k=>{const row=j.rows.find(r=>characterStorageKeys(r.slot).main===k);return row?row[phase]:store.getItem(k);}};
   accountWarehouseSnapshot(projection);
  }
  // Warehouse moves must conserve quantities across all affected characters.
  const totals=phase=>{const m=new Map();for(const r of j.rows){const c=validateSave(JSON.parse(r[phase]));for(const e of c.inventory.concat(Object.values(c.equipment),c.pendingLoot,c.materialVault,c.warehouse)){m.set(e.item,(m.get(e.item)||0)+e.qty);}}return JSON.stringify([...m].sort((a,b)=>a[0].localeCompare(b[0])));};
  if(totals('before')!==totals('after'))return 'conflict';
  // Roll forward only; never overwrite an unrelated revision.
  for(const r of j.rows){const k=characterStorageKeys(r.slot).main;if(store.getItem(k)===r.before)store.setItem(k,r.after);if(store.getItem(k)!==r.after)return 'pending';}
  store.removeItem(WAREHOUSE_JOURNAL);return store.getItem(WAREHOUSE_JOURNAL)===null?'committed':'pending';
 }catch(e){return 'pending';}
}
// Reserve peak growth before creating a durable journal. Failure leaves originals untouched.
function transactionSpaceAvailable(store,journal,rows){const key='ashen_expedition_space_probe_'+uid();let owned=false;try{if(store.getItem(key)!==null)return false;owned=true;const growth=rows.reduce((n,r)=>n+Math.max(0,r.after.length-(r.before||'').length),0);store.setItem(key,'0'.repeat(journal.length+growth+4096));return true;}catch(e){return false;}finally{if(owned)try{store.removeItem(key)}catch(e){}}}
function crossSlotWarehouseTransfer(store,snapshot,from,to,id,quantity){
 try{
  const sources=Array.isArray(from)?from:[from];if(!sources.length||sources.includes(to)||new Set(sources).size!==sources.length||[...sources,to].some(n=>!Number.isInteger(n)||n<1||n>6)||store.getItem(ACCOUNT_IMPORT_JOURNAL)!==null||(!Array.isArray(id)&&typeof id!=='string')||store.getItem(WAREHOUSE_JOURNAL)!==null||!verifyAccountWarehouse(store,snapshot))return 'rejected';
  const rows=[...sources,to].map(slot=>{const before=store.getItem(characterStorageKeys(slot).main);if(!before)throw Error('missing');return {slot,before,c:validateSave(JSON.parse(before))};});
  const b=rows[rows.length-1].c;if(rows.some(r=>!r.c.saveRevision||r.c.bossRoom)||b.inventory.length>=bagCapacity(b))return 'rejected';
  const ids=Array.isArray(id)?id:[id];if(!ids.length||new Set(ids).size!==ids.length||ids.some(x=>typeof x!=='string')||b.inventory.length+ids.length>bagCapacity(b))return 'rejected';
  for(const id of ids){const a=rows.slice(0,-1).find(r=>r.c.warehouse.some(e=>e.uid===id))?.c;if(!a)return 'rejected';const i=a.warehouse.findIndex(e=>e.uid===id);if(i<0)return 'rejected';const e=a.warehouse[i];if(e.bound||DATA.items[e.item].bound||e.locked||e.favorite||readTradeLedger().outgoing.includes(id))return 'rejected';
  const q=quantity===undefined?e.qty:quantity;if(!Number.isSafeInteger(q)||q<1||q>e.qty||(quantity!==undefined&&ids.length!==1)||(DATA.items[e.item].slot&&q!==1))return 'rejected';
  if(q===e.qty){a.warehouse.splice(i,1);b.inventory.push(e);}else{const newId=uid();if(snapshot.items.some(r=>r.item.uid===newId)||rows.some(r=>r.c.inventory.concat(Object.values(r.c.equipment),r.c.pendingLoot,r.c.materialVault,r.c.warehouse).some(x=>x.uid===newId)))return 'rejected';e.qty-=q;b.inventory.push({...e,uid:newId,qty:q});}
  if(DATA.items[e.item].slot){if(b.registry[e.uid])return 'rejected';b.registry[e.uid]=a.registry[e.uid]||{uid:e.uid,item:e.item,created:e.created,origin:e.origin,status:"owned"};delete a.registry[e.uid];}}
  const journal={version:2,identity:store.getItem(TRADE_ID_KEY),rows:rows.map(({slot,before,c})=>{c.saveRevision=String(now())+'-'+Math.random().toString(36).slice(2);const after=packSave(c);validateSave(JSON.parse(after));return {slot,before,after,beforeDigest:importDigest(before),afterDigest:importDigest(after)};})};
  if(!verifyAccountWarehouse(store,snapshot))return 'rejected';const raw=JSON.stringify(journal);if(!transactionSpaceAvailable(store,raw,journal.rows))return 'rejected';store.setItem(WAREHOUSE_JOURNAL,raw);if(store.getItem(WAREHOUSE_JOURNAL)!==raw)return 'pending';return recoverWarehouseJournal(store);
 }catch(e){return 'pending';}
}

// Caller must hold account writer lock; UI activation is deferred until routing is complete.
const slotUnlockCosts=[0,0,50000,150000,300000,600000,1000000];
function unlockedCharacterSlots(s){const a=s.unlockedSlots===undefined?[1]:s.unlockedSlots;if(!Array.isArray(a)||!a.includes(1)||new Set(a).size!==a.length||a.some(n=>!Number.isInteger(n)||n<1||n>6))throw Error('invalid unlocked slots');return a.slice();}
// Monotonic entitlement record, scoped to the original character identity.
function permanentSlotKey(c){return characterStorageKeys(1).main+'_unlocks_'+String(c.created)}
function permanentSlots(store,c){const a=new Set(entitlementCandidates(store,c).flatMap(unlockedCharacterSlots)),raw=store.getItem(permanentSlotKey(c));if(raw!==null){try{for(const n of unlockedCharacterSlots({unlockedSlots:JSON.parse(raw)}))a.add(n)}catch(e){if(a.size===1)throw Error('slot entitlement recovery requires evidence')}}return [...a].sort((x,y)=>x-y)}
function preserveSlotEntitlements(store,c){const a=permanentSlots(store,c),key=permanentSlotKey(c),raw=JSON.stringify(a);if(store.getItem(key)!==raw){store.setItem(key,raw);if(store.getItem(key)!==raw)throw Error('unlock record write failed')}return a}
// R433: durable unlock transaction; prepared operations roll forward exactly once.
function unlockCharacterSlot(store,slot,expectedRaw){try{
 if(!Number.isInteger(slot)||slot<2||slot>6||!warehouseJournalClear(store)||store.getItem(ACCOUNT_IMPORT_JOURNAL)!==null||typeof expectedRaw!=='string')return false;
 const key=characterStorageKeys(1).main;if(store.getItem(key)!==expectedRaw)return false;
 const c=validateSave(JSON.parse(expectedRaw)),a=permanentSlots(store,c),cost=slotUnlockCosts[slot],mirrorKey=permanentSlotKey(c),mirror=store.getItem(mirrorKey);
 if(!c.saveRevision||a.includes(slot)||c.hero.level<20||!Number.isSafeInteger(c.hero.gold)||c.hero.gold<cost||existingSaveEvidence(store,slot))return false;
 c.hero.gold-=cost;c.unlockedSlots=[...a,slot].sort((x,y)=>x-y);c.saveRevision=String(now())+'-'+uid();
 const after=packSave(c),next=JSON.stringify(c.unlockedSlots);validateSave(JSON.parse(after));
 const j={version:4,slot,identity:store.getItem(TRADE_ID_KEY),before:expectedRaw,after,mirror,slots:a,beforeDigest:importDigest(expectedRaw),afterDigest:importDigest(after),mirrorDigest:mirror===null?null:importDigest(mirror)};const raw=JSON.stringify(j);
 if(!transactionSpaceAvailable(store,raw,[{before:expectedRaw,after},{before:mirror,after:next}])||store.getItem(key)!==expectedRaw||store.getItem(mirrorKey)!==mirror||!warehouseJournalClear(store))return false;
 store.setItem(WAREHOUSE_JOURNAL,raw);return store.getItem(WAREHOUSE_JOURNAL)===raw&&recoverWarehouseJournal(store)==='committed';
 }catch(e){return false;}}
function recoverUnlockJournal(store,j){
 const k=characterStorageKeys(1).main,a=validateSave(JSON.parse(j.before)),b=validateSave(JSON.parse(j.after)),key=permanentSlotKey(a),cost=slotUnlockCosts[j.slot];
 if(store.getItem(ACCOUNT_IMPORT_JOURNAL)!==null||j.identity!==store.getItem(TRADE_ID_KEY)||j.beforeDigest!==importDigest(j.before)||j.afterDigest!==importDigest(j.after)||j.mirrorDigest!==(j.mirror===null?null:importDigest(j.mirror))||!Number.isInteger(j.slot)||j.slot<2||j.slot>6||a.created!==b.created||!b.saveRevision||a.saveRevision===b.saveRevision||a.hero.level<20||a.hero.gold<cost||existingSaveEvidence(store,j.slot)||![j.before,j.after].includes(store.getItem(k)))return 'conflict';
 const projection={getItem:x=>x===k?j.before:x===key?j.mirror:store.getItem(x)};
 const slots=permanentSlots(projection,a);if(JSON.stringify(slots)!==JSON.stringify(j.slots)||slots.includes(j.slot))return 'conflict';
 const expected=validateSave(JSON.parse(j.before));expected.hero.gold-=cost;expected.unlockedSlots=[...slots,j.slot].sort((x,y)=>x-y);expected.saveRevision=b.saveRevision;const next=JSON.stringify(expected.unlockedSlots);
 if(packSave(expected)!==packSave(b)||![j.mirror,next].includes(store.getItem(key)))return 'conflict';
 if(store.getItem(k)!==j.after)store.setItem(k,j.after);if(store.getItem(k)!==j.after)return 'pending';
 if(store.getItem(key)!==next)store.setItem(key,next);if(store.getItem(key)!==next)return 'pending';
 store.removeItem(WAREHOUSE_JOURNAL);return warehouseJournalClear(store)?'committed':'pending';
}
function createUnlockedCharacter(store,slot,cls,name){try{if(!Number.isInteger(slot)||slot<2||slot>6||!warehouseJournalClear(store)||store.getItem(ACCOUNT_IMPORT_JOURNAL)!==null||!validHeroName(name)||!DATA.classes.some(c=>c.id===cls&&!c.parent))return false;const first=readCharacterSlot(store,1);if(first.status!=='ready'||!permanentSlots(store,first.candidate).includes(slot)||existingSaveEvidence(store,slot))return false;const c=newState(cls,name.trim());c.saveRevision=String(now())+'-'+uid();preserveSlotEntitlements(store,first.candidate);return writeCharacterSlot(store,slot,c,null);}catch(e){return false;}}
function verifyCharacterSwitch(store,slot,current){try{if(!Number.isInteger(slot)||slot<1||slot>6||!warehouseJournalClear(store))return false;const raw=store.getItem(characterStorageKeys(slot).main);if(!raw||!current?.saveRevision)return false;const disk=validateSave(JSON.parse(raw));return disk.created===current.created&&disk.saveRevision===current.saveRevision;}catch(e){return false;}}
function requestCharacterSwitch(){if(!prepareCharacterSwitch()){alert("請先停止狩獵、結束戰鬥並確認存檔成功。");return false}location.reload();return true}
function prepareCharacterSwitch(){if(!mainWritable||!state||combatLocked()||!recoveryLockValid())return false;return saveGame(false,'角色切換前保存')&&verifyCharacterSwitch(localStorage,activeSlot,state);}
function readCharacterSlot(store,slot=1){const keys=characterStorageKeys(slot);let evidence=false;for(const key of [keys.main,keys.backup]){try{const raw=store.getItem(key);if(raw===null)continue;evidence=true;const candidate=validateSave(JSON.parse(raw));return {status:key===keys.main?"ready":"backup",candidate};}catch(e){evidence=true}}return {status:evidence?"damaged":"empty",candidate:null}}
function loadGame(verifiedRaw=null){for(let key of [SAVE_KEY,BACKUP_KEY]){try{let raw=localStorage.getItem(key);if(key===SAVE_KEY&&verifiedRaw!==null&&verifiedRaw===raw)raw=verifiedRaw;if(!raw)continue;let s=validateSave(JSON.parse(raw));s.pendingLoot=compactPending(s.pendingLoot);if(key===SAVE_KEY){try{let h=JSON.parse(localStorage.getItem(HISTORY_KEY));if(h&&h.revision===s.saveRevision&&Array.isArray(h.entries))s.history=h.entries.slice(0,100);else if(!s.saveRevision&&Array.isArray(h))s.history=h.slice(0,100);let events=JSON.parse(localStorage.getItem(HISTORY_KEY+"_combat"));if(events&&events.revision===s.saveRevision&&Array.isArray(events.entries))s.combatEvents=events.entries.slice(0,1000);else if(!s.saveRevision&&Array.isArray(events))s.combatEvents=events.slice(0,1000)}catch(e){}}else addLog('主存檔損壞，已載入上一份備份。','bad');usageMigrationPending=migrateUsage(s);usageMigrationPending=initEconomy(s)||usageMigrationPending;return checkTradeSave(restorePortableTrade(s))}catch(e){}}return null}
function loadSettings(){settings=normalizeSettings(state.settings);resetAdaptiveVisuals();}
function prepareCharacterEntry(candidate,at=now()){
 state=candidate;
 expeditionReturnDays=returningExpeditionDays(candidate,at);
 // Saving at entry must use this character's preferences.
 loadSettings();
 const eligible=offlineSlotEligible(localStorage,activeSlot,state,at);
 if(!eligible&&!saveGame(false,"角色進入"))return null;
 return eligible;
}
function portableBuybackSave(s){if(s.pendingBuybackReceipt===undefined)return s;const {pendingBuybackReceipt,...core}=s;return core}
function exportSave(){if(!state)return false;try{snapshotPortableTrade(state)}catch(e){/* Optional trade metadata never blocks character export. */}let url;try{const at=Date.now(),blob=new Blob([packSave(portableBuybackSave(state))],{type:'application/json'}),a=document.createElement('a');url=URL.createObjectURL(blob);a.href=url;a.download='Ember-'+String(state.hero.name).replace(/[\x00-\x1f\x7f<>:\x22/\\|?*]/g,'_').slice(0,40)+'-R'+RELEASE_BUILD+'-'+new Date(at).toISOString().replace(/[:.]/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);reportBackupExport(at);addLog(localized('JSON 存檔已觸發下載。','JSON save download requested.'),'good');return true}catch(e){if(url)URL.revokeObjectURL(url);return false}}

function exportDailyAccount(){
 if(!state)return false;
 try{
  if(!mainWritable||!recoveryLockValid()||!warehouseJournalClear(localStorage)||!saveGame(false))throw Error('save unavailable');
  const at=Date.now(),entries=majorCheckpointEntries(localStorage);
  if(!entries[characterStorageKeys(1).main]||entries[RECEIPT_JOURNAL]||entries[ACCOUNT_IMPORT_JOURNAL]||entries[WAREHOUSE_JOURNAL])throw Error('account unavailable');
  downloadJson(JSON.stringify({format:'ember-recovery-raw-v1',entries,exportedAt:at}),'Ember-account-R'+RELEASE_BUILD+'-'+new Date(at).toISOString().replace(/[:.]/g,'-')+'.json');
  reportBackupExport(at);return true;
 }catch(e){alert(localized('帳號備份未完成，請匯出角色存檔或使用救援中心。','Account backup incomplete. Export the character save or use Recovery.'));return false;}
}

// Restore only to an empty destination; never overwrite an existing account.
const ACCOUNT_IMPORT_JOURNAL='ashen_expedition_account_import_v1';
function importDigest(v){let h=2166136261;for(let i=0;i<v.length;i++)h=Math.imul(h^v.charCodeAt(i),16777619);return v.length+":"+(h>>>0).toString(16).padStart(8,"0")}
function recoverAccountImport(store){
 try{const raw=store.getItem(ACCOUNT_IMPORT_JOURNAL);if(raw===null)return true;
 const j=JSON.parse(raw);if(j.version===3||j.version===4||j.version===5)return recoverOverwriteJournal(store,j);if(j.version!==2||!Array.isArray(j.rows)||!j.rows.length||j.rows.length>16)return false;
 const allowed=new Set([TRADE_ID_KEY,TRADE_LEDGER_KEY]);for(let n=1;n<=6;n++){allowed.add(characterStorageKeys(n).main);allowed.add(receiptKey(n));}
 const first=j.rows.find(r=>r&&r.key===characterStorageKeys(1).main);if(!first||!Number.isSafeInteger(first.created)||first.created<=0)return false;
 allowed.add(permanentSlotKey(first));allowed.add(warehouseEntitlementKey(first));
 if(new Set(j.rows.map(r=>r.key)).size!==j.rows.length||j.rows.some(r=>!allowed.has(r.key)||typeof r.digest!=='string'||!/^\d+:[0-9a-f]{8}$/.test(r.digest)))return false;
 // Validate every current value before deleting any; conflicts require manual rescue.
 for(const r of j.rows){const v=store.getItem(r.key);if(v!==null&&importDigest(v)!==r.digest)return false;}
 for(const r of j.rows){store.removeItem(r.key);if(store.getItem(r.key)!==null)return false;}
 store.removeItem(ACCOUNT_IMPORT_JOURNAL);return store.getItem(ACCOUNT_IMPORT_JOURNAL)===null;
 }catch(e){return false;}
}
// R424: overwrite only an identical account and identical occupied character identities.
function overwriteAccountBundle(store,bundle){
 let started=false;try{
 if(!warehouseJournalClear(store)||store.getItem(ACCOUNT_IMPORT_JOURNAL)!==null||!bundle||bundle.format!=='ember-recovery-raw-v1'||!bundle.entries||Array.isArray(bundle.entries))return false;
 const e=bundle.entries,id=store.getItem(TRADE_ID_KEY);if(!/^EX-[0-9A-F]{32}$/.test(id||'')||e[TRADE_ID_KEY]!==id||e[WAREHOUSE_JOURNAL]!=null||e[ACCOUNT_IMPORT_JOURNAL]!=null)return false;
 const old=accountWarehouseSnapshot(store),incoming={getItem:k=>Object.prototype.hasOwnProperty.call(e,k)?e[k]:null};
 const next=accountWarehouseSnapshot(incoming);if(old.identity!==id||next.identity!==id||old.revisions.length!==next.revisions.length||old.revisions.some((r,i)=>r.slot!==next.revisions[i].slot||r.created!==next.revisions[i].created||!next.revisions[i].revision))return false;
 const ledgerRaw=store.getItem(TRADE_LEDGER_KEY),ledger=ledgerRaw===null?{version:1,outgoing:[],claimed:[]}:JSON.parse(ledgerRaw);
 if(ledger.version!==1||!['outgoing','claimed'].every(k=>Array.isArray(ledger[k])&&ledger[k].every(v=>typeof v==='string'&&v)))return false;
 tradeGiftRecords(ledger.gifts,ledger.outgoing);
 // Reject backups with a different trade history: replaying received items is unsafe.
 if((e[TRADE_LEDGER_KEY]??null)!==ledgerRaw)return false;
 const claims=accountClaimSnapshot(store),newClaims=accountClaimSnapshot(incoming);
 if(e[RECEIPT_JOURNAL]!=null)return false;
 const first=readCharacterSlot(store,1).candidate, nf=readCharacterSlot(incoming,1).candidate;
 const slots=[...new Set([...permanentSlots(store,first),...permanentSlots(incoming,nf)])].sort((a,b)=>a-b),exp=Math.max(permanentWarehouseExpansion(store,first),permanentWarehouseExpansion(incoming,nf));
 const rows=[];const add=(key,after)=>{const before=store.getItem(key);if(before!==after)rows.push({key,before,after});};
 for(const r of old.revisions){const k=characterStorageKeys(r.slot),c=readCharacterSlot(incoming,r.slot).candidate,prior=readCharacterSlot(store,r.slot).candidate;
 if(c.bossRoom||prior.bossRoom)return false;
 const backupRaw=store.getItem(k.backup);
 let backup;try{backup=validateSave(JSON.parse(backupRaw));}catch(e){}
 Object.assign(c,mergeReceipts(c,prior,backup?.created===c.created?backup:null,readReceipt(store,r.slot),readReceipt(incoming,r.slot),r.slot===1?claims:null,r.slot===1?newClaims:null));
 if(r.slot===1){c.unlockedSlots=slots;c.warehouseExpansion=exp;}
 add(receiptKey(r.slot),JSON.stringify({version:1,created:c.created,...mergeReceipts(c)}));
 if(c.portableTrade)c.portableTrade={...c.portableTrade,ledger};reconcileTradeSave(c,ledger);c.saveRevision=String(now())+'-'+uid();const raw=packSave(c);validateSave(JSON.parse(raw));add(k.main,raw);add(k.backup,store.getItem(k.main));}
 add(permanentSlotKey(first),JSON.stringify(slots));add(warehouseEntitlementKey(first),JSON.stringify(exp));
 const staged={getItem:k=>rows.find(r=>r.key===k)?.after??store.getItem(k)};accountWarehouseSnapshot(staged);
 if(!rows.length)return true;const journal=JSON.stringify({version:4,created:first.created,identity:id,rows:rows.map(r=>({...r,beforeDigest:r.before===null?null:importDigest(r.before),afterDigest:importDigest(r.after)}))});if(!transactionSpaceAvailable(store,journal,rows))return false;store.setItem(ACCOUNT_IMPORT_JOURNAL,journal);started=true;if(store.getItem(ACCOUNT_IMPORT_JOURNAL)!==journal)throw Error('journal');
 for(const r of rows){if(store.getItem(r.key)!==r.before)throw Error('conflict');store.setItem(r.key,r.after);if(store.getItem(r.key)!==r.after)throw Error('write');}
 store.removeItem(ACCOUNT_IMPORT_JOURNAL);return store.getItem(ACCOUNT_IMPORT_JOURNAL)===null;
 }catch(e){if(started)recoverAccountImport(store);return false;}
}
function recoverOverwriteJournal(store,j){
 if(!Number.isSafeInteger(j.created)||j.created<=0||!Array.isArray(j.rows)||!j.rows.length||j.rows.length>20)return false;
 if(j.version===4&&(!/^EX-[0-9A-F]{32}$/.test(j.identity||'')||store.getItem(TRADE_ID_KEY)!==j.identity))return false;
 if(j.version===5&&(store.getItem(TRADE_ID_KEY)!==j.identity||(j.identity!==null&&!/^EX-[0-9A-F]{32}$/.test(j.identity))))return false;
 const allowed=new Set([permanentSlotKey(j),warehouseEntitlementKey(j)]);for(let n=1;n<=6;n++){const k=characterStorageKeys(n);allowed.add(k.main);allowed.add(k.backup);allowed.add(receiptKey(n));}
 if(new Set(j.rows.map(r=>r.key)).size!==j.rows.length||j.rows.some(r=>!allowed.has(r.key)||(r.before!==null&&typeof r.before!=='string')||typeof r.after!=='string'))return false;
 if((j.version===4||j.version===5)&&j.rows.some(r=>r.beforeDigest!==(r.before===null?null:importDigest(r.before))||r.afterDigest!==importDigest(r.after)))return false;
 for(const r of j.rows){const v=store.getItem(r.key);if(v!==r.before&&v!==r.after)return false;}
 for(const r of j.rows){if(r.before===null)store.removeItem(r.key);else store.setItem(r.key,r.before);if(store.getItem(r.key)!==r.before)return false;}
 store.removeItem(ACCOUNT_IMPORT_JOURNAL);return store.getItem(ACCOUNT_IMPORT_JOURNAL)===null;
}
function restoreAccountBundle(store,bundle){
 let journalStarted=false;try{
 if(store.getItem(ACCOUNT_IMPORT_JOURNAL)!==null||store.getItem(RECEIPT_JOURNAL)!==null)return false;
 if(!bundle||bundle.format!=='ember-recovery-raw-v1'||!bundle.entries||typeof bundle.entries!=='object'||Array.isArray(bundle.entries))return false;
 const entries=bundle.entries, map=new Map(), allowed=new Set([TRADE_ID_KEY,TRADE_LEDGER_KEY]);
 for(let n=1;n<=6;n++){const k=characterStorageKeys(n);allowed.add(k.main);allowed.add(receiptKey(n));if(store.getItem(k.main)!==null||store.getItem(k.backup)!==null)return false;if(typeof entries[k.main]==='string')map.set(k.main,entries[k.main]);}
 if(!map.has(characterStorageKeys(1).main)||entries[WAREHOUSE_JOURNAL]!=null||entries[ACCOUNT_IMPORT_JOURNAL]!=null||entries[RECEIPT_JOURNAL]!=null)return false;
 const first=validateSave(JSON.parse(map.get(characterStorageKeys(1).main)));
 allowed.add(permanentSlotKey(first));allowed.add(warehouseEntitlementKey(first));
 for(const k of allowed){if(store.getItem(k)!==null)return false;if(Object.prototype.hasOwnProperty.call(entries,k)){if(typeof entries[k]!=='string')return false;map.set(k,entries[k]);}}
 const staged={getItem:k=>map.has(k)?map.get(k):null};
 const unlocked=permanentSlots(staged,first);permanentWarehouseExpansion(staged,first);
 for(let n=1;n<=6;n++){const raw=staged.getItem(characterStorageKeys(n).main);if(raw!==null){const c=validateSave(JSON.parse(raw));if(!c.saveRevision||!unlocked.includes(n))return false;}}
 accountWarehouseSnapshot(staged);
 if(map.has(TRADE_LEDGER_KEY)){const l=JSON.parse(map.get(TRADE_LEDGER_KEY));if(!l||l.version!==1||!['outgoing','claimed'].every(k=>Array.isArray(l[k])&&l[k].every(v=>typeof v==='string'&&v.length>0)))return false;tradeGiftRecords(l.gifts,l.outgoing);}
 const journal=JSON.stringify({version:2,rows:[...map].map(([key,v])=>({key,digest:importDigest(v),...(key===characterStorageKeys(1).main?{created:first.created}:{})}))});
 if(!transactionSpaceAvailable(store,journal,[...map.values()].map(after=>({after,before:null}))))return false;store.setItem(ACCOUNT_IMPORT_JOURNAL,journal);journalStarted=true;if(store.getItem(ACCOUNT_IMPORT_JOURNAL)!==journal)throw Error('journal failed');
 for(const [k,v] of map){if(store.getItem(k)!==null)throw Error('destination changed');store.setItem(k,v);if(store.getItem(k)!==v)throw Error('write failed');}
 store.removeItem(ACCOUNT_IMPORT_JOURNAL);return store.getItem(ACCOUNT_IMPORT_JOURNAL)===null;
 }catch(e){if(journalStarted)recoverAccountImport(store);return false;}
}
// R456: verified independent account checkpoint; never rotate with normal saves.
function majorCheckpointEntries(store){
 const entries={};
 for(let i=0;i<store.length;i++){
  const key=store.key(i);
  if(key&&/^(ashen_expedition_|ember_)/.test(key))entries[key]=store.getItem(key);
 }
 return entries;
}
async function majorCheckpoint(reason){
 const writable=()=>mainWritable&&recoveryLockValid()&&warehouseJournalClear(localStorage)&&localStorage.getItem(ACCOUNT_IMPORT_JOURNAL)===null;
 if(!writable())throw Error('writer unavailable');
 const entries=majorCheckpointEntries(localStorage);
 const verifySource=()=>{
  if(!writable())throw Error('writer changed');
  const current=majorCheckpointEntries(localStorage),keys=Object.keys(entries);
  if(Object.keys(current).length!==keys.length||keys.some(key=>current[key]!==entries[key]))throw Error('checkpoint stale');
 };
 const raw=JSON.stringify({format:'ember-recovery-raw-v1',entries,exportedAt:Date.now()});
 const entry={raw,at:Date.now(),digest:importDigest(raw),reason};
 const db=await openMirror();
 try{
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('snapshots','readwrite'),os=tx.objectStore('snapshots'),key='major-'+reason;
   let failure;
   tx.oncomplete=resolve;
   tx.onabort=tx.onerror=()=>reject(failure||Error('checkpoint failed'));
   os.put(entry,key);
   const request=os.get(key);
   request.onsuccess=()=>{
    try{
     const saved=request.result;
     if(!saved||saved.raw!==raw||saved.digest!==entry.digest)throw Error('checkpoint failed');
     verifySource();
    }catch(error){
     failure=error;
     tx.abort();
    }
   };
  });
 }finally{db.close();}
 verifySource();
 return entries;
}
function restoreSelectedSnapshot(store,slot,raw){
 let started=false;try{
 if(!Number.isInteger(slot)||slot<1||slot>6||!warehouseJournalClear(store)||store.getItem(ACCOUNT_IMPORT_JOURNAL)!==null)return false;
 const k=characterStorageKeys(slot),c=validateSave(JSON.parse(raw));if(!c.saveRevision||c.bossRoom)return false;
 const id=store.getItem(TRADE_ID_KEY),ledgerRaw=store.getItem(TRADE_LEDGER_KEY),ledger=ledgerRaw===null?{version:1,outgoing:[],claimed:[]}:JSON.parse(ledgerRaw);
 if(ledger.version!==1||!['outgoing','claimed'].every(x=>Array.isArray(ledger[x])&&ledger[x].every(v=>typeof v==='string'&&v)))return false;
 tradeGiftRecords(ledger.gifts,ledger.outgoing);
 if(id===null){if(c.portableTrade||ledger.outgoing.length||ledger.claimed.length||Object.keys(ledger.gifts||{}).length)return false;}
 else if(!/^EX-[0-9A-F]{32}$/.test(id)||!c.portableTrade||c.portableTrade.identity!==id||JSON.stringify(c.portableTrade.ledger)!==JSON.stringify(ledger))return false;
 const evidence=[];for(const key of [k.main,k.backup]){try{const v=validateSave(JSON.parse(store.getItem(key)));evidence.push(v)}catch(e){}}
 if(evidence.some(v=>v.created!==c.created||v.bossRoom||(v.portableTrade&&v.portableTrade.identity!==id)))return false;
 const receipt=readReceipt(store,slot);
 if(receipt&&receipt.created!==c.created)return false;
 if(!evidence.length&&!receipt)return false;
 Object.assign(c,mergeReceipts(c,receipt,...evidence));
 const first=slot===1?c:readCharacterSlot(store,1).candidate;if(!first)return false;
 const slots=permanentSlots(store,first),exp=permanentWarehouseExpansion(store,first);if(!slots.includes(slot))return false;
 if(slot===1){c.unlockedSlots=slots;c.warehouseExpansion=exp;}
 reconcileTradeSave(c,ledger);c.saveRevision=String(now())+'-'+uid();const next=packSave(c);validateSave(JSON.parse(next));
 const rows=[];const add=(key,after)=>{const before=store.getItem(key);if(before!==after)rows.push({key,before,after,beforeDigest:before===null?null:importDigest(before),afterDigest:importDigest(after)})};
 add(k.main,next);add(k.backup,next);add(receiptKey(slot),JSON.stringify({version:1,created:c.created,...mergeReceipts(c)}));add(permanentSlotKey(first),JSON.stringify(slots));add(warehouseEntitlementKey(first),JSON.stringify(exp));
 const staged={getItem:key=>rows.find(r=>r.key===key)?.after??store.getItem(key)};const snapshot=accountWarehouseSnapshot(staged);if(snapshot.identity!==id||snapshot.overCapacity)return false;
 const journal=JSON.stringify({version:5,created:first.created,identity:id,rows});if(!transactionSpaceAvailable(store,journal,rows))return false;
 store.setItem(ACCOUNT_IMPORT_JOURNAL,journal);started=true;if(store.getItem(ACCOUNT_IMPORT_JOURNAL)!==journal)throw Error('journal');
 for(const r of rows){if(store.getItem(r.key)!==r.before)throw Error('conflict');store.setItem(r.key,r.after);if(store.getItem(r.key)!==r.after)throw Error('write');}
 store.removeItem(ACCOUNT_IMPORT_JOURNAL);return store.getItem(ACCOUNT_IMPORT_JOURNAL)===null;
 }catch(e){if(started)recoverAccountImport(store);return false;}
}
async function selectedRecovery(){
 const key=new URLSearchParams(location.search).get('restore');if(!key)return false;
 try{const m=/^(?:local-)?slot([1-6])(?:-hour-[0-5]|-recent-[0-4]|-day-[0-6]|-quota-archive(?:-[0-9]+-[0-9a-f]{8})?)?$/.exec(key);if(!m)throw Error('invalid key');let entry;if(key.startsWith('local-')){if(key!=='local-slot'+m[1])throw Error('invalid local key');const raw=localStorage.getItem(characterStorageKeys(Number(m[1])).backup);if(raw===null)throw Error('missing backup');entry={slot:Number(m[1]),raw,digest:importDigest(raw)}}else{const db=await openMirror();try{entry=await new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readonly'),q=tx.objectStore('snapshots').get(key);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)})}finally{db.close()}}
 if(!entry||entry.slot!==Number(m[1])||entry.digest!==importDigest(entry.raw)||entry.digest!==new URLSearchParams(location.search).get("digest"))throw Error('checksum');const c=validateSave(JSON.parse(entry.raw));if(!confirm('還原 '+c.hero.name+' Lv.'+c.hero.level+'？目前進度將被取代。'))throw Error('cancelled');await majorCheckpoint('restore');if(!restoreSelectedSnapshot(localStorage,Number(m[1]),entry.raw))throw Error('identity, ledger, capacity or transaction conflict');alert('還原成功');
 }catch(e){alert('還原未完成：'+String(e.message||e)+'。請保留救援資料。')}finally{mainWritable=false;location.replace('index.html')}return true;
}
// R584 P9: a portable character JSON is a valid recovery source without an existing account.
function parsePortableCharacter(raw){
 let c=JSON.parse(String(raw).replace(/^\uFEFF/,''));
 if(!c||typeof c!=='object'||Array.isArray(c))throw Error('invalid character JSON');
 if(c.portableTrade!==undefined){try{validatePortableTrade(c.portableTrade)}catch(e){delete c.portableTrade;}}
 c=validateSave(c);if(!c||!c.hero||!Number.isSafeInteger(c.created)||c.created<=0)throw Error('invalid character identity');return c;
}
// R584 P11: distinguish replacement authorization from identity equality.
function portableArchiveKey(k,kind,digest){return k.beforeImport+'_'+kind+'_'+digest.replace(':','_');}
function portableImportDestination(store,slot,c){
 const k=characterStorageKeys(slot),main=store.getItem(k.main),backup=store.getItem(k.backup),receipt=store.getItem(receiptKey(slot));
 let old=null;for(const raw of [main,backup]){if(raw===null)continue;try{old=validateSave(JSON.parse(raw));if(old)break;}catch(e){}}
 const r=parseReceipt(receipt),replace=(main!==null||backup!==null||r!==null)&&(!old||old.created!==c.created||!!r&&r.created!==c.created);
 return {main,backup,receipt,old,replace};
}
function samePortableDestination(a,b){return a.main===b.main&&a.backup===b.backup&&a.receipt===b.receipt;}
function archivePortableRaw(store,k,kind,raw){
 if(raw===null)return;
 const key=portableArchiveKey(k,kind,saveFingerprint(raw)),prior=store.getItem(key);
 if(prior!==null&&prior!==raw)throw Error('archive conflict');
 if(prior===null)store.setItem(key,raw);
 if(store.getItem(key)!==raw)throw Error('archive verification failed');
}
function portableAccountClaims(source){
 if(!source)return null;const result={};
 for(const k of ['created','firstCharacterAt','loginDays','activityClaims','compensationClaims','backupRewardDay','lastExportAt','dailyReward'])if(source[k]!==undefined)result[k]=source[k];
 return result;
}
function replacePortableCharacter(store,slot,d,c){
 const k=characterStorageKeys(slot),r=parseReceipt(d.receipt);
 // Keep account-wide claim evidence, never copy another character's gear or progression.
 Object.assign(c,mergeReceipts(c,portableAccountClaims(d.old),portableAccountClaims(r)));
 const packed=packSave(c),next=validateSave(JSON.parse(packed));
 if(!next||!samePortableDestination(d,portableImportDestination(store,slot,c)))throw Error('save changed');
 const receipt=JSON.stringify({version:1,created:c.created,...mergeReceipts(c)});parseReceipt(receipt);
 archivePortableRaw(store,k,'main',d.main);archivePortableRaw(store,k,'backup',d.backup);
 const journal=JSON.stringify({version:2,slot,before:saveFingerprint(d.main),after:saveFingerprint(packed),backup:saveFingerprint(d.backup),previous:d.receipt,next:receipt});
 if(!warehouseJournalClear(store)||!samePortableDestination(d,portableImportDestination(store,slot,c)))throw Error('save changed');
 store.setItem(RECEIPT_JOURNAL,journal);
 if(store.getItem(RECEIPT_JOURNAL)!==journal)throw Error('receipt journal write failed');
 try{store.setItem(k.main,packed);if(store.getItem(k.main)!==packed)throw Error('save verification failed');}catch(e){recoverReceipts(store);throw e;}
 if(!recoverReceipts(store))throw Error('restore written; finalization pending, reload to recover');
 return true;
}
function restorePortableCharacterOrThrow(store,raw,slot=1,authorization=null){
 if(!warehouseJournalClear(store))throw Error('pending save transaction');
 const k=characterStorageKeys(slot),c=parsePortableCharacter(raw),d=portableImportDestination(store,slot,c);
 if(authorization&&!samePortableDestination(d,authorization))throw Error('save changed');
 if(d.replace&&!authorization)throw Error('different character: explicit replacement required');
 const id=store.getItem(TRADE_ID_KEY);
 if(c.portableTrade){rememberHonorIdentity(c,c.portableTrade.identity);if(id===null||c.portableTrade.identity!==id)delete c.portableTrade;}
 c.saveRevision=String(now())+'-'+uid();
 if(d.replace)return replacePortableCharacter(store,slot,d,c);
 const packed=packSave(c),next=validateSave(JSON.parse(packed));
 if(!next||!samePortableDestination(d,portableImportDestination(store,slot,c)))throw Error('save changed');
 writeMainWithReceipts(store,slot,d.main,packed,next,{strictBackup:true});
 return true;
}
function confirmPortableImport(c,d){
 const label=String(c.hero.name)+' Lv.'+c.hero.level;
 if(d.replace)return confirm(localized('恢復 '+label+' 並替換目前角色？原角色及舊備份會另存於救援資料，領獎紀錄保留。','Restore '+label+' and replace the current character? Existing character and backup will be archived; claim records retained.'));
 return confirm(localized('匯入 '+label+' 的存檔？','Import save for '+label+'?'));
}
function restorePortableCharacter(store,raw,slot=1){try{return restorePortableCharacterOrThrow(store,raw,slot)}catch(e){return false;}}
function importFailureText(e){
 const detail=String(e&&e.message||e||'unknown').slice(0,160);
 return localized('R584 P11 匯入失敗：','R584 P11 import failed: ')+(isSaveQuota(e)?localized('瀏覽器儲存容量不足。請保留原始 JSON。','Browser storage quota exceeded. Keep the original JSON.'):detail)+localized('（原始檔案未修改）',' (Original file unchanged)');
}
function importEmptyAccount(file){
 if(!file||characterImportBusy)return;
 if(file.size>60*1024*1024)return alert(localized('檔案過大','File too large'));
 const r=new FileReader();characterImportBusy=true;
 r.onerror=()=>{characterImportBusy=false;alert(localized('讀取失敗','Read failed'));};r.onabort=()=>{characterImportBusy=false;};
 r.onload=async()=>{try{
  if(!mainWritable||!recoveryLockValid()||!warehouseJournalClear(localStorage))throw Error('writer unavailable');
  const raw=String(r.result).replace(/^\uFEFF/,''),data=JSON.parse(raw),bundle=data&&data.format==='ember-recovery-raw-v1',overwrite=existingSaveEvidence(localStorage);
  const c=bundle?null:parsePortableCharacter(raw),d=c?portableImportDestination(localStorage,1,c):null;
  if(bundle?!confirm(localized(overwrite?'匯入並覆蓋目前帳號進度？':'從備份恢復帳號？',overwrite?'Replace account progress?':'Restore account from backup?')):!confirmPortableImport(c,d))return;
  if(bundle&&overwrite){try{await majorCheckpoint('account-import');}catch(e){throw e;}}
  if(!mainWritable||!recoveryLockValid()||!warehouseJournalClear(localStorage))throw Error('writer changed');
  const ok=bundle?(overwrite?overwriteAccountBundle:restoreAccountBundle)(localStorage,data):restorePortableCharacterOrThrow(localStorage,raw,1,d);
  if(!ok)throw Error('restore rejected');mainWritable=false;auto=false;location.reload();
 }catch(e){if(localStorage.getItem(ACCOUNT_IMPORT_JOURNAL)!==null||localStorage.getItem(RECEIPT_JOURNAL)!==null){mainWritable=false;showWarehouseRecoveryBlock();return;}alert(importFailureText(e));}finally{characterImportBusy=false;}};
 try{r.readAsText(file);}catch(e){characterImportBusy=false;alert(localized('讀取失敗','Read failed'));}
}
let characterImportBusy=false;
function importSave(file){
 if(!file||characterImportBusy)return;
 const message=(zh,en)=>alert(localized(zh,en));
 const ready=()=>mainWritable&&state&&!combatLocked()&&recoveryLockValid()&&!checkExternalSave()&&warehouseJournalClear(localStorage)&&localStorage.getItem(ACCOUNT_IMPORT_JOURNAL)===null;
 if(file.size>60*1024*1024)return message('存檔過大。','Save file too large.');
 if(!ready())return message('請先停止狩獵並確認存檔無衝突。','Stop hunting and resolve save conflicts first.');
 const owner=state,slot=activeSlot,r=new FileReader();characterImportBusy=true;
 r.onerror=()=>{characterImportBusy=false;message('無法讀取存檔。','Unable to read save file.');};
 r.onabort=()=>{characterImportBusy=false;};
 r.onload=async()=>{try{
  const raw=String(r.result),c=parsePortableCharacter(raw);
  if(state!==owner||activeSlot!==slot||!ready())throw Error('writer changed');
  if(!saveGame(false))throw Error(localized('目前角色保存失敗，請回角色選擇頁匯入','Current save failed; import from character selection'));
  const d=portableImportDestination(localStorage,slot,c);
  if(!confirmPortableImport(c,d))return;
  if(state!==owner||activeSlot!==slot||!ready())throw Error('writer changed');
  restorePortableCharacterOrThrow(localStorage,raw,slot,d);
  mainWritable=false;auto=false;location.reload();
 }catch(e){if(localStorage.getItem(ACCOUNT_IMPORT_JOURNAL)!==null||localStorage.getItem(RECEIPT_JOURNAL)!==null){mainWritable=false;auto=false;showWarehouseRecoveryBlock();return;}
  alert(importFailureText(e));
 }finally{characterImportBusy=false;}};
 try{r.readAsText(file);}catch(e){characterImportBusy=false;message('無法讀取存檔。','Unable to read save file.');}
}
// Offline combat is an estimate; never consume protected supplies or risk death.
function offlineSurvival(h,damage,planned,used,safe=true,reserve=safe?Math.ceil(h.maxHp*.25):1){let n=0;const floor=reserve;if(h.hp<=0||(safe&&damage>h.maxHp-floor))return 0;for(;n<planned;n++){while(h.hp<h.maxHp*.65||h.hp-damage<floor){let id=h.hp<h.maxHp*.25?'herb':'healthPotion';let i=state.inventory.findIndex(e=>e.item==='healthPotion'&&e.qty>0&&!e.locked&&!e.favorite);if(i<0&&(id==='herb'||h.hp-damage<floor))i=state.inventory.findIndex(e=>e.item==='herb'&&e.qty>0&&!e.locked&&!e.favorite);if(i<0||h.hp>=h.maxHp)break;let e=state.inventory[i];h.hp=Math.min(h.maxHp,h.hp+potionAmount(e.item,h));used[e.item]=(used[e.item]||0)+1;usageAdd('potion');usageAdd('autoPotion');if(--e.qty===0)state.inventory.splice(i,1)}if(h.hp<=0)break;if(h.hp-damage<floor){if(!safe)h.hp=0;break}h.hp-=damage}return n}
const OFFLINE_LOOT_LIMIT=2000;
// R583: every effective kill gets a loot roll; legacy allocation helper remains available.
function offlineLootAllocation(rows,limit=OFFLINE_LOOT_LIMIT){const total=rows.reduce((sum,r)=>sum+r.n,0);if(total<=limit)return rows.map(r=>r.n);const exact=rows.map(r=>r.n*limit/total),counts=exact.map(Math.floor);let left=limit-counts.reduce((a,b)=>a+b,0);const order=exact.map((v,i)=>({i,f:v-counts[i]})).sort((a,b)=>b.f-a.f||a.i-b.i);for(let j=0;j<left;j++)counts[order[j].i]++;return counts}
function offlinePolicy(s=state){let p=s?.offlinePolicy;return {enabled:p?.enabled!==false,hours:24,safe:s?.huntPreferenceVersion!==1||p?.safe!==false}}
function legacyHuntRules(s=state){return s.huntModesMigrated!==true}
function setHuntMigration(){
 if(state.huntPreferenceVersion===1)return;
 state.offlinePolicy=offlinePolicy();
 state.huntPreferenceVersion=1;
 state.huntModesMigrated=true;
 delete state.huntDeathCooldown;
}
function migrateHuntModes(){
 if(state.huntPreferenceVersion===1)return true;
 const before=JSON.stringify(state);
 setHuntMigration();
 if(saveGame(false))return true;
 restoreStateSnapshot(JSON.parse(before));
 return false;
}
function saveOfflineSetting(enabled,safe=offlinePolicy().safe){
 const before=JSON.parse(JSON.stringify(state));
 setHuntMigration();
 if(state.offlinePolicy.safe!==safe)delete state.huntDeathCooldown;
 state.offlinePolicy={...offlinePolicy(),enabled,safe};
 state.recommendationConfigured={...state.recommendationConfigured,offline:true};
 if(saveGame(false))return true;
 restoreStateSnapshot(before);
 alert(localized('離線設定保存失敗，請重試。','Offline settings could not be saved. Please retry.'));
 return false;
}
function offlineSettingsModal(back=settingsModal){
 if(typeof back!=='function')back=settingsModal;
 const policy=offlinePolicy();
 showModal('狩獵與離線設定',
 '<div class="setting"><p>'+uiText('display.offlineSettingsModal.2',"安全狩獵：低血量時自動休整；離線及背景補算可避開新出現的高風險特殊魔物（扣搜尋時間、無獎勵）。無安全魔物或既有戰鬥過危險仍會暫停。")+'</p><label><input type="checkbox" id="offlineEnabled"> '+uiText('display.offlineSettingsModal.3',"啟用離線狩獵")+'</label><p>'+uiText('display.offlineSettingsModal.4',"最長 24 小時，離線效率 80%。在線背景補算不受此開關影響。休整計入離線時間。")+'</p><p>'+uiText('display.offlineSettingsModal.5',"補算遵守自動技能設定：一般較長遭遇估算攻擊技能及魔力補給；魔力不足改用普攻。承傷按估算回合分配，包含週期重擊、破甲及持續傷害；生命與魔力補給共用 3 秒冷卻。普通魔物成功擊殺後估算少量吸血；未使用攻擊技能時可估算治療，消耗魔力，不降低安全門檻。")+'</p><details class="info-section"'+(policy.safe?'':' open')+'><summary>'+uiText('display.offlineSettingsModal.6',"進階狩獵設定")+'</summary><label><input type="checkbox" id="adventureHunt"> '+uiText('display.offlineSettingsModal.7',"啟用冒險狩獵")+'</label><p>'+uiText('display.offlineSettingsModal.8',"冒險狩獵適用於在線及離線自動狩獵。可能死亡並承受原有處置，回營休整後嘗試續戰。")+'</p></details></div>'+
 '<div class="modalactions"><button id="offlineCancel">'+uiText('display.offlineSettingsModal.9',"返回")+'</button><button id="offlineApply" class="goldbtn">'+uiText('display.offlineSettingsModal.10',"保存設定")+'</button></div>');
 $('offlineEnabled').checked=policy.enabled;
 $('adventureHunt').checked=!policy.safe;
 $('offlineCancel').onclick=back;
 $('offlineApply').onclick=()=>{if(saveOfflineSetting($('offlineEnabled').checked,!$('adventureHunt').checked))back()};
}
const ONLINE_KEY="ember-expedition-online-v1";
let onlineWriteAt=0;
function recordLoginDay(clock=Date.now()){if(!state||!mainWritable||lastSaveFailure)return false;const day=dailyRewardDay(clock);if((state.loginDays||[]).includes(day))return true;const prior=state.loginDays;state.loginDays=[...new Set([...(prior||[]),day])];if(saveGame(false))return true;if(prior===undefined)delete state.loginDays;else state.loginDays=prior;return false;}
function markOnline(force=false){if(!state||lastSaveFailure==="SaveConflict")return;const at=now();if(!force&&at-onlineWriteAt<15000)return;onlineWriteAt=at;recordLoginDay(at);try{localStorage.setItem(ONLINE_KEY,JSON.stringify({created:state.created,at,account:true,slot:activeSlot}))}catch(e){}try{sessionStorage.setItem(ONLINE_KEY,JSON.stringify({created:state.created,at,account:true,slot:activeSlot}))}catch(e){}}
function offlineStart(s,at,markers){let start=Number(s.lastSeen)||at;for(const m of markers){if(m&&(m.created===s.created||m.account===true)&&Number.isFinite(m.at)&&m.at<=at)start=Math.max(start,m.at)}return Math.min(at,start)}
// Only the last active character may settle the account's offline interval.
function offlineSlotEligible(store,slot,c,at){try{const raw=store.getItem(ONLINE_KEY);if(raw===null)return slot===1&&![2,3,4,5,6].some(n=>existingSaveEvidence(store,n));const m=JSON.parse(raw);return m.account===true&&Number.isFinite(m.at)&&m.at<=at&&m.created===c.created&&(m.slot===slot||(m.slot===undefined&&slot===1));}catch(e){return false}}
function onlineMarkers(){let out=[];try{out.push(JSON.parse(localStorage.getItem(ONLINE_KEY)))}catch(e){}try{out.push(JSON.parse(sessionStorage.getItem(ONLINE_KEY)))}catch(e){}return out}
// Background timers may be throttled; only compensate missing ordinary auto-hunt steps.
let backgroundClock=null;
function backgroundGap(previous,at,hidden,eligible,key){
 const same=previous&&previous.key===key&&previous.eligible&&eligible;
 const gap=same&&previous.hidden?Math.max(0,at-previous.at-250):0;
 const pending=same?Math.min(86400000,previous.pending+gap):0;
 const retryAt=same?previous.retryAt||60000:60000;
 const elapsed=pending>=(!hidden?60000:retryAt)?pending:0;
 return {clock:{at,hidden,eligible,key,pending:elapsed||!hidden?0:pending,retryAt:elapsed||!hidden?60000:retryAt},elapsed};
}
function backgroundCatchup(){
 const eligible=!!(state&&auto&&(!state.inCamp||state.huntRest>0)&&!expedition&&!dungeon&&!state.bossRoom&&state.hero.hp>0);
 const step=backgroundGap(backgroundClock,now(),document.hidden,eligible,state?state.created+':'+state.map:'');backgroundClock=step.clock;
 if(!step.elapsed)return false;
 if(checkExternalSave())return true;
 const result=offlineProgress(step.elapsed/1000);
 if(result==='deferred'){if(document.hidden){backgroundClock.pending=step.elapsed;backgroundClock.retryAt=Math.min(86400000,step.elapsed+60000);}return false;}
 if(!result||['death','risk'].includes(state.offlineSummary.pause)||(!state.offlineSummary.pause&&state.offlineSummary.reason)){auto=false;const reason=result?(offlinePauseText(state.offlineSummary.pause)||state.offlineSummary.reason):localized('結算未保存，請檢查存檔。','Settlement could not be saved.');
  addLog(localized('背景狩獵已停止：','Background hunt stopped: ')+reason,'bad');}
 if(result){lastTimedSave=now();if(state.inCamp)renderCamp();else if(auto)autoCleanBag();}
 if(!document.hidden)renderAll();
 return true;
}
function settlementAttackPower(stats,hero,element,enemyElement){
 const match=element&&enemyElement===element;
 const weak=(element==='fire'&&enemyElement==='ice')||(element==='ice'&&enemyElement==='fire')||(element==='holy'&&enemyElement==='dark');
 return element?stats.magic*(1+stats.mastery*.015)*(1+(hero.elementLevel||0)*.03)*(match?.75:weak?1.35:1):stats.atk;
}
// P38: retain the settlement time model, but share the live per-hit damage floor.
// Do not credit random evasion, resistance, leech or guard in the safety estimate.
function settlementIncomingRisk(enemy,turns,stats,hero,weather={risk:1},existing=false){
 const reduction=enemy.element?Math.max(0,1-(Number(hero.elementLevel)||0)*.02):1;
 const skill=fieldSkill(enemy),period=skill?skill[2]:0;
 const offset=existing?Math.max(0,Math.floor(Number(enemy.turn)||0)):0;
 const hit=(mult,def)=>Math.max(1,Math.ceil(incomingDamageBase(enemy.atk*mult,def,enemy.rank,!!enemy.boss,!!enemy.abyss)*reduction*weather.risk));
 // A boss can change phase during an encounter. Charge turns are not discounted.
 const patterns=enemy.boss?[1,2,3].map(phase=>bossPattern({...enemy,phase})):[];
 const pattern=patterns.length?{period:Math.min(...patterns.map(p=>p.period)),mult:Math.max(...patterns.map(p=>p.mult))}:null;
 let total=0,peak=0;const armor=existing?Math.max(0,Number(playerStatus.armorBreak)||0):0;
 const poison=existing?Math.max(0,Number(playerStatus.poison)||0):0,burn=existing?Math.max(0,Number(playerStatus.burn)||0):0;
 // O(1) for arbitrarily weak characters: conservative count of periodic skills and debuffs.
 const normal=hit(1,stats.def),uses=period?Math.floor((turns+offset)/period)-Math.floor(offset/period):0;
 const broken=hit(1,Math.round(stats.def*.85));
 const armorTurns=Math.min(turns,Math.max(0,armor)+(skill&&skill[3]==='armorBreak'?2*uses:0));
 total=turns*normal+armorTurns*Math.max(0,broken-normal);
 peak=armorTurns?broken:normal;
 if(uses){const special=hit(skill[1],armorTurns?Math.round(stats.def*.85):stats.def);total+=uses*Math.max(0,special-normal);peak=Math.max(peak,special);}
 if(pattern){const charges=Math.min(turns,Math.ceil(turns/pattern.period)+(existing&&enemy.warning?1:0));const heavy=hit(pattern.mult,armorTurns?Math.round(stats.def*.85):stats.def);total+=charges*Math.max(0,heavy-normal);peak=Math.max(peak,heavy);}
 // Count both subsequent ticks per application, even near the end, to cover uncertainty.
 // Live DoT is nonlethal on its own; this aggregate budget is intentionally conservative.
 const poisonTicks=poison+(skill&&skill[3]==='poison'?uses*2:0),burnTicks=burn+(skill&&skill[3]==='burn'?uses*2:0);
 const poisonDamage=poisonTicks?statusTickDamage('poison',hero):0,burnDamage=burnTicks?statusTickDamage('burn',hero):0;
 total+=poisonTicks*poisonDamage+burnTicks*burnDamage;
 return {damage:Math.ceil(total),peak:peak+poisonDamage+burnDamage};
}
function offlineEncounterEstimate(row,profile,stats,hero,weather={power:1,hit:1,risk:1},id=null,enemyOverride=null,existing=false){
 const power=settlementAttackPower(stats,hero,basicAttackElement(hero.classId),row[8]);
 const damage=Math.max(1,power*weather.power-row[4]);
 const attackTurns=Math.max(1,Math.ceil(row[2]*profile.hp/(damage*weather.hit)));
 const seconds=Math.max(8,attackTurns*2);
 const enemy=enemyOverride||{id,atk:Math.round(row[3]*profile.atk),rank:row[5],element:row[8]};
 const conservative=settlementIncomingRisk(enemy,seconds/2,stats,hero,weather,existing);
 // The minimum settlement duration includes encounter overhead, not four guaranteed attacks.
 // P44: use estimated combat turns for fresh ordinary safety and cost; specials retain the conservative budget.
 const turns=existing||enemy.boss||enemy.world||enemy.golden||enemy.trait?seconds/2:attackTurns;
 const risk=turns===seconds/2?conservative:settlementIncomingRisk(enemy,turns,stats,hero,weather,existing);
 const steps=[];let previous=0;const stride=Math.max(1,Math.ceil(turns/120));
 for(let end=Math.min(stride,turns);end<=turns;end=Math.min(turns,end+stride)){
  const cumulative=settlementIncomingRisk(enemy,end,stats,hero,weather,existing).damage;
  steps.push({turn:steps.length*stride,damage:cumulative-previous});previous=cumulative;
  if(end===turns)break;
 }
 return {seconds,...risk,conservativeDamage:conservative.damage,steps};
}
function offlineFieldEncounter(row,map,growth,stats,hero,average,worst,existing){
 const d=row.d;
 const hp=Math.round(d[2]*growth.hp);
 const plan=existing?{enemy:existing,misses:null}:fieldEncounterPlan({
  id:row.id,name:monsterName(row.id),rank:d[5],boss:false,maxHp:hp,hp,
  atk:Math.round(d[3]*growth.atk),def:d[4],exp:d[7],element:d[8],phase:1
 },Math.random(),true);
 const enemy=plan.enemy;
 if(!existing)applyFieldHuntProfile(enemy,map,growth,d);
 if(!enemy.world&&!enemy.golden&&!enemy.trait&&!existing)return {...row,...plan};
 const base=[d[0],d[1],enemy.hp,enemy.atk,enemy.def,enemy.rank,d[6],enemy.exp,enemy.element];
 const scale={hp:1,atk:1};
 const estimate=weather=>offlineEncounterEstimate(base,scale,stats,hero,weather,enemy.id,enemy,!!existing);
 return {...row,...plan,...estimate(average),worst:estimate(worst).conservativeDamage};
}

const huntPauseText={
 rest:['正在休整，下次結算可繼續。','Resting. Hunting can resume in the next session.'],
 risk:['風險過高，狩獵已暫停。','Hunting paused because the risk is too high.'],
 death:['再次遇到致命風險，狩獵已暫停。','Hunting paused after another lethal risk.'],
 avoid:['已避開高風險遭遇，本次未完成擊殺。','Risky encounters were avoided; no kills were completed.'],
 time:['剩餘時間不足以完成擊殺。','Remaining time was too short to finish an encounter.'],
 cap:['已達 24 小時結算上限。','The 24-hour settlement cap was reached.']
};
function offlinePauseText(code){return localized(...(huntPauseText[code]||['','']))}
function offlineHuntRows(map,stats,h,elapsed,at){
 const element=basicAttackElement(h.classId);
 const scale=fieldHuntProfile(map,fieldMonsterScale(h.level,map.level));
 const average=weatherAverage(map,element,at-elapsed*1000,at),worst=weatherWorst(map,element);
 return map.monsters.map(id=>{
  const d=DATA.monsters[id];
  return {id,d,n:0,...offlineEncounterEstimate(d,scale,stats,h,average,id),
   worst:offlineEncounterEstimate(d,scale,stats,h,worst,id).damage};
 });
}
const OFFLINE_EFFICIENCY=.8;
function simulateHuntRest(rows,h,elapsed,policy,used,efficiency=OFFLINE_EFFICIENCY){
 let hunting=0,resting=0,deaths=0,pause='',rest=state.huntRest||0;
 let safetyKills=state.huntDeathCooldown||0;
 if(policy.safe&&rows.every(row=>row.worst>h.maxHp*.65))pause='risk';
 const floor=Math.ceil(h.maxHp*.25);
 const share=elapsed/rows.length;
 for(const row of rows){
  let remaining=share;
  const encounterTime=row.seconds/efficiency;
  while(remaining>0){
   if(rest>0){
    const spent=Math.min(rest,remaining);
    rest-=spent;
    remaining-=spent;
    resting+=spent;
    if(rest>0)break;
    h.hp=h.maxHp;
    h.mp=h.maxMp;
   }
   if(policy.safe&&row.worst>h.maxHp*.65)break;
   if(remaining<encounterTime)break;
   if(!policy.safe&&safetyKills>0&&h.hp<=row.damage){
    // Let available potions prevent a second fatal encounter without applying a death.
    const n=offlineSurvival(h,row.damage,1,used,true,1);
    if(!n){pause='death';break}
   }else if(!offlineSurvival(h,row.damage,1,used,policy.safe)){
    if(policy.safe){
     if(h.hp===h.maxHp&&row.damage>h.maxHp-floor){pause='risk';break}
     rest=HUNT_REST_SECONDS;
    }else{
     remaining-=encounterTime;
     hunting+=encounterTime;
     deaths++;
     usageAdd('death');
     h.hp=Math.max(1,Math.round(h.maxHp*.35));
     h.mp=Math.round(h.maxMp*.3);
     safetyKills=20;
     rest=HUNT_REST_SECONDS;
    }
    continue;
   }
   row.n++;
   remaining-=encounterTime;
   hunting+=encounterTime;
   safetyKills=Math.max(0,safetyKills-1);
  }
  if(pause==='death')break;
 }
 if(rest>0){
  state.huntRest=rest;
  state.inCamp=true;
  pause='rest';
 }else if(state.huntRest>0||deaths||pause==='death'){
  delete state.huntRest;
  state.inCamp=pause==='death';
 }
 if(safetyKills||state.huntDeathCooldown!==undefined)state.huntDeathCooldown=safetyKills;
 return {hunting,resting,deaths,pause};
}
function offlineLootTotals(){
 let gear=0,materials=0,pending=0;
 for(const list of [state.inventory,state.pendingLoot||[],state.materialVault||[]]){
  for(const e of list){
   const item=DATA.items[e.item];
   if(item.slot)gear+=e.qty;
   else if(item.type==='material')materials+=e.qty;
   if(list===state.pendingLoot)pending+=e.qty;
  }
 }
 return {gear,materials,pending};
}
// P39: a bounded damage-budget timeline, not a live combat replay. A failed safe
// attempt is discarded before supplies are committed; adventure deaths retain costs.
function settlementSupplyPlan(encounter,h,elapsed,efficiency,potionReady,safe,floor){
 let hp=h.hp,ready=potionReady;const doses=new Map();
 const usable=id=>state.inventory.find(e=>e.item===id&&!e.locked&&!e.favorite&&e.qty>(doses.get(e)||0));
 for(const step of encounter.steps||[{turn:0,damage:encounter.damage}]){
  const at=elapsed+step.turn*2/efficiency;
  if(at>=ready&&(hp<h.maxHp*.65||hp-step.damage<floor)){
   const e=usable('healthPotion')||((hp<h.maxHp*.25||hp-step.damage<floor)?usable('herb'):null);
   if(e&&hp<h.maxHp){hp=Math.min(h.maxHp,hp+potionAmount(e.item,h));doses.set(e,(doses.get(e)||0)+1);ready=at+3;}
  }
  if(hp<=0||hp-step.damage<floor)return {ok:false,hp:safe?hp:0,ready,doses};
  hp-=step.damage;
 }
 return {ok:true,hp,ready,doses};
}
function commitSettlementSupplies(plan,h,used){
 for(const [e,count] of plan.doses){
  const i=state.inventory.indexOf(e);
  if(i<0||e.qty<count||e.locked||e.favorite)throw Error('Invalid settlement health supply');
  e.qty-=count;used[e.item]=(used[e.item]||0)+count;usageAdd('potion',count);usageAdd('autoPotion',count);
  if(!e.qty)state.inventory.splice(i,1);
 }
 h.hp=plan.hp;
}
// Conservative supplement to the existing basic-attack settlement model.
// At most one offensive skill per ordinary completed encounter, saving at most one 2s turn.
// No skill credit for specials, partial live encounters, healing, control or safety checks.
function settlementSkillPlan(encounter,h,stats,weatherFor,ready,elapsed,efficiency,existing,potionReady=0){
 const enemy=encounter.enemy;
 if(state.settings?.autoSkill===false||existing||enemy.boss||enemy.world||enemy.golden||enemy.trait||encounter.seconds<10)return null;
 const basic=basicAttackElement(h.classId),weather=weatherFor(basic);
 const normal=Math.max(1,settlementAttackPower(stats,h,basic,enemy.element)*weather.power-enemy.def)*weather.hit;
 const castAt=elapsed+2/efficiency;
 const potion=castAt>=potionReady&&h.mp<h.maxMp*.35?state.inventory.find(e=>e.item==='manaPotion'&&e.qty>0&&!e.locked&&!e.favorite):null;
 const refill=potion?Math.min(h.maxMp,h.mp+potionAmount('manaPotion',h)):h.mp;
 for(const id of skillOrder(h)){
  const sk=effectiveSkill(id);
  if(!sk||!(sk.power>0)||!(sk.cost>0)||!(sk.cd>0)||refill<sk.cost||(ready[id]||0)>castAt)continue;
  const sw=weatherFor(sk.element||null);
  const damage=Math.max(1,settlementAttackPower(stats,h,sk.element,enemy.element)*sk.power*sw.power-enemy.def)*sw.hit;
  if(!Number.isFinite(damage)||!Number.isFinite(normal)||damage<normal)continue;
  return {id,cost:sk.cost,cd:sk.cd,castAt,seconds:encounter.seconds-2,potion,refill};
 }
 return null;
}
function commitSettlementSkill(plan,h,used,ready){
 if(!plan)return;
 if(plan.potion){
  const i=state.inventory.indexOf(plan.potion);
  if(i<0||plan.potion.qty<=0||plan.potion.locked||plan.potion.favorite)throw Error('Invalid settlement mana supply');
  h.mp=plan.refill;used.manaPotion=(used.manaPotion||0)+1;
  usageAdd('potion');usageAdd('autoPotion');
  if(--plan.potion.qty===0)state.inventory.splice(i,1);
 }
 if(h.mp<plan.cost)throw Error('Invalid settlement mana cost');
 h.mp-=plan.cost;ready[plan.id]=plan.castAt+plan.cd;
}
// P40: conservative recovery after a completed fresh ordinary encounter.
// One estimated basic hit, capped by enemy HP and discounted by 50%. No safety credit.
function settlementLeechRecovery(encounter,h,stats,weather,rate,existing=false){
 const enemy=encounter.enemy;
 if(existing||!enemy||enemy.boss||enemy.world||enemy.golden||enemy.trait||h.hp<=0||h.hp>=h.maxHp||!(rate>0))return 0;
 const damage=Math.max(1,settlementAttackPower(stats,h,basicAttackElement(h.classId),enemy.element)*weather.power-enemy.def)*Math.max(0,Math.min(1,weather.hit));
 const budget=Math.min(enemy.hp,damage);
 if(!Number.isFinite(budget)||budget<=0)return 0;
 const restored=Math.min(h.maxHp-h.hp,Math.floor(budget*Math.min(.15,rate)*.5));
 h.hp+=restored;return restored;
}
// P41: post-encounter support only; never rescue a failed encounter or shorten its duration.
// Use the current preset, actual cost and cooldown, half the live healing formula.
function settlementHealPlan(encounter,h,stats,ready,castAt,existing=false,attackSkill=false){
 const enemy=encounter.enemy;
 if(state.settings?.autoSkill===false||existing||attackSkill||!enemy||enemy.boss||enemy.world||enemy.golden||enemy.trait||h.hp<=0||h.hp>=h.maxHp*.75)return null;
 for(const id of skillOrder(h)){
  const sk=effectiveSkill(id);
  if(!sk||!(sk.heal>0)||sk.power||!(sk.cost>0)||!(sk.cd>0)||h.mp<sk.cost||(ready[id]||0)>castAt)continue;
  const amount=Math.min(h.maxHp-h.hp,Math.floor(Math.round(h.maxHp*sk.heal*(1+stats.spirit*.005))*.5));
  if(Number.isFinite(amount)&&amount>0)return {id,cost:sk.cost,cd:sk.cd,castAt,amount};
 }
 return null;
}
function commitSettlementHeal(plan,h,used,ready){
 if(!plan)return 0;
 commitSettlementSkill(plan,h,used,ready);
 h.hp=Math.min(h.maxHp,h.hp+plan.amount);return plan.amount;
}
function simulateFieldSettlement(map,rows,h,stats,elapsed,at,efficiency,safe,existing){
 const used={},events={boss:0,riot:0,treasure:0,golden:0};
 let growth=fieldMonsterScale(h.level,map.level);
 const element=basicAttackElement(h.classId);
 const average=weatherAverage(map,element,at-elapsed*1000,at),worst=weatherWorst(map,element);
 let remaining=elapsed,rest=state.huntRest||0,deaths=0,deathCooldown=state.huntDeathCooldown||0;
 let kills=0,fieldKills=0,exp=0,gold=0,hunting=0,resting=0,pause='';
 let riskDetail=null,avoided=0,avoidSeconds=0;
 let encounter=null,existingResolved=false,skillCasts=0,manaSpent=0,leechHealed=0,healCasts=0,skillHealed=0;
 const leechRate=gearSpecialStats().lifesteal;
 let potionReady=Math.max(0,(lastPotion+3000-(at-elapsed*1000))/1000);
 const ready={},weatherCache=new Map([[element,average]]);
 const weatherFor=e=>{const key=e||null;if(!weatherCache.has(key))weatherCache.set(key,weatherAverage(map,key,at-elapsed*1000,at));return weatherCache.get(key)};
 let safeRows=safe?rows.filter(row=>row.worst<=h.maxHp*.65&&row.damage<=h.maxHp*.65):rows;
 while(remaining>0){
  if(rest>0){
   const spent=Math.min(remaining,rest);
   remaining-=spent;rest-=spent;resting+=spent;
   if(rest>0)break;
   h.hp=h.maxHp;h.mp=h.maxMp;
  }
  if(!encounter){
   const row=existing&&!existingResolved?rows.find(r=>r.id===existing.id):pick(safeRows);
   if(!row){
    const least=rows.reduce((best,r)=>!best||Math.max(r.worst,r.damage)<Math.max(best.worst,best.damage)?r:best,null);
    riskDetail={kind:'noSafe',monster:least?least.id:'',damage:least?Math.max(least.worst,least.damage):0,limit:Math.floor(h.maxHp*.65),maxHp:h.maxHp};
    pause='risk';break
   }
   if(remaining<8/efficiency)break;
   encounter=offlineFieldEncounter(row,map,growth,stats,h,average,worst,existingResolved?null:existing);
  }
  const baselineSeconds=encounter.seconds/efficiency;
  // P46: a fresh unsafe special encounter may be avoided in safe mode.
  // Consume search time, not combat time; an encounter roll still advances pity
  // exactly as a sighting does online. Never award loot, XP or kills for avoidance.
  const floor=Math.ceil(h.maxHp*.25),enemySpecial=encounter.enemy;
  const fresh=!existing||existingResolved;
  if(safe&&h.hp>0&&fresh&&safeRows.length&&(enemySpecial.world||enemySpecial.golden||enemySpecial.boss||enemySpecial.trait)&&(encounter.worst>h.maxHp-floor||encounter.damage>h.maxHp-floor)){
   const cost=8/efficiency;
   if(remaining<cost)break;
   if(encounter.misses!==null)state.worldBossMisses=encounter.misses;
   remaining-=cost;avoidSeconds+=cost;avoided++;encounter=null;continue;
  }
  // Require the original window to fit even if the encounter might use a skill.
  if(remaining<baselineSeconds)break;
  if(encounter.misses!==null){
   state.worldBossMisses=encounter.misses;
   encounter.misses=null;
  }
  if(h.hp<=0||(safe&&(encounter.worst>h.maxHp-floor||encounter.damage>h.maxHp-floor))){
   riskDetail={kind:h.hp<=0?'noHp':'encounter',monster:encounter.enemy.id,variant:encounter.enemy.world|| (encounter.enemy.golden?'golden':encounter.enemy.boss?'boss':encounter.enemy.trait?'trait':''),damage:Math.max(encounter.worst,encounter.damage),limit:h.maxHp-floor,maxHp:h.maxHp};
   pause='risk';break;
  }
  const protectedAttempt=!safe&&deathCooldown>0;
  const supplies=settlementSupplyPlan(encounter,h,elapsed-remaining,efficiency,potionReady,safe||protectedAttempt,safe?floor:1);
  if(!supplies.ok){
   if(protectedAttempt){pause='death';break}
   if(safe&&h.hp===h.maxHp){riskDetail={kind:'supplies',monster:encounter.enemy.id,variant:encounter.enemy.world|| (encounter.enemy.golden?'golden':encounter.enemy.boss?'boss':encounter.enemy.trait?'trait':''),damage:encounter.damage,limit:h.maxHp-floor,maxHp:h.maxHp};pause='risk';break}
   rest=HUNT_REST_SECONDS;
   if(safe)continue;
   commitSettlementSupplies(supplies,h,used);potionReady=supplies.ready;
   // Failed encounters never get the estimated skill time credit.
   deaths++;usageAdd('death');
   remaining-=baselineSeconds;hunting+=baselineSeconds;
   h.hp=Math.max(1,Math.round(h.maxHp*.35));h.mp=Math.round(h.maxMp*.3);
   deathCooldown=20;existingResolved=!!existing;encounter=null;
   continue;
  }
  const enemy=encounter.enemy;
  commitSettlementSupplies(supplies,h,used);potionReady=supplies.ready;
  // Health has priority across the estimated encounter. Do not backdate a mana refill
  // through a health-potion cooldown. A skill payable from existing MP can still cast.
  const skill=settlementSkillPlan(encounter,h,stats,weatherFor,ready,elapsed-remaining,efficiency,!!existing&&!existingResolved,potionReady);
  const seconds=skill?skill.seconds/efficiency:baselineSeconds;
  if(skill){commitSettlementSkill(skill,h,used,ready);if(skill.potion)potionReady=skill.castAt+3;skillCasts++;manaSpent+=skill.cost;}
  leechHealed+=settlementLeechRecovery(encounter,h,stats,average,leechRate,!!existing&&!existingResolved);
  const heal=settlementHealPlan(encounter,h,stats,ready,elapsed-remaining+seconds,!!existing&&!existingResolved,!!skill);
  if(heal){skillHealed+=commitSettlementHeal(heal,h,used,ready);healCasts++;manaSpent+=heal.cost;}
  if(existing)existingResolved=true;
  remaining-=seconds;hunting+=seconds;kills++;
  deathCooldown=Math.max(0,deathCooldown-1);
  if(enemy.world)events[enemy.world]++;
  else fieldKills++;
  if(enemy.golden)events.golden++;
  usageAdd('kills');usageAdd('kill:'+map.id);
  if(enemy.boss){
   usageAdd('boss');state.stats.bosses++;recordQuestMetric('boss');
   h.tokens+=2;guildAward(null,20);
  }else if(enemy.rank==='精英'){
   usageAdd('elite');guildAward('elite:'+enemy.id,10);
  }
  if(enemy.boss||enemy.rank==='精英')h.tokens++;
  grantFieldEncounterRewards(enemy);
  rollLoot(enemy,true,efficiency===1?"online":"offline");
  exp+=enemy.exp;gold+=killGold(enemy.exp);masterGain(enemy.exp);
  h.exp+=enemy.exp;h.kills++;
  state.quests.kills[enemy.id]=(state.quests.kills[enemy.id]||0)+1;
  if(h.exp>=expNeed()){
   levelUp();
   stats=playerStats();
   growth=fieldMonsterScale(h.level,map.level);
   rows=offlineHuntRows(map,stats,h,elapsed,at);
   safeRows=safe?rows.filter(row=>row.worst<=h.maxHp*.65&&row.damage<=h.maxHp*.65):rows;
  }
  encounter=null;
 }
 if(rest>0){state.huntRest=rest;state.inCamp=true;pause='rest'}
 else if(state.huntRest>0||deaths||pause==='risk'||pause==='death'){
  delete state.huntRest;state.inCamp=pause==='risk'||pause==='death';
 }
 if(!safe)state.huntDeathCooldown=deathCooldown;
 return {kills,fieldKills,exp,gold,hunting,resting,deaths,pause,used,events,existingResolved,skillCasts,manaSpent,potionReady,leechHealed,healCasts,skillHealed,riskDetail,avoided,avoidSeconds};
}
function offlineProgress(backgroundSeconds=null,migrateAtCommit=false){
 if(!state||backgroundSeconds!==null&&(!Number.isFinite(backgroundSeconds)||backgroundSeconds<0))return;
 if(state.bossRoom){
  const snapshot=JSON.parse(JSON.stringify(state)),ready=bossRoomReadyAt;
  delete state.bossRoom;state.inCamp=true;bossRoomReadyAt=0;
  if(!saveGame(false)){restoreStateSnapshot(snapshot);bossRoomReadyAt=ready}
  return false;
 }
 const at=now(),background=backgroundSeconds!==null;
 if(!background&&activeSlot!==1&&!offlineSlotEligible(localStorage,activeSlot,state,at))return;
 const policy=offlinePolicy();
 if(!background&&!policy.enabled)return;
 const start=background?at-Math.max(0,backgroundSeconds)*1000:offlineStart(state,at,onlineMarkers());
 const totalElapsed=(at-start)/1000,elapsed=Math.min(policy.hours*3600,totalElapsed);
 if(elapsed<60&&!(state.huntRest>0&&elapsed>=1))return;
 const snapshot=JSON.parse(JSON.stringify(state)),runtimeBefore={auto,target};
 const rollback=()=>{restoreStateSnapshot(snapshot);auto=runtimeBefore.auto;target=runtimeBefore.target};
 const efficiency=background?1:OFFLINE_EFFICIENCY;
 const wasResting=state.huntRest>0;
 const h=state.hero,p=playerStats();
 let m=currentMap(),rows=offlineHuntRows(m,p,h,elapsed,at);
 offlineLootBatch=true;
 try{
  if(policy.safe&&state.autoMap===true&&(rows.some(row=>row.worst>h.maxHp*.65)||!huntMapEstimate(m,p,h.maxHp).safe)){
   const candidate=maps.filter(map=>map.level<=h.level&&huntMapEstimate(map,p,h.maxHp).safe)
    .map(map=>({map,rows:offlineHuntRows(map,p,h,elapsed,at)}))
    .filter(entry=>entry.rows.every(row=>row.worst<=h.maxHp*.65))
    .sort((a,b)=>huntMapEstimate(b.map,p,h.maxHp).efficiency-huntMapEstimate(a.map,p,h.maxHp).efficiency)[0];
   if(candidate&&candidate.map!==m){m=candidate.map;rows=candidate.rows;commitHuntMap(m,false);target=null}
  }
  migrateUsage(state);
  const initial=offlineLootTotals(),beforeHunt={...huntStats()};
  const dismantled=state.usageStats?.counts?.autoDismantleGear||0;
  const existing=background&&target?.hp>0&&!target.explicitChallenge&&rows.some(r=>r.id===target.id)?target:null;
  settlementPendingStacks=indexPendingStacks(state.pendingLoot);
  const stats=simulateFieldSettlement(m,rows,h,p,elapsed,at,efficiency,policy.safe,existing);
  settlementPendingStacks=null;
  const {kills,fieldKills,exp,gold,hunting,resting,deaths,pause,used,events}=stats;
  if(background&&!kills&&!resting&&!hunting&&!stats.avoided&&!pause){rollback();return 'deferred'}
  if(background&&(stats.existingResolved||resting||pause==='rest'||pause==='risk'||pause==='death'))target=null;
  // Background catch-up uses online material rolls; count the same effective time.
  if(background)trackMaterialHunt(m.id,'ticks',Math.floor(hunting*4));
  else trackMaterialHunt(m.id,'offlineSeconds',Math.floor(hunting));
  const end=offlineLootTotals(),afterHunt=huntStats();
  const lootSummary=kills?{
   lootKills:kills,gear:end.gear-initial.gear,materials:end.materials-initial.materials,pending:end.pending-initial.pending,
   sold:afterHunt.sold-beforeHunt.sold,skipped:afterHunt.skipped-beforeHunt.skipped,
   saleGold:afterHunt.gold-beforeHunt.gold,dismantled:(state.usageStats?.counts?.autoDismantleGear||0)-dismantled
  }:{};
  if(kills){
   goldChange(gold,background?'hunt':'offline');
   if(fieldKills)recordWeeklyExpedition('hunt',m.id,fieldKills);
   recordQuestKill(kills);checkQuest();usageAdd('offlineClaim');
  }
  state.offlineSummary={
   efficiency,resumeHunt:(wasResting||deaths>0)&&!['risk','rest','death'].includes(pause),
   totalSeconds:Math.floor(totalElapsed),elapsedSeconds:Math.floor(elapsed),
   rules:"r584-preview46",avoided:stats.avoided,avoidSeconds:Math.floor(stats.avoidSeconds),...(pause==='risk'&&stats.riskDetail?{riskDetail:stats.riskDetail}:{}),leechHealed:stats.leechHealed,healCasts:stats.healCasts,skillHealed:stats.skillHealed,skillCasts:stats.skillCasts,manaSpent:stats.manaSpent,finalMp:h.mp,windowStart:start,windowEnd:start+elapsed*1000,
   background,totalMinutes:Math.floor(totalElapsed/60),minutes:Math.floor(elapsed/60),capHours:policy.hours,
   map:m.name,mapId:m.id,kills,exp,gold,potions:used,died:deaths>0,reason:'',hp:h.hp,events,
   huntingSeconds:Math.floor(hunting),restSeconds:Math.floor(resting),deaths,
   pause:pause||(!kills&&stats.avoided?'avoid':totalElapsed>elapsed?'cap':!kills?'time':''),...lootSummary
  };
  if(migrateAtCommit)setHuntMigration();
  if(!saveGame(false)){rollback();return}
  // Carry the last estimated supply use into live combat only after a successful save.
  if(used.healthPotion||used.herb||used.manaPotion)lastPotion=Math.max(lastPotion,Math.min(at,at-elapsed*1000+(stats.potionReady-3)*1000));
 }catch(error){
  rollback();
  lastSaveFailure='HuntSettlementError';
  addLog(localized('狩獵結算中斷，收益與進度已回復。','Hunt settlement interrupted. Rewards and progress were rolled back.'),'bad');
  return false;
 }finally{offlineLootBatch=false;settlementPendingStacks=null}
 if(state.offlineSummary.kills)addLog((background?'背景狩獵補算 ':'離線狩獵 ')+state.offlineSummary.minutes+' 分鐘：'+m.name+'，擊殺 '+state.offlineSummary.kills+'，獲得 '+state.offlineSummary.exp+' EXP、'+state.offlineSummary.gold+' 金幣。','good');
 return true;
}

const RELEASE_BUILD=584;
const RELEASE_PREVIEW=136;
function newerRelease(v){
 if(!v||v.series!=='2.9'||!Number.isInteger(v.build)||v.build>100000)return false;
 if(v.build!==RELEASE_BUILD)return v.build>RELEASE_BUILD;
 return RELEASE_PREVIEW>0&&(v.channel==='release'||(Number.isInteger(v.preview)&&v.preview>RELEASE_PREVIEW));
}
function releaseSummary(v){return v&&typeof v.summary==='string'?v.summary.replace(/\s+/g,' ').trim().slice(0,80):''}
function releaseNoticeText(build,summary){return typeof document!=='undefined'&&document.documentElement&&document.documentElement.lang==='en'?'New version v2.9 R'+build+'｜'+(latestSummaryEn||'Update when safe.'):'新版本 v2.9 R'+build+'｜'+(summary||'請在安全時更新遊戲。')}
let updateBusy=false,latestBuild=0,latestSummary='',latestSummaryEn='',releaseQueued=false;
async function checkRelease(manual=false){if(!/^https?:$/.test(location.protocol)||updateBusy)return;updateBusy=true;let timer;try{let controller=typeof AbortController==='function'?new AbortController():null;if(controller)timer=setTimeout(()=>controller.abort(),10000);let response=await fetch('version.json?t='+Date.now(),{cache:'no-store',signal:controller?controller.signal:undefined});if(!response.ok)throw Error('HTTP '+response.status);let v=await response.json();if(!v||v.series!=='2.9'||!Number.isInteger(v.build))throw Error('manifest');if(manual===true&&$('updateCheckStatus'))$('updateCheckStatus').textContent=newerRelease(v)?'有新版本':'目前無新版本';if(newerRelease(v)){if(v.build>=latestBuild){latestBuild=v.build;latestSummary=releaseSummary(v);latestSummaryEn=typeof v.summaryEn==='string'?v.summaryEn.slice(0,80):''}$('updateNow').title=releaseNoticeText(latestBuild,latestSummary);$('updateNow').setAttribute('aria-label',$('updateNow').title);$('updateNow').hidden=false;$('updateNow').disabled=!mainWritable}}catch(e){if(manual===true&&$('updateCheckStatus'))$('updateCheckStatus').textContent='檢查失敗，請稍後重試'}finally{clearTimeout(timer);updateBusy=false}}
function releaseReady(){return !expedition&&!dungeon&&!(target&&(target.boss||target.turn>0||target.hp<target.maxHp))}
const RELEASE_RESUME_KEY='ember-release-resume';
function releaseResumeAllowed(marker,s,build,time,offlineNotice){return !!(marker&&s&&!s.bossRoom&&marker.build===build&&marker.created===s.created&&marker.map===s.map&&Number.isFinite(marker.at)&&time>=marker.at&&time-marker.at<60000&&!offlineNotice&&!s.inCamp&&s.hero.hp>=s.hero.maxHp*.65&&s.hero.hp>0)}
function consumeReleaseResume(s,offlineNotice){try{let marker=JSON.parse(sessionStorage.getItem(RELEASE_RESUME_KEY)||'null');sessionStorage.removeItem(RELEASE_RESUME_KEY);return new URL(location.href).searchParams.get('build')===String(RELEASE_BUILD)&&releaseResumeAllowed(marker,s,RELEASE_BUILD,now(),offlineNotice)}catch(e){return false}}
function performRelease(){releaseQueued=false;if(!mainWritable)return false;try{if(!recoveryLockValid())return false}catch(e){return false}let wasAuto=auto;auto=false;if(state&&!saveGame(false)){auto=false;alert('存檔失敗，更新已取消。請先匯出備份。');return false}try{sessionStorage.removeItem(RELEASE_RESUME_KEY);if(wasAuto&&state&&!state.inCamp&&!state.bossRoom)sessionStorage.setItem(RELEASE_RESUME_KEY,JSON.stringify({build:latestBuild,created:state.created,map:state.map,at:now()}))}catch(e){}let url=new URL(location.href);url.searchParams.set('build',String(latestBuild));location.replace(url.href);return true}
function applyRelease(){if(!latestBuild)return;if(releaseQueued){releaseQueued=false;alert('已取消等待更新。');return}if(state&&!releaseReady()){if(confirm('目前戰鬥或副本尚未結束。安全結算後自動存檔更新？再次點擊更新可取消。'))releaseQueued=true;return}if(confirm('保存進度並更新遊戲？'))performRelease()}
function installReleaseChecks(win,doc,check,repeat){const resume=()=>{if(!doc.hidden)check()};win.addEventListener('online',resume);win.addEventListener('pageshow',resume);win.addEventListener('focus',resume);doc.addEventListener('visibilitychange',resume);repeat(resume,120000);resume()}
function initMobileHeader(){const b=$('mobileHeaderMore');if(!b||!b.parentNode)return;const bar=b.parentNode;function set(open){bar.setAttribute('data-mobile-compact',String(!open));b.setAttribute('aria-expanded',String(open));}b.hidden=false;set(false);b.onclick=()=>set(b.getAttribute('aria-expanded')!=='true');}
function mobileNavigate(tab){if(!state)return;const root=$('modalRoot'),center=document.querySelector('.center');if(root&&root.classList&&root.classList.contains('inline-workspace-root'))closeModal(false);if(tab==='battle'||tab==='services'){if(tab==='battle'&&center)center.classList.add('battle-view');let el=document.querySelector(tab==='battle'?'.world':'.right');if(el&&tab==='services'){let fold=el.querySelector('.control-fold');if(fold)fold.open=true;const hunt=$('huntControls');if(hunt)hunt.open=true;el=hunt||el}focusWorkspace(el);return}if(center)center.classList.remove('battle-view');renderTab(tab);focusWorkspace(document.querySelector('.detailpanel'));}
// R584 P19: Escape is navigation only; never invoke an activity-abandon handler.
function handleInterfaceEscape(e){
 if(!e||e.defaultPrevented||e.repeat||e.isComposing||e.keyCode===229||e.altKey||e.ctrlKey||e.metaKey||!(e.key==='Escape'||e.key==='Esc'||e.keyCode===27))return false;
 const target=e.target;if(target&&(/^(INPUT|SELECT|TEXTAREA)$/.test(target.tagName)||target.isContentEditable))return false;
 const root=$('modalRoot'),close=$('modalClose');
 if(root&&root.innerHTML){if(!state||!close||close.hidden||close.disabled||close.onclick!==closeModal)return false; e.preventDefault();const inline=root.classList&&root.classList.contains('inline-workspace-root');if(inline){closeModal(false);focusWorkspace(document.querySelector('.center'));}else closeModal();return true;}
 const center=document.querySelector('.center'),grid=document.querySelector('.lowergrid');
 if(!state||!center||!grid||!grid.hasAttribute('data-detail-view')||center.classList.contains('battle-view'))return false;
 e.preventDefault();mobileNavigate('battle');return true;
}
// Main game ownership: acquire before loading or mutating any save.
let mainWritable=true;
let recoveryLockValid=()=>true;
const MAIN_LOCK='ember-expedition-main-writer-v1';
function acquireFallback(store,token){if(store.getItem(MAIN_LOCK)!==null)return false;store.setItem(MAIN_LOCK,token);return store.getItem(MAIN_LOCK)===token;}
function releaseFallback(store,token){if(store.getItem(MAIN_LOCK)===token)store.removeItem(MAIN_LOCK);}
function blockedMain(recover=false){mainWritable=false;auto=false;const en=document.documentElement.lang==='en';const panel=document.createElement('main');panel.style.cssText='max-width:560px;margin:12vh auto;padding:24px;text-align:center;line-height:1.7';const heading=document.createElement('h2');heading.textContent=en?'Main game is already open':'主遊戲已在其他分頁執行';const msg=document.createElement('p');msg.textContent=en?'This tab has not loaded or changed your save. Return to the original tab, or close it and retry.':'此分頁未載入或修改存檔。請返回原分頁，或關閉原分頁後重試。';const retry=document.createElement('button');retry.textContent=en?'Retry':'重新檢查';retry.onclick=()=>location.reload();panel.append(heading,msg,retry);const rescue=document.createElement("a");rescue.href="recovery.html";rescue.textContent="存檔救援 / Recovery";panel.append(rescue);if(recover){const b=document.createElement('button');b.textContent=en?'Recover abandoned lock':'解除殘留鎖定';b.onclick=()=>{if(confirm(en?'Close ALL other main game tabs first. Continue?':'請先關閉所有其他主遊戲分頁（並確認已保存）。確定解除殘留鎖定？')){try{localStorage.removeItem(MAIN_LOCK);location.reload()}catch(e){alert('Storage unavailable')}}};panel.append(b)}while(document.body.firstChild)document.body.removeChild(document.body.firstChild);document.body.appendChild(panel);}
async function acquireMain(start){mainWritable=false;let release=null;const leave=()=>{if(mainWritable)checkpointChanged(true);mainWritable=false;auto=false;if(gameTimer)clearInterval(gameTimer);if(renderTimer)clearTimeout(renderTimer);if(release)release()};window.addEventListener('pagehide',leave);window.addEventListener('beforeunload',()=>checkpointChanged(true));window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});if(navigator.locks&&typeof navigator.locks.request==='function'){try{await navigator.locks.request(MAIN_LOCK,{mode:'exclusive',ifAvailable:true},async lock=>{if(!lock){blockedMain();return}await new Promise(resolve=>{release=resolve;mainWritable=true;start()})});}catch(e){mainWritable=false;blockedMain()}return}try{const token=String(Date.now())+'-'+Math.random();if(!acquireFallback(localStorage,token)){blockedMain(true);return}await new Promise(resolve=>setTimeout(resolve,100));if(localStorage.getItem(MAIN_LOCK)!==token){blockedMain(true);return}recoveryLockValid=()=>localStorage.getItem(MAIN_LOCK)===token;release=()=>releaseFallback(localStorage,token);window.addEventListener('storage',e=>{if(e.key===MAIN_LOCK&&localStorage.getItem(MAIN_LOCK)!==token){mainWritable=false;auto=false;blockedMain(true)}});mainWritable=true;start()}catch(e){mainWritable=false;blockedMain(true)}}
function existingSaveEvidence(store,slot=1){
 try{
  const keys=characterStorageKeys(slot);
  if([keys.main,keys.backup].some(k=>store.getItem(k)!==null))return true;
  const receipt=readReceipt(store,slot);
  return !!receipt&&!matchesResetArchive(store,slot,receipt);
 }catch(e){return true;}
}
function characterSlotRows(candidate,store=null){let count=DATA.classes.filter(c=>!c.parent).length;return Array.from({length:count},(_,i)=>i===0?{slot:1,available:true,name:candidate?.hero?.name||'',level:candidate?.hero?.level||0,className:DATA.classes.find(c=>c.id===candidate?.hero?.classId)?.name||''}:(()=>{const r=store?readCharacterSlot(store,i+1):{status:"empty",candidate:null};return {slot:i+1,available:r.status==='ready',className:DATA.classes.find(c=>c.id===r.candidate?.hero?.classId)?.name||'',unlocked:!!(candidate&&store&&permanentSlots(store,candidate).includes(i+1)),status:r.status,name:r.candidate?.hero?.name||"",level:r.candidate?.hero?.level||0}})());}

// R584 P5: isolated, turn-based sparring. Never calls live combat or reward handlers.
function sparringCreate(map,h,stats,skills,sequence,mode){
 const extreme=mode==='extreme';
 const d=DATA.monsters[map.boss],g=fieldMonsterScale(h.level,map.level),boost=h.level>=60;
 const hp=Math.round(Math.round(Math.round(d[2]*g.hp)*(boost?1.15:1))*(extreme?1.75:1));
 return {mode:extreme?'extreme':'normal',enemy:{id:map.boss,boss:true,rank:d[5],element:d[8],hp,maxHp:hp,atk:Math.round(Math.round(Math.round(d[3]*g.atk)*(boost?1.1:1))*(extreme?1.25:1)),def:d[4],phase:1,turn:0,marked:0},hero:{hp:stats.maxHp,mp:stats.maxMp,level:h.level,elementLevel:h.elementLevel||0,elementMaster:(h.masterRanks||{}).element||0},stats:JSON.parse(JSON.stringify(stats)),skills:JSON.parse(JSON.stringify(skills)),sequence:sequence.slice(),step:0,cd:{},guard:0,analysis:{damage:0,taken:0,combos:0,counters:0,misses:0,dot:0,controlled:0,healed:0,reflected:0,guarded:0,evaded:0,interrupts:0},result:'',last:'',turns:0};
}
function sparringHeal(b,amount){const h=b.hero,before=h.hp;h.hp=Math.min(b.stats.maxHp,h.hp+Math.max(0,Math.round(amount)));b.analysis.healed+=h.hp-before;}
function sparringPhase(b){const t=b.enemy,h=b.hero;if(t.hp<=0)return;if(t.phase===1&&t.hp<=t.maxHp*.5){t.phase=2;t.atk=Math.round(t.atk*1.35);}if(t.phase===2&&(b.mode==='extreme'||h.level>=100&&['astralSentinel','sandColossus','divineGuardian'].includes(t.id))&&t.hp<=t.maxHp*.2){t.phase=3;t.atk=Math.round(t.atk*1.15);}}
// Extreme-only intents are fixed when announced, even if the boss changes phase before resolution.
function sparringAnnounce(b){const t=b.enemy;t.warning=true;if(b.mode!=='extreme')return;t.sparIntent='heavy';if(t.phase>=2){t.sparCharges=(t.sparCharges||0)+1;if(t.sparCharges%2===1)t.sparIntent='channel';}t.sparMult=bossPattern(t).mult;}
function sparringIntent(b){return b.mode==='extreme'&&b.enemy.warning&&b.enemy.sparIntent==='channel'?'channel':'heavy';}
function sparringClearIntent(t){t.warning=false;delete t.sparIntent;delete t.sparMult;}
function sparringAct(b,id,rng=Math.random){
 if(!b||b.result)return false;
 const sk=id==='attack'?{power:1,cost:0,cd:0,element:b.basicElement}:id==='guard'?{guard:1,cost:0,cd:0}:Object.prototype.hasOwnProperty.call(b.skills,id)?b.skills[id]:null;
 if(!sk||b.cd[id]>0||b.hero.mp<sk.cost)return false;
 const h=b.hero,t=b.enemy,s=b.stats,special=s.specials||{};h.mp-=sk.cost||0;b.turns++;b.last='';b.interrupted=false;const channel=sparringIntent(b)==='channel';let landedSkill=false;
 if(sk.guard)b.guard=Math.max(b.guard,sk.guard);
 if(sk.heal)sparringHeal(b,s.maxHp*sk.heal*(1+s.spirit*.005));
 if(sk.mark)t.marked=sk.mark;
 if(sk.power&&rng()<s.hit){
  landedSkill=id!=='attack';let combo=1;if(id!=='attack'&&b.sequence.length){b.step=id===b.sequence[b.step]?b.step+1:id===b.sequence[0]?1:0;if(b.step===b.sequence.length){combo=1.5;b.step=0;b.analysis.combos++;}}
  const crit=rng()<s.crit+(sk.crit||0),power=sk.power*(sk.execute&&t.hp<=t.maxHp*.3?1.5:sk.desperate&&h.hp<=s.maxHp*.3?1.5:1);
  const pen=sk.element&&sk.element!=='physical'?(special.penetration||0):0,def=Math.max(0,Math.round(t.def*(1-pen))-(t.marked?2:0));
  const raw=Math.round(((sk.element?s.magic:s.atk)+Math.floor(rng()*Math.max(2,h.level*2)))*power*combo*(crit?s.critDamage:1)*(t.marked?1.35:1)*(sk.element?(1+s.mastery*.015)*(1+h.elementLevel*.03)*(1+h.elementMaster*.01):1)*regionalSkillMultiplier(t,sk.element)*bossBuildDamage(t,s,crit,sk.element));
  const dmg=bossShieldDamage(t,Math.max(1,raw-def),s.sources&&s.sources.focusedBuild&&s.sources.focusedBuild.id==='speed');t.hp-=dmg;b.analysis.damage+=dmg;b.last=String(dmg);
  if(special.lifesteal)sparringHeal(b,dmg*special.lifesteal);
  if(sk.dot&&dmg>0){t.dot=sk.dot;t.dotDamage=Math.max(1,Math.round(dmg*.25));}if(sk.stagger)t.stun=Math.max(t.stun||0,1);if(sk.freeze&&rng()<.35)t.stun=2;if(sk.leech)sparringHeal(b,dmg*sk.leech);
 }else if(sk.power){b.step=0;b.analysis.misses++;}
 if(t.hp<=0){b.result='win';return true;}
 sparringPhase(b);
 if(t.dot>0){t.dot--;const tick=bossShieldDamage(t,t.dotDamage||1);t.hp-=tick;b.analysis.damage+=tick;b.analysis.dot+=tick;if(t.hp<=0){b.result='win';return true;}sparringPhase(b);}
 t.marked=Math.max(0,t.marked-1);t.turn++;
 if(channel&&(landedSkill||t.stun>0)){if(t.stun>0){t.stun--;b.analysis.controlled++;}sparringClearIntent(t);b.analysis.interrupts++;b.interrupted=true;t.marked=Math.max(t.marked,2);}
 else if(t.stun>0){t.stun--;b.analysis.controlled++;}else if(!t.warning&&t.turn%bossPattern(t).period===2)sparringAnnounce(b);else{
  const warning=t.warning,guard=b.guard>0,mult=b.mode==='extreme'&&t.sparMult?t.sparMult:bossPattern(t).mult;sparringClearIntent(t);b.guard=Math.max(0,b.guard-1);
  if(rng()>=s.evade){const atk=t.atk*(warning?mult:1);const damage=Math.min(h.hp,Math.max(1,Math.round(Math.max(atk-s.def*.45,atk*.25)*(guard?.48:1)*(t.element?1-h.elementLevel*.02:1)*bossBuildDefense(t,s))));b.analysis.taken+=damage;h.hp-=damage;if(guard)b.analysis.guarded++;
   if(special.reflect&&damage>0){const reflected=bossShieldDamage(t,Math.round(damage*special.reflect));t.hp-=reflected;b.analysis.damage+=reflected;b.analysis.reflected+=reflected;}
   if(h.hp<=0){b.result='loss';return true;}if(t.hp<=0){b.result='win';return true;}sparringPhase(b);
   if(warning&&guard){t.marked=Math.max(t.marked,3);b.analysis.counters++;}
  }else b.analysis.evaded++;
 }
 Object.keys(b.cd).forEach(k=>b.cd[k]=Math.max(0,b.cd[k]-1));b.cd[id]=sk.cd||0;h.mp=Math.min(s.maxMp,h.mp+Math.max(1,Math.round(s.maxMp*.04)));return true;
}
function sparringSkillName(id,b){return id==='attack'?localized('普攻','Attack'):id==='guard'?localized('防禦','Guard'):skillDisplayName(id);}
function sparringSkillHint(sk){let a=[];if(sk.guard)a.push(localized('防禦','Guard')+' '+sk.guard);if(sk.heal)a.push(localized('治療','Heal'));if(sk.mark)a.push(localized('弱化','Mark'));if(sk.freeze||sk.stagger)a.push(localized('控制','Control'));if(sk.dot)a.push(localized('持續傷害','DoT'));if(sk.leech)a.push(localized('汲取','Leech'));if(sk.execute)a.push(localized('敵方低血量爆發','Low enemy HP burst'));if(sk.desperate)a.push(localized('自身低血量爆發','Low hero HP burst'));return a.join(' · ');}
function sparringTactics(b){const t=b.enemy,h=b.hero,lines=[];if(t.warning){const mult=(b.mode==='extreme'&&t.sparMult?t.sparMult:bossPattern(t).mult).toFixed(2);if(sparringIntent(b)==='channel'){const ready=Object.keys(b.skills).filter(id=>b.skills[id].power&&!(b.cd[id]>0)&&h.mp>=b.skills[id].cost);lines.push(localized('聚能 ×','Channel ×')+mult+' · '+(ready.length?localized('命中攻擊技能可打斷：','Interrupt with a landed skill: ')+ready.map(id=>sparringSkillName(id,b)).join(' / '):localized('攻擊技能未就緒，建議防禦','No attack skill ready; guard instead')));}else lines.push(localized('首領蓄力 ×','Boss charging ×')+mult+(b.guard?localized(' · 防禦已就緒',' · Guard ready'):localized(' · 建議防禦或控制',' · Guard or control')));}if(t.marked)lines.push(localized('弱化破綻 ×1.35 · 剩餘 ','Marked ×1.35 · ')+t.marked+localized(' 回合',' turns'));if(b.guard)lines.push(localized('防禦剩餘 ','Guard remaining: ')+b.guard);if(b.sequence.length)lines.push(localized('連擊 ','Combo ')+b.step+'/'+b.sequence.length+' · '+localized('下一招：','Next: ')+sparringSkillName(b.sequence[b.step],b));if(bossShieldRemaining(t)>0)lines.push(localized('首領護盾 ','Boss shield ')+bossShieldRemaining(t)+'/'+bossShieldMax(t));const weak=Object.keys(b.skills).filter(id=>regionalSkillMultiplier(t,b.skills[id].element)>1);if(weak.length)lines.push(localized('元素弱點：','Element weakness: ')+weak.map(id=>sparringSkillName(id,b)).join(' / '));return lines.map(x=>'<p class="muted">'+escapeLog(x)+'</p>').join('');}
function sparringKey(s,id,mode){return 'sparring:'+s.hero.classId+':'+id+(mode==='extreme'?':extreme':'');}
function sparringRecord(s,b){if(!b||b.result!=='win')return false;return personalRecord(s,sparringKey(s,b.enemy.id,b.mode),b.turns,true);}
function sparringBest(s,id,mode){return (s.personalRecords||{})[sparringKey(s,id,mode)]||0;}
function sparringModeLabel(mode){return mode==='extreme'?localized('極限','Extreme'):localized('一般','Standard');}
function sparringBar(label,value,max){const percent=Math.max(0,Math.min(100,Math.round(value/Math.max(1,max)*100)));return '<div class="spar-meter"><div><span>'+label+'</span><span>'+Math.max(0,value)+' / '+max+'</span></div><div class="spar-meter-track" role="progressbar" aria-label="'+label+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'"><span style="width:'+percent+'%"></span></div></div>';}
function sparringReport(b){let a=b.analysis;return infoFields([[localized('造成傷害','Damage dealt'),String(a.damage)],[localized('承受傷害','Damage taken'),String(a.taken)],[localized('完成連擊','Combos'),String(a.combos)],[localized('蓄力反制','Charge counters'),String(a.counters)],...(b.mode==='extreme'?[[localized('聚能打斷','Channel interrupts'),String(a.interrupts||0)]]:[]),[localized('未命中','Misses'),String(a.misses)],[localized('持續傷害','Damage over time'),String(a.dot)],[localized('控制回合','Controlled turns'),String(a.controlled)],[localized('實際恢復生命','HP recovered'),String(a.healed)],[localized('反傷','Reflected damage'),String(a.reflected)],[localized('防禦命中','Guarded hits'),String(a.guarded)],[localized('成功閃避','Dodges'),String(a.evaded)]]);}
// Independent practice does not require a camp or discard an ordinary field target.
function sparringEntryMode(){
 if(!state)return 'noCharacter';
 if(dungeon||expedition||state.bossRoom||(target&&target.explicitChallenge))return 'activity';
 if(!mainWritable||lastSaveFailure)return 'save';
 if(!maps.some(m=>bossRoomEligible(m)))return 'locked';
 return auto?'hunting':'ready';
}
function openSparring(){
 const title=localized('強敵切磋','Boss sparring'),owner=state,mode=sparringEntryMode();
 if(mode==='hunting'){
  showModal(title,'<p>'+localized('切磋需暫停自動狩獵，不必返回營地。原地圖及現有敵人會保留；結束後可自行恢復狩獵。','Pause auto hunting to spar. No need to return to camp. Your map and current enemy are retained; resume hunting manually afterward.')+'</p><div class="service-actions"><button id="sparPauseHunt">'+localized('停止自動狩獵並切磋','Stop auto hunting and spar')+'</button></div>');
  $('sparPauseHunt').onclick=()=>{if(state!==owner)return closeModal();if(sparringEntryMode()!=='hunting')return openSparring();if(!toggleHunt()){showModal(title,'<p>'+localized('停止狩獵未能保存，請先處理存檔問題。','Could not save the hunt stop. Resolve the save issue first.')+'</p>');return;}renderAll();openSparring();};return;
 }
 if(mode!=='ready'){
  const msg=mode==='activity'?localized('請先結束目前的首領挑戰、首領房間或遠征活動。','Finish the current boss challenge, boss room or expedition first.'):mode==='save'?localized('請先處理存檔問題或重新載入。','Resolve the save issue or reload first.'):mode==='locked'?localized('先探索區域並擊敗首領以解鎖。','Explore a region and defeat its boss to unlock.'):localized('請先選擇角色。','Select a character first.');
  showModal(title,'<p>'+msg+'</p>');return;
 }
 const available=maps.filter(m=>bossRoomEligible(m));let b=null,selectedMode='normal',selectedMap=null;
 function canContinue(){return state===owner&&sparringEntryMode()==='ready';}
 function draw(){if(!canContinue())return closeModal();let html='<p class="muted">'+localized('獨立回合制練習 · 無消耗、無獎勵 · 不影響角色。','Independent turn-based practice · no costs or rewards · character unaffected.')+'</p>';
 if(!b){html+='<div class="service-actions spar-mode"><button id="sparModeNormal" aria-pressed="'+(selectedMode==='normal')+'">'+sparringModeLabel('normal')+'</button><button id="sparModeExtreme" aria-pressed="'+(selectedMode==='extreme')+'">'+sparringModeLabel('extreme')+'</button></div><p class="muted">'+(selectedMode==='extreme'?localized('首領生命 ×1.75、攻擊 ×1.25；第二階段交替重擊與聚能，20% 生命進入第三階段。聚能可用命中的攻擊技能打斷，或防禦。獨立紀錄，無額外獎勵。','Boss HP ×1.75, attack ×1.25; heavy strikes and channels alternate from phase 2, phase 3 at 20% HP. Interrupt channels with a landed attack skill or guard. Separate records, no extra rewards.'):localized('原有切磋規則。','Original practice rules.'))+'</p>';html+=available.length?'<div class="service-actions">'+available.map((m,i)=>'<button data-spar-start="'+i+'">'+monsterName(m.boss)+(sparringBest(owner,m.boss,selectedMode)?' · '+localized('最佳 ','Best ')+sparringBest(owner,m.boss,selectedMode)+localized(' 回合',' turns'):'')+'</button>').join('')+'</div>':'<p>'+localized('先探索區域並擊敗首領以解鎖。','Explore a region and defeat its boss to unlock.')+'</p>';}
 else{let t=b.enemy,h=b.hero;html+='<h3>'+monsterName(t.id)+' · '+sparringModeLabel(b.mode)+'</h3><p>'+localized('階段','Phase')+' '+t.phase+' · '+localized('回合','Turns')+' '+b.turns+'</p><div class="spar-vitals">'+sparringBar(localized('首領生命','Boss HP'),t.hp,t.maxHp)+sparringBar(localized('角色生命','Hero HP'),h.hp,b.stats.maxHp)+sparringBar(localized('魔力','MP'),h.mp,b.stats.maxMp)+'</div>';if(!b.result&&(t.dot>0||t.stun>0))html+='<p>'+localized('持續傷害','Damage over time')+' '+(t.dot||0)+' · '+localized('控制','Control')+' '+(t.stun||0)+'</p>';if(!b.result)html+=sparringTactics(b);if(b.interrupted)html+='<p class="good">'+localized('成功打斷聚能 · 首領出現破綻','Channel interrupted · boss exposed')+'</p>';if(b.last)html+='<p>'+localized('上次傷害：','Last damage: ')+b.last+'</p>';if(b.result)html+='<h3>'+ (b.result==='win'?localized('挑戰成功','Victory'):localized('挑戰結束','Defeat'))+'</h3>'+sparringReport(b)+(b.recorded?'<p>'+localized('新個人最佳紀錄','New personal best')+'</p>':'')+(b.saveFailed?'<p>'+localized('紀錄未保存','Record not saved')+'</p>':'')+'<p class="muted">'+localized('紀錄僅供自我比較，裝備、等級與練習規則可能不同。','Records are for personal comparison; gear, level and practice rules may differ.')+'</p>';else html+='<div class="service-actions sparring-actions">'+['attack','guard',...Object.keys(b.skills)].map((id,i)=>{let sk=b.skills[id],label=sparringSkillName(id,b),hint=sk?sparringSkillHint(sk):'';return '<button data-spar-act="'+i+'" '+(b.cd[id]>0||sk&&h.mp<sk.cost?'disabled':'')+'>'+escapeLog(label)+(sk?' · MP '+sk.cost:'')+(b.cd[id]>0?' · '+localized('冷卻 ','CD ')+b.cd[id]:'')+(hint?'<small>'+escapeLog(hint)+'</small>':'')+'</button>'}).join('')+'</div>';html+='<div class="service-actions">'+(b.result?'<button id="sparRetry">'+localized('再次挑戰','Try again')+'</button>':'')+'<button id="sparBack">'+localized('返回選擇','Choose opponent')+'</button></div>';}
 function start(m){if(!canContinue())return closeModal();if(!m||!bossRoomEligible(m))return;selectedMap=m;let skills=Object.fromEntries(skillOrder().map(id=>[id,effectiveSkill(id)]));b=sparringCreate(m,state.hero,playerStats(),skills,comboSequence(),selectedMode);b.basicElement=basicAttackElement(state.hero.classId);draw();}
 showModal(title,html,true);const root=$('modalRoot');if($('sparModeNormal'))$('sparModeNormal').onclick=()=>{selectedMode='normal';draw()};if($('sparModeExtreme'))$('sparModeExtreme').onclick=()=>{selectedMode='extreme';draw()};if($('sparRetry'))$('sparRetry').onclick=()=>start(selectedMap);root.querySelectorAll('[data-spar-start]').forEach(el=>el.onclick=()=>{if(!canContinue())return closeModal();start(available[Number(el.dataset.sparStart)])});root.querySelectorAll('[data-spar-act]').forEach(el=>el.onclick=()=>{if(!canContinue())return closeModal();if(sparringAct(b,['attack','guard',...Object.keys(b.skills)][Number(el.dataset.sparAct)])&&b.result==='win'&&mainWritable&&!checkExternalSave()){const previous=owner.personalRecords?{...owner.personalRecords}:undefined;if(sparringRecord(owner,b)){if(saveGame(false))b.recorded=true;else{if(previous===undefined)delete owner.personalRecords;else owner.personalRecords=previous;b.saveFailed=true;}}}draw()});if($('sparBack'))$('sparBack').onclick=()=>{b=null;draw()};}
 draw();
}
// R584 P14: one read-only adventure overview. Expensive account evidence is read only on demand.
function overviewPoints(){
 const h=state.hero,c=DATA.classes.find(x=>x.id===h.classId),g=growthPoints(),m=Math.max(0,masterFree());
 return [
  {id:'character',name:localized('屬性點','Attribute points'),n:h.freePoints,usable:h.freePoints>0},
  {id:'skills',name:localized('技能／天賦共用點數','Shared skill / talent points'),n:g,usable:g>0&&(availableSkillChoices(c,h).some(id=>((h.skillLevels||{})[id]||1)<5)||Object.keys(talentDefs).some(k=>talentRank(k)<5))},
  {id:'master',name:localized('大師點數','Master points'),n:m,usable:m>0&&Object.keys(masterBranches).some(k=>masterRank(k)<30)}
 ];
}
function overviewChallenges(){
 const h=state.hero,r=state.personalRecords||{},out=[],recordKeys=Object.keys(r),material=viewMaterialLookup();
 for(const id of Object.keys(eventModes))for(const d of Object.keys(eventDifficulties)){
  if(d==='abyss'&&id!=='endless')continue;
  const mode=eventModes[id],diff=eventDifficulties[d],level=d==='abyss'?122:mode.level+diff.level,kind=id==='endless'?'waves':'time',prefix=[kind,h.classId,id,d].join(':')+':';
  const current=r[prefix+state.map]||0;let best=0;
  for(const k of recordKeys)if(k.indexOf(prefix)===0&&validPersonalKey(k)&&Number.isSafeInteger(r[k])&&r[k]>0)best=best?(kind==='time'?Math.min(best,r[k]):Math.max(best,r[k])):r[k];
  if(kind==='waves')best=Math.max(endlessBest(d),best);
  const old=kind==='time'&&!best&&((state.usageStats||{}).counts||{})['eventOK:'+id]>0;
  const needs=[];if(h.level<level)needs.push('Lv.'+level);
  if((d==='abyss'||id==='abyssExpedition')&&state.map!=='sanctum')needs.push(regionName(maps.find(m=>m.id==='sanctum')));
  if(mode.fee>h.gold)needs.push(localized('金幣 ','Gold ')+mode.fee);
  const ticket=id==='castle'?'trialSeal':id==='kalima'?'kalimaSeal':null;
  if(ticket&&material(ticket)<1)needs.push(itemDisplayName(ticket)+' ×1');
  if(combatLocked())needs.push(localized('先結束戰鬥','Finish combat first'));
  const name=uiText('quality.r313.event.'+id,mode.name)+' · '+uiText('quality.r313.difficulty.'+d,diff.name);
  let text=best?(kind==='waves'?best+localized(' 波',' waves'):(best/1000).toFixed(2)+localized(' 秒',' s')):localized('尚無紀錄','No record');
  if(best&&kind==='time'&&current!==best)text+=localized('（跨區域最佳）',' (best across regions)');
  if(old)text+=localized('；舊版有通關紀錄，難度未明','; legacy clear, difficulty unknown');
  if(kind==='waves'&&best)text+=localized('（角色最高） · 下一里程碑 ',' (character best) · Next milestone ')+endlessMilestone(best).next;
  out.push({id,d,name,best,text,needs,eligible:eventEligible(id,d,material),level,kind});
 }
 return out;
}
// R584 P20: shared reward categories; account evidence is sampled outside the hot path.
function overviewRewardRows(account){
 const t=localized,rows=[];const row=(name,detail,action)=>rows.push({name,detail,action});
 const claimed=questViewClaimChecker(),q=expeditionQuests().filter(x=>x.progress>=x.need&&!claimed(x.id));
 if(q.length)row(t('任務可領取','Quest rewards'),q.length+t(' 項已達成',' completed'),'quests');
 const golden=availableMaterial('goldenBox');if(golden>0)row(t('黃金寶箱','Golden boxes'),golden+t(' 個可開啟',' available'),'golden');
 const pending=(state.pendingLoot||[]).length;if(pending)row(t('待補領物品','Pending loot'),pending+t(' 筆',' entries'),'pending');
 if(account){const daily=account.dailyReward||state.dailyReward;if(!daily||dailyRewardDay()>daily.day)row(t('每日登入獎勵','Daily login reward'),t('尚未領取','Unclaimed'),'daily');
 const n=compensationCampaigns.filter(c=>compensationAvailable(account,c)).length;if(n)row(t('補償活動','Compensation'),n+t(' 項可領取',' available'),'compensation');
 const week=state.weeklyExpedition;if(week&&week.week===expeditionWeek()&&weeklyRoutes[week.route]&&week.progress>=weeklyRoutes[week.route].goal&&(!account.weeklyExpeditionReceipt||account.weeklyExpeditionReceipt.week<week.week))row(t('每週遠征','Weekly expedition'),t('已完成，尚未領取','Completed, unclaimed'),'weekly');
 const f=(state.finaleHistory||[]).filter(x=>x.best>=finaleRotation(x.month).goal&&!(account.finaleClaims||[]).includes(x.month));if(f.length)row(t('每月終局挑戰','Monthly finale'),f.length+t(' 期可領取',' unclaimed'),'finale');
 }else row(t('帳號獎勵','Account rewards'),t('目前無法確認，請查看原功能','Status unavailable; check original feature'),'events');
 return rows;
}
let overviewRewardCache=null;
function overviewRewardSummary(clock=now()){
 const key=String(activeSlot)+':'+String(state.created);
 // A failed or pending receipt journal must not advertise account rewards.
 // Read-only account projection; never run recovery from a badge refresh.
 if(!overviewRewardCache||overviewRewardCache.key!==key||clock-overviewRewardCache.at>=30000||clock<overviewRewardCache.at){
  let account=null;try{if(localStorage.getItem(RECEIPT_JOURNAL)===null)account=accountClaimSnapshot(localStorage,activeSlot,state);}catch(e){}
  overviewRewardCache={key,at:clock,rows:overviewRewardRows(account)};
 }
 return overviewRewardCache.rows;
}
function renderAdventureEntry(){
 const el=$('adventureOverviewOpen'),summary=$('adventureOverviewSummary');if(!el||!summary||!state)return;
 const p=overviewPoints().filter(x=>x.usable),pending=(state.pendingLoot||[]).length;
 const label=$('adventureOverviewLabel'),mobile=$('mobileOverviewOpen');
 const title=localized('冒險總覽','Adventure overview');if(label)label.textContent=localized('冒險總覽','Overview');
 const labels={character:localized('屬性','Attributes'),skills:localized('技能／天賦','Skill / talent'),master:localized('大師','Master')};
 const cues=p.map(x=>labels[x.id]+' '+x.n);if(pending)cues.push(localized('待補領 ','Pending loot ')+pending);
 const text=cues.length?cues.join(' · '):localized('進度、待領與挑戰','Progress, rewards and challenges');
 const compact=p.length?localized("待配點 ","Point pools ")+p.length+(pending?localized(" · 待領"," · Loot"):""):pending?localized("有待補領","Pending loot"):localized("進度與挑戰","Progress & trials");
 if(summary.textContent!==compact)summary.textContent=compact;
 const badge=$('adventureOverviewBadge');let count=p.length+(pending?1:0);if(badge){const rewards=overviewRewardSummary().filter(x=>x.action!=='events'&&x.action!=='pending');count+=rewards.length;badge.hidden=!count;badge.textContent=count?String(count):'';if(rewards.length)cues.push(localized('其他待領類別 ','Other reward categories ')+rewards.length);}
 // Desktop header entry uses a short label; mobile retains its bottom shortcut.
 const fullText=cues.length?cues.join(' · '):text;el.title=fullText;el.setAttribute&&el.setAttribute('aria-label',title+' · '+fullText);
 if(mobile){mobile.textContent=localized('總覽','Overview')+(count?' · '+count:'');mobile.title=fullText;mobile.setAttribute('aria-label',title+' · '+fullText);}
}
function overviewJump(tab,anchor){
 mobileNavigate(tab);
 focusFeatureAnchor($(anchor),'start');
}
// Directory navigation only: never save, stop hunting or mutate character data here.
function openOverviewControls(){
 const panel=$('expeditionControls'),hunt=$('huntControls'),tools=$('saveTools'),save=$('saveBtn');
 if(!panel||!hunt||!tools||!save)return;
 panel.open=true;hunt.open=true;tools.open=true;
 const dest=hunt.querySelector('summary');
 if(!dest)return;
 focusFeatureAnchor(dest,'start');
 if(dest.focus)try{dest.focus({preventScroll:true});}catch(e){dest.focus();}
}
function overviewServices(){
 const services=[['shop','商店','Shop'],['tokenShop','徽記兌換','Token exchange'],['materialExchange','材料提煉','Material refining'],['trialShop','試煉徽記兌換','Trial exchange'],['forge','裝備強化','Enhancement'],['gems','寶石工坊','Gem workshop'],['chaos','混沌工坊','Chaos workshop'],['progression','進階養成','Advanced growth'],['events','遠征活動','Expedition events'],['dungeon','隨機地城','Random dungeon'],['guild','遠征公會','Guild'],['companions','夥伴','Companions'],['survivors','怪物潮試煉','Survivor trials'],['services','遠征控制與存檔','Hunt controls & saves'],['trade','交易','Trade'],['recommendations','推薦設定','Recommendations'],['settings','遊戲設定','Settings']];
 return '<div class="servicegrid overview-services">'+services.map(x=>'<button type="button" data-overview-go="'+x[0]+'">'+escapeLog(x[0]==='services'?uiText("services91.combined","遠征控制與存檔"):localized(x[1],x[2]))+'</button>').join('')+'</div>';
}
function overviewRow(name,detail,action){return '<div class="itemrow overview-row"><div><b>'+escapeLog(name)+'</b><small>'+escapeLog(detail)+'</small></div>'+(action?'<button type="button" data-overview-go="'+escapeLog(action)+'">'+localized('前往','Open')+'</button>':'')+'</div>'}
function overviewSection(name,body,empty,open){return '<details class="info-section overview-section" '+(open?'open':'')+'><summary>'+escapeLog(name)+'</summary>'+(body||'<p class="muted">'+escapeLog(empty)+'</p>')+'</details>'}
function openAdventureOverview(){
 if(!state)return;const owner=state,t=localized,account=accountRewardGuard(),points=overviewPoints(),ch=overviewChallenges();
 const no=t('目前沒有此類事項','Nothing in this category'),row=overviewRow,section=overviewSection;
 const pointRows=points.map(x=>row(x.name,String(x.n)+t(' 點',' pts')+(x.n&&!x.usable?t(' · 目前無可提升項目',' · No available upgrades'):x.id==='master'&&x.usable&&combatLocked()?t(' · 戰鬥結束後分配',' · Allocate after combat'):''),x.id)+(x.id==='skills'?'<div class="service-actions overview-point-links"><button data-overview-go="talent">'+t('直接前往天賦配點','Go to talent allocation')+'</button></div>':'')).join('');
 const rewardRows=overviewRewardRows(account);overviewRewardCache={key:String(activeSlot)+':'+String(state.created),at:now(),rows:rewardRows};const rewards=rewardRows.map(x=>row(x.name,x.detail,x.action)).join('');
 const firstBoss=maps.filter(m=>!(state.quests.kills[m.boss]>0));
 const bossRow=m=>row(regionName(m)+' · '+monsterName(m.boss),t('尚無擊敗紀錄 · 挑戰 Lv.','No defeat recorded · Challenge Lv.')+Math.max(8,m.level)+(state.map===m.id&&regionalChallengeReady(m)?t(' · 可挑戰',' · Ready'):''),'boss:'+m.id);
 const bossRows=firstBoss.filter(m=>state.hero.level>=Math.max(8,m.level)).map(bossRow).join('');
 const challengeRow=x=>row(x.name,x.text+(x.needs.length?' · '+x.needs.join(' / '):t(' · 可入場',' · Entry available')),'event:'+x.id+':'+x.d);
 const unrecorded=ch.filter(x=>!x.best&&x.kind==='time');
 const unlocked=unrecorded.filter(x=>x.eligible),blocked=unrecorded.filter(x=>!x.eligible&&state.hero.level>=x.level);
 const records=()=>overviewChallenges().filter(x=>x.best||x.kind==='waves'&&state.hero.level>=x.level).map(challengeRow).join('')+maps.filter(m=>(state.personalRecords||{})['boss:'+state.hero.classId+':'+m.boss]>0).map(m=>row(t('正式首領：','Boss: ')+monsterName(m.boss),state.personalRecords['boss:'+state.hero.classId+':'+m.boss]+t(' 回合',' turns'),'bossRoom')).join('')+maps.filter(m=>bossRoomEligible(m)).map(m=>{const n=sparringBest(state,m.boss),e=sparringBest(state,m.boss,'extreme');return row(t('切磋：','Sparring: ')+monsterName(m.boss),t('一般：','Standard: ')+(n?n+t(' 回合',' turns'):t('尚無勝利紀錄','No victory recorded'))+' · '+t('極限：','Extreme: ')+(e?e+t(' 回合',' turns'):t('尚無勝利紀錄','No victory recorded')),'sparring')}).join('');
 const features=status=>discoveryRowsByStatus(state,status);
 const featureRow=x=>row(document.documentElement.lang==='en'?x.en:x.name,'Lv.'+x.level+' · '+(document.documentElement.lang==='en'?x.descEn:x.desc),x.ready?'feature:'+x.id:'');
 const optional=()=>{const monthly=finaleRotation(finaleMonth()),monthlyRecord=(state.finaleHistory||[]).find(x=>x.month===finaleMonth());return row(t('區域收藏與首領精熟','Region collections and boss mastery'),t('查看各區缺少的裝備與下一里程碑','View missing gear and next milestones'),'route')+row(t('隨機地城','Random dungeon'),t('累計通關 ','Total clears ')+(state.stats.dungeons||0),'dungeon')+row(t('每月終局挑戰','Monthly finale'),(monthlyRecord?monthlyRecord.best:0)+' / '+monthly.goal+' · Lv.'+monthly.level,'finale')+row(t('每週遠征','Weekly expedition'),t('自願接取，非必做','Optional, not required'),'weekly')+row(t('怪物潮試煉','Survivor trials'),t('查看試煉進度與紀錄','View trial progress and records'),'survivors')};
 const lazy=(id,name)=>'<details class="info-section overview-section" id="overviewLazy-'+id+'"><summary>'+escapeLog(name)+'</summary><div id="overviewLazyBody-'+id+'"></div></details>';
 showModal(t('冒險總覽','Adventure overview'),'<p class="muted">'+t('依目前角色及既有紀錄整理。自我挑戰與週月活動皆為自願，不必全部完成。舊版缺少紀錄不代表從未通關。','Based on your current character and saved records. Repeat, weekly and monthly challenges are optional. Missing legacy records do not prove a challenge was never cleared.')+'</p><div class="overview-workspace">'+section(t('待分配點數與輪迴','Unspent points & rebirth'),pointRows+'<div class="itemrow overview-row"><div><b>'+t('自動輪迴','Auto rebirth')+'</b><small id="overviewRebirthStatus">'+escapeLog(rebirthStatus())+'</small></div><button type="button" data-overview-go="rebirthSettings">'+t('設定','Settings')+'</button></div>',no,true)+section(t('待領取','Pending rewards'),rewards,no,true)+section(t('尚無通關／首領紀錄','Missing clear / boss records'),unlocked.map(challengeRow).join('')+bossRows+(blocked.length?'<details class="overview-blocked"><summary>'+t('暫時無法入場','Entry currently unavailable')+' ('+blocked.length+')</summary>'+blocked.map(challengeRow).join('')+'</details>':''),no,true)+lazy('records',t('個人紀錄與自願挑戰','Personal records and optional challenges'))+lazy('unused',t('已解鎖尚未體驗','Unlocked, not yet tried'))+lazy('used',t('已體驗功能','Previously tried features'))+lazy('locked',t('等級尚未解鎖','Level-locked content'))+lazy('services',t('功能目錄','Service directory'))+'</div>',true);
 const wire=scope=>scope.querySelectorAll('[data-overview-go]').forEach(b=>b.onclick=()=>{if(state!==owner)return closeModal();const id=b.dataset.overviewGo;closeModal(false);if(id==='character')return overviewJump('character','overviewStatAnchor');if(id==='skills')return overviewJump('skills','overviewSkillAnchor');if(id==='talent')return overviewJump('skills','overviewTalentAnchor');if(id==='pending')return overviewJump('inventory','overviewPendingAnchor');if(id==='rebirthSettings'){action('huntPolicy');focusFeatureAnchor($('autoRebirthEnabled'),'center');return}if(id==='recommendations')return openRecommendations();if(id==='settings')return settingsModal();if(id==='services')return openOverviewControls();if(['quests','inventory','journal','trade'].includes(id))return mobileNavigate(id);if(id.indexOf('boss:')===0){mobileNavigate('quests');const el=document.querySelector('[data-action="quest:'+id+'"]');focusFeatureAnchor(el,'center');return}if(id==='master'){action('progression');const el=$('overviewMasterAnchor')||$('masterQty-power');focusFeatureAnchor(el,'start');return}if(id==='golden'){action('events');const el=$('goldenOpen');focusFeatureAnchor(el,'center');return}if(id==='records')return showModal(t('個人紀錄','Personal records'),personalOverview(),true);if(id==='route')return openExpeditionJournal();if(id==='daily')return openDailyReward();if(id==='compensation')return openCompensation();if(id==='weekly')return openWeeklyExpedition();if(id==='finale')return openFinale();if(id==='sparring')return openSparring();if(id.indexOf('event:')===0){const a=id.split(':');action('events');const difficulty=$('eventDifficulty');if(difficulty){difficulty.value=a[2];refreshReminders();const el=document.querySelector('[data-event="'+a[1]+'"]');focusFeatureAnchor(el,'center')}return}if(id.indexOf('feature:')===0){const f=discoveryRows(state).find(x=>x.id===id.slice(8)&&x.ready);if(f){if(Object.prototype.hasOwnProperty.call(eventModes,f.id)){action('events');const el=document.querySelector('[data-event="'+f.id+'"]');focusFeatureAnchor(el,'center')}else action(f.action,true)}return}action(id)});
 wire(document);
 const builders={records:()=>records()+optional()+row(t('完整個人紀錄','All personal records'),t('養成、流派及狩獵效率','Growth, builds and hunt efficiency'),'records'),unused:()=>features('untried').map(featureRow).join(''),used:()=>features('used').map(featureRow).join(''),locked:()=>{const rows=overviewChallenges().filter(x=>!x.best&&state.hero.level<x.level);return rows.filter(x=>x.kind==='time').concat(rows.filter(x=>x.kind==='waves')).map(challengeRow).join('')+maps.filter(m=>!(state.quests.kills[m.boss]>0)&&state.hero.level<Math.max(8,m.level)).map(bossRow).join('')+features('locked').map(featureRow).join('')},services:overviewServices};
 for(const id of Object.keys(builders)){const detail=$('overviewLazy-'+id),body=$('overviewLazyBody-'+id);if(!detail||!body)continue;const update=()=>{if(detail.isConnected===false)return;if(state!==owner||!detail.open){if(body.firstChild)body.innerHTML='';return}if(body.firstChild)return;body.innerHTML=builders[id]()||'<p class="muted">'+escapeLog(no)+'</p>';wire(body)};detail.ontoggle=update;if(detail.open)update()}

}

// UI events
for(const event of ["click","change","keydown","submit"])document.addEventListener(event,scheduleCheckpoint,true);
document.addEventListener('click',e=>{if(e.target.id==='offlineHistory')openOfflineSummary()});
initMobileHeader();document.querySelectorAll('[data-mobiletab]').forEach(b=>b.onclick=()=>mobileNavigate(b.dataset.mobiletab));
$('returnToBattle').onclick=()=>mobileNavigate('battle');$('adventureOverviewOpen').onclick=()=>openAdventureOverview();$('mobileOverviewOpen').onclick=()=>openAdventureOverview();$('sparringOpen').onclick=()=>openSparring();$('openSettings').onclick=()=>{if(state)settingsModal()};$('attackBtn').onclick=()=>{if(lastSaveFailure||!state||state.huntRest>0||state.bossRoom&&!target)return;state.inCamp=false;if(!target)spawnMonster();let before=target;playerHit(1,basicAttackElement(state.hero.classId));if(target===before&&target&&target.hp>0){let nextRisk=expectedEnemyDamage();if(shouldRetreat($('safeHunt').checked,state.hero,nextRisk)){emergencyRetreat(nextRisk);return}enemyTurn();}renderAll()};$('autoBtn').onclick=()=>{toggleHunt();renderAll()};$('huntArea').onchange=e=>travel(e.target.value);$('saveBtn').onclick=()=>saveGame(true);$('exportBtn').onclick=exportSave;$('importBtn').onclick=()=>$('importFile').click();$('importFile').onchange=e=>{let file=e.target.files[0];e.target.value='';if(file)importSave(file)};$('clearLog').onclick=()=>$('combatLog').innerHTML='';document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>mobileNavigate(b.dataset.tab));document.querySelectorAll('.right [data-action], .detailpanel [data-action], .sideactions [data-action]').forEach(b=>b.onclick=()=>action(b.dataset.action));
document.addEventListener('keydown',handleInterfaceEscape);
document.addEventListener('keydown',e=>{if(e.defaultPrevented||!state||$('modalRoot').innerHTML||e.target&&(/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target.tagName)||e.target.isContentEditable))return;let c=DATA.classes.find(x=>x.id===state.hero.classId);if(e.key===' '){e.preventDefault();$('attackBtn').click()}let n=Number(e.key);if(n>=1&&n<=4)useSkill(skillOrder()[n-1])});
$('questNavigate').onclick=navigateQuest;$('tutorialNext').onclick=()=>advanceGuide(false);$('tutorialSkip').onclick=()=>advanceGuide(true);$('tutorialReplay').onclick=()=>{if(!state)return;state.guide={step:0,done:false};updateGuide();saveGame(false)};
$('releaseInfo').onclick=()=>{if(state)releaseModal()};
$('updateNow').onclick=applyRelease;
// initialise
function showRecoveryBlock(){const panel=document.createElement('main');panel.style.cssText='max-width:560px;margin:10vh auto;padding:24px;line-height:1.7';const h=document.createElement('h2');h.textContent='存檔讀取失敗 / Save recovery';const msg=document.createElement('p');msg.textContent='已停止寫入，原始資料保留。請先匯出備份。 / Writing disabled. Export your backups first.';const a=document.createElement('a');a.href='recovery.html';a.textContent='存檔救援中心 / Recovery center';const input=document.createElement('input');input.type='file';input.accept='.json,application/json';const note=document.createElement('p');note.textContent='先匯出原始資料，再選擇有效的角色 JSON 恢復。 / Export originals first, then select a valid character JSON.';input.onchange=async()=>{const f=input.files[0];if(!f)return;try{if(f.size>10*1024*1024)throw Error('file too large');const raw=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).replace(/^\uFEFF/,''));r.onerror=()=>reject(Error('file read failed'));r.readAsText(f);});const candidate=validateSave(JSON.parse(raw));if(!confirm('確認已匯出原始資料，並恢復 '+candidate.hero.name+' Lv.'+candidate.hero.level+'？'))return;if(!recoveryLockValid()||!warehouseJournalClear(localStorage))throw Error("lock lost or pending transaction");const previous=localStorage.getItem(SAVE_KEY);if(previous!==null){localStorage.setItem(SAVE_KEY+'_before_recovery',previous);if(localStorage.getItem(SAVE_KEY+'_before_recovery')!==previous)throw Error('archive verification failed')}const packed=packSave(candidate);localStorage.setItem(SAVE_KEY,packed);if(localStorage.getItem(SAVE_KEY)!==packed)throw Error('verification failed');location.reload()}catch(e){note.textContent='恢復失敗，請保留匯出檔案。 / Recovery failed: '+String(e.message||e)}};panel.append(h,msg,a,note,input);while(document.body.firstChild)document.body.removeChild(document.body.firstChild);document.body.appendChild(panel)}

function showStartupSlots(candidate,enter){let rows;try{if(candidate&&readCharacterSlot(localStorage,1).status==='ready'){preserveSlotEntitlements(localStorage,candidate);preserveWarehouseExpansion(localStorage,candidate); }rows=characterSlotRows(candidate,localStorage)}catch(e){showRecoveryBlock();return}showModal(uiText("login.ui.slotTitle","角色選擇"),'<p class="muted">R584 Preview'+RELEASE_PREVIEW+'</p>'+'<div class="notice">'+pendingCapNotice()+'</div>'+'<div class="classcards">'+rows.map(r=>'<div class="classcard"><b>'+escapeLog(combatMessage("login.ui.slot","角色欄位 {slot}",{slot:r.slot}))+'</b><small>'+ (r.available?(r.name?escapeLog(r.name)+' · '+escapeLog(classDisplayName(DATA.classes.find(c=>c.name===r.className))||r.className)+' · Lv.'+r.level:uiText("login.ui.new","建立新角色")):(r.status==='damaged'?uiText("login.ui.damaged","存檔異常"):r.name?escapeLog(r.name)+' · Lv.'+r.level+' · '+escapeLog(uiText("login.ui.switchPending","切換待開放")):r.unlocked?uiText("login.ui.unlocked","已解鎖"):combatMessage("login.ui.unlockCost","Lv.20 · {amount} 金幣",{amount:slotUnlockCosts[r.slot]})))+'</small>'+(r.available&&r.slot>1?'<button data-enter-slot="'+r.slot+'">'+escapeLog(uiText('login.ui.enter','進入遊戲 / Enter'))+'</button>':'')+(!r.available&&r.status==='empty'&&candidate?'<button data-slot-action="'+r.slot+'">'+(r.unlocked?uiText("login.ui.create","建立角色"):uiText("login.ui.unlock","解鎖"))+'</button>':'')+'</div>').join('')+'</div><p id="slotResult" role="status"></p><div class="modalactions"><button class="goldbtn" id="enterSlotOne">'+(candidate?uiText("login.ui.enter","進入遊戲 / Enter"):uiText("login.ui.createMain","建立角色 / Create"))+'</button>'+('<button id="restoreAccountBtn">'+(candidate?uiText("login.ui.import","匯入存檔 / Import save"):uiText("login.ui.import","匯入存檔 / Import save"))+'</button><input id="restoreAccountFile" type="file" accept=".json" hidden>')+'</div>',true);if($('restoreAccountBtn')){$('restoreAccountBtn').onclick=()=>$('restoreAccountFile').click();$('restoreAccountFile').onchange=e=>{const f=e.target.files[0];e.target.value='';importEmptyAccount(f)};}$('modalClose').hidden=true;$('modalBack').onclick=null;$('enterSlotOne').onclick=()=>{if(!mainWritable||!recoveryLockValid()||!warehouseJournalClear(localStorage))return;$('enterSlotOne').disabled=true;enter(1)};document.querySelectorAll('[data-enter-slot]').forEach(b=>b.onclick=()=>{if(!mainWritable||!recoveryLockValid()||!warehouseJournalClear(localStorage))return;enter(Number(b.dataset.enterSlot))});document.querySelectorAll('[data-slot-action]').forEach(b=>b.onclick=()=>{if(!mainWritable||!recoveryLockValid()||!warehouseJournalClear(localStorage))return;const slot=Number(b.dataset.slotAction),r=rows.find(x=>x.slot===slot),raw=localStorage.getItem(SAVE_KEY);try{const disk=validateSave(JSON.parse(raw));if(disk.created!==candidate.created||disk.saveRevision!==candidate.saveRevision){location.reload();return}if(!r.unlocked){if(!confirm(combatMessage("login.ui.unlockConfirm","永久解鎖角色 {slot}，消耗 {amount} 金幣？",{slot,amount:slotUnlockCosts[slot]})))return;if(unlockCharacterSlot(localStorage,slot,raw)){location.reload();return}}else{const classes=DATA.classes.filter(c=>!c.parent);const choice=prompt(uiText("login.ui.chooseClass","選擇職業：")+classes.map((c,i)=>(i+1)+'. '+classDisplayName(c)).join(' / '));if(choice===null)return;const cls=classes[Number(choice)-1];if(!cls)return;const name=prompt(uiText("login.ui.name","角色名稱"));if(name===null)return;if(createUnlockedCharacter(localStorage,slot,cls.id,name)){location.reload();return}}}catch(e){}$('slotResult').textContent=uiText("login.ui.slotFailed","操作未完成，請檢查等級、金幣、名稱及存檔狀態。")})}
function showWarehouseRecoveryBlock(){const panel=document.createElement('main');panel.style.cssText='max-width:560px;margin:10vh auto;padding:24px;line-height:1.7';const h=document.createElement('h2');h.textContent='存檔交易尚未恢復 / Save transaction pending';const msg=document.createElement('p');msg.textContent='已停止遊戲與存檔。請匯出救援資料，確認儲存空間後重新載入。 / Game and saving paused. Export recovery data and retry.';const a=document.createElement('a');a.href='recovery.html';a.textContent='存檔救援中心 / Recovery center';const b=document.createElement('button');b.textContent='重新檢查 / Retry';b.onclick=()=>location.reload();panel.append(h,msg,a,b);while(document.body.firstChild)document.body.removeChild(document.body.firstChild);document.body.appendChild(panel)}
async function initialiseMain(){if(!recoveryLockValid()||!recoverAccountImport(localStorage)||!recoverReceipts(localStorage)||!startupWarehouseRecovery(localStorage)){mainWritable=false;auto=false;showWarehouseRecoveryBlock();return}if(await selectedRecovery())return;installReleaseChecks(window,document,checkRelease,setInterval);let candidate=loadGame();if(!candidate&&existingSaveEvidence(localStorage)){mainWritable=false;auto=false;showRecoveryBlock();return}state=null;let entryLoading=false;showStartupSlots(candidate,async(slot)=>{if(state||entryLoading)return;entryLoading=true;try{if(candidate){const expected=slot===1?candidate:readCharacterSlot(localStorage,slot).candidate;if(!expected||!verifyCharacterSwitch(localStorage,slot,expected)){location.reload();return}routeCharacterSlot(slot);const raw=localStorage.getItem(SAVE_KEY);const verified=await checkPendingStage(slot,raw);if(!recoveryLockValid()||localStorage.getItem(SAVE_KEY)!==raw||verified===null&&raw!==null){location.reload();return}let latest=loadGame(verified);if(!latest||latest.created!==expected.created||latest.saveRevision!==expected.saveRevision){location.reload();return}const eligible=prepareCharacterEntry(latest);if(eligible===null){state=null;mainWritable=false;showRecoveryBlock();return}const switchButton=$("switchCharacter");if(switchButton){switchButton.hidden=false;switchButton.onclick=requestCharacterSwitch;}closeModal();let offlineNotice=eligible?offlineProgress(null,true):false;if(lastSaveFailure||!migrateHuntModes()){mainWritable=false;showRecoveryBlock();return}markOnline(true);recalc();let resume=consumeReleaseResume(state,offlineNotice);startGame(offlineNotice);if(resume&&!$('modalRoot').innerHTML&&target&&!target.boss&&!shouldRetreat(true,state.hero,expectedEnemyDamage())){auto=true;resumeKills=20;addLog('更新完成，已恢復自動狩獵。','good');renderAll()}if(usageMigrationPending)saveGame(false);}else{if(existingSaveEvidence(localStorage)){location.reload();return}closeModal();renderAll();showCharacterCreation()}}finally{entryLoading=false}});
window.addEventListener('storage',e=>{if(e.key===SAVE_KEY||e.key===WAREHOUSE_JOURNAL||e.key===RECEIPT_JOURNAL||e.key===ACCOUNT_IMPORT_JOURNAL||e.key===null)checkExternalSave();else if(['ember_survivors_daily_reward_v1','ember_survivors_rotation_v1','ember_survivors_milestones_v1'].includes(e.key))syncTrialRewards()});window.addEventListener('pageshow',checkExternalSave);window.addEventListener('focus',syncTrialRewards);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkExternalSave()});document.addEventListener('visibilitychange',()=>{if(document.hidden){resetAdaptiveWindow();clearSceneFeedback();const weatherLayer=$('weatherLayer');if(weatherLayer&&weatherLayer.childElementCount)weatherLayer.textContent='';visualSignature='';weatherViewSuppressed=null;checkpointChanged(true)}if(mainWritable&&state&&gameTimer!==null)scheduleRender()});}
window.addEventListener('ember-language',()=>{regionListLanguageRevision++;if(state){renderAll();refreshSelectedDetail();if(latestBuild){const msg=$('updateMessage');if(msg)msg.textContent=releaseNoticeText(latestBuild,latestSummary)}}});
startPerfFrames();if(window.EmberLanguage&&window.EmberLanguage.ready)window.EmberLanguage.ready.then(()=>acquireMain(initialiseMain));else acquireMain(initialiseMain);
})();
