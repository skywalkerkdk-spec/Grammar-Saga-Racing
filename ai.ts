import {Race} from './race.ts'
import {at} from './track.ts'
import {fieldSize} from './learning.ts'
export function grid(count=fieldSize-1){
 return Array.from({length:count},(_,n)=>{
 const slot=n<2?n:n+1
 const lane=2.55*(slot%5-2)
 const r=new Race(3)
 r.i=r.safe=3+Math.floor(slot/5)*3
 r.yaw=at(r.i).yaw
 r.p.copy(at(r.i).p).addScaledVector(at(r.i).r,lane)
 return r
 })
}
export function pilot(r:Race,n:number){
 if(r.lap.done)return
 const target=at(r.i+11)
 const l=r.lesson,q=l.active
 const correct=(l.log.length*7+n*3)%10<[6,8,9,7][n%4]
 const index=q?(q.choices.indexOf(q.answer)+(correct?0:1))%q.choices.length:0
 const lane=q&&l.zone(r.i,r.lap.number)&&l.gate-r.i<78?(index+.5)*22/q.choices.length-11:(((n*7%11)-5)*.162+Math.sin(r.i/(35+n)+n)*.14)*Math.min(5,target.w-1)
 const d=target.p.clone().addScaledVector(target.r,lane).sub(r.p)
 const turn=Math.sin(Math.atan2(d.x,-d.z)-r.yaw)*4
 const bend=Math.abs(Math.sin(at(r.i+30).yaw-at(r.i).yaw))
 r.step(Math.max(-1,Math.min(1,turn)),(Math.abs(turn)>.56||bend>.76)&&r.speed>16||r.speed>27.9-(n*13%24)*.23&&r.boost===0&&r.turbo===0,bend>.43&&Math.abs(turn)>.15,bend<.08)
}
