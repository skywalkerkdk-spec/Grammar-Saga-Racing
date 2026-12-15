import {categories,categoryNames,difficulty,instructions,levels} from './levels'
import {courses,course,title,signatures} from './courses'
import {N,road} from './track'
import {dealField,dealShort,lane,PER_LAP,type Question} from './learning'
import {showGate} from './world'
import {$} from './input'
import type {Race} from './race'
const menu=$('course') as HTMLSelectElement,mode=$('mode') as HTMLSelectElement
courses.forEach(([name],i)=>menu.add(new Option(String(i+1).padStart(2,'0')+' '+name,String(i))))
menu.value=String(course)
mode.value=new URLSearchParams(location.search).get('mode')==='speed'?'speed':'english'
const level=$('level') as HTMLSelectElement
level.value=String(difficulty(Number(new URLSearchParams(location.search).get('level'))))
export const getLevel=()=>difficulty(Number(level.value))
menu.onchange=()=>{
 const params=new URLSearchParams(location.search)
 params.set('level',level.value)
 params.set('course',menu.value);params.set('mode',mode.value)
 location.search=params.toString()
}
const hint=()=>{$('difficulty').hidden=mode.value!=='english';if(location.pathname.endsWith('/online.html'))return;$('info').textContent=signatures[course]+' · '+N.toLocaleString()+' m · 3 LAP'+(mode.value==='english'?' · 25대 · '+levels[getLevel()]:' · 25대 스피드전')}
mode.onchange=level.onchange=hint;hint()
const xs=road.map(q=>q.p.x),zs=road.map(q=>q.p.z)
const left=Math.min(...xs),top=Math.min(...zs)
const zoom=207/Math.max(Math.max(...xs)-left,Math.max(...zs)-top)
export const mx=(x:number)=>16+(x-left)*zoom,mz=(z:number)=>16+(z-top)*zoom
export function begin(racers:Race[],practice?:Question[]){
 if(practice){
 // Bots need only the lane count and an independent target, never more bank entries.
 racers.forEach((r,i)=>r.lesson.deck=i?practice.map(q=>({...q,choices:[...q.choices].reverse(),answer:q.choices[Math.floor(Math.random()*q.choices.length)]})):practice)
 $('review').hidden=true
 return
 }
 const decks=mode.value==='english'?dealField(crypto.getRandomValues(new Uint32Array(1))[0],racers.length,getLevel()):[]
 racers.forEach((r,i)=>r.lesson.deck=decks[i]??[])
 if(decks.length)racers[0].lesson.short=dealShort(crypto.getRandomValues(new Uint32Array(1))[0],getLevel(),60)
 $('review').hidden=true
}
const preview=$('route') as HTMLCanvasElement
const brush=preview.getContext('2d')!
brush.lineWidth=7;brush.strokeStyle='#71e2ff';brush.beginPath()
for(const q of road)brush.lineTo(mx(q.p.x),mz(q.p.z))
brush.closePath();brush.stroke()
brush.fillStyle='#ffae42'
for(const q of road)if(q.w<4.5)brush.fillRect(mx(q.p.x)-2,mz(q.p.z)-2,4,4)
brush.fillStyle='#ffce37';brush.beginPath();brush.arc(mx(road[0].p.x),mz(road[0].p.z),10,0,Math.PI*2);brush.fill()
let shown=''
export function quiz(r:Race,racing:boolean){
 const l=r.lesson,q=l.active,k=l.log.length%PER_LAP
 const visible=racing&&l.zone(r.i,r.lap.number)
 const choice=visible?lane(r.side,q.choices.length):-1
 showGate(visible?k:-1,visible?q.choices:[],choice)
 const box=$('quiz')
 const prev=l.log.at(-1)
 const html=visible?'<b>'+levels[q.grade]+' · '+instructions[categories.indexOf(q.type)]+'　'+(l.log.length+1)+'/'+PER_LAP*3+'　·　'+Math.max(0,l.gate-r.i)+' m · 개인 문제</b><div>'+q.prompt.replace(/\[([^\]]+)\]/g,'<mark>$1</mark>')+'</div><section>'+q.choices.map((x,i)=>'<span class="'+(choice===i?'chosen':'')+'">'+x.replace(/\[([^\]]+)\]/g,'<mark>$1</mark>')+'</span>').join('')+'</section>':racing&&prev&&l.effect?'<b>'+(prev.ok?'정답 · 가속':'오답 · 감속')+'</b><div>'+prev.q.solution+'</div>':''
 if(html!==shown){box.innerHTML=html;shown=html}
 document.body.classList.toggle('asking',!!html)
}
export function results(r:Race){
 const log=r.lesson.log
 if(!log.length)return
 const review=$('review')
 review.hidden=false;review.replaceChildren()
 const missed=log.filter(a=>!a.ok)
 const score=document.createElement('div')
 score.textContent='정답 '+(log.length-missed.length)+' / '+log.length+'　'+categoryNames.map((x,i)=>[x,log.filter(a=>a.q.type===categories[i]&&a.ok).length,log.filter(a=>a.q.type===categories[i]).length] as const).filter(c=>c[2]).map(([x,n,d])=>x+' '+n+'/'+d).join(' · ')
 review.append(score)
 const detail=document.createElement('details')
 detail.innerHTML='<summary>정답과 해설 보기</summary>'+log.map(({q,pick,ok})=>'<article>'+(ok?'✓ ':'✗ ')+levels[q.grade]+' · '+q.prompt+'<br>내 답 '+pick+' · 정답 '+q.answer+'<br>'+q.solution+'<br>'+q.why+'</article>').join('')
 review.append(detail)
 if(!missed.length)return
 const retry=document.createElement('section')
 review.append(retry)
 let index=0,points=0
 function next(){
 retry.replaceChildren()
 if(index===missed.length){retry.textContent='복습 완료 '+points+' / '+index;return}
 const {q}=missed[index]
 retry.textContent='오답 복습 · '+instructions[categories.indexOf(q.type)]+' '+q.prompt
 for(const x of q.choices){
 const b=document.createElement('button');b.textContent=x
 b.onclick=()=>{
 const correct=x===q.answer
 if(correct)points++
 index++;retry.textContent=(correct?'정답! ':'다시 확인해요. ')+q.solution+' '+q.why
 const go=document.createElement('button');go.textContent='다음';go.onclick=next;retry.append(go)
 }
 retry.append(b)
 }
 }
 next()
}
