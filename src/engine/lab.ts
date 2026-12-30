import {VFXManager,registry} from '../vfx/manager'
import {handles,startHandle} from './handling'
import {library,releaseTime,rigOptions} from './acro'
import {rimGrip} from './dunk'
import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {court,sphereMap} from './court'
import {player} from './player'
import {loadAthlete} from './plantel'
import {World} from './world'
import {Controls} from './controls'
import {exhibitConfig} from './showcase'
import {tricks} from '../minigames/rules'
import {RIM} from './physics'

const el=(id:string)=>document.getElementById(id) as HTMLInputElement
async function start(){
 const asset=await loadAthlete(true)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.05,100)
 const renderer=new T.WebGLRenderer({antialias:true})
 const fx=new VFXManager(scene,asset.effects,renderer)
 const select=document.querySelector<HTMLSelectElement>('#effect')!
 for(const e of registry)select.add(new Option(e.id,e.id))
 document.body.append(renderer.domElement)
 const orbit=new OrbitControls(cam,renderer.domElement)
 orbit.target.set(11.6,2.65,0)
 function view(front=false){cam.position.set(front?16:11,2.6,front?2:8.6);orbit.update()}
 view()
 el('side').onclick=()=>view()
 el('front').onclick=()=>view(true)
 window.onresize=()=>{renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
 window.dispatchEvent(new Event('resize'))
 scene.background=new T.Color(0x182438)
 scene.add(new T.HemisphereLight(0xffffff,0xffdec7,1.8))
 const sun=new T.DirectionalLight(0xffffff,2);sun.position.set(4,8,5);scene.add(sun)
 const {rims}=court(scene,10,true,false,'','#156798')
 const ball=new T.Mesh(new T.SphereGeometry(.13,28,20),new T.MeshStandardMaterial({map:sphereMap()}))
 scene.add(ball)
 const move=el('move') as unknown as HTMLSelectElement
 tricks.slice(0,7).forEach((name,i)=>move.add(new Option(name,String(i))))
 library.forEach((m,j)=>move.add(new Option(m.name,String(j+10))))
 for(const [i,name] of ['Carrera','Turbo','Pique derecho','Pique izquierdo','Frenada y giro','Cruce','Entre piernas','Por la espalda'].entries())move.add(new Option(name,String(30+i)))
 handles.forEach((m,i)=>move.add(new Option(m.name,String(38+i))))
 const passes=['Pase de pecho','Pase picado','Pase alto','Pase a una mano','Pase por la espalda','Pase en salto']
 const shots=['Suspension','Fadeaway','Stepback shot','Gancho','Bandeja derecha','Bandeja izquierda','Bandeja invertida','Triple']
 passes.forEach((m,i)=>move.add(new Option(m,String(50+i))))
 shots.forEach((m,i)=>move.add(new Option(m,String(60+i))))
 ;['Defensa baja','Trote','Salto vertical','Salto en carrera','Salto con turbo'].forEach((m,i)=>move.add(new Option(m,String(70+i))))
 move.value=({ '#defensa':'70','#trote':'71','#carrera':'30','#turbo':'31' } as Record<string,string>)[location.hash]??'1'
 const paths=[0xffa739,0x4fffd9].map(color=>{
  const line=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color}))
  scene.add(line);return line
 })
 const speed=el('speed')
 let manualSpeed=false
 speed.addEventListener('change',()=>{manualSpeed=true})
 function defaultSpeed(){
  if(!manualSpeed)speed.value=(+move.value<32||+move.value===71)&&!select.selectedIndex?'1':'0.5'
 }
 move.addEventListener('change',defaultSpeed)
 const defaults=library.map(m=>({...m}))
 const fields=[
  ['height','Altura',1.5,4,.05],['seconds','Vuelo',.8,2.8,.05],['hang','Suspender',0,1,.05],
  ['flip','Frontal',-3,3,1],['spin','Vertical',-3,3,1],['roll','Lateral',-3,3,1],
  ['angular','Rapidez',.95,1.6,.05],['grip','Agarre',.1,.23,.01],['impact','Impacto',.7,1.65,.05]
 ] as const
 function parameters(){
  const m=library[+move.value-10],panel=el('params')
  panel.replaceChildren()
  if(!m){panel.textContent='Elegir una especial para editar sus curvas.';return}
  const key='lab.v1.'+m.id
  let data:Record<string,number>={}
  try{data=JSON.parse(localStorage.getItem(key)??'{}')??{}}catch{}
  for(const [prop,text,min,max,step] of fields){
   if(Number.isFinite(data[prop])&&data[prop]>=min&&data[prop]<=max)m[prop]=data[prop]
   const row=document.createElement('label'),slider=document.createElement('input')
   Object.assign(slider,{type:'range',min,max,step,value:m[prop]})
   const caption=document.createElement('span')
   slider.oninput=()=>{caption.textContent=text+' '+slider.value}
   caption.textContent=text+' '+slider.value
   slider.onchange=()=>{m[prop]=+slider.value;refresh()}
   row.append(caption,slider);panel.append(row)
  }
  const save=document.createElement('button'),reset=document.createElement('button')
  save.textContent='Guardar';reset.textContent='Restaurar'
  save.onclick=()=>{localStorage.setItem(key,JSON.stringify(m));save.textContent='Guardado'}
  reset.onclick=()=>{localStorage.removeItem(key);Object.assign(m,defaults[+move.value-10]);parameters();refresh()}
  panel.append(save,reset)
 }
 const rates:number[]=[]
 const frames:Array<()=>void>=[]
 let group:T.Group,helper:T.SkeletonHelper
 function record(){
  if(group){
   scene.remove(group)
   if(helper){scene.remove(helper);helper.dispose()}
   group.traverse(obj=>{if(obj instanceof T.Mesh){
    if(obj instanceof T.SkinnedMesh)obj.skeleton.dispose()
    else obj.geometry.dispose()
    for(const mat of [obj.material].flat()){
     if(mat.map instanceof T.CanvasTexture)mat.map.dispose()
     mat.dispose()
    }
   }})
  }
  let worstPalm=-1,worstFinger=-1
  const trajectory:T.Vector3[][]=[[],[]]
  frames.length=0;rates.length=0
  group=new T.Group();scene.add(group)
  const id=+move.value,pass=id>=50&&id<60,shot=id>=60&&id<70,natural=id>=70
  el('jumpStat').parentElement!.hidden=id<72
  el('jumpStat').parentElement!.style.display=id>=72?'block':'none'
  const preview=registry.find(e=>e.id===select.value)
  ball.visible=!preview
  el('fxInfo').textContent=''
  if(preview){
   group=new T.Group()
   const point={x:10,y:preview.flat?.05:1.75,z:0,time:0,angle:0,id:preview.id,size:1}
   const list=[point]
   orbit.target.set(10,point.y,0)
   cam.position.set(10,preview.flat?3.2:2,preview.flat?2:3.85)
   orbit.update()
   el('frame').max=String(preview.frames.length-1)
   for(let f=0;f<preview.frames.length;f++)frames.push(()=>{
    fx.draw(list,f/preview.fps,cam,el('vfx').checked)
    el('status').textContent=point.id+' | '+preview.fps+' FPS'
    el('fxInfo').textContent='Fila '+preview.row+' | Cuadro '+f+' / '+(preview.frames.length-1)+'\nXYZ 10, '+point.y+', 0\nPivote 0.5, '+preview.pivot
   })
   return
  }
  const w=new World({...exhibitConfig,mode:pass?0:2,score:[0,0],seconds:75})
  const i=(el('person') as unknown as HTMLSelectElement).selectedIndex
  const stage=new T.Scene(),pose=player(stage,asset,i,w.cfg)
  group.add(...stage.children.slice())
  helper=new T.SkeletonHelper(group);scene.add(helper)
  const angle=+el('angle').value*Math.PI/180,d=+el('distance').value
  orbit.target.x=RIM-.5*d*Math.cos(angle)
  orbit.target.z=.5*d*Math.sin(angle)
  orbit.update()
  const run=natural||id>=30&&id<50,dribble=run&&!natural&&![30,31,34].includes(+move.value)
  if(run){
   const locomotion=id===30||id===31||id===71
   orbit.target.set(9,id===70?.86:locomotion?1:natural?1.64:1.12,0)
   cam.position.set(9.92,1.38,id===70?3.35:locomotion?3.8:natural?5.1:3.05)
   orbit.update()
  }
  w.me.x=RIM-d*Math.cos(angle);w.me.z=d*Math.sin(angle)
  if(run){
   w.me.ratings.jump=+el('jumpStat').value
   w.me.x=-7;w.me.z=0;w.me.pose=0;w.me.hand=+move.value===33?-1:1
  }else if(pass){
   w.reset(0);w.me.x=8;w.me.z=0
   Object.assign(w.players[1],{x:11.8,z:1,think:2,tx:11.8,tz:1})
   w.me.bounce=.5;w.sync(w.me);w.pass(w.me,false,id-50)
   orbit.target.set(9.4,1.4,0)
   cam.position.set(10.5,1.6,5.2);orbit.update()
  }else if(shot){
   if(id===60)w.me.x=8.7
   if(id===67)w.me.x=5.2
   orbit.target.set((w.me.x+RIM)*.5,2.2,0)
   cam.position.set(orbit.target.x,2.4,id===67?10:7);orbit.update()
   w.shoot(w.me,0,false,false,id===67?0:id-60)
  }else{w.trick=+move.value;w.shoot(w.me,0,false,true)}
  const input=new Controls(),objects:T.Object3D[]=[group.children[0],ball,...group.children.slice(1)]
  group.traverse(o=>{if(o instanceof T.Bone)objects.push(o)})
  const release=Math.round(60*releaseTime(w.trick)),end=pass?42:shot?105:id===70?242:run?120:release+48
  el('frame').max=String(end)
  for(let f=0;f<=end;f++){
   if(run){
    w.fx.tick(f/60)
    if(natural&&f===30&&id>=72)w.jump(w.me,'tapa')
    if(!natural&&f===28&&+move.value>=38)startHandle(w.me,+move.value-38)
    if(f===40&&+move.value>=35&&+move.value<38){
     w.me.cross=+move.value-35;w.me.hand*=-1;w.pose(w.me,'cruce',.35)
    }
    const dir=+move.value===34&&f>50?-1:1
    for(let k=0;k<2;k++){
     w.me.pose-=1/120
     w.run(w.me,id===70||id===72?0:id===71?.56:dir,0,id===31||id===74)
     w.integrate(w.me)
     w.me.bounce=(w.me.bounce+(2.1+.085*Math.abs(w.me.vx))/120)%1
    }
    w.sync(w.me)
    if(!dribble){w.b.y=1.45;w.b.x=w.me.x+2;w.b.z=0}
   }else if(f){w.tick(input);w.tick(input)}
   ball.visible=!run||dribble
   ball.position.set(w.b.x,w.b.y,w.b.z)
   pose(w.me,f/60,dribble,w.trick,0,ball.position,id===70?2:run?i:w.owner)
   if(run){
    for(const side of ['Left','Right']){
     const get=(name:string)=>group.getObjectByName(side+'Hand'+name)!.getWorldPosition(new T.Vector3())
     const axis=get('Middle1').sub(get('')).normalize()
     const thumb=get('Index1').sub(get('Pinky1')).normalize()
     const normal=axis.clone().cross(thumb).normalize().multiplyScalar(side==='Left'?1:-1)
     worstPalm=Math.max(worstPalm,normal.y)
     worstFinger=Math.max(worstFinger,axis.y)
    }
   }
   trajectory[0].push(ball.position.clone())
   trajectory[1].push(group.getObjectByName('Hips')!.getWorldPosition(new T.Vector3()))
   rates[f]=w.playbackRate
   const net=w.net,impact=library[w.trick-10]?.impact??1
   const transforms=objects.map(o=>({p:o.position.clone(),q:o.quaternion.clone()}))
   const shadows=group.children.slice(1).map(o=>(o as T.Mesh<T.BufferGeometry,T.Material>).material)
   const alpha=shadows.map(m=>m.opacity)
   const errors=['Left','Right'].map(side=>{
    const point=group.getObjectByName(side+'HandMiddle1')!.getWorldPosition(new T.Vector3())
    if(!shot&&!pass&&f>=release+6&&f<=release+9){
     const grip=rimGrip(0,w.trick===20?(side==='Left'?'Right':'Left'):side)
     return Math.round(100*point.distanceTo(new T.Vector3(grip.x,grip.y,grip.z)))
    }
    return Math.round(100*(point.distanceTo(ball.position)-.13))
   })
   const label=pass||shot?move.selectedOptions[0].text+' '+f+' / '+end+'\n'+w.me.action+' | '+w.score[0]+' pts':run?move.selectedOptions[0].text+' '+f+' / '+end+'\n'+Math.abs(w.me.vx).toFixed(1)+' m/s'+(natural?' | '+w.me.y.toFixed(2)+' m':''):d+' m · '+el('angle').value+'° · '+f+' / '+end+'\n'+(f<release*.1?'Preparar':f<release*.25?'Impulso':f<release*.78?'Acrobacia':f<release?'Aproximar':f===release?'Liberación':w.me.y?'Descenso':'Recuperación')+' · '+w.score[0]+' pts\n'+(f>=release+6&&f<=release+9?'Aro':'Balon')+' I/D · '+errors.join(' / ')+' cm'
   const cues=w.fx.cues.map(c=>({...c,x:c.x+(run?9-w.me.x:0)}))
   const event=w.events.history.at(-1)??''
   frames.push(()=>{
    objects.forEach((o,j)=>{o.position.copy(transforms[j].p);o.quaternion.copy(transforms[j].q)})
    shadows.forEach((m,j)=>m.opacity=alpha[j])
    for(const r of rims)if(r.position.x>0)r.rotation.x=Math.sin(net*21)*net*.28*impact
    if(run){
     const dx=9-transforms[0].p.x
     group.position.x=dx
     ball.position.x+=dx
     group.updateMatrixWorld(true)
    }
    fx.draw(cues,f/60,cam,el('vfx').checked)
    el('status').textContent=label+(event?'\nEvento: '+event:'')
   })
  }
  el('status').dataset.palm=String(worstPalm)
  el('status').dataset.finger=String(worstFinger)
  paths.forEach((line,i)=>{line.geometry.dispose();line.geometry=new T.BufferGeometry().setFromPoints(trajectory[i])})
 }
 function refresh(){
  const fraction=t/Math.max(1,frames.length-1)
  record();t=fraction*(frames.length-1)
 }
 for(const key of ['ik','feet','warp'] as const)el(key).onchange=()=>{rigOptions[key]=el(key).checked;refresh()}
 let t=0,playing=true,last=performance.now()
 function seek(n:number){playing=false;t=Math.max(0,Math.min(frames.length-1,n))}
 el('play').onclick=()=>playing=!playing
 el('prev').onclick=()=>seek(Math.floor(t)-1)
 el('next').onclick=()=>seek(Math.floor(t)+1)
 el('reset').onclick=()=>seek(0)
 el('frame').oninput=()=>seek(+el('frame').value)
 select.addEventListener('change',defaultSpeed)
 defaultSpeed()
 select.onchange=()=>{el('vfx').checked=true;view();record();playing=true;t=0}
 for(const id of ['person','move','angle','distance','jumpStat'])el(id).onchange=()=>{if(id==='move'){select.value='';parameters();view()}record();t=0}
 parameters();record()
 let start=performance.now(),count=0
 renderer.setAnimationLoop(now=>{
  count++
  if(now-start>=500){el('fps').textContent=Math.round(count*1000/(now-start))+' FPS';count=0;start=now}
  for(const [i,path] of paths.entries()){
   path.visible=!select.value&&el('paths').checked&&(+move.value<30||!!i||ball.visible)
   path.position.x=group.position.x
  }
  if(playing)t+=Math.max(0,Math.min(100,now-last))*(registry[select.selectedIndex-1]?.fps??60)/1000*Number(el('speed').value)*(rates[Math.floor(t)]??1)
  last=now
  if(t>=frames.length){if(el('loop').checked)t%=frames.length;else seek(frames.length-1)}
  el('play').textContent=playing?'Pausa':'Reproducir'
  el('frame').value=String(Math.floor(t))
  if(helper)helper.visible=!select.value&&el('bones').checked
  cam.updateMatrixWorld()
  frames[Math.floor(t)]()
  for(const path of paths)path.position.x=group.position.x
  renderer.render(scene,cam)
 })
}
start().catch(e=>{el('status').textContent=String(e);console.error(e)})
