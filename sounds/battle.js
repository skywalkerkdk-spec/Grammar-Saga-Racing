/* 퀴즈배틀 화면. index.html의 $, fmt, say, full, tweenTo, curParams, select, cur, qrcode를 함께 씁니다. */
{
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const word=w=>esc(w).replace(/\[(.+?)\]/g,'<b>$1</b>')
const num=n=>Number(n||0).toLocaleString('ko-KR')
const team=t=>t?`<span class="tm tm${t|0}">${t|0}팀</span>`:''
const CAT={vowel:'모음 철자',cons:'자음 철자',odd:'발음 다른 하나',same:'같은 소리 찾기',mouth:'입 모양',voice:'유성·무성',listen:'듣기'}
const KEY='sounds-battle',VER='__VER__',SIZES=JSON.parse('__SIZES__') // 서버가 채워 넣는다
document.body.insertAdjacentHTML('beforeend','<div id="qb" role="dialog" aria-modal="true" aria-label="퀴즈배틀"></div><div id="qbBar" hidden></div>')
const box=$('qb'),bar=$('qbBar')
let ws=null,st=null,retry=0,retryT=0,lobby=null,me=null,q=null,picked=-1,brd=null,solve=false,endAt=0,goT=0,stuckT=0,hidden=false,view='',tick=0,poseOn=0,lock=null,cfg={cats:['vowel','cons','odd','same','mouth','voice'],count:20,time:5,teams:0}

const store={get(){try{return JSON.parse(sessionStorage.getItem(KEY))}catch{return null}},set(v){try{v?sessionStorage.setItem(KEY,JSON.stringify(v)):sessionStorage.removeItem(KEY)}catch{}}}
const tx=o=>{if(ws?.readyState===1)ws.send(JSON.stringify(o))}
const host=()=>st?.role==='host'

/* ---- 소리: 서버의 녹음 파일을 쓰고, 안 되면 기기의 음성 기능으로 ---- */
const CLIPS=new Set('__CLIPS__'.split(' ')),au=new Audio(),tts=say
let soundOn=false,playing=0
const SILENT='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='
// 휴대폰은 한 번 누른 뒤에야 소리를 허용하므로, 처음 누르는 순간 미리 열어 둔다
function unlock(){if(soundOn)return;soundOn=true;au.src=SILENT;au.play().catch(()=>{})}
addEventListener('pointerdown',unlock,{once:true,capture:true})
// 소리는 GitHub Pages에서 받고, 막히거나 3초 안에 안 오면 게임 서버의 파일로 바꾼다
let far=/\.(onrender\.com|railway\.app)$/.test(location.hostname)
function playFrom(base,w,wait){return new Promise((ok,no)=>{
 const t=wait&&setTimeout(()=>no(Error('slow')),wait),end=f=>e=>{clearTimeout(t);f(e)}
 au.onended=end(ok);au.onerror=end(()=>no(Error('load')));au.onplaying=()=>clearTimeout(t)
 au.src=base+encodeURIComponent(w)+'.mp3?v='+VER;au.play().catch(end(no))
})}
async function clip(w){
 if(far)try{return await playFrom('https://skywalkerkdk-spec.github.io/Grammar-Saga-Racing/sounds/audio/',w,3000)}
 catch(e){if(e.name==='NotAllowedError'||e.name==='AbortError')throw e;far=false}
 return playFrom('/sounds/audio/',w)
}
async function speak(text){
 const t=++playing,ws=String(text).toLowerCase().split('. ')
 if(!ws.every(w=>CLIPS.has(w)))return tts(text)
 try{for(const w of ws){await clip(w);if(t!==playing)return}}
 catch(e){
  if(t!==playing||e.name==='AbortError')return
  if(e.name==='NotAllowedError'){const b=box.querySelector('.qb-ear');if(b)b.textContent='여기를 눌러 소리 듣기'}
  else tts(text)
 }
}
// 탐색기에서는 선생님이 고른 음성을 쓰되, 기기에 영어 음성이 없으면 녹음 파일로 들려준다
window.say=text=>{if((view&&!hidden)||!('speechSynthesis' in window)||!voices.length)speak(text);else{playing++;au.pause();tts(text)}}

/* ---- 화면 전환 ---- */
function show(html,name){
 endPose();clearInterval(tick);clearTimeout(goT);clearTimeout(stuckT);view=name;box.innerHTML=html;box.scrollTop=0
 paint()
}
function paint(){
 const open=!!view&&!hidden
 box.classList.toggle('show',open);document.body.classList.toggle('qb-open',open)
 let h=''
 if(st?.code&&!open){
  if(host())h=`<span>퀴즈방 <b>${esc(st.code)}</b> · ${lobby?.players.filter(p=>p.on).length||0}명 대기 중</span><button class="btn" data-qb="open">퀴즈방 열기</button>`
  else h=`<span>퀴즈방 <b>${esc(st.code)}</b> · ${esc(me?.name||st.name)} ${team(me?.team)}</span><span>탐색기를 둘러보며 기다리세요. 시작하면 문제가 바로 뜹니다.</span>${soundTest()}<button class="btn" data-qb="leave">나가기</button>`
 }
 bar.innerHTML=h;bar.hidden=!h;document.body.classList.toggle('qb-has-bar',!!h)
}
function close(){hidden=false;view='';show('','')}

/* ---- 연결 ---- */
function connect(first){
 clearTimeout(retryT)
 const s=new WebSocket(location.origin.replace(/^http/,'ws')+'/sounds/quiz');ws=s
 s.onopen=()=>{retry=0;s.send(JSON.stringify(first))}
 s.onmessage=e=>{if(s===ws)on(JSON.parse(e.data))}
 s.onclose=()=>{
  if(s!==ws)return
  ws=null
  if(!st?.token){const b=$('qbErr');if(b&&!b.textContent)b.textContent='서버에 연결하지 못했습니다. 잠시 뒤 다시 눌러 주세요.';busy(false);return}
  retryT=setTimeout(resume,Math.min(5000,500*2**retry++))
 }
}
function resume(){if(st?.token&&!ws)connect(host()?{op:'host',code:st.code,token:st.token}:{op:'join',code:st.code,token:st.token,name:st.name})}
function drop(){const s=ws;ws=null;st=null;me=null;lobby=null;store.set(null);clearTimeout(retryT);s?.close();try{lock?.release()}catch{}lock=null}
const busy=b=>{const g=$('qbGo');if(g){g.disabled=b;g.textContent=b?'연결하는 중… (서버가 쉬고 있었다면 1분쯤 걸립니다)':g.dataset.t}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){resume();awake()}})
async function awake(){try{if(st&&navigator.wakeLock)lock=await navigator.wakeLock.request('screen')}catch{}}

