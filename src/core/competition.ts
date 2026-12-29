import { teams, leagueIds, rivalId } from '../data/clubs.ts';
import { random, type Career } from './model.ts';
export function clubs(id: number) {
    return leagueIds[teams[id].l];
}
export function table(c: Career) {
    const league = clubs(c.profile.team);
    const list = league.map(id => ({ id, wins: 0, losses: 0, diff: 0 }));
    const byId=new Map(list.map(row=>[row.id,row]))
    let bye:number|undefined
    const rng = { seed: (c.year * 1103 + c.season * 341 + league[0]) >>> 0 };
    function award(a: number, b: number, diff: number) {
        const first = byId.get(a)!, second = byId.get(b)!;
        first.diff += diff;
        second.diff -= diff;
        if (diff > 0) {
            first.wins++;
            second.losses++;
        }
        else {
            first.losses++;
            second.wins++;
        }
    }
    // Los otros equipos completan su fecha por pares, con semilla propia de liga.
    for (const g of c.games.filter(g => g.competition === 'Liga')) {
        const foe = league.find(id => teams[id].name === g.foe);
        if (foe === undefined || foe === c.profile.team)
            continue;
        award(c.profile.team, foe, g.score[0] - g.score[1]);
        const pool = league.filter(i => i !== c.profile.team && i !== foe);
        // Una fecha libre se recupera en la siguiente jornada impar.
        if(pool.length%2){
            let k=Math.floor(random(rng)*pool.length)
            if(pool[k]===bye) k=(k+1)%pool.length
            const [rest]=pool.splice(k,1)
            if(bye===undefined) bye=rest
            else {
                award(bye,rest,Math.round((teams[bye].power-teams[rest].power)*.65+random(rng)*34-17)||1)
                bye=undefined
            }
        }
        while (pool.length) {
            const a = pool.pop()!, b = pool.splice(Math.floor(random(rng) * pool.length), 1)[0];
            const diff = Math.round((teams[a].power - teams[b].power) * .65 + random(rng) * 34 - 17);
            award(a, b, diff || 1);
        }
    }
    return list.sort((a, b) => b.wins - a.wins || b.diff - a.diff || a.id - b.id);
}
export function leagueFoe(c: Career, index: number) {
    const league = clubs(c.profile.team).filter(id => id !== c.profile.team);
    const rival = rivalId(c.profile.team);
    if(index===12)return teams[rival].name
    const rest=league.filter(id=>id!==rival)
    const offset=league.length>24?(c.season-1)*23:0
    return teams[rest[(offset+index-(index>12?1:0))%rest.length]].name;
}
export function playoffFoe(c: Career) {
    const others = table(c).filter(t => t.id !== c.profile.team);
    const idx = c.step === 11 ? 1 : 0;
    return teams[others[idx].id].name;
}
