// Qualifier (before the start) and autopilot booster questions: the screens only.
// Grading happens on the server online, or in main.ts for a local race; callers pass the answer functions.
import {$} from './input'
type Q={type:string,prompt:string,choices:string[]}

const bold=(s:string)=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c]!).replace(/\[([^\]]+)\]/g,'<b>$1</b>').replace(/_{3,}/g,'<u>　　　</u>')
const label=(q:Q)=>q.type==='ox'?'O / X':q.type==='vocab'?'뜻 고르기':'빈칸 채우기'

// ---- Qualifier ----
let qualifyTimer:ReturnType<typeof setInterval>|undefined
let qualify:{questions:Q[],k:number,ok:number,end:number,answer:(k:number,pick:string)=>void,busy:boolean}|null=null
export function startQualify(questions:Q[],ms:number,answer:(k:number,pick:string)=>void,watch=false){
 const box=$('qualify')
 box.hidden=false
 qualify={questions,k:0,ok:0,end:performance.now()+ms,answer,busy:false}
 $('qualifyDone').hidden=true;$('qualifyCard').hidden=watch
 if(watch){$('qualifyDone').hidden=false;$('qualifyDone').textContent='학생들이 예선 문제를 푸는 중입니다…'}
 else showQualify()
 clearInterval(qualifyTimer)
 qualifyTimer=setInterval(()=>{
  if(!qualify)return
  const left=Math.max(0,qualify.end-performance.now())
  $('qualifyTime').textContent=Math.ceil(left/1000)+'초'
  ;($('qualifyBar') as HTMLElement).style.width=(left/ms*100)+'%'
  if(left<=0)clearInterval(qualifyTimer)
 },100)
}
function showQualify(){
 if(!qualify)return
 const {questions,k,ok}=qualify
 $('qualifyCount').textContent=Math.min(k+1,questions.length)+' / '+questions.length+'　·　맞힘 '+ok
 if(k>=questions.length){
  $('qualifyCard').hidden=true;$('qualifyDone').hidden=false
  $('qualifyDone').textContent='예선 완료! '+questions.length+'문제 중 '+ok+'개 정답 · 친구들을 기다리는 중…'
  return
 }
 const q=questions[k]
 $('qualifyType').textContent=label(q)
 $('qualifyPrompt').innerHTML=bold(q.prompt)
 const row=$('qualifyChoices');row.innerHTML=''
 q.choices.forEach((c,i)=>{
  const b=document.createElement('button');b.textContent=c;b.dataset.k=String(i)
  b.onclick=()=>pickQualify(c)
  row.append(b)
 })
}
function pickQualify(pick:string){
 if(!qualify||qualify.busy||qualify.k>=qualify.questions.length)return
 qualify.busy=true
 qualify.answer(qualify.k,pick)
}
export function qualifyResult(ok:boolean,answer:string){
 if(!qualify)return
 const buttons=[...$('qualifyChoices').querySelectorAll('button')]
 for(const b of buttons){if(b.textContent===answer)b.classList.add('right');else if(!ok)b.classList.add('wrong')}
 if(ok)qualify.ok++
 setTimeout(()=>{if(!qualify)return;qualify.k++;qualify.busy=false;showQualify()},ok?350:900)
}
export function gridResult(place:number|null,ok:number,of:number,total:number){
 clearInterval(qualifyTimer)
 $('qualifyCard').hidden=true;$('qualifyDone').hidden=false
 $('qualifyDone').innerHTML=place?'<b>예선 '+place+'위</b> / '+total+'　·　'+of+'문제 중 '+ok+'개 정답<br>'+place+'번째 자리에서 출발합니다!':'예선 끝 · 곧 출발합니다!'
 setTimeout(endQualify,2600)
}
export function endQualify(){clearInterval(qualifyTimer);qualify=null;$('qualify').hidden=true}
export const qualifying=()=>!!qualify
addEventListener('keydown',e=>{
 if(!qualify||qualify.busy)return
 const n=['1','2','3','4'].indexOf(e.key),buttons=$('qualifyChoices').querySelectorAll('button')
 const k=e.key==='ArrowLeft'||e.key==='a'?0:e.key==='ArrowRight'||e.key==='d'?1:n
 if(k>=0&&buttons[k]){e.preventDefault();pickQualify(buttons[k].textContent!)}
})

// ---- Autopilot booster ----
let quick:{q:Q,end:number,frames:number,answer:(pick:string)=>void,busy:boolean}|null=null
let quickTimer:ReturnType<typeof setInterval>|undefined
let request:()=>void=()=>{}
export let boosterHits=0
export function bindQuick(ask:()=>void){request=ask}
export function quickOpen(){return !!quick}
export function showQuick(q:Q,frames:number,answer:(pick:string)=>void){
 quick={q,end:performance.now()+frames*1000/60,frames,answer,busy:false}
 $('quickCard').hidden=false;$('quickCard').className=''
 $('quickType').textContent='🤖 자동 주행 중 · '+label(q)
 $('quickPrompt').innerHTML=bold(q.prompt)
 const row=$('quickChoices');row.innerHTML=''
 q.choices.forEach(c=>{const b=document.createElement('button');b.textContent=c;b.onclick=()=>pickQuick(c);row.append(b)})
 document.body.classList.add('autopilot')
 clearInterval(quickTimer)
 quickTimer=setInterval(()=>{
  if(!quick)return
  const left=Math.max(0,quick.end-performance.now())
  ;($('quickBar') as HTMLElement).style.width=(left/(quick.frames*1000/60)*100)+'%'
 },50)
}
function pickQuick(pick:string){
 if(!quick||quick.busy)return
 quick.busy=true;quick.answer(pick)
}
export function quickResult(ok:boolean,answer:string,timeout=false){
 if(!$('quickCard').hidden&&quick){
  for(const b of $('quickChoices').querySelectorAll('button')){if(b.textContent===answer)b.classList.add('right');else if(!ok)b.classList.add('wrong')}
 }
 if(ok)boosterHits++
 quick=null;clearInterval(quickTimer);document.body.classList.remove('autopilot')
 $('quickCard').className=ok?'good':'bad'
 $('quickType').textContent=ok?'정답! 부스터 발사 🚀':timeout?'시간 초과 · 정답: '+answer:'아쉬워요 · 정답: '+answer
 setTimeout(()=>{if(!quick)$('quickCard').hidden=true},ok?700:1300)
 $('quickHits').textContent=String(boosterHits)
}
export function resetQuick(){quick=null;boosterHits=0;clearInterval(quickTimer);$('quickCard').hidden=true;document.body.classList.remove('autopilot');$('quickHits').textContent='0'}
export function setQuickEnabled(on:boolean){($('quickBtn') as HTMLButtonElement).disabled=!on||!!quick}
$('quickBtn').addEventListener('click',()=>{if(!quick)request()})
addEventListener('keydown',e=>{
 if(qualify)return
 if(!quick){if((e.key==='q'||e.key==='Q')&&!($('quickBtn') as HTMLButtonElement).disabled&&!$('hud').hidden){e.preventDefault();request()};return}
 if(quick.busy)return
 const buttons=$('quickChoices').querySelectorAll('button')
 const k=e.key==='ArrowLeft'||e.key==='a'||e.key==='A'||e.key==='1'?0:e.key==='ArrowRight'||e.key==='d'||e.key==='D'||e.key==='2'?1:-1
 if(k>=0&&buttons[k]){e.preventDefault();e.stopPropagation();pickQuick(buttons[k].textContent!)}
},true)
