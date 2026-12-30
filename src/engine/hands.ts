import {Bone,Matrix4,Quaternion,Vector3} from 'three'

const vec=()=>new Vector3()
function frame(forward:Vector3,thumb:Vector3){
 const z=forward.normalize()
 const x=thumb.cross(z).normalize()
 const y=vec().crossVectors(z,x)
 return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z))
}

// Calibrate against the metacarpals before applying any animation.
export function handRig(bones:Record<string,Bone>,side:string){
 const sign=side==='Left'?1:-1
 const hand=bones[side+'Hand'],forearm=bones[side+'ForeArm']
 const joint=(name:string)=>bones[side+'Hand'+name]
 const finger=joint('Middle1').position.clone().normalize()
 const thumb=joint('Index1').position.clone().sub(joint('Pinky1').position)
 const axes=frame(finger.clone(),thumb)
 const curlAxis=vec().set(0,-sign,0).applyQuaternion(axes)
 const inverse=axes.invert()
 const segments=['Index','Middle','Ring','Pinky'].flatMap((name,i)=>{
  let axis=curlAxis.clone()
  return [1,2,3].map((n,j)=>{
   const bone=joint(name+n)
   const rest=bone.quaternion.clone()
   const bend=axis.clone()
   axis.applyQuaternion(rest.clone().invert())
   return {bone,rest,bend,weight:[.68,1,.52][j]*(.88+.09*i)}
  })
 })
 function curl(amount:number){
  for(const {bone,rest,bend,weight} of segments)
   bone.quaternion.setFromAxisAngle(bend,amount*weight).multiply(rest)
 }
 function align(yaw:number,dribble:boolean){
  const along=hand.getWorldPosition(vec()).sub(forearm.getWorldPosition(vec())).normalize()
  const lateral=vec().set(Math.cos(yaw)*sign,0,-Math.sin(yaw)*sign)
  const front=vec().set(Math.sin(yaw),0,Math.cos(yaw))
  if(dribble){
   along.copy(front).addScaledVector(lateral,.12)
   along.y=-.33
  }else{
   along.lerp(front,.09)
   along.y=Math.min(.19*Math.hypot(along.x,along.z),along.y-.11)
  }
  const up=vec().set(0,1,0)
  // Fade wrist roll as the recovery arm travels behind the torso.
  const roll=.42*Math.max(0,Math.min(1,along.dot(front)*3))
  const target=frame(along,dribble?lateral.negate():up.addScaledVector(lateral,-roll))
  const parent=forearm.getWorldQuaternion(new Quaternion())
  hand.quaternion.copy(parent.invert().multiply(target).multiply(inverse))
  hand.updateMatrixWorld(true)
 }
 function guard(yaw:number){
  const forward=vec().set(Math.sin(yaw),0,Math.cos(yaw))
  const outside=vec().set(Math.cos(yaw)*sign,0,-Math.sin(yaw)*sign)
  const fingers=hand.getWorldPosition(vec()).sub(forearm.getWorldPosition(vec())).normalize()
  fingers.addScaledVector(forward,.14)
  fingers.y-=.17
  const palm=outside.multiplyScalar(-1).addScaledVector(forward,.28)
  const thumb=palm.cross(fingers).multiplyScalar(sign)
  const target=frame(fingers,thumb)
  hand.quaternion.copy(forearm.getWorldQuaternion(new Quaternion()).invert().multiply(target).multiply(inverse))
  hand.updateMatrixWorld(true)
 }
 return {align,curl,guard}
}