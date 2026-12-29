const {PNG}=require('pngjs'),fs=require('fs')
const dir='work/Plantel6/',src='player/Plantel6/'
const read=p=>PNG.sync.read(fs.readFileSync(p)),write=(n,p)=>fs.writeFileSync(dir+n+'.png',PNG.sync.write(p))
const image=read(dir+'Muestras.png'),sw=image.width,sh=image.height
const {uv,tris,tones,xyz}=JSON.parse(fs.readFileSync('work/fibers.json'))
const N=2048,a=new Float32Array(N*N),b=new Float32Array(N*N)
function bell(t){return Math.exp(-t*t)}
function G(x,c,w){return bell((x-c)/w)}
function sat(t){return Math.min(1,Math.max(0,t))}
function sculpt(x,y,z){
 const u=Math.abs(x)
 let f=0,b=0
 if(z>1.01){
 const front=sat((.037-y)/.055), back=sat((y+.015)/.05)
 // chest, collarbones, rib cage and abs
 const pec=1.288+4.2*(u-.067)**2
 f+=.205*G(u,.078,.059)*G(z,1.353,.044)-.35*G(z,pec,.010)*G(u,.075,.066)
 f-=.28*G(u,0,.008)*G(z,1.353,.078)
 f-=.27*G(u,.135+.39*(z-1.34),.009)*G(z,1.372,.049)
 f+=.17*G(z,1.426+.25*u,.008)*G(u,.084,.071)-.21*G(z,1.44+.25*u,.011)*G(u,.074,.063)
 f-=.27*G(u,0,.006)*G(z,1.17,.125)
 for(const c of [1.245,1.177,1.109,1.042]){
  f+=.182*G(z,c,.023)*G(u,.038,.027)-.22*G(z,c-.03+.14*u,.0065)*G(u,.034,.033)
 }
 f-=.23*G(u,.078+.11*(z-1.13),.007)*G(z,1.182,.104)
 for(let i=0;i<3;i++)f-=.185*G(z,1.213+.62*(u-.092)-i*.041,.008)*G(u,.116,.027)
 // descending trapezius, shoulder blades, lats
 b+=.27*G(u,.053+.52*(1.568-z),.047)*G(z,1.50,.086)
 b+=.20*G(u,.046,.037)*G(z,1.39,.066)
 b-=.30*G(u,0,.009)*G(z,1.355,.188)
 b-=.28*G(z,1.231+1.24*u,.012)*G(u,.082,.057)
 b+=.14*G(z,1.32+.49*u,.031)*G(u,.121,.041)
 b-=.19*G(z,1.299+.49*u,.009)*G(u,.124,.036)
 b+=.18*G(u,.092+.34*(z-1.22),.035)*G(z,1.245,.12)
 b-=.2*G(u,.053+.47*(z-1.19),.011)*G(z,1.236,.078)
 f-=.22*G(u,.013+.47*(z-1.446),.007)*G(z,1.522,.066)
 // deltoid and arm
 const arm=sat((u-.133)/.048)
 if(u>.13){
 let d=.24*G(u,.223,.045)*G(z,1.457,.041)-.14*G(u,.264+.51*(z-1.418),.01)*G(z,1.433,.05)
 d-=.14*G(z,1.375+.9*(u-.227),.008)*G(u,.221,.034)
 f+=d+.23*G(u,.345,.066)*G(z,1.437,.028)-.28*G(z,1.395+2.5*(u-.346)**2,.009)*G(u,.35,.071)
 b+=d+.22*G(u,.347,.069)*G(z,1.423,.036)-.27*G(z,1.436-.35*(u-.342),.009)*G(u,.345,.054)
 const fore=.17*G(u,.511,.063)*G(z,1.437,.02)-.24*G(z,1.402+.145*(u-.495),.007)*G(u,.54,.078)
 f+=fore;b+=fore*.85
 }
 return f*front+b*back
 }
 const t=u-(.105-.085*(z-.625))
 const front=sat((.015-y)/.048),back=sat((y+.034)/.054)
 f+=.25*G(t,.003,.031)*G(z,.692,.112)
 f+=.24*G(t,-.037,.022)*G(z,.608,.044)+.18*G(t,.047,.024)*G(z,.644,.066)
 f-=.3*G(t,-.009-.46*(z-.59),.008)*G(z,.634,.055)
 f-=.24*G(t,.016+.28*(z-.586),.008)*G(z,.659,.083)
 f-=.22*G(z,.584+4*t*t,.007)*G(t,0,.037)
 f+=.19*G(z,.553,.024)*G(t,0,.026)-.27*G(z,.521+7*t*t,.009)*G(t,0,.038)
 f+=.16*G(t,-.005,.012)*G(z,.415,.10)-.16*G(t,.012,.007)*G(z,.414,.078)
 b+=.21*G(t,-.032,.024)*G(z,.68,.10)+.22*G(t,.034,.026)*G(z,.693,.112)
 b-=.29*G(t,.01-.25*(z-.64),.008)*G(z,.656,.084)
 b-=.26*G(z,.55,.014)*G(t,0,.04)
 b+=.19*G(t,-.023,.024)*G(z,.454,.052)+.16*G(t,.031,.025)*G(z,.431,.054)-.21*G(t,.007,.008)*G(z,.453,.052)
 return f*front+b*back
}

