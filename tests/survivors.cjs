const assert=require('assert'),{create,step,choose,gain}=require('../js/survivors.js');
let s=create();for(let i=0;i<1000;i++)step(s,1,1,.05,()=>.5);assert(s.x<=630&&s.y<=350&&s.enemies.length<=60);console.log('PASS bounds and enemy cap');
s=create();s.enemies=[{x:330,y:180,hp:1}];s.spawn=10;step(s,0,0,.05,()=>.5);assert.equal(s.kills,1);console.log('PASS automatic attack');
s=create();s.time=89.99;step(s,0,0,.05,()=>.5);assert(s.ended);let t=s.time;step(s,1,0,.05,()=>.5);assert.equal(s.time,t);console.log('PASS end condition');

s=create();for(let i=0;i<5;i++)gain(s,()=>.5);assert.equal(s.level,2);assert.equal(new Set(s.choices).size,3);let before=s.time;step(s,1,0,.05,()=>.5);assert.equal(s.time,before);console.log('PASS level and choice pause');
assert(!choose(s,'invalid'));s.choices=['power','life','armor'];assert(choose(s,'power'));assert.equal(s.damage,2);assert(!choose(s,'power'));console.log('PASS choice applied once');
s=create();s=create('mage');s.hp=50;s.choices=['life'];assert(choose(s,'life'));assert.equal(s.maxHp,100);assert.equal(s.hp,80);assert.equal(create().maxHp,130);console.log('PASS health and reset isolation');
s=create();s.choices=['power'];choose(s,'power');s.enemies=[{x:330,y:180,hp:2}];s.spawn=10;step(s,0,0,.05,()=>.5);assert.equal(s.kills,1);console.log('PASS upgrade affects combat');

for(const [role,expected] of [['knight',3],['mage',2],['archer',2]]){s=create(role);s.spawn=10;s.enemies=[{x:330,y:180,hp:1},{x:350,y:180,hp:1},{x:410,y:180,hp:1}];step(s,0,0,.05,()=>.5);assert.equal(s.kills,expected);console.log('PASS role attack '+role);}
const {enemy}=require('../js/survivors.js');
assert(enemy('runner',0,0,30).speed>enemy('normal',0,0,30).speed);assert(enemy('guard',0,0,30).hp>enemy('normal',0,0,30).hp);console.log('PASS enemy differentiation');
s=create();s.time=29.99;s.spawn=10;step(s,0,0,.05,()=>.5);assert.equal(s.eliteWave,1);assert.equal(s.enemies.filter(e=>e.kind==='elite').length,1);step(s,0,0,.05,()=>.5);assert.equal(s.eliteWave,1);console.log('PASS elite wave once');
s=create();s.spawn=10;s.shot=10;s.enemies=[enemy('elite',320,180,30)];let hp=s.hp;step(s,0,0,.05,()=>.5);assert(Math.abs(hp-s.hp-24*.9*.05)<.00001);console.log('PASS elite contact damage');
s=create();s.spawn=10;s.damage=100;s.enemies=[enemy('elite',330,180,30)];step(s,0,0,.05,()=>.5);assert.equal(s.eliteKills,1);console.log('PASS elite kill count');
function evolve(s){for(let id of ['power','power','range']){s.choices=[id];assert(choose(s,id));}return s;}
s=create();s.choices=['power'];choose(s,'power');assert(!s.evolved);s.choices=['range'];choose(s,'range');assert(!s.evolved);s.choices=['power'];choose(s,'power');assert(s.evolved);assert(!create().evolved);console.log('PASS evolution threshold and reset');
for(let role of ['knight','mage','archer']){s=evolve(create(role));s.spawn=10;s.enemies=role==='knight'?[{x:330,y:180,hp:5}]:role==='mage'?[{x:330,y:180,hp:3},{x:400,y:180,hp:3}]:[330,340,350,360].map(x=>({x,y:180,hp:3}));step(s,0,0,.05,()=>.5);assert.equal(s.kills,role==='knight'?1:role==='mage'?2:4);assert.equal(s.flash.length,s.kills);console.log('PASS evolved attack '+role);}
s=create();s.spawn=10;s.shot=10;s.flash=[{x:0,y:0,life:.01}];step(s,0,0,.05,()=>.5);assert.equal(s.flash.length,0);console.log('PASS hit feedback expires');

