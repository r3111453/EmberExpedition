/* 燼途紀元：離線遊戲資料 */
const DATA={
 maps:[
 {id:'lorencia',name:'勇者大陸',level:1,desc:'被餘燼與古老誓約守護的邊境。',terrain:'grass',monsters:['slime','goblin','wolf','orc','ashKnight'],boss:'ancientGuardian',drops:['woodSword','leatherArmor','herb','ironOre']},
 {id:'elfland',name:'仙蹤林',level:8,desc:'古樹低語，迷霧中藏著森林精靈與腐化生物。',terrain:'forest',monsters:['thornSprite','mushroom','forestStalker','venomDryad'],boss:'elderTreant',drops:['elfBow','moonHerb','livingBark']},
 {id:'ice',name:'冰風谷',level:16,desc:'永凍風暴吞噬道路，冰霜魔物守著失落的聖壇。',terrain:'ice',monsters:['frostBat','iceWolf','snowGhoul','frostKnight'],boss:'glacierWyrm',drops:['frostBlade','iceCrystal','frozenCore']},
 {id:'dungeon',name:'地下城',level:24,desc:'古王朝的地下墓穴，亡者仍遵守著最後一道命令。',terrain:'dungeon',monsters:['boneSoldier','cryptMage','plagueHound','abyssGuard'],boss:'cryptLord',drops:['graveScepter','soulShard','ancientSeal']},
 {id:'tower',name:'失落之塔',level:34,desc:'破碎高塔直抵雲端，時間與重力在此失序。',terrain:'tower',monsters:['chaosImp','voidArcher','fallenAngel','towerWarden'],boss:'astralSentinel',drops:['starSpear','voidEssence','celestialRune']},
 {id:'desert',name:'死亡沙漠',level:45,desc:'黃沙掩埋古文明，沙暴深處沉睡著巨大的災厄。',terrain:'desert',monsters:['sandCrawler','scorpion','duneReaver','sunCultist'],boss:'sandColossus',drops:['sunCrescent','sunstone','desertRelic']}
 ],
 classes:[
 {id:'knight',name:'騎士',icon:'⚔',role:'近戰防禦',desc:'高生命與格擋，擅長穩定迎戰。',stats:{str:9,agi:5,int:2,vit:9,spi:3},skills:['slash','shield','whirlwind','lastStand']},
 {id:'wizard',name:'魔法師',icon:'✧',role:'元素爆發',desc:'以火焰與冰霜控制戰場。',stats:{str:2,agi:4,int:11,vit:4,spi:8},skills:['fireball','frost','arcane','meteor']},
 {id:'ranger',name:'弓箭手',icon:'➶',role:'遠程敏捷',desc:'高命中與暴擊，擅長弱點打擊。',stats:{str:4,agi:11,int:4,vit:5,spi:5},skills:['shot','multiShot','mark','rain']},
 {id:'cleric',name:'聖職者',icon:'✚',role:'治療支援',desc:'恢復生命並以神聖力量制裁敵人。',stats:{str:4,agi:4,int:8,vit:7,spi:9},skills:['smite','heal','blessing','judgment']},
 {id:'assassin',name:'刺客',icon:'♢',role:'爆擊連擊',desc:'迅捷致命，善用流血與閃避。',stats:{str:6,agi:12,int:3,vit:5,spi:5},skills:['ambush','poison','evasion','execution']},
 {id:'summoner',name:'召喚師',icon:'☽',role:'召喚與詛咒',desc:'召喚靈體協助戰鬥並削弱敵人。',stats:{str:3,agi:5,int:10,vit:5,spi:9},skills:['spirit','curse','siphon','soulStorm']}
 ],
 skills:{slash:{name:'裂甲斬',icon:'⚔',cost:5,cd:3,power:1.8,desc:'造成 180% 物理傷害。'},shield:{name:'盾勢',icon:'⛨',cost:8,cd:8,guard:3,desc:'獲得 3 回合減傷。'},whirlwind:{name:'旋風斬',icon:'✥',cost:15,cd:9,power:2.4,aoe:true,stagger:true,desc:'造成 240% 傷害並震懾敵人 1 回合。'},lastStand:{name:'不屈意志',icon:'✦',cost:22,cd:18,power:3.2,desperate:true,desc:'生命不高於 30% 時傷害 ×1.5。'},fireball:{name:'火球術',icon:'🔥',cost:9,cd:4,power:2.0,element:'fire',desc:'火焰傷害，對冰霜敵人更有效。'},frost:{name:'寒霜束縛',icon:'❄',cost:12,cd:7,power:1.3,element:'ice',freeze:true,desc:'冰霜傷害並有機率凍結。'},arcane:{name:'秘能彈',icon:'✧',cost:14,cd:6,power:2.5,element:'arcane',desc:'高倍率秘能打擊。'},meteor:{name:'隕星天降',icon:'☄',cost:30,cd:20,power:4.5,element:'fire',desc:'召喚隕星造成巨大火焰傷害。'},shot:{name:'精準射擊',icon:'➶',cost:4,cd:2,power:1.7,desc:'命中弱點的精準攻擊。'},multiShot:{name:'多重箭',icon:'➴',cost:12,cd:6,power:2.2,desc:'連續箭雨打擊。'},mark:{name:'獵人印記',icon:'◎',cost:8,cd:8,mark:true,desc:'標記敵人，使其受到傷害增加。'},rain:{name:'箭雨',icon:'☄',cost:24,cd:18,power:4.0,desc:'大範圍箭雨。'},smite:{name:'聖光打擊',icon:'✚',cost:7,cd:3,power:1.8,element:'holy',desc:'神聖傷害。'},heal:{name:'聖療術',icon:'✧',cost:12,cd:8,heal:0.38,desc:'恢復 38% 最大生命。'},blessing:{name:'祝福護盾',icon:'◇',cost:14,cd:12,guard:3,heal:0.12,desc:'恢復生命並獲得護盾。'},judgment:{name:'神罰',icon:'☼',cost:28,cd:18,power:4.2,element:'holy',desc:'降下神聖裁決。'},ambush:{name:'背刺',icon:'♢',cost:6,cd:3,power:2.0,crit:0.35,desc:'高暴擊率的背刺。'},poison:{name:'淬毒刃',icon:'☠',cost:10,cd:7,power:1.2,dot:3,desc:'造成傷害並中毒 3 回合，每回合造成初始傷害 25%。'},evasion:{name:'影步',icon:'〰',cost:8,cd:8,guard:2,desc:'獲得 2 回合減傷。'},execution:{name:'終結技',icon:'✦',cost:25,cd:17,power:4.3,execute:true,desc:'敵人生命不高於 30% 時傷害 ×1.5。'},spirit:{name:'靈體突襲',icon:'☽',cost:8,cd:4,power:1.9,element:'arcane',desc:'召喚靈體攻擊。'},curse:{name:'衰弱詛咒',icon:'☾',cost:10,cd:8,mark:true,desc:'降低敵人防禦並提高受到傷害。'},siphon:{name:'靈魂汲取',icon:'♧',cost:14,cd:9,power:1.8,element:'arcane',leech:.5,desc:'造成秘能傷害並吸取生命。'},soulStorm:{name:'魂能風暴',icon:'☄',cost:30,cd:20,power:4.4,element:'arcane',desc:'爆發魂能風暴。'}},
 monsters:{
 slime:['泥沼史萊姆',1,42,7,2,'普通','🌑',30,''],goblin:['荒野哥布林',2,55,9,3,'普通','👺',38,''],wolf:['灰牙野狼',3,68,11,4,'普通','🐺',45,''],orc:['荒原獸人',5,110,15,7,'強力','👹',75,''],ashKnight:['灰燼騎士',7,165,20,11,'精英','♞',140,'fire'],
 thornSprite:['荊棘精怪',8,130,19,8,'普通','🌿',100,''],mushroom:['迷霧菇妖',10,155,21,10,'普通','🍄',120,''],forestStalker:['林間獵手',12,230,28,14,'強力','🐾',190,''],venomDryad:['劇毒樹妖',14,300,33,18,'精英','🌳',280,'poison'],
 frostBat:['冰翼蝠',16,270,32,16,'普通','🦇',220,'ice'],iceWolf:['霜原巨狼',18,350,38,20,'強力','🐺',300,'ice'],snowGhoul:['雪葬食屍鬼',20,420,44,24,'強力','☠',370,'ice'],frostKnight:['冰封守衛',22,560,50,30,'精英','♞',520,'ice'],
 boneSoldier:['墓穴骷髏兵',24,520,52,28,'普通','💀',500,'dark'],cryptMage:['亡語術士',27,680,62,34,'強力','🧙',650,'dark'],plagueHound:['瘟疫獵犬',29,760,68,38,'強力','🐕',730,'poison'],abyssGuard:['深淵守衛',32,1050,78,50,'精英','🛡',980,'dark'],
 chaosImp:['混沌小鬼',34,900,76,44,'普通','👿',850,'fire'],voidArcher:['虛空射手',37,1100,88,50,'強力','🏹',1050,'arcane'],fallenAngel:['墮落天使',40,1400,98,60,'精英','👼',1400,'dark'],towerWarden:['高塔監察者',42,1650,108,70,'精英','♟',1650,'arcane'],
 sandCrawler:['沙穴潛伏者',45,1500,105,65,'普通','🦂',1500,'earth'],scorpion:['赤沙蠍',48,1850,116,75,'強力','🦂',1800,'poison'],duneReaver:['沙丘掠奪者',51,2200,128,85,'強力','⚔',2200,'earth'],sunCultist:['烈陽祭司',54,2800,140,100,'精英','☀',2800,'fire'],
 ancientGuardian:['遠古守護者',9,1200,38,20,'首領','🗿',850,'earth'],elderTreant:['森古樹靈',17,2600,65,35,'首領','🌲',1800,'nature'],glacierWyrm:['冰川巨龍',25,5200,105,55,'首領','🐉',3800,'ice'],cryptLord:['墓王阿瑟隆',34,8500,145,85,'首領','👑',6500,'dark'],astralSentinel:['星界監察者',45,14000,195,120,'首領','🛡',11000,'arcane'],sandColossus:['黃沙巨像',58,22000,260,160,'首領','🗿',18000,'earth']
 },
 items:{woodSword:{name:'旅人短劍',type:'weapon',slot:'武器',rarity:'common',atk:5,price:30,desc:'簡單但可靠的短劍。'},leatherArmor:{name:'粗皮護甲',type:'armor',slot:'盔甲',rarity:'common',def:4,hp:12,price:35},herb:{name:'療癒草藥',type:'consumable',price:12,desc:'恢復 35 點生命。'},ironOre:{name:'鐵礦',type:'material',price:8},elfBow:{name:'月影長弓',type:'weapon',slot:'武器',rarity:'rare',atk:17,agi:3,price:180},moonHerb:{name:'月露草',type:'material',price:18},livingBark:{name:'活木核心',type:'material',price:35},frostBlade:{name:'霜痕長刃',type:'weapon',slot:'武器',rarity:'epic',atk:36,int:3,price:600},iceCrystal:{name:'冰晶',type:'material',price:45},frozenCore:{name:'凍結核心',type:'material',price:110},graveScepter:{name:'墓語權杖',type:'weapon',slot:'武器',rarity:'epic',atk:48,int:7,price:900},soulShard:{name:'靈魂碎片',type:'material',price:120},ancientSeal:{name:'古代封印',type:'material',price:180},starSpear:{name:'星隕長槍',type:'weapon',slot:'武器',rarity:'legendary',atk:75,agi:5,price:2200},voidEssence:{name:'虛空精華',type:'material',price:260},celestialRune:{name:'天界符文',type:'material',price:380},sunCrescent:{name:'烈日彎刀',type:'weapon',slot:'武器',rarity:'legendary',atk:105,str:8,price:3800},sunstone:{name:'日耀石',type:'material',price:420},desertRelic:{name:'沙漠古遺物',type:'material',price:600},healthPotion:{name:'生命藥水',type:'consumable',price:18,desc:'恢復 80 點生命＋最大生命的 10%。'},manaPotion:{name:'魔力藥水',type:'consumable',price:15,desc:'恢復 50 點魔力＋最大魔力的 10%。'},ironSword:{name:'鍛鐵長劍',type:'weapon',slot:'武器',rarity:'uncommon',atk:12,price:100},ironHelm:{name:'鐵衛頭盔',type:'armor',slot:'頭盔',rarity:'uncommon',def:7,hp:10,price:100},ironGloves:{name:'鐵衛手套',type:'armor',slot:'手套',rarity:'uncommon',def:3,agi:2,price:80},ironBoots:{name:'鐵衛長靴',type:'armor',slot:'鞋子',rarity:'uncommon',def:4,vit:2,price:80},ruby:{name:'赤焰寶石 Lv.1',type:'gem',rarity:'rare',price:100,atk:3},sapphire:{name:'湛藍寶石 Lv.1',type:'gem',rarity:'rare',price:100,mp:8},bossEmber:{name:'首領餘燼',type:'material',rarity:'epic',price:500}},
 loot:{ordinary:['healthPotion','herb','ironOre','woodSword','leatherArmor'],strong:['healthPotion','manaPotion','ironSword','ironHelm','iceCrystal','soulShard'],elite:['ironGloves','ironBoots','ruby','frozenCore','ancientSeal','voidEssence'],boss:['bossEmber','ruby','sapphire','celestialRune','desertRelic']}
};