function on(m){
 if(m.op==='fail'){const t=m.text,had=!!st?.token;drop();if(had){notice(t);return}const e=$('qbErr');if(e)e.textContent=t;busy(false);return}
 if(m.op==='closed'){drop();notice(m.text);return}
 if(m.op==='hosted'){st={role:'host',code:m.code,token:m.token};cfg=m.cfg;store.set(st);if(m.v!==VER)return location.reload();view=view==='set'?'':view;awake();return}
 if(m.op==='joined'){const fresh=!st?.token;st={role:'player',code:m.code,token:m.token,name:m.name};store.set(st);if(m.v!==VER)return location.reload();if(fresh)close();awake();return}
 if(m.op==='lobby'){lobby=m;cfg=m.cfg;if(m.phase==='lobby'&&!['set'].includes(view))drawLobby();paint();return}
 if(m.op==='me'){me=m;if(!view)paint();return}
 if(m.op==='back'){if(!host())close();return}
 if(m.op==='notice'){const e=$('qbErr');if(e)e.textContent=m.text;return}
 if(m.op==='count'){hidden=false;solve=!!m.test;count(m.ms);return}
 if(m.op==='q'){clock(m.left);if(host()&&!solve){q=m;return}ask(m);return}
 if(m.op==='result'){result(m);return}
 if(m.op==='done'){clock(m.left);if(host()){solve=false;if(brd)board();return}finished(m);return}
 if(m.op==='board'){clock(m.left);brd=m;hidden=hidden&&view==='board';if(!solve)board();return}
 if(m.op==='end'){end(m);return}
}
function notice(t){hidden=false;show(`<div class="qb-main"><div class="qb-mid"><h2>${esc(t)}</h2><button class="btn primary qb-big" data-qb="exit">탐색기로 돌아가기</button></div></div>`,'note')}

