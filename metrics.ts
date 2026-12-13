import {road,N,at,gates} from './track.ts'
import {course} from './courses.ts'
let turn=0,min=1e4,idx=0,straight=0,longest=0,run=0,near=1e4,pair=[0,0]
for(let i=0;i<N;i++){
 const k=Math.abs(Math.sin(at(i+1).yaw-at(i).yaw))
 turn+=k
 if(k<.003){straight++;longest=Math.max(longest,++run)}else run=0
 if(1/k<min){min=1/k;idx=i}
 for(let j=i+56;j<i+N-56;j+=4){
 const dist=at(j).p.distanceTo(at(i).p)
 if(dist<near){near=dist;pair=[i,j%N]}
 }
}
console.log(course,N,Math.round(turn*57),Math.round(straight/N*100),longest,Math.round(min),idx,Math.round(near),pair,at(idx).p.toArray().map(Math.round))
