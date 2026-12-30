import {chromium} from 'playwright'
import {visit} from './site.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1120,height:700}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.log(e.text())}})
 await visit(p,'/lab.html')
 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('pts'))
 const options=p.locator('#effect option')
 assert.equal(await options.count(),21)
 const assets=JSON.parse(fs.readFileSync('src/vfx/manifest.json','utf8'))
 for(const option of (await options.all()).slice(1)){
  await p.selectOption('#effect',await option.getAttribute('value'))
  await p.locator('#frame').fill('11')
  await p.waitForFunction(()=>document.querySelector('#fxInfo').textContent.includes('Cuadro 11 / 11'))
 }
 let index=0
 for(const atlas of assets.atlases)for(const e of atlas.effects){
  await p.selectOption('#effect',e.id)
  await p.click('#reset')
  await p.locator('#frame').fill('2')
  await p.waitForFunction(()=>document.querySelector('#fxInfo').textContent.includes('Cuadro 2'))
  assert.match(await p.innerText('#fxInfo'),new RegExp('Fila '+e.row))
  await p.screenshot({path:'checks/fx-'+index+++'.jpg',clip:{x:310,y:100,width:500,height:500}})
  await p.click('#next')
  await p.waitForFunction(()=>document.querySelector('#fxInfo').textContent.includes('Cuadro 3'))
 }
 await p.selectOption('#move','29')
 await p.click('#reset')
 const n=Number(await p.locator('#frame').getAttribute('max'))-48
 for(const f of [n-4,n,n+8,n+12]){
  await p.locator('#frame').fill(String(f))
  await p.waitForFunction(x=>document.querySelector('#status').textContent.includes(' '+x+' /'),f)
  await p.screenshot({path:'checks/slam-'+(f-n)+'.jpg'})
 }
 assert.deepEqual(errors,[])
 console.log('20 VFX and ultimate OK')
}finally{await browser.close()}
