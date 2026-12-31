import {chromium} from 'playwright'
import {visit,storeCareer} from './site.mjs'
import assert from 'node:assert/strict'
import {create,advance} from '../src/core/career.ts'
import {GameFlowDirector as Flow} from '../src/core/GameFlowDirector.ts'
import {defaultProfile} from '../src/core/model.ts'
function classic(){
 for(let seed=1;seed<100;seed++){
  let c=create({...defaultProfile,last:'Camino'},'camino',seed)
  for(let step=0;step<30&&c.season===1;step++){
   const d=Flow.inspect(c)
   if(d.special)return c
   c=advance(c,d.canPlay2D?{attempt:{kind:d.kind,won:true,id:d.token}}:{})
  }
 }
 throw Error('Sin clásico elegible')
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
const practice=create({...defaultProfile,pos:2,style:3},'practice',412)
await storeCareer(p,practice)
await p.reload()
await hit('Partidas');await hit('Continuar')
await p.locator('.card').first().tap()
await hit('Ir a pretemporada')
await p.locator('.card').first().tap()
await snap('mobile-profile')
assert.equal(await p.getByText('Jugar en 3D').count(),0)
await hit('Simular')
await p.locator('.moment .actions button').first().tap()
await p.locator('.rapid').waitFor()
await p.waitForTimeout(280)
await snap('mobile-mini')
if(await p.getByRole('button',{name:'Lanzar',exact:true}).count())await hit('Lanzar')
await p.locator('.qresult').waitFor()
await p.waitForTimeout(240)
await p.reload()
assert.match(await p.locator('.moment h1').innerText(),/lectura del rival/i)
await hit('Menú')
const c=classic()
await storeCareer(p,c)
await p.reload()
await hit('Partidas')
await p.locator('.modal .row').filter({hasText:c.profile.last}).getByRole('button',{name:'Continuar'}).first().tap()
await hit('Jugar en 3D');await hit('Volver')
await p.reload()
assert.match(await p.locator('.moment h1').innerText(),/clásico/i)
await hit('Jugar en 3D');await hit('A la cancha')
await p.waitForTimeout(900)
await snap('mobile-court');await hit('Pase')
await p.getByText('Continuar',{exact:true}).waitFor({timeout:120000})
const score=await p.locator('.cover h2').innerText()
await p.reload()
await hit('Info');await hit('Calendario')
const line=await p.locator('.modal .row').allInnerTexts()
assert.ok(line.some(row=>row.includes(score)&&row.includes('Liga')),line.join(' ')+' debe incluir '+score)
await hit('Cerrar')
assert.match(await p.locator('.flowTrack').innerText(),/Partido 3D · Completado/i)
assert.equal(await p.getByText('Jugar en 3D').count(),0)
await hit('Info');await hit('Retirarme');await hit('Preparar despedida');await hit('Simular')
await hit('Info')
assert.equal(await p.getByRole('button',{name:/Importar|Exportar/i}).count(),0)
await hit('Cerrar')
await hit('Seguir como entrenador');await hit('Menú');await hit('Partidas')
assert.equal(await p.getByText('Continuar',{exact:true}).count(),2)
assert.deepEqual(errors,[])
console.log('Chrome táctil · debut sin WebGL, reto 2D, recarga, clásico 3D, planilla y retiro correctos.')
}finally{await browser.close()}