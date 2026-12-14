import {at} from './track.ts'
import type {Race} from './race.ts'

// Circular bumper approx. 1.6 m across. Relative travel at 60 Hz is at most 1.2 m.
export const diameter=1.62
function push(r:Race,x:number,z:number,amount:number){
 r.p.x+=x*amount
 r.p.z+=z*amount
 r.constrainFork()
 const q=at(r.i),side=(r.p.x-q.p.x)*q.r.x+(r.p.z-q.p.z)*q.r.z
 if(Math.abs(side)>q.limit)r.p.addScaledVector(q.r,Math.sign(side)*q.limit-side)
}
function impulse(r:Race,x:number,z:number,imp:number,hit:number){
 const lateral=x*Math.cos(r.yaw)+z*Math.sin(r.yaw)
 r.velocity.x+=x*imp
 r.velocity.z+=z*imp
 r.speed=(r.speed<0?-1:1)*Math.min(36,r.velocity.length())
 if(hit<.85||r.bump>0)return
 r.bump=17
 r.kick=Math.min(1,.21+hit/14)
 r.impact=Math.max(r.impact,2+hit)
 r.yaw+=lateral*.16*r.kick
 r.speed*=1-.12*r.kick
 if(hit>5){r.cancelSlide();r.turbo=0}
 r.velocity.setLength(Math.abs(r.speed))
}
export function contacts(field:Race[]){
 const active=field.filter(r=>!r.bag.phase&&!r.lap.done&&!r.lesson.zone(r.i,r.lap.number))
 let hits=0
 for(let pass=0;pass<4;pass++){
 let overlap=false
 for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){
 const a=active[i],b=active[j]
 let x=b.p.x-a.p.x,z=b.p.z-a.p.z
 const d2=x*x+z*z
 if(d2>=diameter*diameter||Math.abs(a.height-b.height)>1.05)continue
 const d=Math.sqrt(d2)
 if(d<.00001){x=at(a.i).r.x;z=at(a.i).r.z}else{x/=d;z/=d}
 if(a.bag.impactTime&&b.bag.impactTime)continue
 const gap=(diameter-d+.001)*(a.bag.impactTime||b.bag.impactTime?1:.5)
 if(!a.bag.impactTime)push(a,x,z,-gap)
 if(!b.bag.impactTime)push(b,x,z,gap)
 overlap=true
 const hit=(a.velocity.x-b.velocity.x)*x+(a.velocity.z-b.velocity.z)*z
 if(hit<=0)continue
 const imp=hit*.64
 if(!a.bag.impactTime)impulse(a,-x,-z,imp/a.weight,hit/a.weight)
 if(!b.bag.impactTime)impulse(b,x,z,imp/b.weight,hit/b.weight)
 if(hit>.85)hits++
 }
 if(!overlap)break
 }
 return hits
}
