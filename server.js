import {difficulty} from './levels.ts'
import {dealField,dealShort} from './learning.ts'
import {networkInterfaces} from 'node:os'
import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {stat} from 'node:fs/promises'
import {readFile} from 'node:fs/promises'
import {randomInt,randomUUID,createHash} from 'node:crypto'
// Rooms opened with the teacher PIN are class rooms and pay full coins; others pay like single play.
const TEACHER_PIN_HASH=process.env.TEACHER_PIN_HASH||'b6bdfd92be88cc0be21a19edcd02b0d3c65f075865ca180f85ead46844cd3097'
const isTeacherPin=pin=>typeof pin==='string'&&pin.length<=20&&createHash('sha256').update('gsr-teacher|'+pin).digest('hex')===TEACHER_PIN_HASH
import {Worker} from 'node:worker_threads'
import {WebSocketServer} from 'ws'
import {soundsPage,soundsUpgrade} from './sounds/quiz.js'

// Railway에는 render.yaml의 설정값(HOST, ONLINE_ONLY)이 전달되지 않아 여기서 알아서 맞춘다
const RAILWAY=!!(process.env.RAILWAY_ENVIRONMENT_ID||process.env.RAILWAY_PROJECT_ID||process.env.RAILWAY_SERVICE_ID)
const rooms=new Map(),clients=new Map()
// Pages and the game bundle are read and gzipped once (the bundle is ~7 MB raw, ~1.6 MB gzipped)
const pages=new Map(),images=new Map()
async function page(path){
 if(pages.has(path))return pages.get(path)
 const raw=await readFile(new URL('./dist'+path,import.meta.url)).catch(()=>null)
 const file=raw&&{raw,gzip:gzipSync(raw,{level:9}),etag:'"'+createHash('sha1').update(raw).digest('hex').slice(0,16)+'"'}
 pages.set(path,file)
 return file
}
const http=createServer(async(req,res)=>{
 const path=req.url.split('?')[0]
 if(/^\/music\/(?:[124569]|victory)\.mp3$/.test(path)){
 const file=new URL('./dist'+path,import.meta.url)
 const info=await stat(file).catch(()=>null)
 if(!info)return res.writeHead(404).end()
 const size=info.size,range=req.headers.range?.match(/^bytes=(\d*)-(\d*)$/)
 const start=range?(range[1]?Number(range[1]):Math.max(0,size-Number(range[2]))):0
 const end=range?.[1]&&range[2]?Math.min(size-1,Number(range[2])):size-1
 if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+size}).end()
 res.writeHead(range?206:200,{'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':end-start+1,
 'Cache-Control':'public, max-age=86400',...(range?{'Content-Range':'bytes '+start+'-'+end+'/'+size}:{})})
 if(req.method==='HEAD')return res.end()
 const stream=createReadStream(file,{start,end})
 res.on('close',()=>stream.destroy())
 stream.on('error',()=>res.destroy())
 stream.pipe(res)
 return
 }
 if(path==='/practice'&&req.method==='POST'){
 const level=difficulty(Number(req.headers['x-level']))
 const [deck]=dealField(randomInt(2147483647),1,level)
 res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({deck,short:dealShort(randomInt(2147483647),level,60)}))
 return
 }
 if(soundsPage(path,req,res))return
 if(path==='/healthz')return res.writeHead(200).end('ok')
 if(path==='/karts/masks.json'){
  const data=await readFile(new URL('./dist/karts/masks.json',import.meta.url)).catch(()=>null)
  if(!data)return res.writeHead(404).end()
  return res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'public, max-age=3600'}).end(data)
 }
 if(/^\/(?:riders\/\d\d_(?:back|front)|karts\/\d\d_[0-4]m?)\.webp$/.test(path)){
  const data=images.get(path)??await readFile(new URL('./dist'+path,import.meta.url)).catch(()=>null)
  if(!data)return res.writeHead(404).end()
  images.set(path,data)
  return res.writeHead(200,{'Content-Type':'image/webp','Cache-Control':'public, max-age=604800'}).end(data)
 }
 if(process.env.ONLINE_ONLY==='1'||RAILWAY){
 if(path==='/'||path==='/index.html')return res.writeHead(302,{Location:'/online.html'}).end()
 if(path!=='/online.html')return res.writeHead(404).end()
 }
 if(!/^\/(?:index\.html|online\.html|assets\/[\w.-]+\.js)?$/.test(path)){
 res.writeHead(404).end();return
 }
 const file=await page(path==='/'?'/index.html':path)
 if(!file)return res.writeHead(404).end()
 // Hashed bundles never change: cache them for a year. Pages revalidate with an ETag.
 const asset=path.startsWith('/assets/')
 if(!asset&&req.headers['if-none-match']===file.etag)return res.writeHead(304,{ETag:file.etag}).end()
 const gz=/\bgzip\b/.test(req.headers['accept-encoding']||'')
 res.writeHead(200,{'Content-Type':path.endsWith('.js')?'text/javascript':'text/html; charset=utf-8',
  'Cache-Control':asset?'public, max-age=31536000, immutable':'no-cache',ETag:file.etag,Vary:'Accept-Encoding',...gz?{'Content-Encoding':'gzip'}:{}})
 res.end(gz?file.gzip:file.raw)
})
const wss=new WebSocketServer({noServer:true,maxPayload:2048,
 // Race states shrink to about a quarter. RACE_COMPRESS=0 turns it off if a very small server cannot keep up.
 perMessageDeflate:process.env.RACE_COMPRESS==='0'?false:{threshold:300,serverMaxWindowBits:13,clientNoContextTakeover:true,zlibDeflateOptions:{level:1,memLevel:7}}})
