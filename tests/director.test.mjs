import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,create} from '../src/core/career.ts'
import {defaultProfile,zero} from '../src/core/model.ts'
import {readSave} from '../src/core/save.ts'
import {GameFlowDirector as Flow} from '../src/core/GameFlowDirector.ts'
import {line,drop,combination} from '../src/minigames/rapid/rules.ts'
test('motor rápido · líneas, dados y caída con colisiones',()=>{
 const b=Array(25).fill(0);[3,7,11,15].forEach(i=>b[i]=1)
 assert.equal(line(b,1).length,4)
 for(const d of [[1,2,3,4,5],[1,1,1,2,2],[1,1,1,1,3],[6,6,6,6,6]])assert.ok(combination(d))
 for(let i=0;i<60;i++){
 const path=drop(5*i,i%6)
 assert.ok(path.some(p=>p[2]));assert.ok(path.at(-1)[1]>=236)
 }
})
test('partida 3 migra sin alterar las estadísticas',()=>{
 const c=create(defaultProfile,'test',72)
 const m=readSave({...c,version:3,flow:undefined})
 assert.deepEqual(m.stats,c.stats);assert.equal(m.flow.completed2DMinigames,0);assert.deepEqual(m.flow,readSave(m).flow)
})
test('ciclo persistido, elegibilidad estricta, resultados idempotentes y retiro',()=>{
 let c=create(defaultProfile,'flujo',88),n=0,prev=0,cycles=0
 const thresholds=new Set()
 for(let i=0;c.mode!=='Retiro'&&i<700;i++){
 const d=Flow.inspect(c)
 const result={id:d.token,mode:d.clinic?1:0,score:[103,101],stats:zero(),points:12}
 thresholds.add(c.flow.requiredMiniGames)
 if(d.special||d.clinic){
 assert.ok(n>=6&&n<=7);assert.ok(n>=c.flow.requiredMiniGames)
 assert.ok(d.clinic||c.ending||[12,13].includes(c.step))
 c=advance(c,{result});assert.equal(advance(c,{result}),c);n=0;cycles++
 }else{
 assert.equal(advance(c,{result}),c)
 if(d.canPlay2D){c=advance(c,{attempt:{kind:d.kind,won:i%4!==0,id:d.token}});n++}
 else c=advance(c)
 }
 assert.equal(n,c.flow.completed2DMinigames)
 if(i%13===0){const saved=readSave(c);assert.deepEqual(saved.flow,c.flow);c=saved}
 }
 console.log('Ciclos',cycles,'Retos',c.flow.history.length-cycles)
 assert.ok(cycles>=15);assert.equal(c.mode,'Retiro');assert.equal(thresholds.size,2)
})
test('las decisiones, las cartas y las simulaciones no abren el 3D',()=>{
 for(let style=0;style<4;style++){
  let c=create({...defaultProfile,style},'elecciones',198+style)
  const required=c.flow.requiredMiniGames
  for(let i=0;i<45;i++){
   const plan=Flow.inspect(c)
   assert.ok(!plan.special&&!plan.clinic)
   assert.equal(c.flow.requiredMiniGames,required)
   assert.equal(c.flow.history.length,0)
   c=advance(c)
  }
 }
})
test('un campus modifica la habilidad una sola vez, sin sumar fechas',()=>{
 let c=create(defaultProfile,'campus',37)
 while(c.step<4)c=advance(c)
 for(let i=0;i<7;i++)Flow.record(c,i,true,'2D')
 const original=readSave(c),d=Flow.inspect(c)
 assert.ok(d.clinic&&!d.special&&!d.canPlay2D)
 for(const [mode,idx] of [[1,2],[2,5]]){
  const result={mode,id:d.token,score:[15,0],stats:zero(),points:100}
  const next=advance(c,{result})
  assert.equal(next.step,c.step);assert.deepEqual(next.games,c.games)
  assert.ok(next.attributes[idx]>c.attributes[idx])
  assert.equal(next.flow.completed2DMinigames,0)
  assert.equal(advance(next,{result}),next)
  assert.equal(advance(next,{result:{...result,id:Flow.inspect(next).token}}),next)
  assert.deepEqual(readSave(next).flow,next.flow)
 }
 assert.deepEqual(original,c)
 assert.throws(()=>readSave({...c,flow:{...c.flow,completed2DMinigames:0}}))
})
test('final temprana, umbral y semifinal ordinaria respetan la misma regla',()=>{
 let c=create(defaultProfile,'serie',59)
 while(c.step!==11)c=advance(c)
 c.injury=0;c.qualified=true
 for(let n=0;n<8;n++){
  const semis=Flow.inspect(c)
  assert.ok(!semis.special&&!semis.clinic)
  const final=Flow.inspect({...c,step:12})
  assert.equal(final.special,n>=c.flow.requiredMiniGames)
  assert.equal(final.canPlay2D,!final.special)
  if(n<7)Flow.record(c,n,true,'2D')
 }
})
