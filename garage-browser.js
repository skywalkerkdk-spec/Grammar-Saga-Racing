import {chromium} from 'playwright'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {outputFiles:[bundle]}=await build({
 entryPoints:['main.ts'],bundle:true,write:false,format:'iife',define:{'import.meta.env.DEV':'false'},
 plugins:[{name:'item-fixture',setup(b){b.onLoad({filter:/main\.ts$/},()=>({loader:'ts',contents:readFileSync('main.ts','utf8')+`
 Object.assign(window,{fixture:()=>{
 receipt='test';car.lesson.log=Array.from({length:6},()=>({ok:true} as any));state='done';car.lap.done=true;menu('FINISH<br><em>3:21.258</em>','3 LAP 완주','다시 달리기')
 draw()
 },refresh:draw,read:()=>selected,show:choose})
 `}))}}]
})
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1180,height:680}})
const errors=[]
p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
await p.route('http://game.test/**',route=>{
 const path=new URL(route.request().url()).pathname
 if(path==='/online.html')return route.fulfill({contentType:'text/html',body:readFileSync('index.html','utf8').split('<script type="module"')[0]})
 if(/^\/(karts|riders)\/\w+\.webp$/.test(path))return route.fulfill({path:'public'+path})
 if(path==='/music/1.mp3')return route.fulfill({path:'public/music/1.mp3',contentType:'audio/mpeg'})
 return route.abort()
})
await p.goto('http://game.test/online.html')
await p.evaluate(()=>{
 window.requestAnimationFrame=()=>1
 const Original=Audio
 window.Audio=function(url){const a=new Original(url);if(url.endsWith('/1.mp3')&&!window.theme)window.theme=a;return a}
})
await p.addScriptTag({content:bundle.text})
const refresh=()=>p.evaluate(()=>window.refresh())
assert.equal(await p.evaluate(()=>window.read()),0)
await p.click('#shopOpen')
assert.equal(await p.locator('#catalog .owned').count(),1)
assert.match(await p.innerText('#shopName'),/쌍검전사/)
await p.click('#catalog [data-id="4"]')
assert(await p.locator('#shopAction').isDisabled())
assert.equal(await p.evaluate(()=>window.read()),0)
await p.click('#shopExit')
await refresh()
assert.equal(await p.locator('#roster,#choices,#prev,#next').count(),0)
assert.equal(await p.innerText('#driverName'),'쌍검전사')
await p.screenshot({path:'../shared/current-driver.jpg'})
await p.evaluate(()=>{window.fixture();window.fixture()})
assert.match(await p.innerText('#selection'),/110 C · Lv.2/)
await p.click('#shopOpen')
assert.equal(await p.locator('#catalog button').count(),44)
await p.click('#catalog [data-id="4"]')
assert(await p.evaluate(()=>Array.from(document.querySelectorAll("#catalog button")).every(b=>b.scrollHeight<=b.clientHeight+1&&b.scrollWidth<=b.clientWidth+1)))
await p.screenshot({path:'../shared/character-shop.jpg'})
const front=await p.locator('#shopPortrait').screenshot()
await p.click('#turnKart')
assert(!front.equals(await p.locator('#shopPortrait').screenshot()))
await p.screenshot({path:'../shared/shop-back.jpg'})
await p.click('#shopTabs button:last-child')
assert.equal(await p.locator('#catalog button').count(),2)
await p.click('#shopTabs button:first-child')
await p.setViewportSize({width:390,height:844})
await p.click('#catalog [data-id="10"]')
await p.click('#shopAction')
assert.match(await p.innerText('#shopPrice'),/10 C/)
assert(await p.evaluate(()=>Array.from(document.querySelectorAll("#catalog button")).every(b=>b.scrollHeight<=b.clientHeight+1&&b.scrollWidth<=b.clientWidth+1)))
await p.screenshot({path:'../shared/character-shop-mobile.jpg'})
await p.click('#shopCancel')
assert.match(await p.innerText('#shopCoins'),/110 C/)
await p.click('#shopAction')
await p.click('#shopAction')
assert.equal(await p.locator('#shop').isVisible(),false)
assert.equal(await p.evaluate(()=>window.read()),10)
await p.reload()
await p.evaluate(()=>{window.requestAnimationFrame=()=>1})
await p.addScriptTag({content:bundle.text})
assert.equal(await p.evaluate(()=>window.read()),10)
assert.match(await p.innerText('#selection'),/🪙 10 C · Lv.1/)
assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('gsr-garage-v1')).xp[0]),100)
await refresh()
assert.equal(await p.innerText('#driverName'),'장창전사')
await p.screenshot({path:'../shared/current-driver-phone.jpg'})
await p.evaluate(()=>window.show(4))
assert.equal(await p.evaluate(()=>window.read()),10)
assert.deepEqual(errors,[])
console.log('Current driver, locked previews, one award, purchase and persistence OK')
}finally{await b.close()}