DATA.skills.emberStrike={name:'餘燼重擊',icon:'⚔',cost:18,cd:8,power:3.2};
DATA.skills.starFlare={name:'星火爆發',icon:'✧',cost:22,cd:8,power:3.2,element:'fire'};
DATA.classes.push(Object.assign({},DATA.classes[0],{id:'guardian',parent:'knight',name:'餘燼守衛',skills:['slash','shield','whirlwind','emberStrike']}),Object.assign({},DATA.classes[1],{id:'archmage',parent:'wizard',name:'星火法師',skills:['fireball','frost','arcane','starFlare']}));

// 套裝資料：門檻效果累加，所有介面共用。
DATA.sets={iron:{name:'鐵衛',pieces:['ironHelm','ironGloves','ironBoots'],tiers:{2:{def:5},3:{hp:30}}},moon:{name:'月影',pieces:['moonHelm','moonGloves','moonBoots'],tiers:{2:{agi:5},3:{crit:4}}},frost:{name:'霜痕',pieces:['frostHelm','frostGloves','frostBoots'],tiers:{2:{int:7},3:{mp:40}}}};
for(const spec of [{id:'moon',name:'月影',map:'elfland',rarity:'rare',def:9,stat:'agi',value:3,price:220},{id:'frost',name:'霜痕',map:'ice',rarity:'epic',def:15,stat:'int',value:5,price:550}]){
 for(const [suffix,slot] of [['Helm','頭盔'],['Gloves','手套'],['Boots','鞋子']]){const id=spec.id+suffix;DATA.items[id]={name:spec.name+slot,type:'armor',slot,rarity:spec.rarity,def:spec.def,price:spec.price,[spec.stat]:spec.value};DATA.maps.find(m=>m.id===spec.map).drops.push(id);}
}

