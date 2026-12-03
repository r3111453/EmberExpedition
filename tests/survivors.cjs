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
mem.set(RECORD_KEY,'bad');s=create();s.ended=true;s.hp=0;assert.throws(()=>recordRun(storage,s));assert.equal(mem.get(RECORD_KEY),'bad');console.log('PASS corrupt records preserved');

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

{let s=create();let before=JSON.stringify(s);for(let dt of [0,-1,NaN,Infinity])step(s,0,0,dt,()=>.5);assert.equal(JSON.stringify(s),before);console.log('PASS R121 invalid or zero time has no side effects');s.spawn=100;step(s,NaN,1,.05,()=>.5);assert.equal(s.x,320);assert(s.y>180);console.log('PASS R121 invalid movement axis isolated');s=create();s.spawn=.01;step(s,0,0,.05,()=>.5);assert(Math.abs(s.spawn-(1-.05/100-.04))<1e-9);console.log('PASS R121 spawn timer preserves remainder');}

{for(let role of ['knight','mage','archer']){let s=create(role);s.spawn=100;let e=spawnEnemy(s,'normal',s.x+s.range,s.y);s.enemies=[e];let hp=e.hp;step(s,0,0,.05,()=>.5);assert.equal(e.hp,hp-1);}console.log('PASS R122 inclusive attack boundary for all roles');}
{let s=create('archer');s.spawn=100;let e=spawnEnemy(s,'normal',s.x+s.range+.01,s.y);s.enemies=[e];let hp=e.hp;step(s,0,0,.05,()=>.5);assert.equal(e.hp,hp);console.log('PASS R122 outside range remains protected');}
{const {movementVector}=require('../js/survivors.js');let v=movementVector(Number.MAX_VALUE,Number.MAX_VALUE);assert(Math.abs(Math.hypot(...v)-1)<1e-9);assert(Math.abs(v[0]-v[1])<1e-9);console.log('PASS R122 extreme finite vector normalization');}

{let s=create();s.spawn=100;s.shot=100;s.hp=.1;let a=spawnEnemy(s,'normal',320,180),b=spawnEnemy(s,'caster',400,180);b.cast={x:320,y:180,left:.01};s.enemies=[a,b];step(s,0,0,.05,()=>.5);assert(s.ended);assert.equal(s.hp,0);assert.equal(b.cast,null);console.log('PASS R123 lethal contact stops later enemy actions');}
{let s=create();s.spawn=100;s.shot=100;s.hp=.1;s.bossCast={x:320,y:180,radius:65,left:.01};s.enemies=[spawnEnemy(s,'normal',320,180),spawnEnemy(s,'boss',600,180)];let x=s.enemies[1].x;step(s,0,0,.05,()=>.5);assert(s.ended);assert.equal(s.enemies[1].x,x);assert.equal(s.bossCast,null);console.log('PASS R123 lethal contact stops boss movement and clears warning');}

{for(let hp of [.1,100]){let s=create();s.spawn=100;s.shot=100;s.hp=hp;if(hp===100)s.time=89.99;let a=spawnEnemy(s,'normal',320,180),b=spawnEnemy(s,'caster',400,180);b.cast={x:320,y:180,left:1};s.enemies=[a,b];step(s,0,0,.05,()=>.5);assert(s.ended);assert.equal(b.cast,null);}console.log('PASS R124 clears caster warnings on death and victory');}
{let s=create();s.spawn=100;s.shot=100;let b=spawnEnemy(s,'caster',400,180);b.cast={x:320,y:180,left:1};s.enemies=[b];step(s,0,0,.05,()=>.5);assert(!s.ended);assert(b.cast.left>0);console.log('PASS R124 active caster warnings preserved');}

{for(let hp of [.1,100]){let s=create();s.spawn=100;s.shot=100;s.hp=hp;s.flash=[{x:320,y:180,life:1}];if(hp===100)s.time=89.99;else s.enemies=[spawnEnemy(s,'normal',320,180)];step(s,0,0,.05,()=>.5);assert(s.ended);assert.equal(s.flash.length,0);}console.log('PASS R125 clears attack flashes at settlement');}
{let s=create();s.spawn=100;s.shot=100;s.flash=[{x:320,y:180,life:1}];step(s,0,0,.05,()=>.5);assert(!s.ended);assert(s.flash[0].life>0);console.log('PASS R125 active attack flashes preserved');}

