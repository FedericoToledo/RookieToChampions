import test from 'node:test'
import assert from 'node:assert/strict'
import {create,advance} from '../src/core/career.ts'
import {defaultProfile} from '../src/core/model.ts'
import {readSave} from '../src/core/save.ts'
import {game} from '../src/core/simulation.ts'
import {recordRank,leaders} from '../src/core/ranking.ts'
test('semana de lunes a domingo, cambio de año y desempates',()=>{
 const list=[1,2,3,4].map(i=>create(defaultProfile,String(i),i))
 list.forEach((c,i)=>recordRank(c,'player',10,i,new Date(2026,11,31)))
 recordRank(list[0],'player',2,0,new Date(2027,0,1))
 const top=(period,d)=>leaders(list,'player',period,new Date(2027,0,d)).map(r=>r.id)
 assert.deepEqual(top('week',3),['1','4','3'])
 assert.deepEqual(top('month',3),['1'])
 assert.deepEqual(top('week',4),[])
 assert.deepEqual(top('month',4),['1'])
})
test('puntos y victorias se guardan por separado y solo al jugar',()=>{
 let c=create(defaultProfile,'uno',33)
 assert.equal(readSave(c).rankings,undefined)
 c=advance(c)
 game(c,'Liga')
 assert.equal(readSave(c).rankings.week.player.score,c.stats[1])
 let t=create(defaultProfile,'dos',33,'Entrenador')
 t=advance(t,{action:'direct'})
 assert.equal(readSave(t).rankings.month.coach.score,t.coachWins)
 assert.equal(advance(t,{action:'tactic',choice:1}).rankings.week.coach.score,t.coachWins)
 assert.equal(advance(create(defaultProfile,'tres',33,'Manager general'),{action:'direct'}).rankings,undefined)
})
