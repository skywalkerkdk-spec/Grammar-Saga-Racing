import {bindGuide} from './guide'
import {awaken} from './awakening'
import {openShop} from './shop'
import {rankFor,wallet,reward,SOLO_DAILY,account,login,logout,refresh,listeners,syncState,dev,setDev,register} from './garage'
import {ItemRace,stopTicks} from './items'
import {bindItems,drawItems} from './item-view'
import {pickTrack} from './playlist'
import {course,courses} from './courses'
// Only these courses have real grass beside the road; elsewhere the run-off is a shoulder.
const lawn=course===0||course===6
import {teamColors,standings} from './student'
import * as net from './online'
import {record,paint} from './trails'
import {contacts} from './contact'
import {getLevel,begin,quiz,results,mx,mz} from './school'
import {Lite} from "./lite"
import * as T from 'three'
import {scene,models,celebrate,prepareField,warmKarts,rivals,tagRival,nameRival,setSpriteRiders,pixelLook,faceRiders,faceKarts} from './world'
import * as sound from './sound'
import portraits,{names} from './portraits'
import {grid,pilot,driveBot,slotPose,skillFor} from './ai'
import * as drills from './drills'
import {QUALIFY_COUNT,QUALIFY_MS} from './lesson'
import {Race} from './race'
import {at,nearest,road,fork,bridgeEnd} from './track'
import {$,input} from './input'
const cam=new T.PerspectiveCamera(62,1,.08,222)
// Waiting room: load and upload every kart in the room before the race starts
addEventListener('gs-roster',e=>{if(renderer instanceof T.WebGLRenderer&&state!=='run')warmKarts((e as CustomEvent<number[]>).detail,renderer,cam)})
let renderer:T.WebGLRenderer|Lite
try{renderer=new T.WebGLRenderer({antialias:true})}catch{
 setSpriteRiders(false)
 renderer=new Lite()
 document.querySelector('small')!.textContent='경량 모드 · WebGL 2 비활성'
}
document.body.prepend(renderer.domElement)
// Phones report stale sizes while rotating: CSS keeps the canvas filling the screen,
// and the drawing size is measured again a few times after each turn.
Object.assign(renderer.domElement.style,{position:'fixed',left:'0',top:'0',width:'100%',height:'100%'})
let screenW=innerWidth,screenH=innerHeight
function fitScreen(){
 const w=document.documentElement.clientWidth||innerWidth,h=document.documentElement.clientHeight||innerHeight
 if(!w||!h)return
 screenW=w;screenH=h
 renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(1800000/(w*h))))
 if(renderer instanceof Lite)renderer.setSize(w,h)
 else renderer.setSize(w,h,false)
 cam.aspect=w/h;cam.updateProjectionMatrix()
}
let refits:ReturnType<typeof setTimeout>[]=[]
onresize=()=>{
 fitScreen()
 refits.forEach(clearTimeout)
 refits=[150,450,1000].map(ms=>setTimeout(fitScreen,ms))
}
addEventListener('orientationchange',()=>dispatchEvent(new Event('resize')))
visualViewport?.addEventListener('resize',()=>{unzoom();dispatchEvent(new Event('resize'))})
// Safari on iPhone and iPad ignores user-scalable=no: two thumbs on the controls read as a pinch and the
// page stays zoomed in. Block pinch and double-tap gestures, and snap back if a zoom slips through.
const racing=()=>!$('hud').hidden
for(const type of ['gesturestart','gesturechange','gestureend'])document.addEventListener(type,e=>e.preventDefault(),{passive:false})
document.addEventListener('touchmove',e=>{if(e.touches.length>1||(visualViewport?.scale??1)>1.01)e.preventDefault()},{passive:false})
let lastTap=0
document.addEventListener('touchend',e=>{
 const now=performance.now()
 if(racing()&&now-lastTap<320&&e.cancelable&&!(e.target as HTMLElement).closest?.('button,input,select,a,dialog'))e.preventDefault()
 lastTap=now
},{passive:false})
function unzoom(){
 if((visualViewport?.scale??1)<=1.01)return
 const meta=document.querySelector('meta[name=viewport]') as HTMLMetaElement|null
 if(!meta)return
 const content=meta.content
 meta.content=content+',minimum-scale=1'
 setTimeout(()=>{meta.content=content;scrollTo(0,0)},60)
}
dispatchEvent(new Event('resize'))
const keysBar=$('controls')
const reserveSpace=()=>document.documentElement.style.setProperty('--controls-height',keysBar.offsetHeight+'px')
new ResizeObserver(reserveSpace).observe(keysBar)
reserveSpace()
const volume=$('engineVolume') as HTMLInputElement
try{volume.value=localStorage.getItem('gs-exhaust')??'25'}catch{}
function applyVolume(){
 sound.setExhaust(Number(volume.value)/100)
 $('engineValue').textContent=volume.value+'%'
}
volume.oninput=applyVolume
volume.onchange=()=>{try{localStorage.setItem('gs-exhaust',volume.value)}catch{}}
volume.onpointerup=()=>volume.blur()
applyVolume()
const ctx=($('map') as HTMLCanvasElement).getContext('2d')!
let car=new Race(),state='lobby',count=180,paused=false,last=0,acc=0,heading=0,orbit=0
let selected=0,bots=grid()
let items=new ItemRace([])
bindGuide()
bindItems(index=>{
 if(state!=='run'||paused||document.querySelector('dialog[open]'))return
 if(net.online)net.useItem(index)
 else if(index===4)items.combine(car)
 else if(index===3)items.ultimate(car)
 else items.use(car,index)
})
let masteryLevel=1
function showDriver(){
 const rank=rankFor(selected)
 masteryLevel=rank.level
 $('driverIcon').style.boxShadow=rank.level>=10?'0 0 0 3px #ffd456,0 0 12px #ffb130':'none'
 ;($('driverIcon') as HTMLImageElement).src=portraits[selected]
 $('driverName').textContent=names[selected]
 $('driverCoins').textContent='🪙 '+wallet().coins+' C · Lv.'+rank.level+' '+rank.title
 $('accountBtn').textContent=dev?'🛠️ 개발자 모드 · 전부 보유 (끄기)':account?'☁ '+account.n+(syncState==='saving'?' · 저장 중':syncState==='error'?' · 저장 실패':' · 계정 저장')+' (로그아웃)':'🔑 로그인 · 계정 만들기'
}
listeners.push(()=>{if(!wallet().owned.includes(selected))choose(0);showDriver()})
$('accountBtn').onclick=()=>{
 if(dev){setDev(false);return}
 if(account){if(confirm(account.n+' 계정에서 로그아웃할까요? 이 기기의 코인 표시는 비워집니다.'))logout();return}
 const d=$('login') as HTMLDialogElement;$('loginMsg').textContent='';d.showModal()
}
$('loginNew').onclick=async()=>{
 const n=($('loginName') as HTMLInputElement).value.trim(),pw=($('loginPw') as HTMLInputElement).value
 if(!n||pw.length<3){$('loginMsg').textContent='이름과 비밀번호(3글자 이상)를 먼저 입력하세요.';return}
 if(!confirm('「'+n+'」 이름으로 새 계정을 만들까요?\n그래머 사가에서도 이 이름과 비밀번호로 로그인합니다.\n비밀번호를 잊으면 선생님께 말씀드려야 해요.'))return
 const b=$('loginNew') as HTMLButtonElement;b.disabled=true;$('loginMsg').textContent='계정을 만드는 중…'
 const err=await register(n,pw)
 b.disabled=false
 if(err){$('loginMsg').textContent=err;return}
 ;($('loginPw') as HTMLInputElement).value='';($('login') as HTMLDialogElement).close()
 const box=$('student') as HTMLInputElement|null;if(box&&!box.value)box.value=n
}
$('loginGo').onclick=async()=>{
 const go=$('loginGo') as HTMLButtonElement;go.disabled=true;$('loginMsg').textContent='확인하는 중… (처음엔 몇 초 걸릴 수 있어요)'
 const err=await login(($('loginName') as HTMLInputElement).value,($('loginPw') as HTMLInputElement).value)
 go.disabled=false
 if(err){$('loginMsg').textContent=err;return}
 ;($('loginPw') as HTMLInputElement).value='';($('login') as HTMLDialogElement).close()
 const box=$('student') as HTMLInputElement|null;if(box&&!box.value&&account)box.value=account.n
}
refresh()
if(account){const s=document.getElementById('student') as HTMLInputElement|null;if(s&&!s.value)s.value=account.n}
function choose(id:number){
 if(!names[id]||!wallet().owned.includes(id))return
 selected=id
 models[id%4].dress(id)
 showDriver()
 try{localStorage.setItem('gsr-driver',String(id))}catch{}
}
$('shopOpen').onclick=()=>openShop(selected,choose)
let activated=false
function syncMusic(){
 sound.themeMusic(document.hidden?undefined:state==='lobby'?'lobby':state==='done'&&car.lap.done?'victory':undefined)
}
function activate(){
 // Phones only allow audio on a finished tap (not pointerdown), so keep retrying until the lobby theme really plays.
 if(activated&&(state!=='lobby'||sound.lobbyPlaying()))return
 activated=true;sound.enable();syncMusic()
 $('themeSound').textContent='♫ 소리 켬'
}
for(const event of ['pointerup','touchend','keydown','click'])document.addEventListener(event,e=>{
 if(e.target!==$('themeSound'))activate()
},true)
$('themeSound').onclick=$('audio').onclick=()=>{
 if(!activated){activate();return}
 const label=sound.toggle()?'소리 끔':'소리 켬'
 $('audio').textContent=label;$('themeSound').textContent='♫ '+label
}
document.addEventListener('visibilitychange',syncMusic)
function confetti(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 for(let i=0;i<94;i++){
 const piece=document.createElement('i')
 piece.style.cssText='position:fixed;pointer-events:none;z-index:9;top:-22px;width:9px;height:16px;left:'+Math.random()*100+'%;background:'+['#ffd337','#ff4382','#28ebde','#fff','#9a72ff'][i%5]
 piece.className='finishConfetti';document.body.append(piece)
 const motion=piece.animate([{transform:'rotate(0)'},{transform:'translate('+ (Math.random()-.5)*36+'vw,110vh) rotate(860deg) rotateY(720deg)'}],{duration:2300+Math.random()*1700,delay:Math.random()*1200})
 motion.onfinish=()=>piece.remove()
 }
}
try{selected=Number(localStorage.getItem('gsr-driver'))}catch{}
if(!names[selected]||!wallet().owned.includes(selected))selected=0
choose(selected)
let receipt=''
let onlineRank=1
let participants:Race[]=[]
let positions:number[][]=[]
// ---- Spectating host: no kart of our own; the camera rides along with the leader or a chosen racer ----
let watchNo:number|null=null // null = follow the leader (AI racers have negative numbers)
let watchCars:number[][]=[]
function receiveWatch(s:net.Snapshot){
 const cars=s.cars
 if(!cars.length)return
 watchCars=cars
 if(participants.length&&refreshField(cars))participants=[car,...bots]
 let target=watchNo!==null?cars.find(a=>a[0]===watchNo):undefined
 if(!target){watchNo=null;target=cars.find(a=>a[13]===1)||cars[0]}
 if(!participants.length){
  ($('guide') as HTMLDialogElement).close()
  sound.themeMusic()
  const driver=(n:number)=>net.roster.find(x=>x.no===n)?.driver??0
  car=new Race(3);bots=cars.map(()=>new Race(3))
  participants=[car,...bots]
  bots.forEach((r,i)=>r.equip(driver(cars[i][0])))
  prepareField(selected,bots.length,cars.map(x=>driver(x[0])))
  $('panel').style.display='none';$('hud').hidden=false
  document.body.classList.add('watching');$('watchBar').hidden=false
  fieldKey=cars.map(a=>a[0]).join(',');$('joinRace').hidden=!net.teacher
  input.clear();heading=target[4];acc=last=0
 }
 const initial=positions.length===0
 const switched=positions[0]&&positions[0][0]!==target[0]
 positions=[target,...cars]
 onlineRank=target[13]
 positions.forEach((a,index)=>{
  const r=participants[index]
  if(initial||switched&&index===0||Math.hypot(a[1]-r.p.x,a[3]-r.p.z)>5){r.p.set(a[1],a[2],a[3]);r.yaw=a[4];if(index===0)heading=a[4]}
  r.i=a[5];r.lap.number=a[6];r.speed=a[7];r.drift=a[8];r.jump=a[9]
  r.lap.done=!!a[10];r.steer=a[12];r.bag.slip=a[14]||0;r.bag.impactTime=a[15]||0;r.bag.flash=a[16]||0
 })
 car.lap.done=false;car.ticks=s.ticks??car.ticks
 items.hazards=s.hazards??[]
 if(s.remaining&&Math.ceil(count/60)!==Math.ceil(s.remaining/60))sound.startSignal(false)
 if(!s.remaining&&state==='count')sound.startSignal(true)
 if(!s.remaining&&state!=='run'&&!s.ended)sound.playMusic(car.ticks/60)
 count=s.remaining;state=count?'count':'run'
 const who=(a:number[])=>{const x=net.roster.find(y=>y.no===a[0]);return x?.bot?String(x.name):a[0]+'번 '+(x?.name||names[x?.driver??0])}
 $('watchWho').textContent=(watchNo===null?'1위 따라가기 · ':'')+who(target)+' · '+target[13]+'위'
 liveBoard(cars,!!s.ended)
 if(s.ended){
  state='done';$('watchBar').hidden=true
  menu('경기 종료','관전 종료 · 결과지에서 전체 기록을 확인하세요','새 경기')
  for(const id of ['selection','options'])$(id).style.display='none'
  $('info').style.display='block';$('go').hidden=false
 }
}
function watchStep(d:number){
 const order=[...watchCars].sort((a,b)=>a[13]-b[13])
 if(!order.length)return
 const at=watchNo===null?0:order.findIndex(a=>a[0]===watchNo)
 watchNo=order[(at+d+order.length)%order.length][0]
}
$('watchPrev').onclick=()=>watchStep(-1)
$('watchNext').onclick=()=>watchStep(1)
$('watchLead').onclick=()=>{watchNo=null}
$('joinRace').onclick=()=>{if(confirm('지금 참전할까요? 처음 참전하면 출발선에서 시작합니다.'))net.setWatch(false)}
$('menuWatch').onclick=()=>{($('raceMenu') as HTMLDialogElement).close();if(confirm('관전으로 바꿀까요? 지금 기록은 결과지에서 빠집니다.'))net.setWatch(true)}
addEventListener('keydown',e=>{if(!net.watching||state!=='run')return;if(e.key==='ArrowLeft')watchStep(-1);if(e.key==='ArrowRight')watchStep(1);if(e.key==='Home'||e.key==='1')watchNo=null})
// The teacher can switch between watching and racing mid-race; the field also changes when they do.
let viewMode='',fieldKey=''
function resetView(mode:string){
 viewMode=mode;fieldKey='';participants=[];positions=[]
 document.body.classList.toggle('watching',mode==='watch');$('watchBar').hidden=mode!=='watch'
 $('joinRace').hidden=!(mode==='watch'&&net.teacher)
}
function refreshField(cars:number[][]){
 const key=cars.map(a=>a[0]).join(',')
 if(!fieldKey||key===fieldKey){fieldKey=key;return false}
 fieldKey=key
 const driver=(n:number)=>net.roster.find(x=>x.no===n)?.driver??0
 bots=cars.map(()=>new Race(3));bots.forEach((r,i)=>r.equip(driver(cars[i][0])))
 participants=[car,...bots];positions=[]
 prepareField(selected,bots.length,cars.map(x=>driver(x[0])))
 return true
}
function receive(s:net.Snapshot){
 if(state!=='done'){const mode=s.watch?'watch':'race';if(viewMode&&mode!==viewMode)resetView(mode);else viewMode=mode}
 if(s.watch&&state!=='done'){receiveWatch(s);return}
 if(state==='done')return
 const idx=s.cars.findIndex(a=>a[0]===net.me)
 if(idx<0)return
 const mine=s.cars[idx]
 const others=s.cars.filter(a=>a!==mine)
 if(participants.length)refreshField(others)
 if(!participants.length){
 ($('guide') as HTMLDialogElement).close()
 sound.themeMusic()
 const driver=(n:number)=>net.roster.find(x=>x.no===n)?.driver??0
 choose(driver(net.me))
 car=new Race(3);bots=others.map(()=>new Race(3))
 participants=[car,...bots]
 participants.forEach((r,i)=>r.equip(driver(i?others[i-1][0]:net.me)))
 prepareField(selected,bots.length,others.map(x=>driver(x[0])))
 fieldKey=others.map(a=>a[0]).join(',')
 $('panel').style.display='none';$('hud').hidden=false
 $('joinRace').hidden=true
 $('pause').textContent='Ⅱ'
 input.clear();heading=mine[4];acc=last=0
 }
 const initial=positions.length===0
 positions=[mine,...others]
 onlineRank=mine[13];receipt=s.receipt||receipt
 positions.forEach((a,index)=>{
 const r=participants[index]
 if(initial||Math.hypot(a[1]-r.p.x,a[3]-r.p.z)>5){r.p.set(a[1],a[2],a[3]);r.yaw=a[4]}
 r.i=a[5];r.lap.number=a[6];r.speed=a[7];r.drift=a[8];r.jump=a[9]
 r.lap.done=!!a[10];r.steer=a[12];r.bag.slip=a[14]||0;r.bag.impactTime=a[15]||0;r.bag.flash=a[16]||0
 })
 const {effect,...own}=s.self
 Object.assign(car,own)
 if(s.bag)Object.assign(car.bag,s.bag);items.hazards=s.hazards??[]
 car.lesson.effect=effect
 if(s.log){
 car.lesson.log=s.log;car.lesson.deck=[]
 if(s.question)car.lesson.deck[s.log.length]=s.question
 }
 if(s.remaining&&Math.ceil(count/60)!==Math.ceil(s.remaining/60))sound.startSignal(false)
 if(!s.remaining&&state==='count')sound.startSignal(true)
 if(!s.remaining&&state!=='run'&&!s.ended&&!car.lap.done)sound.playMusic(car.ticks/60)
 count=s.remaining;state=count?'count':'run'
 if(car.lap.done||s.ended){
 ($('guide') as HTMLDialogElement).close();($('raceMenu') as HTMLDialogElement).close()
 state='done';results(car)
 $('net').hidden=true
 if(!car.lap.done)menu('TIME UP','경기 종료 · 미완주','새 경기')
 else menu('FINISH<br><em>'+time()+'</em>',onlineRank+'위 / '+participants.length+'　·　온라인 완주','새 경기')
 for(const id of ['selection','options'])$(id).style.display='none'
 $('info').style.display='block';$('go').hidden=false
 }
}
// Live team standing: same scoring as the final sheet, using current track order.
function teamPlace(){
 if(!net.myTeam||!positions.length)return ''
 const field=positions.map(a=>({team:net.roster.find(x=>x.no===a[0])?.team||0,rank:a[13]||99}))
 const table=standings(field)
 return '<div class="teamStrip">'+table.map(t=>'<i style="background:'+teamColors[t.team]+'"'+(t.team===net.myTeam?' class="mine"':'')+'>'+t.place+'위 '+t.team+'팀</i>').join('')+'</div>'
}
// Spectator: live standings always on screen; team races grouped by team, best team first
let boardAt=0
function liveBoard(cars:number[][],force=false){
 const now=performance.now()
 if(!force&&now-boardAt<250)return
 boardAt=now
 const who=(no:number)=>{const x=net.roster.find(y=>y.no===no);return x?.bot?String(x.name||'AI').split(' · ')[0]:(x?.name||no+'번')}
 const team=(no:number)=>net.roster.find(y=>y.no===no)?.team||0
 const sorted=[...cars].sort((a,b)=>(a[13]||99)-(b[13]||99))
 const row=(a:number[])=>'<li><b>'+(a[13]||'—')+'</b><span>'+who(a[0])+'</span><small>'+(a[10]?'🏁':Math.min(3,a[6]||1)+'/3')+'</small></li>'
 let html=''
 const table=standings(cars.map(a=>({team:team(a[0]),rank:a[13]||99})))
 if(table.length){
  for(const t of table){
   html+='<h4 style="background:'+teamColors[t.team]+'">'+t.place+'위 · '+t.team+'팀 <small>'+t.score.toFixed(1)+'점 · '+t.count+'명</small></h4><ol>'+sorted.filter(a=>team(a[0])===t.team).map(row).join('')+'</ol>'
  }
  const rest=sorted.filter(a=>!team(a[0]))
  if(rest.length)html+='<h4 style="background:#9aa4b8">AI · 팀 없음</h4><ol>'+rest.map(row).join('')+'</ol>'
 }else html='<ol>'+sorted.map(row).join('')+'</ol>'
 $('liveBoard').innerHTML='<header>실시간 순위</header>'+html
}
function rank(){
 if(net.online)return onlineRank
 return 1+bots.filter(r=>r.lap.done||(!car.lap.done&&r.progress>car.progress)).length
}
function time(){
 const ms=Math.round(car.ticks/60*1000)
 return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')
}
function menu(title:string,caption:string,action:string){
 sound.stop();sound.pauseMusic()
 if(state==='done'&&(car.lap.done||net.online)&&!net.watching){
 const id=car.driver>=0?car.driver:selected
 const before=rankFor(id)
 const paid=reward(receipt,car.lesson.log.filter(x=>x.ok).length,id,net.online&&net.classroom,car.lap.done)
 const after=rankFor(id)
 if(paid)caption+=' · +'+(after.points-before.points)+' XP · Lv.'+after.level+(after.level>before.level?' ↑':'')
 caption+='　🪙 +'+(paid?.earned??0)+' C · 잔액 '+wallet().coins+' C'
 if(paid?.soloToday!==undefined)caption+=' (싱글 오늘 '+paid.soloToday+'/'+SOLO_DAILY+' C)'
 showDriver()
 }
 $('panel').classList.toggle('celebrating',state==='done'&&car.lap.done)
 if(state==='done'&&car.lap.done&&!document.hidden){sound.finish();confetti()}
 $('selection').hidden=paused
 $('options').hidden=paused
 if(net.hosted&&!net.online){
 $('net').hidden=true;$('backHome').hidden=false;$('go').hidden=false
 }
 $('panel').style.display='flex';$('hud').hidden=true
 document.querySelector('h1')!.innerHTML=title;$('info').textContent=caption;$('go').textContent=action
 const over=net.online&&state==='done'
 $('rematch').hidden=!(over&&net.amHost())
 if(over&&!net.amHost())$('info').textContent=caption+'　·　선생님이 다음 맵을 고르면 자동으로 이동해요'
}
{
 const pick=$('rematchCourse') as HTMLSelectElement
 courses.forEach((c,i)=>pick.add(new Option((i+1)+'. '+c[0],String(i))))
 pick.value=String((course+1)%courses.length)
 $('rematchGo').onclick=()=>{
  if(!confirm('「'+courses[Number(pick.value)][0]+'」에서 다시 할까요?\n접속 중인 학생들이 모두 새 방으로 함께 이동합니다.\n결과지가 필요하면 먼저 확인해 주세요.'))return
  ;($('rematchGo') as HTMLButtonElement).disabled=true;$('rematchGo').textContent='이동 중…'
  net.rematch(Number(pick.value))
 }
}
$('go').onclick=async()=>{
 if(net.online){net.leave();return}
 sound.enable()
 if(!paused)sound.prepareMusic(pickTrack(course).id)
 sound.unlockMusic()
 if(paused&&state==='run')sound.playMusic(car.ticks/60)
 if(!paused){
 let practice,shortDeck:any
 if(net.hosted&&($('mode') as HTMLSelectElement).value==='english'){
 const controls=document.querySelectorAll<HTMLButtonElement|HTMLSelectElement>('#enter button,#enter select,#go')
 controls.forEach(b=>b.disabled=true)
 $('notice').textContent='영어 문제 준비 중…'
 try{
 const res=await fetch('/practice',{method:'POST',headers:{'X-Level':String(getLevel())},signal:AbortSignal.timeout(10000)})
 const data=await res.json()
 practice=Array.isArray(data)?data:data?.deck;shortDeck=data?.short
 if(!res.ok||!Array.isArray(practice)||practice.length!==18)throw Error()
 $('notice').textContent=''
 }catch{
 if(state==='done')$('info').textContent='문제를 불러오지 못했습니다. 다시 시도하세요.'
 else $('notice').textContent='문제를 불러오지 못했습니다. 다시 시도하세요.'
 return
 }finally{controls.forEach(b=>b.disabled=false)}
 }
 receipt=crypto.randomUUID?.()||String(Date.now());choose(selected)
 bots=grid(net.aiCount);prepareField(selected,bots.length);car=new Race(3);car.equip(selected);bots.forEach((r,i)=>r.equip((selected+(i+1)*17)%44));begin([car,...bots],practice);if(Array.isArray(shortDeck))car.lesson.short=shortDeck;items=new ItemRace([car,...bots]);count=180;state='count';heading=car.yaw
 drills.resetQuick();drills.bindQuick(localQuick);document.body.classList.toggle('noQuiz',!car.lesson.deck.length)
 if(car.lesson.short.length>=QUALIFY_COUNT)localQualify()
 }
 sound.themeMusic();document.querySelectorAll("body>.finishConfetti").forEach(e=>e.remove())
 paused=false;input.clear();last=acc=0
 $('msg').textContent=state==='count'?String(Math.ceil(count/60)):''
 $('panel').style.display='none';$('hud').hidden=false
}
// Online race menu: everyone can leave; the room's first creator (no. 1, the teacher) can also open the sheet or end the race.
function openRaceMenu(){
 const d=$('raceMenu') as HTMLDialogElement,host=net.teacher
 $('menuSheet').hidden=$('menuEnd').hidden=!host
 $('menuWatch').hidden=!host||car.lap.done
 $('menuNote').textContent=host?'선생님 메뉴 · 다른 참가자는 계속 달립니다.':'나가면 이번 경기는 미완주로 기록됩니다.'
 d.showModal()
}
$('menuResume').onclick=()=>($('raceMenu') as HTMLDialogElement).close()
$('menuLeave').onclick=()=>{($('raceMenu') as HTMLDialogElement).close();if(confirm('경기에서 나갈까요? 미완주로 기록됩니다.'))net.leave()}
$('menuSheet').onclick=()=>{
 ($('raceMenu') as HTMLDialogElement).close()
 const open=document.getElementById('openSheet');if(open)open.click();else alert('결과지를 준비하는 중입니다. 잠시 뒤 다시 눌러 주세요.')
}
$('menuEnd').onclick=()=>{
 ($('raceMenu') as HTMLDialogElement).close()
 const end=document.getElementById('endRace');if(end?.hidden)alert('이미 종료된 경기입니다.');else if(end)end.click();else alert('결과지를 준비하는 중입니다. 잠시 뒤 다시 눌러 주세요.')
}
$('pause').onclick=()=>{
 if(net.online){if(participants.length)openRaceMenu();return}
 if(paused){$('go').click();return}
 if(state==='run'||state==='count'){
 paused=true;input.clear();menu('PAUSED',time(),'계속 달리기 ▶')
 }}