// 後期地圖套裝，共用既有套裝與掉落機制。
for(const spec of [
 {id:'crypt',name:'冥衛',map:'dungeon',rarity:'epic',def:23,stat:'vit',value:6,price:950,tiers:{2:{def:12},3:{hp:90}}},
 {id:'astral',name:'星界',map:'tower',rarity:'legendary',def:32,stat:'int',value:8,price:2100,tiers:{2:{int:12},3:{mastery:8,mp:60}}},
 {id:'solar',name:'烈陽',map:'desert',rarity:'legendary',def:43,stat:'str',value:10,price:3500,tiers:{2:{str:15},3:{crit:8,hp:100}}}
]){
 const pieces=[];
 for(const [suffix,slot] of [['Helm','頭盔'],['Gloves','手套'],['Boots','鞋子']]){
  const id=spec.id+suffix; pieces.push(id);
  DATA.items[id]={name:spec.name+slot,type:'armor',slot,rarity:spec.rarity,def:spec.def,price:spec.price,[spec.stat]:spec.value};
  DATA.maps.find(m=>m.id===spec.map).drops.push(id);
 }
 DATA.sets[spec.id]={name:spec.name,pieces,tiers:spec.tiers};
}

// R4: original recipes inspired by MU's Chaos Machine and invitation crafting.
Object.assign(DATA.items,{survivorBadge:{name:'試煉徽記',type:'quest',rarity:'rare',price:0,desc:'怪物潮每日輪替挑戰取得，可在快捷服務兌換養成材料。'},chaosCrystal:{name:'混沌結晶',type:'material',rarity:'rare',price:90,desc:'混沌工坊合成材料'},trialSeal:{name:'血色試煉入場券',type:'quest',rarity:'rare',price:0,desc:'用於召喚血色試煉守衛'},chaosBlade:{name:'混沌破曉刃',type:'weapon',slot:'武器',rarity:'epic',atk:28,price:450},chaosStaff:{name:'混沌星火杖',type:'weapon',slot:'武器',rarity:'epic',atk:20,int:8,price:450}});
DATA.loot.elite.push('chaosCrystal');DATA.loot.boss.push('chaosCrystal');

Object.assign(DATA.items,{blessingJewel:{name:"祝福寶石",type:"material",rarity:"rare",price:100,desc:"+0 至 +5 裝備必成強化"},soulJewel:{name:"靈魂寶石",type:"material",rarity:"epic",price:150,desc:"+6 至 +11 裝備強化，70% 成功"},lifeJewel:{name:"生命寶石",type:"material",rarity:"epic",price:150,desc:"裝備追加生命 +10，最多五次"}});DATA.loot.elite.push("blessingJewel","soulJewel");DATA.loot.boss.push("blessingJewel","soulJewel","lifeJewel");

DATA.items.goldenBox={name:"黃金寶箱",type:"quest",rarity:"legendary",price:0,desc:"世界首領、黃金魔物、手動藏寶事件固定掉落，可重複取得。遠征活動中開啟，從目前區域裝備池等機率抽取一件卓越裝備"};

// R7: complete the existing six-class advancement tree; retain original skills.
[['ranger','windwarden','疾風遊俠','windBurst','疾風穿刺',null],['cleric','luminary','聖輝祭司','holyBurst','聖輝裁決','holy'],['assassin','nightblade','暗影刃客','shadowBurst','暗影裂擊',null],['summoner','soulkeeper','魂界使者','soulBurst','魂界爆發','arcane']].forEach(function(r){let c=DATA.classes.find(x=>x.id===r[0]);DATA.skills[r[3]]={name:r[4],icon:'✦',cost:24,cd:10,power:3.8,element:r[5],desc:'造成 380% 傷害。'};DATA.classes.push(Object.assign({},c,{id:r[1],parent:c.id,name:r[2],skills:c.skills.concat(r[3])}));});
DATA.classes.filter(c=>c.parent).forEach(c=>{let base=DATA.classes.find(x=>x.id===c.parent);c.skills=Array.from(new Set(base.skills.concat(c.skills)));});
DATA.skills.emberStrike.desc='造成 320% 物理傷害。';DATA.skills.starFlare.desc='造成 320% 火焰傷害。';

