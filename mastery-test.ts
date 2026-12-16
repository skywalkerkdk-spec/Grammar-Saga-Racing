import assert from 'node:assert/strict'
import {mastery} from './mastery.ts'
import {Race} from './race.ts'
import {ItemRace} from './items.ts'
import {Group} from 'three'
import {awaken} from './awakening.ts'
const data=new Map([['gsr-garage-v1',JSON.stringify({coins:123,owned:[0,4],receipts:['old']})]])
Object.defineProperty(globalThis,'localStorage',{value:{
 getItem:(key:string)=>data.get(key)??null,
 setItem:(key:string,value:string)=>data.set(key,value),
 removeItem:(key:string)=>data.delete(key)
}})
const {reward,rankFor,wallet,login,logout,refresh}=await import('./garage.ts')
assert.equal(rankFor(4).level,1)
assert.equal(reward('old',9,4),null)
assert.equal(reward('one',6,4)?.earned,110)
assert.equal(reward('one',6,4),null)
assert.equal(rankFor(4).level,2)
assert.equal(rankFor(0).points,0)
assert.equal(wallet().coins,233)
assert.deepEqual(wallet().owned,[0,4])
for(let i=0;i<18;i++)reward('lap'+i,6,4)
assert.equal(rankFor(4).level,20)
assert.equal(mastery(90000).points,1900)
for(let id=0;id<44;id++){
 const driver=new Race(),target=new Race()
 driver.equip(id)
 target.i=10;target.bag.slots[0]=5
 driver.bag.power=100
 const race=new ItemRace([driver,target])
 race.ultimate(driver)
 const kart=new Group()
 awaken(kart,id,driver.bag.flash,0)
 assert(kart.children[0].visible)
 for(let i=0;i<75;i++){race.tick();awaken(kart,id,driver.bag.flash,i/60)}
 assert(!kart.children[0].visible)
}
let remote:any={level:27,cleared:[1,2]}
globalThis.fetch=async(_,opts)=>{
 const m=JSON.parse(String(opts?.body))
 if(m.a==='save')remote=m.s
 return Response.json({ok:true,s:remote})
}
assert.equal(await login('시험계정','local-fixture'),'')
await new Promise(resolve=>setTimeout(resolve,920))
assert.equal(remote.racing.xp[4],1900)
assert.equal(remote.level,27)
logout()
assert.equal(rankFor(4).points,0)
await login('시험계정','local-fixture')
await refresh()
assert.equal(rankFor(4).level,20)
console.log('Legacy save, XP, duplicates, 44 transformations, mock account sync OK')
