import {test} from 'node:test'
import assert from 'node:assert/strict'
import {library,releaseTime,gesture} from '../src/engine/acro.ts'
import {World} from '../src/engine/world.ts'
import {Controls} from '../src/engine/controls.ts'
import {defaultProfile} from '../src/core/model.ts'
import {RIM,STEP} from '../src/engine/physics.ts'

for(const [index,m] of library.entries())test(m.id,()=>{
 const id=10+index,n=Math.round(releaseTime(id)/STEP)
 for(const [dx,z] of [[1.8,0],[.1,2], [1,-1.5],[.6,0],[2.45,0],[6.5,0],[4.5,-4.5]]){
  const w=new World({mode:2,profile:defaultProfile,id:'1',level:80,difficulty:1,attrs:Array(30).fill(94),seconds:75,seed:142,score:[0,0],archetype:1})
  const input=new Controls()
  w.me.x=RIM-dx;w.me.z=z;w.trick=id;w.shoot(w.me,0,false,true)
  let max=0
  for(let i=1;i<=n+84;i++){
   w.tick(input)
   if(i<=n){
    assert.equal(w.score[0],0)
    max=Math.max(max,w.b.x)
    assert.ok(Number.isFinite(w.b.y)&&w.b.y>0)
   }
   if(i===n)assert.ok(Math.hypot(w.b.x-RIM,w.b.z)<.001)
  }
  assert.ok(id===26?Math.abs(max-13.05)<1e-6:max<13.03,'board '+max)
  assert.equal(w.score[0],2)
  assert.equal(w.me.y,0)
  for(const name of ["release","score","landing","recovered"])assert.equal(w.events.history.filter(e=>e===name).length,1)
 }
 const end=gesture(id,releaseTime(id))
 assert.equal(end.u,1)
 assert.ok(Math.abs(end.rotation.w)>.999||id===20)
})

function match(){
 const w= new World({mode:0,profile:defaultProfile,id:'1',level:80,difficulty:1,attrs:Array(30).fill(94),seconds:75,seed:73,score:[0,0],archetype:1})
 w.reset(0)
 return w
}
test('El bloqueo interrumpe el agarre sin anotar',()=>{
 const w=match(),k=new Controls()
 w.me.x=11;w.me.z=0;w.hot=3;w.shoot(w.me,0)
 for(let i=0;i<48;i++)w.tick(k)
 Object.assign(w.players[2],{x:RIM,z:0,y:1.1,vy:0})
 w.tick(k)
 assert.equal(w.shot,-1)
 assert.equal(w.me.action,'rechazo')
 assert.equal(w.dunk,false)
 assert.equal(w.score[0],0)
})
test('Pase con turbo al receptor cercano inicia la recepcion acrobatica',()=>{
 const w=match(),k=new Controls()
 Object.assign(w.me,{x:7,z:0})
 Object.assign(w.players[1],{x:11,z:.5})
 k.press('shift');k.press('k');w.tick(k)
 assert.equal(w.trick,28)
 assert.equal(w.shot,1)
 assert.ok(w.b.x<8)
 for(let i=0;i<240;i++)w.tick(k)
 assert.equal(w.score[0],2)
 assert.equal(w.players[1].y,0)
})
test('Las vueltas completas conservan su sentido y recorrido',()=>{
 for(const id of [13,18,25,21,22]){
  const m=library[id-10]
  let total=0,last=gesture(id,0).rotation
  for(let i=1;i<=240;i++){
   const q=gesture(id,releaseTime(id)*i/240).rotation
   total+=q.angleTo(last);last=q
  }
  assert.ok(Math.abs(total-2*Math.PI*Math.abs(m.spin||m.flip))<.00001)
 }
})

test('El concurso sustituye la patada sin espacio por una volcada segura',()=>{
 const w=new World({mode:2,profile:defaultProfile,id:'1',level:80,difficulty:1,attrs:Array(30).fill(94),seconds:75,seed:142,score:[0,0],archetype:1})
 w.me.x=RIM-.6;w.me.z=0;w.trick=27
 w.shoot(w.me,0)
 assert.equal(w.trick,10)
})
