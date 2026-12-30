import test from 'node:test'
import assert from 'node:assert/strict'
import {trialScore,trialClubs} from '../src/core/tryout.ts'
import {leagueIds} from '../src/data/clubs.ts'
import {advance,create} from '../src/core/career.ts'
import {defaultProfile} from '../src/core/model.ts'
test('la prueba amplía las ofertas de cada liga sin habilitar NBA',()=>{
 let previous=[]
 for(let n=0;n<=4;n++){
  const choices=trialClubs(trialScore(n,n*7.5))
  assert.equal(choices[1].length,0)
  assert.ok(choices.every((ids,l)=>l===1||ids.length>0))
  const ids=choices.flat()
  assert.ok(ids.length>previous.length&&previous.every(i=>ids.includes(i)))
  previous=ids
 }
 assert.equal(previous.length,leagueIds.flat().length-leagueIds[1].length)
})
test('sin mercado inicial y una sola ventana en las temporadas siguientes',()=>{
 let c=create({...defaultProfile,length:3},'mercado',222)
 const markets=[]
 for(let i=0;i<100&&c.mode!=='Retiro';i++){
  if([2,16].includes(c.step))markets.push(c.season)
  c=advance(c)
 }
 assert.deepEqual(markets,[2,3])
})