s=create();s.time=69.99;s.eliteWave=2;s.spawn=10;step(s,0,0,.05,()=>.5);assert(s.bossSpawned);assert.equal(s.enemies.filter(e=>e.kind==='boss').length,1);step(s,0,0,.05,()=>.5);assert.equal(s.enemies.filter(e=>e.kind==='boss').length,1);console.log('PASS boss spawns once');
s=create();s.spawn=10;s.damage=100;s.enemies=[enemy('boss',330,180,70)];step(s,0,0,.05,()=>.5);assert.equal(s.bossKills,1);assert.equal(s.eliteKills,0);assert.equal(create().bossKills,0);console.log('PASS boss kill and reset');
assert(enemy('boss',0,0,70).hp>enemy('elite',0,0,70).hp);console.log('PASS boss strength');

const {bossAttack}=require('../js/survivors.js');
s=create();s.enemies=[enemy('boss',0,0,70)];s.bossCooldown=0;bossAttack(s,.05);assert.equal(s.bossCast.x,320);assert.equal(s.hp,130);console.log('PASS boss warning locks position');
s.bossCast.left=.01;bossAttack(s,.05);assert(Math.abs(s.hp-(130-28*.9))<.0001);assert.equal(s.bossCast,null);console.log('PASS boss area damage once');
s=create();s.enemies=[enemy('boss',0,0,70)];s.bossCooldown=0;bossAttack(s,.05);s.x+=100;s.bossCast.left=.01;bossAttack(s,.05);assert.equal(s.hp,130);console.log('PASS dodge boss area');
s.bossCooldown=0;bossAttack(s,.05);s.enemies=[];bossAttack(s,.05);assert.equal(s.bossCast,null);assert.equal(create().bossCast,null);console.log('PASS boss death cancels warning');
const {readRecords,recordRun,RECORD_KEY}=require('../js/survivors.js');
let mem=new Map(),storage={getItem:k=>mem.has(k)?mem.get(k):null,setItem:(k,v)=>mem.set(k,v)};
s=create();assert(!recordRun(storage,s));s.ended=true;s.time=90;s.kills=20;assert(recordRun(storage,s));assert(!recordRun(storage,s));assert.equal(readRecords(storage).knight.wins,1);console.log('PASS completed run recorded once');
s=create();s.ended=true;s.hp=0;s.time=30;s.kills=5;recordRun(storage,s);assert.equal(readRecords(storage).knight.kills,20);assert.equal(readRecords(storage).knight.runs,2);assert.equal(readRecords(storage).knight.wins,1);console.log('PASS weaker run preserves best');
s=create('mage');s.ended=true;s.hp=0;recordRun(storage,s);assert.equal(readRecords(storage).mage.runs,1);assert.equal(mem.size,1);console.log('PASS separate role and storage key');
mem.set(RECORD_KEY,'bad');s=create();s.ended=true;assert.throws(()=>recordRun(storage,s));assert.equal(mem.get(RECORD_KEY),'bad');console.log('PASS corrupt records preserved');

