import * as T from 'three'
import {basketball} from '../src/engine/basketball'
import {World} from '../src/engine/world'
import {Controls} from '../src/engine/controls'
import {exhibitConfig} from '../src/engine/showcase'
import {loadAthlete} from '../src/engine/plantel'
import {player} from '../src/engine/player'
import {renderer} from '../src/engine/renderer'
export async function run(){
 const gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.01,50)
 const ball=basketball(gl)
 scene.add(ball,new T.HemisphereLight(0xffffff,0xccc8c1,1.7))
 const sun=new T.DirectionalLight(0xfff2dd,2.4);sun.position.set(2,4,4);scene.add(sun)
 scene.background=new T.Color(0x192539)
 const map=ball.material.map!
 await new Promise<void>((ok,no)=>{const start=performance.now();function tick(){if(map.image)ok();else if(performance.now()-start>12000)no(Error('texture'));else requestAnimationFrame(tick)}tick()})
 const images:Record<string,string>={}
 const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d')!
 function capture(i:number,cols:number,size:number){
  gl.render(scene,cam)
  ctx.drawImage(gl.domElement,(i%cols)*size,Math.floor(i/cols)*size,size,size)
 }
 const checks:Record<string,boolean>={texture:map.image.width===1200&&map.image.height===600&&map.repeat.equals(new T.Vector2(1,1))&&ball.geometry.parameters.radius===.13}
 gl.setSize(288,288);cam.position.z=.54
 sheet.width=864;sheet.height=576
 const pi=Math.PI
 ;[[0,0],[0,pi],[0,pi/2],[0,-pi/2],[pi/2,0],[-pi/2,0]].forEach(([x,y],i)=>{ball.rotation.set(x,y,0);capture(i,3,288)})
 images.faces=sheet.toDataURL('image/jpeg',.96)
 sheet.width=900;sheet.height=500
 let initial=''
 for(let i=0;i<=36;i++){
  ball.rotation.set(0,2*pi*i/36,0)
  capture(i,9,100)
  if(i===0)initial=gl.domElement.toDataURL()
  if(i===36)checks.rotation=gl.domElement.toDataURL()===initial
 }
 images.turn=sheet.toDataURL('image/jpeg',.93)
 const asset=await loadAthlete(false)
 const cfg={...exhibitConfig,id:'test',seconds:60}
 const pose=player(scene,asset,0,cfg)
 const w=new World(cfg),keys=new Controls()
 w.reset(0);w.me.x=4;w.me.z=0;w.players.slice(2).forEach(p=>p.x=-8)
 cam.position.set(4.5,1.48,4.6);cam.lookAt(4.25,1.48,0)
 gl.setSize(480,480);sheet.width=1200;sheet.height=400
 keys.press('j')
 for(let i=1;i<=110;i++){
  if(i===61)keys.lift('j')
  w.tick(keys)
  ball.position.set(w.b.x,w.b.y,w.b.z)
  pose(w.me,w.elapsed,w.owner===0,w.trick,w.charge,ball.position,w.owner)
  const idx=[6,55,74,84,97,110].indexOf(i)
  if(idx>=0){console.log(i,w.me.action,w.me.pose,w.me.delivery)
   gl.render(scene,cam)
   ctx.drawImage(gl.domElement,110,0,240,480,idx*200,0,200,400)
  }
 }
 images.shot=sheet.toDataURL('image/jpeg',.96)
 const host=document.createElement('div')
 host.style.cssText='width:720px;height:440px'
 document.body.append(host)
 const view=renderer(host,w,'Media',asset)
 await new Promise<void>(resolve=>{T.DefaultLoadingManager.onLoad=()=>resolve()})
 const canvas=host.querySelector('canvas')!
 sheet.width=1080;sheet.height=440
 for(const [index,action] of ['dribble','pass','shot','bounce','dunk'].entries()){
  const game=new World(cfg),k=new Controls()
  game.reset(0);game.me.x=action==='dunk'?11:6;game.me.z=0
  Object.assign(game.players[1],{x:9,z:3})
  if(action==='pass')k.press('k')
  if(action==='shot'||action==='dunk')game.shoot(game.me,0)
  if(action==='bounce'){
   game.owner=-1;game.pursuing=true
   Object.assign(game.b,{x:8,y:.28,z:-1,vy:-3})
  }
  for(let n=0;n<90;n++){
   game.tick(k)
   const b=game.b
   const seen=action==='dribble'?n===17:action==='pass'?game.passing===1&&game.air>.15:action==='shot'?game.shot===0&&game.air>.35:action==='bounce'?b.contact===3:game.dunk&&game.air>.31
   if(seen){
    const before=JSON.stringify(b)
    view.draw(game,1)
    ctx.drawImage(canvas,index%3*360,Math.floor(index/3)*220,360,220)
    checks[action]=before===JSON.stringify(b)
    break
   }
  }
  checks[action]??=false
 }
 images.play=sheet.toDataURL('image/jpeg',.94)
 view.dispose();gl.dispose()
 return {images,checks}
}
