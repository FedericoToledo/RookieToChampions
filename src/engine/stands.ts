import {crowdFrame} from './crowd'
import * as T from 'three'
import {texture,label} from './court'

export function audience(scene:T.Scene,low:boolean,home:string){
 const uri=(globalThis as typeof globalThis & {ldbModels?:Record<string,string>}).ldbModels?.['publico9.png']??'/models/publico9.png'
 const atlas=new T.TextureLoader().load(uri)
 atlas.colorSpace=T.SRGBColorSpace
 atlas.minFilter=T.LinearFilter
 atlas.generateMipmaps=false
 atlas.repeat.set(1/3-2/2172,1/3-2/724)
 // Repeat each frame, never the entire nine-frame texture.
 const tiers=new T.PlaneGeometry(46,15.34,2,2).toNonIndexed()
 const uv=tiers.getAttribute('uv')
 for(let i=0;i<uv.count;i++){
  const tile=Math.floor(i/6)
  uv.setXY(i,uv.getX(i)*2-tile%2,uv.getY(i)*2-1+Math.floor(tile/2))
 }
 const seats=new T.MeshBasicMaterial({map:atlas,side:T.DoubleSide,color:low?0xd8deec:0xe1e6f2})
 for(const side of [0,-1,1]){
  const plane=new T.Mesh(tiers,seats)
  plane.position.set(side*22.4,6.45,side?0:-14.55)
  plane.rotation.order='YXZ'
  plane.rotation.y=-side*Math.PI/2
  plane.rotation.x=-.6
  plane.name='Tribuna 2D'
  scene.add(plane)
 }
 function animate(t:number,remaining:number){
  const frame=crowdFrame(t,remaining)
  const row=remaining>.42&&remaining<1.32?2:Math.floor(frame/3)
  atlas.offset.set((frame%3)/3+1/2172,(2-row)/3+1/724)
 }
 animate(0,0)
 const lightMap=texture(128,128,c=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'white');g.addColorStop(.12,'#c7dfffbb');g.addColorStop(.32,'#8298ce55');g.addColorStop(1,'#739fff00');c.fillStyle=g;c.fillRect(0,0,128,128)})
 const glow=new T.SpriteMaterial({map:lightMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
 const beam=new T.MeshBasicMaterial({color:'#151c28'})
 const rail=new T.MeshBasicMaterial({color:'#778296'})
 const strip=new T.MeshBasicMaterial({map:label('✦    RTC    /    EN VIVO','#192d57','#c7e6ff',58)})
 const box=new T.BoxGeometry()
 function bar(x:number,y:number,z:number,w:number,h:number,d:number,material:T.Material){
 const m=new T.Mesh(box,material);m.position.set(x,y,z);m.scale.set(w,h,d);scene.add(m);return m
 }
 bar(0,-.31,-10.9,39,1.14,4,beam)
 bar(0,5.4,-14.9,55,.87,.45,beam)
 bar(0,5.04,-14.65,55,.042,.05,new T.MeshBasicMaterial({color:home,toneMapped:false}))
 for(let i=-4;i<=4;i++){
 const x=i*5.6
 bar(x,5.39,-14.61,5.43,.64,.1,strip)
 for(let j=0;j<3;j++){const light=new T.Sprite(glow);light.position.set(x+j*.36,5.9,-14.36);light.scale.setScalar(j===1?3.5:1.45);scene.add(light)}
 if(i%2){
 bar(x,2.82,-12.64,2.22,2.69,.3,beam);bar(x,2.77,-12.3,1.97,2.5,.12,new T.MeshBasicMaterial({color:'#02030a'}))
 bar(x,4,-12.1,1.1,.26,.2,new T.MeshBasicMaterial({map:label('SALIDA','#117758')}))
 for(let j=0;j<6;j++)bar(x,.68+j*.24,-9.49-j*.54,1.9,.25,.55,beam)
 for(const side of [-1,1])bar(x+side,2.05,-10.95,.05,.05,3.43,rail).rotation.x=.42
 }}
 return animate
}