import type {Race} from './race'
import {bridgeEnd} from './track.ts'

let ctx:AudioContext,master:GainNode,bus:GainNode,echo:GainNode,noise:AudioBuffer
let exhaust=.25
export function setExhaust(value:number){
 exhaust=Math.min(1,Math.max(0,value))
}
let muted=false,lastHit=-1
let engine:OscillatorNode,transmission:OscillatorNode,filter:BiquadFilterNode
let motor:GainNode,whine:GainNode,wind:Layer,road:Layer,scrub:Layer,jet:Layer
type Layer={gain:GainNode,filter:BiquadFilterNode}
let prev:ReturnType<typeof sample>|undefined
function sample(r:Race){
 return {boost:r.boost,turbo:r.turbo,air:r.jump,bump:r.bump,ready:r.ready,full:r.charge>=100,
 lap:r.lap.number,answers:r.lesson.log.length,speed:r.speed,grass:r.grass,gear:[9,17,24,31].filter(v=>r.speed>=v).length}
}
function gain(to:AudioNode){
 const g=ctx.createGain();g.gain.value=0;g.connect(to);return g
}
function layer(hz:number,q:number):Layer{
 const source=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=gain(bus)
 source.buffer=noise;source.loop=true;f.type='bandpass';f.frequency.value=hz;f.Q.value=q
 source.connect(f).connect(g);source.start(0,Math.random())
 return {gain:g,filter:f}
}
function target(p:AudioParam,value:number,lag=.04){
 p.setTargetAtTime(value,ctx.currentTime,lag)
}
export function enable(){
 if(!globalThis.AudioContext)return
 if(!ctx){
 ctx=new AudioContext()
 const limiter=ctx.createDynamicsCompressor()
 limiter.threshold.value=-15;limiter.ratio.value=5;limiter.attack.value=.004;limiter.release.value=.16
 limiter.connect(ctx.destination)
 master=gain(limiter);master.gain.value=muted?0:.64
 bus=ctx.createGain();bus.connect(master)
 const delay=ctx.createDelay();delay.delayTime.value=.092
 echo=gain(master);bus.connect(delay).connect(echo)
 const feedback=ctx.createGain();feedback.gain.value=.34;delay.connect(feedback).connect(delay)
 noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
 const a=noise.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 // Soft fundamental with low-order harmonics and a faint transmission layer.
 engine=ctx.createOscillator()
 const harmonics=new Float32Array([0,.82,1,.16,.12,.04,.025])
 engine.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(harmonics.length),harmonics))
 filter=ctx.createBiquadFilter();filter.type='lowpass';filter.Q.value=.6
 motor=gain(bus);engine.connect(filter).connect(motor);engine.start()
 transmission=ctx.createOscillator();transmission.type='sine'
 whine=gain(bus);transmission.connect(whine);transmission.start()
 wind=layer(650,.55);road=layer(190,.9);scrub=layer(1250,6);jet=layer(540,1.2)
 }
 ctx.resume().catch(()=>{})
}
export function toggle(){
 muted=!muted
 if(!muted){enable();if(running)unlockMusic()}
 if(master)target(master.gain,muted?0:.64,.012)
 return muted
}
export function stop(){
 prev=undefined
 if(!motor)return
 for(const g of [motor,whine,wind.gain,road.gain,scrub.gain,jet.gain,echo])target(g.gain,0,.014)
}
function voice(source:AudioScheduledSourceNode,out:AudioNode,start:number,length:number,level:number){
 const g=gain(bus)
 g.gain.setValueAtTime(0,start)
 g.gain.linearRampToValueAtTime(level,start+.006)
 g.gain.exponentialRampToValueAtTime(.0001,start+length)
 out.connect(g);source.start(start);source.stop(start+length+.01)
}
function note(hz:number,end:number,duration:number,level=.23,offset=0,type:OscillatorType='sine'){
 if(!master||muted)return
 const t=ctx.currentTime+offset,o=ctx.createOscillator()
 o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+duration)
 voice(o,o,t,duration,level)
}
function burst(hz:number,end:number,duration:number,level:number,offset=0){
 const t=ctx.currentTime+offset,s=ctx.createBufferSource(),f=ctx.createBiquadFilter()
 s.buffer=noise;s.playbackRate.value=.92+Math.random()*.16
 f.type='bandpass';f.frequency.setValueAtTime(hz,t);f.frequency.exponentialRampToValueAtTime(end,t+duration)
 s.connect(f);voice(s,f,t,duration,level)
}
function chime(notes:number[],spacing=.08){
 notes.forEach((n,i)=>{note(n,n,.35,.18,i*spacing,'triangle');note(n*2,n*2,.14,.045,i*spacing)})
}
export function startSignal(go:boolean){
 if(go){chime([659,988,1318],.055);note(84,250,.48,.31,0,'triangle')}
 else{note(493,493,.18,.26);note(986,986,.13,.08)}
}
export function finish(){themeMusic('victory');chime([523,659,784,1047,784,1047,1318,1568],.105)}
export function update(r:Race,brake=false){
 if(!motor)return
 const t=ctx.currentTime,s=sample(r),p=prev||s
 prev=s
 const v=Math.max(0,s.speed),fast=Math.min(v/36,1),boost=!!(s.boost||s.turbo)
 const rev=48+v*3.4-s.gear*13+(boost?7:0)+(s.air?10:0)+Math.sin(t*14)*.45
 target(engine.frequency,rev,.12);target(transmission.frequency,rev*3.01,.13)
 target(filter.frequency,brake?190:260+fast*310+(boost?95:0))
 target(motor.gain,exhaust*((brake?.08:.17)+fast*.065),.08)
 target(whine.gain,exhaust*fast*(boost?.022:.013))
 target(wind.gain.gain,fast*fast*.21);target(wind.filter.frequency,380+fast*750)
 const bridge=r.i>=bridgeEnd-238&&r.i<bridgeEnd
 target(echo.gain,r.i>=bridgeEnd&&r.i<bridgeEnd+49?.43:0)
 target(road.filter.frequency,s.grass?315:bridge?120:190)
 target(road.gain.gain,s.air?0:fast*(s.grass?.67:bridge?.32+.12*Math.sin(t*v*1.7):.18))
 const slip=r.drift?1:brake&&v>5?.62:Math.abs(r.steer)*fast>.63?.32:0
 target(scrub.gain.gain,s.air||s.grass?0:slip*.46,.025)
 target(scrub.filter.frequency,880+480*fast+Math.sin(t*32)*145+Math.sin(t*51)*60,.012)
 target(jet.gain.gain,boost?.34:0);target(jet.filter.frequency,380+fast*550)
 if(muted)return
 if(s.gear>p.gear&&v-p.speed<3){burst(370,90,.12,.25*exhaust);note(106,52,.09,.12*exhaust)}
 if(s.boost>p.boost||s.turbo>p.turbo){
 const power=s.boost>p.boost
 burst(240,3400,power?.85:.46,.87)
 note(power?85:152,power?720:510,.44,.32,0,'triangle')
 if(!power)chime(r.mini?[740,1109]:[440,660])
 }
 if(s.ready&&!p.ready)chime([880,1175],.045)
 if(s.full&&!p.full)chime([659,831,988],.052)
 if(s.air&&!p.air){burst(430,2100,.45,.52);note(135,420,.32,.14)}
 if(p.air&&!s.air){burst(720,95,.22,.83);note(110,43,.24,.41)}
 if(s.grass&&!p.grass&&v>6)burst(1850,310,.26,.43)
 if((r.impact>1.4||s.bump>p.bump)&&t-lastHit>.22){
 lastHit=t
 const kart=s.bump>p.bump,level=Math.min(1,.36+r.impact/14)
 burst(kart?2700:1450,160,.28,level);note(kart?200:125,42,.23,level*.59)
 if(kart){note(810,560,.13,.13);burst(1800,300,.14,.5,.055)}
 else burst(3800,740,.37,.42,.035)
 }
 if(s.answers>p.answers)chime(r.lesson.log.at(-1)?.ok?[659,988,1318]:[392,294])
 if(s.lap>p.lap&&!r.lap.done)chime(s.lap===3?[523,784,1047,1318]:[523,784,1047])
}

