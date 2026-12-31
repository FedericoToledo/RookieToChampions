import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World} from '../src/engine/world.ts'
import {Controls} from '../src/engine/controls.ts'
import {flight,launch,ball,basket,HEIGHT,STEP} from '../src/engine/physics.ts'
import {defaultProfile} from '../src/core/model.ts'
import {cones} from '../src/minigames/rules.ts'
function world(mode=0){
 return new World({mode,profile:defaultProfile,id:'1',level:80,difficulty:1,attrs:Array(30).fill(85),seconds:mode===7?5:75,seed:203,score:mode===7?[98,99]:[0,0],archetype:1})
}
test('los dos aros suman por cruce descendente y el tablero devuelve',()=>{
 for(const team of [0,1]){
 const b=ball();launch(b,basket(team),HEIGHT,1)
 const hits=Array.from({length:170},()=>flight(b)).filter(Boolean)
 assert.deepEqual(hits,[team?-1:1])
 }
 const b={...ball(),x:13.01,y:3.5,vx:6};flight(b);assert.ok(b.vx<0)
})
test('pase controlado, turbo y tiro en suspensión',()=>{
 const w=world(),k=new Controls()
 w.reset(0)
 k.press('k');w.tick(k);assert.equal(w.passing,1)
 for(let i=0;i<55;i++)w.tick(k)
 assert.equal(w.owner,1)
 k.press('shift');k.press('d');w.tick(k);assert.ok(w.me.energy<100)
})
test('11 modalidades llegan a la bocina o al objetivo',()=>{
 for(let m=0;m<11;m++){
 const w=world(m),k=new Controls()
 for(let i=0;!w.done&&i<180/STEP;i++){
 if(w.owner===0){
 const t=m===5&&cones[w.index]||{x:11.3,z:0}
 k.x=Math.sign(t.x-w.me.x);k.z=Math.sign(t.z-w.me.z)
 if(m===9){k.press('k');k.lift('k')}
 else if((m===5?w.index===5:true)&&(m!==2||w.me.x>7.5))w.charge<.53?k.press('j'):k.lift('j')
 }
 if(i%130===0){k.press(' ');k.lift(' ');k.press('e');k.lift('e')}
 w.tick(k)
 }
 console.log(m,w.result().score,w.points,w.attempts)
 assert.ok(w.done,'modo '+m)
 assert.ok(w.score.every(Number.isFinite))
 if(m===1){assert.equal(w.attempts,25);assert.ok(w.points>0)}
 if(m===2)assert.equal(w.panel.length,5)
 if(m===4)assert.equal(w.attempts,5)
 if(m===5)assert.equal(w.index,5)
 }
})
test('volcada con balón retenido, liberación, cruce, estiramiento de red y aterrizaje',()=>{
 const w=world(2),input=new Controls()
 w.me.x=11;w.me.z=.5;w.hot=3
 w.shoot(w.me,0)
 assert.ok(w.dunk)
 assert.equal(w.playbackRate,.7)
 for(let n=0;n<47;n++){
  w.tick(input)
  assert.ok(Math.abs(w.b.x-w.me.x)<.45)
  assert.ok(w.b.y-w.me.y<2.1)
  assert.equal(w.score[0],0)
 }
 for(let n=0;n<25;n++)w.tick(input)
 assert.equal(w.score[0],2)
 assert.ok(w.net>0&&w.flash>0)
 for(let n=0;n<55;n++)w.tick(input)
 assert.equal(w.me.y,0)
 assert.equal(w.playbackRate,1)
 assert.ok(w.b.y<HEIGHT)
 assert.equal(w.score[0],2)
})

test('mantener turbo quieto recupera energia y correr la consume',()=>{
 const w=world(), p=w.players[0]
 p.energy=50
 w.run(p,0,0,true)
 assert.ok(p.energy>50)
 w.run(p,1,0,true)
 assert.ok(p.energy<50)
})

