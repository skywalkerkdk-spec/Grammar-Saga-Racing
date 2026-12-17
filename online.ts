import qrcode from 'qrcode-generator'
import {picture} from './media.ts'
import {aiLabels} from './ai'
import type {Bag,Hazard} from './items'
import {levels} from './levels'
import {tracks} from './playlist'
import {studentName,teamColors} from './student'
import {showReport} from './sheet'
import {$,input} from './input'
import {course,title} from './courses'
import {setupMiniGame,stopMiniGame} from './minigame'
import * as sound from './sound'
import {names} from './portraits'
import * as drills from './drills'
export const hosted=location.pathname.endsWith('/online.html')
export let online=hosted
export let aiCount=24,aiSkill=0
let ws:WebSocket,seq=0,closed=false,ready=false,retries=0,pendingWatch=false
let session:{code:string,token:string}|null=null
export let me=0,teacher=false,classroom=false
export let myTeam=0
export let watching=false
let hostNo=0,myName=''
export const amHost=()=>online&&hostNo===me
export function rematch(course:number){send({op:'rematch',course})}
export function setWatch(value:boolean){send({op:'watch',value})}
export let roster:{bot?:boolean,watch?:boolean,team:number,name?:string,no:number,driver:number,ready:boolean,connected:boolean}[]=[]
export type Snapshot={
 watch?:boolean,ticks?:number,
 receipt?:string,bag?:Bag,hazards?:Hazard[],ended:boolean,remaining:number,cars:number[][],self:Record<string,number>,log?:any[],question?:any
}
// Download the kart pictures while everyone is still in the waiting room, not all at once at the start signal
const fetched=new Set<number>()
function prefetch(drivers:number[]){
 for(const d of drivers){
  if(fetched.has(d)||!Number.isInteger(d))continue
  fetched.add(d)
  const id=String(d).padStart(2,'0')
  for(let k=0;k<5;k++)for(const end of ['','m'])picture('karts/'+id+'_'+k+end+'.webp')
 }
}
function send(m:object){if(ws?.readyState===1)ws.send(JSON.stringify(m))}
export function useItem(index:number){send({op:'item',index})}
export function recover(){send({op:'recover'})}
export function leave(){
 closed=true;$('roomBadge').hidden=true;send({op:'leave'});sessionStorage.removeItem('gs-session');ws?.close()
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
 // Arrived from the teacher's QR: room code is ready, the student only types a name
 const invited=new URLSearchParams(location.search).get('room')
 if(invited&&/^\d{6}$/.test(invited)){code.value=invited;setTimeout(()=>($('student') as HTMLInputElement).focus(),300)}

 $('hostEntry').insertBefore($('options'),$('newRoom'))
 setupMiniGame()
 try{($('teacherPin') as HTMLInputElement).value=localStorage.getItem('gs-teacher-pin')||''}catch{}
 const student=$('student') as HTMLInputElement
 student.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)code.focus()}
 code.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('join').click()}
 $('multi').hidden=true;$('go').hidden=true;$('net').hidden=false
 $('panel').classList.add('online')

 document.querySelector('h1')!.innerHTML='GRAMMAR<br>SAGA <em>RACING</em>'
 $('info').textContent='온라인 대전 · 2~26명'
 const team=$('team') as HTMLSelectElement
 const verified=$('verified') as HTMLInputElement
 let teams=false,previous=''
 function updateTeam(){team.hidden=!(code.value.length===6&&Number(code.value[1])>=6)}
 code.oninput=updateTeam
 const notify=(s:string)=>{$('notice').textContent=s}
 const status=(s:string)=>{$('linkstate').textContent=s}
 function fail(message:string){
 closed=true;$('roomBadge').hidden=true;sessionStorage.removeItem('gs-session')
 if($('hud').hidden){notify(message);$('enter').hidden=true;$('leave').hidden=false}
 else status(message+' · 나가기를 눌러 주세요')
 }
 function connect(request:object){
 online=true
 $('escAction').textContent='나가기'
 closed=false
 $('enter').hidden=true;$('leave').hidden=false
 notify('서버에 연결 중…')
 const socket=ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/race')
 socket.onopen=()=>send({op:'join',driver:driver(),...request})
 socket.onmessage=e=>{
 const m=JSON.parse(e.data)
 if(m.error){fail(m.error);ws.close();return}
 if(m.notice){notify(m.notice);const b=$('rematchGo') as HTMLButtonElement;b.disabled=false;b.textContent='이 맵으로 다시 하기';if(!$('rematch').hidden)$('info').textContent=m.notice;return}
 if(m.op==='joined'){
 drills.bindQuick(()=>send({op:'quick'}));document.body.classList.toggle('noQuiz',!m.english)
 sound.prepareMusic(m.music)
 $('musicTitle').textContent='♫ '+tracks.find(t=>t.id===m.music)?.title
 teams=m.teams;myTeam=m.team;aiSkill=m.aiSkill??0;myName=m.name
 if(pendingWatch){pendingWatch=false;send({op:'watch',value:true})}
 me=m.no;teacher=!!m.teacher;document.body.classList.toggle('teacher',teacher);classroom=!!m.classroom;seq=m.seq;retries=0
 session={code:m.code,token:m.token}
 sessionStorage.setItem('gs-session',JSON.stringify(session))
 history.replaceState(null,'','?course='+course)
 $('room').textContent=m.code
 // Stays on the race screen so a student who dropped out can come back with the same code
 $('roomBadge').innerHTML='방 코드 <b>'+m.code+'</b>';$('roomBadge').hidden=false
 // Big QR for the teacher's screen: opens this page with the room code filled in
 if(teacher){
  const qr=qrcode(0,'M');qr.addData(location.origin+location.pathname+'?room='+m.code);qr.make()
  $('roomQR').innerHTML=qr.createSvgTag({cellSize:8,margin:0,scalable:true})
 }else $('roomQR').innerHTML=''
 $('myNumber').textContent='내 번호 '+me+'번 · '+m.name+(myTeam?' · '+myTeam+'팀':'')
 $('roomKind').textContent=classroom?'🏫 수업 방 · 코인 정상 지급':'🎮 자유 방 · 코인은 싱글과 같아요 (정답당 1 C, 하루 30 C)'
 $('match').textContent=(teams?'팀전 · ':'개인전 · ')+title+' · '+(m.english?'영어 그랑프리 · '+levels[m.level]:'스피드전')+(m.aiCount?' · AI '+m.aiCount+'대 ('+aiLabels[aiSkill]+')':'')
 $('waiting').hidden=false;status('');notify('')
 for(const id of ['options','selection','info'])$(id).style.display='none'
 }
 if(m.op==='lobby'){
 roster=m.roster;hostNo=m.host
 dispatchEvent(new CustomEvent('gs-roster',{detail:roster.map(x=>x.driver)}))
 document.body.classList.toggle('teacher',teacher||hostNo===me)
 prefetch(roster.map(x=>x.driver))
 watching=!!roster.find(x=>x.no===me)?.watch
 ready=!!roster.find(x=>x.no===me)?.ready&&!watching
 $('watchToggle').hidden=m.host!==me
 $('watchToggle').textContent=watching?'🏁 직접 참여로 바꾸기':'📺 관전으로 바꾸기'
 $('ready').hidden=watching
 $('ready').textContent=ready?'준비 취소':'준비'
 $('launch').hidden=m.host!==me
 $('forceStart').hidden=m.host!==me||roster.every(x=>x.ready&&x.connected)
 const humans=roster.filter(x=>!x.bot),bots=roster.length-humans.length
 const key=roster.map(x=>x.no).join(',')
 if(key!==previous)verified.checked=false
 previous=key
 $('checkNames').hidden=!teacher
 const enough=!teams||new Set(roster.map(x=>x.team).filter(Boolean)).size>=2
 function refresh(){
 ;($('launch') as HTMLButtonElement).disabled=!enough||roster.filter(x=>!x.watch).length<2||!roster.every(x=>x.ready&&x.connected)||(teacher&&!verified.checked)
 ;($('forceStart') as HTMLButtonElement).disabled=!enough||roster.filter(x=>x.connected&&!x.watch).length<2||(teacher&&!verified.checked)
 }
 verified.onchange=refresh;refresh()
 const members=$('members')
 members.classList.toggle('grouped',teams)
 members.replaceChildren()
 const groups=new Map<number,HTMLElement>()
 if(teams)for(let i=0;i<=6;i++){
 const count=roster.filter(x=>x.team===i).length
 if(!count)continue
 const group=document.createElement('section')
 group.style.borderColor=teamColors[i]
 group.textContent=i?i+'팀 · '+count+'명':'선생님·AI · 팀 점수 제외'
 groups.set(i,group);members.append(group)
 }
 for(const x of roster){
 const b=document.createElement('span')
 b.textContent=x.bot?String(x.name):(x.no===m.host?'★ ':'')+x.no+'번 '+(x.name||names[x.driver])+(!x.connected?' · 재접속':x.watch?' · 📺 관전':x.ready?' ✓':'')
 b.className=x.ready&&x.connected?'yes':''
 ;(groups.get(x.team)||members).append(b)
 }
 $('total').textContent=humans.length+'/'+(26-bots)+'명'+(bots?' · AI '+bots+'대':'')+' · 준비 '+humans.filter(x=>x.ready&&x.connected).length+'명'+(!enough?' · 최소 두 팀 필요':'')
 }
 if(m.op==='podium'){
 $('teamResult').hidden=false
 $('teamResult').textContent='팀 최종 순위　'+m.scores.map((x:any)=>x.place+'위 '+x.team+'팀 '+x.score.toFixed(2)+'점').join('　')
 }
 if(m.op==='report')showReport(m,()=>send({op:'end'}))
 if(m.op==='qualify'){
  stopMiniGame()
  $('panel').style.display='none';$('hud').hidden=true
  drills.resetQuick();drills.bindQuick(()=>send({op:'quick'}))
  drills.startQualify(m.questions??[],m.until,(k,pick)=>send({op:'qa',k,pick}),!!m.watch,m.from??0,m.score??0)
 }
 if(m.op==='qres')drills.qualifyResult(m.ok,m.answer)
 if(m.op==='grid'){
  const mine=m.places.find((x:any)=>x.no===me)
  drills.gridResult(mine?.place??null,mine?.ok??0,m.of,m.places.length)
 }
 if(m.op==='quick')drills.showQuick(m.q,m.frames,pick=>send({op:'quickAnswer',pick}))
 if(m.op==='quickRes')m.cancel?drills.quickCancel():drills.quickResult(m.ok,m.answer,!!m.timeout)
 if(m.op==='state')update(m)
 if(m.op==='move'){
  // The teacher picked another course: go there and join the new room automatically
  closed=true;sessionStorage.removeItem('gs-session')
  sessionStorage.setItem('gs-transfer',JSON.stringify({name:myName,team:String(myTeam||''),code:m.code,hostKey:m.hostKey,watch:m.watch}))
  notify('다음 맵으로 이동합니다…');status('다음 맵으로 이동합니다…')
  location.href='./online.html?course='+m.code[0]+'&join='+m.code
 }
 }
 socket.onclose=e=>{
 if(closed)return
 if(e.code===4000)return fail('방이 만료되었습니다.')
 if(e.code===4002)return fail('다른 창이나 기기에서 다시 접속해서 이 화면은 끊겼어요.')
 if(!session||retries++>=15)return fail('서버에 연결할 수 없습니다.')
 status('재접속 중…');notify('재접속 중…')
 setTimeout(()=>{if(!closed&&session)connect(session)},1500)
 }
 }
 const ai=$('aiCount') as HTMLSelectElement
 const skill=$('aiSkill') as HTMLSelectElement
 let multiCount=0
 try{
 const saved=Number(localStorage.getItem('gs-ai-skill'))
 if(aiLabels[saved])aiSkill=saved
 }catch{}
 skill.value=String(aiSkill)
 skill.onchange=()=>{aiSkill=Number(skill.value);try{localStorage.setItem('gs-ai-skill',skill.value)}catch{}}
 try{aiCount=Math.min(24,Math.max(0,parseInt(localStorage.getItem('gs-ai')||'24')||0))}catch{}

 let format='individual'
 function selectFormat(value:string){
 format=value
 online=value!=='single'
 $('escAction').textContent=online?'나가기':'일시정지'
 for(const btn of document.querySelectorAll<HTMLButtonElement>('#formats button'))btn.setAttribute('aria-pressed',String(btn.dataset.play===value))
 $('guestEntry').hidden=!online
 $('aiRow').hidden=false
 const max=value==='teams'?23:24
 const count=online?Math.min(multiCount,max):aiCount
 if(ai.options.length!==max+1){
 ai.replaceChildren()
 for(let n=0;n<=max;n++)ai.add(new Option(n+'대',String(n)))
 }
 ai.value=String(count);skill.disabled=!count
 $('hostLabel').textContent=online?'선생님 · 새 경기':'나만의 경기'
 $('pinRow').hidden=!online
 $('fieldTotal').textContent=online?('사람 최대 '+(26-count)+'명'):'총 '+(aiCount+1)+'대'
 $('newRoom').textContent=online?'방 만들기':'출발 ▶'
 $('info').textContent=online?'온라인 대전 · 2~26명':'싱글모드 · 3 LAP · '+(aiCount?'AI '+aiCount+'대와 경쟁':'혼자 연습')
 notify('')
 const params=new URLSearchParams(location.search)
 params.set('play',value);history.replaceState(null,'','?'+params)
 }
 ai.onchange=()=>{
 if(online)multiCount=Number(ai.value)
 else{aiCount=Number(ai.value);try{localStorage.setItem('gs-ai',ai.value)}catch{}}
 selectFormat(format)
 }
 for(const btn of document.querySelectorAll<HTMLButtonElement>('#formats button'))btn.onclick=()=>selectFormat(btn.dataset.play!)
 const initial=new URLSearchParams(location.search)
 selectFormat(!initial.has('join')&&initial.get('play')==='single'?'single':initial.get('play')==='teams'?'teams':'individual')
 $('newRoom').onclick=()=>{
 if(!online){$('go').click();return}
 const pin=($('teacherPin') as HTMLInputElement).value.trim()
 try{if(pin)localStorage.setItem('gs-teacher-pin',pin);else localStorage.removeItem('gs-teacher-pin')}catch{}
 connect({create:true,pin,aiCount:Number(ai.value),aiSkill,level:Number(($('level') as HTMLSelectElement).value),teams:format==='teams',course,english:mode.value==='english'})
 }
 $('join').onclick=()=>{
 const name=studentName(student.value)
 if(!name){notify('학교 명단에 있는 본인 이름을 입력하세요. 숫자와 이모티콘은 사용할 수 없습니다.');student.focus();return}
 const value=code.value.trim()
 if(!/^\d{6}$/.test(value)){notify('6자리 방 코드를 입력하세요.');return}
 updateTeam()
 if(!team.hidden&&!team.value){notify('소속 팀을 선택하세요.');team.focus();return}
 if(Number(value[0])!==course){sessionStorage.setItem('gs-transfer',JSON.stringify({name,team:team.value,code:value}));location.search='?course='+value[0]+'&join='+value;return}
 connect({code:value,name,team:Number(team.value)})
 }
 $('leave').onclick=leave
 $('ready').onclick=()=>{sound.enable();sound.unlockMusic();send({op:'ready',value:!ready})}
 $('watchToggle').onclick=()=>send({op:'watch',value:!watching})
 $('launch').onclick=()=>{sound.enable();sound.unlockMusic();send({op:'start'})}
 $('forceStart').onclick=()=>{
  const waiting=roster.filter(x=>!x.bot&&x.connected&&!x.ready&&x.no!==me).length,gone=roster.filter(x=>!x.bot&&!x.connected).length
  if(!confirm('지금 바로 출발할까요?'+(waiting?'\n준비하지 않은 '+waiting+'명도 함께 출발합니다.':'')+(gone?'\n연결이 끊긴 '+gone+'명은 빠집니다.':'')))return
  sound.enable();sound.unlockMusic();send({op:'start',force:true})
 }
 $('backHome').onclick=()=>location.reload()
 const join=new URLSearchParams(location.search).get('join')
 try{session=JSON.parse(sessionStorage.getItem('gs-session')||'null')}catch{}
 const transfer=sessionStorage.getItem('gs-transfer')
 sessionStorage.removeItem('gs-transfer')
 if(join){
 session=null;code.value=join;updateTeam()
 const pending=transfer&&JSON.parse(transfer)
 if(pending?.code===join&&pending.hostKey){pendingWatch=!!pending.watch;connect({code:join,hostKey:pending.hostKey})}
 else if(pending?.code===join){student.value=pending.name;team.value=pending.team;$('join').click()}
 else student.focus()
 }
 else if(session){
 if(Number(session.code[0])!==course)location.search='?course='+session.code[0]
 else connect(session)
 }
 setInterval(()=>{
 if(!closed&&!watching&&!$('hud').hidden&&ws?.readyState===1&&ws.bufferedAmount<8192)
 send({op:'input',seq:++seq,turn:input.turn,reverse:input.brake&&!document.hidden&&!document.querySelector('dialog[open]'),brake:input.brake||document.hidden||!!document.querySelector('dialog[open]'),slide:input.slide,fire:input.fire})
 },33)
}
