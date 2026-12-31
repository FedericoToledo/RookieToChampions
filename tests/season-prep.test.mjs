import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,create} from '../src/core/career.ts'
import {defaultProfile,zero} from '../src/core/model.ts'
import {GameFlowDirector as Flow,skillFor} from '../src/core/GameFlowDirector.ts'
import {readSave} from '../src/core/save.ts'
import {config,openingScore,leagueDifficulty} from '../src/core/simulation.ts'
import {trialScore,trialMatchPoints} from '../src/core/tryout.ts'
import {World} from '../src/engine/world.ts'
import {games2d,help} from '../src/minigames/rapid/rules.ts'

test('dos preparaciones por temporada con resultado persistente, sin duplicar puntos',()=>{
 for(const results of [[true,true,true,false],[false,false,true,false],[true,false,true,false],[]]){
  let c=create(defaultProfile,'prueba',42),played=0
  const phases=[]
  while(c.step<8){
   c.injury=0
   const d=Flow.inspect(c)
   if(c.prep){
    phases.push(c.prep)
    assert.ok(d.kind>=20&&d.kind<30)
    c=readSave(c)
   }
   if(d.clinic){
    c=advance(c,{result:{id:d.token,mode:1,points:10,stats:zero(),score:[10,0]}})
   }else if(d.canPlay2D&&played<results.length){
    const attempt={id:d.token,kind:d.kind,won:results[played++]}
    c=advance(c,{attempt})
    assert.equal(advance(c,{attempt}),c)
   }else c=advance(c)
  }
  assert.deepEqual(phases,['video','court'])
  assert.equal(played,results.length)
  const world=new World(config(readSave(c)))
  const wins=results.filter(Boolean).length
  assert.deepEqual(world.score,[61+2*wins,61+2*(results.length-wins)])
  assert.deepEqual(config({...c,season:2}).score,[62,62])
 }
})
test('calle, ingreso, ligas y catálogo de prácticas',()=>{
 assert.deepEqual(openingScore([true,false,false,false]),[2,6])
 assert.deepEqual(openingScore([true,true,false,false]),[4,4])
 const lead=openingScore([true,true,true,false])
 assert.deepEqual(lead,[6,2])
 assert.equal(trialMatchPoints([8,4],lead),14)
 assert.equal(trialMatchPoints([8,10],lead),4)
 assert.equal(trialMatchPoints([18,4],lead),30)
 assert.equal(trialScore(3,14),66.5)
 assert.equal(trialScore(0,30),30)
 assert.equal(trialScore(4,0),70)
 assert.equal(trialScore(4,30),100)
 for(const setting of [0,1,2]){
  const levels=[3,0,4,1].map(l=>leagueDifficulty(l,setting))
  assert.ok(levels.every((v,i)=>i===0||levels[i-1]<v))
 }
 assert.deepEqual([skillFor.length,games2d.length,help.length],[30,30,30])
 const c=create(defaultProfile,'prueba',12)
 for(let i=20;i<30;i++)Flow.record(c,i,true,'2D')
 assert.deepEqual(readSave(c).flow,c.flow)
})