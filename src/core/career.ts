import {recordRank} from './ranking.ts'
import {prospect} from './squads.ts'
import {rivalId} from '../data/clubs.ts'
import {GameFlowDirector as Flow, newFlow, skillFor, type Attempt} from './GameFlowDirector.ts'
import { leagueFoe, table } from './competition.ts';
import { events, type Effect } from '../data/events.ts';
import { archetypes, skills, teams, training, type Card } from '../data/catalog.ts';
import { blankMember, clamp, random, pick, zero, type Career, type Profile, type MatchResult } from './model.ts';
import { closeSeries, game, opponent, rating } from './simulation.ts';
import { marketOffers, roster, sign, moveTo } from './contracts.ts';
function draw(c: Career, cards: Card[]) {
    const pool = cards.map((_, i) => i).filter(i => !cards[i].pos || cards[i].pos!.includes(c.profile.pos));
    const out: number[] = [];
    while (out.length < 3) {
        const index = pick(c, pool);
        if (random(c) < 1 / (1 + cards[index].level * .5)) {
            out.push(index);
            pool.splice(pool.indexOf(index), 1);
        }
    }
    return out;
}
export function create(profile: Profile, id: string, seed: number, mode: Career['mode'] = 'Jugador'): Career {
    const c: Career = {
        profile: { ...profile }, version: 5, flow:newFlow(seed), id, rev: 0, seed, mode, year: 2026, age: profile.age, season: 1, step: -1, attributes: [], potential: 0, archetype: -1, choices: [], offers: [], contract: { team: profile.team, pay: 2500, years: 1, role: 'Rotación', minutes: 19, type: 'Novato' }, seen: [], pending: [],
        mood: 70, chem: 45, form: 60, fatigue: 5, adapt: 55, fans: 10, fame: 2, injury: 0, money: 0, earned: 0, sponsor: 0, property: 0, trainer: false, legacy: 0, xp: 0, transfer: false,
        clubs: {}, duels: [0, 0], managerFinal: null, rival: 'Lauti Acosta', roster: [], retired: [], history: [], games: [], annual: zero(), stats: zero(), wins: 0, losses: 0, rank: 0, series: [0, 0], qualified: false, called: false, awards: [], news: [], log: [], trained: false, temp: 0, budget: 120000, tactic: 0, coachTitles: 0, coachWins: 0, coachSeasons: 0, coachGames: [], chapter: 0, ending: false
    };
    c.attributes = skills.map((_, i) => clamp(Math.round(48 + random(c) * 16 + (profile.age - 16) * .9 +
        ([10, 13, 14, 15].includes(i) ? (profile.height - 190) / 4 : [16, 17, 21].includes(i) ? (82 - profile.weight) / 4 : i === 19 ? (profile.weight - 80) / 3 : 0)), 30, 85));
    const pos = [[6, 7, 8, 16], [1, 2, 4, 11], [4, 11, 16, 18], [5, 9, 14, 19], [10, 13, 15, 0]][profile.pos];
    pos.forEach(i => c.attributes[i] += 7);
    c.roster = roster(c);
    c.rival=roster({...c,profile:{...profile,team:rivalId(profile.team)}})[profile.pos].name;
    c.choices = draw(c, archetypes);
    return c;
}
export const tier = (n: number) => ['Desconocido', 'Querido', 'Referente', 'Estrella', 'Ídolo', 'Leyenda de la franquicia'][[25, 50, 75, 90, 100, 101].findIndex(i => n < i)];
export const legacyName = (n: number) => ['Promesa incumplida', 'Profesional', 'Jugador destacado', 'Estrella', 'Superestrella', 'Leyenda', 'Leyenda generacional'][[80, 300, 650, 1050, 1550, 2200, Infinity].findIndex(i => n < i)];
export const managing = (c: Career) => c.mode === 'Entrenador' || c.mode === 'Manager general';
export function news(c: Career, msg: string) { c.news = [msg, ...c.news].slice(0, 12); c.log.unshift(c.year + ' · ' + msg); }
function boost(c: Career, i: number, n: number) { c.attributes[i] = clamp(c.attributes[i] + n, 1, 99); }
function effect(c: Career, k: Effect, late = false) {
    const d = late ? 4 : 8;
    switch (k) {
        case 'dinero':
            c.money += d * 850;
            c.earned += d * 850;
            break;
        case 'quimica':
            c.chem = clamp(c.chem + d);
            c.roster.forEach(p => p.bond = clamp(p.bond + d));
            break;
        case 'moral':
            c.mood = clamp(c.mood + d);
            break;
        case 'fama':
            c.fame = clamp(c.fame + d);
            break;
        case 'forma':
            c.form = clamp(c.form + d);
            break;
        case 'idolatria':
            c.fans = clamp(c.fans + d);
            break;
        case 'fatiga':
            c.fatigue = clamp(c.fatigue + d);
            break;
        default: boost(c, { disciplina: 27, liderazgo: 23, confianza: 26, pase: 7, resistencia: 20 }[k], d / 4);
    }
    return (k === 'dinero' ? '+$' + d * 850 : '+' + (['pase', 'resistencia', 'disciplina', 'liderazgo', 'confianza'].includes(k) ? d / 4 : d)) + ' ' + (({ quimica: 'química', idolatria: 'idolatría' } as Record<string, string>)[k] ?? k);
}
function eligible(c: Career, category: string) {
    switch (category) {
        case 'Lesiones': return c.injury > 0;
        case 'Selección': return c.history.some(y => y.games.some(g => g.competition === international(c) || g.competition === 'Juegos Olímpicos' || g.competition === 'Mundial de selecciones'));
        case 'Momentos históricos': return c.stats[9] > 0;
        case 'Dinero': return c.money > 10000;
        case 'Patrocinio': return c.fame >= 8;
        default: return true;
    }
}
function event(c: Career) {
    const pool = events.map((_, i) => i).filter(i => !c.seen.includes(i) && eligible(c, events[i].category));
    const preferred = pool.filter(i => c.injury ? events[i].category === 'Lesiones' : Math.floor(i / 10) === c.archetype % 10);
    const i = pick(c, preferred.length && random(c) < .33 ? preferred : pool);
    c.seen = [i, ...c.seen].slice(0, 75);
    c.choices = [i];
}
export function international(c: Career) { return c.age <= 18 ? 'Sudamericano juvenil' : c.year % 4 === 0 ? 'Juegos Olímpicos' : c.year % 4 === 2 ? 'Mundial de selecciones' : 'Copa continental'; }
export function awards(c: Career) {
    const [g, p, r, a, s, b, t] = c.annual, n = Math.max(g, 1), list: string[] = [];
    const award = (test: boolean, title: string) => { if (test)
        list.push(title); };
    const mvp = (p + r + a) / n > 34 && c.rank <= 2 && random(c) < clamp(((p + r + a) / n - 32) / 28, .12, .5);
    award(c.season === 1 && p / n > 8, 'Novato del año');
    award(mvp, 'MVP de temporada');
    if (mvp) {
        c.stats[10]++;
        c.annual[10]++;
    }
    award(c.series[0] === 4 && p / n > 15, 'MVP de las finales');
    award((s + b) / n > 3.6, 'Mejor defensor');
    award(c.contract.role === 'Sexto hombre' && p / n > 12, 'Sexto hombre');
    award((c.history.at(-1)?.rating ?? 99) + 3 <= rating(c), 'Mayor progreso');
    award(rating(c) > 82 && c.rank < 4, 'Mejor quinteto');
    award(p / n > 23, 'Máximo anotador');
    award(a / n > 8, 'Máximo asistidor');
    award(r / n > 9, 'Máximo reboteador');
    award(c.age < 22 && p / n > 14, 'Mejor joven');
    award(c.attributes[5] > 92 && p / n > 17, 'Volcada del año');
    award(c.annual[8] > 0, 'Jugada del año');
    award(c.called && c.games.at(-1)!.stats[1] > 28, 'Figura internacional');
    c.awards = list;
    c.legacy += list.length * 10;
    c.fame = clamp(c.fame + list.length * 3);
    if (c.fame >= 15)
        c.sponsor = Math.max(c.sponsor, Math.round(c.fame * 100));
    if (c.mode === 'Historia' && [g > 0, p / n >= 12, c.called, c.annual[9] > 0, mvp][c.chapter]) {
        c.chapter++;
        c.legacy += 50;
        news(c, 'Capítulo superado · +50 de legado');
    }
    if (!t && g)
        news(c, 'El cuerpo técnico pide más tiro exterior.');
}
function clubCups(c: Career) {
    if (c.rank > 2 || teams[c.profile.team].l === 3)
        return;
    const home = teams[c.profile.team];
    const region = (l: number) => [0, 1, 2, 5].includes(l) ? 0 : l >= 10 ? 1 : 2;
    const continental = pick(c, teams.filter(t => region(t.l) === region(home.l) && t.l !== home.l && t.l !== 3));
    const world = pick(c, teams.filter(t => t.l!==3 && region(t.l) !== region(home.l) && t.power >= 68));
    for (const [stage, rival] of [['Copa de clubes', continental], ['Mundial de clubes', world]] as const) {
        if (!game(c, stage, undefined, -8, rival.name)) {
            news(c, stage + ' · Caída ante ' + rival.name);
            break;
        }
        c.annual[9]++;
        c.stats[9]++;
        c.legacy += 40;
        c.fame = clamp(c.fame + 5);
        news(c, stage + ' · ¡Vuelta olímpica ante ' + rival.name + '!');
    }
}
export function headline(c: Career) {
    return c.series[0] === 4 ? '¡El barrio toca el cielo!' : c.series[1] === 4 ? 'Tan cerca que duele' : c.annual[6] > c.annual[0] * 2 ? 'Llueven triples' : c.annual[10] ? 'El dueño de la liga' : c.rank <= 3 ? 'Una campaña para aplaudir' : 'El básquet siempre da revancha';
}
function archive(c: Career) {
    if (c.history.at(-1)?.year === c.year || !c.games.length)
        return;
    c.history.push({ year: c.year, team: c.profile.team, rank: c.rank, games: c.games, stats: c.annual, awards: c.awards, income: c.earned, rating: rating(c), headline: headline(c) });
}
function ageRoster(c: Career) {
    const evolve = (squad: Career['roster'],id:number) => squad.map((p,i) => {
        p.age++;
        p.level = clamp(p.level + (p.age <= 24 ? 2 : p.age > 32 ? -2 : 0), 35, 99);
        if (p.age < (teams[id].l===3?24:38))
            return p;
        c.retired.push(p);
        return { ...blankMember(prospect(teams[id].l,id*137+c.year*10+i), p.pos, 55 + Math.floor(random(c) * 16), 18), number:p.number,real:false, minutes: p.minutes };
    });
    c.roster = evolve(c.roster,c.profile.team);
    for (const id of Object.keys(c.clubs))
        c.clubs[+id] = evolve(c.clubs[+id],+id);
}
function newYear(c: Career) {
    c.attributes[20] += c.temp;
    c.temp = 0;
    c.attributes.forEach((_, i) => {
        const growth = c.age < 25 ? 2 : c.age < 30 ? 1 : 0;
        const decline = c.age >= 32 && i >= 16 && i <= 22 ? 2 + Math.floor((c.age - 32) / 2) : c.age >= 35 && i < 16 ? 1 : 0;
        boost(c, i, (rating(c) < c.potential ? Math.round(random(c) * (growth + (c.trainer ? .55 : 0)) * 2) : 0) - decline);
    });
    c.year++;
    c.age++;
    ageRoster(c);
    if (c.age >= 39 || c.season >= c.profile.length) {
        c.mode = 'Retiro';
        return;
    }
    c.season++;
    c.step = 0;
    c.games = [];
    c.annual = zero();
    c.wins = c.losses = c.rank = c.earned = 0;
    c.series = [0, 0];
    c.fatigue = 0;
    c.injury = 0;
    c.qualified = c.called = false;
    c.trained = false;
    c.awards = [];
    c.news = [];
    c.pending = c.pending.filter(x => { if (x.year > c.year)
        return true; news(c, x.title + ' vuelve a dar frutos · ' + effect(c, x.key, true)); return false; });
}
function half(c: Career) {
    for (let i = 0; i < 11; i++)
        game(c, 'Liga', undefined, 0, leagueFoe(c, c.wins + c.losses));
    const pay = 6 * (c.contract.pay + c.sponsor + c.property * 400);
    c.money += pay;
    c.earned += pay;
    news(c, 'Liga · ' + c.wins + ' victorias y ' + c.losses + ' derrotas. Cobraste $' + pay.toLocaleString('es-AR') + '.');
}
export function decisive(c: Career) { return c.ending || [3, 8].includes(c.step) || c.step === 11 && c.qualified || c.step === 12 && c.qualified || c.step === 13 && c.called; }
export type Action = {
    choice?: number;
    result?: MatchResult;
    attempt?: Attempt;
    bonus?: number;
    action?: string;
};
export function advance(state: Career, { choice = 0, result, attempt, bonus = 0, action }: Action = {}): Career {
    if (result && !Flow.accept3D(state,result)||attempt && (!Flow.accept2D(state,attempt)||result)||action&&(result||attempt))
        return state;
    const c = structuredClone(state);
    c.rev++;
    if (action === 'coach' && c.mode === 'Retiro') {
        c.mode = 'Entrenador';
        c.ending = false;
        c.budget += Math.min(c.legacy * 100, 300000);
        c.step = 0;
        c.year = Math.max(c.year, (c.history.at(-1)?.year ?? c.year) + 1);
        return c;
    }
    if (managing(c))
        return coach(c, action, choice);
    if (c.mode === 'Retiro')
        return state;
    if (action === 'retire') {
        delete c.prep;
        c.ending = true;
        return c;
    }
    if (action === 'transfer') {
        if(c.season===1)return state
        c.transfer = true;
        if ([2, 16].includes(c.step))
            c.offers = marketOffers(c);
        news(c, 'Tu agente va a mover el teléfono en el próximo mercado.');
        return c;
    }
    if (action === 'mentor' && !c.trained) {
        const veteran = [...c.roster].sort((a, b) => b.age - a.age)[0];
        c.trained = true;
        veteran.bond = clamp(veteran.bond + 12);
        c.chem = clamp(c.chem + 4);
        boost(c, 24, 2);
        news(c, veteran.name + ' te mostró cómo anticipar la ayuda. Inteligencia +2');
        return c;
    }
    if (action === 'rest' && !c.trained) {
        c.trained = true;
        c.fatigue = clamp(c.fatigue - 25);
        c.injury = Math.max(0, c.injury - 3);
        news(c, 'Recuperación · Bajaste la carga física.');
        return c;
    }
    if (action === 'gym' && !c.trained) {
        c.trained = true;
        boost(c, choice, 2);
        c.fatigue = clamp(c.fatigue + 12);
        news(c, skills[choice] + ' +2 · Fatiga +12');
        return c;
    }
    if (action === 'buy') {
        const price = [40000, 22000, 60000][choice];
        if (c.money < price || !price || choice === 1 && c.trainer || choice === 2 && c.fame < 20)
            return state;
        c.money -= price;
        if (choice === 0)
            c.property++;
        if (choice === 1)
            c.trainer = true;
        if (choice === 2)
            c.sponsor += 1300;
        return c;
    }
    if(result){
        Flow.record(c,result.mode,result.mode?result.points>0:result.score[0]>result.score[1],'3D')
        if(result.mode){
            const idx=result.mode===1?2:5,n=clamp(Math.floor(result.points/(result.mode===1?5:28)),0,5)
            boost(c,idx,n);news(c,'Entrenamiento 3D · '+skills[idx]+' +'+n);return c
        }
    }
    if(attempt){
        const d=Flow.inspect(state)
        Flow.record(c,attempt.kind,attempt.won,'2D')
        bonus=attempt.won?3:-1
        c.xp+=attempt.won?20:4
        c.form=clamp(c.form+bonus)
        if(attempt.won&&attempt.kind===15){c.chem=clamp(c.chem+5);boost(c,23,1);boost(c,26,1)}
        if(d.sport)result=Flow.line(state,attempt)
        if(c.step===14&&attempt.won&&!c.ending){if(!c.awards.includes('Jugada del público'))c.awards.push('Jugada del público');c.legacy+=12}
    }
    if(c.prep){
        const video=c.prep==='video'
        delete c.prep
        if(attempt?.won){
            boost(c,video?24:21,2)
            news(c,(video?'Lectura del rival · Inteligencia':'Circuito de cancha · Agilidad')+' +2')
        }else news(c,attempt?'El punto fue para el rival.':'Preparación simulada · Marcador sin cambios')
        return c
    }
    if (c.ending) {
        game(c, 'Despedida', result, bonus);
        if (c.history.at(-1)?.year === c.year)
            c.history.pop();
        archive(c);
        c.mode = 'Retiro';
        c.ending = false;
        return c;
    }
    const step = c.step++;
    const rival=opponent(state);
    switch (step) {
        case -1:
        case 1: {
            const id = c.choices[choice], card = (step < 0 ? archetypes : training)[id];
            if (!card)
                return state;
            card.boost.forEach(([i, v]) => { boost(c, i, v); if (v < 0)
                c.temp = -v; });
            if (step < 0) {
                c.archetype = id;
                c.potential = clamp(79 + Math.floor(random(c) * 9) + card.level * 2, 80, 99);
            }
            else if(c.season===1)c.step=3;
            else c.offers = marketOffers(c);
            news(c, card.name + ' · ' + card.boost.map(([i, v]) => skills[i] + ' ' + (v > 0 ? '+' : '') + v).join(' · '));
            break;
        }
        case 0:
            c.choices = draw(c, training);
            break;
        case 2:
        case 16: {
            if (c.offers[choice])
                news(c, sign(c, c.offers[choice]));
            else if (c.contract.years <= 0)
                return state;
            c.offers = [];
            break;
        }
        case 3:
        case 8: {
            const win = game(c, 'Liga', result, bonus,rival);
            news(c, (step === 8 ? 'Clásico ante ' + c.rival : 'Estreno') + ' · ' + (win ? 'Victoria ' : 'Derrota ') + c.games.at(-1)!.score.join(' a '));
            if (step === 8) {
                c.fans = clamp(c.fans + (win ? 7 : -3));
                c.duels[win ? 0 : 1]++;
                if (win)
                    boost(c, 29, 1);
            }
            break;
        }
        case 4:
            c.prep='video';
            half(c);
            event(c);
            break;
        case 5:
        case 7: {
            const e = events[c.choices[0]], a = e.choices[choice];
            if (e.category === 'Lesiones' && choice === 1)
                c.injury = Math.max(0, c.injury - 2);
            if (e.category === 'Disciplina' && choice === 0)
                c.money = Math.max(0, c.money - 150);
            news(c, e.title + ' · ' + a.label + ' · ' + effect(c, a.key));
            if (random(c) < .55)
                c.pending.push({ title: e.title, key: a.key, year: c.year + 2 });
            break;
        }
        case 6: {
            const i = attempt ? skillFor[attempt.kind] : [2, 7, 10][choice] ?? 2;
            const n =  clamp(2 + bonus, 1, 5);
            boost(c, i, n);
            c.fatigue = clamp(c.fatigue - 20);
            c.trained = false;
            c.prep='court';
            news(c, skills[i] + ' +' + n + ' · Recuperaste energía');
            event(c);
            break;
        }
        case 9: {
            half(c);
            const count = teams.filter(t => t.l === teams[c.profile.team].l).length;
            c.rank = table(c).findIndex(t => t.id === c.profile.team) + 1;
            c.qualified = c.rank <= Math.min(8, Math.ceil(count / 2));
            break;
        }
        case 10:
            if (!c.qualified && c.rank <= Math.min(8,Math.ceil(teams.filter(t => t.l === teams[c.profile.team].l).length / 2)) + 1) {
                c.qualified = game(c, 'Repechaje',result,bonus,rival);
                news(c, c.qualified ? '¡Entraste por el repechaje!' : 'Se terminó el sueño en el repechaje.');
            }
            break;
        case 11:
            if (c.qualified) {
                c.series = [0, 0];
                c.series[game(c, 'Semifinal', result, bonus,rival) ? 0 : 1]++;
                while (Math.max(...c.series) < 3)
                    c.series[game(c, 'Semifinal') ? 0 : 1]++;
                c.qualified = c.series[0] === 3;
                news(c, 'Semifinal · ' + c.series.join(' a '));
                if (c.qualified)
                    closeSeries(c);
            }
            break;
        case 12:
            if (c.qualified) {
                c.series[game(c, 'Final', result, bonus,rival) ? 0 : 1]++;
                if (Math.max(...c.series) < 4) {
                    c.step = 12;
                    return c;
                }
                if (c.series[0] === 4) {
                    c.annual[9]++;
                    c.stats[9]++;
                    c.legacy += 65;
                    c.fans = clamp(c.fans + 18);
                    c.fame = clamp(c.fame + 8);
                    news(c, '¡Campeones de liga!');
                }
                else
                    news(c, 'Subcampeones. La próxima red es nuestra.');
            }
            clubCups(c);
            c.called = rating(c) + c.fame / 18 + random(c) * 9 > (c.age <= 18 ? 66 : 87) && !c.injury;
            break;
        case 13:
            if (c.called) {
                const won = game(c, international(c), result, bonus - 9,rival);
                if (won) {
                    c.stats[9]++;
                    c.annual[9]++;
                    c.legacy += 45;
                }
                news(c, international(c) + ' · ' + (won ? '¡Oro para ' + c.profile.country + '!' : 'Medalla de plata'));
            }
            awards(c);
            break;
        case 14:
            archive(c);
            break;
        case 15:
            if (c.age >= 38 || c.season >= c.profile.length) {
                c.step = 17;
                break;
            }
            c.contract.years=Math.max(0,c.contract.years-1);
            c.step=17;
            break;
        case 17:
            newYear(c);
            break;
    }
    return c;
}
function coach(c: Career, action: string | undefined, i: number) {
    if (action === 'tactic')
        c.tactic = i;
    if (action === 'minutes') {
        const a = c.roster[i], b = c.roster[(i + 5) % 10];
        if (b.minutes >= 4 && a.minutes <= 44) {
            a.minutes += 4;
            b.minutes -= 4;
        }
    }
    if (action === 'recruit' && c.budget >= 35000) {
        c.budget -= 35000;
        c.roster[i] = {...blankMember(prospect(teams[c.profile.team].l,c.rev*53+i), i % 5, 70 + Math.floor(random(c) * 18), 19),number:c.roster[i].number,real:false};
        c.roster[i].minutes = 48 - c.roster[(i + 5) % 10].minutes;
    }
    if (action === 'develop' && c.budget >= 10000) {
        c.budget -= 10000;
        c.roster[i].level = clamp(c.roster[i].level + 2, 1, 99);
    }
    if (action === 'switch' && !c.managerFinal)
        moveTo(c, i);
    if ((action === 'direct' || action === 'prepare') && !c.managerFinal) {
        const strength = c.roster.reduce((n, p) => n + p.minutes * p.level, 0) / 240;
        const advantage = [c.roster[0].level, c.roster[4].level, c.roster[1].level][c.tactic] - strength;
        const wins = Array.from({ length: 24 }, () => random(c) < clamp(.5 + (strength - teams[c.profile.team].power + advantage * .3) / 45, .12, .92)).filter(Boolean).length;
        if (action === 'prepare' && wins >= 12) {
            c.managerFinal = [wins, 83 + Math.floor(random(c) * 5), 86];
            return c;
        }
        const title = wins >= 12 && random(c) < wins / 30;
        finishSeason(c, wins, title);
    }
    if (action === 'timeout' && c.managerFinal) {
        const [wins, us, them] = c.managerFinal;
        const scorer = c.roster[i], value = i === 1 ? 3 : 2;
        const converted = random(c) < clamp(scorer.level / 125 + ([0, 4, 1][c.tactic] === i ? .12 : 0) - (value === 3 ? .19 : 0), .2, .88);
        const score = us + (converted ? value : 0);
        const title = score === them ? random(c) < .5 : score > them;
        finishSeason(c, wins, title, ' · Final ' + score + '–' + them + (score === them ? ' (prórroga)' : ''));
        c.managerFinal = null;
    }
    return c;
}
function finishSeason(c: Career, wins: number, title: boolean, detail = '') {
    if(c.mode==='Entrenador')recordRank(c,'coach',wins,+title)
    c.coachWins += wins;
    c.coachTitles += +title;
    c.coachSeasons++;
    c.budget += wins * 3000 + (title ? 50000 : 0);
    c.coachGames.unshift(c.year + ' · ' + teams[c.profile.team].name + ' · ' + wins + '–' + (24 - wins) + detail + (title ? ' · Campeón' : ''));
    c.year++;
    ageRoster(c);
}