s=create();s.time=89.99;step(s,0,0,.05,()=>.5);assert.equal(s.time,90);console.log('PASS exact duration cap');
s=create();s.time=70;s.spawn=0;s.eliteWave=2;s.enemies=Array.from({length:59},()=>enemy('normal',0,0,70));step(s,0,0,.05,()=>.5);assert(s.bossSpawned);assert.equal(s.enemies.length,60);console.log('PASS reserved boss slot');
s=create();s.xp=4;s.spawn=10;s.enemies=[{x:321,y:180,hp:1},{x:320,y:180,hp:99,contact:100}];step(s,0,0,.05,()=>.5);assert(s.choices.length);assert.equal(s.hp,130);console.log('PASS immediate upgrade pause');
const {backupRecords,mergeRecords}=require('../js/survivors.js');
mem.clear();s=create();s.ended=true;s.time=90;s.kills=25;recordRun(storage,s);let b=backupRecords(storage);mem.clear();mergeRecords(storage,b);assert.equal(readRecords(storage).knight.kills,25);console.log('PASS backup restores fresh storage');
mergeRecords(storage,b);assert.equal(readRecords(storage).knight.runs,1);console.log('PASS repeated backup does not inflate runs');
s=create();s.ended=true;s.time=90;s.kills=50;recordRun(storage,s);mergeRecords(storage,b);assert.equal(readRecords(storage).knight.kills,50);assert.equal(readRecords(storage).knight.runs,2);console.log('PASS older backup preserves newer best');
let backupBefore=mem.get(RECORD_KEY);assert.throws(()=>mergeRecords(storage,{format:b.format,version:1,records:{mage:{runs:0}}}));assert.equal(mem.get(RECORD_KEY),backupBefore);console.log('PASS invalid backup preserves records');
const {spawnEnemy}=require('../js/survivors.js');
s=create('knight','hell');let e=spawnEnemy(s,'normal',0,0);assert.equal(e.hp,4);assert.equal(e.speed,1.3);assert.equal(e.contact,13.6);console.log('PASS hell enemy scaling');
s=create('mage','hard');s.ended=true;s.time=90;mem.clear();recordRun(storage,s);assert.equal(readRecords(storage)['mage-hard'].wins,1);assert.equal(readRecords(storage).mage,undefined);console.log('PASS difficulty records isolated');
let db=backupRecords(storage);mem.clear();mergeRecords(storage,db);assert.equal(readRecords(storage)['mage-hard'].runs,1);console.log('PASS difficulty backup');
assert.equal(create('knight','__proto__').difficulty,'normal');console.log('PASS invalid difficulty fallback');
function picks(s,ids){for(let id of ids){s.choices=[id];assert(choose(s,id));}return s;}
s=picks(create(),['haste','haste']);assert(!s.swift);picks(s,['speed']);assert(s.swift);s.spawn=10;s.enemies=[{x:330,y:180,hp:99}];step(s,0,0,.05,()=>.5);assert(Math.abs(s.shot-s.interval*.8)<1e-9);console.log('PASS swift evolution affects attack interval');
s=picks(create(),['life','life','armor']);assert(s.ward);s.hp=50;s.spawn=10;s.enemies=[{x:330,y:180,hp:1}];step(s,0,0,.05,()=>.5);assert.equal(s.hp,52);console.log('PASS ward evolution heals on kill');
s=picks(create(),['life','life','armor','haste','haste','speed','power','power','range']);assert(s.ward&&s.swift&&s.evolved);s.hp=s.maxHp-1;s.spawn=10;s.enemies=[{x:330,y:180,hp:1}];step(s,0,0,.05,()=>.5);assert.equal(s.hp,s.maxHp);assert(!create().ward&&!create().swift);console.log('PASS evolutions coexist and reset, healing capped');
s=create();s.armor=.7;s.interval=.08;s.xp=4;gain(s,()=>.99);assert.equal(s.choices.length,3);assert(!s.choices.includes('armor')&&!s.choices.includes('haste'));console.log('PASS capped upgrades excluded');
s.choices=['armor'];assert(!choose(s,'armor'));console.log('PASS capped upgrade rejected');
s=create();s.spawn=100;s.interval=.08;s.swift=true;s.enemies=[{x:330,y:180,hp:9999}];for(let i=0;i<20;i++)step(s,0,0,.05,()=>.5);assert(9999-s.enemies[0].hp>=15);console.log('PASS attack timing retains fractional remainder');

const {healthRatio}=require('../js/survivors.js');
for(let difficulty of ['normal','hard','hell']){let e=spawnEnemy(create('knight',difficulty),'boss',0,0);assert.equal(e.maxHp,e.hp);assert.equal(healthRatio(e),1);e.hp/=2;assert.equal(healthRatio(e),.5);e.hp=-1;assert.equal(healthRatio(e),0);e.hp=e.maxHp*2;assert.equal(healthRatio(e),1);}console.log('PASS scaled boss health ratio and bounds');

