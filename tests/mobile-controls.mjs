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
 for(const [width,height] of [[390,844],[320,568],[360,640],[375,667],[412,915],[430,932],[844,390],[667,375],[640,360],[915,412],[932,430],[568,320]]){
  await p.setViewportSize({width,height})
   await p.locator('.aimPercent').waitFor()
   const buttons=p.locator('.touch button,.touch .stick,.stop,.gameFull,.gameSettings')
   assert.equal(await buttons.count(),8)
   const sizes=await buttons.evaluateAll(nodes=>{
    const meter=document.querySelector('.courtMeter').cloneNode()
    meter.style.display='block'
    document.querySelector('.webgl').append(meter)
    const rects=[...nodes,meter].map(n=>n.getBoundingClientRect())
    meter.remove()
    const clashes=[]
    rects.forEach((a,i)=>rects.slice(i+1).forEach((b,j)=>{
     if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)clashes.push([i,i+j+1])
    }))
    return {stick:Math.round(rects[nodes.findIndex(n=>n.matches('.stick'))].width),button:Math.round(rects[nodes.findIndex(n=>n.matches('.touch button'))].width),clashes}
   })
   console.log(width,height,sizes)
   assert.deepEqual(sizes.clashes,[])
   if(width>height){
    assert.equal(sizes.button,Math.round(Math.min(82,height*.2)))
    assert.ok(sizes.stick>=109&&sizes.stick<=142)
   }else{
    assert.equal(sizes.button,Math.round((width-20-2*Math.max(8,width*.022))/3.72))
    assert.ok(sizes.stick>=125)
   }
   const jump=await p.locator('.key-jump').boundingBox(),run=await p.locator('.key-shift').boundingBox()
   assert.ok(jump.y+jump.height<run.y&&jump.x===run.x)
   await p.screenshot({path:'checks/pad-'+width+'.jpg'})
   const hidden=await buttons.evaluateAll(nodes=>nodes.filter(n=>{
    const r=n.getBoundingClientRect()
    return r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1||!n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   }).map(n=>n.innerText))
   assert.deepEqual(hidden,[])

  console.log(width,height,'OK')
 }
 await p.locator('.gameFull').tap()
 await p.waitForFunction(()=>!!document.fullscreenElement)
 await p.locator('.gameFull').tap()
 await p.waitForFunction(()=>!document.fullscreenElement)
 await p.keyboard.press('p')
 await tap('Reanudar')
 await tap('Pausa')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
