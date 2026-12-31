import {faces} from './model.ts'
import {validRankings} from './ranking.ts'
import {migrateClubs} from './migrateClubs.ts'
import {newFlow,validFlow} from './GameFlowDirector.ts'
import type { Career } from './model.ts';
import { teams, skills, archetypes, training } from '../data/catalog.ts';
import { events } from '../data/events.ts';
export function readSave(data: unknown): Career {
    const c = structuredClone(data) as Career;
    const old = c as unknown as {
        version: number;
    };
    if (old.version === 1)
        Object.assign(c, { version: 2, pending: [], coachGames: [], ending: false, chapter: 0 });
    if (old.version === 2)
        Object.assign(c, { version: 3, clubs: {}, duels: [0, 0], managerFinal: null });
    if(old.version===3)Object.assign(c,{version:4,flow:newFlow(c.seed)})
    if(old.version===4){migrateClubs(c);old.version=5}
    if(c.profile&&c.profile.face===undefined)c.profile.face=0
    const valid = (a: number[], n: number) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
    if(c.prep!==undefined && !(c.step===5&&c.prep==='video'||c.step===7&&c.prep==='court'))
        throw Error('Preparación fuera de temporada.')
    if (c.version !== 5 || !validFlow(c.flow) || typeof c.id !== 'string' || !Number.isInteger(c.rev) || !Number.isInteger(c.seed) || !Number.isInteger(c.step) || c.step < -1 || c.step > 17 ||
        !teams[c.profile.team] || !Number.isInteger(c.profile.pos) || c.profile.pos < 0 || c.profile.pos > 4 || typeof c.profile.first !== 'string' || typeof c.profile.last !== 'string' ||
        !valid(c.attributes, skills.length) || c.attributes.some(x => x < 1 || x > 99) || !valid(c.stats, 11) || !valid(c.annual, 11) || !valid(c.series, 2) || !valid(c.duels, 2) || !c.clubs || Object.values(c.clubs).some(r => !Array.isArray(r) || r.length !== 10) ||
        !c.contract || !Array.isArray(c.roster) || c.roster.length !== 10 || ![c.history, c.games, c.offers, c.choices, c.news, c.log, c.pending, c.seen, c.awards, c.coachGames, c.retired].every(Array.isArray) ||
        ([5, 7].includes(c.step) && !events[c.choices[0]]) || !['Jugador', 'Historia', 'Entrenador', 'Manager general', 'Retiro'].includes(c.mode))
        throw Error('La partida no es compatible o está dañada.');
    const isIndex = (i: number, n: number) => Number.isInteger(i) && i >= 0 && i < n;
    const validGame = (g: Career['games'][number]) => typeof g.id === 'string' && typeof g.foe === 'string' && typeof g.competition === 'string' && valid(g.stats, 11) && valid(g.score, 2);
    const invalid = () => { throw Error('Datos incompletos en la partida.'); };
    if (!isIndex(c.profile.face,faces.length) || !isIndex(c.contract.team, teams.length) || Object.keys(c.clubs).some(id=>!isIndex(+id,teams.length)) || !isIndex(c.profile.team, teams.length) || !isIndex(c.profile.style, 4) || !isIndex(c.profile.shoes, 6) ||
        ![c.age, c.year, c.season, c.money, c.legacy, c.contract.pay, c.profile.length, c.fans, c.fatigue, c.chem, c.fame, c.mood, c.form, c.adapt, c.injury, c.potential, c.trainer ? 1 : 0].every(Number.isFinite) ||
        ![c.profile.country, c.profile.city, c.profile.nick, c.profile.hand, ...c.log, ...c.news, ...c.awards, ...c.coachGames].every(x => typeof x === 'string') ||
        !c.roster.every(p => typeof p.name === 'string' && isIndex(p.pos, 5) && [p.minutes, p.level, p.bond, p.age].every(Number.isFinite)) ||
        !c.offers.every(o => isIndex(o.team, teams.length) && typeof o.type === 'string' && typeof o.role === 'string' && [o.minutes, o.pay, o.years].every(Number.isFinite)) ||
        !c.games.every(validGame) || !c.history.every(y => isIndex(y.team, teams.length) && valid(y.stats, 11) && y.games.every(validGame) && y.awards.every(a => typeof a === 'string')))
        invalid();
    if (c.mode === 'Jugador' || c.mode === 'Historia') {
        if (c.step !== -1 && !isIndex(c.archetype, archetypes.length))
            invalid();
        if (c.step === -1 || c.step === 1) {
            const deck = c.step === 1 ? training : archetypes;
            if (c.choices.length !== 3 || !c.choices.every(i => isIndex(i, deck.length)))
                invalid();
        }
        if(c.step===16||c.step===2&&c.season===1){
            c.step=c.step===16?17:3
            c.offers=[]
        }
        if(c.step===2&&!c.offers.length)invalid();
    }
    if(c.rankings!==undefined&&!validRankings(c.rankings,teams.length))delete c.rankings
    return c;
}
const db = () => new Promise<IDBDatabase>((ok, no) => {
    const r = indexedDB.open('leyenda-clubes-26', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('slots');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
});
let queue = Promise.resolve();
export function save(c: Career) {
    const commit = async () => {
        const d = await db();
        try {
            await new Promise<void>((ok, no) => {
                const tx = d.transaction('slots', 'readwrite'), s = tx.objectStore('slots'), get = s.get(c.id);
                get.onsuccess = () => {
                    const last = get.result;
                    if (last && last.rev > c.rev) {
                        tx.abort();
                        return;
                    }
                    if (last)
                        try {
                            s.put(readSave(last), 'backup-' + c.id);
                        }
                        catch { /* conservar el respaldo sano */ }
                    s.put(c, c.id);
                };
                tx.oncomplete = () => ok();
                tx.onabort = () => no(tx.error);
            });
        }
        finally {
            d.close();
        }
    };
    queue = queue.catch(() => { }).then(commit);
    return queue;
}
export async function slots() {
    await queue.catch(() => { });
    const d = await db();
    try {
        return await new Promise<Career[]>((ok, no) => {
            const s = d.transaction('slots').objectStore('slots'), keys = s.getAllKeys(), all = s.getAll();
            all.onerror = () => no(all.error);
            all.onsuccess = () => {
                const map = new Map<string, Career>();
                all.result.forEach((v, i) => { try {
                    const c = readSave(v);
                    if (keys.result[i] === c.id || !map.has(c.id))
                        map.set(c.id, c);
                }
                catch { /* ignorar la copia dañada */ } });
                ok([...map.values()]);
            };
        });
    }
    finally {
        d.close();
    }
}
export function exportSave(c: Career) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(c)], { type: 'application/json' }));
    a.download = 'Rookie-To-Champion-' + c.profile.last + '-' + c.year + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
