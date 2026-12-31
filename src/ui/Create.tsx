import {faces} from '../core/model'
import {createPortal} from 'react-dom'
import {create} from '../core/career'
import {config,openingScore} from '../core/simulation'
import {trialScore,trialClubs,entryCost,drills,drillValue,matchMax,trialMatchPoints} from '../core/tryout'
import Quick,{games2d} from './Quick'
import {Streak} from './Streak'
import {lazy,Suspense,useEffect,useMemo,useState} from 'react';
import { defaultProfile, type Profile } from '../core/model';
import { codes, positions, roles, styles, teams } from '../data/catalog';
import {Jersey,Wardrobe,Crest} from './Uniform'
import {ClubPicker} from './Clubs'
import { Icon } from './common';
const Match=lazy(()=>import('../engine/Match'))
export const looks = {
    face: faces, skin: ['Clara', 'Trigueña', 'Morena', 'Oscura'], hair: ['Natural', 'Rulos', 'Rapado', 'Vincha', 'Calvo'], gear: ['Sin accesorios', 'Manga', 'Muñequera'], shoes: ['Blancas', 'Negras', 'Naranja', 'Violeta', 'Dorado', 'Celeste']
};
export function Appearance({ p, change }: {
    p: Profile;
    change: (p: Profile) => void;
}) {
    return <>{Object.entries(looks).map(([key, opts]) => <label key={key}>{{ face: 'Cara', skin: 'Piel', hair: 'Peinado', gear: 'Accesorio', shoes: 'Zapatillas' }[key]}<select value={p[key as keyof typeof looks]} onChange={e => change({ ...p, [key]: +e.target.value })}>{opts.map((o, i) => <option key={o} value={i} disabled={key === 'shoes' && i >= 3 && !localStorage.getItem('shoe' + i)}>{o}{key === 'shoes' && i >= 3 && !localStorage.getItem('shoe' + i) ? ' · Tienda' : ''}</option>)}</select></label>)}</>;
}
export default function Create({ guest,register,story, done,quality,difficulty,settingsOpen,openSettings }: {
    guest:boolean;register:()=>void;
    settingsOpen:boolean;openSettings:()=>void;
    quality:string;difficulty:number;
    story: boolean;
    done: (p: Profile) => void;
}) {
    const [p, set] = useState({ ...defaultProfile, shoes: Number(localStorage.getItem('shoes')) || 0 }), [page, go] = useState(0);

    const [results,record]=useState<boolean[]>([]),[points,score]=useState<number>(),[playing,play]=useState(false)
    const trial=useMemo(()=>create(p,'tryout',55310),[p])
    const total=trialScore(results.filter(Boolean).length,points??0)
    const options=useMemo(()=>trialClubs(total),[total])
    const n=results.length, opening=openingScore(results)
    useEffect(()=>{ if(!playing)window.scrollTo(0,0) },[page,playing])
    if(page===2){
        if(playing&&n===4)return createPortal(<Suspense fallback={<div className="loading"><div className="fxTitle"><Streak art="aro_red_balon_fuego"/>Preparando la cancha…</div></div>}><Match settingsOpen={settingsOpen} openSettings={openSettings} quality={quality}
          config={{...config(trial,0,difficulty),difficulty:0,score:opening,id:'tryout',team:'Aspirantes',foe:'Barrio',archetype:1,seconds:75}}
          finish={r=>score(trialMatchPoints(r.score,opening))} quit={()=>play(false)}/></Suspense>,document.body)
        if(playing)return <Quick c={trial} kind={drills[n]} practice done={a=>{record([...results,a.won]);play(false)}}/>
        return <section className="panel moment"><small>Nueva carrera · 03 de 04</small><h1 className="fxTitle"><Streak art={points!==undefined?'medalla':n===4?'aro_red_balon_fuego':'conos'}/>Prueba de ingreso</h1>
        <p>Tu puntaje de ingreso define qué clubes te ofrecen un lugar. Cada desafío ganado vale {drillValue.toLocaleString('es-AR')} puntos de ingreso y suma 2 al marcador inicial del ganador. En el 2 contra 2 tenés 75 segundos para sumar hasta {matchMax} puntos de ingreso.</p>
        <h2 className="gold">{total.toLocaleString('es-AR')} / 100 puntos de ingreso</h2>
        {drills.map((id,i)=><div className="row" key={id}><b>{i+1}. {games2d[id]}</b><span>{i<n?results[i]?'+'+drillValue.toLocaleString('es-AR'):'0 pts':i===n?'Ahora':'Pendiente'}</span></div>)}
        <div className="row"><b>5. Entrenamiento 3D · 2 vs 2 callejero</b><span>{points!==undefined?'+'+points:n===4?'Ahora':'Pendiente'}</span></div>
        {n===4&&points===undefined&&<><p>Sumás 2 por cada punto que anote tu equipo durante el partido y 10 por ganar. El marcador inicial no se vuelve a contar.</p><p className="matchLead">Barrio · Fácil <strong>{opening.join(' – ')}</strong> {opening[0]===opening[1]?'Desempatá':opening[0]>opening[1]?'Defendé la ventaja':'Remontá el partido'}</p></>}
        {points===undefined?<button className="primary" onClick={()=>play(true)}>{n<4?'Jugar '+games2d[drills[n]]:'Entrenar en 3D'}</button>:
        <button className="primary" onClick={()=>{set({...p,team:options[0][0]});go(3)}}>Ver {options.flat().length} clubes disponibles</button>}</section>
    }
    function field(k: keyof Profile, label: string, min?: number, max?: number) { return <label>{label}<input required={k !== 'nick'} maxLength={20} min={min} max={max} type={min === undefined ? 'text' : 'number'} value={p[k]} onChange={e => set({ ...p, [k]: min === undefined ? e.target.value : e.target.value === '' ? '' : +e.target.value })}/></label>; }
    return <div className="creation"><section className="intro"><small>{story ? 'Modo historia' : 'Nueva carrera'} &nbsp; / &nbsp; 0{page + 1} de 04</small><h1 className="fxTitle"><Streak art={['zapatillas','tabla_jugadas','conos','tribuna'][page]}/>{['Creá tu jugador', 'Elegí tu puesto', 'Prueba de ingreso', 'Tu primer club'][page]}</h1>{guest&&page===0&&<button className="signupInvite" onClick={register}>registrate y guarda el nuevo idolo!</button>}</section>
 <div className="split"><form className="panel" key={page} onSubmit={e => { e.preventDefault(); if (page === 3)
        done(p);
    else
        go(page + 1); }}>
 {page === 0 ? <div className="fields">{field('first', 'Nombre')}{field('last', 'Apellido')}{field('nick', 'Apodo')}{field('country', 'Nacionalidad')}{field('city', 'Ciudad')}{field('age', 'Edad', 16, 22)}{field('height', 'Altura · cm', 155, 230)}{field('weight', 'Peso · kg', 50, 150)}{field('number', 'Dorsal', 0, 99)}<label>Mano hábil<select value={p.hand} onChange={e => set({ ...p, hand: e.target.value })}><option>Derecha</option><option>Izquierda</option></select></label><Appearance p={p} change={set}/></div> : page === 1 ? <><div className="diagram"><div /><i /><em />{[[50, 84], [16, 63], [85, 48], [29, 27], [57, 20]].map(([x, y], i) => <button key={i} type="button" aria-label={positions[i]} className={p.pos === i ? 'active' : ''} style={{ left: x + '%', top: y + '%' }} onClick={() => set({ ...p, pos: i })}>{codes[i]}</button>)}</div><h2 className="fxTitle"><Streak art={['tabla_jugadas','aro_red_balon','zapatillas_fuego','mancuernas','aro_red'][p.pos]}/>{positions[p.pos]}</h2><p>{roles[p.pos]}</p></> : <>
 <p>Ingreso · {total.toLocaleString('es-AR')}/100 puntos · {options.flat().length} clubes disponibles. La NBA se habilita más adelante.</p>
 <ClubPicker options={options} id={p.team} select={team=>set({...p,team})}/><div className="formation"><Crest id={p.team}/><div><b>{teams[p.team].name}</b><p>{teams[p.team].country} · MED {teams[p.team].power} · Requiere {entryCost(p.team)} pts</p></div></div>
 <h3>¿Cómo resolvés las difíciles?</h3><div className="fields">{styles.map((style, i) => <button type="button" key={style} className={p.style === i ? 'active' : ''} onClick={() => set({ ...p, style: i })}>{style}</button>)}</div><p>{[
            'Decidí con los dados y la suerte de tu lado.', 'Alterná azar, habilidad y cancha 3D.', 'Probá tus reflejos en desafíos rápidos.', 'Entrená en 3D y jugá el clásico de cada temporada.'
        ][p.style]}</p>
 <label>Duración<select value={p.length} onChange={e => set({ ...p, length: +e.target.value })}><option value={23}>Completa · hasta los 39 años</option><option value={10}>10 temporadas</option><option value={3}>3 temporadas</option><option value={1}>1 temporada</option></select></label></>}
 <div className="actions">{page > 0 && <button type="button" onClick={() => go(page - 1)}><Icon name="prev"/>Atrás</button>}<button className="primary" key={page} type="submit">{page === 3 ? 'Empezar carrera' : 'Siguiente'}<Icon name="next"/></button></div></form>
 <aside className="showKit">{page===3?<Wardrobe p={p}/>:<Jersey p={p} grey/>}<h2>{p.first} {p.last}</h2><small>{positions[p.pos]} · {page===3?teams[p.team].name:'Sin club'}</small></aside></div></div>;
}