DATA.items.kalimaSeal={name:'卡利瑪封印',type:'material',rarity:'epic',price:500,desc:'角色 Lv.45 以上，擊敗任何區域首領有 30% 機率掉落；每次獨立判定、無保底。用於卡利瑪入場。'};
DATA.items.kalimaBlade={name:'深淵王者之刃',type:'weapon',slot:'武器',rarity:'legendary',atk:140,crit:8,mastery:8,price:6000,desc:'卡利瑪通關專屬卓越武器。'};
DATA.monsters.kalimaLord=['卡利瑪深淵之王',65,30000,320,180,'首領','♛',25000,'dark'];

DATA.items.elementScroll={name:'元素卷軸',type:'material',rarity:'rare',price:200,desc:'Lv.30 起首領 25% 掉落，世界首領固定掉落。永久提升元素攻防。'};
DATA.items.kalimaHelm={name:'深淵王冠',type:'armor',slot:'頭盔',rarity:'legendary',def:35,hp:100,price:3000};
DATA.items.kalimaArmor={name:'深淵王鎧',type:'armor',slot:'盔甲',rarity:'legendary',def:65,hp:180,price:4000};
DATA.items.kalimaBoots={name:'深淵王靴',type:'armor',slot:'鞋子',rarity:'legendary',def:25,agi:10,price:3000};
DATA.sets.kalima={name:'深淵王者',pieces:['kalimaBlade','kalimaHelm','kalimaArmor','kalimaBoots'],tiers:{2:{def:15},3:{hp:150},4:{atk:30,mastery:10}}};

// R16: align advanced burst skill resource efficiency.
[['emberStrike',20,10],['starFlare',20,10],['windBurst',24,12],['holyBurst',24,12],['shadowBurst',24,12],['soulBurst',24,12]].forEach(function(r){DATA.skills[r[0]].cost=r[1];DATA.skills[r[0]].cd=r[2]});

// R110: independent regional armor and accessory progression; existing set tiers unchanged.
for(const [map,id,name,rarity,def,hp,atk,crit,price] of [
 ['lorencia','iron','鐵衛','uncommon',9,25,3,1,120],
 ['elfland','moon','月影','rare',14,45,6,2,260],
 ['ice','frost','霜痕','epic',22,70,10,3,650],
 ['dungeon','crypt','冥衛','epic',32,100,15,4,1100],
 ['tower','astral','星界','legendary',44,140,22,5,2400],
 ['desert','solar','烈陽','legendary',55,170,30,6,3800]
]){
 const armor=id+'Armor', accessory=id+'Pendant';
 DATA.items[armor]={name:name+'鎧甲',type:'armor',slot:'盔甲',rarity,def,hp,price};
 DATA.items[accessory]={name:name+'墜飾',type:'armor',slot:'飾品',rarity,atk,crit,price};
 const m=DATA.maps.find(x=>x.id===map);m.regionalGear=[armor,accessory];m.drops.push(armor,accessory);
}

// R161: class-oriented set synergies. Base set tiers remain available to every class.
DATA.sets.iron.classBonus={classId:'knight',tiers:{2:{atkPct:.03},3:{defPct:.05}}};
DATA.sets.moon.classBonus={classId:'ranger',tiers:{2:{crit:.03},3:{speedPct:.05,critDamage:.05}}};
DATA.sets.frost.classBonus={classId:'wizard',tiers:{2:{magicPct:.04},3:{resistFreeze:.10,magicPct:.02}}};
DATA.sets.crypt.classBonus={classId:'cleric',tiers:{2:{magicPct:.03},3:{resistPoison:.15}}};
DATA.sets.astral.classBonus={classId:'summoner',tiers:{2:{magicPct:.04},3:{resistFreeze:.15,magicPct:.04}}};
DATA.sets.solar.classBonus={classId:'assassin',tiers:{2:{critDamage:.10},3:{lifesteal:.02,speedPct:.04,crit:.02}}};
DATA.sets.kalima.classBonus={classId:'knight',tiers:{2:{atkPct:.04},3:{reflect:.05,defPct:.05},4:{lifesteal:.03,atkPct:.03}}};

// R190: material uses match actual workshop recipes.
DATA.items.moonHerb.desc="混沌工坊：2 株與 4 金幣合成 2 瓶生命藥水。";
DATA.items.livingBark.desc="混沌工坊：1 個與 4 金幣合成 2 瓶魔力藥水。";
DATA.items.bossEmber.desc="混沌工坊：2 個、1 混沌結晶與 500 金幣合成生命寶石。";

// R342: two optional late-game boss-only sets; never added to generic pools.
DATA.items.astralFocus={name:'星穹秘杖',type:'weapon',slot:'武器',rarity:'legendary',atk:125,int:12,mastery:10,price:5500};
DATA.items.astralSigil={name:'星穹印記',type:'armor',slot:'飾品',rarity:'legendary',atk:24,int:8,mastery:8,price:3500};
DATA.items.sunfang={name:'日蝕之牙',type:'weapon',slot:'武器',rarity:'legendary',atk:130,agi:12,crit:8,price:5500};
DATA.items.sunseal={name:'日蝕護符',type:'armor',slot:'飾品',rarity:'legendary',atk:24,agi:8,crit:5,price:3500};
DATA.sets.starward={name:'星穹',pieces:['astralFocus','astralSigil'],tiers:{2:{int:10,mastery:8}}};
DATA.sets.eclipse={name:'日蝕',pieces:['sunfang','sunseal'],tiers:{2:{agi:10,crit:4}}};
// P32: common style data for combat, gear previews and encyclopedia. Existing six styles unchanged.
DATA.setStyles={iron:['守護','def',.02,.03],crypt:['堅韌','hp',.02,.03],moon:['疾風','speed',.01,.02],frost:['秘法','magic',.02,.03],astral:['元素','mastery',2,3],solar:['狂戰','atk',.02,.03],starward:['星穹共鳴','mastery',4,0],eclipse:['日蝕鋒芒','atk',.03,0]};
// P33: the nine single-piece regional boss items have an initial (convertible) signature affix.
DATA.bossSingleAffix={emberwatchHelm:'vit',mistwalkerBoots:'agi',winterheartPendant:'spi',cryptwardenArmor:'vit',radiantVerdict:'mastery',basaltAegis:'vit',tempestGreaves:'crit',eclipseLens:'mastery',oathguardHelm:'spi'};
DATA.bossAffixLabels={vit:['體力','Vitality'],agi:['敏捷','Agility'],spi:['精神','Spirit'],mastery:['元素精通','Elemental mastery'],crit:['暴擊','Critical']};
DATA.setStyleEnglish={iron:'Iron Guard',crypt:'Crypt Guard',moon:'Moonshadow',frost:'Frostmark',astral:'Astral',solar:'Solar',starward:'Starward',eclipse:'Eclipse'};
DATA.maps.find(m=>m.id==='tower').exclusiveGear=['astralFocus','astralSigil'];
DATA.maps.find(m=>m.id==='desert').exclusiveGear=['sunfang','sunseal'];

