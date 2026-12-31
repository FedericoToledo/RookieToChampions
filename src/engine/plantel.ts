import {neighborhoodCourt} from '../core/model.ts'
import {preloadEffects} from '../vfx/manager'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js'
import {clamp,type MatchConfig} from '../core/model'
import {teams} from '../data/clubs'
import {texture} from './court'

export async function loadAthlete(low:boolean){
 const name=low?'plantel6-lite.glb':'plantel6.glb'
 const uri=(globalThis as typeof globalThis & {ldbModels?:Record<string,string>}).ldbModels?.[name]??'/models/'+name
 const [response,effects]=await Promise.all([fetch(uri),preloadEffects(low)])
 if(!response.ok)throw Error('Falta '+name)
 const gltf=await new GLTFLoader().parseAsync(await response.arrayBuffer(),'')
 const maps:Record<string,T.Texture>={}
 const textures=gltf.parser.json.textures as {name?:string}[]
 await Promise.all(textures.map(async(t,index)=>{
  if(!t.name)return
  const map=await gltf.parser.getDependency('texture',index) as T.Texture
  map.colorSpace=T.SRGBColorSpace
  map.flipY=false
  maps[t.name]=map
 }))
 const clip=gltf.animations.find(c=>c.name==='Guardia')
 if(!clip||!maps.Cara1||!maps.Cara2)throw Error('Plantel 06 incompleto')
 return {scene:gltf.scene,clip,maps,low,effects}
}
export type Plantel=Awaited<ReturnType<typeof loadAthlete>>
export const names=(cfg:MatchConfig)=>[cfg.profile.last,'Paz','Acosta','Medina']
const numbers=[0,8,14,32]
const shoes=['#fff9ed','#152139','#ff5400','#b042ff','#ffb721','#02eaff']
function uniform(source:T.Texture,shorts:boolean,cfg:MatchConfig,i:number,low:boolean){
 const away=i>1,club=away?cfg.foe:cfg.team
 const team=teams.find(t=>t.name===club)
 const home=teams.find(t=>t.name===cfg.team)
 const clash=away&&home&&new T.Color(home.color).getHSL({h:0,s:0,l:0}).l>.8
 const color=neighborhoodCourt(cfg)?(away?'#952e22':'#85898e'):away?clash?'#141e37':'#f7f6ef':team?.color??'#133c88'
 const accent=neighborhoodCourt(cfg)&&!away?'#444950':away?team?.color??'#b3232d':team?.trim??'#ff7b29'
 const light=new T.Color(color).getHSL({h:0,s:0,l:0}).l>.62||color==='#fdb927'||color==='#facd08'
 const ink=light?'#131d33':'#ffffff'
 const size=low?512:1024
 const map=texture(size,size,ctx=>{
  ctx.scale(size/1024,size/1024)
  ctx.fillStyle=color;ctx.fillRect(0,0,1024,1024)
  if(!away&&club==='Boca Juniors'&&!shorts){
   ctx.fillStyle=accent;ctx.fillRect(0,225,1024,110)
  }
  for(const x of [256,768]){
   ctx.fillStyle=accent
   for(const dx of [-242,214])ctx.fillRect(x+dx,0,28,1024)
   ctx.fillStyle=ink
   for(const dx of [-214,207])ctx.fillRect(x+dx,0,7,1024)
   if(shorts){
    ctx.fillStyle=accent;ctx.fillRect(x-244,932,488,55)
    ctx.fillStyle=ink;ctx.fillRect(x-244,921,488,10)
    continue
   }
   ctx.strokeStyle=accent;ctx.lineWidth=17;ctx.lineJoin='round'
   ctx.strokeRect(x-143,-10,286,155)
   ctx.textAlign='center'
   ctx.fillStyle=!away&&club==='Boca Juniors'?'#002664':ink
   ctx.font='bold 67px Impact, Arial, sans-serif'
   const title=x===256?(club.length>13?team?.code??club:club):names(cfg)[i]
   ctx.fillText(title.toUpperCase(),x,304,365)
   ctx.fillStyle=ink;ctx.strokeStyle=light?'#fff':'#141622';ctx.lineWidth=11
   ctx.font='bold 300px Impact, Arial, sans-serif'
   const number=String(i===1&&cfg.profile.number===8?11:i?numbers[i]:cfg.profile.number)
   ctx.strokeText(number,x,605,285);ctx.fillText(number,x,605,285)
  }
  ctx.globalCompositeOperation='multiply'
  ctx.drawImage(source.image,0,0,1024,1024)
 })
 map.flipY=false
 return map
}

