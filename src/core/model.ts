export const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x))
export interface MatchConfig {
  id:string
  team:string
  foe:string
  profile:{last:string,number:number,height:number,weight:number,face?:number,skin:number,hair:number,gear:number,shoes:number}
}
