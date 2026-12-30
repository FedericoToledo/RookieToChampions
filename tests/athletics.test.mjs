import {test} from 'node:test'
import assert from 'node:assert/strict'
import {defaultProfile} from '../src/core/model.ts'
import {World} from '../src/engine/world.ts'
import {Controls} from '../src/engine/controls.ts'
import {STEP} from '../src/engine/physics.ts'
import {verticalStep} from '../src/engine/athletics.ts'
import {cheerSeconds,crowdFrame} from '../src/engine/crowd.ts'
const match=(skill=82,difficulty=1,foe='San Lorenzo')=>{
 const w=new World({
 id:'test',team:'Boca Juniors',foe,profile:defaultProfile,mode:0,score:[0,0],seconds:60,
 attrs:Array(30).fill(skill),level:skill,seed:101,archetype:1,difficulty
})
 w.reset(0)
 return w
}
function measure(w,i=0,moving=true){
 const p=w.players[i]
 p.x=-8;p.z=0
 const step=()=>{w.run(p,Number(moving),0);verticalStep(p)}
 for(let f=0;f<120;f++)step()
 w.jump(p,'tapa')
 const load=p.load
 assert.ok(load>=.1&&load<.2)
 step()
 assert.equal(p.y,0)
 while(p.load>0)step()
 let start=p.x,peak=0,frames=0,last=p.vy
 while(p.flight>0){
  step()
  assert.ok(++frames<120)
  peak=Math.max(p.y,peak)
  if(p.flight>0)assert.ok(p.vy<last)
  last=p.vy
 }
 assert.equal(p.y,0)
 assert.ok(p.landing>0)
 return {peak,distance:p.x-start,seconds:frames*STEP}
}
test('Salto vertical, carrera y progreso de entrenamiento',()=>{
 const low=measure(match(30)),high=measure(match(95)),standing=measure(match(95),0,false)
 console.log({low,high,standing})
 assert.ok(low.peak<high.peak&&low.distance<high.distance&&low.seconds<high.seconds)
 assert.equal(standing.distance,0)
 assert.equal(standing.peak,high.peak)
})
test('El rival depende del club y de la dificultad, no del nivel del usuario',()=>{
 const low=match(30,0),high=match(95,0),hard=match(95,2),strong=match(95,2,'Boca Juniors')
 assert.deepEqual(low.players[2].ratings,high.players[2].ratings)
 assert.deepEqual(high.me.ratings,hard.me.ratings)
 assert.ok(measure(high,2).peak<measure(hard,2).peak)
 assert.ok(measure(hard,2).distance<measure(strong,2).distance)
})
test('Sin doble impulso y sin pique de la pelota en el aire',()=>{
 const w=match(),k=new Controls()
 k.press(' ');w.tick(k)
 for(let i=0;i<120;i++){
  k.lift(' ');if(i<46)k.press(' ')
  w.tick(k)
  if(w.me.y>0)assert.ok(w.b.y-w.me.y>1)
 }
 assert.equal(w.me.y,0)
 assert.equal(w.me.flight,0)
})
test('Tres imagenes de reposo y tres de festejo tras robo, intercepcion o enceste',()=>{
 const idle=new Set(),cheer=new Set()
 for(let i=0;i<120;i++){
  idle.add(crowdFrame(i*STEP,0));cheer.add(crowdFrame(0,cheerSeconds-i*STEP))
 }
 assert.deepEqual([...idle],[0,1,2])
 assert.deepEqual([...cheer],[3,4,5])
 const w=match(),k=new Controls()
 w.rand=()=>0
 const d=w.players[2]
 Object.assign(d,{cool:0,x:w.me.x+.8,z:w.me.z})
 w.steal(d)
 assert.equal(w.cheer,cheerSeconds)
 w.freeze=2
 for(let i=0;i<210;i++)w.tick(k)
 assert.equal(w.cheer,0)
 const pass=match()
 pass.pass(pass.me)
 pass.air=.12
 Object.assign(pass.players[2],{x:pass.b.x,z:pass.b.z})
 pass.loose()
 assert.equal(pass.owner,2)
 assert.equal(pass.cheer,cheerSeconds)
 const shot=match()
 shot.me.x=11;shot.me.z=0
 shot.shoot(shot.me,0)
 for(let i=0;i<80;i++)shot.tick(k)
 assert.ok(shot.score[0]>0&&shot.cheer>0)
})