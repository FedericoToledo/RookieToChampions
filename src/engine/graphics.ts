export const profiles={
 Alta:{pixels:2560*1440,dpr:1.65,shadow:2048,reflection:true,aa:true,minScale:.78,
  description:'Modelos completos, sombras suaves, reflejos en el parquet y bordes suavizados.'},
 Media:{pixels:1440*810,dpr:1,shadow:1024,reflection:false,aa:false,minScale:.75,
  description:'Modelos completos y sombras simples, sin reflejos. La resolución se ajusta durante el partido.'},
 Baja:{pixels:960*540,dpr:.8,shadow:0,reflection:false,aa:false,minScale:.68,
  description:'Modelos y efectos livianos. Menor resolución, sin sombras dinámicas ni reflejos. El marcador conserva su nitidez.'}
}
export type Tier=keyof typeof profiles
export function tier(value:string|null):Tier{
 return value==='Alta'||value==='Baja'||value==='Media'?value:'Media'
}
export function initialTier(){
 const saved=localStorage.getItem('quality')
 if(saved)return tier(saved)
 const memory=(navigator as Navigator & {deviceMemory?:number}).deviceMemory
 const cores=navigator.hardwareConcurrency
 if(memory&&memory<=4||cores&&cores<=4)return 'Baja'
 return cores>=8&&memory&&memory>=8&&!matchMedia('(pointer:coarse)').matches?'Alta':'Media'
}
export function resolution(name:Tier,width:number,height:number,dpr:number){
 const profile=profiles[name]
 return Math.min(dpr,profile.dpr,Math.sqrt(profile.pixels/Math.max(1,width*height)))
}
