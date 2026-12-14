import {chromium} from 'playwright'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {outputFiles:[bundle]}=await build({
 entryPoints:['main.ts'],bundle:true,write:false,format:'iife',define:{'import.meta.env.DEV':'false'},
 plugins:[{name:'item-fixture',setup(b){b.onLoad({filter:/main\.ts$/},()=>({loader:'ts',contents:readFileSync('main.ts','utf8')+`
 Object.assign(window,{fixture:()=>{
 choose(8);state='done';car.lap.done=true;menu('FINISH<br><em>3:21.258</em>','3 LAP 완주','다시 달리기')
 draw()
 },refresh:draw,bag:()=>car.bag})
 `}))}}]
})
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1180,height:680}})
const errors=[]
p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
await p.setContent(readFileSync('index.html','utf8').split('<script type="module"')[0])
await p.evaluate(()=>{window.requestAnimationFrame=()=>1})
 
await p.evaluate(()=>{
 window.songs=[]
 const start=AudioBufferSourceNode.prototype.start
 AudioBufferSourceNode.prototype.start=function(...args){
 if(this.loop&&this.buffer.duration>10)window.songs.push(this)
 return start.apply(this,args)
 }
})
await p.addScriptTag({content:bundle.text})
await p.click('#themeSound')
await p.waitForFunction(()=>window.songs.length===1,null,{polling:100})
await p.click('#go')
await p.evaluate(()=>window.fixture())
await p.waitForFunction(()=>window.songs.length===2,null,{polling:100})
await p.screenshot({path:'../shared/finish-party.jpg'})
await p.setViewportSize({width:390,height:844})
await p.evaluate(()=>window.refresh())
await p.screenshot({path:'/tmp/party-phone.jpg'})
for(let i=0;i<2;i++){
 const samples=await p.evaluate(i=>Array.from(window.songs[i].buffer.getChannelData(0)),i)
 assert(samples.some(x=>x>.1))
 const {writeFileSync}=await import('node:fs')
 writeFileSync('/tmp/song'+i+'.raw',Buffer.from(new Float32Array(samples).buffer))
}
await p.click('#go')
await p.evaluate(()=>window.refresh())
assert.deepEqual(errors,[])
console.log('lobby, celebration, replay OK')
}finally{await b.close()}
