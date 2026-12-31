// Small immutable emissions can also be shared with replay snapshots.
export const limit=24
export type Cue={id:string,time:number,x:number,y:number,z:number,size:number,angle:number,actor?:number,reverse?:number}
export function cueAge(c:Cue,now:number){
 return c.reverse===undefined?now-c.time:2*c.reverse-now-c.time
}
export class Effects{
 readonly cues:Cue[]=[]
 private next=new Map<string,number>()
 private history=new Map<string,{last:string,count:number}>()
 variant(group:string,choices:string[],offset=0){
  const previous=this.history.get(group)
  let count=previous?.count??0
  let id=choices[(offset+count++)%choices.length]
  if(id===previous?.last)id=choices[(offset+count++)%choices.length]
  this.history.set(group,{last:id,count})
  return id
 }
 private pending:Cue[]=[]
 later(delay:number,id:string,x:number,y:number,z:number,size:number){
  this.pending.push({time:this.time+delay,id,x,y,z,size,angle:0})
 }
 time=0
 reset(){this.pending.length=0;this.cues.length=0;this.next.clear()}
 tick(time:number){
  this.time=time
  for(let i=this.pending.length-1;i>=0;i--){
   const c=this.pending[i]
   if(c.time<=time){
    this.pending.splice(i,1)
    if(this.cues.length>=limit)this.cues.shift()
    this.cues.push(c)
   }
  }
  for(let i=this.cues.length-1;i>=0;i--){
   const age=cueAge(this.cues[i],time)
   if(age<0||age>.61)this.cues.splice(i,1)
  }
 }
 rewind(actor:number){
  this.cues.forEach((c,i)=>{
   if(c.actor===actor&&c.reverse===undefined)this.cues[i]={...c,reverse:this.time}
  })
 }
 emit(id:string,x:number,y:number,z:number,size=1,angle=0,cooldown=.1,actor=-1){
  const key=id+':'+actor
  if((this.next.get(key)??-1)>this.time)return
  this.next.set(key,this.time+cooldown)
  if(this.cues.length>=limit)this.cues.shift()
  this.cues.push({id,time:this.time,x,y,z,size,angle,actor})
 }
 ball(id:string,b:{x:number,y:number,z:number},size=1,angle=0,cooldown=.12){
  this.emit(id,b.x,b.y,b.z,size,angle,cooldown)
 }
}