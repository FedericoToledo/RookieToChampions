const {chromium}=require('playwright')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:1210,height:820,deviceScaleFactor:1}})
const errors=[];page.on('pageerror',e=>errors.push(e.message))
await page.goto(require('url').pathToFileURL(process.cwd()+'/work/Visor.html').href)
await page.waitForSelector('#status',{state:'detached',timeout:60000})

for(const [i,a] of [0,-Math.PI/2,Math.PI,0,0,Math.PI,.63].entries()){
 if(i===3)await page.check('#hideShirt')
 if(i===4)await page.selectOption('#pose','1')
 if(i===6){await page.uncheck('#hideShirt');await page.check('#play')}
 await page.evaluate(a=>window.testAngle(a),a)
 await page.waitForTimeout(360)
 await page.locator('main').screenshot({path:'work/rev6_'+i+'.png'})
}
await page.selectOption('#maps','Musculatura');await page.waitForTimeout(400)
await page.locator('main').screenshot({path:'work/rev6_map.png'})
if(errors.length)throw Error(errors.join(' | '))
}finally{await browser.close()}
})()