// Stream only the current room's track. The existing master also mutes music.
let player:HTMLAudioElement|undefined,musicGain:GainNode,track=0
let running=false,offset=0
export function prepareMusic(id:number){
 if(track===id||location.protocol==='file:')return
 track=id
 player?.pause()
 player=new Audio('./music/'+id+'.mp3')
 player.loop=true
 player.volume=.21
 player.preload='auto'
 player.onloadedmetadata=()=>{if(running&&player)player.currentTime=offset%player.duration}
 if(master)attachMusic()
}
function attachMusic(){
 if(!ctx||!player||player.dataset.connected)return
 musicGain=gain(master)
 ctx.createMediaElementSource(player).connect(musicGain)
 player.dataset.connected='yes'
 player.volume=1
}
export function unlockMusic(){
 if(!player)return
 attachMusic()
 const current=player
 current.play().then(()=>{if(!running||current!==player)current.pause()}).catch(()=>{})
}
export function playMusic(elapsed:number){
 if(!player||document.hidden)return
 running=true;offset=elapsed
 if(player.duration)player.currentTime=elapsed%player.duration
 if(musicGain)target(musicGain.gain,.32,.18)
 player.play().catch(()=>{})
}
export function pauseMusic(){
 running=false
 player?.pause()
 if(musicGain)musicGain.gain.value=0
}
export function retryMusic(){
 if(!running||!player?.paused)return
 unlockMusic()
 if(musicGain)target(musicGain.gain,.32,.18)
}
export function itemCue(hit:boolean){
 if(hit)chime([330,247,165],.055)
 else chime([784,1175],.06)
}

