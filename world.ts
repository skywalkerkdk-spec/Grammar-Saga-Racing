import {panorama,grain} from './scenery'
import {picture,json} from './media.ts'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {course,title,grass,accent,asphalt} from './courses.ts'
import {at,N,road,pads,jumps,tint,fork,bridgeEnd,gates,quizGates} from './track.ts'
export const scene=new T.Scene()
const vista=panorama()
scene.background=vista.map
scene.fog=new T.Fog(vista.horizon,55,210)
scene.add(new T.HemisphereLight(0xfffaff,0xb8bcff,1.65))
const sun=new T.DirectionalLight(0xffefd4,2)
sun.position.set(-50,90,35)
scene.add(sun)
const blue=0x124ed0,gold=0xffba26,red=0xed3048,ink=0x172344,stone=0xffe1b3
const land=new T.Group()
function shape(g:T.Object3D,geo:T.BufferGeometry,c:number,x:number,y:number,z:number){
 const obj=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,flatShading:true}))
 obj.position.set(x,y,z);g.add(obj);return obj
}
function box(g:T.Object3D,c:number,x:number,y:number,z:number,w:number,h:number,d:number){
 return shape(g,new T.BoxGeometry(w,h,d),c,x,y,z)
}
function ball(g:T.Object3D,c:number,x:number,y:number,z:number,size:number){
 return shape(g,new T.DodecahedronGeometry(size),c,x,y,z)
}
function base(i:number,x=0){
 const g=new T.Group(),{p,r,yaw}=at(i)
 g.position.copy(p).addScaledVector(r,x);g.rotation.y=-yaw;land.add(g);return g
}
function sign(g:T.Group,text:string,w:number,h:number,y:number,bg='#14275e'){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=192
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle=bg;ctx.fillRect(0,0,1024,192)
 ctx.font='italic 1000 140px Arial';ctx.textAlign='center';ctx.fillStyle='#fff4bc';ctx.fillText(text,512,145,940)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
 mesh.position.set(0,y,.55);g.add(mesh)
}
function tower(g:T.Group,x:number,h:number){
 shape(g,new T.CylinderGeometry(3,3.5,h,10),stone,x,h/2,0)
 for(const y of [2,h-1,h])shape(g,new T.CylinderGeometry(3.5,3.5,.5,10),y===h?gold:0xcc907a,x,y,0)
 shape(g,new T.ConeGeometry(4,8,10),blue,x,h+4,0)
 box(g,ink,x,h-3,3,.9,2,.2)
 box(g,gold,x,h+9,0,.14,3,.14);box(g,red,x+1.5,h+10,0,3,1.5,.12)
}
const uv:number[]=[],strips:number[]=[],colors:number[]=[]
function strip(i:number,a:number,b:number,c:number,y=0,h=y,shift=0,rightShift=shift){
 const points=[i,i+1].flatMap(j=>[a,b].map((x,k)=>{
 const q=at(j),v=q.p.clone().addScaledVector(q.r,x+(j-i)*(k?rightShift:shift))
 v.y+=k?h:y;return v
 }))
 const color=new T.Color(c)
 for(const j of [0,1,2,2,1,3]){uv.push((j%2?b:a)/6,(i+(j>>1))/6);strips.push(...points[j].toArray());colors.push(...color.toArray())}
}
for(let i=0;i<N;i++){
 const {w,shoulder}=at(i),dw=at(i+1).w-w,bridge=i>=bridgeEnd-238&&i<bridgeEnd,tunnel=at(i).tunnel
 const edge=w+shoulder,de=dw+at(i+1).shoulder-shoulder
 strip(i,-w,w,at(i).terrain?tint:tunnel?0x2b2944:bridge?0x807987:asphalt,0,0,-dw,dw)
 const f=fork.sign,offset=i-fork.center
 if(offset===-41){
 const gate=base(i,5.8*f)
 sign(gate,f>0?'지름길  ❯❯':'❮❮  지름길',5.5,1.35,3.7,'#99520c')
 }
 if(offset>=-35&&offset<34){
 strip(i,f*4.3,f*8.6,offset%7===0?0xffdf77:0xb26a20,.05)
 strip(i,f*4.3,f*4.52,0xffed80,.07)
 strip(i,f*8.4,f*8.6,0xffed80,.07)
 if(offset%9===0)for(const s of [-1,1])box(base(i,6.45*f+s*.56),0xffffcd,0,.15,0,.32,.09,1.8).rotation.y=s*.7
 }
 if(at(i).split){
 const color=i%6<3?0x172344:0xf7c040
 strip(i,f*2.85,f*4.15,0xffdb7b,1.05)
 for(const x of [2.85,4.15])strip(i,f*x,f*x,color,0,1.05)
 if(offset===-24||offset===24)box(base(i,f*3.5),gold,0,.52,0,1.3,1.06,.32)
 }
 if(at(i).terrain&&i%5===0)strip(i,-w*.72,w*.72,new T.Color(tint).lerp(new T.Color(0xffffff),.24).getHex(),.02)
 if(jumps.some(j=>i>=j-13&&i<j&&((j-i)%4<2)))strip(i,-w*.84,w*.84,0xff8426,.035,.035,-dw*.84,dw*.84)
 if(i%10<4&&w>4.5)strip(i,-.09,.09,0xfff4cf,.025)
 for(const s of [-1,1]){
 const x=w*s,y=edge*s
 strip(i,x-s*.3,x-s*1.12,new T.Color(asphalt).multiplyScalar(.78).getHex(),.01,.01,s*dw)
 if(i%8<2)strip(i,x-s*.55,x-s*.41,0xffcc42,.02,.02,s*dw)
 strip(i,y-s*.03,y-s*.03,ink,.08,.29,s*de)
 strip(i,y-s*.04,y-s*.04,i%6?accent:0xffee88,.84,1.02,s*de)
 strip(i,x-s*.25,x,0xfff9dc,.03,.03,s*dw)
 strip(i,x,x+s*.8,i%6<3?red:0xffffff,.04,.04,s*dw)
 strip(i,x+s*.8,y,bridge?0xc5ad9c:grass,.02,.02,s*dw,s*de)
 strip(i,y,y,tunnel?0x282943:w<4.8?(i%4<2?ink:gold):i%12<6?0xffdfad:0xe0aa89,-1,tunnel?9:1.15,s*de)
 strip(i,y,y+s*.6,0xfff0c3,1.16,1.16,s*de)
 if(!bridge)strip(i,y,y+s*15,grass,-.12,-.55,s*de)
 else strip(i,y,y+s*25,course===5?accent:0x27bef3,-6,-6,s*de)
 if(i%18===0&&!tunnel&&!bridge){
 const g=base(i,s*(edge+1))
 box(g,ink,0,3,0,.14,6,.14);box(g,gold,0,6,0,1.9,.16,.16)
 box(g,s===1?blue:red,0,4.4,0,1.65,3,.1)
 box(g,gold,0,4.55,.1,.8,.8,.1).rotation.z=.785
 }
 if(i%7===0&&!bridge&&!tunnel){
 const g=base(i,s*(19+9*Math.sin(i*32)**2))
 if(road.some((q,j)=>Math.abs(j-i)>45&&Math.abs(j-i)<N-45&&q.p.distanceTo(g.position)<q.w+6))continue
 const height=4+4*Math.sin(i)**2
 box(g,0x844348,0,1,0,.8,3,.8)
 if(course===1||course===8){
 for(let j=-1;j<=1;j++)ball(g,j?accent:course===1?0xffcde3:gold,j*1.7,height*.74-Math.abs(j),0,2.75)
 }else if(course===2||course===7){
 for(let j=-1;j<=1;j++)shape(g,new T.OctahedronGeometry(1.7),j?accent:0xe8ffff,j*1.65,height/2,0).scale.y=height*.52
 }else if(course===3){
 box(g,accent,0,3,0,1,7,1)
 for(const x of [-1,1]){box(g,accent,x,2,0,2,.7,.8);box(g,accent,x*1.6,3,0,.75,2,.8)}
 }else if(course===4){
 box(g,0x24234b,0,height,0,6,height*3,6)
 for(let j=0;j<4;j++)box(g,j%2?accent:0xff45ba,0,j*3+3,0,6.2,.48,6.2)
 }else if(course===5){
 shape(g,new T.CylinderGeometry(1.3,4,height,6),0x382435,0,height/2,0)
 ball(g,accent,0,height,0,1.55)
 }else if(course===6){
 for(let j=-1;j<=1;j++){
 box(g,0x237353,j*1.5,height,0,.48,height*2,.48)
 for(let k=0;k<3;k++)orbLeaf(j*1.5,height+k*2)
 }
 function orbLeaf(x:number,y:number){ball(g,accent,x,y,0,1.3).scale.y=.28}
 }else if(course===9){
 box(g,0x364b7a,0,3,0,.4,7,.4)
 ball(g,gold,0,7,0,1.22)
 shape(g,new T.ConeGeometry(1.7,1.6,5),red,0,8.3,0)
 }else
 for(let j=0;j<3;j++)shape(g,new T.ConeGeometry(3.2-j*.6,height*.69,7),[0x137561,0x13a873,0x56c858][j],0,height*(.45+j*.23),0)
 }
 if(!course&&i%55===0&&(i<430||i>1600))tower(base(i,33*s),0,12+6*Math.sin(i)**2)
 if(bridge&&i%6===0)box(base(i,s*edge),gold,0,1.3,0,.6,3,.6)
 }
 if(tunnel){
 const rib=i%9===0||!at(i-1).tunnel||!at(i+1).tunnel
 strip(i,-edge,edge,rib?accent:0x181a35,8,8,-de,de)
 for(const s of [-1,1]){
 const x=s*(edge-.08)
 strip(i,x,x,rib?accent:0x454667,1.15,6,s*de)
 strip(i,x,x-s*2,rib?0xffe797:0x313657,6,7.97,s*de)
 strip(i,x-s*.03,x-s*.03,i%8<6?accent:0xfaf6cc,1.35,1.55,s*de)
 strip(i,s*1.5,s*1.8,i%9<6?0xfff6cb:ink,7.94)
 }
 }
 if(i%10===0){
 const bend=Math.sin(at(i+22).yaw-at(i).yaw)
 if(Math.abs(bend)>.28){
 // Curve arrows sit low and a little off the kerb so they warn without hiding the road ahead
 const g=base(i,-Math.sign(bend)*(edge+3))
 g.rotation.y+=Math.sign(bend)*.35
 sign(g,bend>0?'❯❯❯':'❮❮❮',3.2,1.2,1.05,'#ba233b')
 }}
 if(i>=gates[2]-90&&i<gates[2]&&i%10===0){
 const g=base(i,23)
 box(g,stone,0,6,0,9,13,10);box(g,red,0,13,0,11,2,10)
 box(g,ink,-4.6,7,0,.3,6,5)
 for(const z of [-4,4])box(g,0xfff2db,-5,6,z,1,12,1)
 }
}
const ribbon=new T.BufferGeometry()
ribbon.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
ribbon.setAttribute('position',new T.Float32BufferAttribute(strips,3))
ribbon.setAttribute('color',new T.Float32BufferAttribute(colors,3))
scene.add(new T.Mesh(ribbon,new T.MeshBasicMaterial({map:grain(),vertexColors:true,side:T.DoubleSide})))
box(land,grass,160,-1,150,1500,.2,1500)

