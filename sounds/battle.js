/* 퀴즈배틀 화면. index.html의 $, fmt, say, full, tweenTo, curParams, select, cur, qrcode를 함께 씁니다. */
{
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const word=w=>esc(w).replace(/\[(.+?)\]/g,'<b>$1</b>')
const num=n=>Number(n||0).toLocaleString('ko-KR')
const team=t=>t?`<span class="tm tm${t|0}">${t|0}팀</span>`:''
const CAT={vowel:'모음 철자',cons:'자음 철자',mouth:'입 모양',voice:'유성·무성',listen:'듣기'}
const KEY='sounds-battle'
document.body.insertAdjacentHTML('beforeend','<div id="qb" role="dialog" aria-modal="true" aria-label="퀴즈배틀"></div><div id="qbBar" hidden></div>')
const box=$('qb'),bar=$('qbBar')
let ws=null,st=null,retry=0,retryT=0,lobby=null,me=null,q=null,picked=-1,done=false,hidden=false,view='',tick=0,poseOn=0,lock=null,cfg={cats:['vowel','cons','mouth','voice'],count:10,time:15,teams:0,auto:true}

const store={get(){try{return JSON.parse(sessionStorage.getItem(KEY))}catch{return null}},set(v){try{v?sessionStorage.setItem(KEY,JSON.stringify(v)):sessionStorage.removeItem(KEY)}catch{}}}
const tx=o=>{if(ws?.readyState===1)ws.send(JSON.stringify(o))}
const host=()=>st?.role==='host'

/* ---- 화면 전환 ---- */
function show(html,name){
 endPose();clearInterval(tick);view=name;box.innerHTML=html;box.scrollTop=0
 paint()
}
function paint(){
 const open=!!view&&!hidden
 box.classList.toggle('show',open);document.body.classList.toggle('qb-open',open)
 let h=''
 if(st?.code&&!open){
  if(host())h=`<span>퀴즈방 <b>${esc(st.code)}</b> · ${lobby?.players.filter(p=>p.on).length||0}명 대기 중</span><button class="btn" data-qb="open">퀴즈방 열기</button>`
  else h=`<span>퀴즈방 <b>${esc(st.code)}</b> · ${esc(me?.name||st.name)} ${team(me?.team)}</span><span>탐색기를 둘러보며 기다리세요. 시작하면 문제가 바로 뜹니다.</span><button class="btn" data-qb="leave">나가기</button>`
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
 if(m.op==='hosted'){st={role:'host',code:m.code,token:m.token};cfg=m.cfg;store.set(st);view=view==='set'?'':view;awake();return}
 if(m.op==='joined'){const fresh=!st?.token;st={role:'player',code:m.code,token:m.token,name:m.name};store.set(st);if(fresh)close();awake();return}
 if(m.op==='lobby'){lobby=m;cfg=m.cfg;if(m.phase==='lobby'&&!['set'].includes(view))drawLobby();paint();return}
 if(m.op==='me'){me=m;if(!view)paint();return}
 if(m.op==='back'){if(!host())close();return}
 if(m.op==='notice'){const e=$('qbErr');if(e)e.textContent=m.text;return}
 if(m.op==='count'){hidden=false;count(m.ms);return}
 if(m.op==='q'){ask(m);return}
 if(m.op==='got'){if(q?.n===m.n){picked=m.i;marks()}return}
 if(m.op==='progress'){const p=$('qbProg');if(p)p.textContent=`${m.done} / ${m.of}명 응답`;return}
 if(m.op==='reveal'){reveal(m);return}
 if(m.op==='end'){end(m);return}
 if(m.op==='wait')show(`${top('')}<div class="qb-main"><div class="qb-mid"><h2>참가했습니다</h2><p>다음 문제부터 함께 풉니다. 잠시만 기다려 주세요.</p></div></div>`,'wait')
}
function notice(t){hidden=false;show(`<div class="qb-main"><div class="qb-mid"><h2>${esc(t)}</h2><button class="btn primary qb-big" data-qb="exit">탐색기로 돌아가기</button></div></div>`,'note')}

/* ---- 참가 · 방 만들기 ---- */
function unlock(){try{const u=new SpeechSynthesisUtterance('a');u.volume=0;u.lang='en-US';speechSynthesis.speak(u)}catch{}}
function soundTest(){return `<button class="btn" type="button" data-qb="test">소리 확인</button>`}
function joinForm(code=''){
 show(`<div class="qb-main"><form class="qb-mid" id="qbForm"><h2>퀴즈배틀 참가</h2>
  <label class="qb-f">방 번호 4자리<input id="qbCode" inputmode="numeric" autocomplete="off" maxlength="4" value="${esc(code)}"></label>
  <label class="qb-f">번호와 이름 (예: 23 김하늘)<input id="qbName" autocomplete="off" maxlength="12"></label>
  <p>듣기 문제는 이 기기에서 소리가 나옵니다. ${soundTest()}</p>
  <p class="qb-err" id="qbErr" role="alert"></p>
  <button class="btn primary qb-big" id="qbGo" data-t="참가하기">참가하기</button>
  <button class="btn qb-big" type="button" data-qb="exit">취소</button></form></div>`,'join')
 $(code?'qbName':'qbCode').focus()
 $('qbForm').onsubmit=e=>{
  e.preventDefault()
  const c=$('qbCode').value.trim(),n=$('qbName').value.trim()
  if(!/^\d{4}$/.test(c)){$('qbErr').textContent='방 번호 4자리를 적어 주세요.';return}
  if(!n){$('qbErr').textContent='번호와 이름을 적어 주세요.';return}
  unlock();$('qbErr').textContent='';st={role:'player',code:'',name:n};busy(true);connect({op:'join',code:c,name:n})
 }
}
const radios=(name,list,v)=>`<div class="qb-ch">${list.map(([k,t])=>`<label><input type="radio" name="${name}" value="${k}"${String(k)===String(v)?' checked':''}><span>${t}</span></label>`).join('')}</div>`
function setup(edit){
 show(`<div class="qb-main"><form class="qb-mid" id="qbForm" style="max-width:640px"><h2>${edit?'퀴즈 설정 바꾸기':'퀴즈방 만들기'}</h2>
  <fieldset class="qb-set"><legend>대결 방식</legend>${radios('teams',[[0,'개인전'],[2,'2팀'],[3,'3팀'],[4,'4팀'],[5,'5팀'],[6,'6팀']],cfg.teams)}</fieldset>
  <fieldset class="qb-set"><legend>문제 종류 (여러 개 선택)</legend><div class="qb-ch">${Object.entries(CAT).map(([k,t])=>`<label><input type="checkbox" name="cats" value="${k}"${cfg.cats.includes(k)?' checked':''}><span>${t}</span></label>`).join('')}</div></fieldset>
  <fieldset class="qb-set"><legend>문제 수</legend>${radios('count',[[5,'5문제'],[10,'10문제'],[15,'15문제'],[20,'20문제']],cfg.count)}</fieldset>
  <fieldset class="qb-set"><legend>문제당 시간</legend>${radios('time',[[10,'10초'],[15,'15초'],[20,'20초'],[30,'30초']],cfg.time)}</fieldset>
  <p>듣기 문제는 학생 기기에서 소리가 나옵니다. 이어폰을 끼거나 소리를 켜게 해 주세요.</p>
  <p class="qb-err" id="qbErr" role="alert"></p>
  <button class="btn primary qb-big" id="qbGo" data-t="${edit?'저장':'퀴즈방 열기'}">${edit?'저장':'퀴즈방 열기'}</button>
  <button class="btn qb-big" type="button" data-qb="${edit?'lobby':'exit'}">취소</button></form></div>`,'set')
 $('qbForm').onsubmit=e=>{
  e.preventDefault()
  const f=new FormData(e.target),c=f.getAll('cats')
  if(!c.length){$('qbErr').textContent='문제 종류를 하나 이상 골라 주세요.';return}
  cfg={cats:c,count:+f.get('count'),time:+f.get('time'),teams:+f.get('teams'),auto:cfg.auto}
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
 $('qbCfg').textContent=`${cfg.teams?cfg.teams+'팀 대결':'개인전'} · ${cfg.count}문제 · ${cfg.time}초 · ${cfg.cats.map(c=>CAT[c]).join(', ')}`
 $('qbShuf').hidden=!cfg.teams;$('qbTest').hidden=on>0;$('qbNames').innerHTML=names
}

/* ---- 문제 풀기 ---- */
const top=(mid)=>`<div class="qb-top">${mid}<span class="sp"></span>${host()?`<label><input type="checkbox" id="qbAuto"${cfg.auto?' checked':''}>자동으로 넘기기</label><button class="btn" data-tx="next" id="qbNext">다음</button><button class="btn" data-tx="stop">그만하기</button>`:`<span>${esc(me?.name||st?.name||'')}</span>${team(me?.team)}`}</div>`
function count(ms){
 show(`<div class="qb-count"><small>곧 시작합니다</small><span id="qbC"></span></div>`,'count')
 const t=performance.now()+ms,f=()=>{const e=$('qbC');if(e)e.textContent=Math.max(1,Math.min(3,Math.ceil((t-performance.now())/1000)))};f();tick=setInterval(f,100)
}
function body(){
 if(q.pose)return '<div class="qb-pose" id="qbPose"></div>'
 if(q.say)return `<button class="btn primary qb-ear" data-qb="hear">${host()?'이 화면에서 들려주기':'다시 듣기'}</button>`
 return q.word?`<div class="qb-word">${word(q.word)}</div>`:''
}
const look=()=>host()&&!q?.test // 선생님은 시험 모드일 때만 답을 고른다
const options=()=>`<div class="qb-opts">${q.opts.map((o,i)=>`<button class="qb-o" data-o="${i}"${look()?' disabled':''}><kbd>${i+1}</kbd><span>${esc(o)}</span></button>`).join('')}</div>`
function ask(m){
 hidden=false;q=m;picked=-1;done=false
 show(`${top(`<b>${m.n+1} / ${m.total}</b><span>${CAT[m.cat]||''}${m.test&&host()?' · 시험 중 (답을 직접 골라 보세요)':''}</span>`)}<div class="qb-time"><i id="qbT"></i></div>
  <div class="qb-main"><div class="qb-q"><h2>${esc(m.q)}</h2>${body()}</div>${options()}<div class="qb-note" id="qbProg" aria-live="polite">${host()?'':'빨리 맞힐수록 점수가 높습니다'}</div></div>`,'q')
 if(host())$('qbNext').textContent='정답 보기'
 const t=$('qbT'),r=m.left/m.ms;t.style.transform=`scaleX(${r})`;t.offsetWidth
 t.style.transition=`transform ${m.left}ms linear`;t.style.transform='scaleX(0)'
 tick=setInterval(()=>{if(!look()&&picked<0&&m.left-(performance.now()-t0)<=0){done=true;marks();if(!host())$('qbProg').textContent='시간이 끝났습니다'}},200)
 const t0=performance.now()
 if(m.pose)startPose(m.pose)
 if(m.say&&!look()&&picked<0)setTimeout(()=>q===m&&view==='q'&&say(m.say),350)
}
function marks(){
 if(view!=='q')return
 document.querySelectorAll('.qb-o').forEach((b,i)=>{b.disabled=picked>=0||done||look();b.classList.toggle('mine',i===picked);b.classList.toggle('dim',(picked>=0||done)&&i!==picked)})
 if(picked>=0&&!host())$('qbProg').textContent='답을 냈습니다. 다른 친구들을 기다리는 중입니다.'
}
function choose(i){if(view!=='q'||look()||picked>=0||done||!q.opts[i])return;picked=i;marks();tx({op:'answer',n:q.n,i})}
const board=(list,right)=>`<ol class="qb-list">${list.map((p,i)=>`<li><span class="r">${p.rank||i+1}</span><span class="nm">${esc(p.name)} ${team(p.team)}</span>${p.gain?`<small>+${num(p.gain)}</small>`:''}${right?`<small>${p.right|0}개 정답</small>`:''}<span class="pt">${num(p.score)}</span></li>`).join('')}</ol>`
function bars(ts){
 const max=Math.max(1,...ts.map(t=>t.score))
 return [...ts].sort((a,b)=>b.score-a.score).map(t=>`<div class="qb-bar">${team(t.team)}<div><i class="tm${t.team|0}" style="width:${t.score/max*100}%"></i></div><b>${num(t.score)}</b></div>`).join('')
}
function reveal(m){
 hidden=false
 if(!q||q.n!==m.n)q=null
 const mine=m.me
 const res=mine?`<div class="qb-res ${mine.ok?'ok':'no'}"><strong>${mine.ok?'정답입니다! +'+num(mine.gain):mine.i<0?'답을 내지 못했습니다':'아쉽습니다'}</strong>${mine.ok&&mine.streak>1?mine.streak+'문제 연속 정답 · ':''}${num(mine.score)}점 · ${mine.of}명 중 ${mine.rank}위</div>`:''
 const opt=q?options():''
 show(`${top(`<b>${m.n+1} / ${m.total}</b><span>정답 확인</span>`)}<div class="qb-time"><i id="qbT" style="background:var(--blue)"></i></div><div class="qb-main">${res}
  ${q?.word?`<div class="qb-word" style="text-align:center;font-size:clamp(34px,6vw,72px)">${word(q.word)}</div>`:''}${opt}
  <div class="qb-why">${esc(m.why)} <button class="btn" data-say="${esc(m.say)}" style="margin-left:6px">${esc(m.say)} 듣기</button></div>
  <div class="qb-cols">${m.teams.length?`<div><h3>팀 점수</h3>${bars(m.teams)}</div>`:''}<div><h3>지금 순위</h3>${board(m.top)}</div></div></div>`,'reveal')
 box.querySelectorAll('.qb-o').forEach((b,i)=>{
  b.disabled=true;b.classList.toggle('dim',i!==m.a);b.classList.toggle('mine',mine?.i===i)
  const tag=(i===m.a?'정답 ':'')+(host()?(m.dist[i]|0)+'명':'');if(tag.trim())b.insertAdjacentHTML('beforeend',`<em>${tag}</em>`)
 })
 if(host()){$('qbNext').textContent=m.n+1<m.total?'다음 문제':'결과 보기';}
 const t=$('qbT');if(m.auto){t.offsetWidth;t.style.transition=`transform ${m.auto}ms linear`;t.style.transform='scaleX(0)'}else t.parentNode.style.visibility='hidden'
}
function end(m){
 hidden=false;const win=m.teams.length?[...m.teams].sort((a,b)=>b.score-a.score):[],best=win.filter(t=>t.score===win[0]?.score)
 const title=win.length?best.map(t=>t.team+'팀').join(', ')+(best.length>1?' 공동 우승':' 우승'):m.top[0]?esc(m.top[0].name)+' 우승':'퀴즈가 끝났습니다'
 const mine=m.me?`<div class="qb-res ok"><strong>${m.me.of}명 중 ${m.me.rank}위</strong>${num(m.me.score)}점 · ${m.total}문제 중 ${m.me.right}개 정답</div>`:''
 const hard=m.hard?.length?`<div><h3>많이 틀린 문제</h3><ol class="qb-list">${m.hard.map(h=>`<li><span class="nm">${h.word?`<b class="ipa">${esc(h.word.replace(/[\[\]]/g,''))}</b> `:''}${esc(h.q)} <small>정답 ${esc(h.ans)}</small></span><span class="pt">${h.right} / ${h.answered}명</span></li>`).join('')}</ol></div>`:''
 show(`<div class="qb-top"><b>결과</b><span class="sp"></span>${host()?'<button class="btn" data-tx="lobby">대기실로</button><button class="btn" data-qb="peek">탐색기 보기</button><button class="btn" data-qb="shut">방 닫기</button>':team(me?.team)}</div>
  <div class="qb-main"><h2 style="text-align:center;font-size:clamp(30px,5vw,60px);color:var(--accent)">${title}</h2>${mine}
  <div class="qb-cols">${m.teams.length?`<div><h3>팀 점수</h3>${bars(m.teams)}</div>`:''}<div><h3>개인 순위</h3>${board(m.top,true)}</div>${hard}</div>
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
 const a=b.dataset.qb
 if(a==='exit'){if(!st?.token)drop();close()}
 else if(a==='home')close()
 else if(a==='leave'){tx({op:'leave'});drop();close()}
 else if(a==='open'){hidden=false;if(!view)drawLobby();paint()}
 else if(a==='peek'){hidden=true;paint()}
 else if(a==='edit')setup(true)
 else if(a==='lobby'){view='';drawLobby()}
 else if(a==='hear')say(q.say)
 else if(a==='test')say('Hello! Can you hear me?')
 else if(a==='shut'){if(b.dataset.sure){tx({op:'close'});drop();close()}else{b.dataset.sure=1;b.textContent='정말 닫기';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='방 닫기'}},2500)}}
}
box.addEventListener('click',act);bar.addEventListener('click',act)
box.addEventListener('change',e=>{if(e.target.id==='qbAuto'){cfg.auto=e.target.checked;tx({op:'auto',on:cfg.auto});if(view==='reveal'&&!cfg.auto)$('qbT').parentNode.style.visibility='hidden'}})
document.addEventListener('keydown',e=>{if(view==='q'&&!hidden&&/^[1-4]$/.test(e.key))choose(+e.key-1)})

/* ---- 시작: 새로 고침이면 이어서, QR이면 이름만 묻기 ---- */
const code=new URLSearchParams(location.search).get('room')
st=store.get()
if(code&&st?.code!==code&&st?.role!=='host')st=null
if(st?.token)resume()
else{st=null;if(/^\d{4}$/.test(code||''))joinForm(code)}
if(code)try{history.replaceState(null,'',location.pathname+location.hash)}catch{}
}
