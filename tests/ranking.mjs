import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {visit,storeCareer} from './site.mjs'
import {create} from '../src/core/career.ts'
import {defaultProfile} from '../src/core/model.ts'
import {recordRank} from '../src/core/ranking.ts'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.setDefaultTimeout(6000)
 await visit(p)
 const click=name=>p.getByRole('button',{name,exact:true}).first().click()
 const board=p.locator('.homeRanks')
 const names=board.locator('.leaders b'),scores=board.locator('strong')
 await names.first().waitFor()
 const weekly=await names.allTextContents()
 assert.equal(weekly.length,6)
 for(const period of ['Esta semana','Este mes']){
  await click(period)
  assert.deepEqual(await names.allTextContents(),weekly)
  assert.deepEqual(await scores.allTextContents(),['8','5','2','3','2','1'])
  assert.doesNotMatch(await board.innerText(),/demo/i)
 }
 await p.waitForTimeout(750)
 await board.screenshot({path:'checks/top3-month.jpg'})
 for(let i=1;i<=3;i++){
  const c=create({...defaultProfile,first:'Prueba '+i,team:i},String(i),31)
  recordRank(c,'player',i*28,0)
  recordRank(c,'coach',20-i,0)
  await storeCareer(p,c)
 }
 await p.reload()
 await p.locator('.homeRanks .leaders b').filter({hasText:'Prueba 3'}).first().waitFor()
 for(const period of ['Esta semana','Este mes']){
  await click(period)
  assert.deepEqual(await scores.allTextContents(),['84','56','28','19','18','17'])
  assert.ok((await names.allTextContents()).every(name=>name.startsWith('Prueba')))
 }
 await p.waitForTimeout(700)
 await p.screenshot({path:'checks/top3.jpg'})
 await p.setViewportSize({width:360,height:690})
 await click('Ranking · Top 3')
 await click('Esta semana')
 assert.equal(await p.locator('.modal .leaders li').count(),6)
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 console.log('Ranking OK')
}finally{await browser.close()}
