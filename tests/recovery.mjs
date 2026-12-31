import {chromium} from 'playwright'
import {visit,storeCareer} from './site.mjs'
import assert from 'node:assert/strict'
import {create,advance} from '../src/core/career.ts'
import {defaultProfile} from '../src/core/model.ts'
const browser=await chromium.launch({channel:'chrome'})
try {
 const p=await browser.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await visit(p)
 const click=label=>p.getByRole('button',{name:label,exact:true}).first().click()
 const fixture=advance(create(defaultProfile,'antigua',44))
 const file={...fixture,version:3,flow:undefined}
 await storeCareer(p,file)
 await p.reload()
 await click('Partidas')
 assert.equal(await p.locator('input[type=file]').count(),0)
 const fileActions=p.getByRole('button',{name:/Importar|Exportar/i})
 assert.equal(await fileActions.count(),0)
 await click('Continuar')
 await click('Info')
 assert.equal(await fileActions.count(),0)
 await click('Retirarme')
 await p.getByRole('button',{name:'Preparar despedida'}).waitFor()
 await click('Cerrar')
 const text=await p.locator('.flowTrack').innerText()
 await click('Ir a pretemporada')
 await p.locator('.deck').waitFor()
 // Se ensaya una escritura dañada en el contexto efímero de Chrome creado por esta prueba.
 await p.evaluate(async()=>{
   const id=sessionStorage.activeCareer
   await new Promise((ok,no)=>{
     const db=indexedDB.open('leyenda-clubes-26',1)
     db.onsuccess=()=>{
       const tx=db.result.transaction('slots','readwrite'),store=tx.objectStore('slots'),req=store.get(id)
       req.onsuccess=()=>{if(!req.result||req.result.step!==1)tx.abort();else store.put({...req.result,stats:null},id)}
       tx.onabort=()=>no(Error('No se guardó la pretemporada'))
       tx.oncomplete=()=>{db.result.close();ok()}
     }
   })
 })
 await p.reload()
 assert.equal(await p.locator('.flowTrack').innerText(),text)
 await click('Ir a pretemporada')
 await p.locator('.deck').waitFor()
 await p.reload()
 await p.locator('.deck').waitFor()
 assert.deepEqual(errors,[])
 console.log('Chrome · lectura local v3, menús sin archivos, recuperación desde el respaldo y escritura posterior correctas.')
}finally{await browser.close()}