import * as T from 'three'
import type {Actor} from './world'
import {clamp,type MatchConfig} from '../core/model'
import {texture} from './court'
import {dress,folds,type Plantel} from './plantel'


const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const q=()=>new T.Quaternion()
const sides=['Left','Right']
const sign=(side:string)=>side==='Left'?1:-1

// En Plantel 06 los ejes locales cambian con cada hueso. Expresar el gesto
// respecto al cuerpo y devolverlo al espacio del padre conserva la torsión.
function bindPose(bones:Record<string,T.Bone>){
 const basis:Record<string,{inv:T.Quaternion,rest:T.Quaternion}>={}
 for(const [name,b] of Object.entries(bones)){
  const parent=b.parent!.getWorldQuaternion(q())
  basis[name]={inv:parent.clone().invert(),rest:parent.multiply(b.quaternion)}
 }
 return (name:string,x=0,y=0,z=0)=>{
  const {inv,rest}=basis[name]
  return q().setFromEuler(new T.Euler(x,y,z,'YXZ')).premultiply(inv).multiply(rest)
 }
}

function stride(bind:ReturnType<typeof bindPose>,name:string,amount:number,crouch:number,spread:number){
 const tracks:T.KeyframeTrack[]=[]
 for(const side of sides){
  for(const part of ['UpLeg','Leg','Foot']){
   const times=[],values:number[]=[]
   for(let i=0;i<=24;i++){
    const phase=i*Math.PI/12+(side==='Right'?Math.PI:0)
    const hip=-crouch-amount*Math.cos(phase)
    const knee=2*crouch+Math.max(0,-Math.sin(phase))*amount*1.34
    const ankle=-hip-knee+.3*amount*Math.sin(phase)
    const pitch=part==='UpLeg'?hip:part==='Leg'?knee:ankle
    const roll=(part==='UpLeg'?1:part==='Foot'?-1:0)*spread*sign(side)
    values.push(...bind(side+part,pitch,0,roll).toArray());times.push(i/24)
   }
   tracks.push(new T.QuaternionKeyframeTrack(side+part+'.quaternion',times,values))
  }
 }
 return new T.AnimationClip(name,1,tracks)
}

// Corrección de dirección en el espacio global sin eliminar la rotación de enlace.
function aim(b:T.Bone,child:T.Bone,target:T.Vector3){
 const pos=b.getWorldPosition(v())
 const from=child.getWorldPosition(v()).sub(pos).normalize()
 const to=target.clone().sub(pos).normalize()
 const parent=b.parent!.getWorldQuaternion(q())
 const swing=q().setFromUnitVectors(from,to)
 b.quaternion.premultiply(parent.clone().invert().multiply(swing).multiply(parent))
 b.updateMatrixWorld(true)
}
function reach(bones:Record<string,T.Bone>,side:string,goal:T.Vector3,yaw:number){
 const upper=bones[side+'Arm'],lower=bones[side+'ForeArm'],palm=bones[side+'Hand']
 const origin=upper.getWorldPosition(v()),wrist=palm.getWorldPosition(v())
 const joint=lower.getWorldPosition(v())
 const a=origin.distanceTo(joint),b=joint.distanceTo(wrist)
 const axis=goal.clone().sub(origin)
 const len=clamp(axis.length()-.084,Math.abs(a-b)+.005,a+b-.002)
 axis.normalize()
 const pole=v(sign(side)*.43,-.95,-.75).applyAxisAngle(v(0,1),yaw)
 pole.addScaledVector(axis,-axis.dot(pole)).normalize()
 const along=(a*a-b*b+len*len)/(2*len)
 const elbow=origin.clone().addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
 const end=origin.clone().addScaledVector(axis,len)
 aim(upper,lower,elbow)
 aim(lower,palm,end)
 aim(palm,bones[side+'HandMiddle1'],goal)
}