export function targetAlert(urgent:boolean){
 const hz=urgent?1040:780
 note(hz,hz*1.22,.105,.21,0,'triangle')
 note(hz,hz*1.22,.085,.16,.125,'triangle')
}
export function kartImpact(){
 if(!master||muted)return
 burst(1400,90,.32,.45)
 note(185,45,.42,.32,0,'triangle')
}

// Eight bars rendered once per tune. Playback loops on the audio clock.
type Theme='lobby'|'victory'
const tunes=new Map<Theme,Promise<AudioBuffer>>()
async function compose(theme:Theme){
 const win=theme==='victory',beat=60/(win?148:108)
 const ac=new OfflineAudioContext(1,Math.round(32*beat*32000),32000)
 const hz=(n:number)=>440*2**((n-69)/12)
 function play(pos:number,n:number,len:number,vol:number,type:OscillatorType='sine',drop=0){
 const o=ac.createOscillator(),g=ac.createGain(),t=pos*beat
 o.type=type;o.frequency.setValueAtTime(hz(n),t)
 if(drop)o.frequency.exponentialRampToValueAtTime(drop,t+.09)
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.007)
 g.gain.exponentialRampToValueAtTime(.0001,t+len*beat)
 o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len*beat)
 }
 const chords=win?[[48,64,67,72],[43,62,67,71],[45,60,64,69],[41,60,65,69],[48,64,67,72],[41,60,65,69],[43,62,67,71],[48,64,67,72]]:
 [[41,60,64,69],[43,62,67,71],[40,59,62,67],[45,60,64,67],[41,60,64,69],[43,62,65,71],[48,64,67,71],[48,62,67,72]]
 const melody=win?[[72,76,79,0,79,81,79,76],[74,0,79,83,81,79,74,0],[76,76,81,0,84,83,81,76],[77,0,76,74,72,0,67,71],[72,76,79,84,0,79,76,72],[77,81,84,0,81,79,77,0],[74,79,83,86,84,83,79,71],[84,0,79,0,84,0,0,0]]:
 [[69,0,72,0,76,0,72,0],[0,71,74,0,0,67,0,0],[67,0,71,0,74,0,76,0],[72,0,0,69,0,0,0,0],[69,0,72,0,76,0,79,0],[77,0,74,0,0,71,0,67],[72,0,0,76,0,74,0,0],[72,0,0,0,0,67,0,0]]
 chords.forEach(([bass,...triad],bar)=>{
 const t=bar*4
 for(let j=0;j<4;j++){
 if(win||j%2===0)play(t+j,51,.55,.23,'sine',46)
 if(j%2)play(t+j,68,.24,.07,'triangle',125)
 play(t+j+.5,103,.12,.016,'triangle')
 play(t+j,bass+(j===3?7:0),.87,.145,'triangle')
 if(win||!(j%2))triad.forEach(n=>play(t+j+.5,n,win?.45:1.35,.048,'triangle'))
 }
 melody[bar].forEach((n,j)=>{
 if(!n)return
 play(t+j/2,n,win?.76:1.35,win?.16:.11,'triangle')
 play(t+j/2,n+12,.38,.034)
 })
 })
 return ac.startRendering()
}
let theme:Theme|undefined,loop:AudioBufferSourceNode|undefined,level:GainNode,revision=0
export function themeMusic(next?:Theme){
 if(!master||next===theme)return
 theme=next
 const id=++revision
 if(loop){target(level.gain,0,.04);loop.stop(ctx.currentTime+.22);loop=undefined}
 if(!next)return
 if(!tunes.has(next))tunes.set(next,compose(next))
 tunes.get(next)!.then(buffer=>{
 if(id!==revision)return
 loop=ctx.createBufferSource();loop.buffer=buffer;loop.loop=true
 level=gain(master);loop.connect(level);target(level.gain,next==='victory'?.8:.48,.08)
 loop.start()
 }).catch(()=>{if(id===revision)theme=undefined;tunes.delete(next)})
}