for(let i=0;i<40;i++){
 const g=base(i*42,-90-50*Math.sin(i)**2)
 if(road.some(q=>q.p.distanceTo(g.position)<65))continue
 shape(g,new T.ConeGeometry(48,65+20*Math.sin(i),7),course?accent:0x59a68e,0,10,0)
 for(let j=0;j<3;j++)ball(g,0xffffff,j*9,49+12*Math.cos(i),0,10-j).scale.y=.55
}
const arch=base(17)
for(const s of [-1,1]){
 tower(arch,s*13,12)
 box(arch,blue,s*9,4,0,1,8,1)
}
box(arch,gold,0,7,0,21,3.3,1)
sign(arch,title,20,2.9,7)
for(let i=-10;i<10;i++)for(let j=0;j<3;j++)
 box(base(0),(i+j)%2?ink:0xffffff,(i+.5)*.8,.04,j*.8,.8,.04,.8)
if(!course)for(let i=0;i<5;i++)tower(base(75,-35),i*7-14,22-4*Math.abs(i-2))
const portals=quizGates.flatMap((i,k)=>[2,3,4,5].map(n=>{
 const g=base(i)
 land.remove(g);scene.add(g);g.visible=false
 for(let j=0;j<=n;j++){
 const x=j*22/n-11
 box(g,0xffca42,x,3.4,0,.12,6.8,.21)
 box(g,0xffe65a,x,.057,22,.12,.03,44)
 if(j<n){
 const panel=new T.Group()
 panel.position.x=x+11/n;g.add(panel)
 sign(panel,String(j+1),22/n-.24,2,6.25)
 }
 }
 box(g,0xffce3b,0,.065,0,22,.04,.75)
 return {g,k,n}
}))
function drawLabel(ctx:CanvasRenderingContext2D,label:string){
 const parts=label.split(/\[|\]/),plain=parts.join('')
 ctx.font='bold 132px sans-serif'
 const scale=Math.min(1,960/ctx.measureText(plain).width)
 ctx.save();ctx.translate(512,0);ctx.scale(scale,1)
 let x=-ctx.measureText(plain).width/2
 ctx.textAlign='left'
 parts.forEach((s,k)=>{
  const w=ctx.measureText(s).width
  ctx.fillStyle=k%2?'#ffd84a':'#ffffff';ctx.fillText(s,x,145)
  if(k%2)ctx.fillRect(x,160,w,10)
  x+=w
 })
 ctx.restore()
}
export function showGate(index:number,choices:string[],selected:number){
 for(const pad of padModels)pad.visible=index<0
 portals.forEach(({g,k,n})=>{
 g.visible=k===index&&n===choices.length
 if(!g.visible)return
 let j=0
 for(const panel of g.children)if(panel instanceof T.Group){
 const mesh=panel.children[0] as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>
 const label=choices[j],active=j===selected
 if(mesh.name!==label+active){
 mesh.name=label+active
 const map=mesh.material.map!,ctx=(map.image as HTMLCanvasElement).getContext('2d')!
 ctx.fillStyle=active?'#008461':'#172750';ctx.fillRect(0,0,1024,192)
 drawLabel(ctx,label)
 map.needsUpdate=true
 }
 j++
 }
 })
}
land.updateMatrixWorld()
const parts=new Map<string,T.BufferGeometry[]>()
land.traverse(o=>{
 if(!(o instanceof T.Mesh)||o.material.map)return
 const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry
 geo.applyMatrix4(o.matrixWorld)
 const rgb=new Float32Array(geo.attributes.position.count*3)
 for(let i=0;i<rgb.length;i+=3)o.material.color.toArray(rgb,i)
 geo.setAttribute('color',new T.BufferAttribute(rgb,3));const v=o.getWorldPosition(new T.Vector3()),key=Math.floor(v.x/50)+","+Math.floor(v.z/50)
 if(!parts.has(key))parts.set(key,[])
 parts.get(key)!.push(geo)
})
const labels:T.Mesh[]=[]
land.traverse(o=>{if(o instanceof T.Mesh&&o.material.map)labels.push(o)})
labels.forEach(o=>scene.attach(o))
for(const batch of parts.values())scene.add(new T.Mesh(mergeGeometries(batch),new T.MeshLambertMaterial({vertexColors:true,flatShading:true})))
const padModels:T.Group[]=[]
for(const i of [...pads,...jumps]){
 const g=base(i)
 scene.add(g);padModels.push(g)
 g.scale.x=Math.min(1,(at(i).w-.25)/5)
 g.rotateX(Math.atan((at(i+1).p.y-at(i-1).p.y)/2))
 box(g,jumps.includes(i)?0xf55718:0x05bdeb,0,.065,0,10,.04,3)
 for(const x of [-3,0,3])for(const side of [-1,1])
 box(g,0xfffcd7,x+side*.54,.1,0,.38,.025,1.8).rotation.y=side*.73
}
const driverColors=[blue,blue,0x25bdae,0xff8833,0xf0b038,0xf3f4ea,0xd34747,0x526bd5,0x754539,0x9e4cd5,0xe9ab31,0xff6931,0xfaf1ae,0x165bc9,0xffb21d,0x91baff,0xfffdf5,0x476cf1,0xa33832,0x04beba,0x854d36,0xf9f5ef,0x52d3b4,0xffb96b,0xc45d22,0xf19546,0x915a3a,0x18d5ee,0xdf412f,0xe59a63,0xffdc38,0xfff6ee,0x54c84b,0xff989d,0x63ad50,0x293d64,0x805445,0xfa742b,0xffabcd,0xf5f2ed,0xb9baff,0x847ea9,0xfff8f9,0xff7214]
function rider(id:number){
 const g=new T.Group(),c=driverColors[id],milk=0xfff5e3,pink=0xff788e
 const orb=(color:number,x:number,y:number,z:number,r:number,sy=1,sx=1,sz=1)=>{
 const m=ball(g,color,x,y,z,r);m.scale.set(sx,sy,sz);return m
 }
 const spike=(color:number,x:number,y:number,z:number,h:number,w:number,a=0)=>{
 const m=shape(g,new T.ConeGeometry(w,h,7),color,x,y,z);m.rotation.z=a;return m
 }
 const animal=id>=23||id===20||id===21
 const face=animal?c:0xffc495
 orb(c,0,1.11,0,.49,1,.92,.84)
 orb(face,0,1.75,0,.56,id===41?.92:1)
 for(const s of [-1,1]){
 orb(c,s*.4,1.23,-.25,.17,1,1,1.6).name='drivingArm'
 orb(animal?c:gold,s*.34,1.15,-.51,.13).name='drivingArm'
 orb(ink,s*.202,1.76,-.49,.063,1.32)
 orb(0xffffff,s*.19,1.79,-.548,.02)
 }
 if(!animal){
 const helm=[4,7,12,13,14,15,16,17].includes(id)
 const hair=helm?c:[8,18,19,22].includes(id)?0x522939:id===6?0xb13227:gold
 orb(hair,0,1.96,.08,.61,.84)
 orb(hair,0,1.63,.34,.43,1.14,1.19)
 box(g,c,0,1.2,.5,.82,.74,.12).rotation.x=-.28
 box(g,gold,0,1.21,.59,.24,.24,.06).rotation.z=.78
 if(helm){
 box(g,gold,0,1.97,-.515,.88,.1,.11)
 for(let j=-2;j<=2;j++)spike(id%2?blue:red,0,2.39-j*j*.064,j*.19,.56,.15).rotation.x=.6
 for(const s of [-1,1]){
 orb(gold,s*.49,1.75,0,.17,1.55)
 if(id>=12)spike(milk,s*.62,2.1,0,.74,.15,-s*.73)
 }
 orb(id%2?0x00ddff:red,0,1.98,-.61,.115)
 }else if(id===9||id===5){
 spike(c,0,2.37,0,id===9?.94:.52,.56,-.15)
 shape(g,new T.CylinderGeometry(.67,.67,.1,12),c,0,2.06,0)
 orb(gold,-.08,2.68,0,.102)
 }else{
 for(let j=-3;j<=3;j++)spike(hair,j*.14,2.2-.04*j*j,.04,.52,.19,-j*.32)
 }
 if([8,18,19,22].includes(id)){
 for(let j=-5;j<=5;j++){
 const a=j*.29
 orb(j%2?c:milk,.62*Math.sin(a),1.91+.62*Math.cos(a),.18,.13,2.6).rotation.z=-a
 }
 orb(0x21dcbf,0,2.03,-.54,.14)
 }
 if(id===6)box(g,red,0,1.51,-.424,.77,.2,.21)
 if(id===11||id===10)for(const s of [-1,1])orb(id===11?red:blue,s*.45,1.72,.22,.22,1.7)
 }else{
 const bird=[26,30,35,43].includes(id)
 if(![27,32,38,40,41].includes(id)){
 orb(milk,0,1.51,-.396,.321,.77,1.18)
 orb(bird?0xff8622:id===33?pink:ink,0,1.6,-.69,.094,id===33?1.3:.84,id===33?1.8:1.1,bird?1.65:1)
 }
 for(const s of [-1,1]){
 if([21,23,24,37,42].includes(id)){
 spike(c,s*.345,2.2,0,.61,.225,-s*.31)
 spike(pink,s*.36,2.2,-.13,.34,.102,-s*.31)
 }
 if([20,29,33,39].includes(id))orb(id===39?ink:c,s*.4,2.13,0,.2)
 if(id===39||id===26){orb(id===39?ink:milk,s*.21,1.8,-.48,.178,1.15);orb(id===39?milk:ink,s*.21,1.81,-.64,.061)}
 if(id===25)orb(0x9a4423,s*.51,1.78,0,.224,1.59)
 if(id===31){orb(milk,s*.23,2.43,0,.17,2.55);orb(pink,s*.23,2.43,-.09,.105,3)}
 if(id===32){orb(c,s*.3,2.12,-.14,.218);orb(ink,s*.3,2.14,-.325,.075)}
 if(id===38)for(let j=-1;j<=1;j++)orb(pink,s*.61,1.78+j*.22,0,.107,1,2).rotation.z=j*s*.57
 if(id===28||id===43||id===26){
 for(let j=0;j<3;j++)orb(j%2?gold:c,s*(.51+j*.09),1.45+j*.16,.43,.155,2.45).rotation.z=-s*.8
 }
 if(id===21||id===24)for(let j=0;j<3;j++)orb(ink,s*.46,1.7+j*.11,-.26,.048,1,2)
 }
 if(id===34)orb(0x805029,0,1.18,.42,.51,1,1,.6)
 if(id===41){box(g,c,0,1.79,0,1.04,.9,.86);orb(gold,0,2,-.47,.14)}
 if(id===42){spike(gold,0,2.5,-.22,.72,.115);for(let j=0;j<5;j++)orb([pink,blue,0x25dddd][j%3],0,2.25-j*.18,.39,.18)}
 if([28,43,30,36].includes(id))for(let j=-2;j<=2;j++)spike(id===36?c:gold,j*.15,2.28-.04*j*j,.13,.51,.122,-j*.45)
 if(id===27)spike(c,0,2.26,0,.39,.29)
 if(id===40)for(let j=-2;j<=2;j++)orb(c,j*.18,1.36,.18,.18)
 if(id===37||id===23)orb(c,.61,1.24,.59,.23,1.74).rotation.z=-.6
 }
 return g
}
// Decorative back pieces, shared by the garage, the player and the rival meshes.
function backPiece(id:number){
 const g=new T.Group(),silver=0xd5ecff,cyan=0x34e8ff
 g.position.set(0,[1,4,13].includes(id)?1.29:1.62,.69)
 function jewel(group:T.Group,x:number,y:number,z:number,c:number,size=.16){
 return shape(group,new T.OctahedronGeometry(size),c,x,y,z)
 }
 function disc(radius:number,depth:number,z:number,c:number,n=16){
 const m=shape(g,new T.CylinderGeometry(radius,radius,depth,n),c,0,0,z)
 m.rotation.x=Math.PI/2;return m
 }
 function crest(c:number){
 box(g,c,0,0,.19,.13,.65,.07)
 box(g,c,0,.09,.19,.53,.12,.07)
 }
 function wings(c:number){
 for(const s of [-1,1])for(let i=0;i<3;i++){
 const f=jewel(g,s*(.49+i*.18),.04+i*.13,.02,c,.21)
 f.scale.set(.63,1.9,.45);f.rotation.z=-s*(.38+i*.18)
 }
 }
 function pole(angle:number){
 const pole=new T.Group();g.add(pole);pole.rotation.z=angle
 box(pole,0x693520,0,0,0,.098,2.42,.098)
 for(const y of [-1.13,.89,1.14])box(pole,gold,0,y,0,.15,.1,.15)
 return pole
 }
 if([1,4,13].includes(id)){
 const n=id===13?6:id===4?12:8
 disc(.59,.14,0,ink,n);disc(.56,.08,.09,gold,n);disc(.48,.06,.14,id===4?0xc42440:blue,n)
 if(id===4){
 for(let i=0;i<8;i++)ball(g,silver,.515*Math.sin(i*Math.PI/4),.515*Math.cos(i*Math.PI/4),.135,.04)
 disc(.28,.08,.19,gold,8);jewel(g,0,0,.24,cyan,.21)
 }else{crest(silver);if(id===13)wings(gold)}
 }else if(id===10){
 const p=pole(-.56)
 jewel(p,0,1.48,0,silver,.195).scale.y=2.17
 jewel(p,0,1.43,.085,cyan,.095).scale.y=2.45
 box(p,red,-.24,1.01,0,.56,.19,.035).rotation.z=.15
 box(p,red,-.59,1.01,0,.25,.12,.03).rotation.z=-.27
 }else if([0,7,17].includes(id)){
 for(const s of id===7?[1]:[-1,1]){
 const h=new T.Group();g.add(h);h.rotation.z=s*.79;h.position.z=s*.06
 box(h,ink,0,-.79,0,.115,.45,.12)
 box(h,gold,0,-.55,0,.55,.105,.14)
 box(h,id===17?cyan:silver,0,.19,0,.16,1.42,.09)
 shape(h,new T.ConeGeometry(.119,.28,4),silver,0,1.03,0)
 jewel(h,0,-.54,.1,red,.095)
 }
 }else if([11,14].includes(id)){
 const h=pole(.72)
 if(id===14){
 box(h,ink,0,.88,0,.98,.46,.39)
 for(const s of [-1,1])box(h,gold,s*.42,.88,0,.16,.55,.46)
 }else for(const s of [-1,1])jewel(h,.24*s,.88,0,silver,.35).scale.set(1,1.27,.46)
 jewel(h,0,.88,.21,cyan)
 }else if(id===6){
 shape(g,new T.TorusGeometry(.78,.057,6,20,Math.PI),gold,0,0,0).rotation.z=-.9
 box(g,stone,0,0,0,1.56,.025,.025).rotation.z=-.9
 for(let i=-1;i<=1;i++)box(g,red,.55+i*.12,.6-i*.08,.1,.075,.61,.08).rotation.z=-.6
 box(g,0x773423,.07,-.12,.14,.48,1.1,.28).rotation.z=-.62
 }else if(id===9){
 box(g,0x854628,0,0,0,.95,.84,.46)
 for(const s of [-1,1])box(g,gold,s*.32,0,.24,.08,.82,.05)
 box(g,gold,0,.08,.24,.95,.08,.06)
 jewel(g,0,.08,.3,cyan)
 }else if([5,12,15].includes(id)){
 if(id===12)wings(silver)
 if(id===15)box(g,0x7a3435,0,0,0,1,.79,.19)
 else disc(.43,.12,0,id===5?0x8853d1:blue)
 crest(gold)
 }else if([2,8,16,18,19,22].includes(id)){
 const h=pole(id%2?.58:-.58)
 shape(h,new T.TorusGeometry(.275,.06,6,12),gold,0,1.17,0)
 jewel(h,0,1.17,0,[2,19].includes(id)?0x3df58d:id===18?red:cyan,.22)
 if(id===16||id===22)wings(driverColors[id])
 }else if([26,28,30,35,40,42,43].includes(id)){
 wings(id===43?0xff741c:driverColors[id]);jewel(g,0,0,.12,gold,.24)
 }else if(id===34){
 disc(.55,.29,0,0x226541,8);disc(.39,.15,.17,0x7fd948,6)
 }else{
 // Paw-print medallions for animal companions.
 disc(.38,.11,0,gold,8);disc(.32,.08,.08,driverColors[id],8)
 ball(g,ink,0,-.077,.12,.125)
 for(let j=-1;j<=1;j++)ball(g,ink,j*.147,.14-.06*Math.abs(j),.12,.067)
 }
 return g
}
// ---- Pixel look: dark ink outline around kart parts so 3D karts sit with the pixel-art riders ----
export const pixelLook=new URLSearchParams(globalThis.location?.search).get('look')!=='smooth'
const inkHull=new T.ShaderMaterial({side:T.BackSide,
 vertexShader:'void main(){vec4 v=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);v.xyz+=n*.035*(1.-v.z*.02);gl_Position=projectionMatrix*v;}',
 fragmentShader:'void main(){gl_FragColor=vec4(.07,.08,.17,1.);}'})