{let s=create();s.spawn=100;s.shot=100;let e=spawnEnemy(s,'normal',350,180);e.speed=1000;s.enemies=[e];step(s,0,0,.05,()=>.5);assert.equal(e.x,s.x);assert.equal(e.y,s.y);console.log('PASS R126 enemy movement cannot overshoot target');}
{let s=create();s.spawn=100;s.time=89.999;step(s,0,0,.05,()=>.5);assert.equal(s.time,90);assert(s.ended);console.log('PASS R126 time capped at challenge duration');}
{let s=create();s.spawn=100;s.shot=100;s.bossCooldown=.02;s.enemies=[spawnEnemy(s,'boss',600,180)];step(s,0,0,.05,()=>.5);assert(Math.abs(s.bossCast.left-1.17)<1e-9);s.bossCast.left=.02;step(s,0,0,.05,()=>.5);assert(Math.abs(s.bossCooldown-2.97)<1e-9);console.log('PASS R127 boss cast timing remainder');}
{let s=create();s.spawn=100;s.shot=100;let e=spawnEnemy(s,'caster',400,180);e.cooldown=.02;s.enemies=[e];step(s,0,0,.05,()=>.5);assert(Math.abs(e.cast.left-.87)<1e-9);e.cast.left=.02;step(s,0,0,.05,()=>.5);assert(Math.abs(e.cooldown-2.97)<1e-9);console.log('PASS R127 caster cast timing remainder');}

{let s=create();s.spawn=100;s.shot=100;s.time=89.95-1e-12;step(s,0,0,.05,()=>.5);assert.equal(s.time,90);assert(s.ended);console.log('PASS R128 floating point finish boundary');}
{let s=create();s.hp=0;s.choices=['life'];assert(!choose(s,'life'));assert.equal(s.hp,0);console.log('PASS R128 lethal state rejects upgrade healing');}

{let s=create();s.hp=0;s.choices=['life'];s.flash=[{life:1}];step(s,1,0,.05,()=>.5);assert(s.ended);assert.equal(s.time,0);assert.equal(s.x,320);assert.equal(s.choices.length,0);assert.equal(s.flash.length,0);console.log('PASS R129 terminal death precedes choice pause');}
{let s=create();s.time=90;s.choices=['power'];step(s,1,0,.05,()=>.5);assert(s.ended);assert.equal(s.time,90);assert.equal(s.x,320);assert.equal(s.choices.length,0);console.log('PASS R129 terminal timeout precedes choice pause');}

{let s=create();s.time=90;s.choices=["power"];assert(!choose(s,"power"));assert.equal(s.damage,1);console.log("PASS R130 timeout rejects upgrade");}
{let s=create();s.choices=["life"];s.hp=0;assert.equal(require("../js/survivors.js").choiceHotkey(s,{key:"1"},true),null);s.hp=10;s.time=90;assert.equal(require("../js/survivors.js").choiceHotkey(s,{key:"1"},true),null);console.log("PASS R130 terminal hotkeys rejected");}

{let s=create();s.ended=true;let storage={getItem(){throw Error("unexpected read");}};assert.equal(recordRun(storage,s),false);console.log("PASS R131 unfinished run cannot be recorded");}

{for(let patch of [{time:Infinity},{time:91},{time:-1,hp:0},{hp:NaN},{hp:-Infinity},{kills:-1},{kills:NaN},{level:0},{bossKills:2},{bossKills:1,kills:0},{difficulty:'unknown'},{arena:'unknown'}]){let s=Object.assign(create(),{ended:true,time:90},patch);assert.equal(recordRun({getItem(){throw Error('unexpected read');}},s),false);assert(!s.recorded);}console.log('PASS R132 invalid run metrics rejected before storage access');}
{let s=Object.assign(create('mage','hard','forest'),{ended:true,time:90,kills:5,bossKills:1,level:2});let raw=null,storage={getItem:()=>raw,setItem:(k,v)=>{raw=v;}};assert(recordRun(storage,s));assert.equal(readRecords(storage)['mage-hard@forest'].bossKills,1);assert(!recordRun(storage,s));console.log('PASS R132 valid run preserves arena and boss record');}
{let base={runs:1,wins:1,kills:3,seconds:90,level:2,bossKills:0};for(let patch of [{seconds:89},{bossKills:1,kills:0},{level:0},{runs:0,wins:0}]){let raw=JSON.stringify({knight:{...base,...patch}});let st={getItem:()=>raw,setItem(){throw Error('unexpected write');}};assert.throws(()=>readRecords(st),/invalid records/);}console.log('PASS R133 inconsistent historical records rejected');}
{let raw=null;let st={getItem:()=>raw,setItem:(k,v)=>{raw=v;}};let valid={runs:1,wins:0,kills:0,seconds:0,level:1,bossKills:0};mergeRecords(st,{format:'ember-survivors-records',version:1,records:{knight:valid}});let before=raw;assert.throws(()=>mergeRecords(st,{format:'ember-survivors-records',version:1,records:{knight:{...valid,wins:1}}}),/invalid records/);assert.equal(raw,before);assert.deepEqual(readRecords(st).knight,valid);console.log('PASS R133 invalid backup leaves valid instant death record intact');}