// R393: independent endgame drop pool; never included in ordinary pools.
DATA.divineGear=["divineBlade","divineStaff","divineArmor","divineSeal"];
Object.assign(DATA.items,{divineBlade:{name:"神聖裁決之刃",type:"weapon",slot:"武器",rarity:"divine",atk:155,str:12,crit:9,price:7000,bound:true},divineStaff:{name:"神聖星輝法杖",type:"weapon",slot:"武器",rarity:"divine",atk:145,int:16,mastery:12,price:7000,bound:true},divineArmor:{name:"神聖守誓鎧甲",type:"armor",slot:"盔甲",rarity:"divine",def:74,hp:200,price:7000,bound:true},divineSeal:{name:"神聖永恆印記",type:"armor",slot:"飾品",rarity:"divine",atk:35,crit:9,mastery:10,price:7000,bound:true}});
// R394: terminal region; divine items remain outside normal and box pools.
Object.assign(DATA.monsters,{sanctumWatcher:['聖域巡守',120,18000,650,360,'普通','♜',6500,'holy'],sanctumHunter:['星輝獵手',125,26000,820,440,'強力','🏹',8500,'arcane'],sanctumJudge:['裁決使徒',130,38000,1050,550,'精英','⚔',11000,'fire'],sanctumWarden:['永恆守衛',135,52000,1300,700,'精英','🛡',14000,'holy'],divineGuardian:['神聖守護者',145,350000,2200,1100,'首領','☼',45000,'holy']});
Object.assign(DATA.items,{sanctumSword:{name:'聖域誓約劍',type:'weapon',slot:'武器',rarity:'legendary',atk:135,str:9,price:4800},sanctumArmor:{name:'聖域護甲',type:'armor',slot:'盔甲',rarity:'legendary',def:60,hp:180,price:4500},sanctumPendant:{name:'聖域墜飾',type:'armor',slot:'飾品',rarity:'legendary',atk:31,crit:7,price:4500},sanctumShard:{name:'聖域碎晶',type:'material',price:650,desc:'混沌工坊：30 碎晶、5 核心及 30,000 金幣合成元素卷軸。'},sanctumCore:{name:'聖域核心',type:'material',price:1000,desc:'混沌工坊：30 碎晶、5 核心及 30,000 金幣合成元素卷軸。'},divineHelm:{name:'神聖晨星頭盔',type:'armor',slot:'頭盔',rarity:'divine',def:55,hp:100,price:7000,bound:true},divineBoots:{name:'神聖逐光長靴',type:'armor',slot:'鞋子',rarity:'divine',def:48,agi:14,price:7000,bound:true}});
DATA.maps.push({id:'sanctum',name:'神聖領域',level:122,desc:'Lv.120 終局領域，守衛具有強化異常攻擊。',terrain:'tower',monsters:['sanctumWatcher','sanctumHunter','sanctumJudge','sanctumWarden'],boss:'divineGuardian',drops:['sanctumSword','sanctumArmor','sanctumPendant','sanctumShard','sanctumCore'],regionalGear:['sanctumArmor','sanctumPendant']});
DATA.sanctumDivineGear=[...DATA.divineGear,'divineHelm','divineBoots'];

// R458: regional boss equipment uses the same independent roll as the existing sets.
DATA.exclusiveBossGearChance=.05;
const regionalBossEquipment={
 lorencia:['emberwatchHelm',{name:'餘火守望盔',type:'armor',slot:'頭盔',rarity:'legendary',def:42,hp:92,vit:8,price:3500}],
 elfland:['mistwalkerBoots',{name:'霧林巡行靴',type:'armor',slot:'鞋子',rarity:'legendary',def:36,agi:12,vit:4,price:3500}],
 ice:['winterheartPendant',{name:'永凍之心墜飾',type:'armor',slot:'飾品',rarity:'legendary',def:18,hp:125,mp:35,spi:10,price:3500}],
 dungeon:['cryptwardenArmor',{name:'墓誓鎧甲',type:'armor',slot:'盔甲',rarity:'legendary',def:61,hp:145,vit:9,price:4500}],
 sanctum:['radiantVerdict',{name:'聖庭判令',type:'armor',slot:'飾品',rarity:'legendary',atk:33,mastery:8,spi:7,price:4500}]
};
for(const map of DATA.maps){
 const entry=regionalBossEquipment[map.id];
 if(!entry)continue;
 const [id,item]=entry;
 DATA.items[id]=item;
 map.exclusiveGear=[id];
}

// R395: shared divine armor set, compatible with either weapon and all classes.
DATA.sets.divineOath={name:'神聖誓約',pieces:['divineArmor','divineSeal','divineHelm','divineBoots'],tiers:{2:{def:12,hp:80},3:{mastery:6},4:{atk:18,def:12,hp:120}}};

// R439: independent class sets; existing item definitions remain unchanged.
DATA.classRelicGear=[];
for(const [cls,name,stat,bonus] of [
 ['knight','誓盾','str',{defPct:.08,reflect:.03}],
 ['wizard','星焰','int',{magicPct:.09,resistFreeze:.10}],
 ['ranger','逐風','agi',{speedPct:.07,crit:.04}],
 ['cleric','聖光','spi',{magicPct:.05,resistPoison:.15}],
 ['assassin','夜刃','agi',{critDamage:.12,lifesteal:.02}],
 ['summoner','幽契','int',{magicPct:.07,resistBurn:.10}]
]){
 const id='relic_'+cls,pieces=[];
 for(const [suffix,slot,label,def,hp] of [['Helm','頭盔','冠',28,90],['Armor','盔甲','鎧',48,150],['Boots','鞋子','靴',24,80]]){
  const key=id+suffix;pieces.push(key);DATA.classRelicGear.push(key);
  DATA.items[key]={name:name+label,type:'armor',slot,rarity:'legendary',def,hp,[stat]:8,price:2800,desc:'Lv.100 野外區域首領專屬池；職業套裝。'};
 }
 DATA.sets[id]={name:name+'套裝',pieces,tiers:{2:{hp:60},3:{def:12}},classBonus:{classId:cls,tiers:{2:{[Object.keys(bonus)[0]]:bonus[Object.keys(bonus)[0]]/2},3:bonus}}};
}

