import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World} from '../src/engine/world.ts'
import {Controls} from '../src/engine/controls.ts'
import {defaultProfile} from '../src/core/model.ts'
import {handles} from '../src/engine/handling.ts'
function match(){
 const w=new World({mode:0,profile:defaultProfile,id:'1',level:80,difficulty:1,attrs:Array(30).fill(94),seconds:75,seed:142,score:[0,0],archetype:1})
 w.reset(0)
 w.me.cool=0
 return w
}
for(const h of handles)test(h.action,()=>{
 const w=match(),k=new Controls()
 k.press(h.key);w.tick(k)
 assert.equal(w.me.action,h.action)
 for(let i=0;i<90;i++){
  w.tick(k)
  assert.ok(Number.isFinite(w.b.x+w.b.z)&&w.b.y>=.129)
  assert.equal(w.owner,0)
 }
 assert.ok(w.me.pose<=0)
})
for(const [i,key] of [...'zxcvbn'].entries()){
 test('tiro '+key,()=>{
  const w=match(),k=new Controls()
  k.press(key);k.press('j');k.lift('j');w.tick(k)
  assert.equal(w.me.delivery,i+1)
  assert.equal(w.shot,0)
  for(let i=0;i<23;i++)w.tick(k)
  assert.ok(w.b.vy>0)
 })
 if(i<5)test('pase '+key,()=>{
  const w=match(),k=new Controls()
  k.press(key);k.press('k');w.tick(k)
  assert.equal(w.me.delivery,i+1)
  let floor=Infinity
  for(let j=0;j<100&&w.owner<0;j++){
   w.tick(k);floor=Math.min(floor,w.b.y)
  }
  if(!i)assert.ok(floor<.14)
  assert.equal(w.owner,1)
 })
}
