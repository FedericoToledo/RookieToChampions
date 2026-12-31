import {chromium} from 'playwright'
import {visit} from './site.mjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1200,height:720}})
p.setDefaultTimeout(45000)
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,220))})
const snap=name=>p.screenshot({path:'checks/'+name+'.jpg',quality:90})
const quality=process.argv[2]??'Baja'
await visit(p)
const click=text=>p.getByRole('button',{name:text,exact:true}).click()
await click('Ajustes');await p.locator('select').first().selectOption('Instantánea');await p.locator('select').nth(1).selectOption(quality);await click('Cerrar')
await click('Partido arcade');await p.locator('.arcadelist button').first().click()
await p.waitForTimeout(1400)
await snap('pre')
await click('A la cancha')
await p.waitForTimeout(1500)
await p.keyboard.down('d')
await p.keyboard.down('Shift')
const result=await p.evaluate(()=>new Promise(resolve=>{
 const times=[]
 let last=performance.now(),start=last
 function sample(now){
  if(now>last)times.push(now-last)
  last=now
  if(now-start<5000)return requestAnimationFrame(sample)
  const ms=times.sort((a,b)=>a-b)
  resolve({fps:times.length*1000/(now-start),median:ms[Math.floor(ms.length*.5)],p95:ms[Math.floor(ms.length*.95)]})
 }
 requestAnimationFrame(sample)
}))
console.log(quality,result,await p.locator('.webgl').evaluate(el=>{
 const canvas=el.querySelector('canvas')
 return {width:canvas.width,height:canvas.height,...el.dataset}
}))
await snap('perfil-'+quality)
assert.deepEqual(errors,[])
}finally{await browser.close()}
