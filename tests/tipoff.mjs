import {chromium} from 'playwright'
import {visit} from './site.mjs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:960,height:600}})
 p.setDefaultTimeout(40000)
 await p.addInitScript(()=>localStorage.quality='Baja')
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await visit(p)
 assert.equal(await p.locator('.entry button').first().innerText().then(s=>s.trim().toLowerCase()),'modo historia')
 const click=name=>p.getByRole('button',{name,exact:true}).first().click()
 await p.route('**/*.glb',r=>r.abort(),{times:1})
 await click('Partido arcade')
 await p.locator('.arcadelist button').first().click()
 await click('Reintentar')
 await click('A la cancha')
 for(const n of [3,2,1,0]){
  const number=p.locator('.tipoff text').filter({hasText:String(n)})
  await number.waitFor()
  const delta=await number.evaluate(el=>{
   const a=el.getBoundingClientRect(),b=el.closest('.tipoff').getBoundingClientRect()
   return Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2)
  })
  console.log(n,delta)
  assert.ok(delta<2)
  if(n===2){
   await p.locator('.tipoff').evaluate(node=>node.getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=430}))
   await p.screenshot({path:'checks/centered.jpg'})
  }
 }
 await p.locator('.stop').waitFor()
 assert.deepEqual(errors,[])
}finally{await b.close()}