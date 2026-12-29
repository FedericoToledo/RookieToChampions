import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1260,height:820}})
 await page.goto(pathToFileURL('checks/revision.html').href)
 const pieces=await page.locator('img').evaluateAll(async items=>{
  await Promise.all(items.map(node=>{node.loading='eager';return node.decode()}))
  return items.length
 })
 assert.ok(pieces>=40)
 for(const width of [1260,390]){
  await page.setViewportSize({width,height:820})
  await page.screenshot({path:'checks/galeria-'+width+'.jpg',quality:84})
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
 }
 console.log(pieces,'capturas locales verificadas en la galería.')
}finally{await browser.close()}