/* ---- 참가 · 방 만들기 ---- */
function soundTest(){return `<button class="btn" type="button" data-qb="test">소리 확인</button>`}
function joinForm(code=''){
 show(`<div class="qb-main"><form class="qb-mid" id="qbForm"><h2>퀴즈배틀 참가</h2>
  <label class="qb-f">방 번호 4자리<input id="qbCode" inputmode="numeric" autocomplete="off" maxlength="4" value="${esc(code)}"></label>
  <label class="qb-f">번호와 이름 (예: 23 김하늘)<input id="qbName" autocomplete="off" maxlength="12"></label>
  <p>듣기 문제는 이 기기에서 소리가 나옵니다. ${soundTest()}<br>안 들리면 볼륨을 올리고 무음 모드와 블루투스 이어폰 연결을 확인하세요.</p>
  <p class="qb-err" id="qbErr" role="alert"></p>
  <button class="btn primary qb-big" id="qbGo" data-t="참가하기">참가하기</button>
  <button class="btn qb-big" type="button" data-qb="exit">취소</button></form></div>`,'join')
 $(code?'qbName':'qbCode').focus()
 $('qbForm').onsubmit=e=>{
  e.preventDefault()
  const c=$('qbCode').value.trim(),n=$('qbName').value.trim()
  if(!/^\d{4}$/.test(c)){$('qbErr').textContent='방 번호 4자리를 적어 주세요.';return}
  if(!n){$('qbErr').textContent='번호와 이름을 적어 주세요.';return}
  $('qbErr').textContent='';st={role:'player',code:'',name:n};busy(true);connect({op:'join',code:c,name:n})
 }
}
const radios=(name,list,v)=>`<div class="qb-ch">${list.map(([k,t])=>`<label><input type="radio" name="${name}" value="${k}"${String(k)===String(v)?' checked':''}><span>${t}</span></label>`).join('')}</div>`
function setup(edit){
 show(`<div class="qb-main"><form class="qb-mid" id="qbForm" style="max-width:640px"><h2>${edit?'퀴즈 설정 바꾸기':'퀴즈방 만들기'}</h2>
  <fieldset class="qb-set"><legend>대결 방식</legend>${radios('teams',[[0,'개인전'],[2,'2팀'],[3,'3팀'],[4,'4팀'],[5,'5팀'],[6,'6팀']],cfg.teams)}</fieldset>
  <fieldset class="qb-set"><legend>문제 종류 (여러 개 선택)</legend><div class="qb-ch">${Object.entries(CAT).map(([k,t])=>`<label><input type="checkbox" name="cats" value="${k}"${cfg.cats.includes(k)?' checked':''}><span>${t}</span></label>`).join('')}</div></fieldset>
  <fieldset class="qb-set"><legend>문제 수</legend>${radios('count',Array.from({length:10},(_,i)=>[i*10+10,i*10+10+'개']),cfg.count)}<p id="qbPool" style="margin-top:7px"></p></fieldset>
  <fieldset class="qb-set"><legend>전체 제한 시간</legend>${radios('time',[[3,'3분'],[5,'5분'],[10,'10분'],[15,'15분'],[20,'20분'],[30,'30분'],[0,'제한 없음']],cfg.time)}</fieldset>
  <p>듣기 문제는 학생 기기에서 소리가 나옵니다. 이어폰을 끼거나 소리를 켜게 해 주세요.</p>
  <p class="qb-err" id="qbErr" role="alert"></p>
  <button class="btn primary qb-big" id="qbGo" data-t="${edit?'저장':'퀴즈방 열기'}">${edit?'저장':'퀴즈방 열기'}</button>
  <button class="btn qb-big" type="button" data-qb="${edit?'lobby':'exit'}">취소</button></form></div>`,'set')
 const F=$('qbForm');let timeSet=edit
 // 고른 종류의 문제가 모자라면 그보다 많은 개수는 막고, 개수에 맞는 시간을 골라 준다 (한 문제 10초쯤)
 const fit=()=>{
  const all=[...F.querySelectorAll('[name=cats]:checked')].reduce((n,x)=>n+SIZES[x.value],0),cs=[...F.querySelectorAll('[name=count]')]
  cs.forEach(x=>x.disabled=+x.value>all)
  if(!cs.some(x=>x.checked&&!x.disabled)){const x=cs.filter(x=>!x.disabled).pop();if(x)x.checked=true}
  const n=+(cs.find(x=>x.checked)?.value||0),need=Math.ceil(n/6)
  $('qbPool').textContent=all?`고른 종류의 문제는 모두 ${all}개입니다. ${n}개를 푸는 데 약 ${need}분 걸립니다.`:''
  if(!timeSet){const t=[3,5,10,15,20,30].find(t=>t>=need);F.querySelector(`[name=time][value="${t}"]`).checked=true}
 }
 F.onchange=e=>{if(e.target.name==='time')timeSet=true;fit()};fit()
 $('qbForm').onsubmit=e=>{
  e.preventDefault()
  const f=new FormData(e.target),c=f.getAll('cats')
  if(!c.length){$('qbErr').textContent='문제 종류를 하나 이상 골라 주세요.';return}
  cfg={cats:c,count:+f.get('count'),time:+f.get('time'),teams:+f.get('teams')}
  if(edit){view='';tx({op:'config',...cfg})}
  else{$('qbErr').textContent='';st={role:'host',code:''};busy(true);connect({op:'host',...cfg})}
 }
}
const roomUrl=()=>location.origin+'/sounds?room='+st.code
function drawLobby(){
 if(!host()||!lobby)return
 const ps=lobby.players,on=ps.filter(p=>p.on).length
 const btn=p=>`<button class="${p.on?'':'off'}" data-kick="${p.id|0}" title="누르면 내보내기">${esc(p.name)}</button>`
 const names=cfg.teams?`<div class="qb-tg">${Array.from({length:cfg.teams},(_,i)=>{const t=ps.filter(p=>p.team===i+1);return `<section>${team(i+1)} ${t.length}명<div class="qb-names">${t.map(btn).join('')}</div></section>`}).join('')}</div>`:`<div class="qb-names">${ps.map(btn).join('')}</div>`
 if(view!=='lobby'){
  let svg='';try{const g=qrcode(0,'M');g.addData(roomUrl());g.make();svg=g.createSvgTag({cellSize:8,margin:1,scalable:true})}catch{}
  show(`<div class="qb-top"><b>퀴즈방</b><span class="sp"></span><button class="btn" data-qb="peek">탐색기 보기</button><button class="btn" data-qb="shut">방 닫기</button></div>
   <div class="qb-main"><div class="qb-lob"><div class="qb-qr">${svg}<div class="qb-code">${esc(st.code)}</div><small>QR을 찍거나, 탐색기에서 '퀴즈배틀 참가하기'를 누르고 번호를 적으세요.</small></div>
   <div><h2 id="qbN"></h2><p id="qbCfg" style="margin:6px 0 14px;color:var(--muted)"></p>
   <div class="qb-row"><button class="btn primary qb-big" data-tx="start" style="padding:0 40px">퀴즈 시작</button><button class="btn qb-big" data-qb="edit">설정</button><button class="btn qb-big" data-tx="shuffle" id="qbShuf">팀 다시 섞기</button><button class="btn qb-big" data-tx="test" id="qbTest">학생 없이 시험해 보기</button></div>
   <p class="qb-err" id="qbErr" role="alert"></p><div id="qbNames"></div></div></div></div>`,'lobby')
 }
 $('qbN').textContent=on?`${on}명이 들어왔습니다`:'학생을 기다리고 있습니다'
 $('qbCfg').textContent=`${cfg.teams?cfg.teams+'팀 대결':'개인전'} · ${cfg.count}문제 · ${cfg.time?cfg.time+'분':'시간 제한 없음'} · ${cfg.cats.map(c=>CAT[c]).join(', ')}`
 $('qbShuf').hidden=!cfg.teams;$('qbTest').hidden=on>0;$('qbNames').innerHTML=names
}

