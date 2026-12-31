import {recordRank} from './ranking.ts'
import { leagueFoe, playoffFoe } from './competition.ts';
import { teams, weights } from '../data/catalog.ts';
import { clamp, random, zero, type Career, type MatchConfig, type MatchResult, type Game } from './model.ts';
export function rating(c: Career) {
    const w = weights[c.profile.pos];
    return Math.round(c.attributes.reduce((n, v, i) => n + v * (w.includes(i) ? 5 : 1), 0) / (30 + w.length * 4));
}
export const risk = (c: Career) => clamp(Math.round(2 + c.fatigue * .10 + (80 - c.attributes[22]) * .06 + Math.max(0, c.age - 30) * .7), 1, 30);
export const market = (c: Career) => Math.round(rating(c) ** 3 * (1 + c.fame / 50) * Math.max(.25, 1 - (c.age - 26) * .055));
export function rollLine(c: Career) {
    const [p, a] = [c.profile.pos, c.attributes], u = () => random(c), v = (i: number) => a[i] / 90;
    const time = clamp((c.contract.minutes + c.form / 14 - 5) / 32, .2, 1.2);
    const n = (i: number, max: number) => Math.round(time * v(i) * max * (.18 + u() * 1.4));
    const [threes, reb, ast, stl, blk] = [n(2, p < 3 ? 3.6 : 1.8), n(15, p > 2 ? 15 : 7), n(7, p === 0 ? 15 : 7), n(12, 2.3), n(13, p > 2 ? 3 : 1)];
    const pts = 3 * threes + n(0, 6) + n(1, 6) + n(3, 3);
    return [1, pts, reb, ast, stl, blk, threes, 0, 0, 0, 0];
}
export function opponent(c: Career) {
    const t = c.profile.team;
    if (c.step === 13 && !c.ending)
        return ['Brasil', 'España', 'Canadá', 'Francia'].find(x => x !== c.profile.country)!;
    if (!c.ending && (c.step === 3 || c.step === 8))
        return leagueFoe(c, c.wins + c.losses);
    if (!c.ending && [11, 12].includes(c.step))
        return playoffFoe(c);
    const list = teams.filter(x => x.l === teams[t].l && x !== teams[t]);
    return list[(c.season + c.step) % list.length].name;
}
export const matchId = (c: Career) => [c.id, c.season, c.step, c.games.length, c.ending ? 1 : 0, c.flow.history.length,c.prep].filter(x=>x!==undefined).join('-');

// The 3D training session resets the cycle, but not the season's scoreboard.
export function openingScore(results:boolean[],base=0):[number,number]{
    const wins=results.filter(Boolean).length
    return [base+2*wins,base+2*(results.length-wins)]
}
export function seasonResults(c:Career){
    return c.flow.history.filter(x=>x.season===c.season&&x.format==='2D'&&x.step<8).map(x=>x.won)
}
export function leagueDifficulty(league:number,setting:number){
    // Liga Nacional, NBA, G League, NCAA, ACB, NBB, LBA, Élite, Grecia, Turquía, NBL, CBA
    const level=[.8,1.9,1,.35,1.55,.85,1.35,1.35,1.3,1.3,1.1,.9][league]??1
    return clamp(level+(setting-1)*.35,0,2)
}
export function config(c: Career, mode = 0, difficulty = 1): MatchConfig {
    const late = !c.ending && c.step === 12 || mode === 7;
    const base = 60 + c.season % 10;
    const opening=openingScore(seasonResults(c),base)
    difficulty=leagueDifficulty(teams[c.profile.team].l,difficulty)
    return {
        id: matchId(c), mode, team: c.step === 13 && !c.ending ? c.profile.country : teams[c.profile.team].name, foe: opponent(c), profile: c.profile, attrs: c.attributes.map(x => clamp(x - Math.round(c.fatigue / 14), 1, 99)), level: rating(c), difficulty, seed: c.seed, archetype: c.archetype,
        score: mode === 7 ? [98, 99] : mode ? [0, 0] : opening, seconds: mode === 7 ? 5 : mode ? 60 : late ? 8.4 : 32
    };
}
export function game(c: Career, competition: string, result?: MatchResult, bonus = 0, foe = opponent(c)) {
    const t = teams[c.profile.team], u = () => random(c);
    const absent = c.injury > 0;
    const line = absent ? zero() : rollLine(c);
    if (absent)
        c.injury--;
    const support=c.roster.reduce((total,p)=>total+p.minutes*(p.level-t.power),0)/240;
    const edge = clamp(support*.36,-4,4)+(t.power - (teams.find(x => x.name === foe)?.power ?? 75)) * .54 +
        (absent ? -6 : (rating(c) - t.power) * .38 + (c.form + c.mood + c.adapt + c.chem - 220) * .055 - c.fatigue * .075) + bonus;
    let us = Math.round(73 + u() * 37 + edge / 2), them = Math.round(73 + u() * 37 - edge / 2);
    if (result) {
        [us, them] = result.score;
        for (let i = 1; i <= 6; i++)
            line[i] += result.stats[i];
    }
    if (us === them) {
        if (u() < .5 + edge * .008)
            us += 2;
        else
            them += 2;
    }
    line[1] = Math.min(line[1], us);
    const doubles = line.slice(1, 6).filter(x => x >= 10).length;
    line[7] = +(doubles >= 2);
    line[8] = +(doubles >= 3);
    const win = us > them;
    const g: Game = { competition, id: matchId(c) + '-' + c.games.length, foe, score: [us, them], stats: line };
    c.games.push(g);
    for (let i = 0; i < line.length; i++) {
        c.stats[i] += line[i];
        c.annual[i] += line[i];
    }
    if (competition === 'Liga')
        win ? c.wins++ : c.losses++;
    if (!absent) {
        recordRank(c,'player',line[1],line[3])
        c.xp += win ? 12 : 7;
        c.fatigue = clamp(c.fatigue + 2 + Math.round((75 - c.attributes[20]) / 20));
        c.form = clamp(c.form + (win ? 3 : -2));
        c.adapt = clamp(c.adapt + 3);
        c.fans = clamp(c.fans + (win ? 2 : -1) + (line[1] > 24 ? 1 : 0));
        c.fame = clamp(c.fame + (line[1] >= 25 ? .6 : .08));
        c.legacy += win ? 2 : 1;
        if (u() < risk(c) / 250) {
            c.injury = 1 + Math.floor(u() * 4);
            c.log.unshift(c.year + ' · Lesión muscular · ' + c.injury + ' fechas de recuperación');
        }
    }
    return win;
}
export function series(c: Career, needed: number, stage: string) {
    c.series = [0, 0];
    while (Math.max(...c.series) < needed)
        c.series[game(c, stage) ? 0 : 1]++;
    return c.series[0] === needed;
}
export function closeSeries(c: Career) {
    c.series = [0, 0];
    while (Math.max(...c.series) < 3)
        c.series[game(c, 'Final') ? 0 : 1]++;
}
