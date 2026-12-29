import {chromium} from 'playwright'
import {visit} from './site.mjs'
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
 await click('Partidas')
 await p.locator('input[type=file]').setInputFiles({name:'partida-v3.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(file))})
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
 console.log('Chrome · importación v3, recuperación desde el respaldo y escritura posterior correctas.')
}finally{await browser.close()}