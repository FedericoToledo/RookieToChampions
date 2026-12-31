import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage()
 const errors=[]
 p.on('pageerror',err=>errors.push(err.message.slice(0,160)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
 p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url().slice(0,100))})
 p.setDefaultTimeout(30000)
 await p.goto(pathToFileURL('Rookie To Champion.html').href)
 await p.waitForTimeout(1200)
 await p.screenshot({path:'checks/portable.jpg',quality:82})
 assert.ok((await p.locator('.keyart').evaluate(el=>getComputedStyle(el).backgroundImage)).includes('blob:'))
 await p.getByText('Partido arcade',{exact:true}).click()
 assert.equal(await p.getByRole('button',{name:'Ver jugadores 3D'}).count(),0)
 await p.locator('.arcadelist button').first().click()
 await p.getByText('A la cancha').click()
 await p.locator('.webgl canvas').waitFor()
 assert.deepEqual(errors,[])
 console.log('HTML portátil con WebGL, sin solicitudes HTTP')
}finally{await browser.close()}