import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

function load(file){
 const bytes=readFileSync('public/models/'+file+'.glb')
 assert.equal(bytes.toString('ascii',0,4),'glTF')
 assert.equal(bytes.readUInt32LE(4),2)
 assert.equal(bytes.length,bytes.readUInt32LE(8))
 const glb=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)))
 const skeleton=glb.skins[0].joints.map(i=>glb.nodes[i].name)
 const surfaces=glb.meshes.flatMap(m=>m.primitives)
 const bin=28+bytes.readUInt32LE(12)
 for(const p of surfaces){
  const n=glb.accessors[p.attributes.POSITION].count
  for(const semantic of ['JOINTS_0','WEIGHTS_0','POSITION','NORMAL'])
   assert.equal(glb.accessors[p.attributes[semantic]].count,n,semantic)
  if(glb.materials[p.material].pbrMetallicRoughness.baseColorTexture)
   assert.equal(glb.accessors[p.attributes.TEXCOORD_0].count,n)
  for(const morph of p.targets??[])for(const index of Object.values(morph))
   assert.equal(glb.accessors[index].count,n)
  const a=glb.accessors[p.indices],view=glb.bufferViews[a.bufferView]
  assert.equal(a.componentType,5123)
  for(let i=0;i<a.count;i++)assert.ok(bytes.readUInt16LE(bin+view.byteOffset+i*2)<n)
 }
 for(const name of ['Cabeza','Cabello','Cuerpo','Remera','Pantalon','Zapatilla','Media'])
  assert.ok(glb.nodes.some(n=>n.name===name&&n.skin===0))
 for(const name of ['Cara0','Cara1','Cara2','Piel','PielNormal','PielRugosidad','Remera','Pantalon','OchoRemera','OchoPantalon','TejidoNormal','TejidoRugosidad']){
  const im=glb.images.find(i=>i.name===name)
  assert.ok(glb.bufferViews[im.bufferView].byteLength>500,name)
 }
 for(const name of ['Pantalon','Remera']){
  const mesh=glb.meshes[glb.nodes.find(n=>n.name===name).mesh]
  assert.deepEqual(mesh.extras.targetNames,['Robusto','Delgado','Pliegue','Extension'])
 }
 assert.ok(glb.animations.some(a=>a.name==='Guardia'&&a.channels.length>0))
 return {skeleton,triangles:surfaces.reduce((n,v)=>n+glb.accessors[v.indices].count/3,0)}
}
test('Plantel 06 en ambas calidades conserva esqueleto, texturas, animación y formas',()=>{
 const high=load('plantel6'),low=load('plantel6-lite')
 assert.deepEqual(low.skeleton,high.skeleton)
 assert.equal(high.skeleton.length,65)
 for(const joint of ['Spine','Head','LeftArm','RightHand','LeftHandMiddle1','LeftUpLeg','RightLeg','LeftFoot'])assert.ok(high.skeleton.includes(joint))
 assert.ok(high.triangles>=20000&&high.triangles<=60000)
 assert.ok(low.triangles<high.triangles*.5)
})