Object.assign(DATA.items,{tideShard:{name:"魔潮碎晶",type:"material",rarity:"rare",price:0,desc:"無盡魔潮每10波首領掉落（100波起2件，500波起3件）；Lv.100材料提煉使用。"},tideCore:{name:"魔潮核心",type:"material",rarity:"epic",price:0,desc:"無盡魔潮每50波首領掉落（500波起2件），百波首次突破額外獎勵；Lv.100材料提煉使用。"}});

// R448: independent activity-exclusive equipment; never added to general loot pools.
DATA.activityGear={dungeon:['expeditionGuardRing','expeditionScoutPendant'],arena:['arenaValorRing'],castle:['castleWardPendant'],kalima:['kalimaEchoRing'],abyssExpedition:['abyssOathPendant'],endless:['tideResolveRing']};
for(const [id,name,slot,rarity,stats,source] of [
 ['expeditionGuardRing','遠征守衛之戒','戒指','epic',{def:12,vit:5,hp:45},'隨機遠征副本'],
 ['expeditionScoutPendant','遠征斥候墜飾','項鍊','epic',{atk:12,agi:5,crit:3},'隨機遠征副本'],
 ['arenaValorRing','競技勇氣之戒','戒指','epic',{atk:14,str:5},'惡魔廣場'],
 ['castleWardPendant','血城守護墜飾','項鍊','epic',{def:14,hp:60},'血色城堡'],
 ['kalimaEchoRing','卡利瑪回響之戒','戒指','legendary',{int:8,mastery:5,mp:70},'卡利瑪'],
 ['abyssOathPendant','深淵誓約墜飾','項鍊','legendary',{def:22,hp:100,mastery:6},'深淵遠征'],
 ['tideResolveRing','魔潮堅毅之戒','戒指','legendary',{vit:8,def:18,hp:80},'無盡魔潮']
]) DATA.items[id]={name,type:'armor',slot:'飾品',rarity,...stats,price:1200,desc:source+'專屬掉落'};

// Optional combat techniques inherit the base class after promotion.
DATA.skillBranches = {
 knight:[['bulwarkCut',20],['cinderRiposte',35]],
 wizard:[['glacialLance',20],['manaEmber',35]],
 ranger:[['pinningArrow',20],['horizonShot',35]],
 cleric:[['vigilLight',20],['dawnBrand',35]],
 assassin:[['severTendon',20],['veilStrike',35]],
 summoner:[['hollowChain',20],['emberPact',35]]
};
Object.assign(DATA.skills,{
 bulwarkCut:{name:'磐盾破陣',icon:'⛨',cost:11,cd:10,power:1.35,guard:2,desc:'攻擊並減傷 2 回合，適合高承傷狩獵。'},
 cinderRiposte:{name:'灰鋒反擊',icon:'⚔',cost:12,cd:7,power:2.15,desperate:true,desc:'生命不高於 30% 時，傷害 ×1.5。'},
 glacialLance:{name:'冰棘穿刺',icon:'❄',cost:13,cd:9,power:1.85,element:'ice',stagger:true,desc:'冰屬性攻擊，命中後震懾 1 回合。'},
 manaEmber:{name:'伏火印',icon:'✧',cost:8,cd:6,power:1.3,element:'fire',dot:3,desc:'低耗魔火屬性攻擊，附加 3 回合持續傷害。'},
 pinningArrow:{name:'鎖足箭',icon:'➶',cost:11,cd:10,power:1.6,stagger:true,desc:'命中後震懾 1 回合，打斷敵人當回合行動。'},
 horizonShot:{name:'逐日狙擊',icon:'➶',cost:14,cd:8,power:2.1,execute:true,desc:'目標生命不高於 30% 時，傷害 ×1.5。'},
 vigilLight:{name:'守夜聖光',icon:'✚',cost:14,cd:11,heal:.16,guard:2,desc:'少量治療並減傷 2 回合，適合高承傷狩獵。'},
 dawnBrand:{name:'破曉聖印',icon:'✚',cost:9,cd:6,power:1.55,element:'holy',dot:3,desc:'神聖攻擊，附加 3 回合持續傷害。'},
 severTendon:{name:'斷筋刃',icon:'♢',cost:11,cd:8,power:1.55,stagger:true,desc:'命中後震懾 1 回合，打斷敵人當回合行動。'},
 veilStrike:{name:'血幕飛刃',icon:'♢',cost:12,cd:7,power:1.75,leech:.22,desc:'將 22% 的傷害轉為生命，適合長時間狩獵。'},
 hollowChain:{name:'空魂鎖',icon:'☽',cost:12,cd:9,power:1.65,element:'arcane',stagger:true,desc:'秘能攻擊，命中後震懾 1 回合。'},
 emberPact:{name:'餘火密契',icon:'☽',cost:10,cd:7,power:1.6,element:'fire',leech:.25,desc:'火屬性攻擊，將 25% 的傷害轉為生命。'}
});