s=create();s.spawn=100;s.xp=4;s.enemies=Array.from({length:10},()=>({x:330,y:180,hp:1}));step(s,0,0,.05,()=>.5);assert.equal(s.kills,10);assert.equal(s.xp,9);assert.equal(s.level,2);assert(s.choices.length);assert(choose(s,s.choices[0],()=>.5));assert.equal(s.level,3);assert.equal(s.xp,1);assert(s.choices.length);assert(choose(s,s.choices[0],()=>.5));assert.equal(s.choices.length,0);console.log('PASS R67 full area attack and queued upgrades');
const {movementVector}=require('../js/survivors.js');assert.deepEqual(movementVector(.5,0),[.5,0]);assert(Math.abs(Math.hypot(...movementVector(1,1))-1)<1e-9);console.log('PASS R67 movement normalization');
s=create();s.speed=295;s.range=735;s.choices=['speed'];assert(choose(s,'speed'));assert.equal(s.speed,300);s.choices=['range'];assert(choose(s,'range'));assert.equal(s.range,740);s.armor=.7;s.interval=.08;s.xp=4;gain(s,()=>.5);assert.deepEqual(new Set(s.choices),new Set(['power','life']));console.log('PASS R68 capped movement and range, short choice pool');
s=create();s.spawn=100;s.xp=4;s.bossCast={x:320,y:180,radius:65,left:1};s.enemies=[{kind:'boss',x:330,y:180,hp:1}];step(s,0,0,.05,()=>.5);assert(s.choices.length);assert.equal(s.bossCast,null);console.log('PASS R68 boss warning cleared before upgrade pause');
s=create();s.time=89.99;s.spawn=100;s.xp=4;s.enemies=[{x:330,y:180,hp:1}];step(s,0,0,.05,()=>.5);assert(s.ended);assert.equal(s.choices.length,0);assert.equal(s.kills,1);console.log('PASS R68 final attack settles without stale choices');

{
const {casterAttack}=require('../js/survivors.js');
s=create('knight','hell');let caster=spawnEnemy(s,'caster',400,180);caster.cooldown=0;assert(casterAttack(s,caster,.05));assert(caster.cast);let hp=s.hp;casterAttack(s,caster,1);assert(Math.abs(s.hp-(hp-12*1.7*.9))<1e-8);assert(!caster.cast);console.log('PASS R72 caster warning and scaled damage');
s=create();caster=spawnEnemy(s,'caster',400,180);caster.cooldown=0;casterAttack(s,caster,.05);hp=s.hp;s.y+=50;casterAttack(s,caster,1);assert.equal(s.hp,hp);console.log('PASS R72 caster warning can be dodged');
s=create();s.time=40;s.spawn=0;step(s,0,0,.05,()=>.9);assert(s.enemies.some(e=>e.kind==='caster'));console.log('PASS R72 caster spawn after 40 seconds');
}
{
const {monsterKind,recordKey}=require('../js/survivors.js');
assert.equal(monsterKind(30,.6,'forest'),'runner');assert.equal(monsterKind(30,.4,'ruins'),'guard');assert.equal(monsterKind(45,.6,'altar'),'caster');assert.equal(monsterKind(39,.9,'altar'),'normal');assert.equal(monsterKind(45,.6,'waste'),'normal');console.log('PASS R73 arena spawn profiles');
assert.equal(recordKey(create('mage','hard','waste')),'mage-hard');assert.equal(recordKey(create('mage','hard','forest')),'mage-hard@forest');assert.equal(create('mage','hard','invalid').arena,'waste');console.log('PASS R73 legacy and independent arena keys');
let data=new Map(),storage={getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,v)};for(let arena of ['waste','forest','ruins','altar']){let run=create('mage','hard',arena);run.ended=true;run.time=90;assert(recordRun(storage,run));}assert.equal(Object.keys(readRecords(storage)).length,4);assert.equal(Object.keys(backupRecords(storage).records).length,4);console.log('PASS R73 independent arena records and backup');
}
{
 const {choiceHotkey}=require('../js/survivors.js');let s=create();s.choices=['power','life','armor'];
 for(let i=1;i<=3;i++)assert.equal(choiceHotkey(s,{key:String(i),target:{tagName:'BUTTON'}},true),s.choices[i-1]);
 assert.equal(choiceHotkey(s,{key:'2'},false),null);assert.equal(choiceHotkey(s,{key:'2',repeat:true},true),null);assert.equal(choiceHotkey(s,{key:'2',ctrlKey:true},true),null);assert.equal(choiceHotkey(s,{key:'2',target:{tagName:'SELECT'}},true),null);assert.equal(choiceHotkey(s,{key:'4'},true),null);s.choices=['life'];assert.equal(choiceHotkey(s,{key:'3'},true),null);s.ended=true;assert.equal(choiceHotkey(s,{key:'1'},true),null);console.log('PASS R116 choice hotkey guards and mapping');
}

