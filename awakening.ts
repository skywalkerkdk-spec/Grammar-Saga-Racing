import * as T from 'three'

// One silhouette and palette per driver in garage order. The orbit stays outside
// the rider sprite so the kart remains readable while the power is active.
const forms=[
 'blade','shield','leaf','crown','shield','halo','wing','blade','star','crown','blade',
 'spike','halo','shield','spike','star','wing','blade','leaf','leaf','spike','wing',
 'halo','star','blade','crown','wing','orb','wing','orb','star','wing','orb','crown',
 'shield','spike','spike','leaf','orb','shield','halo','spike','star','wing'
]
const colors=[
 0xffb335,0x55ccff,0x4effcb,0xff8a27,0x458aff,0xffeb9a,0xe9489b,0x91dbff,0xdc78ff,0xffce38,0xee493b,
 0xed7042,0xfff3b8,0x567cff,0x91a2ff,0xf7bcff,0xffdb6a,0xff6058,0xff504e,0x56ff91,0xff9c41,0xc5faff,
 0x59ebff,0xff9bb5,0xff6c30,0xefa969,0xc08dff,0xbaff36,0xff431e,0xffba3d,0xffdf45,0xff92e8,0x26dd93,
 0xff9ba8,0x55dc88,0x6cfafa,0xa76dff,0xff8c30,0xfa68dd,0xbffaff,0xa091ff,0xe5b84e,0xf578ff,0xffac17
]
const shapes={
 blade:new T.OctahedronGeometry(1),orb:new T.IcosahedronGeometry(1,1),
 shield:new T.CylinderGeometry(1,1,.27,6),spike:new T.ConeGeometry(1,2,5),
 star:new T.OctahedronGeometry(1),leaf:new T.OctahedronGeometry(1),
 wing:new T.OctahedronGeometry(1),crown:new T.ConeGeometry(1,2,4),
 halo:new T.TorusGeometry(.9,.12,4,20)
}
const ring=new T.TorusGeometry(1,.035,5,36)
const spark=new T.OctahedronGeometry(1)
function rig(){
 const group=new T.Group()
 group.name="awakening"
 const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false})
 const circle=new T.Mesh(ring,material)
 circle.rotation.x=Math.PI/2
 group.add(circle)
 const pieces=Array.from({length:8},()=>{
  const m=new T.Mesh(spark,material)
  group.add(m)
  return m
 })
 return {group,material,circle,pieces}
}
const rigs=new WeakMap<T.Object3D,ReturnType<typeof rig>>()
export function awaken(kart:T.Object3D,id:number,flash:number,time:number,boost=false,victory=false){
 let fx=rigs.get(kart)
 kart.userData.powerPaint=flash?([7,10,20][id%3]):0
 if(!flash&&!boost&&!victory){
  if(fx)fx.group.visible=false
  return
 }
 if(!fx){
  fx=rig();rigs.set(kart,fx);kart.add(fx.group)
 }
 const {group,material,circle,pieces}=fx
 const form=selectForm(id,victory)
 const t=flash?1-flash/75:time
 const power=!!flash||victory
 const pulse=victory?1:Math.sin(Math.PI*t)
 group.visible=true
 material.color.set(victory?0xffd845:colors[id])
 material.opacity=power?.9*Math.min(1,pulse*4):.85
 circle.visible=power
 circle.position.y=.14
 circle.scale.setScalar(1.2+.66*pulse)
 for(let i=0;i<8;i++){
  const m=pieces[i],side=i%2?1:-1,j=i>>1
  const angle=t*4+i*Math.PI/4
  m.geometry=power?shapes[form]:spark
  m.rotation.set(0,0,0)
  if(!power){
   const z=(time*4+j*.25)%1
   m.position.set(.47*side,.4+.13*Math.sin(time*21+i),.4+z*1.9)
   m.scale.set(.11,.13,.54).multiplyScalar(1-z)
  }else if(form==='wing'||form==='blade'||form==='leaf'){
   const spread=1.05+pulse*(.6+j*.24)
   m.position.set(side*spread,1.1+j*.32+.18*Math.sin(9*t+j),-.16)
   m.scale.set(form==='blade'?.105:.24,.55+pulse*.5,.13)
   m.rotation.z=-side*(1.5-j*.27+.15*Math.cos(13*t))
  }else{
   const radius=form==='crown'?.9:1.56
   const y=form==='crown'?2.6:form==='spike'?.58:1+.64*Math.sin(2*angle)
   m.position.set(radius*Math.cos(angle),y,radius*Math.sin(angle)*.55-.28)
   m.scale.set(.18,form==='spike'?.65:form==='orb'?.18:.31,.18)
   if(form==='shield')m.rotation.x=Math.PI/2
   if(form==='star')m.rotation.z=t*9
   if(form==='halo')m.scale.setScalar(.24)
  }
 }
}
function selectForm(id:number,victory:boolean){
 return (victory?'crown':forms[id]) as keyof typeof shapes
}
