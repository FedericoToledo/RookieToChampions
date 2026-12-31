import test from 'node:test'
import assert from 'node:assert/strict'
import {create,advance} from '../src/core/career.ts'
import {defaultProfile} from '../src/core/model.ts'
import {readSave} from '../src/core/save.ts'
import {game} from '../src/core/simulation.ts'
import {recordRank,leaders,rankingRows} from '../src/core/ranking.ts'
test('el top semanal y el mensual completan huecos y los resultados reales ganan los empates',()=>{
 const now=new Date(2027,0,6)
 for(const role of ['player','coach']){
  const list=[]
  const rows=()=>rankingRows(list,role,'week',now)
  const scores=role==='player'?[8,5,2]:[3,2,1]
  assert.deepEqual(rows().map(r=>r.score),scores)
  assert.deepEqual(rankingRows(list,role,'month',now),rows())
  for(const score of [1,scores[0],12]){
   const c=create(defaultProfile,String(list.length),42)
   recordRank(c,role,score,0,now)
   list.push(c)
   const board=rows()
   assert.equal(board.length,3)
   assert.equal(board.filter(r=>r.example).length,3-list.length)
   assert.equal(leaders(list,role,'week',now).length,list.length)
   assert.deepEqual(rankingRows(list,role,'month',now),board)
   if(list.length===2)assert.equal(board[0].example,false)
  }
  assert.deepEqual(rows().map(r=>r.score),[12,scores[0],1])
  const nextMonday=new Date(2027,0,11)
  assert.ok(rankingRows(list,role,'week',nextMonday).every(r=>r.example))
  assert.deepEqual(rankingRows(list,role,'month',nextMonday),rows())
 }
})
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
