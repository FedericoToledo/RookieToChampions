import {Streak} from './Streak'
import {useEffect,useRef,useState} from 'react'
import type {Career} from '../core/model'
import {readSave} from '../core/save'

export type Account={id:string,name:string}
export type Session={google:string,user?:Account,slots?:{version:string,career:Career}[]}
export const portable=location.protocol==='file:'
export async function request<T=Session>(action:string,body:Record<string,unknown>={}):Promise<T>{
 const response=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...body}),signal:AbortSignal.timeout(18000)})
 if(!response.headers.get('content-type')?.includes('application/json'))throw Error('El servicio de cuentas no está disponible en esta versión.')
 const result=await response.json()
 if(!response.ok){
  const error=new Error(result.error||'No se pudo conectar con el servidor.')
  if(response.status<500)error.name='Rejected'
  throw error
 }
 return result
}
export function libraryOf(session:Session){
 const versions=new Map<string,string>()
 const rows=(session.slots||[]).map(({career,version})=>{
  const c=readSave(career)
  versions.set(c.id,version)
  return c
 })
 return {rows,versions}
}
type GoogleButton={initialize:(opts:{client_id:string,callback:(reply:{credential:string})=>void})=>void,renderButton:(el:HTMLElement,opts:object)=>void}
export function Login({signup,google,done}:{signup:boolean,google:string,done:(s:Session)=>void}){
 const [register,set]=useState(signup),[busy,working]=useState(false),[error,warn]=useState('')
 const button=useRef<HTMLDivElement>(null)
 const lock=useRef(false)
 async function submit(action:string,body:Record<string,unknown>){
  if(lock.current)return
  lock.current=true;working(true);warn('')
  try{done(await request(action,body))}
  catch(e){warn(e instanceof Error?e.message:'No se pudo iniciar sesión.')}
  finally{lock.current=false;working(false)}
 }
 useEffect(()=>{
  if(!google||portable)return
  let active=true
  const render=()=>{
   if(!active||!button.current)return
   const api=(window as unknown as {google:{accounts:{id:GoogleButton}}}).google.accounts.id
   api.initialize({client_id:google,callback:({credential})=>{if(active)void submit('google',{credential})}})
   api.renderButton(button.current,{type:'standard',theme:'filled_black',size:'large',text:'continue_with',locale:'es'})
  }
  const script=document.createElement('script')
  script.src='https://accounts.google.com/gsi/client'
  script.onload=render
  script.onerror=()=>warn('Google no está disponible en este momento.')
  document.head.appendChild(script)
  return ()=>{active=false;script.remove()}
 },[google])
 if(portable)return <p>La versión portátil guarda las partidas en este dispositivo. Para iniciar sesión, abrí <a href="https://rookie-to-champions.vercel.app">el juego en línea</a>.</p>
 return <div className="access">
 <p className="fxTitle"><Streak art={register?'munequeras':'medalla'}/>Guardá tus jugadores y seguí tu historia desde otro dispositivo.</p>
 <form key={String(register)} onSubmit={e=>{
  e.preventDefault()
  const fields=new FormData(e.currentTarget)
  void submit(register?'register':'login',{username:fields.get('username'),password:fields.get('password')})
 }}>
 <label>Usuario<input required autoComplete="username" name="username" minLength={3} maxLength={32} placeholder="Tu nombre de usuario" /></label>
 <label>Contraseña<input required name="password" type="password" minLength={10} maxLength={128} autoComplete={register?'new-password':'current-password'} placeholder="Mínimo 10 caracteres" /></label>
 <button disabled={busy} className="primary">{busy?'Conectando…':register?'Crear cuenta':'Iniciar sesión'}</button>
 </form>
 {error&&<p role="alert">{error}</p>}
 <button disabled={busy} onClick={()=>{set(!register);warn('')}}>{register?'Ya tengo cuenta':'Registrarme'}</button>
 <div ref={button}/>
 {!google&&<small>Google todavía no está disponible.</small>}
 </div>
}
