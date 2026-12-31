import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {build} from 'esbuild'

test('el barrio conserva el zoom del partido en vertical y horizontal',async()=>{
 const bundle=await build({entryPoints:['src/engine/camera.ts'],bundle:true,write:false,format:'esm'})
 const {broadcast}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
 for(const aspect of [390/844,844/390,820/600,16/9]){
  const cameras=[false,true].map(half=>{
   const cam=new PerspectiveCamera(35,aspect,.1,100)
   return {cam,draw:broadcast(cam,0,half)}
  })
  for(const [x,z,slow,flash] of [[4.5,1.3,0,0],[8,-2,0,0],[11,0,.3,0],[12,0,0,.25]]){
   const f={players:[{i:0,team:0,x,z,dir:1}],owner:0,b:{x:x+.3,y:1,z},slow,flash,elapsed:2}
   const heights=cameras.map(({cam,draw})=>{
    draw(f,.1)
    return new Vector3(x,1.88,z).project(cam).y-new Vector3(x,0,z).project(cam).y
   })
   assert.ok(heights[0]>0)
   assert.equal(heights[0],heights[1])
  }
 }
})
