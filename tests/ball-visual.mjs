import {chromium} from 'playwright'
import {build} from 'esbuild'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import path from 'node:path'

const bundle=await build({entryPoints:['tests/ball-scene.ts'],bundle:true,write:false,format:'iife',globalName:'review',loader:{'.ts':'ts'}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:720,height:440}})
 p.on('console',m=>{if(m.type()==='log')console.log(m.text())})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('http://localhost/**',r=>{
  const file=new URL(r.request().url()).pathname
  if(file==='/')return r.fulfill({contentType:'text/html',body:'<body style="margin:0"></body>'})
  const target=path.resolve('dist','.'+file)
  return target.startsWith(path.resolve('dist')+path.sep)?r.fulfill({path:target}):r.abort()
 })
 await p.goto('http://localhost/')
 await p.addScriptTag({content:bundle.outputFiles[0].text})
 const {images,checks}=await p.evaluate(()=>review.run())
 for(const [key,url] of Object.entries(images))fs.writeFileSync('checks/'+key+'.jpg',Buffer.from(url.split(',')[1],'base64'))
 console.log(checks)
 assert.deepEqual(errors,[])
 assert.ok(Object.values(checks).every(Boolean))
}finally{await browser.close()}
