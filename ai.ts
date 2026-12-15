import {Race} from './race.ts'
import {at,fork} from './track.ts'
import {fieldSize} from './lesson.ts'
export function slotPose(r:Race,slot:number){
 const lane=2.55*(slot%5-2)
 r.i=r.safe=3+Math.floor(slot/5)*3
 r.yaw=at(r.i).yaw
 r.p.copy(at(r.i).p).addScaledVector(at(r.i).r,lane)
}
export function grid(count=fieldSize-1){
 return Array.from({length:count},(_,n)=>{
 const r=new Race(3)
 slotPose(r,n<2?n:n+1)
 return r
 })
}
import {fusion,type ItemRace} from './items.ts'
export const aiLabels=['혼합','하','중','상']
export function skillFor(setting:number,n:number){
 return setting===0?[3,1,2][n%3]:setting
}
// Keep a two-argument adapter for simulation tests using Array.forEach.
export function pilot(r:Race,n:number){driveBot(r,n,2)}
export function driveBot(r:Race,n:number,setting:number,items?:ItemRace){
 if(r.lap.done)return
 const skill=skillFor(setting,n)
 const style=((n*17+3)%23)/22
 const l=r.lesson,q=l.active,quiz=!!q&&l.zone(r.i,r.lap.number)
 const correct=((l.log.length*37+n*13+5)%100)<[0,38,68,93][skill]+(style-.5)*11
 const index=q?(q.choices.indexOf(q.answer)+(correct?0:1+n%(q.choices.length-1)))%q.choices.length:0
 const target=at(r.i+(skill===1?10:11))
 const bend=Math.abs(Math.sin(at(r.i+30).yaw-at(r.i).yaw))
 const spread=Math.min(5,target.w-1)
 let lane=(((n*7%11)-5)*.15+Math.sin(r.i/(32+n)+n)*(.26-.05*skill))*spread
 if(Math.abs(r.i-fork.center)<66&&skill>=2&&n%3===0){
 const approach=Math.min(1,Math.max(0,(66-Math.abs(r.i-fork.center))/36))
 lane+=(6.4*fork.sign-lane)*approach
 }
 if(quiz&&l.gate-r.i<65+skill*6)lane=(index+.5)*22/q!.choices.length-11
 if(items&&!quiz){
 if(r.bag.power>=100&&r.ticks%60===0)items.ultimate(r)
 const b=r.bag
 if(!b.lock&&(r.ticks+n*11)%[1,95,45,15][skill]===0){
 if(skill>1&&fusion(b.slots))items.combine(r)
 const shield=b.slots.indexOf(4)
 if(b.incoming&&shield>=0&&!b.shield)items.use(r,shield)
 else{
 const slot=b.slots.findIndex(k=>k&&(!(k===8||k===10)||items.cars.some(x=>x.progress>r.progress&&!x.offline&&!x.lap.done&&(!r.team||x.team!==r.team)))&&!(k===4&&b.shield)&&!(k===5&&(r.boost||skill>1&&bend>.45))&&
 (k!==1||items.cars.some(x=>x!==r&&!x.offline&&!x.lap.done&&x.progress>r.progress&&(!r.team||x.team!==r.team)&&!x.bag.incoming&&!x.bag.safe&&!x.lesson.zone(x.i,x.lap.number))))
 if(slot>=0)items.use(r,slot)
 }
 }
 if(skill===3&&!b.shield&&bend<.6){
 for(const h of items.hazards){
 if(items.cars[h.owner]===r)continue
 const dx=h.x-r.p.x,dz=h.z-r.p.z
 const ahead=dx*target.t.x+dz*target.t.z,side=(h.x-target.p.x)*target.r.x+(h.z-target.p.z)*target.r.z
 if(ahead>1&&ahead<22&&Math.abs(side-lane)<3){
 lane=Math.max(-spread,Math.min(spread,side+(side>0?-4:4)))
 break
 }
 }
 }
 }
 const d=target.p.clone().addScaledVector(target.r,lane).sub(r.p)
 const turn=Math.sin(Math.atan2(d.x,-d.z)-r.yaw)*4
 const limit=[0,18.5,23,27.95][skill]-style*[0,3,2.7,1.5][skill]
 const corner=(Math.abs(turn)>.43+skill*.065||bend>.59+skill*.07)&&r.speed>11+skill*2+style
 const cruise=!quiz&&!r.boost&&!r.turbo&&l.effect<=0&&r.speed>limit
 r.step(Math.max(-1,Math.min(1,turn)),corner||cruise,skill>1&&bend>.43&&Math.abs(turn)>.15&&!corner,bend<.05*skill)
}
