import assert from 'node:assert/strict'
import {Race} from './race.ts'
import {ItemRace} from './items.ts'
import {talents} from './talents.ts'
import {quizGates as gates} from './track.ts'

assert.equal(talents.length,44)
for(const [id,t] of talents.entries()){
 assert.equal(t.stats.reduce((a,b)=>a+b),36)
 const player=new Race(),mate=new Race(),enemy=new Race()
 player.equip(id)
 player.team=mate.team=1
 enemy.team=2
 enemy.i=5
 const game=new ItemRace([player,mate,enemy])
 game.ultimate(player)
 assert.equal(player.bag.lock,0)
 for(let i=0;i<6;i++){
  player.rewardDue=true
  game.tick()
 }
 assert.equal(player.bag.power,100)
 player.bag.slots=[0,0,0]
 player.i=gates[0]
 player.lesson.deck=[{} as never]
 game.ultimate(player)
 assert.equal(player.bag.power,100)
 player.i=0
 if(t.kind==='steal'){
  game.ultimate(player)
  assert.equal(player.bag.power,100)
  enemy.bag.slots[0]=3
 }
 mate.bag.slow=12
 game.ultimate(player)
 assert.equal(player.bag.power,0,t.name)
 assert.equal(mate.bag.slow,t.kind==='heal'?0:12)
 assert.equal(enemy.boost,0)
 switch(t.kind){
 case 'steal':assert.equal(player.bag.slots[0],3);assert.equal(enemy.bag.slots[0],0);break
 case 'loot':assert(player.bag.slots.every(Boolean));break
 case 'ward':assert(mate.bag.safe);break
 case 'guard':assert(player.bag.safe);break
 case 'phase':assert(player.bag.phase);break
 case 'blast':assert(enemy.bag.slow);break
 case 'heal':case 'rally':assert(mate.boost);break
 case 'leap':assert(player.jump);break
 case 'rush':assert(player.bag.safe);assert(player.boost);break
 default:assert(player.boost)
 }
 for(let n=0;n<90;n++){player.step(0);game.tick();assert(Number.isFinite(player.speed)&&player.height>=0)}
}
for(const [id,kind] of [[32,2],[35,3],[35,6]]){
 const r=new Race()
 r.equip(id)
 new ItemRace([r]).hit(r,kind)
 assert.equal(r.bag.slow+r.bag.slip,0)
}
console.log('44 character builds, charge, quiz protection, team skills, item immunity OK')
