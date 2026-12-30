import fs from 'node:fs'
import * as T from 'three'
import {FBXLoader} from 'three/examples/jsm/loaders/FBXLoader.js'

// Use the target skeleton's reference pose, including its rotated armature.
const file=fs.readFileSync('public/models/plantel6.glb')
const {nodes}=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)))
const target=nodes.map(n=>{
 const bone=new T.Bone()
 bone.name=n.name
 if(n.rotation)bone.quaternion.fromArray(n.rotation).normalize()
 return bone
})
nodes.forEach((n,i)=>n.children?.forEach(j=>target[i].add(target[j])))
const world=b=>b.getWorldQuaternion(new T.Quaternion())
function bake(name){
 const data=fs.readFileSync('materiales/'+name+'.fbx')
 const model=new FBXLoader().parse(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'')
 const clip=model.animations[0],mixer=new T.AnimationMixer(model)
 const reference=new Map()
 model.traverse(b=>{
  const id=b.name.replace(/^mixamorig\d*/,'')
  if(!/^(Hips|Spine[12]?|Neck|Head|(Left|Right)(UpLeg|Leg|Foot|ToeBase|Shoulder|Arm|ForeArm|Hand))$/.test(id))return
  const dest=target.find(t=>t.name===id)
  reference.set(dest,{source:b,offset:world(b).invert().multiply(world(dest)),keys:[]})
 })
 if(reference.size!==22)throw Error('Incomplete rig '+reference.size)
 const motion=clip.tracks.find(t=>t.name.endsWith('Hips.position'))
 const stride=Math.hypot(motion.values.at(-1)-motion.values[2],motion.values.at(-3)-motion.values[0])/100
 const frames=Math.round(clip.duration*30)
 mixer.clipAction(clip).play()
 for(let i=0;i<frames;i++){
  mixer.setTime(i/30)
  const pose=new Map()
  for(const [bone,{source,offset}] of reference)pose.set(bone,world(source).multiply(offset))
  for(const [bone,{keys}] of reference){
   const parent=pose.get(bone.parent)??world(bone.parent)
   const local=parent.clone().invert().multiply(pose.get(bone)).normalize()
   keys.push(...local.toArray().map(n=>+n.toFixed(5)))
  }
 }
 return {frames,stride,tracks:Object.fromEntries([...reference].map(([b,r])=>[b.name,r.keys]))}
}
fs.writeFileSync('src/engine/mixamo.json',JSON.stringify({run:bake('Running'),sprint:bake('Fast Run'),shuffle:bake('defense Sidestep')}))
