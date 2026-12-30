import {GameFlowDirector as Director} from '../src/core/GameFlowDirector.ts'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,create} from '../src/core/career.ts'
import {clubs} from '../src/core/competition.ts'
import {config,rating} from '../src/core/simulation.ts'
import {defaultProfile,zero} from '../src/core/model.ts'
import {readSave} from '../src/core/save.ts'
import {events} from '../src/data/events.ts'
test('112 dilemas distintos con opciones',()=>{
 assert.equal(new Set(events.map(x=>x.title)).size,events.length);assert.ok(events.length>=100);assert.equal(new Set(events.map(x=>x.category)).size,16)
 assert.ok(events.every(e=>e.choices.every(o=>o.label)))
})
test('semilla, migración y rechazo de datos rotos',()=>{
 const c=create(defaultProfile,'test',42)
 assert.deepEqual(c,create(defaultProfile,'test',42))
 assert.equal(readSave({...c,version:1}).version,5)
 assert.throws(()=>readSave({...c,stats:[]}))
})
test('partido decisivo y entrenamiento se contabilizan una vez',()=>{
 let c=create(defaultProfile,'test',123)
 for(const step of [3,6]){
 while(c.step!==step)c=advance(c)
 const result={id:config(c).id,mode:step===6?1:0,stats:[1,3,0,0,0,0,1],score:[102,100],points:15}
 if(step===6){
  c.injury=0
  const next=advance(c,{result})
  assert.equal(advance(next,{result}),next)
  assert.equal(next.games.length,c.games.length)
  assert.ok(next.attributes[2]>c.attributes[2])
  c=next
  continue
 }
 assert.equal(advance(c,{result}),c)
 const d=Director.inspect(c)
 const attempt={id:d.token,kind:step===6?0:d.kind,won:true}
 const next=advance(c,{attempt})
 assert.equal(advance(next,{attempt}),next)
 if(step===3)assert.ok(next.games.at(-1).score[0]>next.games.at(-1).score[1])
 else {assert.equal(c.games.length,next.games.length);assert.ok(next.attributes[2]>c.attributes[2])}
 c=next
 }
})
test('carreras completas, lesiones, series, economía y continuidad del DT',()=>{
 let injuries=0,finals=0
 for(let seed=1;seed<=6;seed++){
 let c=create({...defaultProfile,pos:seed%5},'partida',seed)
 for(let i=0;c.mode!=='Retiro'&&i<600;i++){
 if(c.injury)injuries++
 if(c.step===12&&c.qualified)finals++
 if(c.step===15){
 assert.ok(c.rank>=1&&c.rank<=clubs(c.profile.team).length)
 assert.equal(c.wins+c.losses,24)
 assert.ok(c.series[0]<=4&&c.series[1]<=4)
 assert.ok(c.money>0)
 if(c.qualified)assert.equal(Math.max(...c.series),4)
 }
 const choice=[-1,1,2,16].includes(c.step)?seed%2:0
 c=advance(c,{choice})
 assert.equal(c.contract.team,c.profile.team)
 assert.ok(c.attributes.every(x=>x>=1&&x<=99))
 if(c.step===0)c=readSave(JSON.parse(JSON.stringify(c)))
 }
 assert.equal(c.age,39);assert.equal(c.history.length,23)
 const games=c.history.flatMap(x=>x.games)
 assert.equal(new Set(games.map(g=>g.id)).size,games.length)
 for(let i=0;i<9;i++)assert.equal(c.stats[i],games.reduce((a,g)=>a+g.stats[i],0))
 assert.ok(c.stats[1]/c.stats[0]<35)
 assert.ok(c.history[17].rating>=rating(c)-4)
 const dt=advance(advance(c,{action:'coach'}),{action:'direct'})
 assert.equal(dt.coachSeasons,1);assert.deepEqual(dt.stats,c.stats);assert.equal(dt.history.length,23)
 console.log(seed,c.stats[0],(c.stats[1]/c.stats[0]).toFixed(1),c.stats[9],c.stats[10])
 }
 assert.ok(injuries&&finals)
})