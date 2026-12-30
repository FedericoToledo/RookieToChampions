import {test} from 'node:test'
import assert from 'node:assert/strict'
import {approach,carry,slam} from '../src/engine/dunk.ts'
import {ball,flight,launch,basket,STEP,HEIGHT} from '../src/engine/physics.ts'

test('Liberaci?n centrada y cruce ?nico en 120 aproximaciones',()=>{
 for(const team of [0,1])for(const hand of [-1,1])for(const two of [true,false])
 for(const d of [.6,1.5,2.5])for(const angle of [-90,-45,0,45,90]){
  const rim=basket(team),a=angle*Math.PI/180
  const start={x:rim.x+(team?1:-1)*d*Math.cos(a),y:0,z:d*Math.sin(a)}
  const b=ball()
  for(let tick=0;tick<=48;tick++){
   const t=tick*STEP,p=approach(start,team,t)
   Object.assign(b,carry({...p,hand},t,two))
   assert.ok(Math.abs(b.x)<13.03&&p.y>=0)
  }
  assert.ok(Math.hypot(b.x-rim.x,b.z)<.001)
  launch(b,rim,HEIGHT,slam.crossing)
  assert.deepEqual(Array.from({length:90},()=>flight(b)).filter(Boolean),[team?-1:1])
 }
})