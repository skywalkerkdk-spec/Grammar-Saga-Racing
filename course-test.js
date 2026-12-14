import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
if(!process.argv[2]){
 for(let i=0;i<10;i++)execFileSync(process.execPath,['course-test.js',String(i)],{stdio:'inherit'})
}else{
 globalThis.location={search:'?course='+process.argv[2]}
 const {at,jumps,gates,N,road,surface,fork}=await import('./track.ts')
 const {Race}=await import('./race.ts')
 const {driveBot}=await import('./ai.ts')
 assert.equal(road.filter((q,i)=>q.tunnel&&!at(i-1).tunnel).length,2)
 assert(road.every((q,i)=>Number.isFinite(q.p.y)&&Math.abs(q.p.y-at(i-1).p.y)<.6))
 for(const i of jumps){
 assert(gates.every(g=>i<g-265||i>g+30))
 const r=new Race()
 r.equip(31)
 r.i=i-1;r.p.copy(at(i-1).p).addScaledVector(at(i-1).t,.45);r.yaw=at(i-1).yaw
 r.speed=22
 for(let k=0;k<4&&!r.jump;k++)r.step(0)
 assert.equal(r.jump,62)
 for(let k=0;k<62;k++)r.step(0)
 assert.equal(r.height,0)
 }
 for(const n of [0,1]){
  const racer=new Race()
  let chosen=0
  for(let j=0;j<1800&&racer.i<fork.center+65;j++){
   driveBot(racer,n,3)
   if(racer.i===fork.center)chosen=racer.lane
  }
  assert.equal(chosen,n===0?1:-1)
  assert.equal(racer.used.has(N+fork.center),n===0)
  assert.equal(racer.lane,0)
 }
 const r=new Race()
 r.equip(35)
 let jumpsTaken=0,patch=0
 for(let n=0;n<18000&&!r.lap.done;n++){
 driveBot(r,0,3)
 if(r.jump===r.flight)jumpsTaken++
 if(at(r.i).terrain)patch++
 }
 assert(r.lap.done&&jumpsTaken&&patch)
 console.log(process.argv[2],N,surface,jumpsTaken,'launches, lap OK')
}
