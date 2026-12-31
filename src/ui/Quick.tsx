import {useState,useRef,useEffect,useMemo} from 'react'
import {GameFlowDirector as Flow,skillFor,type Attempt} from '../core/GameFlowDirector'
import type {Career} from '../core/model'
import {drillValue} from '../core/tryout'
import {skills,stages} from '../data/catalog'
import {games2d,help} from '../minigames/rapid/rules'
import {Shot,Tactics,FindPass,Dice,Four,Pachinko,type Challenge} from '../minigames/rapid/board'
import {Duel,Rebound,Buzzer,Steal,Free,Block,Paint} from '../minigames/rapid/duels'
import {Cross,Zone,DrawPass,Locker,Routes,Jury,Tournament} from '../minigames/rapid/strategy'
import {Slalom,Payroll,BlindClock,Numbers,Lights,LeadPass,Tipoff,ReadDefense,PassingLoop,Layups} from '../minigames/rapid/extra'
import {Streak,drills} from './Streak'
import {sound} from './audio'
import './rapid.css'
export {games2d}
export function PracticeList({select}:{select:(kind:number)=>void}){
 const [recent,filter]=useState(false)
 return <>
  <div className="practiceFilters">{['Todos · '+games2d.length,'Nuevos · 10'].map((text,i)=><button key={text} className={recent===!!i?'active':''} aria-pressed={recent===!!i} onClick={()=>filter(!!i)}>{text}</button>)}</div>
  <div className="fields practiceList" key={String(recent)}>{games2d.map((name,i)=>(!recent||i>=20)&&<button key={i} onClick={()=>select(i)}>{name}</button>)}</div>
 </>
}
const catalog:Record<number,React.ComponentType<Challenge>>={0:Shot,1:Tactics,2:FindPass,3:Dice,5:Four,7:Pachinko,4:Duel,6:Rebound,8:Buzzer,9:Steal,10:Free,11:Cross,12:Zone,13:Block,14:DrawPass,15:Locker,16:Routes,17:Paint,18:Jury,19:Tournament,
 20:Slalom,21:Payroll,22:BlindClock,23:Numbers,24:Lights,25:LeadPass,26:Tipoff,27:ReadDefense,28:PassingLoop,29:Layups}
export default function Quick({c,kind,done,practice=false,resolve}:{c:Career;kind:number;done:(a:Attempt)=>void;practice?:boolean;resolve?:(a:Attempt)=>void}){
 const d=useMemo(()=>Flow.inspect(c),[c]), f=c.flow
 const [t,time]=useState(0),[out,set]=useState<{won:boolean;msg:string}>(),lock=useRef(false)
 const skill=c.attributes[skillFor[kind]],k=kind===6?(skill+c.attributes[18])/200:kind===10?(skill+c.attributes[3])/200:skill/100,level=Math.min(4,Math.floor((c.season-1)/3+f.history.length/28))
 const duration=kind===19?25000:Math.max(8500,[10,18,24,19,9,25,19,16,15,12,24,16,16,9,17,23,20,14,22,25,16,28,15,18,32,21,12,23,27,14][kind]*1000+(k-.6)*4600-level*580)
 const Game=catalog[kind]
 function finish(won:boolean,msg:string){if(lock.current)return;lock.current=true;set({won,msg});resolve?.({id:d.token,kind,won});sound(won?'win':'bounce')}
 useEffect(()=>{
 const start=performance.now();let id=0
 function animate(now:number){if(lock.current)return
 const elapsed=now-start;time(elapsed)
 if(elapsed>=duration)finish(false,'Sonó la bocina.');else id=requestAnimationFrame(animate)}
 id=requestAnimationFrame(animate);return()=>cancelAnimationFrame(id)
 },[])
 const comp=c.prep==='video'?'Lectura del rival':c.prep==='court'?'Circuito de cancha':c.id==='tryout'?'Prueba de ingreso':practice?'Práctica libre':c.ending?'Homenaje':c.step===3?'Debut de temporada':c.step===8?'Clásico':d.playIn?'Repechaje':c.step===11?'Semifinal':c.step===12?'Final de liga':c.step===13?'Final internacional':stages[c.step]
 const match=d.sport&&!practice,pts=[0,8].includes(kind)?3:2
 const context=match?d.importance===3?'Se juega el título. Perdés por uno y la última es tuya.':d.playIn?'Perdés por uno. Si no lo das vuelta te quedás afuera.':'Perdés por uno. Esta posesión decide el partido.':c.step===14?'La tribuna elige la jugada del año.':'El cuerpo técnico sigue cada movimiento.'
 return <section className={'rapid'+(match&&d.importance===3?' qfinal':'')} data-game={kind}>
 <header><small>{comp}</small><b>{((duration-Math.min(duration,t))/1000).toFixed(1)} s</b></header>
 <h2 className="fxTitle"><Streak art={drills[kind]}/>{games2d[kind]}</h2>
 <div className="miniScore"><span>{c.id==='tryout'?c.profile.first:d.home}</span><b>{match?d.base+(out?.won?pts:0):out?.won?1:0}</b><i>VS</i><b>{match?d.base+1:out&&!out.won?1:0}</b><span>{c.id==='tryout'?'Rival':d.away}</span></div>
 <div className="qtime"><i style={{width:Math.max(0,100-t/duration)+'%'}}/></div>
 <p>{context} <strong>{help[kind]}</strong></p>
 <div className={'qplay '+(out?out.won?'success':'miss':'')} ref={el=>{if(el)el.inert=!!out}}><Game s={d.seed} t={t} k={k} level={level} finish={finish}/></div>
 <footer><small>{skills[skillFor[kind]]} · {skill}</small><span>Nivel {level+1}</span></footer>
 {out&&<div className={'qresult '+(out.won?'success':'miss')}><h2 className="fxTitle"><Streak art={!out.won?'balon_roto':kind===19?'anillo_campeon':kind===18?'trofeo_estrella_mvp':'medalla'}/>{out.won?(kind===18?'★ ¡Premio del público!':kind===19?'¡Campeones!':out.msg.includes('Perfecto')?'¡Tiro perfecto!':'¡Bien ahí!'):'Esta vez no'}</h2><b>{out.msg}</b><p>{c.id==='tryout'?(out.won?'+'+drillValue.toLocaleString('es-AR')+' puntos de ingreso':'0 puntos de ingreso'):practice?'Práctica sin impacto en la carrera.':(out.won?'+20 XP · Forma +3':'+4 XP · Forma −1')+(c.prep&&out.won?(c.prep==='video'?' · Inteligencia +2':' · Agilidad +2'):'')+(match?(out.won?' · Victoria':' · Derrota'):c.step===6?' · '+skills[skillFor[kind]]+' +'+(out.won?5:1):'')+(out.won&&kind===15?' · Química +5 · Liderazgo y confianza +1':'')+(out.won&&kind===18&&c.step===14?' · Legado +12':'')}</p>
 <button className="primary" onClick={()=>done({id:d.token,kind,won:out.won})}>Continuar</button></div>}
 </section>
}