test('saque de fondo inicial',()=>{
 for(const mode of [0,10]){
  const w=world(mode), keys=new Controls()
   const receiver=w.owner-1
   assert.equal(w.owner,receiver+1)
   assert.ok(w.current.x*(receiver?1:-1)>14)
   const time=w.time
   let passed=false
   for(let n=0;n<2/STEP && w.inbound;n++){
    w.tick(keys)
    if(w.passing===receiver)passed=true
   }
   assert.ok(passed)
   assert.equal(w.owner,receiver)
   assert.equal(w.time,time)
   assert.equal(w.possession,0)
 }
})
test('saque continuo del rival más cercano desde los dos fondos',()=>{
 for(const mode of [0,3,10])for(const side of [1,-1]){
  const w=world(mode),keys=new Controls()
  const shooter=side===1?0:2,other=2-shooter
  w.reset(shooter)
  const near=w.players.find(p=>p.i===other)
  Object.assign(near,{x:side*11,z:0})
  w.shot=shooter
  Object.assign(w.b,{x:12.45*side,y:3,z:0,vy:-5})
  w.resolve(true)
  assert.equal(w.freeze,0)
  let line=false,passed=false
  for(let t=0;t<7/STEP&&w.restart;t++){
   const before=w.players.map(p=>({...p}))
   w.tick(keys)
   w.players.forEach((p,i)=>assert.ok(Math.hypot(p.x-before[i].x,p.z-before[i].z)<.1))
   if(w.current===near&&side*near.x>14)line=true
   if(w.passing>=0){assert.equal(w.passer,other);passed=true}
  }
  assert.ok(line)
  assert.equal(w.restart,undefined)
  assert.equal(passed,mode!==3)
  assert.equal(w.owner,mode===3?other:other+1)
 }
})
test('turbo y descanso duplican consumo y recuperación',()=>{
 const w=world(),p=w.me
 function delta(x,run,turbo){p.energy=50;w.run(p,x,0,turbo,run);return p.energy-50}
 assert.ok(Math.abs(delta(1,true,true)-2*delta(1,true,false))<1e-8)
 assert.ok(Math.abs(delta(0,false,false)-2*delta(1,false,false))<1e-8)
 const k=new Controls()
 k.press('shift',100);assert.ok(!k.turbo);k.lift('shift')
 k.press('shift',330);assert.ok(k.turbo);k.lift('shift');assert.ok(!k.turbo)
})
test('correr permite volcar a distancia razonable y bloquea fintas',()=>{
 for(const x of [8,-6]){
  const w=world(),k=new Controls();w.reset(0);Object.assign(w.me,{x,z:0,cool:0})
  k.press('d');k.press('shift');k.press('1');w.tick(k)
  assert.notEqual(w.me.action,'doble')
  k.press('j');w.tick(k);k.lift('j');w.tick(k)
  assert.equal(w.dunk,x===8)
 }
})
import {cueAge,Effects} from '../src/vfx/events.ts'
test('el turbo se rebobina al frenar, sin destellos al trotar ni defender',()=>{
 const w=world()
 w.reset(0)
 const p=w.me
 p.vx=8
 w.run(p,1,0)
 w.players[2].vx=9
 w.run(w.players[2],1,0,true)
 assert.equal(w.fx.cues.length,0)
 p.vx=9;w.run(p,1,0,true)
 const original=w.fx.cues[0]
 w.fx.tick(.2);w.run(p,0,0)
 assert.equal(original.reverse,undefined)
 assert.ok(Math.abs(cueAge(w.fx.cues[0],.3)-.1)<1e-6)
 w.fx.tick(.41)
 assert.equal(w.fx.cues.length,0)
})
test('solo los pases muy largos disparan efectos',()=>{
 for(const length of [4,10,11]){
  const w=world();w.reset(0)
  Object.assign(w.players[1],{x:w.me.x+length,z:w.me.z})
  w.pass(w.me);w.air=.1
  w.releasePass(w.me,w.players[1])
  assert.equal(w.fx.cues.length,Number(length>10))
 }
})
test('los efectos del aro varían y una volcada fallida invierte el efecto activo',()=>{
 const fx=new Effects()
 const picks=Array.from({length:12},(_,i)=>fx.variant('rim',['a','b','c'],i%2))
 assert.ok(picks.slice(1).every((x,i)=>x!==picks[i]))
 const w=world(2)
 w.shot=0;w.dunk=true
 w.fx.emit('chispas',0,1,0,1,0,.1,10)
 w.fx.tick(.15);w.resolve(false)
 assert.equal(w.fx.cues[0].reverse,.15)
})
test('aceleración de despegue, pausa en el ápice, remate y recuperación',()=>{
 const w=world(2),k=new Controls()
 w.me.x=11;w.me.z=0;w.shoot(w.me,0)
 const rates=[]
 for(let i=0;i<55;i++){rates.push(w.playbackRate);w.tick(k)}
 assert.ok(rates[13]>rates[0]&&rates[31]<rates[13]&&rates[47]>rates[13])
 assert.equal(w.hitStop,.001)
 assert.equal(w.playbackRate,1)
})
test('sorteo inicial equilibrado y reproducible con saque desde ambos fondos',()=>{
 for(const mode of [0,3,10]){
  const cfg=world(mode).cfg
  let away=0
  for(let seed=0;seed<128;seed++){
   const w=new World({...cfg,seed})
   assert.equal(w.owner,new World({...cfg,seed}).owner)
   away+=w.current.team
   if(mode!==3)assert.ok(Math.abs(w.current.x)>14)
  }
  assert.ok(away>48&&away<80,String(away))
 }
})
test('tras un rebote largo la IA persigue la pelota sin congelar ni reiniciar',()=>{
 for(const mode of [0,3,10])for(const shooter of [0,2]){
  const w=world(mode),k=new Controls()
  w.reset(shooter)
  w.owner=-1;w.shot=shooter;w.air=.8
  const side=shooter?-1:1
  Object.assign(w.b,{x:side*12.45,z:.3,y:HEIGHT+.01,vx:0,vy:-5,vz:0})
  w.tick(k)
  assert.equal(w.b.contact,1)
  assert.ok(w.pursuing)
  const rival=w.players.find(p=>p.i===2)
  w.tick(k)
  assert.ok(rival.tz>.3)
  for(let n=0;n<7/STEP&&w.owner<0;n++){
   w.tick(k)
   assert.equal(w.freeze,0)
  }
  assert.ok(w.owner>0)
  assert.equal(w.pursuing,false)
  assert.deepEqual(w.score,[0,0])
 }
})
test('pase perdido a la esquina sigue vivo después de cuatro segundos',()=>{
 const w=world(0),k=new Controls()
 w.reset(0)
 w.pass(w.me)
 w.air=1.11
 for(const p of w.players)Object.assign(p,{x:-12,z:-5})
 Object.assign(w.b,{x:13.8,z:7.3,y:.15,vx:0,vy:0,vz:0})
 w.tick(k)
 assert.equal(w.passing,-1)
 assert.ok(w.pursuing)
 w.air=4.1
 const time=w.time
 for(let n=0;n<7/STEP&&w.owner<0;n++){
  w.tick(k)
  assert.equal(w.freeze,0)
  assert.equal(w.inbound,0)
 }
 assert.ok(w.time<time)
 assert.ok(w.owner>0)
 assert.equal(w.stats[2],0)
})

