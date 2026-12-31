import {chromium} from 'playwright'
import {visit} from './site.mjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true})
 await visit(p)
 const tap=name=>p.getByRole('button',{name,exact:true}).first().tap()
 for(let i=0;i<30;i++){
  await tap('Partido arcade');await tap('Práctica rápida · 2D')
  await p.locator('.modal .fields button').nth(i).tap()
  await p.locator('.rapid').waitFor()
  await p.waitForTimeout(360)
  const overflow=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('.modal,.rapid')].map(n=>n.scrollWidth-n.clientWidth))
  if(overflow.some(x=>x>1))console.log(i,overflow)
  assert.ok(overflow[0]<=1)
  await tap('Cerrar')
 }
 console.log('30 juegos')
}finally{await browser.close()}
