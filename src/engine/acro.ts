import {Euler,Quaternion,Vector3} from 'three'
import {slam,smooth,approach,carry} from './dunk.ts'
import {basket,beyondArc,GRAVITY,STEP,type Point} from './physics.ts'

function move(name:string,seconds:number,height:number,flip=0,spin=0,roll=0,two=false){
 return {id:'dunk_'+name,name:name.replaceAll('_',' ').toUpperCase(),seconds:Math.round((seconds-.45)*.8*60)/60+.45,height,flip,spin,roll,two,hang:.55,weight:1,timing:{takeoff:.09,begin:name==='alleyoop_frontflip'?.28:.12,apex:.57,end:.81,approach:.82,ik:.86},grip:.16,impact:1,angular:1}
}
export const library=[
 move('power_slam',1,1.65,0,0,0,true),move('air_glide',1.3,2.1),move('tomahawk',1.2,1.95),
 move('tornado_360',1.2,2,0,1),move('frontflip',1.6,2.65,1,0,0,true),move('backflip',1.8,2.85,-1),
 move('windmill',1.2,2.1),move('between_legs',1.4,2.3),move('helicopter_720',1.9,2.55,0,2),
 move('corkscrew',1.8,2.7,1,1),move('reverse',1.3,2,0,.5,0,true),
 move('double_frontflip',2.2,3.2,2,0,0,true),move('double_backflip',2.3,3.3,-2,0,0,true),
 move('superman',1.7,2.45),move('sideflip',1.6,2.5,0,0,1),move('tornado_1080',2.6,3.4,0,3),
 move('backboard_rebound',1.8,2.25),move('backboard_wallkick',2,2.3),
 move('alleyoop_frontflip',2,2.85,1,0,0,true),move('ultimate_arcade',2.8,3.55,1,2,0,true)
]
// Same order as the lab. Skip legacy prizes 7..9, which are not selectable.
export const dunkOrder=[0,1,2,3,4,5,6,...library.map((_,i)=>10+i)]
export function distanceDunk(p:Point,team:number){
 if(beyondArc(p,team))return 29
 const basketX=basket(team).x
 const depth=(basketX-p.x)*(team?-1:1)
 const distance=Math.hypot(depth,p.z)
 const line=depth<1.43?Math.hypot(depth,6.6):6.75
 const band=Math.max(0,Math.floor((distance-1)*25/(line-1))+1)
 return dunkOrder[Math.min(25,band)]
}
// The world advances position before gravity: drop = g * dt^2 * n * (n-1)/2.
export const dropTime=STEP*Math.ceil(.5+Math.sqrt(.25+2*slam.lift/(GRAVITY*STEP**2)))
export const releaseTime=(id:number)=>library[id-10]?Math.round((library[id-10].seconds-dropTime)*60)/60:slam.release
export function gesture(id:number,time:number){
 const m=library[id-10],t=Math.max(0,Math.min(1,time/releaseTime(id)))
 const begin=m?.timing.begin??.12
 const u=smooth((t-begin)*(m?.angular??1)/((m?.timing.end??.81)-begin))
 const w=smooth(t/.27)*smooth((1-t)/.21)
 const angle=2*Math.PI*u
 const flip=(m?.flip??0)*angle+(id===23?1.38*w:0)
 const spin=(m?.spin??(id===4?1:id===3||id===2?.5:0))*angle*((id===20||id===3||id===2)?1-smooth((time-releaseTime(id)-.15)/.26):1)
 const roll=(m?.roll??0)*angle
 const rotation=new Quaternion().setFromEuler(new Euler(flip,spin,roll,'YXZ'))
 let tuck=.25,split=0,spread=.12,lean=0,open=.6
 switch(id){
 case 10:tuck=.46;lean=-.42;break
 case 11:split=1.04;open=1.5;lean=.13;break
 case 12:tuck=.04;lean=-.57;split=.24;break
 case 13:tuck=.85;open=1.6*u;break
 case 14:case 28:tuck=1.22;lean=.44;break
 case 15:tuck=1.32*Math.sin(Math.PI*u);lean=-.4+.65*tuck;break
 case 5:case 16:lean=.32*Math.sin(angle);split=.45;open=1.23;break
 case 6:case 17:split=1.12;spread=.42;tuck=.46;break
 case 18:case 25:{
  const fan=smooth((u-.36)*9)*(id===25?smooth((.78-u)*10):1)
  tuck=1.08-.93*fan;spread=.12+.78*fan;open=.23+1.37*fan;break
 }
 case 19:split=.55;tuck=.74;lean=.27;break
 case 2:case 20:lean=-.35;split=-.7;break
 case 21:tuck=1.28*smooth((.94-u)*6);lean=.48*tuck;break
 case 22:tuck=1.3-.95*smooth((u-.4)*6);lean=.35*tuck-.28;break
 case 23:tuck=0;split=.12;open=1.34;break
 case 24:split=-.82;spread=.58;open=1.6;break
 case 26:split=.58;lean=.22;break
 case 27:split=-1.1;lean=-.43;break
 case 29:tuck=1.25*(1-u);spread=.65*u;lean=.5-u;break
 }
 return {t,u,w,angle,rotation,tuck,split,spread,lean,open,two:m?.two??[1,9].includes(id)}
}
type Start=Point & {y:number}
export const rigOptions={ik:true,feet:true,warp:true}
export function warp(start:Start,team:number,time:number,id:number){
 const m=library[id-10]
 if(!rigOptions.warp)return {...approach(start,team,time*slam.release/releaseTime(id)),x:start.x,z:start.z}
 if(!m)return approach(start,team,time)
 const t=Math.min(1,time/releaseTime(id)),dir=team?-1:1
 const rim=basket(team).x
 const phase=smooth((t-m.timing.takeoff)/(1-m.timing.takeoff))
 const h=Math.sin(Math.PI*phase)
 const arc=phase<.5?h+m.hang*h*(1-h):1-Math.max(0,(t-(1+m.timing.takeoff)*.5)/((1-m.timing.takeoff)*.5))**2.65
 const peak=m.height
 const ground=phase<.5?start.y:slam.lift
 const y=ground+(peak-ground)*arc
 const clearance=smooth(t/.26)*smooth((1-t)/.23)
 let x=start.x+(rim-dir*slam.reach-start.x)*phase
 x-=dir*clearance*Math.max(0,dir*x-11.68)
 let z=start.z*(1-phase)+(id===19?.65:id===20?.92:0)*h
 if(id===27){
  const kick=kickWeight(t)
  x+=(dir*12.48-x)*kick
  z+=(dir*.8-z)*kick
 }
 return {x,y,z,dir}
}
export const kickWeight=(t:number)=>smooth((t-.19)/.22)*smooth((.7-t)/.22)
export function attachment(p:Start & {dir:number,hand:number},time:number,id:number,passFrom?:Start){
 const g=gesture(id,time),{t,u,w,rotation,angle}=g
 const base=carry(p,t*slam.release,g.two)
 if(id<2||id>=7&&id<10)return base
 // Coordinates relative to the pelvis in the player's facing frame.
 const side=-p.dir*p.hand
 let x=.19*side,y=.38,z=.43
 switch(id){
 case 10:case 12:case 2:case 20:y=.95;z=id===12?-.52:-.32;break
 case 11:y=.68;x=.61*side;break
 case 16:x=.43*side;y=.51+.69*Math.cos(angle);z=.66*Math.sin(angle);break
 case 17:x=.58*side*(2*u-1);y=.39-.62*Math.sin(Math.PI*u);z=.32;break
 case 18:case 25:x=side*(.2+.48*Math.sin(Math.PI*u));y=.35+.48*u;break
 case 21:case 29:y=.34+.77*smooth((u-.64)*4);break
 case 23:y=1.16;z=.12;break
 case 24:x=.55*side;y=.59;break
 }
 y-=.22*Math.sin(Math.PI*Math.min(1,t/.18))
 const local=new Vector3(x,y,z).applyQuaternion(rotation)
 base.y+=.17*Math.sin(Math.PI*smooth((t-.8)/.2))
 const b=new Vector3(base.x,base.y,base.z).lerp(new Vector3(p.x+p.dir*local.z,p.y+1+local.y,p.z-p.dir*local.x),w)
 if(id===26&&t<.62){
  const hit=Math.round(releaseTime(id)*120*.32)/(releaseTime(id)*120)
  const bounce=t<hit?t/hit:(.62-t)/(.62-hit)
  b.lerp(new Vector3(p.dir*13.05,3.85,0),bounce)
 }
 if(id===28&&t<.27){
  const f=t/.27
  b.lerp(passFrom?new Vector3(passFrom.x,passFrom.y,passFrom.z):new Vector3(p.x-p.dir*3.3,1.62,p.z-1.4),1-f)
  b.y+=3*f*(1-f)
 }
 return {x:b.x,y:b.y,z:b.z}
}

