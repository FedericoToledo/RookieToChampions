import * as T from 'three'

export const ballFile='pelota_uv_limpia_1200x600.png'
export function basketball(gl:T.WebGLRenderer){
 const url=(globalThis as typeof globalThis & {ldbModels?:Record<string,string>}).ldbModels?.[ballFile]??'/models/'+ballFile
 const map=new T.TextureLoader().load(url)
 map.colorSpace=T.SRGBColorSpace
 map.wrapS=T.RepeatWrapping
 map.wrapT=T.ClampToEdgeWrapping
 map.repeat.set(1,1)
 map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter
 map.magFilter=T.LinearFilter
 map.anisotropy=Math.min(4,gl.capabilities.getMaxAnisotropy())
 // SphereGeometry already unwraps longitude to U and latitude to V.
 const geometry=new T.SphereGeometry(.13,28,20)
 const material=new T.MeshStandardMaterial({map,metalness:0,roughness:.65})
 return new T.Mesh(geometry,material)
}
