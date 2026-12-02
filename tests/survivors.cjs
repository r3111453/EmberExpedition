const assert=require('assert'),{create,step,choose,gain}=require('../js/survivors.js');
let s=create();for(let i=0;i<1000;i++)step(s,1,1,.05,()=>.5);assert(s.x<=630&&s.y<=350&&s.enemies.length<=60);console.log('PASS bounds and enemy cap');
s=create();s.enemies=[{x:330,y:180,hp:1}];s.spawn=10;step(s,0,0,.05,()=>.5);assert.equal(s.kills,1);console.log('PASS automatic attack');
s=create();s.time=89.99;step(s,0,0,.05,()=>.5);assert(s.ended);let t=s.time;step(s,1,0,.05,()=>.5);assert.equal(s.time,t);console.log('PASS end condition');

s=create();for(let i=0;i<5;i++)gain(s,()=>.5);assert.equal(s.level,2);assert.equal(new Set(s.choices).size,3);let before=s.time;step(s,1,0,.05,()=>.5);assert.equal(s.time,before);console.log('PASS level and choice pause');
assert(!choose(s,'invalid'));s.choices=['power','life','armor'];assert(choose(s,'power'));assert.equal(s.damage,2);assert(!choose(s,'power'));console.log('PASS choice applied once');
s=create();s=create('mage');s.hp=50;s.choices=['life'];assert(choose(s,'life'));assert.equal(s.maxHp,100);assert.equal(s.hp,80);assert.equal(create().maxHp,130);console.log('PASS health and reset isolation');
s=create();s.choices=['power'];choose(s,'power');s.enemies=[{x:330,y:180,hp:2}];s.spawn=10;step(s,0,0,.05,()=>.5);assert.equal(s.kills,1);console.log('PASS upgrade affects combat');

for(const [role,expected] of [['knight',3],['mage',2],['archer',2]]){s=create(role);s.spawn=10;s.enemies=[{x:330,y:180,hp:1},{x:350,y:180,hp:1},{x:410,y:180,hp:1}];step(s,0,0,.05,()=>.5);assert.equal(s.kills,expected);console.log('PASS role attack '+role);}
