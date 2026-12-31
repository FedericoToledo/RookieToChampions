import fs from 'node:fs'
const dir='dist/assets/'
const files=fs.readdirSync(dir)
const modules=files.filter(f=>f.endsWith('.js'))
const entry=modules.find(f=>f.startsWith('index-'))
const data=(bytes,type)=>'data:'+type+';base64,'+Buffer.from(bytes).toString('base64')
const asset=(name,type)=>data(fs.readFileSync('dist/'+name),type)
const imports={}
for(const file of modules){
 let code=fs.readFileSync(dir+file,'utf8')
 for(const dep of modules)code=code.replaceAll('"./'+dep+'"','"ldb/'+dep+'"')
 // La hoja de estilos de cancha se incluye abajo. Los módulos de juego conservan import dinámico.
 code=code.replace(/__vite__mapDeps\(\[[0-9,]+\]\)/g,'[]')
 imports['ldb/'+file]=data(code,'text/javascript')
}
let css=files.filter(f=>f.endsWith('.css')).map(f=>fs.readFileSync(dir+f,'utf8')).join('\n')
const embedded={}
for(const file of ['portada.png','cartas.png','cartas-12.png','camiseta.png','marca.svg']){
 const id='--asset-'+file.split('.')[0]
 css=css.replaceAll('url(/'+file+')','var('+id+')')
 embedded[id]=asset(file,file.endsWith('.png')?'image/png':'image/svg+xml')
}
for(const name of ['plantel6.glb','plantel6-lite.glb','publico9.png'])embedded[name]=asset('models/'+name,name.endsWith('.png')?'image/png':'model/gltf-binary')
const ballFile='pelota_uv_limpia_1200x600.png'
embedded[ballFile]=asset('models/'+ballFile,'image/png')
for(const name of ['red','tribuna','murmullo','camara','corneta','grada','ovacion','defense','palmas','silbato','bocina']){
 const path='audio/'+name+'.mp3'
 embedded[path]=asset(path,'audio/mpeg')
}
for(const file of fs.readdirSync('dist/motion')){
 const path='motion/'+file
 embedded[path]=asset(path,'image/png')
}
const effects=JSON.parse(fs.readFileSync('src/vfx/manifest.json','utf8'))
for(const {file} of effects.atlases){
 const path='vfx/'+file.split('/').pop()
 embedded[path]=asset(path,'image/png')
}
const html='<!doctype html><html lang="es-AR"><meta charset="utf-8"><title>Rookie To Champion</title><meta name="viewport" content="width=device-width,initial-scale=1"><script>globalThis.ldbModels={};for(const [id,data] of Object.entries('+JSON.stringify(embedded)+')){const [header,body]=data.split(",");const raw=atob(body);const bytes=new Uint8Array(raw.length);for(let n=0;n<raw.length;n++)bytes[n]=raw.charCodeAt(n);const url=URL.createObjectURL(new Blob([bytes],{type:header.slice(5,-7)}));if(!id.startsWith("--"))globalThis.ldbModels[id]=url;else document.documentElement.style.setProperty(id,"url("+url+")")}</script><style>body{margin:0}'+css+'</style><div id="root"></div><script type="importmap">'+JSON.stringify({imports})+'</script><script type="module">import "ldb/'+entry+'"</script></html>'
fs.writeFileSync('Rookie To Champion.html',html)