onblur=()=>{if(net.online)input.clear();else if(!paused)$('pause').click()}
document.onvisibilitychange=()=>{if(document.hidden){sound.stop();sound.pauseMusic()}else if(!paused&&state==='run')sound.playMusic(car.ticks/60);last=acc=0;if(document.hidden&&!paused&&!net.online)$('pause').click()}
$('reset').onclick=()=>{if(net.online){net.recover();return}if(state==='run'&&!paused){car.recover();heading=car.yaw}}
 // ---- Local race: qualifier and autopilot booster (online the server does this) ----
function localQualify(){
 state='qualify'
 const questions=car.lesson.qualifier,began=performance.now()
 let ok=0,k=0,done=false
 const finish=()=>{
  if(done)return;done=true
  const time=performance.now()-began
  // AI scores use the same rule as the server
  let ahead=0
  bots.forEach((_,n)=>{
   const rate=[0,.45,.65,.85][skillFor(net.aiSkill,n)]
   let s=0;for(let j=0;j<QUALIFY_COUNT;j++)if(((n*31+j*17)%100)/100<rate)s++
   const t=QUALIFY_MS*(.55+((n*13)%40)/100)
   if(s>ok||s===ok&&t<time)ahead++
  })
  slotPose(car,ahead);heading=car.yaw
  bots.forEach((b,n)=>slotPose(b,n<ahead?n:n+1))
  drills.gridResult(ahead+1,ok,QUALIFY_COUNT,bots.length+1)
  setTimeout(()=>{if(state==='qualify'){state='count';count=180}},2600)
 }
 drills.startQualify(questions,QUALIFY_MS,(index,pick)=>{
  const q=questions[index],right=pick===q.answer
  if(right)ok++
  k++
  car.lesson.qualLog=(car.lesson.qualLog||[]).concat({q,pick,ok:right})
  drills.qualifyResult(right,q.answer)
  if(k>=questions.length)setTimeout(finish,900)
 })
 setTimeout(finish,QUALIFY_MS)
}
function localQuick(){
 if(net.online||state!=='run'||!car.lesson.canQuick(car.i,car.lap.number))return
 const q=car.lesson.startQuick()
 drills.showQuick(q,car.lesson.quick!.left,pick=>{const r=car.answerQuick(pick);if(r)drills.quickResult(r.ok,r.answer)})
}
function tick(auto=false){
 if(net.online){
 if(state!=='count'&&state!=='run')return
 positions.forEach((a,i)=>{
 const r=participants[i]
 r.p.x+=(a[1]-r.p.x)*.52;r.p.y+=(a[2]-r.p.y)*.52;r.p.z+=(a[3]-r.p.z)*.52
 r.yaw+=Math.atan2(Math.sin(a[4]-r.yaw),Math.cos(a[4]-r.yaw))*.55
 })
 heading+=Math.sin(car.yaw-heading)*.27
 if(state==='run'){record(car);if(!document.hidden)sound.update(car,input.brake)}
 return
 }
 if(state==='count'){if(count%60===0)sound.startSignal(false);if(--count===0){state='run';sound.playMusic(0);sound.startSignal(true)};return}
 if(state!=='run')return
 const asked=car.lesson.quickLog.length,cancelled=car.lesson.cancelled
 if(import.meta.env.DEV&&auto)pilot(car,0)
 else if(car.lesson.quick)driveBot(car,0,3)
 else car.step(input.turn,input.brake,input.slide,input.fire,true)
 if(car.lesson.cancelled>cancelled)drills.quickCancel()
 if(car.lesson.quickLog.length>asked&&!car.lesson.quick&&car.lesson.quickLog.at(-1)!.pick==='미선택')drills.quickResult(false,car.lesson.quickLog.at(-1)!.q.answer,true)
 bots.forEach((bot,i)=>driveBot(bot,i,net.aiSkill,items))
 contacts(items.cars)
 items.tick()
 record(car)
 sound.update(car,input.brake)
 heading+=Math.sin(car.yaw-heading)*.23

 if(car.lap.done){state='done';results(car);menu('FINISH<br><em>'+time()+'</em>',rank()+'위 / '+(1+bots.length)+'　·　3 LAP 완주','다시 달리기 ↻')}
}
// Minimap colours: every rival gets its own hue (gold is kept for the player); in team races everyone wears the team colour.
const rivalHue=(j:number)=>'hsl('+Math.round((j*137.508+200)%360)+', 88%, 58%)'
function teamOf(j:number){return net.roster.find(x=>x.no===positions[j]?.[0])?.team||0}
// Who is in rival slot j: the student's name online, the character name in single play
function rivalName(j:number){
 const r=bots[j]
 if(!net.online)return names[r.driver]??''
 const no=positions[j+1]?.[0]
 const x=net.roster.find(y=>y.no===no)
 if(!x)return ''
 if(x.bot)return String(x.name||'AI').split(' · ')[0]
 return x.name||no+'번'
}
function dotColor(j:number){return net.myTeam?(teamOf(j+1)?teamColors[teamOf(j+1)]:'#8a94a8'):rivalHue(j)}
function draw(){
 const {p,yaw,i,speed,steer}=car
 const racing=state==='run'||state==='count'
 quiz(car,racing&&!net.watching)
 drills.setQuickEnabled(state==='run'&&!paused&&!car.lap.done&&!net.watching&&!car.lesson.nearZone(car.i,car.lap.number)&&(net.online||car.lesson.short.length>QUALIFY_COUNT))
 const personal=!net.watching&&car.lesson.zone(i,car.lap.number)
 // While the teacher is still driving, the results-sheet button stays out of the way
 document.body.classList.toggle('racing',(state==='run'||state==='count')&&!car.lap.done&&!net.watching)
 const shown=(bot:Race)=>net.watching||!personal&&(net.online?!positions[bots.indexOf(bot)+1]?.[11]:!bot.lesson.zone(bot.i,bot.lap.number))
 function place(kart:T.Object3D,r:Race){
 kart.position.copy(r.p);kart.position.y+=r.height+(racing?.024:0)
 const slope=Math.atan((at(r.i+2).p.y-at(r.i-2).p.y)/4)*Math.cos(r.yaw-at(r.i).yaw)
 const spin=r.bag.slip*4*Math.PI/72
 const recoil=Math.max(0,1-(stopTicks-r.bag.impactTime)/32)
 kart.position.y+=.92*Math.sin(Math.PI*recoil)
 kart.rotation.set(slope+recoil*.45,spin-r.yaw-(r.drift?r.steer*.22:0),-r.steer*.055,'YXZ')
 }
 const victory=state==='done'&&car.lap.done
 const seconds=performance.now()/1000
 models.forEach(({kart,wheels,rims,handle,jets,cheer},id)=>{
 cheer(victory&&id===selected%4,seconds)
 kart.visible=id===selected%4&&!net.watching
 if(!kart.visible)return
 kart.scale.setScalar(racing?2/3:1)
 place(kart,car)
 kart.userData.paint=masteryLevel
 kart.userData.kartTint=net.myTeam?teamColors[net.myTeam]:undefined
 const ceremony=victory&&masteryLevel>=15
 awaken(kart,selected,racing?car.bag.flash:0,seconds,masteryLevel>=5&&racing&&!!(car.boost||car.turbo||car.lesson.effect>0),ceremony)
 if(ceremony)kart.position.y+=.36*Math.abs(Math.sin(seconds*5))
 if(victory){kart.rotation.set(0,-at(i).yaw,0);kart.position.y+=.1*Math.abs(Math.sin(seconds*7.75))}
 wheels.forEach(w=>w.rotation.y=w.position.z<0?-steer*.46:0)
 rims.forEach(w=>w.rotation.x=-car.ticks*speed/22)
 handle.rotation.z=-steer
 jets.visible=racing&&!car.bag.impactTime&&!car.bag.slow&&!car.bag.slip&&speed>=0&&(car.lesson.effect>0||(!personal&&!car.lesson.effect&&!!(car.boost||car.turbo)))
 })
 celebrate(victory,selected,seconds)
 rivals.forEach((kart,j)=>{
 const r=bots[j],distance=p.distanceToSquared(r.p)
 kart.visible=racing&&!r.lap.done&&shown(r)&&distance<125*125
 if(!kart.visible)return
 place(kart,r)
 awaken(kart,r.driver,r.bag.flash,seconds)
 tagRival(kart,dotColor(j),distance>8*8)
 {const near=kart.position.distanceToSquared(cam.position);nameRival(kart,rivalName(j),dotColor(j),near>7*7&&near<48*48)}
 kart.userData.kartTint=dotColor(j)
 const fade=state==='run'&&distance<1.4
 kart.material.transparent=fade
 kart.material.opacity=fade?.26:1
 kart.material.depthWrite=!fade
 })
 cam.setViewOffset(screenW,screenH,0,0,screenW,screenH)
 if((state==='lobby'||state==='done')){
 const portrait=cam.aspect<1,d=victory?Math.max(5.7,5.8/cam.aspect):portrait?6:5
 const angle=victory?at(i).yaw+Math.PI+.12*Math.sin(seconds*1.5):orbit+2.35
 cam.position.copy(p).add(new T.Vector3(Math.sin(angle)*d,2.05,Math.cos(angle)*d))
 cam.lookAt(p.clone().add(new T.Vector3(0,1,0)))
 cam.setViewOffset(screenW,screenH,portrait?0:-screenW*.217,portrait?-screenH*(victory?.18:.21):0,screenW,screenH)
 }else{
 const dir=new T.Vector3(Math.sin(heading),0,-Math.cos(heading)).multiplyScalar(input.mirror?-1:1)
 const wide=state==='count'?T.MathUtils.smoothstep(count,0,70):0
 const extra=Math.max(0,1/cam.aspect-1)
 cam.position.copy(p).addScaledVector(dir,(cam.aspect<1?-7:-5.8)-wide*(3+extra*4))
 const q=at(nearest(cam.position,i))
 const x=cam.position.clone().sub(q.p).dot(q.r)
 cam.position.addScaledVector(q.r,T.MathUtils.clamp(x,-q.limit,q.limit)-x)
 cam.position.y=q.p.y+2.85+car.height*.63+wide*(8+extra*7)
 const target=p.clone().addScaledVector(dir,8-wide*2)
 target.y=at(nearest(target,i)).p.y+.75+car.height*.38
 const shake=car.kick*car.bump/17
 cam.position.y+=shake*.11*Math.sin(car.ticks*2)
 cam.lookAt(target)
 cam.rotateZ(shake*.036*Math.sin(car.ticks*1.5))
 $('contact').style.opacity=String(shake)
 $('contact').style.transform='scale('+(1.16-.32*shake)+')'
 const ahead=at(i+32)
 $('warning').textContent=personal||state!=='run'||car.wrong?'':i>=fork.center-85&&i<fork.center-24?(fork.sign>0?'금빛 지름길  ❯❯':'❮❮  금빛 지름길'):ahead.w<4.5&&at(i).w>ahead.w+.5?'⚠ 도로 좁아짐':Math.abs(Math.sin(ahead.yaw-at(i).yaw))>.78?(Math.sin(ahead.yaw-at(i).yaw)>0?'급커브  ❯❯':'❮❮  급커브'):''

 $('stats').innerHTML='<b>LAP '+car.lap.number+' / 3</b><br>'+time()+(net.myTeam?' <span style="color:'+teamColors[net.myTeam]+'">'+net.myTeam+'팀</span>':'')
 $('place').innerHTML='<strong>'+rank()+'</strong><span> / '+(1+bots.length)+'</span>'+teamPlace()
 $('speed').innerHTML=(speed<0?'R ◀ ':'')+Math.round(Math.abs(speed)*3.6)+' <b>KM/H</b>'
 const charge=Math.floor(car.charge)
 $('speed').innerHTML+='<span style="background:linear-gradient(90deg,#7441ed '+charge+'%,#233969 '+charge+'%)">'+(car.lesson.zone(i,car.lap.number)?'QUIZ · 86 km/h':car.boost?'BOOST '+(car.boost/60).toFixed(1):car.lost?'벽 충돌 · 게이지 감소':car.ready?'탈출 준비':car.drift?'DRIFT '+charge:car.pending?'차체 정렬':car.turbo?(car.mini?'미니 터보!':'가속 패드'):'BOOST '+charge+'%')+'</span>'
 $('fire').classList.toggle('ready',charge===100)
 $('msg').textContent=state==='count'?String(Math.ceil(count/60)):car.ticks<45?'GO!':car.wrong?'⚠ 역주행':car.grass?(lawn&&!car.curb&&(i<bridgeEnd-238||i>=bridgeEnd+49)?'잔디 감속':'갓길 감속'):''
 ctx.clearRect(0,0,240,240);ctx.beginPath()
 for(const {p} of road)ctx.lineTo(mx(p.x),mz(p.z))
 ctx.closePath();ctx.strokeStyle='white';ctx.lineWidth=8;ctx.stroke()
 ctx.fillStyle='#ff5353';ctx.fillRect(mx(0)-12,mz(0)-4,24,8)
 for(const bot of bots){if(!shown(bot))continue;ctx.beginPath();ctx.arc(mx(bot.p.x),mz(bot.p.z),8,0,7);ctx.fillStyle=dotColor(bots.indexOf(bot));ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#0b1636';ctx.stroke()}
 ctx.beginPath();ctx.arc(mx(p.x),mz(p.z),11,0,7);ctx.fillStyle=net.myTeam?teamColors[net.myTeam]:'#ffdc32';ctx.fill();ctx.lineWidth=4;ctx.strokeStyle='#ffffff';ctx.stroke()
 }
 cam.fov=62+speed*8/28;cam.updateProjectionMatrix()
 if(racing)drawItems(car,cam,items.hazards,!!(car.lesson.active||car.lesson.log.length),personal)
 if(renderer instanceof Lite)renderer.draw(cam,car,input.mirror)
 else{cam.updateMatrixWorld();faceRiders(cam);faceKarts(cam);renderer.render(scene,cam)}
 paint(cam,car,racing&&!input.mirror)
}
function frame(now:number){
 const dt=last?Math.min(.25,(now-last)/1000):0;last=now
 if(!paused){
 orbit+=dt*.33;acc+=dt
 while(acc>=1/60){tick();acc-=1/60}
 draw()
 }
 requestAnimationFrame(frame)
}
document.addEventListener('pointerdown',()=>{if(net.online&&state==='run'){sound.enable();sound.retryMusic()}})
net.init(()=>selected,receive)
$('go').dataset.ready='yes'
if($('go').dataset.queued)$('go').click()
requestAnimationFrame(frame)
if(import.meta.env.DEV)Object.assign(window,{testRide:(frames:number,stop="")=>{
 for(let k=0;k<frames;k++){
 if(stop==="slide"||stop==="reward"){
 tick(true)
 if(stop==="slide"?car.ready:car.mini&&car.turbo===45)break
 continue
 }
 const d=at(car.i+11).p.clone().sub(car.p)
 const turn=Math.sin(Math.atan2(d.x,-d.z)-car.yaw)*4
 Object.defineProperties(input,{turn:{value:Math.max(-1,Math.min(1,turn)),configurable:true},brake:{value:Math.abs(turn)>.58&&car.speed>16,configurable:true}})
 tick()
 if((stop==="hit"&&car.bump>0)||(stop==="tight"&&at(car.i).w<3.9&&!car.lesson.zone(car.i,car.lap.number))||(stop==="gate"&&car.lesson.zone(car.i,car.lap.number)))break
 }
 draw();return [state,car.i,time()]
}})
