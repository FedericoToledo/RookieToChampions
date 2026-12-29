import {chromium} from 'playwright'
import {visit} from './site.mjs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.addInitScript(()=>{localStorage.motion='Instantánea';localStorage.quality='Media'})
 await visit(p)
 const hit=name=>p.getByRole('button',{name,exact:true}).first().click()
 for(const i of [1,2]){
  await hit('Partido arcade')
  await p.locator('.arcadelist button').nth(i).click()
  await hit('A la cancha')
  if(i===2){
   await p.keyboard.down('d')
   await p.waitForTimeout(580)
   await p.keyboard.press('l')
  }
  await p.keyboard.down('j')
  await p.locator('.courtMeter').waitFor();await p.waitForTimeout(390)
  await p.screenshot({path:'checks/concurso-'+i+'.jpg',quality:92})
  await p.keyboard.up('j')
  await p.keyboard.up('d')
  await p.waitForTimeout(1350)
  await p.locator('.ribbon').filter({hasText:/1\//}).waitFor({timeout:4000})
  await hit('Pausa');await hit('Volver')
  assert.equal(await p.locator('.webgl canvas').count(),0)
 }
 assert.deepEqual(errors,[])
 console.log('Concursos de triples y volcadas en Chrome con medidor y retorno al menú.')
}finally{await b.close()}