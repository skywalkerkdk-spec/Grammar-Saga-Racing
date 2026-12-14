import {studentName} from './student'
import {showReport} from './sheet'
import {$,input} from './input'
import {course,title} from './courses'
import * as sound from './sound'
import {names} from './portraits'
export const online=location.pathname.endsWith('/online.html')
let ws:WebSocket,seq=0,closed=false,ready=false,retries=0
let session:{code:string,token:string}|null=null
export let me=0
export let roster:{name?:string,no:number,driver:number,ready:boolean,connected:boolean}[]=[]
export type Snapshot={
 ended:boolean,remaining:number,cars:number[][],self:Record<string,number>,log?:any[],question?:any
}
function send(m:object){if(ws?.readyState===1)ws.send(JSON.stringify(m))}
export function recover(){send({op:'recover'})}
export function leave(){
 closed=true;send({op:'leave'});sessionStorage.removeItem('gs-session');ws?.close()
 location.href='./online.html?course='+course
}
export function init(driver:()=>number,update:(s:Snapshot)=>void){
 if(!online){
 $('multi').onclick=()=>{
 if(location.protocol==='file:'){alert('멀티플레이는 게임 서버 주소로 접속해 주세요.');return}
 location.href='./online.html'+location.search
 }
 return
 }
 const code=$('code') as HTMLInputElement,mode=$('mode') as HTMLSelectElement
 mode.onchange=()=>{}
 $('hostEntry').insertBefore($('options'),$('newRoom'))
 const student=$('student') as HTMLInputElement
 student.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)code.focus()}
 code.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('join').click()}
 $('multi').hidden=true;$('go').hidden=true;$('net').hidden=false
 $('panel').classList.add('online')
 $('panel').querySelector('p')!.textContent='캐릭터를 고르세요. 두 명 이상 모두 준비하면 출발합니다.'
 document.querySelector('h1')!.innerHTML='CLASS <em>RACING</em>'
 $('info').textContent='온라인 대전 · 2~26명'
 const notify=(s:string)=>{$('notice').textContent=s}
 const status=(s:string)=>{$('linkstate').textContent=s}
 function fail(message:string){
 closed=true;sessionStorage.removeItem('gs-session')
 if($('hud').hidden){notify(message);$('enter').hidden=true;$('leave').hidden=false}
 else status(message+' · 나가기를 눌러 주세요')
 }
 function connect(request:object){
 closed=false
 $('enter').hidden=true;$('leave').hidden=false
 notify('서버에 연결 중…')
 const socket=ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/race')
 socket.onopen=()=>send({op:'join',driver:driver(),...request})
 socket.onmessage=e=>{
 const m=JSON.parse(e.data)
 if(m.error){fail(m.error);ws.close();return}
 if(m.notice){notify(m.notice);return}
 if(m.op==='joined'){
 me=m.no;seq=m.seq;retries=0
 session={code:m.code,token:m.token}
 sessionStorage.setItem('gs-session',JSON.stringify(session))
 history.replaceState(null,'','?course='+course)
 $('room').textContent=m.code
 $('myNumber').textContent='내 번호 '+me+'번 · '+m.name
 $('match').textContent=title+' · '+(m.english?'영어 그랑프리':'스피드전')
 $('waiting').hidden=false;status('');notify('')
 for(const id of ['options','selection','roster','info'])$(id).style.display='none'
 }
 if(m.op==='lobby'){
 roster=m.roster
 ready=!!roster.find(x=>x.no===me)?.ready
 $('ready').textContent=ready?'준비 취소':'준비'
 $('launch').hidden=m.host!==me
 ;($('launch') as HTMLButtonElement).disabled=roster.length<2||!roster.every(x=>x.ready&&x.connected)
 $('members').replaceChildren(...roster.map(x=>{
 const b=document.createElement('span')
 b.textContent=(x.no===m.host?'★ ':'')+x.no+'번 '+(x.name||names[x.driver])+(!x.connected?' · 재접속':x.ready?' ✓':'')
 b.className=x.ready&&x.connected?'yes':''
 return b
 }))
 $('total').textContent=roster.length+'/26명 · 준비 '+roster.filter(x=>x.ready&&x.connected).length+'명'
 }
 if(m.op==='report')showReport(m,()=>send({op:'end'}))
 if(m.op==='state')update(m)
 }
 socket.onclose=e=>{
 if(closed)return
 if(e.code===4000)return fail('방이 만료되었습니다.')
 if(!session||retries++>=15)return fail('서버에 연결할 수 없습니다.')
 status('재접속 중…');notify('재접속 중…')
 setTimeout(()=>{if(!closed&&session)connect(session)},1500)
 }
 }
 $('newRoom').onclick=()=>connect({create:true,course,english:mode.value==='english'})
 $('join').onclick=()=>{
 const name=studentName(student.value)
 if(!name){notify('이름 또는 별명을 1~12자로 입력하세요. 첫 글자는 문자나 숫자로 시작하세요.');student.focus();return}
 const value=code.value.trim()
 if(!/^\d{6}$/.test(value)){notify('6자리 방 코드를 입력하세요.');return}
 if(Number(value[0])!==course){sessionStorage.setItem('gs-transfer',JSON.stringify({name,code:value}));location.search='?course='+value[0]+'&join='+value;return}
 connect({code:value,name})
 }
 $('leave').onclick=leave
 $('ready').onclick=()=>{sound.enable();send({op:'ready',value:!ready})}
 $('launch').onclick=()=>{sound.enable();send({op:'start'})}
 $('solo').onclick=()=>{location.href='./?course='+course}
 const join=new URLSearchParams(location.search).get('join')
 try{session=JSON.parse(sessionStorage.getItem('gs-session')||'null')}catch{}
 const transfer=sessionStorage.getItem('gs-transfer')
 sessionStorage.removeItem('gs-transfer')
 if(join){
 session=null;code.value=join
 const pending=transfer&&JSON.parse(transfer)
 if(pending?.code===join){student.value=pending.name;$('join').click()}
 else student.focus()
 }
 else if(session){
 if(Number(session.code[0])!==course)location.search='?course='+session.code[0]
 else connect(session)
 }
 setInterval(()=>{
 if(!closed&&!$('hud').hidden&&ws?.readyState===1&&ws.bufferedAmount<8192)
 send({op:'input',seq:++seq,turn:input.turn,brake:input.brake||document.hidden||!!document.querySelector('dialog[open]'),slide:input.slide,fire:input.fire})
 },33)
}
