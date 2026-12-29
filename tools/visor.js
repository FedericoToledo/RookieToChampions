import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {cargarPlantel} from './inline.mjs'
const $=id=>document.getElementById(id)
async function start(){
const scene=new T.Scene(), cam=new T.OrthographicCamera(-1,1,1,-1,.01,100)
cam.position.set(0,.955,3.49)
const r=new T.WebGLRenderer({antialias:true,alpha:true})
document.querySelector('main').appendChild(r.domElement)
const orbit=new OrbitControls(cam,r.domElement)
orbit.target.set(0,.955,0);orbit.update();window.testAngle=a=>{cam.position.set(3.49*Math.sin(a),.955,3.49*Math.cos(a));orbit.update()}
const light=new T.DirectionalLight(0xffead8,2.7)
light.position.set(-3,4,4)
const rim=new T.DirectionalLight(0xb5dfff,2.4)
rim.position.set(1,3,-3)
scene.add(light,rim,new T.HemisphereLight(0xf0f7ff,0xb8b3bb,1.05))
function resize(){
 const box=document.querySelector('main')
 cam.top=Math.max(1.052,($("pose").value==="1"?1.14:.54)*box.clientHeight/box.clientWidth);cam.bottom=-cam.top;cam.left=-cam.top*box.clientWidth/box.clientHeight;cam.right=-cam.left;cam.updateProjectionMatrix()
 r.setPixelRatio(Math.min(devicePixelRatio,2));r.setSize(box.clientWidth,box.clientHeight)
}
resize();window.addEventListener('resize',resize)
const crear=await cargarPlantel('local/')
const players=await Promise.all([0,1,2].map(cara=>crear({cara})))
for(const p of players){
 scene.add(p.modelo)
 const skeleton=p.modelo.getObjectByName('Cuerpo').skeleton;const bones=skeleton.bones;const current=bones.map(b=>[b.quaternion.clone(),b.position.clone(),b.scale.clone()]);skeleton.pose()
 p.rest=bones.filter(b=>/(Shoulder|Arm|ForeArm|Hand.*)$/.test(b.name)).map(b=>[b,b.quaternion.clone()])
 bones.forEach((b,i)=>{b.quaternion.copy(current[i][0]);b.position.copy(current[i][1]);b.scale.copy(current[i][2])});p.modelo.traverse(m=>{if(m.material?.map)m.material.map.anisotropy=8})
}
$('pose').onchange=()=>{ $('play').checked=false; resize() }
$('play').onchange=()=>{if($('play').checked)$('pose').value='0';resize()}
function update(){
 const h=+$('altura').value,w=+$('peso').value
 $('medidas').textContent=h+' cm  ·  '+w+' kg'
 players.forEach(({modelo},i)=>{
 modelo.visible=+$('cara').value===i
 modelo.scale.setScalar(h/178)
 for(const n of ['Remera','Pantalon','Cuerpo']){
 const m=modelo.getObjectByName(n), d=w/(h/100)**2-24
 m.morphTargetInfluences[m.morphTargetDictionary.Robusto]=T.MathUtils.clamp(d/6,0,1)
 m.morphTargetInfluences[m.morphTargetDictionary.Delgado]=T.MathUtils.clamp(-d/4,0,1)
 if(n!=='Cuerpo')m.material.color.set($(n).value)
 }
 })
}
document.querySelector("aside").oninput=update;document.querySelectorAll("button").forEach(btn=>btn.onclick=()=>{if(btn.dataset.angle)window.testAngle(+btn.dataset.angle);else{$("Remera").value=$("Pantalon").value=btn.dataset.color;update()}})
async function ocho(enabled){
 for(const n of ['Remera','Pantalon']) $(n).value='#ffffff'
 update()
 await Promise.all(players.map(p=>p.cambiarEquipo(enabled?{remera:recursos['local/OchoRemera.png'],pantalon:recursos['local/OchoPantalon.png']}:{})))
}
$('kit').onchange=()=>ocho($('kit').checked)
for(const btn of document.querySelectorAll('[data-color]'))btn.onclick=async()=>{ $('kit').checked=false;await ocho(false);$('Remera').value=$('Pantalon').value=btn.dataset.color;update()}
await ocho(true);for(const p of players)p.modelo.traverse(m=>{if(m.material?.map){m.material.map.anisotropy=8;m.material.map.needsUpdate=true}});$('status').remove()
const maps=document.createElement('div')
maps.innerHTML='<label>Mapas<select id="maps"><option value="">Modelo 3D</option><option>Cuerpo</option><option>Musculatura</option><option>Remera</option><option>Pantalon</option></select></label><label><input type="checkbox" checked id="wire"> Superponer UV</label>'
document.querySelector("aside").append(maps)
const panel=document.createElement("div")
panel.style.cssText="position:absolute;inset:0;background:#101824;display:none;z-index:2"
document.querySelector("main").style.position='relative'
document.querySelector("main").append(panel)
panel.innerHTML='<img id="colorMap" style="position:absolute;width:100%;height:100%;object-fit:contain"><img id="uvMap" style="position:absolute;width:100%;height:100%;object-fit:contain">'
function show(){
 const n=$("maps").value
 panel.style.display=n?"block":"none"
 if(!n)return
 $("colorMap").src=recursos["local/"+(n==="Cuerpo"?"Piel":n==="Musculatura"?n:"Ocho"+n)+".png"]
 $("uvMap").src=recursos["local/"+(n==="Musculatura"?"Cuerpo":n)+"-UV.png"]
 $("uvMap").style.display=$("wire").checked?"block":"none"
}
$("maps").onchange=show
$("wire").onchange=show

const clock=new T.Clock()
r.setAnimationLoop(()=>{
 const dt=Math.min(.08,clock.getDelta())
 for(const {mixer,modelo,actualizar,rest} of players)if(modelo.visible){
 if($('play').checked)actualizar(dt)
 else {mixer.setTime(0);actualizar(0)}
 if(!rest.base)rest.base=rest.map(([b])=>b.quaternion.clone())
 if($('pose').value==='1'&&!$('play').checked){if(!rest.open)rest.snapshot=rest.map(([b])=>b.quaternion.clone());rest.open=true; for(const [bone,q] of rest)bone.quaternion.copy(q)}
 else if(rest.open){rest.forEach(([b],i)=>b.quaternion.copy(rest.snapshot[i]));rest.open=false}
 modelo.getObjectByName('Remera').visible=!$('hideShirt').checked
 }
 r.render(scene,cam)
})
}
start().catch(err=>{$('status').textContent=err.message;console.error(err)})
