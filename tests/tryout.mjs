import {chromium} from 'playwright'
import {visit} from './site.mjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:820,height:600}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.clock.install()
 await p.addInitScript(()=>localStorage.quality='Baja')
 await visit(p)
 const click=name=>p.getByRole('button',{name,exact:true}).first().click()
 await click('Jugador');await click('Siguiente');await click('Siguiente')
 for(const id of [0,2,6,9]){
  await p.locator('.moment .primary').click()
  await p.locator('[data-game="'+id+'"]').waitFor()
  await p.clock.fastForward(30000)
  await click('Continuar')
 }
 console.log('4 pruebas web')
 await click('Entrenar en 3D')
 await click('A la cancha')
 for(const n of [3,2,1,0])await p.locator('.tipoff b').getByText(String(n),{exact:true}).or(p.locator('.tipoff b').filter({hasText:String(n)})).first().waitFor()
 console.log('3 2 1 0')
 await p.waitForTimeout(1700)
 await p.screenshot({path:'checks/tryout.jpg'})
 assert.deepEqual(errors,[])
}finally{await browser.close()}