// R565: four field regions bridge the desert and the final Sanctum.
DATA.regionEnglish={
 lorencia:['Lorencia','A frontier guarded by embers and ancient oaths.'],
 elfland:['Elven Forest','Woodland predators and awakened guardians roam the forest.'],
 ice:['Frozen Reach','Ice and wind conceal the trail of the glacier wyrm.'],
 dungeon:['Forgotten Crypt','Descend among cursed guardians and restless spirits.'],
 tower:['Lost Tower','Astral constructs guard the upper reaches.'],
 desert:['Death Desert','Sandstorms sweep the ruins beneath the dunes.'],
 sanctum:['Divine Sanctum','The final hunting region. Its guardians wield disabling attacks.'],
 basaltMarch:['Basalt March','Break through a sentry line that weakens armor.'],
 stormCauseway:['Storm Causeway','Cross a storm front where enemies drain momentum.'],
 duskObservatory:['Dusk Observatory','Prepare elemental defenses against astral and shadow attacks.'],
 oathGate:['Oathgate','Survive the wardens’ freezing attacks before entering the Sanctum.']
};
DATA.monsterEnglish={
 basaltGuard:'Basalt Sentry',emberRam:'Ember Ram',forgeBrute:'Forge Brute',basaltMarshal:'Basalt Marshal',
 galeStalker:'Gale Stalker',stormHerald:'Storm Herald',thunderIdol:'Thunder Idol',tempestKnight:'Tempest Knight',
 duskScribe:'Dusk Scribe',voidHound:'Void Hound',starMirror:'Astral Mirror',eclipseOracle:'Eclipse Oracle',
 oathSentry:'Oath Sentry',frostVotary:'Frost Votary',lumenWarden:'Lumen Warden',gateArbiter:'Gate Arbiter',
 sanctumWatcher:'Sanctum Watcher',sanctumHunter:'Starlight Hunter',sanctumJudge:'Judgment Apostle',
 sanctumWarden:'Eternal Warden',divineGuardian:'Divine Guardian',
 ancientGuardian:'Ancient Guardian',elderTreant:'Elder Treant',glacierWyrm:'Glacier Wyrm',cryptLord:'Crypt Lord',
 astralSentinel:'Astral Sentinel',sandColossus:'Sand Colossus'
};
DATA.itemEnglish={emberwatchHelm:'Emberwatch Helm',mistwalkerBoots:'Mistwalker Boots',winterheartPendant:'Winterheart Pendant',cryptwardenArmor:'Cryptwarden Armor',basaltAegis:'Basalt Aegis',tempestGreaves:'Tempest Greaves',eclipseLens:'Eclipse Lens',oathguardHelm:'Oathguard Helm'};
Object.assign(DATA.monsters,{
 basaltGuard:['玄岩哨兵',60,3000,137,96,'普通','♜',2050,'earth'],
 emberRam:['餘火角獸',63,3800,155,110,'強力','♈',2580,'fire'],
 forgeBrute:['熔鑄巨卒',67,4650,175,128,'精英','⚒',3220,'fire'],
 basaltMarshal:['玄岩統領',72,32000,335,205,'首領','♜',21300,'earth'],
 galeStalker:['疾風巡獵者',78,4650,181,127,'普通','➶',2760,null],
 stormHerald:['風暴傳令者',81,5500,206,149,'強力','ϟ',3380,'arcane'],
 thunderIdol:['雷鳴石像',85,6750,232,174,'精英','♟',4130,'earth'],
 tempestKnight:['雷脊騎士',90,49000,450,265,'首領','ϟ',25300,'arcane'],
 duskScribe:['暮星書吏',94,6850,239,172,'普通','✧',3520,'arcane'],
 voidHound:['虛空獵犬',97,8250,274,202,'強力','♢',4480,'dark'],
 starMirror:['星鏡衛士',101,10100,312,234,'精英','◈',5470,'arcane'],
 eclipseOracle:['蝕星先知',106,75000,610,355,'首領','◈',31500,'dark'],
 oathSentry:['誓門哨衛',108,10600,324,230,'普通','♜',4920,'holy'],
 frostVotary:['霜誓信徒',112,12600,365,263,'強力','❄',5810,'ice'],
 lumenWarden:['逐光鎮守者',116,15100,420,306,'精英','⛨',6750,'holy'],
 gateArbiter:['誓門仲裁者',121,115000,795,495,'首領','⛨',38100,'ice'],
 sanctumWatcher:['聖域巡守',122,15700,440,310,'普通','♜',5650,'holy'],
 sanctumHunter:['星輝獵手',125,19000,490,355,'強力','🏹',6900,'arcane'],
 sanctumJudge:['裁決使徒',129,22800,560,410,'精英','⚔',8500,'fire'],
 sanctumWarden:['永恆守衛',132,27100,635,475,'精英','🛡',10500,'holy'],
 divineGuardian:['神聖守護者',140,166000,995,625,'首領','☼',45000,'holy']
});
Object.assign(DATA.items,{
 basaltAegis:{name:'玄岩護陣鎧',type:'armor',slot:'盔甲',rarity:'legendary',def:58,hp:160,vit:10,price:4400},
 tempestGreaves:{name:'疾雷長靴',type:'armor',slot:'鞋子',rarity:'legendary',def:40,agi:14,crit:3,price:4400},
 eclipseLens:{name:'蝕星透鏡',type:'armor',slot:'飾品',rarity:'legendary',def:20,int:8,mastery:10,price:4500},
 oathguardHelm:{name:'守誓者戰盔',type:'armor',slot:'頭盔',rarity:'legendary',def:48,hp:130,mp:45,spi:10,price:4600}
});
const sanctumRegion=DATA.maps.find(map=>map.id==='sanctum');
sanctumRegion.desc='最終狩獵區域。守衛擅長破甲、燃燒和凍結。';
DATA.maps.splice(DATA.maps.indexOf(sanctumRegion),0,
 {id:'basaltMarch',name:'玄岩邊境',level:60,questRank:6,terrain:'desert',desc:'破甲哨兵與火屬性的巨卒守在熔岩隘口。',monsters:['basaltGuard','emberRam','forgeBrute'],boss:'basaltMarshal',drops:['sunCrescent','solarArmor','solarPendant','sunstone','desertRelic'],regionalGear:['solarArmor','solarPendant'],exclusiveGear:['basaltAegis']},
 {id:'stormCauseway',name:'雷脊古道',level:78,questRank:7,terrain:'tower',desc:'狹窄古道上，風暴與突襲使長時間狩獵更考驗續航。',monsters:['galeStalker','stormHerald','thunderIdol'],boss:'tempestKnight',drops:['starSpear','astralArmor','astralPendant','voidEssence','celestialRune'],regionalGear:['astralArmor','astralPendant'],exclusiveGear:['tempestGreaves']},
 {id:'duskObservatory',name:'暮星觀測臺',level:94,questRank:8,terrain:'tower',desc:'星鏡映出陰影，元素抗性與破防能左右戰局。',monsters:['duskScribe','voidHound','starMirror'],boss:'eclipseOracle',drops:['starSpear','astralArmor','astralPendant','soulShard','celestialRune'],regionalGear:['astralArmor','astralPendant'],exclusiveGear:['eclipseLens']},
 {id:'oathGate',name:'守誓之門',level:108,questRank:9,terrain:'ice',desc:'霜與聖光封住最後一道山口，這裡可先收集聖域碎晶。',monsters:['oathSentry','frostVotary','lumenWarden'],boss:'gateArbiter',drops:['sanctumSword','sanctumArmor','sanctumPendant','celestialRune','sanctumShard'],regionalGear:['sanctumArmor','sanctumPendant'],exclusiveGear:['oathguardHelm']}
);
sanctumRegion.questRank=6;

