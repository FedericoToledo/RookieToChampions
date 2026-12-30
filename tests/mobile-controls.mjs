import {chromium} from 'playwright'
import {visit} from './site.mjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await visit(p)
 const tap=name=>p.getByRole('button',{name,exact:true}).first().tap()
 await tap('Ajustes')
 await p.locator('select').first().selectOption('Instantánea')
 await p.locator('select').nth(1).selectOption('Baja')
 await p.locator('.keySettings summary').tap()
 await p.locator('.keySettings button').filter({hasText:'Pausa'}).tap()
 await p.keyboard.press('p')
 await tap('Cerrar')
 await p.reload()
 await tap('Partido arcade')
 await p.locator('.arcadelist button').first().tap()
 await tap('A la cancha')
 for(const [width,height] of [[390,844],[320,568],[844,390],[568,320]]){
  await p.setViewportSize({width,height})
  for(const [menu,count] of [['Fintas',8],['Variar',7]]){
   await tap(menu)
   await p.locator('.padMenu').waitFor()
   const buttons=p.locator('.touch button,.stop')
   assert.equal(await buttons.count(),9+count)
   const hidden=await buttons.evaluateAll(nodes=>nodes.filter(n=>{
    const r=n.getBoundingClientRect()
    return r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1||!n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   }).map(n=>n.innerText))
   assert.deepEqual(hidden,[])
   await tap(menu)
  }
  console.log(width,height,'OK')
 }
 await p.keyboard.press('p')
 await tap('Reanudar')
 await tap('Pausa')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
