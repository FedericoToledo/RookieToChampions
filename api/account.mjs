import {get,put,del,list} from '@vercel/blob'
import {randomBytes,createHash,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {createRemoteJWKSet,jwtVerify} from 'jose'

const googleKeys=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))
const hash=s=>createHash('sha256').update(s).digest('hex')
const random=()=>randomBytes(32).toString('hex')
const derive=(password,salt)=>promisify(scrypt)(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024})
const cookie='__Host-rtc'
const attempts=new Map(),playAttempts=new Map()
const lifetime=7*86400
const privateBlob={access:'private',addRandomSuffix:false,contentType:'application/json'}
async function read(path){
 const item=await get(path,{access:'private',useCache:false})
 if(!item)return null
 return {value:await new Response(item.stream).json(),etag:item.blob.etag.replace(/^W\//,'')}
}
async function totals(){
 let plays=347,registered=112,cursor
 do{
  const page=await list({prefix:'activity/',cursor,limit:1000})
  for(const blob of page.blobs){
   if(blob.pathname.startsWith('activity/play/'))plays++
   if(blob.pathname.startsWith('activity/signup/'))registered++
  }
  cursor=page.hasMore?page.cursor:undefined
 }while(cursor)
 return {plays,registered}
}
function limited(ip,bucket=attempts){
 const now=Date.now()
 for(const [key,item] of bucket)if(item.until<now)bucket.delete(key)
 const entry=bucket.get(ip)||{count:0,until:now+60000}
 bucket.set(ip,entry)
 return ++entry.count>10
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const send=(code,data)=>res.status(code).json(data)
 const fail=(code,error)=>send(code,{error})
 const setCookie=token=>res.setHeader('Set-Cookie',cookie+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+(token?lifetime:0))
 if(req.method!=='POST'||req.headers.origin!=='https://'+req.headers.host||!req.headers['content-type']?.startsWith('application/json'))return fail(403,'Solicitud no válida.')
 try{
  const {action,username,password,credential,career,account,previous,operation}=req.body||{}
  if(action==='stats')return send(200,await totals())
  if(action==='play'){
   if(typeof operation!=='string'||!/^[a-f0-9-]{36}$/.test(operation))return fail(400,'ID inválido.')
   if(limited(req.headers['x-forwarded-for'],playAttempts))return fail(429,'Demasiados intentos.')
   await put('activity/play/'+operation+'.json','1',{...privateBlob,allowOverwrite:true})
   return send(200,{ok:true})
  }
  const google=process.env.GOOGLE_CLIENT_ID||''
  const token=req.headers.cookie?.split(/; */).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)
  const sessionPath=token&&/^[a-f0-9]{64}$/.test(token)?'sessions/'+hash(token)+'.json':null
  if(action==='logout'){
   if(sessionPath)await del(sessionPath)
   setCookie('')
   return send(200,{google})
  }
  const existing=sessionPath?(await read(sessionPath))?.value:null
  const current=existing?.until>Date.now()?existing.id:null
  if(action==='session'&&!current)return send(200,{google})
  if(action==='save'&&(!current||account!==current))return fail(401,'La sesión venció o cambió de cuenta. Volvé a iniciar sesión para seguir guardando.')
  let id=current,name,salt,digest
  const login=['register','login','google'].includes(action)
  if(login){
   if(limited(req.headers['x-real-ip']||req.socket.remoteAddress))return fail(429,'Esperá un minuto antes de volver a intentar.')
   if(action==='google'){
    if(!google||typeof credential!=='string')return fail(400,'Google no está configurado.')
    let claims
    try{({payload:claims}=await jwtVerify(credential,googleKeys,{audience:google,issuer:['https://accounts.google.com','accounts.google.com'],algorithms:['RS256']}))}
    catch{return fail(401,'No se pudo validar la cuenta de Google.')}
    if(!claims.sub||!claims.email_verified)return fail(401,'Google no verificó esta cuenta.')
    id=hash('google:'+claims.sub)
    name=String(claims.name||'Jugador de Google').slice(0,50)
   }else{
    name=typeof username==='string'?username.trim().normalize('NFC'):''
    if(!/^[\p{L}\p{N}_.-]{3,32}$/u.test(name))return fail(400,'Usá de 3 a 32 letras, números, puntos, guiones o guiones bajos.')
    if(typeof password!=='string'||password.length<10||password.length>128)return fail(400,'La contraseña debe tener entre 10 y 128 caracteres.')
    id=hash('user:'+name.toLowerCase())
   }
  }else if(action!=='save'&&action!=='session')return fail(400,'Acción inválida.')
  const path='accounts/'+id+'.json'
  const entry=await read(path)
  let user=entry?.value
  if(action==='register'||(action==='google'&&!user)){
   if(user)return fail(409,'El nombre de usuario ya está en uso.')
   if(action==='register'){
    salt=random()
    digest=(await derive(password,salt)).toString('hex')
   }
   user={name,salt,digest,slots:[]}
   await put(path,JSON.stringify(user),privateBlob)
   await put('activity/signup/'+hash(id)+'.json','1',privateBlob).catch(()=>console.error('Error al contar registro'))
  }else if(action==='login'){
   const key=await derive(password,user?.salt||random())
   if(!user||!timingSafeEqual(key,Buffer.from(user.digest,'hex')))return fail(401,'Usuario o contraseña incorrectos.')
  }
  if(!user)return fail(401,'Iniciá sesión nuevamente.')
  if(action==='save'){
   if(typeof operation!=='string'||!/^[0-9a-f-]{36}$/.test(operation))return fail(400,'Operación inválida.')
   if(typeof career?.id!=='string'||career.id.length>100||!Number.isSafeInteger(career.rev)||!career.profile||career.version!==5)return fail(400,'Partida inválida.')
   const last=user.slots.find(s=>s.career.id===career.id)
   if(last?.operation===operation)return send(200,{version:last.version})
   if((last?.version||null)!==previous||last&&last.career.rev>career.rev)return fail(409,'La partida cambió en otro dispositivo. No se guardaron los últimos cambios de este dispositivo.')
   const version=random()
   user.slots=[{version,career,operation},...user.slots.filter(s=>s!==last)]
   const body=JSON.stringify(user)
   if(Buffer.byteLength(body)>3500000)return fail(413,'No se pudo guardar la partida porque tu cuenta se quedó sin espacio.')
   await put(path,body,{...privateBlob,ifMatch:entry.etag,allowOverwrite:true})
   return send(200,{version})
  }
  if(login){
   const fresh=random()
   await put('sessions/'+hash(fresh)+'.json',JSON.stringify({id,until:Date.now()+lifetime*1000}),{...privateBlob,ttlDays:7})
   setCookie(fresh)
   if(sessionPath)await del(sessionPath).catch(()=>{})
  }
  return send(200,{google,user:{id,name:user.name},slots:user.slots})
 }catch(e){
  console.error('Account operation',e.constructor.name,e.code||'')
  return fail(503,'No se pudo completar la operación. Volvé a intentar.')
 }
}
