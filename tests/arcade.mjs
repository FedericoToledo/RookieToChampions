import {chromium} from 'playwright'
import {visit} from './site.mjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1200,height:720}})
p.setDefaultTimeout(16000)
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,220))})
const snap=name=>p.screenshot({path:'checks/'+name+'.jpg',quality:90})
await visit(p)
const click=text=>p.getByRole('button',{name:text,exact:true}).click()
await click('Ajustes');await p.locator('select').first().selectOption('Instantánea');await p.locator('select').nth(1).selectOption('Baja');await click('Cerrar')
await click('Partido arcade');await p.locator('.arcadelist button').first().click()
await p.waitForTimeout(1400)
await snap('pre')
await click('A la cancha')
await p.keyboard.down('d');await p.waitForTimeout(750);await p.keyboard.up('d')
await snap('arena')
await p.keyboard.press('k');await p.waitForTimeout(500);await p.keyboard.press('Escape')
await click('Reanudar');await click('Pausa');await click('Volver')
await click('Partido arcade');await p.locator('.arcadelist button').nth(7).click()
await click('A la cancha');await p.keyboard.down('j');await p.waitForTimeout(530);await p.keyboard.up('j')
await p.getByText('Continuar').waitFor({timeout:45000});await snap('result')
await click('Repetición');await p.getByText('Continuar').waitFor();await click('Continuar')
assert.deepEqual(errors,[])
}finally{await browser.close()}