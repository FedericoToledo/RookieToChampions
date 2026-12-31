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
 await p.locator('.homeRanks .leaders em').first().waitFor()
 assert.equal(await p.locator('.homeRanks .leaders em').count(),6)
 await p.screenshot({path:'checks/top3-week.jpg'})
 await click('Este mes')
 assert.equal(await p.locator('.homeRanks .leaders em').count(),0)
 for(let i=1;i<=3;i++){
  const c=create({...defaultProfile,first:'Prueba '+i,team:i},String(i),31)
  recordRank(c,'player',i*28,0)
  recordRank(c,'coach',20-i,0)
  await storeCareer(p,c)
 }
 await p.reload()
 await p.locator('.homeRanks .leaders b').filter({hasText:'Prueba 3'}).first().waitFor()
 assert.equal(await p.locator('.homeRanks .leaders em').count(),0)
 assert.deepEqual(await p.locator('.homeRanks strong').allTextContents(),['84','56','28','19','18','17'])
 await click('Este mes')
 await p.waitForTimeout(700)
 await p.screenshot({path:'checks/top3.jpg'})
 await p.setViewportSize({width:360,height:690})
 await click('Ranking · Top 3')
 await click('Esta semana')
 assert.equal(await p.locator('.modal .leaders li').count(),6)
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 console.log('Ranking OK')
}finally{await browser.close()}
