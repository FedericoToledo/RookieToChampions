import * as T from 'three'
import {texture,label} from './court'

export function audience(scene:T.Scene,low:boolean,home:string){
 const uri=(globalThis as typeof globalThis & {ldbModels?:Record<string,string>}).ldbModels?.['tribuna.png']??'/models/tribuna.png'
 const atlas=new T.TextureLoader().load(uri);atlas.colorSpace=T.SRGBColorSpace;atlas.wrapS=T.RepeatWrapping;atlas.wrapT=T.RepeatWrapping;atlas.repeat.set(3.55,2.6)
 const seats=new T.MeshBasicMaterial({map:atlas,color:0x909eb8,side:T.DoubleSide})
 for(const side of [0,-1,1]){
 const plane=new T.Mesh(new T.PlaneGeometry(63,17),seats)
 plane.position.set(side*22,9.2,side?0:-17.8);plane.rotation.order='YXZ';plane.rotation.y=-side*Math.PI/2;plane.rotation.x=-.51;scene.add(plane)
 }
 const count=low?48:150, dummy=new T.Object3D()
 const fans=new T.InstancedMesh(new T.SphereGeometry(1,low?6:9,low?4:6),new T.MeshLambertMaterial(),count*16)
 const benches=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:'#112242'}),count)
 const rng=(i:number)=>Math.abs(Math.sin(i*46.93)*9034)%1
 const list=Array.from({length:count},(_,i)=>{
 const row=Math.floor(i/50),x=(i%50-24.5)*.71+row%2*.24
 const staff=row===0&&i%13===0
 return {x,z:-9.35-row*.96,y:.52+row*.49+rng(i)*.13,skin:['#bb7451','#673821','#ebb48a','#90614c'][i%4],shirt:staff?'#d8bb3c':[home,'#39334a','#205186','#8b3923','#646b78','#ceaf94','#192f42'][Math.floor(rng(i*5)*7)],staff}
 }).filter(({x})=>Math.abs(Math.abs(x)-5.6) > 1.16 && Math.abs(Math.abs(x)-16.8)>1.16)
 benches.count=list.length
 let last=-1
 scene.add(fans,benches);fans.frustumCulled=false
 function animate(t:number,cheer:number){
 if(t-last<(low?.12:.075)&&last<t)return
 last=t;let n=0
 function part(x:number,y:number,z:number,w:number,h:number,d:number,color:string,rot=0){
 dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,0,rot);dummy.updateMatrix()
 fans.setMatrixAt(n,dummy.matrix);fans.setColorAt(n++,new T.Color(color).multiplyScalar(.46))
 }
 list.forEach(({x,z,y,skin,shirt,staff},i)=>{
 const beat=Math.sin(t*6+i*17),action=Math.max(0,Math.sin(i*3+t*.45)+cheer-.76)
 const raise=staff?0:Math.min(1,action*2),h=y+(staff?.41:raise*.32+beat*.03)
 part(x,h,z,.237,.394,.168,shirt)
 part(x,h+.39,z+.02,.115,.155,.127,skin)
 part(x,h+.483,z,.126,.095,.144,i%5?'#281b17':'#95633d')
 for(const sign of [-1,1]){
 part(x+sign*.045,h+.41,z+.14,.015,.011,.009,'#16100f')
 part(x+sign*.127,y-.267,z+.14,.11,.12,.28,'#152237')
 part(x+sign*.218,h+.035+.21*raise,z+.07,.072,.213,.071,shirt,sign*(.3+raise*1.8))
 part(x+sign*(.18+raise*.14+beat*.06),h+.06+raise*.49,z+.23,.052,.181,.056,skin,sign*(.6-raise*.94))
 part(x+sign*(.08+raise*.29+beat*.045),h+.215+raise*.494,z+.24,.049,.071,.05,skin)
 }
 })
 fans.count=n;fans.instanceMatrix.needsUpdate=true;if(fans.instanceColor)fans.instanceColor.needsUpdate=true
 }
 list.forEach(({x,y,z},i)=>{dummy.position.set(x,y-.04,z-.18);dummy.scale.set(.61,.78,.09);dummy.updateMatrix();benches.setMatrixAt(i,dummy.matrix)})
 animate(0,0)
 const lightMap=texture(128,128,c=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'white');g.addColorStop(.12,'#c7dfffbb');g.addColorStop(.32,'#8298ce55');g.addColorStop(1,'#739fff00');c.fillStyle=g;c.fillRect(0,0,128,128)})
 const glow=new T.SpriteMaterial({map:lightMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
 const beam=new T.MeshBasicMaterial({color:'#151c28'})
 const rail=new T.MeshBasicMaterial({color:'#778296'})
 const strip=new T.MeshBasicMaterial({map:label('✦    LDB    /    EN VIVO','#192d57','#c7e6ff',58)})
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