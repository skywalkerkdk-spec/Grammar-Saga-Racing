import {models,rivals} from './world'
import {Mesh,Matrix4,Color,Group,BoxGeometry,MeshBasicMaterial,IcosahedronGeometry} from 'three'
import {grass,sky as skyColor,asphalt,accent} from './courses'
import {at,pads,jumps,tint,wrap} from './track'
import {Vector3,PerspectiveCamera} from 'three'
import type {Race} from './race'

// Project the same track and camera when the device cannot create a WebGL context.
const simplified=new Map<number,Group>()
function lowDetail(driver:number){
 if(simplified.has(driver))return simplified.get(driver)!
 const group=new Group()
 function part(geometry:BoxGeometry|IcosahedronGeometry,color:number,x:number,y:number,z:number){
 const mesh=new Mesh(geometry,new MeshBasicMaterial({color}))
 mesh.position.set(x,y,z);group.add(mesh)
 }
 const color=[0x155bde,0xf0e2bd,0x3db57d,0xff7919][driver%4]
 part(new BoxGeometry(1.65,.48,2.35),color,0,.55,0)
 part(new BoxGeometry(1.82,.14,.38),0xffcc42,0,.92,1)
 for(const x of [-.9,.9])for(const z of [-.82,.82])part(new BoxGeometry(.37,.63,.67),0x202535,x,.34,z)
 part(new BoxGeometry(.85,.7,.75),0xca3442,0,1.12,0)
 const head=[0xffbd46,0xeeeeff,0x24bece,0xf68634,0xa55b38,0x845acf][driver%6]
 part(new IcosahedronGeometry(.64),head,0,1.8,0)
 for(const x of [-.32,.32])part(new IcosahedronGeometry(.19),head,x,2.26,0)
 simplified.set(driver,group)
 return group
}
export class Lite {

 domElement=document.createElement('canvas')
 setPixelRatio(_ratio:number){}
 setSize(w:number,h:number){this.domElement.width=w;this.domElement.height=h}
 draw(cam:PerspectiveCamera,car:Race,mirror:boolean){
 const {width:w,height:h}=this.domElement,c=this.domElement.getContext('2d')!
 cam.updateMatrixWorld()
 const sky=c.createLinearGradient(0,0,0,h*.5)
 sky.addColorStop(0,new Color(skyColor).getStyle());sky.addColorStop(1,'#fffad6')
 c.fillStyle=sky;c.fillRect(0,0,w,h)
 c.fillStyle=new Color(grass).getStyle();c.fillRect(0,h*.46,w,h)
 const point=(i:number,x:number,y=0)=>{
 const q=at(i),p=q.p.clone().addScaledVector(q.r,x)
 p.y+=y;p.project(cam)
 return new Vector3((1+p.x)*w/2,(1-p.y)*h/2,p.z)
 }
 const poly=(color:string,...points:Vector3[])=>{
 if(points.some(p=>p.z>1||p.z< -1))return
 c.fillStyle=color;c.beginPath()
 points.forEach(p=>c.lineTo(p.x,p.y));c.closePath();c.fill()
 }
 const paving=new Color(asphalt).getStyle(),tree=new Color(accent).getStyle()
 const sign=(Math.cos(car.yaw-at(car.i).yaw)<0?-1:1)*(mirror?-1:1)
 for(let n=145;n>=-7;n--){
 const i=car.i+n*sign,j=i+sign,a=at(i).w,b=at(j).w
 if(at(i).tunnel){
 const left=a+at(i).shoulder,right=b+at(j).shoulder
 poly(i%9?'#242137':tree,point(i,-left,8),point(i,left,8),point(j,right,8),point(j,-right,8))
 for(const s of [-1,1])poly(i%9?'#464367':tree,point(i,s*left),point(i,s*left,8),point(j,s*right,8),point(j,s*right))
 }
 poly(at(i).terrain?new Color(tint).getStyle():paving,point(i,-a),point(i,a),point(j,b),point(j,-b))
 const f=at(i).split
 if(f){
 poly('#c88722',point(i,f*4.3),point(i,f*8.6),point(j,f*8.6),point(j,f*4.3))
 poly('#ffe670',point(i,f*2.85,1),point(i,f*4.15,1),point(j,f*4.15,1),point(j,f*2.85,1))
 }
 const pad=[...pads,...jumps].find(k=>Math.abs(wrap(i)-k)<=1)
 if(pad&&!car.lesson.zone(car.i,car.lap.number))poly(jumps.includes(pad)?'#ff7626':'#10dbee',point(i,-5),point(i,5),point(j,5),point(j,-5))
 for(const s of [-1,1]){
 poly(Math.floor(i/3)%2?'#fff':'#ff4952',point(i,s*a),point(i,s*(a+1)),point(j,s*(b+1)),point(j,s*b))
 poly('#dfac76',point(i,s*(a+at(i).shoulder)),point(i,s*(a+at(i).shoulder),1),point(j,s*(b+at(j).shoulder),1),point(j,s*(b+at(j).shoulder)))
 if(i%9===0)poly(tree,point(i,16*s-3),point(i,16*s+3),point(i,16*s,9))
 }
 }
 const faces:{p:Vector3[],d:number,color:string}[]=[]
 const view=new Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 for(const kart of [...models.map(m=>m.kart),...rivals]){
 if(!kart.visible||kart.position.distanceTo(cam.position)>50)continue
 kart.updateMatrixWorld()
 let mesh:Group|Mesh=kart
 if(kart instanceof Mesh){
 mesh=lowDetail(kart.userData.driver)
 mesh.matrixAutoUpdate=false
 mesh.matrix.copy(kart.matrixWorld);mesh.updateMatrixWorld(true)
 }
 projectMesh(mesh,view,w,h,faces)
 }
 for(const face of faces.sort((a,b)=>b.d-a.d))poly(face.color,...face.p)
 }
}

export function projectMesh(mesh:Group|Mesh,view:Matrix4,w:number,h:number,faces:{p:Vector3[],d:number,color:string}[]){
 mesh.traverseVisible(obj=>{
 if(!(obj instanceof Mesh)||obj.userData.sprite)return
 const mat=new Matrix4().multiplyMatrices(view,obj.matrixWorld)
 const {attributes,index}=obj.geometry,position=attributes.position
 const vertices=Array.from({length:position.count},(_,i)=>{
 const v=new Vector3().fromBufferAttribute(position,i).applyMatrix4(mat)
 v.x=(v.x+1)*w/2;v.y=(1-v.y)*h/2
 return v
 })
 for(let i=0;i<(index?.count??position.count);i+=3){
 const pts=[i,i+1,i+2].map(j=>vertices[index?index.getX(j):j])
 const [a,b,d]=pts
 if((b.x-a.x)*(d.y-a.y)-(d.x-a.x)*(b.y-a.y)>=0)continue
 const n=new Vector3().fromBufferAttribute(attributes.normal,index?index.getX(i):i).transformDirection(obj.matrixWorld)
 const base=attributes.color?new Color().fromBufferAttribute(attributes.color,index?index.getX(i):i):obj.material.color.clone()
 const color=base.multiplyScalar(.77+.34*n.y-.16*n.x).getStyle()
 faces.push({p:pts,d:a.z+b.z+d.z,color})
 }
 })
}
