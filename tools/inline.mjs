import {AnimationMixer, SRGBColorSpace, TextureLoader} from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

export async function cargarPlantel(base='./Plantel/') {
  const gltf=await new GLTFLoader().loadAsync(recursos[base+'Plantel.glb'])
  const cache=new Map(), loader=new TextureLoader()
  function textura(url) {
    if (!cache.has(url)) cache.set(url,loader.loadAsync(url).then(t=>{
      t.flipY=false
      t.colorSpace=SRGBColorSpace
      return t
    }).catch(e=>{cache.delete(url);throw e}))
    return cache.get(url)
  }
  return async function crearJugador({alturaCm=195,pesoKg=91,cara=0,equipo={}}={}) {
    if (![0,1,2].includes(cara)||![alturaCm,pesoKg].every(v=>Number.isFinite(v)&&v>0)) throw Error('Datos de jugador inválidos')
    const modelo=clone(gltf.scene)
    modelo.scale.multiplyScalar(alturaCm/178)
    const buscar=n=>modelo.getObjectByName(n)
    const pesoRelativo=pesoKg/(alturaCm/100)**2-24
    for(const nombre of ['Cuerpo','Remera','Pantalon','Cabeza']){
      const obj=buscar(nombre)
      obj.material=obj.material.clone()
      const valores={Robusto:pesoRelativo/6,Delgado:-pesoRelativo/4,Barba:+(cara===1),Corto:+(cara===2)}
      for(const [k,i] of Object.entries(obj.morphTargetDictionary))
        obj.morphTargetInfluences[i]=Math.min(1,Math.max(0,valores[k]??0))
    }
    buscar('Cabello').visible=cara===0
    if(cara) buscar('Cabeza').material.map=await textura(recursos[base+'Cara'+cara+'.png'])
    if(cara===2) buscar('Cuerpo').material.color.setRGB(1.23,1.32,1.26)
    let revision=0
    async function cambiarEquipo({remera,pantalon}={}) {
      const id=++revision
      const prendas=['Remera','Pantalon']
      const mapas=await Promise.all([remera,pantalon].map((url,i)=>url?textura(url):gltf.scene.getObjectByName(prendas[i]).material.map))
      if(id===revision) prendas.forEach((n,i)=>{buscar(n).material.map=mapas[i]})
    }
    await cambiarEquipo(equipo)
    const mixer=new AnimationMixer(modelo)
    mixer.clipAction(gltf.animations[0]).play()
    mixer.update(0)
    const huesos=buscar('Cuerpo').skeleton.bones.filter(b=>/UpLeg$|Spine2$/.test(b.name))
    const reposo=huesos.map(b=>b.quaternion.clone())
    const prendas=['Remera','Pantalon'].map(n=>({m:buscar(n),x:0,v:0}))
    let anterior=0
    function actualizar(delta) {
      mixer.update(delta)
      const dt=Math.min(.08,Math.max(.0001,delta))
      const flexion=Math.min(1,huesos.reduce((s,b,i)=>s+reposo[i].angleTo(b.quaternion),0)*.78)
      const impulso=Math.max(-1,Math.min(1,(flexion-anterior)/dt*.22))
      anterior=flexion
      for(let i=0;i<2;i++){
        const p=prendas[i]; if(delta===0){p.x=p.v=0;anterior=0} const objetivo=flexion*(i ? .44:.61)+impulso*.58
        const pasos=Math.ceil(dt*120), h=dt/pasos
        for(let j=0;j<pasos;j++){
          p.v+=((objetivo-p.x)*(i?145:220)-p.v*(i?13:17))*h
          p.x+=p.v*h
        }
        const m=p.m
        m.morphTargetInfluences[m.morphTargetDictionary.Pliegue]=Math.min(1,Math.max(0,p.x))
        m.morphTargetInfluences[m.morphTargetDictionary.Extension]=Math.min(1,Math.max(0,-p.x))
      }
    }
    return {modelo,mixer,cambiarEquipo,actualizar}
  }
}