{const {movementInput}=require('../js/survivors.js');let k=movementInput();k.press('key:KeyW','up');k.press('key:ArrowUp','up');k.release('key:KeyW');assert(k.active('up'));k.press('pointer:1','up');k.release('key:ArrowUp');assert(k.active('up'));k.press('pointer:2','left');k.release('pointer:1');assert(!k.active('up'));assert(k.active('left'));k.clear();assert(!k.active('left'));console.log('PASS R117 independent movement sources');}
{const {advanceFrame}=require('../js/survivors.js');let a=create(),b=create();a.spawn=b.spawn=100;advanceFrame(a,1,0,.2,()=>.5);for(let i=0;i<4;i++)step(b,1,0,.05,()=>.5);assert(Math.abs(a.time-b.time)<1e-9);assert(Math.abs(a.x-b.x)<1e-9);console.log('PASS R118 low frame rate simulation');advanceFrame(a,0,0,10,()=>.5);assert(Math.abs(a.time-.45)<1e-9);console.log('PASS R118 bounded catch-up');a.choices=['power'];advanceFrame(a,1,0,.2,()=>.5);assert(Math.abs(a.time-.45)<1e-9);a.choices=[];a.time=89.99;advanceFrame(a,0,0,.2,()=>.5);assert(a.ended);assert.equal(a.time,90);console.log('PASS R118 upgrade and end stop substeps');}
{const {readRecords,mergeRecords,recordRun,RECORD_KEY}=require('../js/survivors.js');let raw=JSON.stringify({knight:{runs:1,wins:1,kills:3,seconds:90,level:2,bossKills:0,extra:'legacy'}});let storage={getItem:()=>raw,setItem:(k,v)=>{raw=v;}};let clean=readRecords(storage);assert(!('extra' in clean.knight));assert(JSON.parse(raw).knight.extra);console.log('PASS R119 read sanitizes without rewriting');mergeRecords(storage,{format:'ember-survivors-records',version:1,records:{knight:{runs:2,wins:1,kills:5,seconds:90,level:3,bossKills:0}}});assert.equal(JSON.parse(raw).knight.kills,5);assert(!('extra' in JSON.parse(raw).knight));console.log('PASS R119 legacy extra field cannot corrupt merge');let v=JSON.parse(raw);v.knight.runs=Number.MAX_SAFE_INTEGER;raw=JSON.stringify(v);let before=raw,run=create();run.ended=true;run.time=90;assert.throws(()=>recordRun(storage,run));assert.equal(raw,before);assert(!run.recorded);console.log('PASS R119 counter overflow preserves records');}

{const {movementKey,movementInput}=require('../js/survivors.js');let map={w:'up',ArrowLeft:'left'};assert.equal(movementKey({key:'W'},map),'up');assert.equal(movementKey({key:'ArrowLeft'},map),'left');assert.equal(movementKey({key:'constructor'},map),null);assert.equal(movementKey({key:'__proto__'},map),null);console.log('PASS R120 own movement keys only');assert.equal(movementKey({key:'w',isComposing:true},map),null);assert.equal(movementKey({key:'w',target:{tagName:'INPUT'}},map),null);assert.equal(movementKey({key:'w',ctrlKey:true},map),null);console.log('PASS R120 movement input guards');let k=movementInput();k.press('__proto__','up');assert(k.active('up'));k.release('__proto__');assert(!k.active('up'));console.log('PASS R120 safe source dictionary');}
