import * as T from 'three'
import manifest from './manifest.json'
import {limit,cueAge,type Cue} from './events'

const directional=new Set(['choque_lateral_aire','choque_lateral_fuerte','choque_lateral_electrico','humo_choque_lateral'])
export const registry=manifest.atlases[0].effects.map(e=>({
 ...e,index:0,flat:false,layer:e.row<2?2:3,duration:e.frames.length/e.fps,
 size:[1.35,1.75,1.6,2,1.65,2.2,1.6,1.9,2.65,1.35,1.7,2,2.2,2.4,2.6,1.6,1.6,1.4,1.9,2.45,2.7,3,2.2,3,2.9,3.7,4.6][e.row],
 pivot:[.77,.71,.74,.75,.5,.5,.5,.75,.8,.5,.5,.5,.5,.5,.8,.5,.78,.5,.5,.5,.5,.5,.5,.5,.5,.5,.5][e.row]
}))
const byName=new Map(registry.map(e=>[e.id,e]))
type Atlas={map:T.Texture,rects:T.Vector4[]}
const loaded:Partial<Record<"lite"|"full",Promise<Atlas[]>>>={}
export function preloadEffects(low=false){
 const key=low?'lite':'full'
 return loaded[key]??=Promise.all(manifest.atlases.map(async a=>{
  const file='vfx/'+a.file
  const url=(globalThis as typeof globalThis & {ldbModels?:Record<string,string>}).ldbModels?.[file]??'/'+file
  const image=await new T.ImageLoader().loadAsync(url)
  const rects=Array.from({length:a.effects.length*12},(_,n)=>new T.Vector4(n%12/12,1-(1+Math.floor(n/12))/a.effects.length,1/12,1/a.effects.length))
  let source:HTMLCanvasElement|HTMLImageElement=image
  if(low){
   const small=document.createElement('canvas')
   small.width=image.width/2;small.height=image.height/2
   small.getContext('2d')!.drawImage(image,0,0,small.width,small.height)
   source=small
  }
  const map=new T.Texture(source)
  map.colorSpace=T.SRGBColorSpace
  map.minFilter=map.magFilter=T.LinearFilter
  map.generateMipmaps=false;map.needsUpdate=true
  return {map,rects}
 })).catch(error=>{delete loaded[key];throw error})
}
export type Atlases=Awaited<ReturnType<typeof preloadEffects>>
export class VFXManager{
 private geometry=new T.PlaneGeometry(1,1)
 private slots:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>[]=[]
 private axis=new T.Vector3()
 private assets:Atlases
 constructor(scene:T.Scene,assets:Atlases,gl:T.WebGLRenderer){
  this.assets=assets
  for(const a of assets)gl.initTexture(a.map)
  for(let i=0;i<limit;i++){
   const mat=new T.ShaderMaterial({
    transparent:true,depthTest:true,depthWrite:false,toneMapped:false,
    uniforms:{sheet:{value:assets[0].map},rect:{value:new T.Vector4()},opacity:{value:1},pivot:{value:.5}},
    vertexShader:`varying vec2 v; uniform float pivot;
    void main(){v=uv;vec3 p=position;p.y+=pivot-.5;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec2 v;uniform sampler2D sheet;uniform vec4 rect;uniform float opacity;
    void main(){
     vec4 tex=texture2D(sheet,rect.xy+v*rect.zw);
     vec2 edge=min(v,1.-v);
     float mask=smoothstep(.001,.022,min(edge.x,edge.y));
     if(rect.y<.07)mask*=smoothstep(.0,.28,min(edge.x,edge.y));
     float a=tex.a*smoothstep(.042,.165,tex.a)*opacity*mask;
     if(a<.014)discard;
     gl_FragColor=vec4(tex.rgb*1.48,a);
     #include <colorspace_fragment>
    }`
   })
   const mesh=new T.Mesh(this.geometry,mat)
   mesh.visible=false;scene.add(mesh);this.slots.push(mesh)
  }
 }
 draw(cues:readonly Cue[],now:number,cam:T.Camera,enabled=true){
  let n=0
  if(enabled)for(const cue of cues){
   const e=byName.get(cue.id),age=cueAge(cue,now)
   if(!e||age<0||age>=e.duration)continue
   const slot=this.slots[n++],u=slot.material.uniforms
   const frame=Math.min(e.frames.length-1,Math.floor(age*e.fps+1e-6))
   const atlas=this.assets[e.index]
   const camera=e.row>=25
   slot.material.blending=camera?T.AdditiveBlending:T.NormalBlending
   u.sheet.value=atlas.map
   u.rect.value.copy(atlas.rects[e.frames[frame]])
   u.opacity.value=Math.min(1,(e.duration-age)*e.fps)*(e.flat?.79:.91)
   u.pivot.value=e.pivot
   slot.visible=true;slot.renderOrder=4+e.layer
   slot.position.set(cue.x,e.flat?.049+.001*n:cue.y,cue.z)
   slot.scale.setScalar(e.size*cue.size)
   {
    slot.scale.y*=camera?1/3:e.row>=20?.56:126/300
    if(e.row<2 && Math.cos(cue.angle)<0)slot.scale.x*=-1
   }
   if(e.flat)slot.rotation.set(-Math.PI/2,0,-cue.angle)
   else{
    slot.quaternion.copy(cam.quaternion)
    if(directional.has(e.id)){
     this.axis.set(Math.cos(cue.angle),0,Math.sin(cue.angle)).transformDirection(cam.matrixWorldInverse)
     slot.rotateZ(Math.atan2(this.axis.y,this.axis.x))
    }
   }
   if(n===limit)break
  }
  for(;n<limit;n++)this.slots[n].visible=false
 }
 dispose(){
  for(const s of this.slots){s.removeFromParent();s.material.dispose()}
  this.geometry.dispose()
  for(const a of this.assets)a.map.dispose()
 }
}