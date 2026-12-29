import {chromium} from 'playwright'
import {visit} from './site.mjs'
import assert from 'node:assert/strict'
import {create,advance} from '../src/core/career.ts'
import {GameFlowDirector as Flow} from '../src/core/GameFlowDirector.ts'
import {defaultProfile} from '../src/core/model.ts'
function final(){
 for(let seed=1;seed<100;seed++){
  let c=create(defaultProfile,'camino',seed)
  for(let step=0;step<30&&c.season===1;step++){
   const d=Flow.inspect(c)
   if(c.step===12&&d.special)return c
   c=advance(c,d.canPlay2D?{attempt:{kind:d.kind,won:true,id:d.token}}:{})
  }
 }
 throw Error('Sin final elegible')
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
p.setDefaultTimeout(30000)
const errors=[]
p.on('pageerror',err=>{console.error(err.message);errors.push(err.message)})
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await visit(p)
const hit=label=>p.getByRole('button',{name:label,exact:true}).first().tap()
const snap=name=>p.screenshot({path:'checks/'+name+'.jpg',quality:86})
await hit('Ajustes');await p.locator('select').first().selectOption('Instantánea');await p.locator('select').nth(1).selectOption('Baja');await hit('Cerrar')
await hit('Jugador');await hit('Siguiente');await hit('Alero');await hit('Siguiente');await hit('Arcade')
await p.locator('select').last().selectOption('1')
await hit('Empezar carrera')
await p.locator('.card').first().tap()
await hit('Ir a pretemporada')
await p.locator('.card').first().tap()
await p.locator('.offer').nth(1).tap()
await snap('mobile-profile')
assert.equal(await p.getByText('Jugar en 3D').count(),0)
await hit('Simular');await hit('Simular la rueda')
await p.locator('.decision').first().tap()
await hit('Elegir práctica');await hit('El tiro perfecto')
await p.waitForTimeout(280)
await snap('mobile-mini')
await hit('Lanzar')
await p.locator('.qresult').waitFor()
await p.waitForTimeout(240)
await p.reload()
assert.match(await p.locator('.flowTrack').innerText(),/1 \/ [67]/)
await hit('Menú');await hit('Partidas')
const c=final()
await p.locator('input[type=file]').setInputFiles({name:'serie.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(c))})
await hit('Jugar en 3D');await hit('Volver')
await p.reload()
const check=await p.locator('.flowTrack').innerText()
assert.ok(check.includes(String(c.flow.completed2DMinigames)+' / '))
await hit('Jugar en 3D');await hit('A la cancha')
await p.waitForTimeout(900)
await snap('mobile-court');await hit('Pase')
await p.getByText('Continuar',{exact:true}).waitFor({timeout:120000})
const score=await p.locator('.cover h2').innerText()
await p.reload()
await hit('Calendario')
const line=await p.locator('.modal .row').allInnerTexts()
assert.ok(line.some(row=>row.includes(score)&&row.includes('Final')),line.join(' ')+' debe incluir '+score)
await hit('Cerrar')
assert.match(await p.locator('.flowTrack').innerText(),/0 \/ [67]/)
assert.equal(await p.getByText('Jugar en 3D').count(),0)
await hit('Retirarme');await hit('Preparar despedida');await hit('Simular')
const download=p.waitForEvent('download');await hit('Exportar')
const data=await (await download).path()
await hit('Menú');await hit('Partidas')
await p.locator('input[type=file]').setInputFiles(data)
await hit('Seguir como entrenador');await hit('Menú');await hit('Partidas')
assert.equal(await p.getByText('Continuar',{exact:true}).count(),3)
assert.deepEqual(errors,[])
console.log('Chrome táctil · debut sin WebGL, reto 2D, recarga, final 3D, planilla, retiro, exportación e importación correctos.')
}finally{await browser.close()}