export function player(scene:T.Scene,template:Plantel,i:number,cfg:MatchConfig){
 const {model,bones,fabrics,scale}=dress(template,cfg,i)
 const bind=bindPose(bones),cloth=folds(fabrics)
 const root=new T.Group();root.add(model);scene.add(root)
 const mixer=new T.AnimationMixer(model)
 const guard=template.clip.clone()
 guard.tracks=guard.tracks.filter(t=>/^(Left|Right)(UpLeg|Leg|Foot)\.quaternion$/.test(t.name))
 const actions=[guard,stride(bind,'Correr',.55,.18,.015),stride(bind,'Defensa',.09,.35,.19),stride(bind,'Sprint',.74,.19,.01),stride(bind,'Salto',.24,.27,.05),stride(bind,'Carga',.01,.38,.085)].map(clip=>mixer.clipAction(clip))
 let current=-1,last=0,yaw=i<2?1.12:-1.18
 const footShade=texture(64,64,c=>{
  const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#160f12');g.addColorStop(1,'#160f1200')
  c.fillStyle=g;c.fillRect(0,0,64,64)
 })
 const feet=sides.map(()=>{
  const m=new T.Mesh(new T.PlaneGeometry(.43,.56),new T.MeshBasicMaterial({map:footShade,transparent:true,opacity:.72,depthWrite:false}))
  m.rotation.x=-Math.PI/2;scene.add(m);return m
 })
 function turn(name:string,x=0,y=0,z=0){bones[name].quaternion.copy(bind(name,x,y,z))}
 return (a:Actor,time:number,has:boolean,trick:number,charge:number,ball:T.Vector3,owner:number)=>{
  const speed=Math.hypot(a.vx,a.vz),dt=clamp(time-last,0,.12);last=time
  const act=a.pose>0?a.action:'',dunk=act==='volcada'
  const help=!has&&(owner<0?i===1:a.team===(owner>>1))
  const defend=!help&&!has&&a.y<.03&&(!act||act==='robo')
  const next=a.y>.04?4:charge?5:speed>7?3:speed>1.2?1:defend?2:0
  if(current!==next){
   const action=actions[next].reset().play()
   if(current>=0)actions[current].crossFadeTo(action,.13,false)
   current=next
  }
  mixer.update(dt*(speed>1?clamp(speed/3.5,.7,2.75):1))
  const targetYaw=(defend||help&&speed<2)? Math.atan2(ball.x-a.x,ball.z-a.z):a.dir*1.2+clamp(-a.vz*.1,-.5,.5)*a.dir
  yaw+=Math.atan2(Math.sin(targetYaw-yaw),Math.cos(targetYaw-yaw))*Math.min(1,dt*15)
  root.rotation.y=yaw+(act==='cruce'?Math.sin(a.pose/.35*Math.PI)*a.hand*1.02:0)+(dunk&&[3,4].includes(trick)?(1-a.pose/.82)*Math.PI*(trick-2):0)
  root.position.set(a.x,a.y,a.z)
  const lean=(defend?.32:has?.21:.06)+.015*speed+(charge?.11:0)+.014*Math.sin(time*3)
  const phase=actions[next].time*Math.PI*2
  turn('Spine',lean*.48)
  turn('Spine1',lean*.32,Math.sin(phase)*.07)
  turn('Spine2',lean*.2)
  turn('Neck',-lean*.75)
  turn('Head',-clamp((ball.y-1.72)*.21,-.065,.42),a.dir*.1)
  cloth(clamp(lean+(a.y>0?.36:0)+speed*.025,0,1),dt)
  const shooting=['tiro','triple','bandeja'].includes(act)&&a.pose>.465
  const carry=has||shooting||dunk&&a.pose>.41
  const primary=-a.hand*a.dir>0?'Left':'Right'
  for(const side of sides){
   const s=sign(side)
   let swing=-.1+s*Math.cos(phase)*Math.min(.74,speed*.1),out=.29,flex=-.51-speed*.078,wrist=0
   if(help&&speed<2){swing=-.31;out=.33;flex=-1.06}
   if(defend&&speed<3){swing=-.64;out=.95+Math.sin(time*3+s+i)*.17;flex=-.54}
   if(['pase','recibe','robo'].includes(act)){swing=-1.24;out=.21;flex=-.37}
   if(['tiro','triple','bandeja','salto','tapa','celebra'].includes(act)||dunk&&(side===primary||[1,9].includes(trick))){
    swing=dunk&&trick===5?a.pose*6-3:-2.78
    out=act==='celebra'?.68:.16;flex=-.24;wrist=.98
   }
   turn(side+'Arm',swing,0,-s*(Math.PI/2-out))
   turn(side+'ForeArm',flex)
   turn(side+'Hand',wrist)
   for(const finger of ['Index','Middle','Ring','Pinky']){
    const bone=bones[side+'Hand'+finger+'1']
    bone.quaternion.copy(bind(bone.name,0,-s*(carry?.22:.11),0))
   }
  }
  root.updateMatrixWorld(true)
  const ankles=sides.map(side=>{
   const foot=bones[side+'Foot'].getWorldPosition(v()),toe=bones[side+'ToeBase'].getWorldPosition(v())
   return {center:foot.clone().lerp(toe,.5),floor:Math.min(foot.y-.099*scale,toe.y-.008*scale)}
  })
  const offset=a.y-Math.min(...ankles.map(v=>v.floor))
  root.position.y+=offset
  feet.forEach((m,j)=>{
   const {center,floor}=ankles[j]
   m.position.set(center.x,.014,center.z);m.material.opacity=.74*clamp(1-(floor+offset)*3,0,1)
  })
  root.updateMatrixWorld(true)
  if(carry){
   const goal=ball.clone()
   if(!charge&&!dunk&&!shooting)goal.y=Math.max(a.y+.81*scale,ball.y+.105)
   else {goal.y-=.065;goal.x-=a.dir*.07}
   reach(bones,primary,goal.clone().add(v(0,0,(dunk||shooting||charge)?a.hand*.09:0)),root.rotation.y)
   if(charge||shooting||dunk&&[1,9].includes(trick))reach(bones,primary==='Right'?'Left':'Right',goal.clone().add(v(0,0,-a.hand*.09)),root.rotation.y)
  }
 }
}