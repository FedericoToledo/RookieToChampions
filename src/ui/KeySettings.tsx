import {Streak} from './Streak'
import {useEffect,useState} from 'react'
import {actions,assign,bindings,defaults,keyName} from '../engine/bindings'

export function KeySettings(){
 const [keys,set]=useState(bindings),[target,listen]=useState(''),[notice,say]=useState('')
 function save(next:Record<string,string>){
  localStorage.setItem('basketKeys',JSON.stringify(next))
  set(next);listen('');say('')
 }
 useEffect(()=>{
  if(!target)return
  function capture(e:KeyboardEvent){
   if(e.code==='ShiftRight'){say('Usá Shift izquierdo.');return}
   if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
   e.preventDefault();e.stopImmediatePropagation()
   const key=e.key.toLowerCase()
   if(!/^[a-z0-9ñ]$/.test(key)&&!['shift',' ','escape','enter'].includes(key)){
    say('Usá letras, números, Shift, Espacio, Enter o Esc. Las flechas quedan libres para moverte.')
    return
   }
   save(assign(keys,target,key))
  }
  window.addEventListener('keydown',capture,true)
  return ()=>window.removeEventListener('keydown',capture,true)
 },[target,keys])
 return <details className="keySettings" onToggle={e=>{if(!e.currentTarget.open)listen('')}}>
 <summary>Teclado de PC</summary>
 <p className="fxTitle"><Streak art="silbato_arbitro"/>Elegí una acción y presioná una tecla. Si ya está en uso, se intercambian. Las flechas siempre sirven para moverte.</p>
 {actions.map(([key,label])=><div key={key}>
 {key==="l"&&<h3>Manejo de balón</h3>}
 {key==="z"&&<><h3>Pase / tiro</h3><p>Mantené la variante mientras pasás o soltás el tiro.</p></>}
 <button className={'row '+(target===key?'active':'')} onClick={()=>{listen(target===key?'':key);say('')}}>
 {label}<kbd>{target===key?'Pulsá una tecla…':keyName(keys[key])}</kbd></button>
 {target===key&&<small role="status">{notice||'Tocá de nuevo para cancelar'}</small>}
 </div>)}
 <button onClick={()=>save(defaults())}>Restaurar teclas</button></details>
}
