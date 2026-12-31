import * as T from 'three'
import type {Frame} from './renderer'
import {clamp} from '../core/model'
export type Shot='BroadcastCamera'|'AttackCamera'|'DunkCamera'|'FreeThrowCamera'|'ReplayCamera'|'CelebrationCamera'|'TrainingCamera'
export function broadcast(camera:T.PerspectiveCamera,mode:number,half=false){
 const look=new T.Vector3(),eye=new T.Vector3(),target=new T.Vector3()
 let fresh=true
 return function update(f:Frame,delta:number,replay:boolean,focus=false){
 const p=f.players[0],ball=f.b,portrait=camera.aspect<1
 const control=f.players.find(x=>x.i===f.owner)??p
 const dir=half?1:f.owner<0?Math.sign(ball.vx)||p.dir:control.team?-1:1
 const attack=Math.abs(ball.x)>6.4
 const state:Shot=replay?'ReplayCamera':f.flash>0?'CelebrationCamera':f.slow>0?'DunkCamera':mode===4?'FreeThrowCamera':mode>0&&mode!==10?'TrainingCamera':attack?'AttackCamera':'BroadcastCamera'
 const close=state==='DunkCamera'||state==='CelebrationCamera',lane=mode===1||mode===4
 const aspect=clamp(1.63/camera.aspect,.93,portrait?1.6:1.32)
 const boost=close?1.14:0
 const spread=Math.abs(p.x-ball.x)
 const lateral=focus?(portrait?4.2:4.45):Math.max(portrait?(attack?Math.max(9.7,(14.1-Math.abs(ball.x))/camera.aspect):11.5):lane?10.8:(10.4-boost)*aspect,(spread+2.8)/(portrait?camera.aspect:camera.aspect*.59))
 const inFlight=f.owner===-1&&ball.y>2
 const ahead=dir*(portrait?.65:1.5)
 let x=ball.x*.7+control.x*.3+ahead
 if(attack&&Math.sign(ball.x)===dir)x=ball.x*.56+12.45*dir*.44
 if(inFlight)x=ball.x*.88+p.x*.12
 if(!focus&&spread>4.5)x=(p.x+ball.x)*.5+clamp(x-(p.x+ball.x)*.5,-.45,.45)
 x=clamp(x,-11.62,11.62)
 const z=focus?p.z:clamp(Math.max(p.z-1.4,ball.z*.62+control.z*.38),-5.8,6.4)
 const y=focus?1.01:close?2.02:inFlight?Math.min(3.15,ball.y*.54):1.31
 target.set(focus?p.x:x,y,z)
 eye.set(target.x-(focus?-3.25:attack?1.85:.24)*dir+(replay?1.15:0),focus?1.62:3.73+boost*.45+(portrait?1:0)+Math.max(0,lateral-15)*.23,z+lateral)
 if(half&&!focus){
  const left=Math.min(ball.x,p.x,6.8)
  const center=(left+13.6)*.5
  const width=13.6-left+2.3
  const back=Math.max(11,width/(camera.aspect*(portrait?.95:.58))+Math.max(0,p.z)*.55)
  target.set(center,inFlight?1.95:1.42,z*.48)
  eye.set(center-2.6,5.3+Math.max(0,back-14)*.2,z*.48+back)
 }
 const ease=fresh||delta>=1?1:1-Math.exp(-delta*(close?9:6.8))
 look.lerp(target,ease);camera.position.lerp(eye,ease)
 camera.position.y+=Math.sin(f.elapsed*99)*f.flash*.11
 camera.fov=portrait?53:focus?30:33.5
 camera.updateProjectionMatrix();camera.lookAt(look);camera.updateMatrixWorld()
 fresh=false
 return state
 }
}