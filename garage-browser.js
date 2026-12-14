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
await p.click('#next');await refresh()
assert(await p.locator('#selection button').isDisabled())
assert.equal(await p.evaluate(()=>window.read()),0)
await p.screenshot({path:'../shared/shield-shop.jpg'})
await p.click('#next');await p.click('#choices button:nth-child(3)');await refresh()
await p.screenshot({path:'../shared/lance-shop.jpg'})
assert.equal(await p.evaluate(()=>window.read()),0)
await p.evaluate(()=>{window.fixture();window.fixture()})
assert.match(await p.innerText('#selection'),/110 C/)
p.on('dialog',d=>d.accept())
await p.click('#selection button')
assert.equal(await p.evaluate(()=>window.read()),10)
await p.reload()
await p.evaluate(()=>{window.requestAnimationFrame=()=>1})
await p.addScriptTag({content:bundle.text})
assert.equal(await p.evaluate(()=>window.read()),10)
assert.match(await p.innerText('#selection'),/🪙 10 C/)
await p.evaluate(()=>{for(let i=0;i<44;i++)window.show(i)})
assert.equal(await p.evaluate(()=>window.read()),10)
assert.deepEqual(errors,[])
console.log('44 outfits, locked previews, one award, purchase and persistence OK')
}finally{await b.close()}
