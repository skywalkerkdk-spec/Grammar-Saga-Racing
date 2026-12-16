import {WebSocket} from 'ws'
import assert from 'node:assert/strict'
const clients=[]
const sleep=t=>new Promise(r=>setTimeout(r,t))
async function until(fn){for(let i=0;i<240;i++){if(fn())return;await sleep(50)}throw Error('timeout '+fn)}
async function join(options){
 const ws=new WebSocket('ws://127.0.0.1:'+(process.env.PORT||3000)+'/race')
 const user={ws,send:m=>ws.send(JSON.stringify(m))}
 clients.push(user)
 ws.on('message',raw=>{
 const m=JSON.parse(raw)
 if(m.error)user.error=m.error
 if(m.notice)user.notice=m.notice
 if(m.op==='joined')Object.assign(user,m)
 if(m.op==='podium')user.scores=m.scores
 if(m.op==='report')user.report=m
 if(m.op==='lobby')user.room=m
 if(m.op==='qualify'&&m.questions)m.questions.forEach((q,k)=>ws.send(JSON.stringify({op:'qa',k,pick:q.choices[0]}))) // finish the qualifier at once
 if(m.op==='state'){
 m.bag??=user.state?.bag // the server sends the item bag only when it changes
 m.hazards??=[]
 user.state=m
 if(m.question)user.q=m.question
 if(!m.remaining&&!user.start)user.start=Date.now()
 }
 })
 ws.on('open',()=>user.send({op:'join',...options}))
 await until(()=>user.no||user.error)
 return user
}
try{
 const host=await join({create:true,course:3,level:3,english:true,teams:true})
 host.send({op:'watch',value:false}) // the teacher spectates by default; this test races with them
 const code=host.code
 assert.equal(host.music,4)
 assert.equal(host.level,3)
 for(let i=1;i<26;i++)await join({code,driver:i,name:'김민'+String.fromCharCode(44032+i),team:i%6+1})
 await until(()=>host.room.roster.length===26)
 const racers=clients.slice()
 assert.match((await join({code})).error,/26/)
 racers[1].send({op:'start'})
 await until(()=>racers[1].notice)
 for(const r of racers)r.send({op:'ready',value:true})
 await until(()=>host.room.roster.every(x=>x.ready))
 host.send({op:'start'})
 await until(()=>racers.every(r=>r.q))
 assert.equal(new Set(racers.map(r=>r.q.prompt)).size,26)
 for(const r of racers)assert.equal(r.q.grade,['odd','sound'].includes(r.q.type)?4:3)
 for(const r of racers)assert(!('answer'in r.q||'why'in r.q||'solution'in r.q))
 await until(()=>racers.every(r=>r.start))
 const times=racers.map(r=>r.start)
 console.log('start spread ms',Math.max(...times)-Math.min(...times))
 for(const r of racers)r.send({op:'input',seq:4,turn:0})
 await sleep(120)
 host.send({op:'input',seq:4,turn:1});host.send({op:'input',seq:2,turn:-1})
 await until(()=>host.state.ack===4&&host.state.self.ticks>13)
 assert.equal(host.state.cars.length,26)
 assert.deepEqual(host.state.bag.slots,[0,0,0])
 host.send({op:'item',index:2})
 host.send({op:'item',index:42})
 await sleep(100)
 assert.deepEqual(host.state.bag.slots,[0,0,0])
 assert.equal(host.state.cars[0][12],0)
 assert(host.state.cars[0][7]>0)
 host.send({op:"input",seq:5,turn:0,brake:true,reverse:true})
 await until(()=>host.state.ack===5&&host.state.cars[0][7]<0)
 racers[12].ws.close()
 await until(()=>!host.room.roster[12].connected)
 const back=await join({code,token:racers[12].token})
 await until(()=>back.state)
 assert.equal(back.no,racers[12].no)
 assert.equal(back.state.ack,4)
 assert.match((await join({code,name:'늦은학생'})).error,/정원/) // late joiners are welcome, but not past 26
 racers[1].send({op:'end'})
 await until(()=>host.report)
 await sleep(200)
 assert.equal(host.report.rows.length,26)
 assert.equal(host.report.level,3)
 assert.equal(host.report.rows[0].scores.length,12)
 assert.equal(host.report.rows.find(r=>r.no===back.no).name,'김민'+String.fromCharCode(44044))
 assert.equal(host.room.roster[1].name,'김민각')
 assert.equal(racers[2].room.roster[1].name,'김민각') // names are shared so they can float over the karts
 assert(!host.state.ended)
 host.send({op:'end'})
 await until(()=>host.report.ended&&back.state.ended)
 await until(()=>back.scores?.length===6)
 assert.equal(back.music,host.music)
 assert.equal(back.team,1)
 assert(host.report.rows.every(r=>r.status==='미완주'))
 assert(clients.every(r=>r===host||!r.report))
 console.log('26 clients, capacity, host, question privacy, input order, reconnect OK')
}finally{for(const c of clients){if(c.ws.readyState===1)c.send({op:'leave'});c.ws.close()}}

const {standings,studentName}=await import('./student.ts')
const table=standings([{team:0,rank:1},{team:4,rank:2},{team:1,rank:3},{team:4,rank:0},{team:2,rank:4}])
assert.deepEqual(table.map(t=>[t.team,t.score,t.place]),[[1,3,1],[2,2,2],[4,2,2]])
assert(!studentName('닉123'));assert(studentName('김민지'))