// El sombreado se define en la pose de enlace. Sigue la piel sin un segundo esqueleto.
// Repaint the cropped hair embedded in the head albedo, using bind-space contours.
function bald(mat:T.MeshStandardMaterial,face:number){
 mat.customProgramCacheKey=()=> 'scalp'+face
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 scalp;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nscalp=position;')
  shader.fragmentShader='varying vec3 scalp;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float front=smoothstep(0.012,0.092,scalp.z);
   float edge=1.579+0.109*front+0.045*smoothstep(-0.06,0.01,scalp.z)*(1.0-front);
   float cover=smoothstep(edge-0.015,edge+0.01,scalp.y);
   float grain=fract(sin(dot(floor(scalp*1850.0),vec3(12.98,78.23,31.92)))*43758.55);
   vec3 skin=diffuse*${face===2?'vec3(0.50,0.285,0.18)':'vec3(0.43,0.215,0.12)'};
   diffuseColor.rgb=mix(diffuseColor.rgb,skin*(0.97+0.06*grain),cover);
  `)
 }
}
function accessory(mat:T.MeshStandardMaterial,part:string){
 mat.customProgramCacheKey=()=>part
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 bindPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbindPoint=position;')
  const region=part==='vincha'?'bindPoint.y > 1.692 && bindPoint.y < 1.725':part==='manga'?'bindPoint.x > .28 && bindPoint.x < .65':'bindPoint.x > .575 && bindPoint.x < .64'
  shader.fragmentShader='varying vec3 bindPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nif('+region+') diffuseColor.rgb=vec3('+(part==='manga'?'.016,.02,.03':'.88,.89,.91')+');')
 }
}

// Shape the lower face in bind space, leaving the scalp and neck attachment intact.
function sculptHead(mesh:T.SkinnedMesh,id:number){
 const [jaw,cheek,chin,profile]=[
  [.22,.04,0,.003],[-.08,.15,-.003,.006],[-.17,-.06,-.012,.002],
  [.12,.14,.009,-.004],[-.09,.04,-.016,.009],[-.18,.11,-.005,.008]
 ][id-3]
 const geo=mesh.geometry=mesh.geometry.clone()
 const pos=geo.attributes.position
 const zone=(y:number,mid:number,width:number)=>Math.exp(-(((y-mid)/width)**2))
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  const front=T.MathUtils.smoothstep(z,-.018,.065)
  const lower=zone(y,1.578,.032),mid=zone(y,1.636,.025)
  pos.setXYZ(i,x*(1+front*(jaw*lower+cheek*mid)),
   y+front*chin*zone(y,1.553,.032),
   z+front*profile*(lower+mid*zone(x,0,.021)))
 }
 geo.computeVertexNormals()
 geo.computeBoundingSphere()
}

export function dress(asset:Plantel,cfg:MatchConfig,i:number){
 const p=cfg.profile,model=clone(asset.scene)
 const height=i?[0,205,201,184][i]:p.height,weight=i?[0,105,99,79][i]:p.weight
 const identity=i?[0,4,8,6][i]:p.face??0
 const face=identity%3
 const build=weight/(height/100)**2-24
 const values:Record<string,number>={Robusto:build/6,Delgado:-build/4,Barba:+(face===1),Corto:+(face===2)}
 const skin=i?[0,2,0,3][i]:p.skin
 const tone=[[1.42,1.53,1.58],[1,1,1],[.71,.62,.56],[.39,.34,.31]][skin]??[1,1,1]
 const hair=i?face===0?1:2:p.hair
 const gear=i?i===2?1:i===3?2:0:p.gear
 const bones:Record<string,T.Bone>={}
 const fabrics:T.SkinnedMesh[]=[]
 model.traverse(obj=>{
  if(obj instanceof T.Bone)bones[obj.name]=obj
  if(!(obj instanceof T.SkinnedMesh))return
  const mat:T.MeshStandardMaterial=obj.material=obj.material.clone()
  obj.frustumCulled=false;obj.receiveShadow=true;obj.castShadow=true
  if(obj.morphTargetDictionary)for(const [key,index] of Object.entries(obj.morphTargetDictionary as Record<string,number>)){
   obj.morphTargetInfluences![index]=clamp(values[key]??0,0,1)
  }
  if(obj.name==='Cabello'){
   obj.visible=hair===1||hair===0
   if(hair===1){
    const geo=obj.geometry=obj.geometry.clone()
    const pos=geo.attributes.position
    for(let n=0;n<pos.count;n++){
     const y=pos.getY(n),k=T.MathUtils.smoothstep(y,1.69,1.779)
     pos.setXYZ(n,pos.getX(n)*(1+.16*k),y+.032*k,pos.getZ(n)*(1+.14*k))
    }
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
   }
   }
  if(obj.name==='Cabeza'||obj.name==='Cuerpo'){
   mat.color.setRGB(tone[0],tone[1],tone[2])
   if(obj.name==='Cabeza'){
    if(identity>=3)sculptHead(obj,identity)
    if(face)mat.map=asset.maps['Cara'+face]
    if(hair===3)accessory(mat,'vincha')
    if(hair===4)bald(mat,face)
   }else{
    if(face===2)mat.color.multiply(new T.Color(1.23,1.32,1.26))
    if(gear)accessory(mat,gear===1?'manga':'puño')
   }
  }
  if(obj.name==='Remera'||obj.name==='Pantalon'){
   fabrics.push(obj)
   const shirt=obj.name==='Remera'
   mat.map=cfg.id==='exhibit'&&i===0?asset.maps[shirt?'OchoRemera':'OchoPantalon']:uniform(mat.map!,!shirt,cfg,i,asset.low)
  }
  if(obj.parent?.name==='Zapatilla'&&mat.name==='Cuero')mat.color.set(shoes[i?i%3:p.shoes])
 })
 model.scale.setScalar(height/178)
 model.updateMatrixWorld(true)
 return {model,bones,fabrics,scale:height/178}
}

export function folds(fabrics:T.SkinnedMesh[]){
 const springs=fabrics.map(mesh=>({mesh,x:0,v:0}))
 let prev=0
 return (flex:number,dt:number)=>{
  if(dt<=0)return
  const kick=clamp((flex-prev)*.22/dt,-1,1);prev=flex
  for(const spring of springs){
   const {mesh}=spring,top=mesh.name==='Remera'
   const goal=flex*(top?.61:.44)+kick*.58
   const n=Math.ceil(dt*120),step=dt/n
   for(let i=0;i<n;i++){
    spring.v+=((goal-spring.x)*(top?220:145)-spring.v*(top?17:13))*step
    spring.x+=spring.v*step
   }
   mesh.morphTargetInfluences![mesh.morphTargetDictionary!.Pliegue]=clamp(spring.x,0,1)
   mesh.morphTargetInfluences![mesh.morphTargetDictionary!.Extension]=clamp(-spring.x,0,1)
  }
 }
}