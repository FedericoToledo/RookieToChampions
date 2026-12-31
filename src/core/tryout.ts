import {leagueIds,teams} from '../data/clubs.ts'

export const drills=[0,2,6,9]
export const matchMax=30
export const drillValue=(100-matchMax)/drills.length
export function trialMatchPoints(final:number[],opening:number[]){
 const scored=Math.max(0,final[0]-opening[0])
 return Math.min(matchMax,2*scored+(final[0]>final[1]?10:0))
}
export function trialScore(wins:number,points:number){
 return wins*drillValue+Math.min(matchMax,points)
}
// Rank clubs within each league. Ties share the same entry threshold.
export function entryCost(id:number){
 const t=teams[id],pool=leagueIds[t.l]
 return Math.round(100*pool.filter(i=>teams[i].power<t.power).length/Math.max(1,pool.length-1))
}
export function trialClubs(score:number){
 return leagueIds.map((ids,l)=>l===1?[]:ids.filter(i=>entryCost(i)<=score)
   .sort((a,b)=>teams[b].power-teams[a].power))
}
