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
 let index=0
 for(const id of [70,71,30,31,72,73,74]){
  await p.selectOption('#move',String(id))
  for(const f of id<72?[25]:[29,33,38,45,57,70,79,90]){
   await p.locator('#frame').fill(String(f))
   await p.waitForFunction(n=>document.querySelector('#status').textContent.includes(' '+n+' /'),f)
   await p.screenshot({path:'checks/stride-'+index+++'.jpg',clip:{x:330,y:25,width:440,height:625}})
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
