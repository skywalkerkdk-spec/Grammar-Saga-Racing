import {Vector3 as V,CatmullRomCurve3} from 'three'
import {course,routes} from './courses.ts'
const points=[[0,0],[0,-46],...routes.flat()]
const raw=new CatmullRomCurve3(points.map(([x,z])=>new V(x,0,z)),true)
raw.arcLengthDivisions=6000
// Smooth the tightest joins before constructing the final metre samples.
const count=Math.round(raw.getLength()/3)
const guide=Array.from({length:count},(_,i)=>raw.getPointAt(i/count))
const smoothed=guide.map((_,i)=>{
 const p=new V()
 let weight=0
 for(let j=-13;j<=13;j++){
 const w=Math.exp(-j*j/32)
 p.addScaledVector(guide[(i+j+count)%count],w)
 weight+=w
 }
 return p.divideScalar(weight)
})
const curve=new CatmullRomCurve3(smoothed,true)
curve.arcLengthDivisions=6000
export const N=Math.round(curve.getLength()), wrap=(i:number)=>(i%N+N)%N
function closest(x:number,z:number){
 let result=0,min=Infinity
 for(let i=0;i<N;i++){
 const d=curve.getPointAt(i/N).distanceToSquared(new V(x,0,z))
 if(d<min){min=d;result=i}
 }
 return result
}
export const gates=routes.slice(0,3).map(part=>{
 const [x,z]=part[part.length-2]
 return closest(x,z)
})
// Two questions per approach: a first gate 110 m before each original gate, then the gate itself (6 per lap).
export const QUIZ_APPROACH=110
export const quizGates=gates.flatMap(g=>[g-QUIZ_APPROACH,g])
export const bridgeEnd=gates[1]+7
export const jumpAt=gates[1]-310
// Keep takeoff, landing and special pavement outside the 220 m question approaches.
const [first,second,third]=gates
export const profiles=[
 // surface, tint, second tunnel length, rolling hill amplitude, wave length, extra launches
 ['돌길',0x967866,52,2,152,[N-164]],
 ['물길',0x248fcb,76,3,198,[first+176,N-182]],
 ['빙판',0x80dafa,142,4,216,[third+198]],
 ['모래',0xe89644,62,3,98,[first+162,first+222,N-196]],
 ['마력로',0x4340b8,96,8,260,[second+212,N-252]],
 ['용암석',0xb13525,108,7,226,[first+196,third+220,N-211]],
 ['흙길',0x916044,85,4,165,[second+178]],
 ['슬라임',0x72cf52,124,3,142,[first+184,third+165,third+224]],
 ['자갈',0x95635b,68,9,282,[first+212,second+210,N-246]],
 ['물길',0x248fcb,88,2,145,[first+178,N-190]]
] as const
export const [surface,tint,tunnelLength,amplitude,wavelength,extraJumps]=profiles[course]
export const jumps=[jumpAt,...extraJumps]
const tunnelStart=course%2?third+52:first+48
const patches=[first+112,second+125,third+116]
const inTunnel=(i:number)=>i>=bridgeEnd&&i<bridgeEnd+49||i>=tunnelStart&&i<tunnelStart+tunnelLength
// Choose an inside line on a sustained bend away from pads and the quiz approach.
function chooseFork(){
 let best=-Infinity,center=222,sign=1
 for(let i=220;i<=first-300;i++){
 const heading=(offset:number)=>curve.getTangentAt((i+offset)/N)
 const a=heading(-24),b=heading(24)
 const turn=Math.atan2(a.x*b.z-a.z*b.x,a.dot(b))
 let peak=0
 for(let j=-32;j<=32;j+=4)peak=Math.max(peak,heading(j).angleTo(heading(j+4)))
 const score=Math.abs(turn)-Math.max(0,peak-.16)*15
 if(score>best){best=score;center=i;sign=Math.sign(turn)||1}
 }
 return {center,sign}
}
export const fork=chooseFork()
export const road=Array.from({length:N},(_,i)=>{
 const p=curve.getPointAt(i/N),t=curve.getTangentAt(i/N)
 const ramp=(a:number)=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,a)))
 const [first,second,third]=gates
 const hill=(a:number,b:number)=>ramp((i-a)/130)-ramp((i-b)/130)
 p.y=(12+course%4*4)*hill(first+36,second+14)+(5+course%3*3)*hill(third+25,N-148)
 const envelope=ramp((i-60)/110)*ramp((N-i-40)/100)
 p.y+=amplitude*envelope*(1-Math.cos(2*Math.PI*i/wavelength))/2
 // A rounded crest under each jump also allows slow or reversing cars to cross.
 for(const launch of jumps)p.y+=1.55*(ramp((i-launch+16)/18)-ramp((i-launch-2)/22))
 const terrain=patches.some(start=>i>=start&&i<start+42)
 const openness=Math.max(...gates.map(b=>Math.min(ramp((i-b+115)/45),ramp((b+58-i)/48))))
 const start=Math.max(1-ramp((i-31)/49),1-ramp((N-i-15)/43))
 const phase=i/N*Math.PI*2
 const wave=(1+Math.cos((8+course%5)*phase+course*2.3+1.8*Math.sin(phase*4)))/2
 const pinch=ramp((wave-.38)/.52)*(1-start)*(1-openness)
 const base=6.2+.65*Math.cos(phase*5+course)
 const narrow=[4.3,4.1,3.6,3.9,3.45,3.25,3.2,3.3,3.05,3.1][course]
 const normal=base+(narrow-base)*pinch+(11-base)*openness+(8-base)*start
 const span=Math.abs(i-fork.center)
 const split=span<=24?fork.sign:0
 const widen=ramp((52-span)/25)
 const w=normal+(9.5-normal)*widen
 const shoulder=4-2.65*pinch
 return {p,t,w,split,terrain,tunnel:inTunnel(i),shoulder,limit:w+shoulder-.96,r:new V(-t.z,0,t.x),yaw:Math.atan2(t.x,-t.z)}
})
export const at=(i:number)=>road[wrap(i)]
export function nearest(p:V,i:number){
 let best=i,min=Infinity
 for(let j=i-12;j<=i+12;j++){
 const q=at(j).p,d=(q.x-p.x)**2+(q.z-p.z)**2
 if(d<min){min=d;best=j}
 }
 return wrap(best)
}
export const pads=[170,gates[0]+85,gates[1]-265,gates[1]+94,gates[2]-270,gates[2]+96,N-105]