http.on('upgrade',(req,socket,head)=>{
 const path=req.url.split('?')[0]
 if(path==='/race')wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req))
 else if(path==='/sounds/quiz')soundsUpgrade(req,socket,head)
 else socket.destroy()
})
function send(ws,data){
 if(ws?.readyState!==1)return
 if(ws.bufferedAmount>=128000&&data.startsWith('{"op":"state"'))return
 ws.send(data)
}
function room(code,english,level,options){
 const max=Number(code[1])>=6?23:24
 const aiCount=Number.isInteger(options.aiCount)?Math.max(0,Math.min(max,options.aiCount)):0
 const aiSkill=[0,1,2,3].includes(options.aiSkill)?options.aiSkill:0
 const decks=english?dealField(randomInt(2147483647),26,level):[]
 const shorts=english?Array.from({length:26},()=>dealShort(randomInt(2147483647),level,60)):[]
 const hostKey=options.hostKey||null,classroom=!!options.classroom
 const worker=new Worker(new URL('./room.js',import.meta.url),{workerData:{code,english,level,decks,shorts,aiCount,aiSkill,hostKey,classroom}})
 rooms.set(code,worker)
 worker.members=new Set()
 worker.on('message',msg=>{
 // The host asked for the same room settings on another course: open it and move everyone there
 if(msg.close){clients.get(msg.close)?.close(4002,'replaced');return}
 if(msg.rematch!==undefined){
  if(rooms.size>=24)return worker.postMessage({id:null,m:{op:'moved',error:'사용 가능한 방이 없습니다.'}})
  const teams=Number(code[1])>=6,key=randomUUID()
  let next
  do{next=String(msg.rematch)+(teams?randomInt(60000,100000):randomInt(10000,60000))}while(rooms.has(next))
  room(next,english,level,{aiCount,aiSkill,hostKey:key,classroom})
  return worker.postMessage({id:null,m:{op:'moved',code:next,hostKey:key}})
 }
 send(clients.get(msg.id),msg.body)
 })
 worker.on('error',console.error)
 worker.on('exit',()=>{
 rooms.delete(code)
 for(const id of worker.members)clients.get(id)?.close(4000,'expired')
 })
 return worker
}
wss.on('connection',(ws,req)=>{
 const id=randomUUID()
 let worker,last=Date.now(),budget=100,alive=true
 if(req.headers.origin&&!['https://'+req.headers.host,'http://'+req.headers.host,process.env.RENDER_EXTERNAL_URL,process.env.PREVIEW_ORIGIN].includes(req.headers.origin)){ws.close(1008);return}
 clients.set(id,ws)
 const timer=setInterval(()=>{
 if(!alive||!worker)return ws.terminate()
 alive=false;ws.ping()
 },10000)
 ws.on('pong',()=>alive=true)
 ws.on('error',()=>ws.terminate())
 ws.on('close',()=>{
 clearInterval(timer);clients.delete(id);worker?.members.delete(id);worker?.postMessage({id,m:{op:'drop'}})
 })
 ws.on('message',raw=>{
 const now=Date.now()
 budget=Math.min(100,budget+(now-last)*.07)-1;last=now
 if(budget<0)return ws.close(1008)
 let m
 try{m=JSON.parse(raw)}catch{return}
 if(!m||typeof m!=='object')return
 const fail=error=>{send(ws,JSON.stringify({error}));ws.close(4001)}
 if(!worker){
 if(m.op!=='join')return
 if(m.create){
 if(rooms.size>=24)return fail('사용 가능한 방이 없습니다.')
 if(!Number.isInteger(m.course)||m.course<0||m.course>9)return fail('코스를 확인하세요.')
 let code
 do{code=String(m.course)+(m.teams===true?randomInt(60000,100000):randomInt(10000,60000))}while(rooms.has(code))
 worker=room(code,m.english===true,difficulty(m.level),{aiCount:m.aiCount,aiSkill:m.aiSkill,classroom:isTeacherPin(m.pin)})
 }else worker=rooms.get(m.code)
 if(!worker)return fail('방이 없거나 만료되었습니다.')
 worker.members.add(id)
 }else if(!['input','ready','watch','start','leave','recover','end','item','qa','quick','quickAnswer','rematch'].includes(m.op))return
 worker.postMessage({id,m})
 })
})
const classroom=process.argv.includes('--classroom')
const host=classroom?'0.0.0.0':RAILWAY?undefined:process.env.HOST||'127.0.0.1' // undefined: IPv4와 IPv6 모두 받는다
http.listen(Number(process.env.PORT||3000),host,()=>{
 const {port}=http.address()
 console.log('교사용 http://localhost:'+port+'/online.html')
 if(classroom){
 for(const iface of Object.values(networkInterfaces()).flat()){
 if(iface.family==='IPv4'&&!iface.internal)console.log('같은 네트워크 참가 주소 http://'+iface.address+':'+port+'/online.html')
 }
 }
})