const m=new Float32Array(N*N);const tone=tones.map(t=>.26+.73*t[0])
const pos=uv.map(([x,y])=>[x*N,(1-y)*N])
for(const [i,j,k] of tris){
 const [[x,y],[u,v],[s,t]]=[pos[i],pos[j],pos[k]]
 const d=(u-x)*(t-y)-(s-x)*(v-y)
 if(Math.abs(d)<1e-10)continue
 for(let Y=Math.max(0,Math.floor(Math.min(y,v,t)));Y<Math.min(N,Math.ceil(Math.max(y,v,t)));Y++)
 for(let X=Math.max(0,Math.floor(Math.min(x,u,s)));X<Math.min(N,Math.ceil(Math.max(x,u,s)));X++){
 let p=((X+.5-x)*(t-y)-(Y+.5-y)*(s-x))/d,q=((Y+.5-y)*(u-x)-(X+.5-x)*(v-y))/d
 if(Math.min(p,q,1-p-q)>=-.00001){
 const coord=c=>(1-p-q)*xyz[i][c]+p*xyz[j][c]+q*xyz[k][c]
 const v=sculpt(coord(0),coord(1),coord(2))
 m[Y*N+X]=v
 a[Y*N+X]=Math.max(.26,((1-p-q)*tone[i]+p*tone[j]+q*tone[k])*(1+v*.72))
 }
 }
}
for(let pass=0;pass<8;pass++){
 for(let i=N;i<a.length-N;i++)b[i]=a[i]||a[i-1]||a[i+1]||a[i-N]||a[i+N]
 a.set(b)
}
const clip=x=>Math.min(255,Math.max(0,Math.round(x)))
const mask=new PNG({width:N,height:N})
for(let i=0;i<m.length;i++){mask.data[4*i]=mask.data[4*i+1]=mask.data[4*i+2]=clip(128+245*m[i]);mask.data[4*i+3]=255}
write("Musculatura",mask)
function shade(name,skin=false){
 let target=skin?new PNG({width:N,height:N}):read(src+name+'.png'),w=target.width
 const h=new Float32Array(w*w)
 for(let y=0;y<w;y++)for(let x=0;x<w;x++){
 const id=y*w+x,i=4*id
 const px=(skin?x*4:x)%(sw-16)+8,py=(skin?y*4:y)%(Math.floor(sh/2)-20)+10+(skin?0:Math.floor(sh/2))
 const j=4*(py*sw+px)
 const l=(image.data[j]+2*image.data[j+1]+image.data[j+2])/4
 h[id]=l+167*m[id]
 for(let c=0;c<3;c++){
 target.data[i+c]=clip(skin?(image.data[j+c]*.35+[100,65,50][c])*Math.pow(a[id]||.95,.55):target.data[i+c]*(.32+.68*l/225))
 }
 target.data[i+3]=255
 }
 write(name,target)
 if(name.startsWith('Ocho')||name==='Pantalon')return
 const n=new PNG({width:w,height:w}),r=new PNG({width:w,height:w})
 for(let y=0;y<w;y++)for(let x=0;x<w;x++){
 const id=y*w+x,i=id*4
 let dx=(h[id-1]-h[id+1])*(skin?.0025:.003),dy=(h[id+w]-h[id-w])*(skin?.004:.003)
 if(!x||!y||x===w-1||y===w-1)dx=dy=0
 const scale=127/Math.hypot(dx,dy,1)
 n.data[i]=clip(128+scale*dx);n.data[i+1]=clip(128+scale*dy);n.data[i+2]=clip(128+scale);n.data[i+3]=255
 r.data[i]=r.data[i+1]=r.data[i+2]=clip(skin?160+(115-h[id]+167*m[id])*.52:187+(226-h[id])*.46);r.data[i+3]=255
 }
 const base=skin?'Piel':'Tejido'
 write(base+'Normal',n);write(base+'Rugosidad',r)
}
for(const n of ['Piel'])shade(n,n==='Piel')
