import {chromium} from 'playwright'
import {visit} from './site.mjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:{width:1100,height:850}})
const errors=[]
p.setDefaultTimeout(7500)
p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().includes('/three-'))errors.push('Three.js cargado')})
await visit(p)
const click=name=>p.getByRole('button',{name,exact:true}).first().click()
await click('Partido arcade');await click('Práctica rápida · 2D')
for(const i of (process.argv[2]?process.argv[2].split(',').map(Number):Array.from({length:20},(_,n)=>n))){
 await p.locator('.modal .fields button').nth(i).click()
 const area=p.locator('.rapid')
 await area.waitFor();await p.waitForTimeout(470)
 await area.screenshot({path:'checks/reto-'+(i+1)+'.jpg',quality:89})
 if(i===0)await click('Lanzar')
 if(i===1){await p.waitForTimeout(3200);await p.locator('.tactics4 button').first().click()}
 if(i===2){await p.locator('.pawn').first().click()}
 if(i===3){await click('Tirar dados');await p.waitForTimeout(450);if(!await p.locator('.qresult').count())await p.locator('.dicebox button').first().click()}
 if(i===5){await p.locator('.four button').first().click();assert.equal(await p.locator('.four button:disabled').count(),2)}
 if(i===7){await click('Soltar');await p.locator('.qresult').waitFor({timeout:10000})}
 const outcome=p.locator('.qresult')
 const done=async()=>await outcome.count()>0
 if(i===1&&!await done())await p.locator('.tactics4 button').first().click()
 if(i===2)for(let j=0;j<6&&!await done();j++)await p.locator('.pawn').first().click()
 if(i===3)for(let j=0;j<2&&!await done();j++)await click('Tirar dados')
 if(i===4)await click('Izquierda')
 if(i===5)for(let j=0;j<12&&!await done();j++)await p.locator('.four button:enabled').first().click()
 if(i===6)for(let j=0;j<5;j++)await click('Capturar')
 if(i===8)await p.locator('.launch').click({position:{x:180,y:46}})
 if(i===9)await p.locator('.steal').click({force:true})
 if(i===10)for(let j=0;j<5;j++){await click('Fijar dirección');await click('Fijar potencia')}
 if(i===11)for(const k of await p.locator('.drill span').allTextContents())await p.keyboard.press(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown']['←↑→↓'.indexOf(k)])
 if(i===12)for(let j=0;j<6;j++)await p.locator('.zones button:has(span)').click()
 if(i===13)await click('¡Saltar!')
 if(i===14){
 const r=await p.locator('.drawpass').boundingBox()
 await p.mouse.move(r.x+r.width*.09,r.y+r.height*.5);await p.mouse.down()
 await p.mouse.move(r.x+r.width*.87,r.y+r.height*.5,{steps:9});await p.mouse.up()
 }
 if(i===15){
 for(let j=0;j<15&&!await done();j++){
 await p.locator('.locker button:enabled').first().click()
 await p.locator('.locker button:enabled').first().click()
 await p.waitForTimeout(720)
 }}
 if(i===16)for(let j=0;j<25&&!await done();j++)await p.locator('.routes button.attack').click()
 if(i===17){
 const r=await p.getByText('Empujar',{exact:true}).boundingBox()
 await p.mouse.move(r.x+10,r.y+10);await p.mouse.down();await p.waitForTimeout(900);await p.mouse.up()
 }
 if(i===18){const preference=await p.locator('.qplay strong').innerText();const clips=await p.locator('.clips button').allTextContents();for(const j of clips.map((_,idx)=>idx).sort((a,b)=>Number(clips[b].toLowerCase().includes(preference.toLowerCase()))-Number(clips[a].toLowerCase().includes(preference.toLowerCase()))).slice(0,3))await p.locator('.clips button').nth(j).click();await click('Presentar')}
 if(i===19){
 await click('Derecha')
 if(!await done())await p.locator('.steal').click({force:true})
 if(!await done())await click('Lanzar')
 if(!await done())await click('¡Saltar!')
 }
 await outcome.waitFor({timeout:26000})
 console.log(i+1,await outcome.locator('b').innerText())
 if(i===0||i===18){await p.waitForTimeout(980);await area.screenshot({path:'checks/resolucion-'+i+'.jpg'})}
 await click('Cerrar');await click('Partido arcade');await click('Práctica rápida · 2D')
}
assert.deepEqual(errors,[])
}finally{await browser.close()}