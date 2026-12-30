// Empaqueta el rig entregado en player sin alterar la escena de edición.
// Cada vértice elegido conserva exactamente sus pesos, UV y deltas de forma.
import fs from 'node:fs'
import {chromium} from 'playwright'
import {MeshoptSimplifier as meshopt} from 'meshoptimizer'
const base='player/Plantel11/'
const file=fs.readFileSync(base+'Plantel.glb')
const length=file.readUInt32LE(12)
const source=JSON.parse(file.subarray(20,20+length))
const bin=file.subarray(28+length)
const format={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}
const width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}
function array(info,type,count){
 const view=source.bufferViews[info.bufferView]
 return new format[type](bin.buffer,bin.byteOffset+(view.byteOffset??0)+(info.byteOffset??0),count)
}
function read(a){
 const n=width[a.type]
 if(!a.sparse)return array(a,a.componentType,a.count*n)
 const {indices,values,count}=a.sparse
 const data=new format[a.componentType](a.count*n),v=array(values,a.componentType,count*n)
 array(indices,indices.componentType,count).forEach((idx,k)=>data.set(v.subarray(k*n,k*n+n),idx*n))
 return data
}
await meshopt.ready
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 async function jpeg(name,bytes,size){
  const jpg=await page.evaluate(async ([data,size])=>{
   const img=new Image()
   img.src='data:image/png;base64,'+data
   await img.decode()
   const c=document.createElement('canvas')
   c.width=c.height=Math.min(size,img.naturalWidth)
   const ctx=c.getContext('2d')
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(img,0,0,c.width,c.height)
   return c.toDataURL('image/jpeg',.94).split(',')[1]
  },[bytes.toString('base64'),size])
  return Buffer.from(jpg,'base64')
 }
 for(const lite of [false,true]){
  const g=structuredClone(source)
  g.bufferViews=[]
  const parts=[]
  let bytes=0,total=0
  function add(data){
   const block=Buffer.from(data.buffer,data.byteOffset,data.byteLength)
   const index=g.bufferViews.push({buffer:0,byteLength:block.length,byteOffset:bytes})-1
   const padding=(4-block.length%4)%4
   parts.push(block,Buffer.alloc(padding))
   bytes+=block.length+padding
   return index
  }
  const arrays=new Map()
  const targets=lite?[4200,4600,10000,1450,2700,3900,520,690,300,540]:[7400,12000,21900,2400,4800,7100,990,1500,580,1250]
  for(const m of g.meshes)for(const p of m.primitives){
   const v=read(g.accessors[p.attributes.POSITION])
   const input=Uint32Array.from(read(g.accessors[p.indices]))
   // Las costuras UV de los rizos sin textura duplican sus polos.
   if(m.name==='Cabello'){
    const seen=new Map()
    for(let j=0;j<input.length;j++){
     const i=input[j],key=[0,1,2].map(k=>Math.round(v[i*3+k]*1e6)).join(',')
     if(!seen.has(key))seen.set(key,i)
     input[j]=seen.get(key)
    }
   }
   const [ids]=meshopt.simplify(input,v,3,targets.shift()*3,.035)
   const [remap,n]=meshopt.compactMesh(ids)
   total+=ids.length/3
   arrays.set(p.indices,Uint16Array.from(ids))
   for(const attr of [p.attributes,...(p.targets??[])])for(const index of Object.values(attr)){
    const a=g.accessors[index],data=read(a),stride=width[a.type]
    const compact=new data.constructor(n*stride)
    for(let j=0;j<remap.length;j++)if(remap[j]<n)for(let k=0;k<stride;k++)compact[remap[j]*stride+k]=data[j*stride+k]
    arrays.set(index,compact)
   }
  }
  for(const [idx,a] of g.accessors.entries()){
   const data=arrays.get(idx)??read(a)
   if(data instanceof Uint16Array)a.componentType=5123
   a.bufferView=add(data)
   delete a.byteOffset;delete a.sparse
   const n=width[a.type]
   a.count=data.length/n
   if(a.min&&arrays.has(idx)){
    a.min.fill(Infinity);a.max.fill(-Infinity)
    data.forEach((x,j)=>{const c=j%n;a.min[c]=Math.min(a.min[c],x);a.max[c]=Math.max(a.max[c],x)})
   }
  }
  const extras=['Cara1','Cara2','OchoRemera','OchoPantalon']
  for(const name of extras){
   const i=g.images.push({name})-1
   g.textures.push({source:i,name})
  }
  for(const im of g.images){
   const view=source.bufferViews[im.bufferView]
   const input=view?bin.subarray(view.byteOffset,view.byteOffset+view.byteLength):fs.readFileSync(base+im.name+'.png')
   const size=im.name.includes('Rugosidad')?512:im.name.startsWith('Cara')?768:1024
   im.bufferView=add(await jpeg(im.name,input,lite?size/2:size))
   im.mimeType='image/jpeg'
  }
  for(const node of g.nodes)node.name=node.name.replace('mixamorig1:','')
  g.animations[0].name='Guardia'
  g.buffers=[{byteLength:bytes}]
  const json=Buffer.from(JSON.stringify(g))
  const padded=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)])
  const words=(...args)=>Buffer.from(Uint32Array.from(args).buffer)
  const output=Buffer.concat([words(0x46546c67,2,28+padded.length+bytes,padded.length,0x4e4f534a),padded,words(bytes,0x004e4942),...parts])
  const path='public/models/plantel6'+(lite?'-lite':'')+'.glb'
  fs.writeFileSync(path,output)
  console.log(path,total,'triángulos',output.length,'bytes')
 }
}finally{await browser.close()}