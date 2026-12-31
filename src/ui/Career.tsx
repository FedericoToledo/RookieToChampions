import {Streak,careerArt} from './Streak'
import {Clubs} from './Clubs'
import {rivalId} from '../data/clubs'
import { useState, useEffect } from 'react';
import { archetypes, training, teams, stats, stages, positions, skills, styles } from '../data/catalog';
import { events } from '../data/events';
import type { Career, MatchConfig } from '../core/model';
import { advance, decisive, headline, international, legacyName, managing, tier, type Action } from '../core/career';
import { seasonResults, opponent, rating, risk, market, config } from '../core/simulation';
import { table } from '../core/competition';
import { exportSave } from '../core/save';
import { Icon, Bar, Cards, Jersey, Modal, Crest, money, type IconName } from './common';
import { Appearance } from './Create';
import {GameFlowDirector} from '../core/GameFlowDirector'
import Quick, { games2d,PracticeList } from './Quick';
import { sound } from './audio';
const tabs: [
    IconName,
    string
][] = [
    ['chart', 'Estadísticas'], ['history', 'Trayectoria'], ['users', 'Plantel'], ['day', 'Calendario'], ['gym', 'Entrenar'], ['agent', 'Representante'], ['shirt', 'Aspecto'], ['save', 'Exportar'], ['star', 'Retirarme']
];
export const mission = ['Debutá en primera', 'Promediá 12 puntos', 'Llegá a la selección', 'Levantá una copa', 'Ganá el MVP', 'Completaste tu historia'];
export default function Hub({ c:current, update, play, difficulty }: {
    c: Career;
    update: (c: Career) => void;
    play: (x: MatchConfig) => void;
    difficulty: number;
}) {
    const [tab, open] = useState(-1), [quick, q] = useState(-1), [cut, scene] = useState(''), [gym, train] = useState(2);
    const [presentation,hold]=useState<Career>()
    const c=presentation??current
    useEffect(()=>{if(quick>=0)document.querySelector('.rapid')?.scrollIntoView({block:'center'})},[quick])
    const [book,setBook]=useState(false)
    const p = c.profile, t = teams[p.team], step = c.step, dt = managing(c), ret = c.mode === 'Retiro', event = events[c.choices[0]];
    const stage=step+1+Number(step>=5)+Number(step>=7)-Number(!!c.prep)
    const results=seasonResults(c)
    const opening=config(c,0,difficulty).score
    const title = c.prep==='video'?'Lectura del rival':c.prep==='court'?'Circuito de cancha':c.ending ? 'Una última función' : step < 0 ? 'Elegí tu arquetipo' : stages[step];
    const plan=GameFlowDirector.inspect(c)
    const submit = (a: Action = {}) => {
        const next = advance(c, a);
        if ((step === 2 || step === 16) && !a.action && c.offers[a.choice ?? 0])
            scene('Firma oficial');
        if (step === 12 && next.step === 13 && next.series[0] === 4)
            scene('¡Campeones!');
        if (next.mode === 'Retiro' && !ret)
            scene('Gracias por tanto');
        update(next);
        open(-1);
        q(-1);
    };
    useEffect(() => { if (!cut)
        return; sound('win'); const id = setTimeout(() => scene(''), document.body.dataset.motion === 'Completa' ? 2600 : 20); return () => clearTimeout(id); }, [cut]);
    const go = (label = 'Continuar') => <button className="primary" data-next onClick={() => submit()}>{label}<Icon name="next"/></button>;
    function launch(i=0){
        const setup=config(c,i,difficulty)
        if(GameFlowDirector.accept3D(c,{id:setup.id,mode:i,score:[],stats:[],points:0}))play(setup)
    }
    function challenge(){
        return plan.canPlay2D?<button className="primary" onClick={()=>q(plan.kind)}><Icon name="target"/>{games2d[plan.kind]}</button>:null
    }
    const dest = teams.filter(x => x.l === t.l);
    const action = (name: string, choice = 0) => submit({ action: name, choice });
    function content() {
        if(c.prep)return <>
          <p>{c.prep==='video'?'Estudiá la defensa antes del entretiempo. Si ganás, sumás 2 de inteligencia.':'Afiná los reflejos antes del clásico. Si ganás, sumás 2 de agilidad.'}</p>
          <p>{c.injury?'Estás en recuperación. Podés simular esta etapa.':'El ganador se lleva un punto para el clásico. Simular deja el marcador igual.'}</p>
          <div className="actions">{challenge()}{go('Simular preparación')}</div>
        </>
        if (decisive(c)) {
            const injured = c.injury > 0;
            const foe=opponent(c),awayId=teams.findIndex(a=>a.name===foe)

            return <><small>{c.ending ? 'Partido homenaje' : step === 12 ? 'Serie ' + c.series.join(' – ') + ' · Partido ' + (c.series[0] + c.series[1] + 1) : step === 13 ? international(c) : step === 8 ? 'Duelo con ' + c.rival : step === 11 ? 'Semifinal · Al mejor de cinco' : c.season === 1 ? 'Tu debut profesional' : 'Debut de temporada'}</small>
 <div className="versus"><div>{awayId>=0&&<Crest id={p.team}/>}<h2>{step === 13 && !c.ending ? p.country : t.name}</h2></div><em>VS</em><div>{awayId>=0&&<Crest id={awayId}/>}<h2>{foe}</h2></div></div>
 <p>{injured?'Te quedan '+c.injury+' fechas de recuperación.':plan.special?((opening[0]===opening[1]?'Desempatá el partido':opening[0]>opening[1]?'Defendé la ventaja':'Remontá el partido')+'. Quedan 32 segundos.'):'Una posesión puede cambiar la historia.'}</p>
 <div className="actions">{plan.special?<button className="primary" onClick={()=>launch()}><Icon name="pad"/>Jugar en 3D</button>:challenge()}<button data-next className={injured ? 'primary' : ''} onClick={() => submit()}>{injured ? 'Seguir desde el banco' : 'Simular'}</button></div></>;
        }
        switch (step) {
            case -1:
            case 1: return <Cards key={step} variant={step < 0 ? c.seed : c.season} cards={c.choices.map(i => (step < 0 ? archetypes : training)[i])} choose={choice => submit({ choice })}/>;
            case 0: return <><h3>{c.season === 1 ? 'El primer día se llega temprano.' : 'El vestuario vuelve a abrir.'}</h3><p>{archetypes[c.archetype].desc} Tu entrenador te ve como {c.contract.role.toLowerCase()}. Tenés {c.contract.minutes} minutos para hacerte un lugar.</p>{go('Ir a pretemporada')}</>;
            case 2:
            case 16: return <><div className="deck">{c.offers.map((o, i) => { const team = teams[o.team]; return <button key={i} className="offer" onClick={() => submit({ choice: i })}><Crest id={o.team}/><Jersey p={{...p,team:o.team}}/><small>{o.type}</small><h3>{team.name}</h3><span>{team.country} · {team.league}</span><strong>{money(o.pay)} / mes</strong><span>{o.years} {o.years === 1 ? 'año' : 'años'} · {o.role} · {o.minutes} min</span><span>Plantel {team.power} · {team.power >= 75 ? 'Pelear el título' : 'Clasificar'}</span><span>{o.team === p.team ? '+5 idolatría' : o.type === 'Rival histórico' ? '−90% idolatría' : '−65% idolatría'}</span><b>Firmar contrato →</b></button>; })}</div>{c.contract.years > 0 && <button onClick={() => submit({ choice: -1 })}>Mantener contrato · {c.contract.years} año(s)</button>}</>;
            case 4:
            case 9: return <><p>Se vienen once fechas. El cuerpo técnico estima un {risk(c)}% de riesgo por carga. {c.trained ? 'Ya hiciste el trabajo individual.' : 'Podés sumar una práctica o descansar antes de jugar.'}</p><div className='actions'>{challenge()}<button data-next onClick={()=>submit()}>Simular la rueda</button></div></>;
            case 5:
            case 7: return <><small>{event.category}</small><h2>{event.title}</h2><p className="reveal">{event.story}</p>{event.choices.map((a, i) => <button className="decision" key={i} onClick={() => submit({ choice: i })}><b>{i ? 'B' : 'A'}</b>{a.label}<Icon name="next"/></button>)}</>;
            case 6: return <><p>{plan.trained?'Ya completaste la práctica de esta temporada.':'La habilidad entrenada depende del desafío.'}</p><div className="actions">{challenge()}{plan.canPlay2D&&<button onClick={()=>open(10)}>Elegir práctica</button>}{[2,7,10].map((s,i)=><button key={i} data-next onClick={()=>submit({choice:i})}>+2 {skills[s]}</button>)}</div></>;
            case 10: return <><h2>{c.rank}° de {dest.length} · {c.wins} G / {c.losses} P</h2><p>{c.qualified ? 'Pasaste directo a semifinales.' : c.rank === Math.min(8,Math.ceil(dest.length / 2)) + 1 ? 'Te queda una vida en el repechaje.' : 'Esta vez te quedaste afuera de los playoffs.'}</p>{challenge()} {go()}</>;
            case 11:
            case 12: return <><p>{step === 12 ? 'La final se mira desde casa.' : 'Sin cruce de semifinales esta temporada.'}</p>{go()}</>;
            case 13: return <><p>La lista de {p.country} para {international(c)} salió sin tu nombre. Seguí metiendo horas.</p>{go('Ver premios')}</>;
            case 14: return <><Icon name="trophy" size={72}/><h2 className="gold">{c.awards.join(' · ') || 'Sin distinciones este año'}</h2><p>{c.sponsor > 0 ? 'Tu contrato de zapatillas aporta ' + money(c.sponsor) + ' al mes.' : 'El sponsor se acerca cuando llegás a 15 de fama.'}</p>{challenge()} {go('Leer la tapa')}</>;
            case 15: return <><section className="paper"><header><b>LA NARANJA</b> 30 JUN {c.year} · T{c.season}</header><h1>{headline(c)}</h1><Jersey p={p}/><h3>{p.first} {p.last} · {rating(c)} MED</h3><p>{t.name} terminó {c.rank}° en la fase regular. {c.annual[9]} títulos y {money(c.earned)} de ingresos. La pulseada con {c.rival} sigue viva.</p><p>{c.annual[0]} PJ · {c.annual[1]} PTS · {c.annual[2]} REB · {c.annual[3]} AST</p>{[...new Set(c.games.map(g => g.competition))].map(k => <div key={k}>{k} · {c.games.filter(g => g.competition === k).reduce((n, g) => n + g.stats[1], 0)} puntos</div>)}<p>{c.news[0]}</p></section>{go('Ver renovaciones')}</>;
            default: return <><p>{c.age >= 38 || c.season >= p.length ? 'Es hora de colgar las zapatillas.' : 'El receso te devuelve energía. Los años también se empiezan a sentir.'}</p>{go(c.age >= 38 || c.season >= p.length ? 'Ver legado' : 'Nueva temporada')}</>;
        }
    }

    return <div className="hub">
 {book&&<Modal title="Clubes" close={()=>setBook(false)}><Clubs start={p.team}/></Modal>}
 <header className="profile panel"><div className="ovr">{rating(c)}<small>MED</small></div><Crest id={p.team}/><div><small>{dt ? c.mode : positions[p.pos] + ' · #' + p.number} &nbsp; / &nbsp; {p.country} · {c.age} años</small><h2>{p.first} {p.last}</h2><span>{t.name} · {t.league}</span></div><div className="year"><small>{dt ? 'Dirección técnica' : 'Temporada ' + c.season}</small><h2>{c.year}</h2><span>{dt ? money(c.budget) : 'Fama ' + Math.round(c.fame) + ' · ' + (c.called ? 'Convocado' : 'Sin convocatoria')}</span></div></header>
 {!dt && <button className="primary infoButton" disabled={quick>=0} aria-haspopup="dialog" aria-expanded={tab===9} onClick={()=>open(9)}><Icon name="chart"/>Info<Icon name="next"/></button>}
 {tab===9&&<Modal title="Info" close={()=>open(-1)}><nav className="tools infoGrid">{tabs.map(([icon, name], i) => ret && [4, 5, 6, 8].includes(i) || c.ending && i === 8 ? null : <button key={i} disabled={quick>=0} onClick={() => i === 7 ? exportSave(c) : open(i)}><Icon name={icon} size={17}/>{name}</button>)}</nav></Modal>}
 {dt ? <section className="panel"><small>{c.coachWins} victorias · {c.coachTitles} títulos</small><h2 className="fxTitle"><Streak key={c.year+'-'+p.team+'-'+c.wins+'-'+c.losses} art={c.managerFinal?'reloj_posesion':c.mode==='Entrenador'?'silbato_entrenador':'tabla_jugadas'}/>Desde el banco</h2><button onClick={()=>setBook(true)}>Ver clubes y camisetas</button>{c.managerFinal ? <><small>Último minuto · Final</small><h1>{c.managerFinal[1]} – {c.managerFinal[2]}</h1><p>Pediste tiempo muerto. Quedan cinco segundos. ¿Qué jugada preparás?</p>{[0, 1, 4].map((j, i) => <button key={j} className="decision" onClick={() => action('timeout', j)}>{['Penetración', 'Triple desde la esquina', 'Pase al poste'][i]} · {c.roster[j].name} · MED {c.roster[j].level}</button>)}</> : <><div className="fields"><label>Táctica<select value={c.tactic} onChange={e => action('tactic', +e.target.value)}>{['Salida rápida · Base', 'Juego interior · Pívot', 'Perímetro · Escolta'].map((n, i) => <option key={n} value={i}>{n}</option>)}</select></label><label>Ofertas de trabajo<select value={p.team} onChange={e => action('switch', +e.target.value)}>{teams.map((a, i) => (i === p.team || i === rivalId(p.team) || i === (p.team + 4) % teams.length) && <option key={i} value={i}>{a.name}</option>)}</select></label></div>
 {c.roster.map((r, i) => <div className="row" key={i}><span>{r.number&&"#"+r.number+" "}{r.name} · {r.age} · {positions[r.pos]} · MED {r.level}</span><button onClick={() => action('minutes', i)}>{r.minutes} min +4</button><button disabled={c.budget < 10000} onClick={() => action('develop', i)}>+2 · $10 mil</button><button disabled={c.budget < 35000} onClick={() => action('recruit', i)}>Reemplazar · $35 mil</button></div>)}<div className="actions"><button className="primary" onClick={() => action('prepare')}>Dirigir con final interactiva</button><button onClick={() => action('direct')}>Dirigir temporada</button></div></>}{c.coachGames.map(x => <p key={x}>{x}</p>)}</section> :
            ret ? <section className="panel"><small>Tu legado · {c.legacy}</small><h1 className="fxTitle"><Streak art="trofeo_laurel_oro"/>{legacyName(c.legacy)}</h1><h3>{c.history.length} temporadas · {c.stats[0]} partidos · {c.stats[1]} puntos · {c.stats[9]} títulos</h3><p>{(c.stats[1] / Math.max(1, c.stats[0])).toFixed(1)} puntos por partido · {c.stats[10]} MVP · Patrimonio {money(c.money + c.property * 40000)}</p><p>{[...new Set(c.history.map(h => teams[h.team].name))].join(' · ')} · Rival histórico, {c.rival} · {c.duels.join(' – ')}</p>{c.legacy >= 1550 && <h3 className="gold">Tu camiseta sube al techo · #{p.number}</h3>}<button className="primary" onClick={() => action('coach')}>Seguir como entrenador</button></section> :
                <div className="layout"><main key={stage + '-' + c.games.length + '-' + c.ending} className="panel moment"><small>{styles[p.style]} &nbsp; / &nbsp; {step < 0 ? 'Origen' : ('0' + stage).slice(-2) + ' de 20'}</small><h1 className="fxTitle"><Streak key={quick} art={c.prep==='video'?'tabla_jugadas':c.prep==='court'?'conos':c.ending?'anillo_campeon':careerArt(step)}/>{title}</h1>{c.mode === 'Historia' && <p className="gold">Capítulo {c.chapter + 1} · {mission[c.chapter]}</p>}<div className="flowTrack"><span>Entrenamiento 3D · {plan.trained?'Completado':step>6?'Omitido':'Trabajo especial'} / Partido 3D · {plan.played?'Completado':step>8?'Omitido':'El clásico'}</span></div>
 {step>=3&&step<=8&&!c.ending&&quick<0&&<div className="matchLead"><span>Clásico 3D · Inicio</span><strong>{opening.join(' – ')}</strong><span>{results.filter(Boolean).length} G · {results.filter(x=>!x).length} P</span></div>}
 {quick>=0?<Quick c={c} kind={quick} resolve={attempt=>{
    hold(c)
    update(advance(c,{attempt}))
 }} done={()=>{
    if(step===12&&current.step===13&&current.series[0]===4)scene('¡Campeones!')
    if(current.mode==='Retiro')scene('Gracias por tanto')
    hold(undefined);q(-1);window.scrollTo(0,0)
 }}/> :<>
 {plan.clinic&&<div className="campus"><small>Entrenamiento 3D de la temporada</small><p>Elegí una práctica de triples o volcadas.</p><div className="actions"><button onClick={()=>launch(1)}>Concurso de triples</button><button onClick={()=>launch(2)}>Concurso de volcadas</button></div></div>}
 {content()}</>}{c.news.length > 0 && <footer className="news" key={c.news[0]}><Icon name="zap" size={17}/>{c.news[0]}</footer>}</main>
 <aside className="panel"><small>Hinchada · {tier(c.fans)}</small><Bar name="Idolatría" n={c.fans}/><Bar name="Química" n={c.chem}/><hr /><Bar name="Forma" n={c.form}/><Bar name="Fatiga" n={c.fatigue}/><Bar name="Moral" n={c.mood}/><Bar name="Adaptación" n={c.adapt}/><p>{c.injury ? 'Lesión · ' + c.injury + ' fechas' : 'Riesgo de lesión · ' + risk(c) + '%'}</p><hr /><small>Saldo · {money(c.money)}</small><p>{money(c.contract.pay)} / mes · {c.legacy} legado</p><small>{Math.round(c.fame ** 2 * 71 + c.stats[1] * 4).toLocaleString('es-AR')} seguidores de redes sociales</small></aside></div>}
 {tab >= 0 && tab!==9 && <Modal key={tab} title={tabs[tab]?.[1] ?? (tab === 10 ? 'Pruebas rápidas' : 'Campus extraordinario')} close={() => open(-1)}>
 {tab<9&&<button className="infoBack" onClick={()=>open(9)}><Icon name="back" size={16}/>Volver a Info</button>}
 {tab === 0 && <><p>Carrera / Temporada</p>{stats.map((s, i) => <div className="row" key={s}>{s}<b>{c.stats[i]} / {c.annual[i]}</b></div>)}<h3>Atributos · {c.xp} XP</h3>{skills.map((s, i) => <Bar key={s} name={s} n={c.attributes[i]}/>)}</>}
 {tab === 1 && <>{c.history.map(y => <p key={y.year}>{y.year} · {teams[y.team].name} · {y.stats[1]} pts · {y.awards.join(', ') || y.headline}</p>)}<h3>Noticias</h3>{c.log.map((x, i) => <p key={i}>{x}</p>)}{!c.log.length && <p>Tu historia empieza con el arquetipo.</p>}</>}
 {tab === 2 && <><button onClick={()=>{open(-1);setBook(true)}}>Ver clubes y camisetas</button><p>Rival · {c.rival} · {c.duels.join(' – ')} en clásicos</p></>}
 {tab === 2 && c.roster.map((r, i) => <div key={i} className="row"><div>{r.number&&"#"+r.number+" "}{r.name} · {positions[r.pos]}{r.line?.length===7&&<div className="lineHint">{r.measured?"2025/26":"Estimación"} · {r.line[2]} PTS · {r.line[3]} REB · {r.line[4]} AST</div>}</div><b>MED {r.level} · Afinidad {r.bond}</b></div>)}
 {tab === 3 && <><p>{c.wins} G · {c.losses} P · Próxima etapa, {title}</p><h3>Tabla de la liga</h3>{table(c).map((row, i) => <div className={'row ' + (row.id === p.team ? 'pos' : '')} key={row.id}><span className="teamChip">{i + 1}. {dest.length<50&&<Crest id={row.id}/>}{teams[row.id].name}</span><b>{row.wins} G · {row.losses} P · Dif. {row.diff}</b></div>)}<h3>Resultados</h3>{c.games.map(g => <div key={g.id} className="row">{g.competition} · {g.foe}<b className={g.score[0] > g.score[1] ? 'pos' : 'neg'}>{g.score.join(' – ')}</b></div>)}</>}
 {tab === 4 && <><p className="fxTitle"><Streak art={c.trained?'botella_agua':'bebida_energizante'}/>Una sesión por rueda. Entrenar suma 12 de fatiga, recuperar resta 25 y acorta lesiones.</p><select value={gym} onChange={e => train(+e.target.value)}>{skills.map((s, i) => <option key={s} value={i}>{s} · {c.attributes[i]}</option>)}</select><div className="actions"><button disabled={c.trained} onClick={() => action('gym', gym)}>Entrenar +2</button><button disabled={c.trained} onClick={() => action('mentor')}>Aprender del veterano</button><button disabled={c.trained} onClick={() => action('rest')}>Recuperar</button></div></>}
 {tab === 5 && <><h3>Valor {money(market(c))}</h3><p>{c.contract.role} · {c.contract.minutes} min · {c.contract.years} año(s) · {money(c.sponsor)} de patrocinio mensual · {c.property} propiedades</p>{c.season>1&&<button disabled={c.transfer} onClick={() => action('transfer')}>{c.transfer ? 'Traspaso pedido' : 'Pedir traspaso'}</button>}<h3>Inversiones</h3>{['Propiedad · $40 mil · +$400 al mes', 'Preparador · $22 mil · Mejora el progreso', 'Línea propia · $60 mil · Requiere 20 de fama · +$1.300 al mes'].map((x, i) => <button className="decision" key={i} disabled={c.money < [40000, 22000, 60000][i] || i === 1 && c.trainer || i === 2 && c.fame < 20} onClick={() => action('buy', i)}>{x}</button>)}</>}
 {tab === 6 && <div className="fields"><Appearance p={p} change={profile => update({ ...c, profile, rev: c.rev + 1 })}/></div>}
 {tab === 8 && <><p>Después del homenaje termina tu carrera de jugador. Tus estadísticas se conservan.</p><button className="primary" onClick={() => action('retire')}>Preparar despedida</button></>}
 {tab === 10 && <PracticeList select={i=>{open(-1);q(i)}}/>}

 </Modal>}

 {cut && <button className="cut" onClick={() => scene('')}><Crest id={p.team}/><h1 className="fxTitle"><Streak art={cut==='¡Campeones!'?'anillo_campeon':cut==='Firma oficial'?'munequeras':'trofeo_laurel_oro'}/>{cut}</h1><Jersey p={p}/><em>{p.first} {p.last}</em><small>Saltar ›</small></button>}
 </div>;
}
