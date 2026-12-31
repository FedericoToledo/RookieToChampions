import type {Effect} from '../data/events.ts'
export const faces=['Clásica','Barba','Corte corto','Cuadrada','Barba y pómulos altos','Ovalada','Redonda','Barba y mentón largo','Angular']
export const defaultProfile={first:'Mateo',last:'Ríos',nick:'El Rayo',country:'Argentina',city:'Córdoba',age:16,height:188,weight:81,number:23,hand:'Derecha',face:0,skin:1,hair:0,gear:0,shoes:0,pos:1,team:0,style:1,length:23}
export type Profile=typeof defaultProfile
export type Member={number?:string,real?:boolean,measured?:boolean,line?:number[],name:string,age:number,level:number,bond:number,minutes:number,pos:number}
export type Offer={team:number,pay:number,years:number,minutes:number,role:string,type:string}
export type Game={id:string,competition:string,foe:string,score:number[],stats:number[]}
export type Year={year:number,team:number,rank:number,games:Game[],stats:number[],awards:string[],income:number,rating:number,headline:string}
export type Career={
 prep?:'video'|'court',
 rankings?:import('./ranking.ts').Rankings,
 flow:import('./GameFlowDirector.ts').Flow,version:5,id:string,rev:number,seed:number,profile:Profile,mode:'Jugador'|'Historia'|'Entrenador'|'Manager general'|'Retiro',
 year:number,age:number,step:number,season:number,attributes:number[],potential:number,archetype:number,
 choices:number[],offers:Offer[],contract:Offer,seen:number[],pending:{year:number,key:Effect,title:string}[],
 mood:number,chem:number,fatigue:number,form:number,adapt:number,fans:number,fame:number,injury:number,
 money:number,earned:number,sponsor:number,property:number,trainer:boolean,legacy:number,xp:number,transfer:boolean,
 clubs:Record<number,Member[]>,duels:number[],managerFinal:number[]|null,rival:string,roster:Member[],retired:Member[],history:Year[],games:Game[],stats:number[],annual:number[],wins:number,losses:number,
 rank:number,series:number[],qualified:boolean,called:boolean,awards:string[],news:string[],log:string[],trained:boolean,temp:number,
 budget:number,tactic:number,coachWins:number,coachTitles:number,coachSeasons:number,coachGames:string[],chapter:number,ending:boolean
}
export type MatchConfig={id:string,mode:number,team:string,foe:string,profile:Profile,attrs:number[],level:number,difficulty:number,score:number[],seconds:number,seed:number,archetype:number}
export const neighborhoodCourt=(cfg:MatchConfig)=>cfg.id==='tryout'||cfg.id==='arcade-barrio'
export type MatchResult={id:string,mode:number,score:number[],stats:number[],points:number}
export const zero=()=>Array<number>(11).fill(0)
export const clamp=(n:number,lo=0,hi=100)=>Math.min(hi,Math.max(lo,n))
export function random(s:{seed:number}){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
export const pick=<T>(s:Career,items:T[])=>items[Math.floor(random(s)*items.length)]
export const blankMember=(name:string,pos:number,level:number,age=20):Member=>({name,pos,level,age,minutes:pos<5?28:20,bond:35})