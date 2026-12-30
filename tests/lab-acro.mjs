import {chromium} from 'playwright'
import {visit} from './site.mjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:960,height:640}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await visit(p,'/lab.html')
 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('pts'))
 await p.click('#reset')
 for(let id=10;id<30;id++){
  await p.selectOption('#move',String(id))
  const n=Number(await p.locator('#frame').getAttribute('max'))-48
  for(const f of [Math.round(n*.49),n,n+8,n+36]){
   await p.locator('#frame').fill(String(f))
   await p.waitForFunction(x=>document.querySelector('#status').textContent.includes(' '+x+' /'),f)
   const label=await p.innerText('#status')
   if(f===n+36)assert.match(label,/2 pts/)
   if(f===n){
    const distances=label.split('\n')[2].match(/-?\d+/g).map(Number)
    assert.ok(Math.abs(distances[1])<3,'release '+id+': '+distances)
    if([10,14,20,21,22,28,29].includes(id))assert.ok(Math.abs(distances[0])<3)
   }
   if(f<n)await p.screenshot({path:'checks/flight-'+id+'.jpg'})
  }
 }
 await p.locator('#paths').check()
 await p.locator('#params input').first().fill('3.2')
 await p.getByRole('button',{name:'Guardar'}).click()
 await p.reload()
 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('pts'))
 await p.selectOption('#move','29')
 assert.equal(await p.locator('#params input').first().inputValue(),'3.2')
 await p.getByRole('button',{name:'Restaurar'}).click()
 assert.equal(await p.locator('#params input').first().inputValue(),'3.55')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
