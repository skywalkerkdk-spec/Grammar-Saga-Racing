import {rankFor} from './garage'
import * as T from 'three'
import {displayGeometry,driverArt,riderLoaded,spriteRiders,faceRiders,faceKarts} from './world'
import {projectMesh} from './lite'
import {$} from './input'

function createViewer(){
 const canvas=$('shopPortrait') as HTMLCanvasElement
 const button=$('turnKart')
 const camera=new T.PerspectiveCamera(34,1,.1,25)
 camera.position.set(0,2.82,-6.45)
 camera.lookAt(0,1.32,0)
 camera.updateMatrixWorld()
 const scene=new T.Scene()
 const key=new T.DirectionalLight(0xffefd7,2.1)
 key.position.set(3,6,-4)
 scene.add(new T.HemisphereLight(0xfffaff,0xb2c7ff,1.65),key)
 const model=new T.Mesh(new T.BufferGeometry(),new T.MeshLambertMaterial({vertexColors:true}))
 scene.add(model)
 let renderer:T.WebGLRenderer|undefined
 try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true})}catch{}
 let driver=-1,angle=.3,drag:number|undefined
 function draw(){
 model.rotation.y=angle
 const front=Math.cos(angle)>=0
 button.textContent=front?'↻ 뒷모습':'↻ 앞모습'
 if(renderer){model.updateMatrixWorld(true);faceRiders(camera);faceKarts(camera);renderer.render(scene,camera);return}
 const ctx=canvas.getContext('2d')!,size=canvas.width
 ctx.clearRect(0,0,size,size)
 model.updateMatrixWorld()
 const faces:Parameters<typeof projectMesh>[4]=[]
 projectMesh(model,new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),size,size,faces)
 for(const {p:[a,b,c],color} of faces.sort((a,b)=>b.d-a.d)){
 ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.closePath()
 ctx.fillStyle=ctx.strokeStyle=color;ctx.fill();ctx.stroke()
 }
 }
 button.onclick=()=>{angle=Math.cos(angle)>=0?Math.PI+.3:.3;draw()}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX}
 canvas.onlostpointercapture=()=>{drag=undefined}
 canvas.onpointermove=e=>{
 if(drag===undefined||!canvas.hasPointerCapture(e.pointerId))return
 angle+=(e.clientX-drag)*Math.PI*2/canvas.clientWidth
 drag=e.clientX;draw()
 }
 riderLoaded.push(()=>{if(canvas.isConnected)draw()})
 return (id:number,name:string)=>{
 model.userData.paint=rankFor(id).level
 if(driver!==id){
  angle=.3;driver=id;model.geometry=displayGeometry(id)
  model.clear()
  if(renderer&&spriteRiders)model.add(driverArt(id))
 }
 canvas.setAttribute('aria-label',name+' 카트 탑승 모습 · 좌우로 끌어 회전')
 draw()
 }
}
let viewer:ReturnType<typeof createViewer>|undefined
export function showKart(id:number,name:string){
 viewer??=createViewer()
 viewer(id,name)
}
