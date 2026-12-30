import {clamp,type MatchConfig} from '../core/model.ts'
import {teams} from '../data/clubs.ts'
import {GRAVITY,STEP} from './physics.ts'
import type {Actor} from './world.ts'

// The career already discounts fatigue from attrs. Never scale the opponents
// with the user's level: training must give a real advantage.
export function ratings(cfg:MatchConfig,i:number){
 const visitor=i>=2
 const club=teams.find(t=>t.name===(visitor?cfg.foe:cfg.team))
 const strength=(club?.power??70)+(visitor?(cfg.difficulty-1)*9:0)
 const wing=i%2===1
 const stat=(index:number,bias=0)=>clamp(i===0?(cfg.attrs[index]??cfg.level):strength+bias,1,99)
 return {pass:stat(7,wing?3:-1),focus:stat(25),speed:stat(16,wing?3:-2),accel:stat(17,wing?4:-1),jump:stat(18,wing?-2:4),
  stamina:stat(20),agility:stat(21,wing?3:-1),strength:stat(19,wing?-3:3),
  steal:stat(12,wing?3:-2),block:stat(13,wing?-3:5),rebound:stat(15,wing?-2:3),
  handling:stat(6,wing?4:-2),dunk:stat(5,wing?-3:3),shooting:stat(1,wing?2:-1)}
}
export const jumpState=()=>({load:0,loadTime:0,flight:0,elapsed:0,power:0,carry:0,
 lead:1,landing:0,landingTime:0,impact:0})
export function prepareJump(p:Actor,kind:string,hot=false){
 if(p.y>.001||p.vy!==0||p.load>0||p.landing>.12)return false
 const r=p.ratings
 const shooting=kind==='tiro'||kind==='pase'
 const speed=Math.hypot(p.vx,p.vz)
 const energy=.84+.16*p.energy/100
 const height=(.32+.0068*r.jump)*(hot?1.14:1)*energy*(kind==='pase'?.59:shooting?.84:1)
 p.power=Math.sqrt(2*GRAVITY*height)
 p.loadTime=p.load=shooting?.095:.17-r.accel*.00065
 p.elapsed=0
 p.flight=2*p.power/GRAVITY
 p.carry=clamp(speed/7,0,1)
 p.lead=Math.cos(p.run)>0?1:-1
 p.landing=0
 return true
}
export function verticalStep(p:Actor){
 p.landing=Math.max(0,p.landing-STEP)
 if(p.load>0){
  p.load=Math.max(0,p.load-STEP)
  if(p.load===0){
   p.vy=p.power
   const horizontal=.58+.0033*p.ratings.speed
   p.vx*=horizontal;p.vz*=horizontal
  }
  return
 }
 if(p.flight>0){
  p.elapsed=Math.min(p.flight,p.elapsed+STEP)
  p.vy=p.power-GRAVITY*p.elapsed
  p.y=Math.max(0,p.elapsed*(p.power-.5*GRAVITY*p.elapsed))
  if(p.elapsed<p.flight)return
  p.y=0;p.flight=0
 }else{
  if(!p.y&&!p.vy)return
  p.y=Math.max(0,p.y+p.vy*STEP)
  p.vy-=GRAVITY*STEP
  if(p.y>0)return
 }
 p.impact=clamp(-p.vy/5.4,.25,1.35)
 p.landing=p.landingTime=.25-.0007*p.ratings.agility
 p.vy=0
}
