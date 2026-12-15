// 서버를 켠 상태에서: node sounds/quiz-test.js — 학생 30명, 자기 속도 풀이, 재접속, 팀 점수, 정답 유출 여부를 확인
import {WebSocket} from 'ws'
import assert from 'node:assert/strict'
const url='ws://127.0.0.1:'+(process.env.PORT||3000)+'/sounds/quiz',sleep=t=>new Promise(r=>setTimeout(r,t))
const until=async(f,n=400)=>{for(;n--;){if(f())return;await sleep(50)}throw Error('timeout '+f)}
function open(first,onq){const u={got:{},log:[]};u.ws=new WebSocket(url);u.tx=o=>u.ws.send(JSON.stringify(o));u.ws.on('open',()=>u.tx(first));u.ws.on('error',()=>{});u.ws.on('close',()=>u.closed=true)
 u.ws.on('message',r=>{const m=JSON.parse(r);u.got[m.op]=m;u.log.push(m);if(m.op==='q'||m.op==='result')onq?.(u,m)});return u}
const host=open({op:'host',cats:['vowel','cons','odd','same','mouth','voice','listen'],count:10,time:5,teams:4})
await until(()=>host.got.hosted);const {code,token}=host.got.hosted
const play=i=>(u,m)=>{
 if(m.op==='q'){assert(!('a' in m)&&!('why' in m));if(m.cat!=='listen')assert(!m.say);if(i!==7||m.n<3)setTimeout(()=>{u.tx({op:'answer',n:m.n,i:i%m.opts.length});u.tx({op:'answer',n:m.n,i:0})},20+i*4)}
 else setTimeout(()=>u.ws.readyState===1&&u.tx({op:'next'}),10)
}
const kids=[];for(let i=0;i<30;i++)kids.push(open({op:'join',code,name:i+1+' 학생'},play(i)))
await until(()=>host.got.lobby?.players.length===30)
const sizes=[1,2,3,4].map(t=>host.got.lobby.players.filter(p=>p.team===t).length);assert(Math.max(...sizes)-Math.min(...sizes)<=1)
const dup=open({op:'join',code,name:'1 학생'});await until(()=>dup.got.fail);assert.match(dup.got.fail.text,/같은 이름/)
const bad=open({op:'join',code:'0000',name:'x'});await until(()=>bad.got.fail)
kids[0].tx({op:'start'});await sleep(200);assert(!host.got.count,'학생은 시작할 수 없다')
host.tx({op:'start'});await until(()=>kids[29].got.q)
assert(!host.got.q,'선생님 화면에는 문제가 가지 않는다');assert(new Set(kids.map(k=>k.log.find(m=>m.op==='q').q+k.log.find(m=>m.op==='q').word)).size>3,'문제 순서가 서로 다르다')
await until(()=>kids[3].log.filter(m=>m.op==='result').length>=2)
const before=kids[3].log.filter(m=>m.op==='result').length,tk=kids[3].got.joined.token;kids[3].ws.terminate();await sleep(200)
kids[3]=open({op:'join',code,token:tk,name:'4 학생'},play(3));await until(()=>kids[3].got.q);assert(kids[3].log.find(m=>m.op==='q').n>=before,'이어서 푼다')
host.ws.terminate();await sleep(100)
const h2=open({op:'host',code,token});await until(()=>h2.got.board);const spy=open({op:'host',code,token:'x'});await until(()=>spy.got.fail)
const late=open({op:'join',code,name:'늦은 학생'},play(1));await until(()=>late.got.done)
await until(()=>h2.got.board.done===30);await sleep(3000)
assert(!h2.got.end,'아직 푸는 학생이 있으면 끝나지 않는다');assert.equal(h2.got.board.all,31)
for(const k of [...kids,late]){const rs=k.log.filter(m=>m.op==='result');assert.equal(new Set(rs.map(m=>m.n)).size,rs.length)}
assert.equal(kids[5].got.done.right,kids[5].log.filter(m=>m.op==='result'&&m.ok).length);assert.equal(kids[5].got.done.miss.length,10-kids[5].got.done.right)
h2.tx({op:'stop'});await until(()=>h2.got.end&&kids[9].got.end)
const e=h2.got.end;assert.equal(e.all,31)
const scores=[...kids,late].map(k=>k.got.end.me.right).sort((a,b)=>b-a),cut=scores[15],want=scores.filter(x=>x>0&&x>=cut)
for(const got of [h2.got.board.players,e.top]){assert.deepEqual(got.map(p=>p.right),want,'상위 절반만 보낸다')}
for(const k of [...kids,late])assert(k.got.end.top.every(p=>p.right>=cut))
assert.equal(kids[7].got.end.me.of,31);assert.equal(e.teams.length,4);assert(e.top.every((p,i)=>!i||e.top[i-1].right>=p.right))
console.log('팀',e.teams.map(t=>t.score),'1위',e.top[0],'많이 틀린 문제',e.hard.length)
h2.tx({op:'kick',id:kids[0].got.joined.id});await until(()=>kids[0].got.closed);kids[7].ws.terminate();await sleep(100)
h2.got={};h2.tx({op:'start'});await until(()=>h2.got.end,800);console.log('모두 풀면 자동 종료')
h2.tx({op:'close'});await until(()=>kids[20].closed&&late.closed)
console.log('통과');process.exit()
