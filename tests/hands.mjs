import {chromium} from 'playwright'
import {visit} from './site.mjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1100,height:680}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await visit(p,'/lab.html')
 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('pts'))
 await p.click('#reset')
 for(const id of [30,31,32,33,34,35,36,37]){
  await p.selectOption('#move',String(id))
  const values=await p.locator('#status').evaluate(s=>[+s.dataset.palm,+s.dataset.finger])
  console.log(id,values)
  assert.ok(values[0]<.12&&values[1]<.35)
  for(const f of [23,48,62]){
   await p.locator('#frame').fill(String(f))
   await p.waitForFunction(n=>document.querySelector('#status').textContent.includes(' '+n+' /'),f)
   await p.screenshot({path:'checks/hand-'+id+'-'+f+'.jpg',clip:{x:280,y:60,width:540,height:570}})
  }
 }
 for(const id of [38,39,40,41,42,43,44,45,50,51,52,53,54,55,60,61,62,63,64,65,66,67]){
  await p.selectOption('#move',String(id))
  const f=id<50?48:id<60?7:12
  await p.locator('#frame').fill(String(f))
  await p.waitForFunction(n=>document.querySelector('#status').textContent.includes(' '+n+' /'),f)
  await p.screenshot({path:'checks/hand-'+id+'-special.jpg',clip:{x:280,y:60,width:540,height:570}})
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
