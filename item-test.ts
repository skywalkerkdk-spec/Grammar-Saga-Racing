import assert from 'node:assert/strict'
import {contacts} from './contact.ts'
import {Race} from './race.ts'
import {ItemRace} from './items.ts'
import {deal} from './learning.ts'
import {at,quizGates as gates} from './track.ts'
import {grid} from './ai.ts'
for(const n of [0,1,7,24])assert.equal(grid(n).length,n)
const player=new Race(),mate=new Race(),rival=new Race()
const game=new ItemRace([player,mate,rival])
player.team=mate.team=1;rival.team=2
function place(r:Race,i:number){r.i=i;r.p.copy(at(i).p)}
function advance(n:number){for(let i=0;i<n;i++)game.tick()}
place(player,10);place(mate,15);place(rival,20)
player.bag.slots=[3,1,2]
game.reward(player);assert.deepEqual(player.bag.slots,[3,1,2])
game.use(player,1)
assert.deepEqual(player.bag.slots,[3,0,2])
assert(!mate.bag.incoming&&rival.bag.incoming)
rival.bag.slots[0]=4;game.use(rival,0);advance(90)
assert.equal(player.bag.result?.outcome,'blocked');assert.equal(rival.bag.impactTime,0);assert.equal(rival.bag.shield,0);assert.equal(rival.bag.slow,0)
advance(125)
game.use(player,0);place(rival,7);place(mate,7);advance(1)
assert(rival.bag.slip&&!mate.bag.slip);assert.equal(player.bag.result?.outcome,'spin')
advance(125)
game.use(player,2);place(rival,40);advance(1);assert(rival.bag.slow)
player.bag.slots[1]=5;advance(20);game.use(player,1);assert.equal(player.boost,150)
rival.lesson.deck=deal(165);place(rival,gates[0]-50);rival.bag.incoming=1;game.tick()
assert.equal(rival.bag.slow,0)
for(const ok of [true,false]){
 const r=new Race(3),solo=new ItemRace([r])
 r.lesson.deck=deal(917)
 const q=r.lesson.deck[0],i=gates[0],track=at(i)
 const k=(q.choices.indexOf(q.answer)+(ok?0:1))%q.choices.length
 r.i=i;r.yaw=track.yaw;r.p.copy(track.p).addScaledVector(track.t,-.05).addScaledVector(track.r,22*(k+.5)/q.choices.length-11)
 r.speed=20;r.velocity.copy(track.t).multiplyScalar(20)
 r.step(0);solo.tick();solo.tick()
 assert.equal(r.lesson.log[0].ok,ok)
 assert.deepEqual(r.bag.slots,ok?[5,0,0]:[0,0,0])
}
console.log('items, grades, capacity, targeting, shield, zones, teammates OK')
const driver=new Race()
const start=driver.p.clone()
for(let i=0;i<60;i++)driver.step(0,true,false,false,true)
assert(driver.speed< -7&&driver.p.distanceTo(start)>3)
const angle=driver.yaw
driver.step(1,true,false,false,true)
assert(driver.yaw<angle)
for(let i=0;i<45;i++)driver.step(0)
assert(driver.speed>0)
const a=new Race(),b=new Race(),c=new Race()
const match=new ItemRace([a,b,c])
place(a,20);place(b,17);place(c,12)
a.bag.slots=[6,0,0]
match.use(a,0);match.tick()
assert.equal(b.bag.slip,72)
place(c,17);match.tick()
assert.equal(c.bag.slip,72);assert.equal(a.bag.result?.kind,6);assert.equal(a.bag.result?.outcome,'spin')
assert.equal(match.hazards.length,1)
place(c,10);c.bag.slots[0]=1
for(let i=0;i<125;i++)match.tick()
match.use(c,0)
assert.equal(a.bag.incoming,90)
a.speed=28;a.boost=90;a.velocity.copy(at(a.i).t).multiplyScalar(28);assert.equal(c.bag.result?.outcome,'aim')
for(let i=0;i<89;i++)match.tick()
assert.equal(a.speed,28)
match.tick()
assert.equal(a.speed,0);assert.equal(a.boost,0);assert.equal(a.bag.impactTime,60)
assert.equal(c.bag.result?.outcome,'stop')
const stopped=a.p.clone()
for(let i=0;i<60;i++){
 a.step(1,true,true,true,true)
 if(!i){b.p.copy(a.p);b.velocity.copy(at(a.i).r).multiplyScalar(-20);contacts([a,b]);a.recover()}
 assert.equal(a.speed,0);assert.equal(a.velocity.length(),0);assert(a.p.equals(stopped))
 match.tick()
}
a.step(0);assert(a.speed>0)
const target=new Race(),caster=new Race(),duel=new ItemRace([caster,target])
place(target,50);target.equip(5)
caster.bag.slots=[1,0,0];duel.use(caster,0)
target.bag.slots=[7,0,0];duel.use(target,0);duel.tick()
assert.equal(caster.bag.result?.outcome,'blocked')
target.bag.safe=0;target.bag.lock=0
duel.hit(target,1);assert.equal(target.bag.impactTime,60)
target.bag.slots=[7,0,0];duel.use(target,0);assert.equal(target.bag.impactTime,0)
caster.bag.lock=0;caster.bag.slots=[3,0,0];duel.use(caster,0)
for(let i=0;i<720;i++)duel.tick()
assert.equal(caster.bag.result?.outcome,'miss')
console.log('reverse, oil, warning and hit OK')
for(const [source,target] of [[1,10],[2,12],[3,12],[4,11],[5,13],[6,10],[7,11],[8,9],[9,11]]){
 const r=new Race(),other=new Race(),ally=new Race()
 r.team=ally.team=1;other.team=2;other.i=4
 const g=new ItemRace([r,ally,other])
 r.bag.slots=[source,4,source]
 g.combine(r)
 assert.deepEqual(r.bag.slots,source===4?[target,0,4]:[target,4,0])
 for(let n=0;n<12;n++)g.tick()
 g.use(r,0)
 assert.equal(r.bag.slots[0],0)
 assert.equal(ally.bag.slow,0)
 if(target===11)assert.equal(ally.bag.safe,240)
 if(target===10||target===12)assert(other.bag.slow)
 if(target===13)assert.equal(r.boost,300)
 if(target===9)assert.equal(r.bag.phase,180)
}
console.log('Fusion recipes and team effects OK')
