import { teams, leagueIds, rivalId } from '../data/clubs.ts';
import {rotation} from './squads.ts'
import { clamp, pick, random, type Career, type Offer } from './model.ts';
import { rating } from './simulation.ts';
export function roster(c: Career) {
    return rotation(c.profile.team,c.year)
}
export function offer(c: Career, team: number): Offer {
    const t = teams[team], r = rating(c), diff = r - t.power;
    const minutes = clamp(26 + diff, 10, 38);
    const same = team === c.profile.team;
    const type = same ? 'Renovación' : team === rivalId(c.profile.team) ? 'Rival histórico' : t.l === 1 && c.age < 23 ? 'Draft' : r >= 89 ? 'Contrato máximo' : t.country !== teams[c.profile.team].country ? 'Internacional' : c.contract.years < 1 ? 'Agente libre' : 'Traspaso';
    return {
        team, minutes, type, years: 1 + Math.floor(random(c) * 3), role: minutes >= 27 ? 'Titular' : minutes >= 20 ? 'Sexto hombre' : 'Rotación', pay: Math.round((t.power / 60) ** 5 * r ** 2 * (1 + c.fame / 80) * (.8 + random(c) * .5) / 100) * 100
    };
}
export function marketOffers(c: Career) {

    const current=c.profile.team,rival=rivalId(current),limit=rating(c)+18+c.fame/5
    function choose(exclude:number) {
        const groups=leagueIds.map(group=>group.filter(id=>id!==current&&id!==rival&&id!==exclude&&teams[id].power<limit)).filter(g=>g.length)
        return groups.length?pick(c,pick(c,groups)):teams.findIndex((_,id)=>id!==current&&id!==rival&&id!==exclude)
    }
    const draft=(teams[current].l===3||c.age===19)&&rating(c)>64
    const dest=c.transfer?choose(-1):draft?pick(c,leagueIds[1].filter(id=>id!==current)):rival
    return [current,dest,choose(dest)].map(id=>offer(c,id))
}
export function moveTo(c: Career, team: number) {
    c.clubs[c.profile.team] = c.roster;
    c.profile.team = team;
    c.roster = c.clubs[team] ?? roster(c);
    delete c.clubs[team];
}
export function sign(c: Career, o: Offer) {
    const change = c.profile.team !== o.team;
    c.contract = o;
    if (change) {
        c.fans = Math.round(c.fans * (o.type === 'Rival histórico' ? .1 : .35));
        c.adapt = 26;
        c.chem = 35;
        moveTo(c, o.team);
    }
    else
        c.fans = clamp(c.fans + 5);
    c.transfer = false;
    return 'Firma oficial · ' + teams[o.team].name + ' · ' + o.role;
}
