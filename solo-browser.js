import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try{
 const url='http://127.0.0.1:'+(process.env.PORT||3000)+'/online.html'
 const errors=[]
 const p=await browser.newPage({viewport:{width:1200,height:760}})
 p.setDefaultTimeout(60000)
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 await p.addInitScript(()=>{
 const old=HTMLCanvasElement.prototype.getContext
 HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:old.call(this,type,...args)}
 const Native=window.Audio;window.Audio=class extends Native{constructor(url){super(url);window.music=this}}
 })
 let decks=0
 p.on('response',async r=>{if(r.url().endsWith('/practice')){const deck=await r.json();assert.equal(deck.length,9);assert(deck.every(q=>q.grade===(decks?1:3)));decks++}})
 await p.goto(url)
 await p.click('#solo')
 await p.locator('#engineVolume').fill('10')
 assert.equal(await p.locator('#aiCount option').count(),25)
 await p.selectOption('#course','3')
 await p.waitForURL('**/*course=3*')
 await p.waitForSelector('#aiCount')
 assert.equal(await p.inputValue('#engineVolume'),'10')
 for(const n of [7,0,24]){
 await p.selectOption('#aiCount',String(n))
 if(n===7)await p.selectOption('#aiSkill','3')
 assert.equal(await p.inputValue('#aiSkill'),'3')
 assert.equal(await p.innerText('#fieldTotal'),'총 '+(n+1)+'대')
 await p.selectOption('#mode',n===0?'speed':'english')
 assert.equal(await p.locator('#level').isVisible(),n!==0)
 if(n!==0)await p.selectOption('#level',n===7?'3':'1')
 if(n===7){
 await p.screenshot({path:'../shared/solo-entry.jpg'})
 await p.setViewportSize({width:390,height:844})
 await p.screenshot({path:'/tmp/solo-phone.jpg'})
 await p.setViewportSize({width:1200,height:760})
 }
 await p.click('#newRoom')
 await p.waitForFunction(()=>window.music?.currentTime>.2&&!window.music.paused)
 assert(await p.locator('#controls').isVisible())
 const hud=await p.locator('#hud').boundingBox(),bar=await p.locator('#controls').boundingBox()
 assert(hud.y+hud.height<=bar.y+1)
 const stats=await p.innerText('#stats')
 console.log(n,stats)
 assert.equal(await p.locator('#itemTray').isVisible(),n!==0)
 if(n===7){
 await p.screenshot({path:'../shared/solo-race.jpg'})
 await p.keyboard.press('Digit2')
 }
 assert(stats.includes('/ '+(n+1)+'　'))
 assert.equal(decks,n===24?2:1)
 await p.click('#pause')
 await p.waitForSelector('#backHome')
 assert(await p.evaluate(()=>window.music.paused))
 if(n===7){
 await p.click('#go')
 await p.waitForFunction(()=>!window.music.paused)
 await p.click('#pause')
 }
 await p.click('#backHome')
 await p.waitForSelector('#aiCount')
 assert.equal(await p.inputValue('#aiCount'),String(n))
 }
 await p.click('#individual')
 await p.waitForSelector('#guestEntry')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
