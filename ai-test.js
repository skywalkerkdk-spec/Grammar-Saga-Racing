import assert from 'node:assert/strict'
globalThis.location={search:'?course='+process.argv[2]}
const {grid,driveBot}=await import('./ai.ts')
const {contacts}=await import('./contact.ts')
const {ItemRace}=await import('./items.ts')
const {dealField}=await import('./learning.ts')
const times=[]
for(const skill of [1,2,3]){
 const field=grid(5)
 for(let t=0;t<60000&&field.some(r=>!r.lap.done);t++)
 field.forEach((r,n)=>driveBot(r,n,skill))
 assert(field.every(r=>r.lap.done))
 times.push(Math.round(field.reduce((s,r)=>s+r.ticks,0)/300))
}
console.log(process.argv[2],times)
assert(times[0]>times[1]&&times[1]>times[2])
const field=grid(12),items=new ItemRace(field),decks=dealField(55,12,3)
field.forEach((r,i)=>r.lesson.deck=decks[i])
for(let t=0;t<60000&&field.some(r=>!r.lap.done);t++){
 field.forEach((r,i)=>driveBot(r,i,0,items))
 contacts(field);items.tick()
}
assert(field.every(r=>r.lap.done&&r.lesson.log.length===18))
