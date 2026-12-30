import {handles} from './handling.ts'

export const styles=[
 ['z','Picado','Fadeaway'],['x','Alto','Paso atrás'],['c','Una mano','Gancho'],
 ['v','Por detrás','Bandeja der.'],['b','En salto','Bandeja izq.'],['n','Pecho','Invertida']
]
export const actions=[
 ['w','Arriba'],['s','Abajo'],['a','Izquierda'],['d','Derecha'],
 ['j','Tiro / volcada'],['k','Pase / pedir'],['l','Cruce / truco'],['shift','Correr / doble toque turbo'],['mark','Marcar'],
 [' ','Salto / tapón'],['e','Robo'],['escape','Pausa'],
 ...handles.map(h=>[h.key,h.name]),...styles.map(([key,pass,shot])=>[key,pass+' / '+shot])
]
export const defaults=()=>Object.fromEntries(actions.map(([key])=>[key,key==='mark'?'m':key])) as Record<string,string>
export function bindings(){
 const base=defaults()
 try{
  const saved=JSON.parse(localStorage.getItem('basketKeys')||'{}')
  const values=Object.keys(base).map(key=>saved[key])
  if(values.every(k=>typeof k==='string'&&k.length)&&new Set(values).size===values.length)
   for(const key in base)base[key]=saved[key]
 }catch{}
 return base
}
export function keyName(key:string){
 return ({' ':'Espacio',escape:'Esc',shift:'Shift',enter:'Enter'} as Record<string,string>)[key]??key.toUpperCase()
}
export function assign(map:Record<string,string>,action:string,key:string){
 const next={...map}
 const other=Object.keys(map).find(k=>map[k]===key)
 if(other)next[other]=map[action]
 next[action]=key
 return next
}
