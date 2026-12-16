// Waiting-room mini game: steer a kart across three lanes, grab coins, dodge cones.
// Purely for fun while the room fills up; it pays nothing and stops when the race begins.
const $=(id:string)=>document.getElementById(id)!
const LANES=3,W=300,H=420
type Thing={lane:number,y:number,coin:boolean}
let running=false,frame=0,lane=1,shown=1,things:Thing[]=[],score=0,speed=3,spawn=0,over=false
const best=()=>{try{return Number(localStorage.getItem('gs-mini-best'))||0}catch{return 0}}

export function setupMiniGame(){
 const box=$('miniGame'),canvas=$('miniCanvas') as HTMLCanvasElement
 canvas.width=W;canvas.height=H
 $('miniOpen').onclick=()=>{box.hidden=false;$('miniOpen').hidden=true;start()}
 $('miniClose').onclick=stop
 const move=(d:number)=>{if(running&&!over)lane=Math.max(0,Math.min(LANES-1,lane+d));else if(over)start()}
 canvas.onpointerdown=e=>{const r=canvas.getBoundingClientRect();move(e.clientX-r.left<r.width/2?-1:1)}
 addEventListener('keydown',e=>{
  if(box.hidden)return
  if(e.key==='ArrowLeft'||e.key==='a'){e.preventDefault();move(-1)}
  if(e.key==='ArrowRight'||e.key==='d'){e.preventDefault();move(1)}
 })
}
function start(){
 lane=shown=1;things=[];score=0;speed=3;spawn=0;over=false;frame=0
 if(!running){running=true;requestAnimationFrame(loop)}
}
export function stopMiniGame(){stop()}
function stop(){
 running=false
 const box=document.getElementById('miniGame');if(box)box.hidden=true
 const open=document.getElementById('miniOpen');if(open)open.hidden=false
}
function loop(){
 if(!running)return
 // The race screen took over: put the game away
 if(!$('hud').hidden||$('waiting').hidden){stop();return}
 if(!over)step()
 draw()
 requestAnimationFrame(loop)
}
const laneX=(l:number)=>W/LANES*(l+.5)
function step(){
 frame++
 shown+=(lane-shown)*.35
 speed=3+frame/600
 if(--spawn<=0){
  const coin=Math.random()<.45
  things.push({lane:Math.floor(Math.random()*LANES),y:-30,coin})
  // Never block all three lanes at the same height
  spawn=Math.max(20,46-frame/90)
 }
 for(const t of things)t.y+=speed
 for(const t of things){
  if(t.y>H-95&&t.y<H-35&&t.lane===lane){
   if(t.coin){score+=10;t.y=H+99}
   else{over=true;if(score>best())try{localStorage.setItem('gs-mini-best',String(score))}catch{}}
  }
 }
 things=things.filter(t=>t.y<H+40)
 if(frame%30===0)score++
}
function draw(){
 const c=($('miniCanvas') as HTMLCanvasElement).getContext('2d')!
 c.fillStyle='#3b4560';c.fillRect(0,0,W,H)
 c.strokeStyle='#ffffff55';c.lineWidth=4;c.setLineDash([22,18]);c.lineDashOffset=-(frame*speed)%40
 for(let l=1;l<LANES;l++){c.beginPath();c.moveTo(W/LANES*l,0);c.lineTo(W/LANES*l,H);c.stroke()}
 c.setLineDash([])
 for(const t of things){
  const x=laneX(t.lane)
  if(t.coin){c.fillStyle='#ffd84a';c.beginPath();c.arc(x,t.y,13,0,7);c.fill();c.fillStyle='#b98a00';c.font='bold 14px sans-serif';c.textAlign='center';c.fillText('C',x,t.y+5)}
  else{c.fillStyle='#ff7a2f';c.beginPath();c.moveTo(x,t.y-18);c.lineTo(x+15,t.y+14);c.lineTo(x-15,t.y+14);c.fill();c.fillStyle='#fff';c.fillRect(x-9,t.y,18,4)}
 }
 const x=laneX(shown),y=H-65
 c.fillStyle='#222';for(const dx of [-17,17])for(const dy of [-14,14])c.fillRect(x+dx-5,y+dy-7,10,14)
 c.fillStyle='#2f7cff';c.beginPath();c.roundRect(x-15,y-24,30,48,9);c.fill()
 c.fillStyle='#bfe3ff';c.fillRect(x-9,y-14,18,10)
 c.fillStyle='#fff';c.font='bold 18px sans-serif';c.textAlign='left';c.fillText('점수 '+score,10,26)
 c.textAlign='right';c.fillText('최고 '+Math.max(best(),score),W-10,26)
 if(over){
  c.fillStyle='#000a';c.fillRect(0,H/2-50,W,100)
  c.fillStyle='#fff';c.textAlign='center';c.font='bold 26px sans-serif';c.fillText('쿵! '+score+'점',W/2,H/2-6)
  c.font='bold 15px sans-serif';c.fillText('누르면 다시 시작',W/2,H/2+24)
 }
}