test('contacto durante la volcada libera el balon y lo aleja del defensor',()=>{
 const w=world()
 w.reset(0)
 Object.assign(w.me,{x:11,z:0})
 w.shoot(w.me,0)
 assert.ok(w.dunk)
 const defender=w.players[2]
 Object.assign(defender,{x:w.b.x+.18,z:w.b.z,y:w.b.y-1.3})
 w.loose()
 assert.equal(w.shot,-1)
 assert.equal(w.dunk,false)
 assert.ok(w.b.vx<0)
 assert.equal(w.b.drive,0)
 assert.ok(w.fx.cues.some(c=>c.id==='tapon'))
})
test('turbo enciende fuego al arrancar y en cada paso',()=>{
 const w=world()
 w.reset(0)
 for(let i=0;i<55;i++){
  w.fx.tick(i*STEP)
  w.run(w.me,1,0,true)
 }
 assert.ok(w.fx.cues.filter(c=>c.id==='fuego_intenso').length>=2)
})

test('ingreso callejero: cuatro jugadores, un aro, saque de ambos equipos y regreso al club',()=>{
 for(const id of ['tryout','arcade-barrio'])for(const shooter of [0,2]){
  const w=new World({...world().cfg,id}),k=new Controls()
  assert.equal(w.players.length,4)
  assert.equal(w.halfCourt,true)
  w.reset(shooter)
  const p=w.players[shooter]
  Object.assign(p,{x:9,z:0})
  w.shoot(p,0)
  assert.ok(w.aim.x>11)
  assert.equal(p.dir,1)
  w.air=.7
  Object.assign(w.b,{x:12.45,y:HEIGHT+.01,z:0,vy:-4,vx:0,vz:0})
  w.loose()
  assert.equal(w.score[shooter>>1],2)
  assert.equal(w.side,1)
  for(let n=0;n<1200&&w.restart;n++)w.tick(k)
  assert.equal(w.restart,undefined)
  assert.equal(w.owner>>1,1-(shooter>>1))
  assert.ok(w.current.x<5.7)
  k.x=-1
  for(let n=0;n<480;n++)w.tick(k)
  assert.ok(w.players.every(a=>a.x>=0))
 }
 const club=world()
 assert.equal(club.halfCourt,false)
 club.reset(2)
 club.shoot(club.players[2],0)
 assert.ok(club.aim.x<0)
})

test('marcar corre al rival con balón, cambia de objetivo y frena al soltar',()=>{
 const w=world(),k=new Controls()
 w.reset(2)
 Object.assign(w.me,{x:0,z:0})
 Object.assign(w.players[2],{x:6,z:2})
 Object.assign(w.players[3],{x:-6,z:-2})
 k.press('mark')
 w.tick(k)
 assert.equal(w.me.pace,1)
 assert.ok(w.me.vx>0&&w.me.vz>0&&w.me.energy<100)
 w.give(3)
 for(let i=0;i<12;i++)w.tick(k)
 assert.ok(w.me.vx<0&&w.me.vz<0)
 k.lift('mark');w.tick(k)
 assert.equal(w.me.pace,0)
 k.press('mark');w.give(1);w.tick(k)
 assert.equal(w.me.pace,0)
})
