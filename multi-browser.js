import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try{
const url='http://127.0.0.1:'+(process.env.PORT||3000)+'/online.html'
const errors=[]
async function open(){
 const p=await b.newPage({viewport:{width:950,height:620}})
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 await p.addInitScript(()=>{const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:old.call(this,type,...args)}})
 await p.addInitScript(()=>{const Native=window.Audio;window.Audio=class extends Native{constructor(url){super(url);window.music=this}}})
 await p.goto(url)
 await p.waitForSelector('#newRoom')
 return p
}
const [a,c]=await Promise.all([open(),open()])
async function checkLayout(stage){
 for(const [width,height] of [[1440,810],[390,844],[950,620]]){
 await a.setViewportSize({width,height})
 const box=id=>a.locator('#'+id).boundingBox()
 if(stage==='entry'){
 const host=await box('hostEntry'),guest=await box('guestEntry')
 assert(host.y+host.height<guest.y)
 }else{
 const room=await box('room')
 assert(room.x+room.width<=width)
 if(width>900)assert(room.x>width/2-40)
 }
 await a.screenshot({path:'/tmp/'+stage+width+'.jpg'})
 }
}
await checkLayout('entry')
await a.selectOption('#course','2')
await a.waitForURL('**/*course=2*')
await a.click('#teams')
await a.selectOption('#aiCount','3')
await a.selectOption('#aiSkill','0')
await a.screenshot({path:'../shared/ai-team.jpg'})
await a.selectOption('#level','2')
await a.click('#newRoom')
await a.waitForSelector('#room')
await checkLayout('waiting')
const code=(await a.innerText('#room')).match(/\d{6}/)[0]
await c.fill('#code',code);await c.click('#join')
assert.match(await c.innerText('#notice'),/이름/)
await c.fill('#student','김민지');await c.selectOption('#team','4')
await c.screenshot({path:'/tmp/team-entry.jpg'})
await c.click('#join')
const d=await open()
await d.fill('#student','이서준');await d.fill('#code',code);await d.selectOption('#team','6')
await d.click('#join');await d.click('#ready')
await a.waitForSelector('#members span:has-text("김민지")')
await c.waitForSelector('#ready')
assert.match(await c.innerText('#match'),/Intermediate/)
await c.click('#ready');await a.click('#ready')
await a.check('#verified')
await a.waitForSelector('#launch:enabled')
console.log(await a.innerText('#total'))
await a.screenshot({path:'room.jpg'})
 assert.equal(await a.innerText('#musicTitle'),await c.innerText('#musicTitle'))
await a.click('#launch')
await Promise.all([a,c].map(p=>p.waitForFunction(()=>parseInt(document.querySelector('#speed').textContent)>1,null,{timeout:60000})))
 await Promise.all([a,c].map(p=>p.waitForFunction(()=>window.music?.currentTime>.25&&window.music.loop&&!window.music.paused)))
console.log('playing',await a.innerText('#musicTitle'))
console.log(await a.innerText('#stats'),await c.innerText('#stats'))
assert.match(await c.innerText('#stats'),/\/ 6/)
await c.reload()
await c.waitForSelector('#stats')
console.log('reconnected',await c.innerText('#stats'))
 await a.click('#openSheet')
 assert.equal(await a.locator('#sheet tbody tr').count(),3)
 assert.equal(await c.locator('#openSheet').count(),0)
 a.on('dialog',d=>d.accept())
 await a.click('#endRace')
 await a.waitForSelector('#endRace',{state:'hidden'})
 await c.waitForSelector('#go')
 await c.waitForSelector('#teamResult')
 assert(await a.evaluate(()=>window.music.paused))
 const table=await a.locator('#sheet table').boundingBox()
 assert((await a.locator('#sheet footer').boundingBox()).y>=table.y+table.height)
 await a.screenshot({path:'/tmp/team-report.jpg'})
 const download=a.waitForEvent('download');await a.click('#saveSheet');assert.match(await (await import('node:fs/promises')).readFile(await (await download).path(),'utf8'),/김민지/)
 assert.match(await a.innerText('#sheet'),/김민지/)
 assert.match(await a.innerText('#sheet'),/Intermediate/)
assert.deepEqual(errors,[])
}finally{await b.close()}
