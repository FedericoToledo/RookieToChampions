import {test} from 'node:test'
import assert from 'node:assert/strict'
import {teams,teamAt,leagueIds,rivalId} from '../src/data/clubs.ts'
import {create,advance} from '../src/core/career.ts'
import {defaultProfile} from '../src/core/model.ts'
import {squad,rotation} from '../src/core/squads.ts'
import {leagueFoe,table} from '../src/core/competition.ts'
import {marketOffers} from '../src/core/contracts.ts'
import {readSave} from '../src/core/save.ts'

test('574 clubes con plantel, dorsal, promedios, rotación y rival de la misma liga',()=>{
 assert.deepEqual(leagueIds.map(g=>g.length),[19,30,31,365,18,20,16,16,13,16,10,20])
 assert.equal(new Set(teams.map(t=>t.name)).size,574)
 let actual=0,recorded=0
 teams.forEach((t,id)=>{
  const r=squad(id)
  assert.equal(teamAt(t.l,t.source),id)
  assert.ok(r.length>=12)
  assert.equal(new Set(r.map(p=>p.number)).size,r.length,t.name)
  assert.equal(new Set(r.map(p=>p.name)).size,r.length,t.name)
  assert.match(t.color,/^#[a-f0-9]{6}$/i)
  assert.match(t.trim,/^#[a-f0-9]{6}$/i)
  assert.ok(r.every(p=>p.line.length===7&&p.line.every(v=>Number.isFinite(v)&&v>=0)&&p.pos>=0&&p.pos<=4&&p.level<=99&&p.level>0),t.name)
  actual+=r.filter(p=>p.real).length
  recorded+=r.filter(p=>p.measured).length
  const group=rotation(id,2026)
  assert.equal(group.length,10)
  assert.equal(group.reduce((a,p)=>a+p.minutes,0),240)
  assert.notEqual(id,rivalId(id))
  assert.equal(t.l,teams[rivalId(id)].l)
  const career=create({...defaultProfile,team:id},'prueba',428)
  const market=marketOffers(career)
  assert.equal(new Set(market.map(o=>o.team)).size,3)
  assert.equal(leagueFoe(career,12),teams[rivalId(id)].name)
  assert.ok(market.every(o=>teams[o.team]))
 })
 assert.ok(actual>=1029)
 assert.equal(recorded,510)
})
test('la base NBA conecta estadísticas y dorsales con el plantel jugable',()=>{
 const team=teamAt(1,1),luka=rotation(team,2026).find(p=>p.name==='Luka Dončić')
 assert.equal(luka.number,'77')
 assert.deepEqual(luka.line,[64,35.8,33.5,7.7,8.3,1.6,.5])
 assert.equal(luka.measured,true)
 assert.ok(leagueIds[0].every(i=>squad(i).filter(p=>p.real).length>=10))
 assert.ok(leagueIds[3].every(i=>Number.isFinite(teams[i].wins+teams[i].losses)))
})
test('cada liga cierra la temporada regular con fechas equilibradas y una carrera recuperable',()=>{
 for(const ids of leagueIds){
  let c=create({...defaultProfile,team:ids.at(-1)},'liga',4308)
  while(c.step!==10)c=advance(c)
  const rows=table(c)
  assert.equal(rows.length,ids.length)
  assert.ok(rows.every(r=>r.wins+r.losses===24))
  assert.equal(rows.reduce((n,r)=>n+r.diff,0),0)
  assert.deepEqual(readSave(JSON.parse(JSON.stringify(c))),c)
 }
})