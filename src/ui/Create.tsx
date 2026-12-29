import { useState } from 'react';
import { defaultProfile, type Profile } from '../core/model';
import { codes, positions, roles, styles, teams } from '../data/catalog';
import {Wardrobe,Crest} from './Uniform'
import {ClubPicker} from './Clubs'
import { Icon } from './common';
export const looks = {
    face: ['Clásica','Barba','Corte corto'], skin: ['Clara', 'Trigueña', 'Morena', 'Oscura'], hair: ['Natural', 'Rulos', 'Rapado', 'Vincha'], gear: ['Sin accesorios', 'Manga', 'Muñequera'], shoes: ['Blancas', 'Negras', 'Naranja', 'Violeta', 'Dorado', 'Celeste']
};
export function Appearance({ p, change }: {
    p: Profile;
    change: (p: Profile) => void;
}) {
    return <>{Object.entries(looks).map(([key, opts]) => <label key={key}>{{ face: 'Cara', skin: 'Piel', hair: 'Peinado', gear: 'Accesorio', shoes: 'Zapatillas' }[key]}<select value={p[key as keyof typeof looks]} onChange={e => change({ ...p, [key]: +e.target.value })}>{opts.map((o, i) => <option key={o} value={i} disabled={key === 'shoes' && i >= 3 && !localStorage.getItem('shoe' + i)}>{o}{key === 'shoes' && i >= 3 && !localStorage.getItem('shoe' + i) ? ' · Tienda' : ''}</option>)}</select></label>)}</>;
}
export default function Create({ story, done }: {
    story: boolean;
    done: (p: Profile) => void;
}) {
    const [p, set] = useState({ ...defaultProfile, shoes: Number(localStorage.getItem('shoes')) || 0 }), [page, go] = useState(0);

    function field(k: keyof Profile, label: string, min?: number, max?: number) { return <label>{label}<input required={k !== 'nick'} maxLength={20} min={min} max={max} type={min === undefined ? 'text' : 'number'} value={p[k]} onChange={e => set({ ...p, [k]: min === undefined ? e.target.value : e.target.value === '' ? '' : +e.target.value })}/></label>; }
    return <div className="creation"><section className="intro"><small>{story ? 'Modo historia' : 'Nueva carrera'} &nbsp; / &nbsp; 0{page + 1} de 03</small><h1>{['Creá tu jugador', 'Elegí tu puesto', 'Tu primer club'][page]}</h1></section>
 <div className="split"><form className="panel" onSubmit={e => { e.preventDefault(); if (page === 2)
        done(p);
    else
        go(page + 1); }}>
 {page === 0 ? <div className="fields">{field('first', 'Nombre')}{field('last', 'Apellido')}{field('nick', 'Apodo')}{field('country', 'Nacionalidad')}{field('city', 'Ciudad')}{field('age', 'Edad', 16, 22)}{field('height', 'Altura · cm', 155, 230)}{field('weight', 'Peso · kg', 50, 150)}{field('number', 'Dorsal', 0, 99)}<label>Mano hábil<select value={p.hand} onChange={e => set({ ...p, hand: e.target.value })}><option>Derecha</option><option>Izquierda</option></select></label><Appearance p={p} change={set}/></div> : page === 1 ? <><div className="diagram"><div /><i /><em />{[[50, 84], [16, 63], [85, 48], [29, 27], [57, 20]].map(([x, y], i) => <button key={i} type="button" aria-label={positions[i]} className={p.pos === i ? 'active' : ''} style={{ left: x + '%', top: y + '%' }} onClick={() => set({ ...p, pos: i })}>{codes[i]}</button>)}</div><h2>{positions[p.pos]}</h2><p>{roles[p.pos]}</p></> : <>
 <ClubPicker id={p.team} select={team=>set({...p,team})}/><div className="formation"><Crest id={p.team}/><div><b>{teams[p.team].name}</b><p>{teams[p.team].country} · MED {teams[p.team].power}</p></div></div>
 <h3>¿Cómo resolvés las difíciles?</h3><div className="fields">{styles.map((style, i) => <button type="button" key={style} className={p.style === i ? 'active' : ''} onClick={() => set({ ...p, style: i })}>{style}</button>)}</div><p>{[
            'Decidí con los dados y la suerte de tu lado.', 'Alterná azar, habilidad y cancha 3D.', 'Probá tus reflejos en desafíos rápidos.', 'Reservá el 3D para finales y concursos especiales.'
        ][p.style]}</p>
 <label>Duración<select value={p.length} onChange={e => set({ ...p, length: +e.target.value })}><option value={23}>Completa · hasta los 39 años</option><option value={10}>10 temporadas</option><option value={3}>3 temporadas</option><option value={1}>1 temporada</option></select></label></>}
 <div className="actions">{page > 0 && <button type="button" onClick={() => go(page - 1)}><Icon name="prev"/>Atrás</button>}<button className="primary" key={page} type="submit">{page === 2 ? 'Empezar carrera' : 'Siguiente'}<Icon name="next"/></button></div></form>
 <aside className={page===2?"showKit":""}><Wardrobe p={p}/><h2>{p.first} {p.last}</h2><small>{positions[p.pos]} · {teams[p.team].name}</small></aside></div></div>;
}
