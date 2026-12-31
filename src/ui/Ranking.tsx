import {Streak} from './Streak'
import {useState} from 'react'
import {rankingRows,type Period,type Role} from '../core/ranking'
import type {Career} from '../core/model'
import {teams} from '../data/catalog'
import {Icon,Modal} from './common'
import './ranking.css'

export function Ranking({list,now}:{list:Career[],now:Date}){
 const [period,setPeriod]=useState<Period>('week')
 const [open,setOpen]=useState(false)
 function table(role:Role){
  const rows=rankingRows(list,role,period,now)
  return <section className="leaders">
   <h3>{role==='player'?'Jugadores':'Técnicos'}<span>{role==='player'?'Puntos':'Victorias'}</span></h3>
   <ol key={period}>{[0,1,2].map(i=>{
    const row=rows[i]
    return <li key={i}><i>{i+1}</i>{row?<><div><b title={row.name}>{row.name}</b><span>{row.demo&&<em title="Participante ficticio">Demo</em>}{teams[row.team].name}</span></div>
     <strong>{row.score.toLocaleString('es-AR')}</strong></>:<span>{i===0?'Sin resultados':'—'}</span>}</li>
   })}</ol>
  </section>
 }
 const panel=<div className="rankPanel">
  <div className="rankHeading fxTitle"><Streak art={period==='week'?'trofeo_copa_cintas':'trofeo_balon_oro'}/> Top 3 <span>Ranking local</span></div>
  <div className="rankPeriod">{(['week','month'] as const).map(p=>
   <button key={p} aria-pressed={p===period} onClick={()=>setPeriod(p)}>{p==='week'?'Esta semana':'Este mes'}</button>)}</div>
  {table('player')}{table('coach')}
  <p>{period==='week'?'Desde el lunes':'Desde el día 1'} · Carreras en este dispositivo</p>
 </div>
 return <>
  <aside className="homeRanks" aria-label="Ranking local">{panel}</aside>
  <button className="openRanks" onClick={()=>setOpen(true)}><Icon name="trophy" size={17}/> Ranking · Top 3</button>
  {open&&<Modal title="Ranking" close={()=>setOpen(false)}>{panel}</Modal>}
 </>
}
