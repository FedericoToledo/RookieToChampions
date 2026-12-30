import type {Actor} from './world.ts'
import type {Ball} from './physics.ts'
import {smooth} from './dunk.ts'

export const handles=[
 {key:'1',action:'doble',name:'Doble cruce',duration:.62},
 {key:'2',action:'pausa',name:'Hesitation',duration:.46},
 {key:'3',action:'media',name:'Giro 180',duration:.55},
 {key:'4',action:'vuelta',name:'Giro 360',duration:.69},
 {key:'5',action:'paso',name:'Stepback',duration:.38},
 {key:'6',action:'amago',name:'Finta de tiro',duration:.48},
 {key:'7',action:'enganche',name:'Finta de pase',duration:.42},
 {key:'8',action:'escudo',name:'Proteccion',duration:.65}
]
export function handling(p:Actor){
 const move=p.pose>0&&handles.find(m=>m.action===p.action)
 if(!move)return null
 const t=smooth(1-p.pose/move.duration)
 const pulse=Math.sin(Math.PI*t)
 const spin=p.action==='vuelta'?t*2*Math.PI:p.action==='media'?pulse*Math.PI:0
 const yaw=spin*p.hand
 const raised=p.action==='amago'||p.action==='enganche'
 const hand=p.action==='doble'&&t>.25&&t<.75?-p.hand:p.hand
 return {t,pulse,yaw,raised,hand}
}
export function handleBall(p:Actor,b:Ball){
 const h=handling(p)
 if(!h)return
 const {t,pulse:k,yaw}=h
 const blend=Math.min(1,k*4)
 let front=.36,side=.45*p.hand,height=1.04
 switch(p.action){
  case 'doble':
   side*=Math.cos(2*Math.PI*t)
   height=.13+.91*Math.cos(2*Math.PI*t)**2
   front+=.23*k
   break
  case 'pausa':height=1.25;front-=.17*k;break
  case 'escudo':side+=p.hand*.25*k;front-=.46*k;height=.76;break
  case 'amago':height+=.83*k;side*=1-k;break
  case 'enganche':height+=.36*k;front+=.31*k;side*=1-k;break
  case 'paso':height-=.32*k;side*=1-k;break
  default:height+=.11*k;side*=1-.42*k
 }
 b.x+=(p.x+p.dir*front*Math.cos(yaw)+side*Math.sin(yaw)-b.x)*blend
 b.z+=(p.z+side*Math.cos(yaw)-p.dir*front*Math.sin(yaw)-b.z)*blend
 b.y+=(p.y+height-b.y)*blend
}
export function startHandle(p:Actor,index:number){
 const move=handles[index]
 p.action=move.action;p.pose=move.duration;p.cool=move.duration
 if(move.action==='paso'){p.vx=-p.dir*6;p.vz*=.3}
}
