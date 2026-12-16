// Qualifier (before the start) and autopilot booster questions: the screens only.
// Grading happens on the server online, or in main.ts for a local race; callers pass the answer functions.
import {$} from './input'
type Q={type:string,prompt:string,choices:string[],say?:string}

const bold=(s:string)=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c]!).replace(/\[([^\]]+)\]/g,'<b>$1</b>').replace(/_{3,}/g,'<u>　　　</u>')
const labels:Record<string,string>={ox:'O / X',vocab:'뜻 고르기',sound:'색칠한 부분의 소리는?',voice:'목(성대) 울림',listen:'🔊 잘 듣고 고르기',same:'같은 소리 찾기',odd:'다른 소리 찾기'}
const label=(q:Q)=>labels[q.type]||'빈칸 채우기'
// Listening questions are read aloud on the student's own device; the prompt can be tapped to hear it again.
function speak(q:Q){
 if(q.type!=='listen'||!q.say||!('speechSynthesis' in window))return
 try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(q.say);u.lang='en-US';u.rate=.85;speechSynthesis.speak(u)}catch{}
}
function fill(row:HTMLElement,q:Q,pick:(c:string)=>void,numbered=false){
 row.innerHTML='';row.dataset.n=String(q.choices.length)
 q.choices.forEach((c,i)=>{
  const b=document.createElement('button');b.innerHTML=bold(c);b.dataset.c=c;b.dataset.k1=String(i+1);if(numbered)b.dataset.k=String(i)
  b.onclick=()=>pick(c)
  row.append(b)
 })
}

// ---- Qualifier ----
let qualifyTimer:ReturnType<typeof setInterval>|undefined
let qualify:{questions:Q[],k:number,ok:number,end:number,answer:(k:number,pick:string)=>void,busy:boolean}|null=null
export function startQualify(questions:Q[],ms:number,answer:(k:number,pick:string)=>void,watch=false,from=0,score=0){
 const box=$('qualify')
 box.hidden=false
 qualify={questions,k:from,ok:score,end:performance.now()+ms,answer,busy:false}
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
 $('qualifyPrompt').onclick=()=>speak(q)
 fill($('qualifyChoices'),q,pickQualify,true)
 speak(q)
}
function pickQualify(pick:string){
 if(!qualify||qualify.busy||qualify.k>=qualify.questions.length)return
 qualify.busy=true
 qualify.answer(qualify.k,pick)
}
export function qualifyResult(ok:boolean,answer:string){
 if(!qualify)return
 const buttons=[...$('qualifyChoices').querySelectorAll('button')]
 for(const b of buttons){if(b.dataset.c===answer)b.classList.add('right');else if(!ok)b.classList.add('wrong')}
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
 if(k>=0&&buttons[k]){e.preventDefault();pickQualify(buttons[k].dataset.c!)}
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
 $('quickPrompt').onclick=()=>speak(q)
 fill($('quickChoices'),q,pickQuick)
 speak(q)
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
  for(const b of $('quickChoices').querySelectorAll('button')){if(b.dataset.c===answer)b.classList.add('right');else if(!ok)b.classList.add('wrong')}
 }
 if(ok)boosterHits++
 quick=null;clearInterval(quickTimer);document.body.classList.remove('autopilot')
 $('quickCard').className=ok?'good':'bad'
 $('quickType').innerHTML=ok?'정답! 부스터 발사 🚀':(timeout?'시간 초과 · 정답: ':'아쉬워요 · 정답: ')+bold(answer)
 setTimeout(()=>{if(!quick)$('quickCard').hidden=true},ok?700:1300)
 $('quickHits').textContent=String(boosterHits)
}
export function quickCancel(){
 if(!quick)return
 quick=null;clearInterval(quickTimer);document.body.classList.remove('autopilot')
 $('quickCard').className='';$('quickType').textContent='문제 구간이 나와서 다음에 다시 나와요 (오답 아님)'
 setTimeout(()=>{if(!quick)$('quickCard').hidden=true},1100)
}
export function resetQuick(){quick=null;boosterHits=0;clearInterval(quickTimer);$('quickCard').hidden=true;document.body.classList.remove('autopilot');$('quickHits').textContent='0'}
export function setQuickEnabled(on:boolean){($('quickBtn') as HTMLButtonElement).disabled=!on||!!quick}
$('quickBtn').addEventListener('click',()=>{if(!quick)request()})
addEventListener('keydown',e=>{
 if(qualify)return
 if(!quick){if((e.key==='q'||e.key==='Q')&&!($('quickBtn') as HTMLButtonElement).disabled&&!$('hud').hidden){e.preventDefault();request()};return}
 if(quick.busy)return
 const buttons=$('quickChoices').querySelectorAll('button')
 const k=e.key==='ArrowLeft'||e.key==='a'||e.key==='A'?0:e.key==='ArrowRight'||e.key==='d'||e.key==='D'?1:['1','2','3','4'].indexOf(e.key)
 if(k>=0&&buttons[k]){e.preventDefault();e.stopPropagation();pickQuick(buttons[k].dataset.c!)}
},true)
