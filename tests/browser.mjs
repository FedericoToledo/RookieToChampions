import {chromium} from 'playwright'
import {visit} from './site.mjs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1280,height:800}})
p.setDefaultTimeout(6000)
const errors=[]
p.on('pageerror',err=>{console.log(err.message);errors.push(err.message)})
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
let engine=false
p.on('request',r=>{if(r.url().includes('/three-'))engine=true})
const click=label=>p.getByRole('button',{name:label,exact:true}).first().click()
const snap=name=>p.screenshot({path:'checks/'+name+'.jpg',quality:85})
await visit(p)
await click('Ajustes');await p.locator('select').first().selectOption('Instantánea');await click('Cerrar')
for(const name of ['Entrenador','Manager general','Modo historia','Salón de la fama','Tienda de personalización','Partidas']){
 await click(name)
 if(name==='Modo historia')await click('Menú');else await click('Cerrar')
}
await click('Jugador');await click('Siguiente');await click('Base');await click('Siguiente');await click('Empezar carrera')
await p.locator('.card').first().click()
await click('Ir a pretemporada')
const options=await p.locator('.deck').innerText()
await p.reload();await p.locator('.deck').waitFor()
assert.equal(await p.locator('.deck').innerText(),options)
for(const name of ['Estadísticas','Trayectoria','Plantel','Calendario','Entrenar','Representante','Aspecto']){
 await click(name);await click('Cerrar')
}
await p.locator('.card').first().click()
await p.locator('.offer .fabric').first().waitFor()
await p.waitForTimeout(450)
await snap('offers')
await p.locator('.offer').first().click()
await snap('debut')
await click('Simular')
await click('Simular la rueda')
await p.locator('.decision').first().click()
await click('Elegir práctica');await click('El tiro perfecto');await click('Lanzar');await click('Continuar')
let year=0,steps=0
while(++steps<560){
 if(await p.getByText('Seguir como entrenador').count())break
 if(await p.locator('.paper').count()){
 year++
 if(year===1)await snap('paper')
 }
 const a=p.locator('.moment .card,.moment .offer,.moment .decision,.moment [data-next]').first()
 await a.click()
}
assert.equal(year,23)
await snap('retired')
await click('Seguir como entrenador');await click('Dirigir temporada')
await p.getByText(/2049 ·/).first().waitFor()
await snap('coach')
assert.equal(engine,false)
assert.deepEqual(errors,[])
console.log('Carrera de 23 años en Chrome completada en',steps,'decisiones. Sin carga de Three.js ni errores.')
}finally{await b.close()}