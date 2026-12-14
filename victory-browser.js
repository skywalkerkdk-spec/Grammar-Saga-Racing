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
await p.route('http://game.test/**',route=>{
 const path=new URL(route.request().url()).pathname
 if(path==='/')return route.fulfill({contentType:'text/html',body:readFileSync('index.html','utf8').split('<script type="module"')[0]})
 if(path==='/music/victory.mp3')return route.fulfill({path:'public/music/victory.mp3',contentType:'audio/mpeg'})
 if(path==='/music/1.mp3')return route.fulfill({path:'public/music/1.mp3',contentType:'audio/mpeg'})
 return route.abort()
})
await p.goto('http://game.test/')
await p.evaluate(()=>{
 window.requestAnimationFrame=()=>1
 const Original=Audio
 window.Audio=function(url){const a=new Original(url);if(url.endsWith("/victory.mp3"))window.victory=a;if(url.endsWith('/1.mp3')&&!window.theme)window.theme=a;return a}
})
await p.addScriptTag({content:bundle.text})
await p.click('#themeSound')
await p.waitForFunction(()=>window.theme?.loop&&window.theme.currentTime>0,null,{polling:100})
await p.click('#go')
await p.evaluate(()=>window.fixture())
await p.waitForFunction(()=>window.theme.paused&&!window.victory.paused&&!window.victory.loop&&window.victory.currentTime>.15,null,{polling:100})
await p.screenshot({path:'../shared/finish-party.jpg'})
await p.setViewportSize({width:390,height:844})
await p.evaluate(()=>window.refresh())
await p.screenshot({path:'/tmp/party-phone.jpg'})
await p.click('#go')
await p.evaluate(()=>window.refresh())
assert(await p.evaluate(()=>window.victory.paused))
assert.deepEqual(errors,[])
console.log('lobby, celebration, replay OK')
}finally{await b.close()}
