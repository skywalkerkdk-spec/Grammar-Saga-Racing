import assert from 'node:assert/strict'
import {Race} from './race.ts'
import {ItemRace} from './items.ts'
import {deal} from './learning.ts'
import {at,gates} from './track.ts'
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
assert.equal(rival.bag.shield,0);assert.equal(rival.bag.slow,0)
advance(125)
game.use(player,0);place(rival,7);place(mate,7);advance(1)
assert(rival.bag.slip&&!mate.bag.slip)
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
