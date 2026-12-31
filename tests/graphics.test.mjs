import test from 'node:test'
import assert from 'node:assert/strict'
import {profiles,tier,resolution} from '../src/engine/graphics.ts'

test('cada perfil limita la resolución del lienzo 3D en vertical y horizontal',()=>{
 for(const [w,h] of [[3840,2160],[390,844],[1200,720]]){
  const ratios=['Baja','Media','Alta'].map(name=>{
   const scale=resolution(name,w,h,3)
   assert.ok(w*h*scale**2<=profiles[name].pixels+1)
   return scale
  })
  assert.ok(ratios[0]<ratios[1]&&ratios[1]<ratios[2])
 }
 assert.equal(tier('inválido'),'Media')
 assert.equal(profiles.Baja.shadow,0)
 assert.ok(!profiles.Media.reflection&&profiles.Alta.reflection)
})
