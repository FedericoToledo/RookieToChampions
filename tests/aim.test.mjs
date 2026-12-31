import test from 'node:test'
import assert from 'node:assert/strict'
import {aimRate,World} from '../src/engine/world.ts'
import {basket,STEP} from '../src/engine/physics.ts'
import {defaultProfile} from '../src/core/model.ts'
import {Controls} from '../src/engine/controls.ts'

test('puntería gradual hacia el aro correcto y sin penalización al frenar',()=>{
 for(const team of [0,1]){
  const rate=(d,pace=0)=>aimRate({team,x:basket(team).x+(team?d:-d),z:0,pace})
  assert.equal(rate(1),1)
  assert.equal(rate(6.75),1)
  assert.ok(rate(7)<rate(12)&&rate(12)<rate(20))
  assert.equal(rate(24.9),4)
  assert.ok(rate(12,2)>rate(12,1)&&rate(12,1)>rate(12))
 }
})
test('la carga usa la distancia cada tick sin saltos al detenerse',()=>{
 const w=new World({id:'test',mode:0,profile:defaultProfile,attrs:Array(30).fill(84),score:[0,0],level:84,archetype:1,seed:42,difficulty:1,seconds:60})
 w.reset(0);w.me.x=-10
 const k=new Controls()
 k.press('j');k.press('shift');k.press('d')
 for(let n=0;n<6;n++){
  if(n===3){k.lift('shift');k.lift('d')}
  const previous=w.charge
  w.tick(k)
  assert.ok(Math.abs(w.charge-previous-STEP*aimRate(w.me))<1e-8)
  assert.equal(w.me.pace,n<3?1:0)
 }
})

test('el tirador quieto mantiene la postura hasta soltar y los flashes continúan',()=>{
 const w=new World({id:'test',mode:0,profile:defaultProfile,attrs:Array(30).fill(84),score:[0,0],level:84,archetype:1,seed:42,difficulty:1,seconds:60})
 w.reset(0);w.me.x=5;w.players.slice(2).forEach(p=>p.x=-10)
 const k=new Controls();k.press('j')
 for(let n=0;n<160;n++)w.tick(k)
 assert.equal(w.charge,1.1);assert.equal(w.owner,0)
 k.lift('j');w.tick(k);assert.equal(w.shot,0)
 w.dunk=true;w.value=2;w.resolve(true)
 const start=w.elapsed
 for(let n=0;n<180;n++)w.tick(k)
 assert.ok(w.fx.cues.some(c=>c.time>start+1&&['superflash','camara'].includes(c.id)))
})

for(const twice of [false,true])test(twice?'doble toque desplaza al tirador y lanza una sola vez':'un toque breve lanza sin finta',()=>{
 const w=new World({id:'test',mode:0,profile:defaultProfile,attrs:Array(30).fill(84),score:[0,0],level:84,archetype:1,seed:42,difficulty:1,seconds:60})
 w.reset(0);Object.assign(w.me,{x:5,z:0});w.players.slice(2).forEach(p=>p.x=-10)
 const k=new Controls(),step=n=>{for(let i=0;i<n;i++)w.tick(k)}
 const tap=()=>{k.press('j');step(4);k.lift('j');step(1)}
 tap();step(10)
 if(twice){
  tap();assert.equal(w.me.action,'lateral');assert.equal(w.attempts,0)
  step(49);assert.ok(Math.abs(w.me.z)>.25)
 }else{step(22);assert.equal(w.me.z,0)}
 assert.equal(w.shot,0);assert.equal(w.attempts,1)
})
