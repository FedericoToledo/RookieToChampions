import {test} from 'node:test'
import assert from 'node:assert/strict'
import {create,advance} from '../src/core/career.ts'
import {defaultProfile} from '../src/core/model.ts'
import {table} from '../src/core/competition.ts'
import {readSave} from '../src/core/save.ts'
test('tabla equilibrada, cada club juega 24 veces y el diferencial suma cero',()=>{
 let c=create(defaultProfile,'test',203)
 while(c.step!==10)c=advance(c)
 const rows=table(c)
 assert.equal(rows[c.rank-1].id,c.profile.team)
 assert.ok(rows.every(row=>row.wins+row.losses===24))
 assert.equal(rows.reduce((n,row)=>n+row.diff,0),0)
 assert.equal(rows.reduce((n,row)=>n+row.wins,0),12*rows.length)
})
test('el DT conserva la rotación al irse y volver, y dirige un tiempo muerto sin duplicar el título',()=>{
 let c=create(defaultProfile,'test',23,'Entrenador')
 c=advance(c,{action:'minutes',choice:1})
 const old=structuredClone(c.roster)
 c=advance(c,{action:'switch',choice:1})
 c=advance(c,{action:'switch',choice:0})
 assert.deepEqual(old,c.roster)
 for(const p of c.roster)p.level=95
 c=advance(c,{action:'prepare'})
 assert.ok(c.managerFinal)
 c=advance(readSave(JSON.parse(JSON.stringify(c))),{action:'timeout',choice:1})
 assert.equal(c.coachSeasons,1)
 assert.equal(advance(c,{action:'timeout'}).coachSeasons,1)
 assert.equal(c.roster.reduce((n,p)=>n+p.minutes,0),240)
})
test('datos inválidos y conversión de una partida previa',()=>{
 const c=create(defaultProfile,'prueba',73)
 assert.throws(()=>readSave({...c,choices:[8,57,2]}))
 const next=readSave({...c,version:2,duels:undefined,clubs:undefined})
 assert.deepEqual(next.duels,[0,0])
 assert.equal(next.version,5)
})