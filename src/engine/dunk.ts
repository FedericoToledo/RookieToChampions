import {basket,HEIGHT,STEP,type Point} from './physics.ts'

export const slam={release:48*STEP, crossing:5*STEP, reach:.39, lift:1.39}
export function smooth(t:number){
 const x=Math.max(0,Math.min(1,t))
 return x*x*(3-2*x)
}
export function approach(start:Point & {y:number},team:number,elapsed:number){
 const rim=basket(team),dir=team?-1:1
 const t=Math.min(1,Math.max(0,elapsed/slam.release))
 const u=smooth(t),rise=smooth(t/.64)
 const x=start.x+(rim.x-dir*slam.reach-start.x)*u
 const z=start.z*(1-u)
 const y=start.y+(slam.lift+.14-start.y)*rise-.14*Math.max(0,(t-.64)/.36)**2.6
 return {x,y,z,dir}
}
export function carry(p:Point & {y:number,dir:number,hand:number},elapsed:number,two:boolean){
 const t=elapsed/slam.release,u=smooth(t),wind=two?Math.sin(Math.PI*u):0
 return {x:p.x+p.dir*(.28+(slam.reach-.28)*u-.55*wind),
  y:p.y+.078*Math.sin(Math.PI*smooth((t-.58)/.42))+1.73+(HEIGHT+.26-slam.lift-1.73)*u+.19*wind,
  z:p.z+p.hand*.24*(1-u)}
}

export function rimGrip(team:number,side:string){
 const dir=team?-1:1
 const z=dir*(side==='Left'?-.205:.205)
 return {x:basket(team).x-dir*Math.sqrt(.29**2-z*z),y:HEIGHT,z}
}