/* ---- 문제 풀기: 각자 자기 속도로 ---- */
function clock(left){endAt=left?performance.now()+left:0}
const mmss=()=>{const t=Math.max(0,Math.ceil((endAt-performance.now())/1000));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
function runClock(){clearInterval(tick);const f=()=>{const e=$('qbClock');if(e)e.textContent=endAt?'남은 시간 '+mmss():''};f();tick=setInterval(f,250)}
const top=mid=>`<div class="qb-top">${mid}<span class="sp"></span><span id="qbClock" style="font-variant-numeric:tabular-nums"></span>${host()?`${brd?.test?`<button class="btn" data-qb="flip">${solve?'현황판 보기':'직접 풀어 보기'}</button>`:''}<button class="btn" data-qb="stop">끝내기</button>`:`<span class="qb-who">${esc(me?.name||st?.name||'')}</span>${team(me?.team)}`}</div>`
function count(ms){
 show(`<div class="qb-count"><small>곧 시작합니다. 서두르지 말고 정확하게 푸세요.</small><span id="qbC"></span></div>`,'count')
 const t=performance.now()+ms,f=()=>{const e=$('qbC');if(e)e.textContent=Math.max(1,Math.min(3,Math.ceil((t-performance.now())/1000)))};f();tick=setInterval(f,100)
}
function body(){
 if(q.pose)return '<div class="qb-pose" id="qbPose"></div>'
 if(q.say)return '<button class="btn primary qb-ear" data-qb="hear">다시 듣기</button>'
 return q.word?`<div class="qb-word">${word(q.word)}</div>`:''
}
function ask(m){
 hidden=false;q=m;picked=-1
 show(`${top(`<b>${m.n+1} / ${m.total}</b><span>${CAT[m.cat]||''}</span><span id="qbRight">맞힌 개수 ${m.right}</span>`)}<div class="qb-time"><i style="transform:scaleX(${m.n/m.total})"></i></div>
  <div class="qb-main"><div class="qb-q"><h2>${esc(m.q)}</h2>${body()}</div><div class="qb-opts">${m.opts.map((o,i)=>`<button class="qb-o" data-o="${i}"><kbd>${i+1}</kbd><span>${word(o)}</span></button>`).join('')}</div><div id="qbFb" aria-live="polite"></div></div>`,'q')
 runClock()
 if(m.pose)startPose(m.pose)
 if(m.say)setTimeout(()=>q===m&&view==='q'&&picked<0&&speak(m.say),350)
}
function choose(i){if(view!=='q'||picked>=0||!q.opts[i])return;picked=i;box.querySelectorAll('.qb-o').forEach((b,k)=>{b.disabled=true;b.classList.toggle('mine',k===i)});tx({op:'answer',n:q.n,i})
 // 4초 안에 채점이 안 오면 연결이 끊긴 것이므로 다시 연결한다 (풀던 문제부터 이어진다)
 clearTimeout(stuckT);stuckT=setTimeout(()=>{const s=ws;ws=null;s?.close();resume()},4000)}
// 답을 고르면 저절로 다음 문제로. 해설을 읽도록 3초 뒤
function go(){clearTimeout(goT);const b=$('qbNext');if(b)b.disabled=true;tx({op:'next'})}
function result(m){
 if(view!=='q'||q?.n!==m.n)return
 clearTimeout(stuckT);picked=m.i
 box.querySelectorAll('.qb-o').forEach((b,i)=>{b.disabled=true;b.classList.toggle('mine',i===m.i);b.classList.toggle('dim',i!==m.a);if(i===m.a)b.insertAdjacentHTML('beforeend','<em>정답</em>')})
 $('qbRight').textContent='맞힌 개수 '+m.right
 $('qbFb').innerHTML=`<div class="qb-fb ${m.ok?'ok':'no'}"><div><strong>${m.ok?'정답입니다!':'아쉽습니다'}</strong> ${m.right&&m.of>1?`<span>지금 ${m.of}명 중 ${m.rank}위</span>`:''}<p>${esc(m.why)}</p></div>
  <div class="qb-row"><button class="btn qb-big" data-say="${esc(m.say)}">${m.say.includes('. ')?'두 단어':esc(m.say)} 듣기</button><button class="btn primary qb-big" data-qb="go" id="qbNext" style="--t:3s">${m.last?'결과 보기':'다음 문제'}</button></div></div>`
 $('qbNext').focus({preventScroll:true});$('qbFb').scrollIntoView({block:'nearest'})
 clearTimeout(goT);goT=setTimeout(go,3000)
}
const review=list=>list?.length?`<div><h3>틀린 문제 다시 보기</h3><ol class="qb-list">${list.map(h=>`<li><span class="nm">${h.word?`<span class="qb-mini">${word(h.word)}</span> `:''}${esc(h.q)}<br><b>정답 ${word(h.ans)}</b> <small>내 답 ${word(h.mine)}</small><br><small>${esc(h.why)}</small></span><button class="btn" data-say="${esc(h.say)}">듣기</button></li>`).join('')}</ol></div>`:''
function finished(m){
 hidden=false
 show(`${top('<b>다 풀었습니다</b>')}<div class="qb-main"><div class="qb-res ok"><strong>${m.total}문제 중 ${m.right}개 정답</strong>다른 친구들이 다 풀면 순위가 나옵니다.</div>${review(m.miss)}</div>`,'done');runClock()
}
const board1=list=>`<ol class="qb-list">${list.map((p,i)=>`<li><span class="r">${p.rank||i+1}</span><span class="nm">${esc(p.name)} ${team(p.team)}</span><span class="pt">${p.right|0}개</span></li>`).join('')}</ol>`
function bars(ts){return [...ts].sort((a,b)=>b.score-a.score).map(t=>`<div class="qb-bar">${team(t.team)}<div><i class="tm${t.team|0}" style="width:${Math.min(100,+t.score||0)}%"></i></div><b>${num(t.score)}점</b></div>`).join('')}
/* 선생님 현황판 */
function board(){
 const m=brd
 if(view!=='board'){show(`${top('<b>문제 푸는 중</b><span id="qbN"></span>')}<div class="qb-main"><div id="qbTeams"></div><h3 id="qbUp"></h3><div class="qb-grid" id="qbGrid"></div></div>`,'board');runClock()}
 $('qbN').textContent=`${m.done} / ${m.all}명 완료`
 $('qbUp').textContent=m.players.length?'상위 절반 순위':'문제를 풀기 시작하면 상위 절반의 순위가 나옵니다'
 $('qbTeams').innerHTML=m.teams.length?`<h3>팀 점수 (팀원 정답률 평균)</h3>${bars(m.teams)}`:''
 $('qbGrid').innerHTML=m.players.map(p=>`<div class="${p.on?'':'off'}"><span class="r">${p.n?p.rank+'위':''}</span><span class="nm">${esc(p.name)} ${team(p.team)}</span><b>${p.right|0}개</b><i><u style="width:${p.n/m.total*100}%"></u></i><small>${p.n>=m.total?'완료':`${p.n|0} / ${m.total}`}</small></div>`).join('')
}
function end(m){
 hidden=false;solve=false;const win=[...m.teams].sort((a,b)=>b.score-a.score),best=win.length?win.filter(t=>t.score===win[0].score).map(t=>t.team+'팀'):m.top.filter(p=>p.rank===1).map(p=>esc(p.name))
 const title=!best.length?'퀴즈가 끝났습니다':best.length>3?`공동 1위 ${best.length}${win.length?'팀':'명 이상'}`:best.join(', ')+(best.length>1?' 공동 1위':' 1위')
 const mine=m.me?`<div class="qb-res ok"><strong>${m.me.of}명 중 ${m.me.rank}위</strong>${m.total}문제 중 ${m.me.right}개 정답</div>`:''
 const hard=m.hard?.length?`<div><h3>많이 틀린 문제</h3><ol class="qb-list">${m.hard.map(h=>`<li><span class="nm">${h.word?`<span class="qb-mini">${word(h.word)}</span> `:''}${esc(h.q)} <small>정답 ${word(h.ans)}</small></span><span class="pt">${h.answered}명 중 ${h.right}명 정답</span></li>`).join('')}</ol></div>`:''
 show(`<div class="qb-top"><b>결과</b><span class="sp"></span>${host()?'<button class="btn" data-tx="lobby">대기실로</button><button class="btn" data-qb="peek">탐색기 보기</button><button class="btn" data-qb="shut">방 닫기</button>':team(me?.team)}</div>
  <div class="qb-main"><h2 style="text-align:center;font-size:clamp(28px,4.6vw,56px);color:var(--accent)">${title}</h2>${mine}
  <div class="qb-cols">${m.teams.length?`<div><h3>팀 점수 (팀원 정답률 평균)</h3>${bars(m.teams)}</div>`:''}<div><h3>${host()?'맞힌 개수 순위 (상위 절반)':'맞힌 개수 순위'}</h3>${board1(m.top)}</div>${hard}${review(m.miss)}</div>
  ${host()?`<div class="qb-row" style="justify-content:center"><button class="btn primary qb-big" data-tx="${m.test?'test':'start'}" style="padding:0 40px">${m.test?'한 번 더 시험하기':'한 판 더'}</button></div><p class="qb-err" id="qbErr"></p>`:'<button class="btn primary qb-big" data-qb="home">탐색기로 돌아가 기다리기</button><p class="qb-note">방에 그대로 남아 있어 다음 판이 시작되면 자동으로 참가합니다.</p>'}</div>`,'end')
}

/* ---- 입 모양: 탐색기의 단면도를 그대로 빌려 와 움직인다 ---- */
const views=document.querySelector('.views'),spot=document.createComment('views')
let flowWas=true
function startPose(stages){
 playToken++;const t=++poseOn
 flowWas=$('tFlow').classList.contains('on');$('tFlow').classList.add('on')
 views.before(spot);$('qbPose').append(views)
 ;(async()=>{while(t===poseOn){await tweenTo(full({}),350);for(const s of stages){await wait(250);if(t!==poseOn)return;await tweenTo(full(s),600);if(t!==poseOn)return;await wait(1000)}}})()
}
function endPose(){
 if(!spot.parentNode)return
 poseOn++;spot.replaceWith(views);$('tFlow').classList.toggle('on',flowWas);draw(curParams);freeze(0)
}

/* ---- 누르기 ---- */
$('qbJoin').onclick=()=>{if(st?.token){hidden=false;host()?paint():0;return}joinForm()}
$('qbHost').onclick=()=>{if(host()&&st.token){hidden=false;paint();return}if(st?.token)return;setup()}
function act(e){
 const b=e.target.closest('button');if(!b)return
 if(b.dataset.o!==undefined&&view==='q')return choose(+b.dataset.o)
 if(b.dataset.tx)return tx({op:b.dataset.tx})
 if(b.dataset.kick){if(b.classList.contains('ask'))tx({op:'kick',id:+b.dataset.kick});else{const n=b.textContent;b.classList.add('ask');b.textContent='내보내기?';setTimeout(()=>{if(b.isConnected){b.classList.remove('ask');b.textContent=n}},2500)}return}
 if(b.dataset.say&&view==='q'){clearTimeout(goT);$('qbNext')?.classList.add('hold')}
 const a=b.dataset.qb
 if(a==='exit'){if(!st?.token)drop();close()}
 else if(a==='home')close()
 else if(a==='leave'){tx({op:'leave'});drop();close()}
 else if(a==='open'){hidden=false;if(!view)drawLobby();paint()}
 else if(a==='peek'){hidden=true;paint()}
 else if(a==='edit')setup(true)
 else if(a==='lobby'){view='';drawLobby()}
 else if(a==='hear'){speak(q.say);b.textContent='다시 듣기'}
 else if(a==='go')go()
 else if(a==='flip'){solve=!solve;if(solve)tx({op:'next'});else board()}
 else if(a==='stop'){if(b.dataset.sure)tx({op:'stop'});else{b.dataset.sure=1;b.textContent='정말 끝내기';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='끝내기'}},2500)}}
 else if(a==='test')speak('soundtest')
 else if(a==='shut'){if(b.dataset.sure){tx({op:'close'});drop();close()}else{b.dataset.sure=1;b.textContent='정말 닫기';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='방 닫기'}},2500)}}
}
box.addEventListener('click',act);bar.addEventListener('click',act)
document.addEventListener('keydown',e=>{if(view==='q'&&!hidden&&/^[1-4]$/.test(e.key))choose(+e.key-1)})

/* ---- 시작: 새로 고침이면 이어서, QR이면 이름만 묻기 ---- */
const code=new URLSearchParams(location.search).get('room')
st=store.get()
if(code&&st?.code!==code&&st?.role!=='host')st=null
if(st?.token)resume()
else{st=null;if(/^\d{4}$/.test(code||''))joinForm(code)}
if(code)try{history.replaceState(null,'',location.pathname+location.hash)}catch{}
}
