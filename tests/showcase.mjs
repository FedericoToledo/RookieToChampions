import {chromium} from 'playwright'
import {visit} from './site.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-precise-memory-info']})
const errors=[],results=[]
try{
for(const mobile of [false,true]){
const viewport=mobile?{width:390,height:844}:{width:1366,height:768}
const p=await b.newPage({viewport,hasTouch:mobile,isMobile:mobile})
if(mobile)await p.addInitScript(()=>localStorage.quality='Baja')
p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,500));if(m.type()==='error')errors.push(m.text())})
p.setDefaultTimeout(30000)
await visit(p,'/dev/graphics-showcase?detalle')
await p.locator('.takes').waitFor()
const readyMs=await p.evaluate(()=>Math.round(performance.now()))
const snapshot=async (n,clip)=>p.screenshot({path:'checks/'+n+'.jpg',quality:93,clip})
await p.waitForTimeout(1000)
const stats=await p.locator('.webgl').evaluate(async el=>{
 const gl=el.querySelector('canvas').getContext('webgl2')
 const renderer=gl.getExtension('WEBGL_debug_renderer_info')
 const begin=performance.now()
 let frames=0
 do{await new Promise(requestAnimationFrame);frames++}while(performance.now()-begin<5000)
 return {renderer:renderer?gl.getParameter(renderer.UNMASKED_RENDERER_WEBGL):'N/D',frames,fps:Math.round(frames*10000/(performance.now()-begin))/10,heapMiB:Math.round(performance.memory.usedJSHeapSize/1048576),...el.dataset}
})
assert.equal(stats.model,mobile?'Plantel 06 Lite':'Plantel 06')
results.push({mobile,viewport,readyMs,...stats})
console.log(results.at(-1))
if(mobile)await snapshot('cancha-movil')
else{
for(const [i,name] of ['cancha','retrato','tiro','volcada','festejo'].entries()){
 await p.locator('.takes button').nth(i).click()
 if(i===2||i===3)await p.waitForFunction(()=>document.querySelector('.takes').innerText.toLowerCase().includes('seguir'))
 await p.waitForTimeout(i===4?420:720)
 await snapshot(name)
 if(i===0)await snapshot('publico',{x:0,y:106,width:780,height:197})
 if(i===1)await snapshot('iluminacion',{x:0,y:0,width:920,height:670})
}
}
await p.close()
}
fs.writeFileSync('checks/metrics.json',JSON.stringify(results,null,2))
assert.deepEqual(errors,[])
}finally{await b.close()}