export function outline(root:T.Object3D){
 const targets:T.Mesh[]=[]
 root.traverse(o=>{if(o instanceof T.Mesh&&!o.userData.sprite&&!o.userData.hull&&!(o.geometry instanceof T.CircleGeometry)&&o.name!=='tag')targets.push(o)})
 for(const o of targets){const h=new T.Mesh(o.geometry,inkHull);h.userData.hull=true;h.raycast=()=>{};o.add(h)}
}
// ---- 2D rider art (public/riders/NN_back|front.webp) seated in the kart ----
// Off when the WebGL renderer is unavailable: the Canvas fallback keeps the block drivers.
export let spriteRiders=true
export function setSpriteRiders(on:boolean){spriteRiders=on}
// Like TextureLoader.load, with the GitHub/server fallback of media.ts
const riderLoader={load(path:string,ready?:(t:T.Texture)=>void){
 const t=new T.Texture(),img=picture(path.replace(/^\.\//,''))
 img.addEventListener('load',()=>{t.image=img;t.needsUpdate=true;ready?.(t)},{once:true})
 return t
}}
const riderMaterials=new Map<string,T.MeshBasicMaterial>()
const unitPlane=new T.PlaneGeometry(1,1).translate(0,.5,0)
function riderMaterial(driver:number,view:'back'|'front'){
 const key=driver+view
 let m=riderMaterials.get(key)
 if(!m){
  m=new T.MeshBasicMaterial({alphaTest:.5,transparent:false,fog:true,visible:false})
  riderLoader.load('./riders/'+String(driver).padStart(2,'0')+'_'+view+'.webp',tex=>{
   tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
   m!.map=tex;m!.visible=true;m!.needsUpdate=true
   const img=tex.image as {width:number,height:number}
   for(const mesh of riderMeshes.get(key)??[])fit(mesh,img.width/img.height)
   scene.traverse(o=>{if(o instanceof T.Mesh&&o.material===m)fit(o,img.width/img.height)})
   riderLoaded.forEach(f=>f())
  })
  riderMaterials.set(key,m)
 }
 return m
}
const riderMeshes=new Map<string,T.Mesh[]>()
export const riderLoaded:(()=>void)[]=[]
const RIDER_H=1.6,RIDER_MAX_W=2.2
function fit(mesh:T.Mesh,aspect:number){
 const h=Math.min(RIDER_H,RIDER_MAX_W/aspect)
 mesh.scale.set(h*aspect,h,1)
}
// Back view faces the chase camera (+z), front view faces forward (-z); y=.72 is the seat.
const riderGroups:T.Group[]=[]
const tmpM=new T.Matrix4(),tmpV=new T.Vector3()
// Billboard: turn each rider toward the camera every frame (never seen edge-on);
// back art when the camera is behind the kart, front art when it is ahead.
export function faceRiders(cam:T.Camera){
 for(const g of riderGroups){
  const parent=g.parent
  if(!parent)continue
  let shown=true
  for(let o:T.Object3D|null=parent;o;o=o.parent)if(!o.visible){shown=false;break}
  if(!shown)continue
  parent.updateWorldMatrix(true,false)
  tmpV.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(tmpM.copy(parent.matrixWorld).invert())
  const a=Math.atan2(tmpV.x,tmpV.z),behind=Math.abs(a)<=Math.PI/2
  const [back,front]=g.children
  back.visible=behind;front.visible=!behind
  g.rotation.y=behind?a:a+Math.PI
 }
}
// ---- 2D karts (pilot): whole kart + rider drawn in 5 angles, other side mirrored ----
export const kart2d=new Set(Array.from({length:44},(_,i)=>i))
const kartGroups:T.Group[]=[]
const KART_S=2.8
const kartFrames=new Map<number,T.MeshBasicMaterial[]>()
function kartMaterials(driver:number){
 let mats=kartFrames.get(driver)
 if(!mats){
  mats=[0,1,2,3,4].map(k=>{
   const m=new T.MeshBasicMaterial({alphaTest:.5,side:T.DoubleSide,visible:false})
   riderLoader.load('./karts/'+String(driver).padStart(2,'0')+'_'+k+'.webp',tex=>{
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
    m.map=tex;m.visible=true;m.needsUpdate=true;riderLoaded.forEach(f=>f())
   })
   return m
  })
  kartFrames.set(driver,mats)
 }
 return mats
}
export function kartSprite(driver:number){
 const g=new T.Group();g.name='kartSprite';g.userData.sprite=true;g.userData.driver=driver
 const mesh=new T.Mesh(unitPlane,kartMaterials(driver)[0])
 mesh.userData.sprite=true
 mesh.scale.set(KART_S,KART_S,1);mesh.position.y=-.08*KART_S
 g.add(mesh);kartGroups.push(g)
 return g
}
// Pick the frame by the angle between the kart's heading and the camera; mirror for the other side.
// Share the source frame texture, tint only the painted lower body.
const finishes=new WeakMap<T.MeshBasicMaterial,T.MeshBasicMaterial[]>()
function finish(base:T.MeshBasicMaterial,level:number){
 if(!base.visible||!level||level<7)return base
 const tier=level>=20?2:level>=10?1:0
 let variants=finishes.get(base)
 if(!variants){variants=[];finishes.set(base,variants)}
 if(!variants[tier]){
  const m=base.clone()
  m.customProgramCacheKey=()=> 'kart-finish-'+tier
  m.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    if(vMapUv.y < .45 && diffuseColor.a > .5){
     float lightness=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
     vec3 paint=${['vec3(.12,.92,.91)','vec3(1.,.61,.08)','mix(vec3(.82,.18,1.),vec3(.15,1.,.95),vMapUv.x)'][tier]};
     diffuseColor.rgb=mix(diffuseColor.rgb,paint*lightness,.68*smoothstep(.04,.34,lightness));
    }`)
  }
  variants[tier]=m
 }
 return variants[tier]
}
// Per-racer kart colour: repaint only the kart body (mask from tools/kart_masks.py), keeping its shading.
const paintBase:Record<string,number>={}
json('karts/masks.json').then(j=>Object.assign(paintBase,j)).catch(()=>{})
const maskTextures=new Map<string,T.Texture>()
function maskTexture(driver:number,k:number){
 const key=driver+'_'+k
 let t=maskTextures.get(key)
 if(!t){t=riderLoader.load('./karts/'+String(driver).padStart(2,'0')+'_'+k+'m.webp');maskTextures.set(key,t)}
 return t
}
const tints=new WeakMap<T.MeshBasicMaterial,Map<string,T.MeshBasicMaterial>>()
function tinted(base:T.MeshBasicMaterial,driver:number,k:number,color:string){
 if(!base.visible)return base
 let byColor=tints.get(base)
 if(!byColor){byColor=new Map();tints.set(base,byColor)}
 let m=byColor.get(color)
 if(!m){
  const material=base.clone(),tint=new T.Color(color),mask=maskTexture(driver,k)
  material.customProgramCacheKey=()=>'kart-tint'
  material.onBeforeCompile=s=>{
   s.uniforms.tintColor={value:tint};s.uniforms.paintMask={value:mask}
   s.uniforms.paintBase={value:paintBase[driver]??.3}
   s.fragmentShader='uniform vec3 tintColor;\nuniform sampler2D paintMask;\nuniform float paintBase;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float pm=texture2D(paintMask,vMapUv).r;
    if(pm>.02){float l=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=mix(diffuseColor.rgb,tintColor*clamp(l/paintBase,0.,1.6)*.92,pm);}`)
  }
  byColor.set(color,material);m=material
 }
 return m
}
export function faceKarts(cam:T.Camera){
 for(const g of kartGroups){
  const parent=g.parent
  if(!parent)continue
  let shown=true
  for(let o:T.Object3D|null=parent;o;o=o.parent)if(!o.visible){shown=false;break}
  if(!shown)continue
  parent.updateWorldMatrix(true,false)
  tmpV.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(tmpM.copy(parent.matrixWorld).invert())
  const a=Math.atan2(tmpV.x,tmpV.z),k=Math.min(4,Math.round(Math.abs(a)/(Math.PI/4)))
  const mesh=g.children[0] as T.Mesh
  const frame=kartMaterials(g.userData.driver)[k],tint=parent.userData.kartTint as string|undefined
  mesh.material=tint?tinted(frame,g.userData.driver,k,tint):finish(frame,parent.userData.powerPaint||parent.userData.paint)
  mesh.scale.x=(a<0?-1:1)*KART_S
  g.rotation.y=a
 }
}
export function driverArt(driver:number){return kart2d.has(driver)?kartSprite(driver):riderSprites(driver)}
export function riderSprites(driver:number){
 const g=new T.Group();g.name='riderSprite';g.userData.sprite=true
 riderGroups.push(g)
 for(const view of ['back','front'] as const){
  const key=driver+view,mat=riderMaterial(driver,view)
  const mesh=new T.Mesh(unitPlane,mat)
  mesh.userData.sprite=true
  mesh.position.set(0,.8,view==='back'?.2:.16)
  if(view==='front')mesh.rotation.y=Math.PI
  const img=mat.map?.image as {width:number,height:number}|undefined
  fit(mesh,img?img.width/img.height:1)
  if(!riderMeshes.has(key))riderMeshes.set(key,[])
  riderMeshes.get(key)!.push(mesh)
  g.add(mesh)
 }
 return g
}
function makeKart(id:number){
const blue=[0x124ed0,0xf5f8ff,0x82442c,0xff7118][id]
const red=[0xed3048,0x1f46cd,0x16b99a,0x285dc9][id]
const kart=new T.Group(),wheels:T.Group[]=[],rims:T.Group[]=[]
scene.add(kart)
const shadow=shape(kart,new T.CircleGeometry(1.35,24),0x253254,0,.077,0)
shadow.rotation.x=-Math.PI/2;shadow.scale.x=.82
box(kart,ink,0,.3,0,1.45,.23,2.3)
const shell=shape(kart,new RoundedBoxGeometry(1.63,.53,2.42,2,.2),blue,0,.54,0)
shell.material.flatShading=false;shell.material.roughness=.26
shape(kart,new RoundedBoxGeometry(1.63,.24,.22,1,.08),ink,0,.43,1.16)
for(const side of [-1,1]){
 box(kart,stone,side*.123,.81,-.8,.105,.014,.54)
 box(kart,gold,side*.123,.795,-1.108,.105,.02,.105).rotation.x=-.45
 box(kart,ink,side*.44,.32,-1.175,.66,.064,.16)
 box(kart,ink,side*.5,.59,-1.168,.48,.193,.098)
 box(kart,gold,side*.75,.64,-.68,.08,.14,.57)
 const pipe=shape(kart,new T.CylinderGeometry(.124,.124,.3,12),0x7686a9,side*.29,.36,1.22)
 pipe.rotation.x=Math.PI/2
 shape(kart,new T.CircleGeometry(.093,12),ink,side*.29,.36,1.38)
 box(kart,blue,side*.93,.93,1.05,.09,.28,.52).rotation.x=.2
 const light=box(kart,red,side*.57,.615,1.236,.37,.095,.035)
 light.material.emissive.setHex(0xff263d)
 box(kart,0xffedcc,side*.57,.64,1.26,.28,.025,.02)
 box(kart,0xfffccc,side*.5,.61,-1.17,.4,.14,.11)
}
box(kart,gold,0,.41,0,1.64,.09,2.42)
box(kart,ink,0,.81,.28,.95,.73,.56)
box(kart,blue,0,.9,1.03,1.9,.16,.42)
box(kart,gold,0,.96,1.23,1.95,.07,.07)
for(const s of [-1,1]){
 box(kart,red,.55*s,.57,1.2,.38,.14,.07)
 box(kart,ink,.54*s,.8,1,.1,.27,.1)
 box(kart,blue,.77*s,.62,0,.34,.34,.81)
 for(const z of [-.8,.8]){
 const w=new T.Group(),hub=new T.Group()
 w.position.set(s*.9,.37,z);kart.add(w);w.add(hub);wheels.push(w);rims.push(hub)
 for(const [radius,width,c] of [[.37,.39,0x161831],[.24,.42,gold],[.14,.44,blue]])
 shape(hub,new T.CylinderGeometry(radius,radius,width,16),c,0,0,0).rotation.z=Math.PI/2
 box(hub,stone,s*.226,0,0,.02,.36,.055)
 }
 ball(kart,gold,.39*s,1.22,0,.23)
 box(kart,blue,.41*s,1.13,-.25,.23,.24,.58).name='drivingArm'
 ball(kart,stone,.31*s,1.14,-.56,.15).name='drivingArm'
}
const handle=shape(kart,new T.TorusGeometry(.32,.05,6,16),ink,0,1.13,-.57)
const bodyStart=kart.children.length
box(kart,blue,0,1.04,0,.68,.68,.57)
box(kart,red,0,1.22,.49,.84,.68,.16).rotation.x=-.5
box(kart,gold,0,1.23,.61,.2,.2,.04).rotation.z=.78
if(id===0){
ball(kart,0xffbc86,0,1.65,-.08,.46)
ball(kart,gold,0,1.84,.035,.53)
for(let j=-2;j<=2;j++){
 shape(kart,new T.ConeGeometry(.19,.56,5),0xffd338,j*.18,1.58,.38-.05*j*j).rotation.z=Math.PI+j*.24
 shape(kart,new T.ConeGeometry(.24,.54,5),0xffde4b,j*.17,2.13-.05*j*j,.06).rotation.z=-j*.39
}
for(const s of [-1,1])ball(kart,ink,.175*s,1.61,-.48,.055)
}else if(id===1){
 ball(kart,0xe5edff,0,1.77,0,.58)
 box(kart,ink,0,1.73,-.49,.78,.21,.14)
 box(kart,gold,0,1.73,-.58,.09,.5,.09)
 for(let i=-3;i<=3;i++)
 shape(kart,new T.ConeGeometry(.16,.68,5),0x1451ec,0,2.35-i*i*.036,i*.12).rotation.x=.72
 for(const side of [-1,1]){
 box(kart,gold,side*.46,2,0,.14,.65,.15).rotation.z=-side*.65
 ball(kart,0x256bff,side*.45,1.9,-.25,.14)
 }
}else if(id===2){
 ball(kart,0x612e24,0,1.8,0,.53)
 ball(kart,0xffbe91,0,1.64,-.25,.39)
 ball(kart,0x975030,0,2.06,-.26,.38)
 ball(kart,stone,0,2.01,-.52,.22)
 ball(kart,ink,0,2.07,-.69,.09)
 for(let i=-5;i<=5;i++){
 const a=i*.36
 shape(kart,new T.OctahedronGeometry(.18),i%2?0x04d8ca:0xffedd1,Math.sin(a)*.59,1.87+Math.cos(a)*.59,.27).scale.set(1,2.25,1)
 kart.children.at(-1)!.rotation.z=-a
 }
}else{
 ball(kart,0xf99038,0,1.72,0,.57)
 ball(kart,0xfff2da,0,1.52,-.27,.4)
 ball(kart,ink,0,1.61,-.65,.09)
 for(const s of [-1,1]){
 shape(kart,new T.ConeGeometry(.26,.62,4),0xf28532,s*.34,2.13,0).rotation.z=-s*.28
 shape(kart,new T.ConeGeometry(.14,.35,4),0xff93a1,s*.35,2.15,-.135)
 }
 for(let i=0;i<6;i++)ball(kart,i===5?stone:0xf78927,.55+.22*Math.sin(i*.8),.94+.13*i,.74,.15)
}
const upper=kart.children.slice(bodyStart)
const wardrobe=new Map<number,T.Group>()
let costume=id
const gear=new Map<number,T.Group>()
function dress(driver:number){
 if(costume===driver&&gear.has(driver))return
 gear.get(costume)?.removeFromParent()
 costume=driver
 if(!gear.has(driver))gear.set(driver,backPiece(driver))
 kart.add(gear.get(driver)!)
 for(const o of upper)o.visible=driver<4
 for(const g of wardrobe.values())g.visible=false
 if(spriteRiders){
  for(const o of upper)o.visible=false
  gear.get(driver)!.visible=false
  kart.traverse(o=>{if(o.name==='drivingArm')o.visible=false})
  handle.visible=false // the art already holds the wheel; a 3D ring would cover the face
  // 2D karts replace the whole 3D body; only the ground shadow stays
  const flat=kart2d.has(driver)
  kart.children.slice(0,bodyStart).forEach(o=>{if(o.name!=='drivingArm')o.visible=!flat||o===shadow})
  shadow.scale.set(flat?.6:.82,flat?.62:1,1)
  for(const name of ['riderSprite','kartSprite']){
   const old=kart.getObjectByName(name) as T.Group|undefined
   if(old){old.removeFromParent();for(const list of [riderGroups,kartGroups]){const at=list.indexOf(old);if(at>=0)list.splice(at,1)}}
  }
  kart.add(driverArt(driver))
  return
 }
 if(driver<4)return
 if(!wardrobe.has(driver)){
 const g=rider(driver);wardrobe.set(driver,g);kart.add(g)
 }
 wardrobe.get(driver)!.visible=true
}
const jets=new T.Group()
kart.add(jets)
for(const s of [-1,1])shape(jets,new T.ConeGeometry(.19,1.35,7),0x2beaff,.48*s,.49,1.83).rotation.x=Math.PI/2
jets.visible=false
const smile=shape(kart,new T.CircleGeometry(.115,20,Math.PI,Math.PI),0x722339,0,1.61,-.56)
smile.rotation.y=Math.PI
smile.visible=false
let cheering=false
const arms=[-1,1].map(side=>{
 const arm=new T.Group()
 arm.position.set(side*.4,1.23,-.14)
 box(arm,blue,0,.42,0,.225,.85,.24)
 ball(arm,gold,0,.76,0,.17)
 ball(arm,stone,0,.97,0,.225)
 ball(arm,stone,-side*.16,.91,-.08,.105)
 kart.add(arm);arm.visible=false
 return arm
})
function cheer(active:boolean,t:number){
 if(active!==cheering||active){
 cheering=active
 handle.position.y=active?.94:1.13
 smile.visible=active&&costume!==1&&!spriteRiders
 smile.position.set(0,costume===0?1.49:costume===3?1.52:1.61,costume===3?-.69:costume===2?-.65:-.56)
 kart.traverse(o=>{if(o.name==='drivingArm')o.visible=!active&&!spriteRiders})
 arms.forEach((arm,k)=>{
 arm.visible=active&&!spriteRiders
 arm.rotation.z=(k? -1:1)*(.51+.24*Math.sin(t*7.75+k*.45))
 arm.rotation.x=-.19+.14*Math.cos(t*7.75)
 })
 }
}
return {kart,wheels,rims,handle,jets,dress,cheer}
}
export const models=[0,1,2,3].map(makeKart)
if(pixelLook)models.forEach(m=>outline(m.kart))

