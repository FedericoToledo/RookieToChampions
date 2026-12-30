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
 assert.ok(w.b.y<HEIGHT)
 assert.equal(w.score[0],2)
})

test('saque de fondo inicial y después de convertir ambos equipos',()=>{
 for(const mode of [0,10]){
  const w=world(mode), keys=new Controls()
  for(const receiver of [0,2,0]){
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
   w.shot=receiver
   w.resolve(true)
   for(let n=0;n<2/STEP && w.freeze>0;n++)w.tick(keys)
  }
 }
})
