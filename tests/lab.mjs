import {chromium} from 'playwright'
import {visit} from './site.mjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:960,height:560}})
 p.on('pageerror',console.error)
 await visit(p,'/lab.html')
 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('pts'))
 await p.click('#reset')
 await p.locator('#frame').fill('24')
 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('24 /'))
 const label=await p.innerText('#status')
 console.log(label)
 await p.screenshot({path:'checks/lab-release.jpg'})
 for(const name of ['Paz','Acosta','Medina','Costa']){
  await p.selectOption('#person',{label:name})
  await p.locator('#frame').fill('24')
  await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('24 /'))
  console.log(name,await p.innerText('#status'))
  await p.locator('#frame').fill('32')
  await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('32 /'))
  console.log(await p.innerText('#status'))
  if(name==='Costa')await p.screenshot({path:'checks/lab-rim.jpg'})
  await p.locator('#frame').fill('24')
 }
 await p.click('#next');await p.click('#prev')
 await p.waitForTimeout(300)
 assert.equal(await p.innerText('#status'),label)
}finally{await browser.close()}