{const {advanceFrame}=require('../js/survivors.js');for(let patch of [{hp:0},{time:90}]){let s=Object.assign(create(),patch,{choices:['life']});advanceFrame(s,1,0,0,()=>.5);assert(s.ended);assert.equal(s.x,320);assert.equal(s.choices.length,0);}console.log('PASS R134 terminal frame settles even with zero elapsed');}
{const {advanceFrame}=require('../js/survivors.js');let s=create();s.choices=['life'];let before=JSON.stringify(s);advanceFrame(s,1,0,.2,()=>.5);assert.equal(JSON.stringify(s),before);console.log('PASS R134 active upgrade pause remains intact');}

{const {canChoose}=require('../js/survivors.js');let s=create();s.choices=['life'];assert(canChoose(s,true,false));assert(!canChoose(s,false,false));assert(!canChoose(s,true,true));console.log('PASS R135 choice availability follows pause and visibility');}
{const {canChoose}=require('../js/survivors.js');let s=create();assert(!canChoose(s,true,false));s.choices=['life'];for(let patch of [{hp:0},{time:90},{ended:true}])assert(!canChoose(Object.assign({},s,patch),true,false));console.log('PASS R135 terminal choice controls disabled');}

{for(let patch of [{ended:true},{hp:0},{time:90}]){let s=Object.assign(create(),patch,{xp:4});let before=JSON.stringify(s);gain(s,()=>{throw Error('unexpected random');});assert.equal(JSON.stringify(s),before);}console.log('PASS R136 terminal experience gain blocked');}
{let s=create();s.xp=4;gain(s,()=>.5);assert.equal(s.level,2);assert.equal(s.choices.length,3);console.log('PASS R136 active experience still grants upgrades');}

{const {shouldAdvance}=require('../js/survivors.js');let s=create();assert(shouldAdvance(s,true,false));assert(!shouldAdvance(s,false,false));assert(!shouldAdvance(s,true,true));s.choices=['life'];assert(!shouldAdvance(s,true,false));s.hp=0;assert(shouldAdvance(s,true,false));s.ended=true;assert(!shouldAdvance(s,true,false));console.log('PASS R137 frame gate respects pause, visibility and terminal settlement');}

{const {movementKey}=require('../js/survivors.js');let map={w:'up'};assert.equal(movementKey({key:'w',repeat:true},map),null);assert.equal(movementKey({key:'w',repeat:false},map),'up');console.log('PASS R138 held keys cannot restart movement after pause');}

{const {canMove}=require('../js/survivors.js');let s=create();assert(canMove(s,true,false));assert(!canMove(s,false,false));assert(!canMove(s,true,true));for(let patch of [{hp:0},{time:90},{ended:true},{choices:['life']}])assert(!canMove(Object.assign({},s,patch),true,false));console.log('PASS R139 unified movement gate rejects terminal and paused states');}

{const {pointerAllowed}=require('../js/survivors.js');assert(pointerAllowed({button:0,pointerType:'mouse'}));assert(pointerAllowed({button:0,pointerType:'touch',isPrimary:false}));assert(!pointerAllowed({button:1}));assert(!pointerAllowed({button:2}));console.log('PASS R140 direction controls reject secondary mouse buttons');}

{const {movementInput}=require('../js/survivors.js');let m=movementInput();m.press('key:w','up');m.press('pointer:1','up');m.press('key:w','invalid');assert(m.active('up'));m.release('key:w');assert(m.active('up'));m.release('pointer:1');assert(!m.active('up'));m.press('x','invalid');assert(!m.active('invalid'));console.log('PASS R141 invalid direction cannot overwrite held input');}

{let s=create();let a=spawnEnemy(s,"boss",0,0);s.time=89;let b=spawnEnemy(s,"boss",0,0);assert(b.hp>a.hp*2);assert(b.speed>a.speed);assert(b.contact>a.contact);console.log("PASS R167 late pressure");}
{for(const [mode,need] of [['normal',8],['hard',9],['hell',10]]){let s=create('mage',mode);for(let i=0;i<5;i++)gain(s,()=>.5);assert.equal(s.need,need);assert.equal(s.level,2);}console.log('PASS R168 difficulty upgrade curve');}

// R169 late-run pressure is stronger while the opening phase remains unchanged.
s=create();let early=spawnEnemy(s,'normal',0,0);assert.equal(early.hp,2);assert.equal(early.speed,1);assert.equal(early.contact,8);s.time=90;let late=spawnEnemy(s,'normal',0,0);assert.equal(late.hp,9);assert(Math.abs(late.speed-1.22)<1e-9);assert(Math.abs(late.contact-11.6)<1e-9);console.log('PASS R169 late pressure and unchanged opening');
