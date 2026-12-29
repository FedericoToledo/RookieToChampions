const {chromium}=require('playwright')
const fs=require('fs')
const img=path=>'data:image/png;base64,'+fs.readFileSync(path).toString('base64')
const ref=img('player/modelo.png')
let panels=''
for(let i=0;i<3;i++){
 const px=[196,959,196][i],py=i==2?512:0
 const model=img('work/rev6_'+i+'.png')
 panels+='<article><h2>'+['Frente','Perfil','Espalda'][i]+'</h2><section><div class="ref" style="background-image:url('+ref+');background-position:'+ (150-px)+'px -'+py+'px"></div><div style="background-image:url('+model+');background-position:center;background-size:568.2px 512px"></div></section><footer>Referencia<span>Modelo 3D</span></footer></article>'
}
const html=`<!DOCTYPE html><meta charset="utf-8"><style>*{box-sizing:border-box}body{background:#0b111b;color:white;font:14px system-ui;margin:0}header{padding:20px 24px;display:flex;align-items:center;justify-content:space-between;background:#152238}button{background:#324760;color:white;border:0;border-radius:6px;padding:9px;cursor:pointer}main{display:flex;gap:12px;margin:12px}article{background:#1c2a3d;border-radius:6px;overflow:hidden;min-width:600px}section{display:flex;position:relative}section div{width:300px;height:512px;position:relative}h2,footer{margin:0;padding:10px 14px;font-size:14px}span{margin-left:230px}section div:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent 149px,#ffca55aa 150px, transparent 151px),repeating-linear-gradient(90deg,#d3efff33 0 1px,transparent 1px 10px),repeating-linear-gradient(0deg,#d3efff33 0 1px,transparent 1px 10px);background-position:0 0,0 0,0 -4px}section:after{content:"";position:absolute;inset:0;background:linear-gradient(#50efff88,#50efff88) 0 81px/100% 1px no-repeat,linear-gradient(#50efff88,#50efff88) 0 205px/100% 1px no-repeat,linear-gradient(#50efff88,#50efff88) 0 311px/100% 1px no-repeat,linear-gradient(#50efff88,#50efff88) 0 411px/100% 1px no-repeat,linear-gradient(#50efff88,#50efff88) 0 488px/100% 1px no-repeat}.off section:after,.off section div:after{display:none}</style><header><b>PLANTEL 06 &nbsp; / &nbsp; Cuadrícula de 10 px · Altura de referencia 476 px</b><button onclick="document.body.classList.toggle('off')">Mostrar u ocultar grilla</button></header><main>${panels}</main>`
fs.writeFileSync('work/Grilla.html',html)
;(async()=>{const b=await chromium.launch({channel:'chrome'})
const page=await b.newPage({viewport:{width:1848,height:692}})
await page.setContent(html);await page.waitForTimeout(400)
await page.screenshot({path:'work/Grilla.png'})
await page.click('button');await page.locator('article').first().screenshot({path:'work/Frente.png'})
await page.setViewportSize({width:1080,height:332})
const views=[['Referencia',ref,196,1],['Reposo',img('work/rev6_0.png'),455,512/820],['Brazos abiertos',img('work/rev6_4.png'),455,512/820]]
await page.setContent('<style>body{margin:0;display:flex;background:#101727;color:white;font:600 15px system-ui}div{width:360px;height:286px;background-repeat:no-repeat}footer{padding:12px 18px}</style>'+views.map(([name,url,c,r])=>'<article><div style="background-image:url('+url+');background-size:auto '+(r===1?1638.4:819.2)+'px;background-position:'+(180-c*r*1.6)+'px -5px"></div><footer>'+name+'</footer></article>').join(''))
await page.waitForTimeout(250)
await page.screenshot({path:'work/Hombros.png'})
await b.close()})()
