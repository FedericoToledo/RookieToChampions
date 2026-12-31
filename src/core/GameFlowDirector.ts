import type { Career, MatchResult } from './model.ts'
import {zero} from './model.ts'
import {matchId,opponent} from './simulation.ts'
import {teams} from '../data/catalog.ts'

export type FlowEntry={season:number,step:number,game:number,format:'2D'|'3D',won:boolean}
export type Flow={requiredMiniGames:6|7,completed2DMinigames:number,last:number,history:FlowEntry[],cycle:number}
export type Attempt={id:string,kind:number,won:boolean}
export const skillFor=[2,24,7,26,8,24,15,26,2,12,25,6,11,13,7,23,24,19,28,29,21,24,25,8,24,7,17,11,23,20]
const mix=(seed:number)=>Math.imul(seed^(seed>>>16),0x45d9f3b)>>>0
export function newFlow(seed:number):Flow{
 return {requiredMiniGames:mix(seed)%2?7:6,completed2DMinigames:0,last:-1,history:[],cycle:0}
}
export function validFlow(f:Flow){
 if(!f||![6,7].includes(f.requiredMiniGames)||!Array.isArray(f.history))return false
 let count=0,cycle=0,last=-1
 for(const x of f.history){
  if(!x||!Number.isInteger(x.season)||x.season<1||!Number.isInteger(x.step)||x.step< -1||x.step>17||typeof x.won!=='boolean'||!Number.isInteger(x.game))return false
  if(x.format==='2D'){
   if(x.game<0||x.game>=skillFor.length)return false
   count++;last=x.game
  }else if(x.format==='3D'){
   if(![0,1,2].includes(x.game))return false
   count=0;cycle++
  }else return false
 }
 return count===f.completed2DMinigames&&cycle===f.cycle&&last===f.last
}
export class GameFlowDirector {
 static inspect(c:Career){
 const f=c.flow, count=f.completed2DMinigames, active=c.mode==='Jugador'||c.mode==='Historia'
 const final=!c.ending&&(c.step===12&&c.qualified||c.step===13&&c.called)
 const playIn=c.step===10&&!c.qualified&&c.rank===Math.min(8,Math.ceil(teams.filter(x=>x.l===teams[c.profile.team].l).length/2))+1
 const sport=playIn||c.ending||final||[3,8].includes(c.step)||c.step===11&&c.qualified
 const season=f.history.filter(x=>x.season===c.season&&x.format==='3D')
 const trained=season.some(x=>x.game!==0),played=season.some(x=>x.game===0)
 const eligible=active&&!c.injury&&!c.ending&&c.step===8&&!played
 const available=active&&(!c.injury||c.step===14)&&(!!c.prep||sport||[4,6,9,10,14].includes(c.step))
 const special=eligible
 const clinic=active&&!c.injury&&!c.ending&&c.step===6&&!trained
 const recent=f.history.filter(x=>x.format==='2D').slice(-6).map(x=>x.game)
 const pool=c.prep==='video'?[21,23,24,27,28]:c.prep==='court'?[20,22,25,26,29]:
   c.step===14&&!c.ending?[18]:skillFor.map((_,i)=>i).filter(i=>{
     if(i===19)return [6,10,11].includes(c.step)&&!c.ending
     return i!==18&&!(sport&&[15,16,21,24].includes(i))
   })
 const choices=pool.filter(i=>!recent.includes(i))
 const seed=mix(c.seed+c.season*101+c.step*31+f.history.length*13)
 const games=choices.length?choices:pool
 const preferred=c.prep?[]:games.filter(i=>[
   [3,7,21,24,28],[],[0,2,6,8,9,10,11,12,13,14,17,20,22,23,25,27],[0,4,6,8,9,11,13,17,20,25,26,29]
 ][c.profile.style].includes(i))
 const group=preferred.length&&(c.profile.style===0||seed%4!==0)?preferred:games
 const kind=group[seed%group.length]
 const base=60+c.seed%10
 return {season:c.season,step:c.step,importance:final?3:sport?2:1,available,eligible,sport,special,clinic,playIn,
 trained,played,canPlay2D:available&&!special&&!clinic,kind,seed,base,home:c.step===13&&!c.ending?c.profile.country:teams[c.profile.team].name,
 away:opponent(c),token:matchId(c)}
 }
 static accept3D(c:Career,r:MatchResult){
 const d=this.inspect(c)
 return r.id===d.token&&((d.special&&r.mode===0)||(d.clinic&&[1,2].includes(r.mode)))
 }
 static accept2D(c:Career,a:Attempt){
 const d=this.inspect(c)
 return d.canPlay2D&&typeof a.won==='boolean'&&a.id===d.token&&Number.isInteger(a.kind)&&a.kind>=0&&a.kind<skillFor.length&&(a.kind===d.kind||c.step===6&&!c.ending)
 }
 static record(c:Career,game:number,won:boolean,format:FlowEntry['format']){
 const f=c.flow
 f.history.push({season:c.season,step:c.step,game,format,won})
 if(format==='2D'){f.completed2DMinigames++;f.last=game}
 else {f.cycle++;f.completed2DMinigames=0;f.requiredMiniGames=newFlow(c.seed^Math.imul(f.cycle,7919)).requiredMiniGames}
 }
 static line(c:Career,a:Attempt):MatchResult{
 const {base,token}=this.inspect(c),stats=zero()
 const stat=({2:3,6:2,9:4,12:4,13:5,14:3,25:3,26:2,27:4,28:3} as Record<number,number>)[a.kind]??1
 const pts=[0,8].includes(a.kind)?3:2
 if(a.won){stats[stat]=stat===1?pts:1;if(pts===3)stats[6]=1}
 return {id:token,mode:0,score:[base+(a.won?pts:0),base+1],stats,points:a.won?pts:0}
 }
}