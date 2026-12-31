import type {Career} from './model.ts'

export type Period='week'|'month'
export type Role='player'|'coach'
type Total={score:number,tie:number,team:number}
type Board={start:string,player?:Total,coach?:Total}
export type Rankings=Record<Period,Board>

export function periodStart(date:Date,period:Period){
 const d=new Date(date.getFullYear(),date.getMonth(),date.getDate(),12)
 d.setDate(period==='month'?1:d.getDate()-(d.getDay()+6)%7)
 return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')
}
export function recordRank(c:Career,role:Role,score:number,tie:number,date=new Date()){
 const ranks=c.rankings??={week:{start:''},month:{start:''}}
 for(const period of ['week','month'] as const){
  const start=periodStart(date,period)
  if(ranks[period].start!==start)ranks[period]={start}
  const result=ranks[period][role]??={score:0,tie:0,team:c.profile.team}
  result.score+=score
  result.tie+=tie
  result.team=c.profile.team
 }
}
export function validRankings(r:Rankings,teamCount:number){
 return !!r&&['week','month'].every(key=>{
  const board=r[key as Period]
  return typeof board?.start==='string'&&/^\d{4}-\d{1,2}-\d{1,2}$/.test(board.start)&&
   [board.player,board.coach].every(row=>row===undefined||
    !!row&&[row.score,row.tie,row.team].every(n=>Number.isSafeInteger(n)&&n>=0)&&row.team<teamCount)
 })
}
const weeklyExamples = {
 player: [
  {name:'Nico Luján',team:11,score:8},
  {name:'Tomi Vera',team:3,score:5},
  {name:'Lautaro Gil',team:5,score:2}
 ],
 coach: [
  {name:'Bruno Valle',team:14,score:3},
  {name:'Marina Ríos',team:8,score:2},
  {name:'Leo Arce',team:16,score:1}
 ]
}

// Only the display gets example rows. Real results keep all three places and win ties.
export function rankingRows(list:Career[],role:Role,period:Period,date:Date){
 const real=leaders(list,role,period,date).map(row=>({...row,demo:false}))
 if(period==='month'||real.length===3)return real
 const extra=weeklyExamples[role].slice(0,3-real.length).map(row=>({...row,demo:true}))
 return [...real,...extra].sort((a,b)=>b.score-a.score)
}

export function leaders(list:Career[],role:Role,period:Period,date:Date){
 const start=periodStart(date,period)
 return list.flatMap(c=>{
  const board=c.rankings?.[period],result=board?.[role]
  return board?.start===start&&result?[{id:c.id,name:(c.profile.first+' '+c.profile.last).trim(),...result}]:[]
 }).sort((a,b)=>b.score-a.score||b.tie-a.tie||a.name.localeCompare(b.name,'es')||a.id.localeCompare(b.id)).slice(0,3)
}
