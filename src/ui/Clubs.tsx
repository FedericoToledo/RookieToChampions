import {useState,useMemo} from 'react'
import {leagues,teams,leagueIds} from '../data/clubs'
import {squad} from '../core/squads'
import {codes} from '../data/catalog'
import {Wardrobe,Crest} from './Uniform'
import {badgeState,switchBadges,useBadges} from './badges'

export function ClubPicker({id,select,options=leagueIds}:{id:number,select:(id:number)=>void,options?:number[][]}){
 const l=teams[id].l
 const [q,search]=useState('')
 const normal=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const pool=options[l].filter(i=>normal(teams[i].name+' '+teams[i].code).includes(normal(q.trim())))
 return <div className="fields clubPicker">
 <label>Liga<select value={l} onChange={e=>{search('');select(options[+e.target.value][0])}}>{leagues.map(([country,name],i)=>options[i].length>0&&<option key={i} value={i}>{country} · {name}</option>)}</select></label>
 <label>Equipo<select value={id} onChange={e=>select(+e.target.value)}>{(pool.includes(id)?pool:[id,...pool]).map(i=><option key={i} value={i}>{teams[i].name}</option>)}</select></label>
 {l===3&&<label className="searchCollege">Buscar universidad · {pool.length} resultados<input type="search" value={q} onChange={e=>{
 const term=e.target.value
 search(term)
 const i=options[l].find(i=>normal(teams[i].name).includes(normal(term.trim())))
 if(i!==undefined)select(i)
 }} placeholder="Escribí el nombre de la universidad"/></label>}
 </div>
}
export function Clubs({start=0}:{start?:number}){
 const [id,select]=useState(start),[idx,pick]=useState(0)
 const t=teams[id],group=leagueIds[t.l],team=useMemo(()=>squad(id),[id]),p=team[idx]
 const online=useBadges()
 const change=(next:number)=>{pick(0);select(next)}
 const jump=(d:number)=>change(group[(group.indexOf(id)+d+group.length)%group.length])
 return <div className="clubBook">
 <ClubPicker id={id} select={change}/>
 <div className="bookBody">
 <section className="clubHero" style={{'--club':t.color} as React.CSSProperties}>
 <div className="clubTitle"><button aria-label="Club anterior" onClick={()=>jump(-1)}>‹</button><Crest id={id}/><button aria-label="Club siguiente" onClick={()=>jump(1)}>›</button></div>
 <h2>{t.name}</h2><small>{t.country} · MED {t.power}</small>
 {t.l===3&&<div>{t.ref} · {t.wins} G / {t.losses} P</div>}
 <Wardrobe p={{team:id,last:p.name.replace(/ (?:Jr\.?|Sr\.?|II|III|IV)$/,'').split(' ').at(-1)!,number:p.number}}/>
 <p className="source">{badgeState(id)}</p>
 <button className="connect" aria-pressed={online} onClick={switchBadges}>{online?'Usar escudos locales':'Activar escudos en línea'}</button>
 </section>
 <section className="boxScore"><small>{group.length} equipos · Temporada 2025/26</small>
 <h3>Plantel de referencia</h3>
 <p>Elegí un jugador para ver su camiseta. La media es del juego.</p>
 <div className="lineScroll" key={id}><table><thead><tr>{['#','Jugador','Pos','MED','PJ','MIN','PTS','REB','AST','ROB','TAP'].map(label=><th key={label}>{label}</th>)}</tr></thead>
 <tbody>{team.map((r,j)=><tr key={j} className={idx===j?'chosen':''} onClick={()=>pick(j)}>
 <td>{r.number}</td><td><button onClick={()=>pick(j)} aria-pressed={idx===j}>{r.name}<em>{r.measured?'Promedios registrados':r.real?'Promedios estimados':'Jugador simulado'}</em></button></td><td>{codes[r.pos]}</td><td><b>{r.level}</b></td>
 {r.line.map((v,k)=><td key={k}>{k?v.toFixed(1):v}</td>)}
 </tr>)}</tbody></table></div>
 <p>Deslizá la tabla para ver todos los promedios por partido. Los puestos, edades y dorsales faltantes se completan para la simulación. Uniformes recreados.</p>
 </section></div></div>
}