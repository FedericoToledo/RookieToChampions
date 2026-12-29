import {legacyTeams} from '../data/legacy.ts'
import {teamAt,teams} from '../data/clubs.ts'
import type {Career} from './model.ts'

// Índices de origen dentro de cada liga. Cada club antiguo tiene un destino distinto.
const replacements=[
 [2,16,11,4,1,7,15,13],[2,1,8,0,19,16,11,7],[16,9,24,17],[0,1,2,3],
 [11,16,1,17],[8,5,17,3],[1,15,3,13],[12,8,4,13],[8,0,4,7],[14,5,8,3],
 [8,6,9,4],[3,4,0,2]
]
function newId(id:number){
 const team=legacyTeams[id]
 if(!Number.isInteger(id)||!team)throw Error('Club anterior inválido.')
 return teamAt(team.l,replacements[team.l][team.slot])
}
export function migrateClubs(c:Career){
 c.profile.team=newId(c.profile.team)
 for(const offer of new Set([c.contract,...c.offers]))offer.team=newId(offer.team)
 c.clubs=Object.fromEntries(Object.entries(c.clubs).map(([id,r])=>[newId(+id),r]))
 for(const h of c.history)h.team=newId(h.team)
 for(const g of [...c.games,...c.history.flatMap(h=>h.games)]){
  const i=legacyTeams.findIndex(t=>t.name===g.foe)
  if(i>=0)g.foe=teams[newId(i)].name
 }
}