const fs=require('fs'),dir='work/Plantel6/',buf=fs.readFileSync(dir+'Plantel.glb')
const end=20+buf.readUInt32LE(12),g=JSON.parse(buf.toString('utf8',20,end))
function read(index) {
 const a=g.accessors[index],v=g.bufferViews[a.bufferView],pos=end+8+(v.byteOffset||0)+(a.byteOffset||0)
 const T={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
 return new T(buf.buffer,buf.byteOffset+pos,a.count*(a.type==='VEC2'?2:1))
}
for(const n of ['Cuerpo','Remera','Pantalon']){
 const p=g.meshes.find(m=>m.name.startsWith(n)).primitives[0],uv=read(p.attributes.TEXCOORD_0),idx=read(p.indices)

 const {PNG}=require('pngjs')
 const w=n==='Cuerpo'?2048:1536,canvas=new PNG({width:w,height:w})
 function line(i,j){
 let x=uv[2*i]*w,y=uv[2*i+1]*w,u=uv[2*j]*w,v=uv[2*j+1]*w
 let l=Math.ceil(Math.hypot(x-u,y-v))||1
 for(let k=0;k<=l;k++){
  const pos=(Math.floor(y+(v-y)*k/l)*w+Math.floor(x+(u-x)*k/l))*4
  canvas.data[pos]=23;canvas.data[pos+1]=141;canvas.data[pos+2]=166;canvas.data[pos+3]=185
 }
 }
 for(let i=0;i<idx.length;i+=3)for(let j=0;j<3;j++)line(idx[i+j],idx[i+(j+1)%3])
 fs.writeFileSync(dir+n+'-UV.png',PNG.sync.write(canvas))
 let m=g.materials[p.material];console.log(n,idx.length/3,m.normalTexture,m.pbrMetallicRoughness.metallicRoughnessTexture)
}
