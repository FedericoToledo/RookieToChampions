import {neighborhoodCourt} from '../core/model.ts'
import motion from './mixamo.json'
import {handling} from './handling'
import {handRig} from './hands'
import {gesture,releaseTime,kickWeight,rigOptions,library} from './acro'
import {slam,rimGrip,smooth} from './dunk'
import * as T from 'three'
import type {Actor} from './world'
import {clamp,type MatchConfig} from '../core/model'
import {texture} from './court'
import {basket,distance as rimDistance} from './physics'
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
 return (name:string,x=0,y=0,z=0,parentRotation?:T.Quaternion)=>{
  const {inv,rest}=basis[name]
  const rotation=q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
  // El antebrazo se flexiona despu?s de bajar el brazo desde la pose en T.
  if(parentRotation)rotation.premultiply(parentRotation.clone().invert()).multiply(parentRotation)
  return rotation.premultiply(inv).multiply(rest)
 }
}

function stride(bind:ReturnType<typeof bindPose>,name:string,amount:number,crouch:number,spread:number){
 const tracks:T.KeyframeTrack[]=[]
 for(const side of sides){
  for(const part of ['UpLeg','Leg','Foot']){
   const times=[],values:number[]=[]
   for(let i=0;i<=24;i++){
    const phase=i*Math.PI/12+(side==='Right'?Math.PI:0)
    const swing=Math.max(0,-Math.sin(phase))
    const support=Math.max(0,Math.sin(phase))
    const compression=crouch*(1+.23*support-.26*Math.abs(Math.cos(phase)))
    const hip=-compression-amount*(Math.cos(phase)+.19*swing)
    const knee=2*compression+swing*amount*(1.02-.38*Math.cos(phase))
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
function plant(bones:Record<string,T.Bone>,side:string,target:T.Vector3,yaw:number,guard=0){
 const hip=bones[side+'UpLeg'],knee=bones[side+'Leg'],foot=bones[side+'Foot']
 const origin=hip.getWorldPosition(v()),joint=knee.getWorldPosition(v()),end=foot.getWorldPosition(v())
 const rotation=foot.getWorldQuaternion(q())
 const a=origin.distanceTo(joint),b=joint.distanceTo(end)
 const axis=target.clone().sub(origin)
 const d=clamp(axis.length(),Math.abs(a-b)+.001,a+b-.001)
 axis.normalize()
 const pole=v((.12+.27*guard)*sign(side),0,1).applyAxisAngle(v(0,1),yaw)
 pole.addScaledVector(axis,-axis.dot(pole)).normalize()
 const x=(a*a-b*b+d*d)/(2*d)
 aim(hip,knee,origin.clone().addScaledVector(axis,x).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-x*x))))
 aim(knee,foot,origin.addScaledVector(axis,d))
 foot.quaternion.copy(knee.getWorldQuaternion(q()).invert().multiply(rotation))
 foot.updateMatrixWorld(true)
}
function reach(bones:Record<string,T.Bone>,side:string,goal:T.Vector3,yaw:number,exact=false,waiting=false,shot=false){
 const upper=bones[side+'Arm'],lower=bones[side+'ForeArm'],palm=bones[side+'Hand']
 const origin=upper.getWorldPosition(v()),wrist=palm.getWorldPosition(v())
 const joint=lower.getWorldPosition(v())
 const a=origin.distanceTo(joint),b=joint.distanceTo(wrist)
 const axis=goal.clone().sub(origin)
 const palmLength=exact?wrist.distanceTo(bones[side+'HandMiddle1'].getWorldPosition(v())):.084
 const len=clamp(axis.length()-palmLength,Math.abs(a-b)+.005,a+b-.002)
 axis.normalize()
 const pole=(shot?v(sign(side)*.12,-1,.58):v(sign(side)*(waiting?.83:.43),waiting?-.14:-.95,-.75)).applyAxisAngle(v(0,1),yaw)
 pole.addScaledVector(axis,-axis.dot(pole)).normalize()
 const along=(a*a-b*b+len*len)/(2*len)
 const elbow=origin.clone().addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
 const end=origin.clone().addScaledVector(axis,len)
 aim(upper,lower,elbow)
 aim(lower,palm,end)
 aim(palm,bones[side+'HandMiddle1'],goal)
}

// Final two-link solve after retargeting, blending, hand contacts and spins.
function constrainPose(bones:Record<string,T.Bone>,root:T.Group,scale:number){
 const point=(name:string)=>bones[name].getWorldPosition(v())
 const left=point('LeftArm'),right=point('RightArm')
 const center=left.clone().lerp(right,.5)
 const lateral=left.clone().sub(right).normalize()
 const up=center.clone().sub(point('Hips')).normalize()
 const front=lateral.clone().cross(up).normalize()
 up.crossVectors(front,lateral)
 // Rib cage expanded by the arm radius, in torso space.
 function local(p:T.Vector3){
  const r=p.clone().sub(center)
  return v(r.dot(lateral)/(.21*scale),(r.dot(up)+.235*scale)/(.275*scale),r.dot(front)/(.175*scale))
 }
 function intersects(a:T.Vector3,b:T.Vector3){
  const line=b.clone().sub(a)
  return a.clone().addScaledVector(line,clamp(-a.dot(line)/Math.max(1e-9,line.lengthSq()),0,1)).lengthSq()<1.01
 }
 for(const side of sides){
  const s=sign(side)
  const outward=lateral.clone().multiplyScalar(s)
  for(const arm of [false,true]){
   const top=bones[side+(arm?'Arm':'UpLeg')]
   const mid=bones[side+(arm?'ForeArm':'Leg')]
   const tip=bones[side+(arm?'Hand':'Foot')]
   const origin=top.getWorldPosition(v()),joint=mid.getWorldPosition(v()),end=tip.getWorldPosition(v())
   const a=origin.distanceTo(joint),b=joint.distanceTo(end)
   const axis=end.clone().sub(origin).normalize()
   const pole=arm?outward.clone().multiplyScalar(.79).addScaledVector(front,-.84).addScaledVector(up,-.54)
    :v(.15*s,0,1).applyQuaternion(root.quaternion)
   if(!arm){
    // The knee bends forward even when the whole body is upside down.
    const hinge=v(1,0,-s*.15).applyQuaternion(root.quaternion)
    pole.crossVectors(hinge,axis).negate()
   }
   pole.addScaledVector(axis,-axis.dot(pole))
   if(pole.lengthSq()<1e-6)pole.copy(outward).addScaledVector(axis,-outward.dot(axis))
   pole.normalize()
   const bend=joint.clone().sub(origin)
   bend.addScaledVector(axis,-bend.dot(axis))
   const maxFlex=arm?2.52:2.62
   const minD=Math.sqrt(a*a+b*b+2*a*b*Math.cos(maxFlex))
   const d=clamp(origin.distanceTo(end),minD,a+b-.0002)
   const wrong=bend.dot(pole)<0
   if(!arm&&!wrong&&Math.abs(d-origin.distanceTo(end))<.00001)continue
   if(arm&&!wrong&&Math.abs(d-origin.distanceTo(end))<.00001&&
      joint.clone().sub(origin).dot(front)>=-.86*a){
    const midPoint=local(joint)
    if(!intersects(local(origin),midPoint)&&!intersects(midPoint,local(end)))continue
   }
   const orientation=tip.getWorldQuaternion(q())
   const x=(a*a-b*b+d*d)/(2*d)
   const radius=Math.sqrt(Math.max(0,a*a-x*x))
   let elbow=origin.clone().addScaledVector(axis,x).addScaledVector(pole,radius)
   let wrist=origin.clone().addScaledVector(axis,d)
   if(arm){
    const start=local(origin)
    const preferred=outward.clone().multiplyScalar(.79).addScaledVector(front,-.84).addScaledVector(up,-.54)
    // Search the elbow circle before relaxing the hand target. Fall back
    // towards an open arm only if no safe swivel preserves the contact.
    const safe=v().addScaledVector(outward,.81).addScaledVector(front,.38).addScaledVector(up,-.45).normalize()
    const original=axis.clone()
    const normal=bend.normalize()
    outer:for(let step=0;step<=10;step++){
     axis.copy(original).lerp(safe,step/10).normalize()
     wrist=origin.clone().addScaledVector(axis,d)
     const finish=local(wrist)
     if(finish.lengthSq()<1.01)continue
     pole.copy(preferred).addScaledVector(axis,-preferred.dot(axis)).normalize()
     const tangent=axis.clone().cross(pole)
     const startAngle=clamp(Math.atan2(normal.dot(tangent),normal.dot(pole)),-1.44,1.44)
     const base=origin.clone().addScaledVector(axis,x)
     for(let n=0;n<=18;n++){
      const angle=n===0?startAngle:n===1?0:Math.sign(n%2-.5)*Math.floor(n/2)*.17
      elbow=base.clone().addScaledVector(pole,radius*Math.cos(angle)).addScaledVector(tangent,radius*Math.sin(angle))
      if(elbow.clone().sub(origin).dot(front)<-.86*a)continue
      const jointLocal=local(elbow)
      if(!intersects(start,jointLocal)&&!intersects(jointLocal,finish))break outer
     }
    }
   }
   aim(top,mid,elbow)
   aim(mid,tip,wrist)
   tip.quaternion.copy(mid.getWorldQuaternion(q()).invert().multiply(orientation))
   tip.updateMatrixWorld(true)
  }
 }
}

type Joint=keyof typeof motion.run.tracks
const joints=Object.keys(motion.run.tracks) as Joint[]
function sampleStride(clip:typeof motion.run,joint:Joint,phase:number){
 const frame=phase*clip.frames,index=Math.floor(frame)
 const keys=clip.tracks[joint]
 return q().fromArray(keys,index*4).slerp(q().fromArray(keys,((index+1)%clip.frames)*4),frame-index).normalize()
}

export function player(scene:T.Scene,template:Plantel,i:number,cfg:MatchConfig){
 const {model,bones,fabrics,scale}=dress(template,cfg,i)
 const bind=bindPose(bones),cloth=folds(fabrics)
 const hands=Object.fromEntries(sides.map(side=>[side,handRig(bones,side)]))
 const root=new T.Group();root.add(model);scene.add(root)
 const mixer=new T.AnimationMixer(model)
 const guard=template.clip.clone()
 guard.tracks=guard.tracks.filter(t=>/^(Left|Right)(UpLeg|Leg|Foot)\.quaternion$/.test(t.name))
 const actions=[guard,stride(bind,'Trotar',.47,.285,.045),stride(bind,'Defensa',.051,.68,.215),stride(bind,'Sprint',.655,.405,.035),stride(bind,'Salto',.24,.27,.05),stride(bind,'Carga',.01,.38,.085)].map(clip=>mixer.clipAction(clip))
 const locks=sides.map(()=>({point:v(),weight:0,active:false}))
 let pace=0,prevX=0,prevZ=0,pitch=0,bank=0,cycle=0,ready=0,boost=0
 const passive=joints.filter(name=>/Shoulder|ToeBase/.test(name)).map(name=>({bone:bones[name],rest:bones[name].quaternion.clone()}))
 let setDepth=0
 let gaitWeight=0,sideWeight=0
 const hipsRest=bones.Hips.quaternion.clone()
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
  const setting=has&&charge>0
  const jumper=act==='tiro'||act==='triple'
  const normalShot=jumper&&a.delivery<3
  const planted=setting&&speed<.65&&!a.pace
  if(setting)setDepth=planted?smooth(charge/.48):0
  else if(!normalShot)setDepth=0
  const depth=setDepth*(setting?1:1-smooth((.67-a.pose)/.16))
  const goalTeam=neighborhoodCourt(cfg)?0:a.team
  const rim=basket(goalTeam)
  const shotTime=.67-a.pose
  const extension=smooth((shotTime-.055)/.145)
  const handle=setting?null:handling(a)
  const help=!has&&(owner<0?i===1:a.team===(owner>>1))
  const airborne=a.flight>0&&a.load<=0
  const defend=!has&&a.y<.03&&(!act||act==='robo')&&(!help||speed<1.2)
  const idleGuard=defend&&speed<1.2
  const sprint=a.action==='turbo'||speed>7.45
  const response=1-Math.exp(-15*dt)
  ready+=((idleGuard?1:0)-ready)*(current<0?1:response)
  boost+=((sprint?1:0)-boost)*response
  const next=a.y>.04?4:charge?5:sprint?3:speed>=1.2?1:defend?2:0
  if(current!==next){
   const action=actions[next].reset().play()
   if(current>=0)actions[current].crossFadeTo(action,.13,false)
   current=next
  }
  const gait=next===1||next===3
  const distance=airborne?0:speed*dt
  const across=a.vx*Math.cos(yaw)-a.vz*Math.sin(yaw)
  const sliding=defend&&speed<4.8&&Math.abs(across)>speed*.62
  sideWeight+=((sliding?1:0)-sideWeight)*response
  const stepLength=T.MathUtils.lerp(motion.run.stride,motion.sprint.stride,boost)
  const period=T.MathUtils.lerp(stepLength,motion.shuffle.stride,sideWeight)*scale
  cycle=(cycle+distance/period)%1
  mixer.update(dt)
  if(gait){actions[next].time=cycle;mixer.update(0)}
  let targetYaw=yaw
  if(setting||normalShot){
   targetYaw=Math.atan2(rim.x-a.x,-a.z)
  }else if((defend&&speed<4.8) || (help && speed<2)){
   targetYaw=Math.atan2(ball.x-a.x,ball.z-a.z)
  }else if(airborne&&speed>1.5&&(act==='tapa'||act==='salto')){
   targetYaw=Math.atan2(a.vx,a.vz)
  }else if(charge || act){
   targetYaw=a.dir*(dunk?Math.PI/2:1.2)
  }else if(speed>.45){
   targetYaw=Math.atan2(a.vx,a.vz)
  }
  const deltaYaw=Math.atan2(Math.sin(targetYaw-yaw),Math.cos(targetYaw-yaw))
  yaw+=deltaYaw*(1-Math.exp(-15*dt))
  const g=dunk?gesture(trick,releaseTime(trick)+.42-a.pose):null
  root.rotation.set(0,yaw+(handle?.yaw??0)+(!setting&&act==='cruce'?Math.sin(a.pose/.35*Math.PI)*a.hand*1.02:0),0)
  root.position.set(a.x,a.y,a.z)
  const running=a.y<.04 && !charge && !act
  pace+=((running?clamp((speed-.45)/6,0,1):0)-pace)*(1-Math.exp(-12*dt))
  const breath=Math.sin(time*(2.34+.12*i)+i*1.7)
  const shift=Math.sin(time*(1.56+.09*i)+2.2*i)*ready
  const receive=help?ready:0
  // Transfer the weight between planted feet, in the player's local frame.
  const back=.17*ready
  root.position.x+=.037*shift*Math.cos(yaw)-back*Math.sin(yaw)
  root.position.z-=.037*shift*Math.sin(yaw)+back*Math.cos(yaw)
  const phase=cycle*Math.PI*2
  const dx=a.vx-prevX,dz=a.vz-prevZ
  prevX=a.vx;prevZ=a.vz
  const damping=1-Math.exp(-10*dt)
  const rate=1/Math.max(dt,1/120)
  pitch+=(clamp((dx*Math.sin(yaw)+dz*Math.cos(yaw))*rate*.009,-.34,.25)-pitch)*damping
  bank+=(clamp((dz*Math.sin(yaw)-dx*Math.cos(yaw))*rate*.01,-.42,.42)-bank)*damping
  const load=a.load>0?1-a.load/a.loadTime:0
  const crouch=normalShot?.57*(1-smooth(load)):Math.sin(load*Math.PI)
  const flight=airborne?a.elapsed/a.flight:0
  const fold=Math.sin(Math.PI*flight)**2
  const recover=a.landing>0?1-a.landing/a.landingTime:1
  const impact=a.landing>0?a.impact*Math.sin(Math.PI*Math.sqrt(recover)):0
  const lift=airborne?smooth(flight/.24)*(1-smooth((flight-.57)/.43)):0
  const twist=.22*pace*Math.cos(phase+.28)
  bones.Hips.quaternion.copy(bind('Hips',0,twist))
  if(!pace||planted)bones.Hips.quaternion.copy(hipsRest)
  const strideSwing=Math.cos(phase)*pace
  const stance=has?.22:.14
  const posture=stance+(.25-stance)*pace+.48*boost*pace+.95*ready-.15*receive
  const prep=g&&trick>=10?Math.sin(Math.PI*clamp(g.t/.18,0,1)):0
  const lean=setting?.16+.19*depth:normalShot?.16+.19*depth-.22*extension:(handle?(act==='amago'?-.17:.22)*handle.pulse:0)+.24*prep+posture+.34*crouch+.26*impact-.11*lift+(charge?.11:0)+(.022+.018*ready)*breath+pitch*.68+(g?g.lean*g.w:0)
  const style=a.delivery
  const shootingMotion=['tiro','triple','bandeja'].includes(act)
  const fade=shootingMotion&&style<=2&&style>0?-.34*smooth(a.pose/.36):0
  const hook=shootingMotion&&style===3?.33*a.hand*smooth(a.pose/.43):0
  const recoil=fade+a.recoilX*Math.sin(yaw)+a.recoilZ*Math.cos(yaw)
  const fakeLean=act==='lateral'?Math.sin((1-a.pose/.42)*2*Math.PI)*.34*a.dir*a.fakeSide:0
  const lateral=hook+fakeLean+a.recoilZ*Math.sin(yaw)-a.recoilX*Math.cos(yaw)
  turn('Spine',lean*(.48+.20*ready)+recoil*.7,-twist,bank*.6+lateral*.7-.046*shift)
  turn('Spine1',lean*(.32-.1*ready)+recoil*.3,-.11*strideSwing,bank*.4+lateral*.3)
  turn('Spine2',lean*(.2-.1*ready),-.09*strideSwing,.025*breath)
  // Share the gaze correction across both cervical joints in a low stance.
  const gaze=clamp((ball.y-1.72)*.21,-.065,.42)
  turn('Neck',-lean*(.75-.39*ready),.15*strideSwing,-bank*.65)
  turn('Head',-.41*lean*ready-gaze*(1-.64*ready),a.dir*.1*(1-ready))
  cloth(clamp(lean+(a.y>0?.36:0)+speed*.025,0,1),dt)
  const shooting=['tiro','triple','bandeja'].includes(act)&&a.pose>.465
  const passing=act==='pase'&&a.pose>=.25-1e-6&&ball.distanceTo(root.position)<2.7
  const carry=has||passing||shooting||dunk&&a.pose>=.42-1e-6
  const hand=handle?handle.hand:act==='cruce'&&a.pose>.175?-a.hand:g&&(((trick===17||trick===6)&&g.u<.5)||(((trick===20||trick===2)||trick===3)&&g.u>.5))?-a.hand:a.hand
  const primary=-hand*a.dir>0?'Left':'Right'
  for(const side of sides){
   const s=sign(side)
   if(g&&g.w>0){
    const k=g.w,flex=g.tuck*k+.54*prep
    const scissor=g.split*k*s*a.hand*a.dir
    turn(side+'UpLeg',-.23-flex+scissor,0,s*g.spread*k)
    turn(side+'Leg',.46+flex*.98+.44*prep+Math.max(0,-scissor)*.47)
    turn(side+'Foot',-.23+.45*k-.44*prep)
   }else if((setting||normalShot&&a.load>0)&&!airborne){
    const bend=.35*depth+(setting?.51:.51*(1-smooth(load))+.06*smooth(load))
    turn(side+'UpLeg',-bend,0,s*.11)
    turn(side+'Leg',2*bend)
    turn(side+'Foot',-bend)
   }else if(a.load>0||airborne||a.landing>0){
    const leg=side+'UpLeg'
    const lead=s*a.lead
    const drive=a.carry*fold
    const bend=.12+.68*crouch+.57*impact+.19*fold
    const hip=-bend-(lead>0?.82:-.57)*drive
    const knee=2*bend+(lead>0?.23:1.04)*drive
    const amount=a.load>0?smooth(load/.32):airborne?1:1-smooth((recover-.38)/.62)
    for(const [key,x,z] of [[leg,hip,s*(.11+.09*crouch)],[side+'Leg',knee,0],[side+'Foot',-hip-knee+.53*fold,0]] as const)
     bones[key].quaternion.slerp(bind(key,x,0,z),amount)
   }
   if(!planted&&ready>.001&&!g&&!airborne&&!a.load&&!a.landing){
    const bend=.87-.16*receive+.022*breath+s*.025*shift
    bones[side+'UpLeg'].quaternion.slerp(bind(side+'UpLeg',-bend-.31,s*.21,s*.22),ready)
    bones[side+'Leg'].quaternion.slerp(bind(side+'Leg',2*bend),ready)
    // Undo the complete hip and shin rotation before turning the toes out.
    const leg=q().setFromEuler(new T.Euler(-bend-.31,s*.21,s*.22,'YXZ'))
      .multiply(q().setFromAxisAngle(v(1,0,0),2*bend))
    const level=new T.Euler().setFromQuaternion(leg.invert().multiply(q().setFromAxisAngle(v(0,1,0),s*.19)),'YXZ')
    bones[side+'Foot'].quaternion.slerp(bind(side+'Foot',level.x,level.y,level.z),ready)
   }
   const pump=s*strideSwing
   let swing=.04+.08*breath+.59*pump
   let out=.14+.045*s*breath+.08*pace
   let flex=-.51-.85*pace+.18*pump,wrist=.09
   if(help&&speed<2){swing=-.19;out=.25;flex=-1.12}
   if(defend){
    swing=-.55+.24*pump-.18*ready+.09*Math.sin(time*3.4+s)
    out=.82-.49*pace+.12*Math.sin(time*3+s+i)
    flex=-.68-.48*pace
    // Open the elbows and show the hands as a passing target on offense.
    swing+=ready*(1.02+.055*s*breath)-.39*receive
    out+=.16*ready-.27*receive
    flex-=.25*ready+.33*receive+.065*s*shift
    wrist=.16*ready
   }
   if(has && side!==primary && !act){
    swing=-.27+.34*pump;out=.51;flex=-.86+.16*pump
   }
   if(['pase','recibe','robo'].includes(act)){swing=-1.24;out=.21;flex=-.37}
   if(['tiro','triple','bandeja','celebra'].includes(act)||dunk&&(side===primary||g?.two)){
    swing=dunk&&trick===5?a.pose*6-3:-2.78
    out=act==='celebra'?.68:.16;flex=-.24;wrist=.98
   }
   if((act==='tapa'||act==='salto'||airborne&&!shootingMotion&&act!=='pase')&&!g){
    const reachWeight=act==='salto'||side===primary?1:.74-.36*a.carry
    const raise=a.load>0?smooth((load-.62)/.38)*.42:airborne?(.42+.58*smooth(flight/.24))*(1-smooth((flight-.57)/.43)):0
    swing=-.38+.96*crouch-2.46*raise*reachWeight
    out=.52-.31*raise*reachWeight+.18*fold
    flex=-.76+.58*raise*reachWeight
    wrist=.06
   }
   if(a.landing>0&&!shootingMotion){out+=.52*impact;swing+=.42*impact}
   if(shootingMotion&&style>=3){
    if(side!==primary){swing=-.48;out=1.03;flex=-.57}
    else if(style===3)out=.56
    else if(style===6)swing=-3.46
   }
   if(g&&side!==primary&&!g.two){
    // Counterbalance: open on ascent, sweep back, fold on landing.
    const rise=smooth(g.t/.42),finish=smooth((g.t-.62)/.38)
    const follow=smooth((.42-a.pose)/.38)
    const wide=[0,4,5,11,13,16,19,22,29].includes(trick)
    const trail=[3,10,12,14,21,24,27].includes(trick)
    const sweep=(.3+.75*rise+.23*finish)*(1-follow)
    swing=.32+sweep*(trail?1.08:.62)-.8*follow
    out=.38+(wide?.94:.4)*rise*(1-follow)+.24*g.w*g.open
    flex=-.86+.62*rise-(trail?.1:.47)*finish-.28*follow
    wrist=.12+.26*finish
   }
   if(act==='rechazo'){out=1.15;swing=-.58;flex=-.32}
   if(act==='robo'){
    const thrust=Math.sin(Math.PI*clamp(a.pose/.24,0,1))
    swing=side===primary?-1.56*thrust:.5*thrust
    flex=-.95+.8*thrust;out=.36
   }
   if(act==='pase'){
    const drive=smooth((.35-a.pose)/.16)
    swing=-.77-.64*drive;flex=-1.34+1.22*drive;wrist=.5*drive
    if(style===1)swing+=.67*drive
    if(style===2){swing=-2.96+1.18*drive;flex=-.7*(1-drive)}
    if(style===5)swing-=.54
    if(style===3||style===4){
     if(side!==primary){swing=.25;out=.75;flex=-.46}
     else if(style===4){swing=1.03-1.28*drive;out=.56;flex=-1.4+.57*drive}
    }
   }
   if(shooting===false&&['tiro','triple','bandeja'].includes(act)){
    const finish=smooth(a.pose/.46)
    swing=-.54-2.24*finish;wrist=.05+1.18*finish
   }
   if(normalShot&&!shooting){
    const follow=smooth(a.pose/.32)
    swing=-.48-(side===primary?2.22:1.87)*follow
    flex=-.38+follow*(side===primary?.32:.16)
    wrist=side===primary?.1+1.06*follow:.12
    out=side===primary?.1:.27
   }
   const roll=-s*(Math.PI/2-out)
   const upper=q().setFromEuler(new T.Euler(swing,0,roll,'YXZ'))
   turn(side+'Arm',swing,0,roll)
   bones[side+'ForeArm'].quaternion.copy(bind(side+'ForeArm',flex,0,0,upper))
   bones[side+'Hand'].quaternion.copy(bind(side+'Hand',wrist,0,0,upper))
   const pumping=!act&&!charge&&(!has||side!==primary)
   hands[side].curl(pumping&&!defend?.28+.49*pace:carry?.19:.14-.1*ready)
  }
  // Sample the supplied clips in place. Game physics owns displacement,
  // dribbling owns the ball hand and special moves take priority.
  for(const {bone,rest} of passive)bone.quaternion.copy(rest)
  const locomotion=gait&&running&&!a.load&&!a.landing&&!a.flight
  gaitWeight=act||charge||a.y>0||a.load||a.landing?0:
   gaitWeight+((locomotion?1:0)-gaitWeight)*(1-Math.exp(-23*dt))
  if(gaitWeight>.001){
   for(const joint of joints){
    const key=sampleStride(motion.run,joint,cycle)
    if(boost>.001)key.slerp(sampleStride(motion.sprint,joint,cycle),boost)
    if(sideWeight>.001)key.slerp(sampleStride(motion.shuffle,joint,across>0?(1-cycle)%1:cycle),sideWeight)
    const arm=joint.startsWith(primary)&&/Arm|Shoulder|Hand/.test(joint)
    const weight=has&&arm?.22:joint==='Head'||joint==='Neck'?.77:1
    bones[joint].quaternion.slerp(key,weight*gaitWeight)
    const drive=boost*gaitWeight
    if(joint==='Spine')bones[joint].rotateX(.23*drive)
    if(joint==='Neck')bones[joint].rotateX(-.16*drive)
    if(/^(Left|Right)Arm$/.test(joint)&&!(has&&arm)){
     const opposite=sampleStride(motion.sprint,joint,(cycle+.5)%1)
     bones[joint].quaternion.multiply(opposite.invert().multiply(key).slerp(q(),1-.24*drive))
    }
   }
  }
  root.updateMatrixWorld(true)
  const ankles=sides.map(side=>{
   const foot=bones[side+'Foot'].getWorldPosition(v()),toe=bones[side+'ToeBase'].getWorldPosition(v())
   return {center:foot.clone().lerp(toe,.5),floor:Math.min(foot.y-.099*scale,toe.y-.008*scale)}
  })
  // Keep the pelvis on its ballistic arc when the knees tuck.
  const floor=Math.min(...ankles.map(v=>v.floor))
  // Scale only the displayed vertical displacement. The simulation owns release and flight.
  const hop=normalShot?.22+.65*clamp(rimDistance(a,rim)/9,0,1):1
  const offset=Math.max(-floor,(a.y-floor)*(1-fold)-a.y*(1-hop))
  root.position.y+=offset
  feet.forEach((m,j)=>{
   const {center,floor}=ankles[j]
   m.position.set(center.x,.014,center.z);m.material.opacity=.74*clamp(1-(floor+offset)*3,0,1)
  })
  root.updateMatrixWorld(true)
  sides.forEach((side,j)=>{
   const lock=locks[j],foot=bones[side+'Foot'],toe=bones[side+'ToeBase']
   const point=toe.getWorldPosition(v())
   const grounded=!planted&&!(normalShot&&setDepth>0)&&rigOptions.feet&&rigOptions.ik&&a.y===0&&a.vy===0&&dt<.1
   const support=grounded&&ankles[j].floor+offset<.046&&(!gait||ankles[j].floor<=floor+.015)
   if(!grounded){lock.active=false;lock.weight=0;return}
   if(support&&!lock.active){lock.point.copy(point);lock.point.y=.008*scale}
   lock.active=support
   lock.weight=support?1:Math.max(0,lock.weight-dt*14)
   if(!lock.weight)return
   const delta=lock.point.clone().sub(point)
   if(delta.length()>.56){lock.weight=0;lock.active=false;return}
   const target=foot.getWorldPosition(v()).addScaledVector(delta,lock.weight)
   target.y=Math.max(.099*scale,target.y)
   plant(bones,side,target,yaw,ready)
  })
  if(g){
   const pivot=v(0,1,0)
   const shift=pivot.clone().sub(pivot.clone().applyQuaternion(g.rotation)).applyQuaternion(root.quaternion)
   root.position.add(shift)
   root.quaternion.multiply(g.rotation)
   root.updateMatrixWorld(true)
  }
  if(!act&&!charge||act==='cruce'||handle){
   for(const side of sides)if(!has||side!==primary)hands[side].align(yaw+(handle?.yaw??0),false)
  }
  if(!rigOptions.ik){constrainPose(bones,root,scale);return}
  if(ready>.001&&!has&&!act&&!airborne&&!a.load&&!a.landing){
   for(const side of sides){
    const s=sign(side)
    const chain=['Arm','ForeArm','Hand'].map(part=>bones[side+part])
    const rest=chain.map(b=>b.quaternion.clone())
    const pulse=Math.sin(time*3.15+i+s)
    const goal=v(s*(.255-.185*receive+.035*pulse),-.47+.28*receive+.032*breath,
                 .27+.21*receive+.035*pulse).applyQuaternion(root.quaternion)
    goal.add(chain[0].getWorldPosition(v()))
    reach(bones,side,goal,yaw,true,true)
    hands[side].guard(yaw)
    chain.forEach((b,j)=>b.quaternion.slerp(rest[j],1-ready))
    chain[0].updateMatrixWorld(true)
   }
  }
  if(!has&&(act==='robo'||lift>.12&&['tapa','salto'].includes(act))){
   for(const side of sides){
    if(act==='robo'&&side!==primary)continue
    const shoulder=bones[side+'Arm'].getWorldPosition(v())
    const distance=shoulder.distanceTo(ball)
    if(distance>1.22)continue
    const target=shoulder.sub(ball).normalize().multiplyScalar(.13).add(ball)
    const chain=['Arm','ForeArm','Hand'].map(part=>bones[side+part])
    const before=chain.map(b=>b.quaternion.clone())
    reach(bones,side,target,yaw,true)
    chain.forEach((b,j)=>b.quaternion.slerp(before[j],1-(act==="robo"?1:lift)*(1-smooth((distance-.76)/.46))))
    chain[0].updateMatrixWorld(true)
   }
  }
  if(g&&trick===27&&kickWeight(g.t)>0){
   const toe=bones.RightToeBase.getWorldPosition(v()),foot=bones.RightFoot.getWorldPosition(v())
   const target=v(a.dir*13.15,3.22,a.dir*.96)
   plant(bones,'Right',foot.add(target.sub(toe).multiplyScalar(kickWeight(g.t))),yaw)
  }
  const afterRelease=.42-a.pose
  const hold=library[trick-10]?.grip??.16
  if(dunk&&afterRelease>1e-6&&afterRelease<hold+.1&&hold>0&&(g?.two||[11,12,16,18,25].includes(trick))){
   const blend=smooth(afterRelease/.1)
   for(const side of sides){
    if(!g?.two&&side!==primary)continue
    const socket=rimGrip(goalTeam,(trick===20||trick===2)?(side==='Left'?'Right':'Left'):side)
    const goal=v(a.x+a.dir*slam.reach,slam.lift+1.92,socket.z*.71)
    goal.add(v(-a.dir*.07,-.065,0)).lerp(v(socket.x,socket.y,socket.z),blend)
    const chain=['Arm','ForeArm','Hand'].map(part=>bones[side+part])
    const rest=chain.map(b=>b.quaternion.clone())
    reach(bones,side,goal,yaw,true)
    const release=smooth((afterRelease-hold)/.1)
    chain.forEach((b,j)=>b.quaternion.slerp(rest[j],release))
    chain[0].updateMatrixWorld(true)
   }
  }
  if(normalShot&&!shooting){
   constrainPose(bones,root,scale)
   const forward=v(0,0,1).applyQuaternion(root.quaternion)
   for(const side of sides){
    const arm=bones[side+'Arm']
    const goal=arm.getWorldPosition(v()).addScaledVector(forward,.44*scale)
    goal.y+=(side===primary?.64:.46)*scale
    const chain=[arm,bones[side+'ForeArm'],bones[side+'Hand']]
    const rest=chain.map(b=>b.quaternion.clone())
    reach(bones,side,goal,yaw,true,false,true)
    chain.forEach((b,i)=>b.quaternion.slerp(rest[i],1-smooth(a.pose/.36)))
    arm.updateMatrixWorld(true)
   }
   return
  }
  if(setting||normalShot&&shooting){
   // Set above the chest, raise to the brow, then meet the simulated release point.
   const lift=act==='lateral'?1-.84*Math.sin(Math.PI*a.pose/.42):setting?smooth(charge/.28):1
   const drive=setting?0:extension
   const forward=v(0,0,1).applyQuaternion(root.quaternion)
   const across=v(1,0,0).applyQuaternion(root.quaternion)
   const setPoint=bones.LeftArm.getWorldPosition(v()).lerp(bones.RightArm.getWorldPosition(v()),.5)
   setPoint.addScaledVector(forward,(.39-.075*lift)*scale)
   setPoint.addScaledVector(across,sign(primary)*.065*scale)
   setPoint.y+=(.055+.205*lift)*scale
   ball.lerp(setPoint,1-drive)
   const under=ball.clone().addScaledVector(forward,-.06)
   under.y-=.113
   const guide=primary==='Left'?'Right':'Left'
   const sideContact=ball.clone().addScaledVector(across,sign(guide)*.127)
   sideContact.y-=.021
   constrainPose(bones,root,scale)
   reach(bones,primary,under,yaw,true,false,true)
   reach(bones,guide,sideContact,yaw,true,false,true)
   return
  }
  if(carry&&!(g&&trick===28&&g.t<.23)&&!(trick===26&&g&&g.t>.08&&g.t<.56)){
   if(g||passing||handle?.raised||shooting||charge||has&&act==='salto'){
    const aimBall=(side:string)=>{
     const lateral=v(sign(side),0,0).applyQuaternion(root.quaternion)
     const toward=bones[side+'Arm'].getWorldPosition(v()).sub(ball).normalize()
     const contact=toward.multiplyScalar(.55).add(lateral).normalize().multiplyScalar(.13).add(ball)
     reach(bones,side,contact,yaw,true)
    }
    aimBall(primary)
    if(g?(g.two||(trick===17||trick===6)&&Math.abs(g.u-.5)<.1):passing?style!==3&&style!==4:!shooting||style<3)aimBall(primary==='Left'?'Right':'Left')
    constrainPose(bones,root,scale)
    if(g){
     const grip=bones[primary+'HandMiddle1'].getWorldPosition(v())
     const gap=ball.clone().sub(grip)
     if(gap.length()>.13)ball.copy(grip).add(gap.setLength(.13))
    }
    return
   }
   const goal=ball.clone()
   const facing=yaw+(handle?.yaw??0)
   goal.y=Math.max(a.y+.81*scale,ball.y+.125)
   goal.x-=Math.sin(facing)*.055
   goal.z-=Math.cos(facing)*.055
   reach(bones,primary,goal,facing)
   hands[primary].align(facing,true)
  }
  constrainPose(bones,root,scale)
 }
}