Object.assign(DATA.monsterEnglish,{
 slime:'Marsh Slime',goblin:'Wild Goblin',wolf:'Ashfang Wolf',orc:'Wasteland Orc',ashKnight:'Ash Knight',
 thornSprite:'Thorn Sprite',mushroom:'Mistcap',forestStalker:'Forest Stalker',venomDryad:'Venom Dryad',
 frostBat:'Frostwing Bat',iceWolf:'Tundra Wolf',snowGhoul:'Snowbound Ghoul',frostKnight:'Frozen Knight',
 boneSoldier:'Crypt Skeleton',cryptMage:'Crypt Mage',plagueHound:'Plague Hound',abyssGuard:'Abyssal Guard',
 chaosImp:'Chaos Imp',voidArcher:'Void Archer',fallenAngel:'Fallen Angel',towerWarden:'Tower Warden',
 sandCrawler:'Sand Crawler',scorpion:'Red Sand Scorpion',duneReaver:'Dune Reaver',sunCultist:'Sun Cultist'
});
Object.assign(DATA.itemEnglish,{
 sunCrescent:'Sun Crescent',solarArmor:'Solar Armor',solarPendant:'Solar Pendant',sunstone:'Sunstone',desertRelic:'Desert Relic',
 starSpear:'Star Spear',astralArmor:'Astral Armor',astralPendant:'Astral Pendant',voidEssence:'Void Essence',
 celestialRune:'Celestial Rune',soulShard:'Soul Shard',sanctumSword:'Sanctum Oathblade',sanctumArmor:'Sanctum Armor',
 sanctumPendant:'Sanctum Pendant',sanctumShard:'Sanctum Shard',sanctumCore:'Sanctum Core',radiantVerdict:'Radiant Verdict'
});
DATA.skillEnglish={
 bulwarkCut:['Bulwark Cleave','Strike and reduce incoming damage for two turns.'],
 cinderRiposte:['Cinder Riposte','Deals ×1.5 damage at or below 30% health.'],
 glacialLance:['Glacial Lance','Ice damage. Staggers the target for one turn on hit.'],
 manaEmber:['Ember Sigil','Low-cost fire damage and three turns of damage over time.'],
 pinningArrow:['Pinning Arrow','Staggers the target for one turn on hit.'],
 horizonShot:['Horizon Shot','Deals ×1.5 damage to targets at or below 30% health.'],
 vigilLight:['Vigil Light','Heals and reduces incoming damage for two turns.'],
 dawnBrand:['Dawn Brand','Holy damage and three turns of damage over time.'],
 severTendon:['Sever Tendon','Staggers the target for one turn on hit.'],
 veilStrike:['Bloodveil Blade','Restores health equal to 22% of damage dealt.'],
 hollowChain:['Hollow Chain','Arcane damage. Staggers the target for one turn on hit.'],
 emberPact:['Ember Pact','Fire damage. Restores health equal to 25% of damage dealt.']
};

Object.assign(DATA.itemEnglish,{moonHerb:'Moon Herb',livingBark:'Living Bark',ironOre:'Iron Ore',iceCrystal:'Ice Crystal',frozenCore:'Frozen Core',ancientSeal:'Ancient Seal',bossEmber:'Boss Ember',tideShard:'Tide Shard',tideCore:'Tide Core',blessingJewel:'Blessing Jewel',soulJewel:'Soul Jewel',lifeJewel:'Life Jewel',elementScroll:'Element Scroll',trialSeal:'Trial Seal',kalimaSeal:'Kalima Seal',chaosCrystal:'Chaos Crystal',goldenBox:'Golden Box'});

// R582 ecology: region-specific field samples and room-only seals.
DATA.ecologyField={lorencia:['勇者鐵印','Valor Iron Mark','ironOre'],elfland:['森靈芽核','Sylvan Seed Core','moonHerb'],ice:['永凍晶印','Permafrost Mark','iceCrystal'],dungeon:['冥界魂核','Underworld Soul Core','soulShard'],tower:['星塔符印','Astral Tower Mark','celestialRune'],desert:['烈陽砂核','Solar Sand Core','sunstone'],sanctum:['神聖光核','Sanctum Light Core','sanctumShard'],basaltMarch:['玄岩礦核','Basalt Ore Core','blessingJewel'],stormCauseway:['雷脊導晶','Storm Conductor','soulJewel'],duskObservatory:['暮星鏡砂','Dusk Mirror Sand','elementScroll'],oathGate:['守誓霜晶','Oath Frost Crystal','lifeJewel']};
DATA.ecologyRoom={};
for(const map of DATA.maps){
 const id='roomSeal_'+map.id;
 DATA.ecologyRoom[map.id]=id;
 DATA.items[id]={name:map.name+'首領印記',type:'material',rarity:'rare',price:1};
 DATA.itemEnglish[id]=((DATA.regionEnglish[map.id]&&DATA.regionEnglish[map.id][0])||map.id)+' Boss Seal';
}
for(const [region,[name,en]] of Object.entries(DATA.ecologyField)){
 const id='fieldSample_'+region;
 DATA.items[id]={name,type:'material',rarity:'uncommon',price:1};DATA.itemEnglish[id]=en;
}

// Exclusive activity materials, separate from gear loot pools.
DATA.ecologyActivity={world:['界域魂印','World Soul Seal','atk'],endless:['魔潮深核','Tide Depth Core','def'],abyssExpedition:['遠征深印','Expedition Deep Seal','hp'],dungeon:['地城秘印','Dungeon Secret Seal','def'],kalima:['卡利瑪古印','Kalima Ancient Seal','atk'],arena:['競技戰印','Arena War Seal','atk'],castle:['血城守印','Castle Guard Seal','hp']};
for(const [key,[name,en]] of Object.entries(DATA.ecologyActivity)){const id='activitySeal_'+key;DATA.items[id]={name,type:'material',rarity:'rare',price:1};DATA.itemEnglish[id]=en;}