// Batch stationary parts of each opponent into a single vertex-coloured mesh.
type RivalMesh=T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>
const garage=new Map<number,RivalMesh>()
function opponent(driver:number){
 const saved=garage.get(driver)
 if(saved)return saved
 const source=makeKart(driver%4)
 source.dress(driver)
 source.kart.updateMatrixWorld()
 const pieces:T.BufferGeometry[]=[]
 source.kart.traverseVisible(o=>{
 if(!(o instanceof T.Mesh)||o.userData.sprite)return
 const part=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
 part.applyMatrix4(o.matrixWorld)
 const rgb=new Float32Array(part.attributes.position.count*3)
 for(let i=0;i<rgb.length;i+=3)o.material.color.toArray(rgb,i)
 part.setAttribute('color',new T.BufferAttribute(rgb,3))
 pieces.push(part)
 })
 scene.remove(source.kart)
 const mesh=new T.Mesh(mergeGeometries(pieces),new T.MeshLambertMaterial({vertexColors:true}))
 mesh.userData.driver=driver
 mesh.visible=false;mesh.scale.setScalar(2/3)
 if(spriteRiders)mesh.add(driverArt(driver))
 if(pixelLook&&spriteRiders)outline(mesh)
 scene.add(mesh);garage.set(driver,mesh)
 return mesh
}
export function displayGeometry(driver:number){
 return opponent(driver).geometry
}
export const rivals:RivalMesh[]=[]
// Floating gem above a rival in the same colour as its minimap dot.
const tagGeometry=new T.OctahedronGeometry(.26)
export function tagRival(kart:RivalMesh,color:string,show=true){
 let tag=kart.getObjectByName('tag') as T.Mesh<T.OctahedronGeometry,T.MeshBasicMaterial>|undefined
 if(!tag){
  tag=new T.Mesh(tagGeometry,new T.MeshBasicMaterial({color}))
  tag.name='tag';tag.position.y=3;tag.scale.y=1.5
  kart.add(tag)
 }
 // Cloned rivals share the original's material until given their own.
 if(tag.userData.owner!==kart.uuid){tag.material=new T.MeshBasicMaterial({color});tag.userData.owner=kart.uuid}
 tag.material.color.set(color)
 tag.visible=show
}
// Name plate over a rival's head, drawn once per name and colour.
const plates=new Map<string,T.SpriteMaterial>()
function plate(text:string,color:string){
 const key=text+'|'+color
 let m=plates.get(key)
 if(!m){
  const c=document.createElement('canvas');c.width=512;c.height=112
  const g=c.getContext('2d')!
  g.font='bold 62px sans-serif'
  const w=Math.min(500,g.measureText(text).width+56)
  g.fillStyle='#0b1636d9';g.beginPath();g.roundRect((512-w)/2,8,w,96,40);g.fill()
  g.lineWidth=7;g.strokeStyle=color;g.stroke()
  g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,58,w-36)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  m=new T.SpriteMaterial({map:tex,depthTest:false,transparent:true,sizeAttenuation:false})
  plates.set(key,m)
 }
 return m
}
export function nameRival(kart:RivalMesh,text:string,color:string,show:boolean){
 let s=kart.getObjectByName('plate') as T.Sprite|undefined
 if(!s){s=new T.Sprite();s.name='plate';s.position.y=3.9;s.scale.set(.6,.13,1);s.renderOrder=5;kart.add(s)}
 if(s.userData.key!==text+'|'+color){s.material=plate(text,color);s.userData.key=text+'|'+color}
 s.visible=show&&!!text
}
// Waiting room: build the karts the race will use and push their pictures and shaders to the graphics
// card ahead of time, so the first race does not stutter while 20+ karts load at once.
const warmed=new Set<number>()
export function warmKarts(drivers:number[],renderer:T.WebGLRenderer,cam:T.Camera){
 const fresh=[...new Set(drivers)].filter(d=>d>=0&&!warmed.has(d))
 if(!fresh.length)return
 fresh.forEach(d=>warmed.add(d))
 const karts=fresh.map(d=>{const k=opponent(d);if(!rivals.includes(k))k.visible=false;return k})
 // Colour masks for repainting each kart are needed at the start too
 const masks=fresh.flatMap(d=>kart2d.has(d)?[0,1,2,3,4].map(k=>maskTexture(d,k)):[])
 const upload=()=>{
  const was=karts.map(k=>k.visible)
  karts.forEach(k=>k.visible=true)
  for(const k of karts)k.traverse(o=>{
   const m=(o as T.Mesh).material as T.MeshBasicMaterial|undefined
   if(m?.map?.image)try{renderer.initTexture(m.map)}catch{}
  })
  for(const t of masks)if(t.image)try{renderer.initTexture(t)}catch{}
  try{renderer.compile(scene,cam)}catch{}
  karts.forEach((k,i)=>k.visible=was[i])
 }
 // Pictures arrive over the network; upload what has arrived a few times
 for(const ms of [1500,4000,8000,14000])setTimeout(upload,ms)
}
export function prepareField(driver:number,count:number,ids?:number[]){
 for(const m of rivals)m.visible=false
 rivals.length=0
 for(let j=1;j<=count;j++){
 const base=opponent(ids?.[j-1]??(driver+j*17)%driverColors.length)
 if(!rivals.includes(base))rivals.push(base)
 else{
 const copy=base.clone()
 copy.getObjectByName("awakening")?.removeFromParent()
 copy.traverse(o=>{if(o.name==='riderSprite'&&!riderGroups.includes(o as T.Group))riderGroups.push(o as T.Group);if(o.name==='kartSprite'&&!kartGroups.includes(o as T.Group))kartGroups.push(o as T.Group)})
 copy.material=base.material.clone()
 scene.add(copy);rivals.push(copy)
 }
 }
}

const friends:ReturnType<typeof makeKart>[]=[]
export function celebrate(active:boolean,driver:number,t:number){
 if(active&&!friends.length)friends.push(makeKart(1),makeKart(3))
 const leader=models[driver%4].kart
 friends.forEach((m,i)=>{
 m.kart.visible=active
 if(!active)return
 const side=i?1:-1
 m.dress((driver+1+i)%driverColors.length)
 m.cheer(true,t+.33*side)
 m.kart.position.set(side*1.91,.12*Math.abs(Math.sin(t*7.75+i)),1.15).applyQuaternion(leader.quaternion).add(leader.position)
 m.kart.rotation.copy(leader.rotation);m.kart.rotation.y+=side*.28
 m.kart.scale.setScalar(.76)
 })
}
