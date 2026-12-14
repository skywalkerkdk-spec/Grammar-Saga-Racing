import {chromium} from 'playwright'
import {build} from 'esbuild'
import {writeFileSync} from 'node:fs'
const bundle=await build({entryPoints:['sound.ts'],bundle:true,write:false,globalName:'sfx'})
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
try{
 const page=await b.newPage()
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 const samples=await page.evaluate(async()=>{
 const ctx=new OfflineAudioContext(1,48000*18,48000)
 window.AudioContext=function(){return ctx}
 sfx.enable()
 const car={i:0,lap:{number:1},lesson:{log:[]},speed:0,drift:0,charge:0,jump:0,bump:0,impact:0,boost:0,turbo:0,steer:0}
 const jobs=[]
 for(let i=0;i<360;i++)jobs.push(ctx.suspend(i/20).then(()=>{
 if(i===0||i===12||i===24)sfx.startSignal(false)
 if(i===36)sfx.startSignal(true)
 if(i>=36&&i<326){
 car.speed=Math.min(28,(i-36)*.34)
 car.drift=i>=118&&i<151?23:0
 car.ready=i>=137&&i<151
 car.turbo=i>=153&&i<168?40:0;car.mini=true
 car.boost=i>=180&&i<225?135:0
 if(car.boost)car.speed=36
 car.jump=i>=228&&i<244?14:0
 car.grass=i>=248&&i<261
 car.bump=i===265?17:0
 car.impact=i===265?8:i===282?12:0
 if(i===300)car.lesson.log.push({ok:true})
 sfx.update(car,i>=276&&i<280)
 }
 if(i===326){sfx.stop();sfx.finish()}
 return ctx.resume()
 }))
 const buffer=await ctx.startRendering()
 await Promise.all(jobs)
 const data=buffer.getChannelData(0)
 for(let i=0;i<17;i++){
 const chunk=data.subarray(i*48000,(i+1)*48000)
 if(chunk.some(v=>!Number.isFinite(v)||Math.abs(v)>=1)||!chunk.some(v=>Math.abs(v)>.01))throw Error('Audio out of range '+i)
 }
 const bytes=new Uint8Array(data.buffer)
 let str=''
 for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384))
 return btoa(str)
 })
 writeFileSync('/tmp/grammar-kart.f32',Buffer.from(samples,'base64'))
}finally{await b.close()}
