import type {Race} from './race'
let ctx:AudioContext,master:GainNode,motor:OscillatorNode,volume:GainNode,noise:AudioBuffer
let muted=false,lastHit=-1,driving=false
export function enable(){
 try{
 if(!ctx){
 ctx=new AudioContext()
 master=ctx.createGain();master.connect(ctx.destination)
 master.gain.value=muted?0:.45
 motor=ctx.createOscillator();motor.type='triangle'
 volume=ctx.createGain();volume.gain.value=0
 motor.connect(volume).connect(master);motor.start()
 noise=ctx.createBuffer(1,ctx.sampleRate*.4,ctx.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 }
 ctx.resume().catch(()=>{})
 }catch{}
}
export function toggle(){
 muted=!muted
 if(master)master.gain.setTargetAtTime(muted?0:.45,ctx.currentTime,.012)
 return muted
}
export function stop(){
 driving=false
 if(volume)volume.gain.setTargetAtTime(0,ctx.currentTime,.012)
}
export function tone(hz:number,end:number,duration:number,level=.23){
 if(!master||muted)return
 const t=ctx.currentTime,o=ctx.createOscillator(),a=ctx.createGain()
 o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+duration)
 a.gain.setValueAtTime(level,t);a.gain.exponentialRampToValueAtTime(.001,t+duration)
 o.connect(a).connect(master);o.start();o.stop(t+duration)
}
export function update(r:Race){
 if(!motor||!noise||muted)return
 const t=ctx.currentTime
 motor.frequency.setTargetAtTime(48+3.6*r.speed+Math.sin(t*28)*1.6,t,.065)
 volume.gain.setTargetAtTime(.04+.002*r.speed,t,.04)
 if(r.boost===150||r.turbo===45)tone(160,900,.37)
 const hit=r.impact>1.4&&t-lastHit>.28
 if(hit||(!driving&&r.drift)){
 const o=ctx.createBufferSource(),f=ctx.createBiquadFilter(),a=ctx.createGain()
 o.buffer=noise;f.type=hit?'lowpass':'bandpass';f.frequency.value=hit?1100:2200
 a.gain.setValueAtTime(hit?Math.min(1,r.impact/10):.16,t)
 a.gain.exponentialRampToValueAtTime(.001,t+.31)
 o.connect(f).connect(a).connect(master);o.start()
 if(hit){lastHit=t;tone(138,37,.22,.5)}
 }
 driving=!!r.drift
}
