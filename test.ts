import assert from 'node:assert/strict'
import {Race,Lap} from './race.ts'
import {at,N} from './track.ts'
const lap=new Lap()
for(let i=0;i<20;i++){lap.cross(0,N-1);lap.cross(N-1,0)}
assert.equal(lap.done,false)
for(let i=Math.floor(N/9)+2;i<N;i++)lap.cross(i-1,i)
lap.cross(N-1,0)
assert.equal(lap.done,false)
function drive(fps:number){
 const car=new Race()
 let hits=0
 for(let f=0;f<120*fps&&!car.lap.done;f++){
 const d=at(car.i+11).p.clone().sub(car.p)
 const err=Math.atan2(d.x,-d.z)-car.yaw
 const turn=Math.sin(err)*4
 for(let j=0;j<60/fps;j++)car.step(turn,Math.abs(turn)>.58&&car.speed>16)
 if(car.grass)hits++
 }
 console.log(fps,car.ticks/60,hits,car.i)
 assert(car.lap.done)
 return car.ticks
}
assert(Math.abs(drive(30)-drive(60))<60)
const a=new Race(),b=new Race()
for(let i=0;i<180;i++){a.step(0);a.step(0)}
for(let i=0;i<360;i++)b.step(0)
assert.deepEqual(a,b)
assert(a.grass)
const next=a.lap.next
a.recover()
assert.equal(a.lap.next,next)
assert.equal(a.i,a.safe)
// Replay the same piecewise constant inputs with two render cadences.
function replay(rate:number){
 const car=new Race()
 for(let frame=0;frame<rate*12;frame++){
 const second=Math.floor(frame/rate)
 for(let sub=0;sub<60/rate;sub++){
 car.step(second===3?.65:second===6?-.5:0,second===5)
 const q=at(car.i)
 assert(Math.abs(car.p.clone().sub(q.p).dot(q.r))<=q.limit+.001)
 }
 }
 return car
}
assert.deepEqual(replay(30),replay(60))
const recovery=new Race()
recovery.lap.cross(Math.floor(N/9)-1,Math.floor(N/9))
recovery.safe=201
recovery.i=241
recovery.recover()
assert.equal(recovery.i,201)
assert.equal(recovery.lap.next,2)
const reverse=new Lap()
for(let i=N;i>0;i--)reverse.cross(i%N,i-1)
assert.equal(reverse.next,1)
assert(!reverse.done)
import {grid,pilot} from './ai.ts'
function sliding(i:number,frames:number,turn:number){
 const v=new Race()
 v.i=i;v.p.copy(at(i).p);v.yaw=at(i).yaw;v.speed=24;v.velocity.copy(at(i).t)
 for(let j=0;j<frames;j++)v.step(turn,false,true)
 return v
}
for(const frames of [29,30,31]){
 const v=sliding(60,frames,.4)
 assert.equal(v.ready,frames>=30)
 v.step(0)
 assert.equal(v.turbo,0)
 for(let i=0;i<39&&!v.turbo;i++)v.step(0)
 assert.equal(v.turbo,frames>=30?45:0)
 if(v.turbo){
 assert(v.mini)
 for(let i=0;i<45;i++)v.step(0)
 assert.equal(v.turbo,0)
 }
}
const missed=sliding(60,30,.4)
for(let k=0;k<42;k++)missed.step(-1)
assert.equal(missed.turbo,0)
const straight=sliding(0,31,.1)
for(let i=0;i<45;i++)straight.step(0)
assert.equal(straight.turbo,0)
const loss=sliding(0,60,.1)
assert(Math.abs(loss.speed-24*.88)<.001)
const extended=sliding(0,120,.1)
assert(extended.speed<loss.speed*.88)
const boost=new Race()
boost.charge=100
boost.step(0,false,false,true)
assert.equal(boost.boost,150)
for(let i=0;i<150;i++)boost.step(0)
assert.equal(boost.boost,0)
const bots=grid()
for(let t=0;t<60*550;t++)bots.forEach(pilot)
console.log(bots.map(r=>[r.lap.number,r.i,r.ticks/60]))
assert(bots.every(r=>r.lap.done))
const pad=new Race()
function approach(){
 pad.i=169
 pad.p.copy(at(169).p).addScaledVector(at(169).t,.45)
 pad.yaw=at(169).yaw
 pad.speed=20
 pad.velocity.copy(at(169).t)
 pad.step(0)
}
approach()
assert.equal(pad.charge,15)
approach()
assert.equal(pad.charge,15)
const wall=new Race()
wall.p.addScaledVector(at(0).r,at(0).limit-.01)
wall.yaw=Math.PI/2
wall.speed=21
wall.drift=45;wall.charge=65
wall.step(1,false,true)
assert.equal(wall.charge,55)
assert.equal(wall.drift,0)
assert.equal(wall.turbo,0)
const play=new Race(3)
for(let t=0;t<33000&&!play.lap.done;t++)pilot(play,0)
assert(play.lap.done)
assert(wall.impact>1.4)
import * as sound from './sound.ts'
const played:string[]=[]
class FakeNode {
 gain=this;frequency=this
 Q=this;threshold=this;ratio=this;attack=this;release=this;delayTime=this;playbackRate=this
 setPeriodicWave(){}
 linearRampToValueAtTime(){}
 connect(node:FakeNode){return node}
 setTargetAtTime(v:number){played.push('target '+v)}
 setValueAtTime(){}
 exponentialRampToValueAtTime(){}
 start(){played.push('start')}
 stop(){}
}
Object.assign(globalThis,{AudioContext:class {
 currentTime=1
 sampleRate=48000
 createGain(){return new FakeNode()}
 createDynamicsCompressor(){return new FakeNode()}
 createDelay(){return new FakeNode()}
 createPeriodicWave(){return {}}
 createOscillator(){return new FakeNode()}
 createBiquadFilter(){return new FakeNode()}
 createBufferSource(){return new FakeNode()}
 createBuffer(){return {getChannelData:()=>new Float32Array(100)}}
 async resume(){}
}})
sound.enable()
sound.update(wall)
assert.equal(played.filter(x=>x==='start').length,9)
sound.update(wall)
assert.equal(played.filter(x=>x==='start').length,9)
sound.toggle()
sound.startSignal(true)
assert.equal(played.filter(x=>x==='start').length,9)
import {deal,Lesson,lane} from './learning.ts'
import {gates,quizGates} from './track.ts'
const lesson=new Lesson()
lesson.deck=deal(74)
assert.equal(new Set(lesson.deck.map(q=>q.id)).size,18)
for(const q of lesson.deck){
 const n=q.choices.length
 lesson.grade((q.choices.indexOf(q.answer)+.5)*22/n-11)
 assert.equal(lesson.effect,120)
}
assert.equal(lane(0,2),-1)
const racing=new Race(3)
racing.lesson.deck=deal(51)
racing.boost=113
racing.speed=36
function approachGate(i:number){
 racing.i=i
 racing.p.copy(at(i).p)
 racing.yaw=at(i).yaw
 racing.velocity.copy(at(i).t)
}
approachGate(gates[0]-220)
while(!racing.lesson.log.length&&racing.ticks<800)pilot(racing,1)
assert(racing.ticks>=200&&racing.ticks<500)
assert.equal(racing.boost,113)
approachGate(quizGates[0]-1)
for(let j=0;j<15;j++)racing.step(0)
assert.equal(racing.lesson.log.length,1)
import {dealField} from './learning.ts'
for(let level=1;level<=3;level++)for(let seed=0;seed<100;seed++){
 const decks=dealField(seed,26,level)
 assert.equal(new Set(decks.flat().map(q=>q.id)).size,468)
 assert.equal(new Set(decks.flat().map(q=>q.prompt)).size,468)
 for(const deck of decks){
 assert.deepEqual(deck.map(q=>q.type).sort(),['core','edit','edit','edit','grammar','grammar','grammar','grammar','odd','odd','ox','pattern','role','role','sound','vocab','vocab','vocab'])
 deck.forEach((q,i)=>{
 assert.equal(q.grade,['odd','sound'].includes(q.type)?4:level)
 assert.equal(q.choices.length,q.type==='ox'?2:q.type==='odd'?4:['grammar','vocab','sound'].includes(q.type)?3:level===1&&['role','edit'].includes(q.type)?4:5)
 assert.equal(new Set(q.choices).size,q.choices.length)
 assert.equal(q.choices.filter(x=>x===q.answer).length,1)
 })
 }
}
import {contacts,diameter} from './contact.ts'
const fast=new Race(),slow=new Race()
slow.p.z-=1.4;fast.velocity.set(0,0,-28);slow.velocity.set(0,0,-12)
fast.speed=28;slow.speed=12
assert.equal(contacts([fast,slow]),1)
assert(fast.speed<28&&slow.speed>12&&fast.bump>0&&fast.impact>0)
assert(fast.p.distanceTo(slow.p)>=diameter)
const left=new Race(),right=new Race()
right.p.x+=1.4;left.velocity.set(6,0,-20);right.velocity.set(-6,0,-20)
contacts([left,right])
assert(left.velocity.x<0&&right.velocity.x>0&&left.yaw<right.yaw)
const ghost=new Race(),hidden=new Race()
ghost.lesson.deck=deal(9);ghost.i=quizGates[0]-50
ghost.p.copy(at(ghost.i).p);hidden.p.copy(ghost.p)
contacts([ghost,hidden])
assert(ghost.p.equals(hidden.p))
const air=new Race(),ground=new Race()
air.jump=24;contacts([air,ground]);assert(air.p.equals(ground.p))

import {pickTrack,tracks} from './playlist.ts'
for(let i=0;i<10;i++){
 const fixed=tracks.find(t=>t.id===i+1)
 for(let j=0;j<6;j++)assert.equal(pickTrack(i,()=>j/6),fixed??tracks[j])
}
