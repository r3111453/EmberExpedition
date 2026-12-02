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
