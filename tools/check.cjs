const assert=require('node:assert/strict'),fs=require('node:fs')
function check(path,game){
 const data=fs.readFileSync(path)
 assert.equal(data.toString('ascii',0,4),'glTF')
 assert.equal(data.readUInt32LE(8),data.length)
 const g=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)))
 assert.equal(g.skins[0].joints.length,65)
 assert.ok(g.animations[0].channels.length)
 const mesh=n=>g.meshes[g.nodes.find(node=>node.name===n).mesh]
 for(const [name,keys] of Object.entries({Cuerpo:['Delgado','Robusto'],Remera:['Delgado','Robusto','Pliegue','Extension'],Pantalon:['Delgado','Robusto','Pliegue','Extension'],Cabeza:['Barba','Corto']})){
  const m=mesh(name)
  for(const key of keys)assert.ok(m.extras.targetNames.includes(key),name+' '+key)
  for(const p of m.primitives){
   for(const attr of ['JOINTS_0','WEIGHTS_0','TEXCOORD_0'])assert.ok(g.accessors[p.attributes[attr]].count)
   if(name!=='Cabeza'){
    const mat=g.materials[p.material]
    assert.ok(mat.normalTexture && mat.pbrMetallicRoughness.baseColorTexture && mat.pbrMetallicRoughness.metallicRoughnessTexture)
   }
  }
 }
 if(game){
  assert.equal(g.animations[0].name,'Guardia')
  for(const name of ['Cara1','Cara2','OchoRemera','OchoPantalon'])assert.ok(g.textures.some(t=>t.name===name))
 }
 const count=g.meshes.flatMap(m=>m.primitives).reduce((sum,p)=>sum+g.accessors[p.indices].count/3,0)
 console.log(path,count+' triángulos')
 return count
}
const master=check('player/Plantel6/Plantel.glb',false)
const normal=check('public/models/plantel6.glb',true)
const lite=check('public/models/plantel6-lite.glb',true)
assert.ok(lite<normal&&normal<master)
if(fs.existsSync('work/Plantel6/Plantel.glb')){
 assert.equal(check('work/Plantel6/Plantel.glb',false),master)
 for(const f of ['Piel','PielNormal','PielRugosidad','Musculatura','Cuerpo-UV','Pantalon-UV','Remera-UV']){
  assert.ok(fs.readFileSync('work/Plantel6/'+f+'.png').equals(fs.readFileSync('player/Plantel6/'+f+'.png')),f+' difiere del mapa registrado')
 }
}
require('esbuild').buildSync({entryPoints:['src/engine/player.ts'],bundle:true,write:false})
