import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1160,height:740}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(6000)
 await p.route('http://game.test/**',route=>{
  const path=new URL(route.request().url()).pathname
  if(path==='/online.html')return route.fulfill({contentType:'text/html',body:readFileSync('dist/online.html','utf8')})
  if(/^\/(karts|riders)\/\w+\.webp$/.test(path))return route.fulfill({path:'public'+path})
  return route.abort()
 })
 await p.addInitScript(()=>{window.requestAnimationFrame=()=>1})
 await p.goto('http://game.test/online.html?course=2')
 await p.click('#selection [data-guide]')
 const tabs=p.locator('#guideTabs button')
 for(const [width,height] of [[1160,740],[844,390],[360,800]]){
  await p.setViewportSize({width,height})
  for(let i=0;i<3;i++){
   await tabs.nth(i).click()
   const cards=p.locator('#guideList > *')
   assert.equal(await cards.count(),[13,9,10][i])
   if(i===2)assert.match(await cards.first().innerText(),/프레이즈 얼음 동굴.*\n빙판/)
   assert(await p.locator('#guideScroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
   if((width===1160&&i===0)||(width===360&&i===2)||(width===844&&i===1))await p.screenshot({path:'../shared/guide-'+i+'.jpg'})
   await cards.last().scrollIntoViewIfNeeded()
   if(i===1){
    await cards.nth(4).click()
    assert.equal(await p.locator('#entry13').evaluate(el=>el===document.activeElement),true)
    await p.click('#guideBack')
    assert.equal(await p.locator('.recipe').count(),9)
   }
  }
 }
 await p.keyboard.press('Escape')
 assert(!await p.isVisible('#guide'))
 await p.evaluate(()=>document.querySelector('#raceMenu').showModal())
 await p.click('#raceMenu [data-guide]')
 assert(await p.isVisible('#guideLive'))
 await p.click('#guideClose')
 assert(await p.isVisible('#raceMenu'))
 await p.click('#menuResume')
 await p.evaluate(()=>document.querySelector('#selection').hidden=true)
 await p.click('#pauseGuide')
 assert(await p.isVisible('#guide'))
 assert.deepEqual(errors,[])
 console.log('Guide, recipes, surfaces, keyboard and menu navigation OK')
}finally{await b.close()}