export class DunkEvents{
 elapsed=0
 history:string[]=[]
 pending:{at:number,name:string}[]=[]
 reset(){
  this.elapsed=0;this.history=[];this.pending=[]
 }
 start(id:number){
  this.reset()
  const m=library[id-10],r=releaseTime(id),phase=m?.timing??library[0].timing
  this.history.push('anticipation')
  this.pending=[
   {at:r*phase.takeoff,name:'takeoff'},
   {at:r*phase.begin,name:'acrobatics'},
   {at:r*phase.apex,name:'apex'},
   {at:r*(phase.begin+(phase.end-phase.begin)/(m?.angular??1)),name:'rotationEnd'},
   {at:r*phase.approach,name:'approach'},
   {at:r*phase.ik,name:'reach'},
   {at:r,name:'release'},
   {at:r+dropTime,name:'landing'},
   {at:r+dropTime+.18,name:'recovered'}
  ]
  if((m?.two||[1,9,11,12,16,18,25].includes(id))&&(m?.grip??.16)>0){
   this.pending.push({at:r+.1,name:'grip'},{at:r+(m?.grip??.16),name:'letGo'})
  }
  this.pending.sort((a,b)=>a.at-b.at)
 }
 tick(){
  if(!this.pending.length)return
  this.elapsed+=STEP
  while(this.pending.length&&this.pending[0].at<=this.elapsed+STEP*.5)this.history.push(this.pending.shift()!.name)
 }
 block(){this.pending=[];this.history.push('blocked')}
}
