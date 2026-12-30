import { clamp, random, zero, type MatchConfig, type MatchResult } from '../core/model.ts';
import { stations, cones, tricks, judges, lineup, limit, target } from '../minigames/rules.ts';
import { basket, ball, distance, flight, launch, STEP, HEIGHT, type Point } from './physics.ts';
import type { Controls } from './controls.ts';
export function actor(i: number) { return { i, team: i >> 1, x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, dir: i < 2 ? 1 : -1, energy: 100, delay: 0, action: 'reposo', pose: 0, cool: 0, think: 0, tx: 0, tz: 0, run: 0, hand: 1 }; }
export type Actor = ReturnType<typeof actor>;
const dt = STEP;
export class World {
    cfg: MatchConfig;
    players: Actor[];
    b = ball();
    seed: number;
    mode: number;
    time: number;
    score: number[];
    stats = zero();
    owner = 0;
    shot = -1;
    passing = -1;
    passer = -1;
    assist = -1;
    value = 2;
    air = 0;
    possession = 0;
    charge = 0;
    heat = 0;
    hot = 0;
    elapsed = 0;
    freeze = 0;
    done = false;
    points = 0;
    attempts = 0;
    index = 0;
    trick = 0;
    accuracy = 0;
    panel: number[] = [];
    text = '';
    ttl = 0;
    flash = 0;
    net = 0;
    side = 1;
    next = 0;
    dunk = false;
    aim: Point = {x:0,z:0};
    flightTime=0;
    slow = 0;
    shotFrom = 0;
    event: (s: string) => void = () => { };
    constructor(cfg: MatchConfig) {
        this.cfg = cfg;
        this.mode = cfg.mode;
        this.time = cfg.seconds;
        this.score = [...cfg.score];
        this.seed = cfg.seed;
        this.players = lineup(cfg.mode).map(actor);
        this.players[0].hand = cfg.profile.hand === 'Derecha' ? 1 : -1;
        this.reset(this.mode === 8 ? 2 : 0, true);
    }
    get me() { return this.players[0]; }
    get current() { return this.players.find(p => p.i === this.owner); }
    get a() { return this.cfg.attrs; }
    rand() { return random(this); }
    msg(text: string, time = 1.2) { this.text = text; this.ttl = time; }
    streak(n: number) {
        this.heat += n;
        if (this.heat >= 100) {
            this.heat = 0;
            this.hot = 9 + (this.cfg.archetype % 4);
            this.msg('¡IMPARABLE!', 2);
        }
    }
    pose(p: Actor, name: string, duration = .4) { p.action = name; p.pose = duration; }
    give(i: number) {
        this.owner = i;
        this.passing = -1;
        this.shot = -1;
        this.charge = 0;
        this.possession = 0;
        this.dunk = false;
        const p = this.current!;
        this.b.vx=this.b.vy=this.b.vz=0;
        this.pose(p, 'recibe', .16);
        this.sync(p);
    }
    sync(p: Actor) {
        const cycle = this.elapsed * 2.45 % 1;
        const dribble = 4*cycle*(1-cycle);
        this.b.x = p.x + p.dir * .34;
        this.b.z = p.z + p.hand * .43;
        this.b.y = p.y + .13 + dribble * 1.02;
        if (this.charge && p.i === 0) {
            this.b.y = 1.84 + p.y;
            this.b.z = p.z;
        }
        if (this.b.y < .23)
            this.event('bounce');
    }
    inbound = 0;
    inboundNext = false;

    reset(i: number, baseline = false) {
        this.inbound = 0;
        this.inboundNext = false;
        this.freeze = 0;
        this.assist = -1;
        const m = this.mode;
        for (const p of this.players) {
            const rel = p.team === 0 ? 1 : -1;
            p.dir = rel;
            p.x = (i === 2 ? 8 : -8) * .65 + rel * (p.i % 2 ? 3 : 0);
            p.z = p.i % 2 ? -3 : 1.5;
            if (p.team !== i >> 1)
                p.x = -rel * 2;
            p.vx = p.vz = p.vy = p.y = p.pose = 0;
            p.cool = .45;
            p.think = 0;
            if (m === 3 || m === 7 || (m===0&&this.cfg.seconds<=10&&this.elapsed===0)) {
                p.x = (p.i % 2 ? 8 : 5) + p.team * 3;
                p.z = p.i % 2 ? -4 : 1;
            }
            if (m === 8) {
                p.x = p.team ? 1 : -5;
            }
            if (m === 6) {
                p.x = 10 + p.team;
                p.z = p.team ? -1 : 1;
            }
            if (m === 9) {
                p.x = p.i === 0 ? -4 : p.i === 1 ? 4 : 0;
                p.z = p.i === 2 ? 0 : p.i === 3 ? -4 : 2;
            }
        }
        if (m === 1)
            Object.assign(this.me, stations[Math.min(4, Math.floor(this.attempts / 5))]);
        if (m === 2)
            Object.assign(this.me, { x: 5, z: 0 });
        if (m === 4)
            Object.assign(this.me, { x: 8.2, z: 0 });
        if (m === 5)
            Object.assign(this.me, { x: -10, z: 0 });
        if (m === 6) {
            this.owner = -1;
            this.shot = -2;
            this.air = 0;
            this.b = ball();
            this.b.x = 6;
            this.b.y = 2;
            launch(this.b, { x: 11 + this.rand() * .9, z: this.rand() * 3 - 1.5 }, 3.35, 1.14);
        }
        else if (baseline && (m === 0 || m === 10)) {
            const dir = i === 0 ? 1 : -1;
            const receiver = this.players[i], passer = this.players[i + 1];
            receiver.x = -9.5 * dir;
            receiver.z = 1;
            passer.x = -14.55 * dir;
            passer.z = -2;
            this.give(passer.i);
            this.b.y = 1.4;
            this.inbound = .65;
            this.msg('Saque de fondo', .9);
        }
        else
            this.give(i);
    }
    after(i: number, wait = .85) {
        this.freeze = wait;
        this.next = this.mode === 8 ? 2 : [1, 2, 4, 5, 6, 9].includes(this.mode) ? 0 : i;
        this.owner = this.shot = this.passing = -1;
    }
    run(p: Actor, x: number, z: number, turbo = false) {
        const len = Math.max(1, Math.hypot(x, z));
        const fast = turbo && p.energy > 1;
        p.energy = clamp(p.energy + dt * (fast ? -24 : 12));
        const speed = (p.i === 0 ? 4.8 + this.a[16] / 40 : 6.2) * (fast ? 1.42 : 1) * (this.hot && p.i === 0 ? 1.25 : 1) * (p.action === 'cruce' && p.pose > 0 ? 1.7 : 1);
        const smoothing = dt * (p.i === 0 ? 10 + this.a[17] / 10 : 12);
        p.vx += (x / len * speed - p.vx) * smoothing;
        p.vz += (z / len * speed - p.vz) * smoothing;
        p.x = clamp(p.x + dt * p.vx, -13.5, 13.5);
        p.z = clamp(p.z + dt * p.vz, -7, 7);
        if (Math.abs(p.vx) > .7)
            p.dir = Math.sign(p.vx);
        p.run += Math.hypot(p.vx, p.vz) * dt * 2.1;
        if (p.pose <= 0)
            p.action = Math.hypot(p.vx, p.vz) > 1 ? fast ? 'turbo' : 'corre' : p.i === this.owner ? 'pique' : 'defensa';
    }
    jump(p: Actor, action: string) {
        if (p.y > .02)
            return;
        p.vy = (p.i === 0 ? 4 + this.a[18] / 50 : 5.4) + (this.hot && p.i === 0 ? 1 : 0);
        this.pose(p, action, .6);
    }
    steal(p: Actor) {
        const q = this.current;
        if (!q || q.team === p.team || p.cool > 0)
            return;
        this.pose(p, 'robo', .24);
        p.cool = 1.15;
        if (q.pose > 0 && q.action === 'cruce' || distance(q, p) > 1.55)
            return;
        if (this.rand() < (p.i === 0 ? .27 + this.a[12] / 180 : .17)) {
            this.give(p.i);
            this.assist = -1;
            this.msg('¡Robo!');
            if (!p.i) {
                this.stats[4]++;
                this.streak(30);
                this.points += 2;
            }
            if (this.mode === 8 || this.mode === 9)
                this.after(2);
        }
    }
    pass(p: Actor) {
        const q = this.players.find(x => x.team === p.team && x !== p);
        if (!q)
            return;
        this.owner = -1;
        this.passing = q.i;
        this.passer = p.i;
        this.air = 0;
        this.charge = 0;
        this.pose(p, 'pase', .35);
        this.b.y = 1.4;
        const duration = clamp(distance(p, q) / 17, .22, .95);
        launch(this.b, { x: q.x + q.vx * duration * .45, z: q.z + q.vz * duration * .45 }, 1.3, duration);
    }
    shoot(p: Actor, accuracy: number, lob = false) {
        const hoop = basket(p.team), d = distance(p, hoop), mine = p.i === 0, m = this.mode;
        if (m === 5 && this.index < cones.length) {
            this.msg('Pasá por las marcas');
            this.charge = 0;
            return;
        }
        this.accuracy = accuracy;
        this.shotFrom = p.x;
        this.attempts++;
        const defenders = this.players.filter(q => q.team !== p.team);
        const pressure = defenders.reduce((sum, q) => sum + Math.max(0, 1 - distance(p, q) / 2.6), 0);
        const dunk = (d < (mine ? 1.35 + this.a[5] / 78 : 2.6) || lob) && m !== 4;
        this.dunk = dunk;
        const triple = d >= 6.75 || m === 1;
        this.value = m === 4 ? 1 : triple ? 3 : 2;
        const skill = mine ? this.a[m === 4 ? 3 : dunk ? 5 : triple ? 2 : d < 3 ? 4 : 1] : 70;
        const speed = Math.hypot(p.vx, p.vz);
        const spread = (dunk ? .08 : .095 + Math.max(0, d - 3) * .027 + Math.max(0, d - 8) * .09) + (100 - skill) * .003 + accuracy * (dunk ? .36 : .62) + pressure * .24 + (mine ? (100 - this.a[26]) * .001 : 0) + speed * .014 + (100 - p.energy) * .0015;
        const deviation = .68 * spread * (.05 + this.rand() * .95) * (this.hot && mine ? .55 : 1);
        const angle = this.rand() * Math.PI * 2;
        this.owner = -1;
        this.air = 0;
        this.shot = p.i;
        this.passing = -1;
        this.charge = 0;
        p.dir = p.team ? -1 : 1;
        this.jump(p, 'tiro');
        this.b.x = p.x + p.dir * .32;
        this.b.y = 2.1 + p.y;
        this.b.z = p.z;
        if (dunk) {
            p.vy = 5.92;
            p.vx=p.vz=0;
            this.slow = .48;
            this.trick = lob ? 7 : mine && this.hot ? 9 : m === 2 ? this.trick : Math.floor(this.rand() * 7);
            this.pose(p, 'volcada', .82);
            this.msg(tricks[this.trick]);
            this.b.y = 2.3;
        }
        else
            this.pose(p, triple ? 'triple' : d < 3 ? 'bandeja' : 'tiro', .67);
        this.aim={x:hoop.x+Math.cos(angle)*deviation,z:Math.sin(angle)*deviation};
        this.flightTime=.68+d*.051;
        this.b.vx=this.b.vy=this.b.vz=0;
        this.event('pick');
    }
    resolve(made: boolean) {
        const m = this.mode, i = this.shot, team = i >> 1;
        if (m === 2) {
            this.panel = judges(this.accuracy, this.trick, made && this.dunk);
            this.points += this.panel.reduce((a, b) => a + b, 0);
            this.msg('Jurado · ' + this.panel.join('  '), 1.6);
        }
        if (made) {
            this.net = .5;
            this.side = team ? -1 : 1;
            this.flash = .35;
            this.event('win');
            this.score[team] += this.value;
            const scorer = this.players.find(p => p.i === i);
            if (scorer)
                this.pose(scorer, 'celebra', .55);
            if (m !== 2)
                this.msg(this.dunk ? '¡Volcada!' : this.value === 3 ? '¡Triple!' : '¡Adentro!');
            if (i === 0) {
                this.stats[1] += this.value;
                if (this.value === 3)
                    this.stats[6]++;
                this.streak(this.dunk ? 50 : 34);
                if (m !== 2)
                    this.points += m === 1 ? this.attempts % 5 === 0 ? 2 : 1 : m === 5 ? Math.ceil(this.time) : this.value;
            }
            if (i === 1 && this.assist === 0) {
                this.msg('¡Asistencia!');
                this.stats[3]++;
                this.streak(30);
                this.points += 2;
            }
            if (team === 1)
                this.heat = Math.max(0, this.heat - 12);
        }
        else if (m !== 2)
            this.msg('Afuera');
        if (m === 5 && made || this.attempts >= limit(m) || Math.max(...this.score) >= target(m) || m === 7 && made) {
            this.done = true;
            return;
        }
        this.inboundNext = made;
        this.after(team ? 0 : 2, m === 2 ? 1.65 : .65);
    }
    loose() {
        const b = this.b;
        this.air += dt;
        if(!this.dunk&&this.shot>=0&&this.air<=.2+dt/2){
            const q=this.players.find(p=>p.i===this.shot)!
            const lift=this.air/.2
            b.x=q.x+q.dir*(.32+.09*lift)
            b.z=q.z
            b.y=q.y+1.8+lift*.27
            if(this.air>=.2-dt/2)launch(b,this.aim,HEIGHT,this.flightTime)
            return
        }
        if(this.dunk&&this.shot>=0&&this.air<=.4+dt/2){
            const q=this.players.find(p=>p.i===this.shot)!
            const t=this.air/.4
            b.x=q.x+q.dir*(.28+.076*t)
            b.z=q.z+q.hand*(1-t)*.24
            b.y=q.y+1.86+.18*t
            if(this.air>=.4-dt/2)launch(b,this.aim,HEIGHT,.16)
            return
        }
        const cross = flight(b);
        if (this.shot >= 0 && cross === (this.shot < 2 ? 1 : -1)) {
            this.resolve(true);
            return;
        }
        if (this.passing >= 0) {
            const receiver = this.players.find(p => p.i === this.passing)!;
            for (const p of this.players) {
                if (p.i === this.passer || b.y > 2.35 + p.y || distance(p, b) > (p === receiver ? 1.28 : .66))
                    continue;
                const from = this.passer;
                this.give(p.i);
                this.assist = from;
                if (p === receiver && this.mode === 9) {
                    this.points += 2;
                    this.msg('¡Pase al pecho!');
                    this.after(0, .45);
                }
                else if (p !== receiver) {
                    this.msg('Intercepción');
                    if (p.i === 0) {
                        this.stats[4]++;
                        this.streak(30);
                    }
                    if ([8, 9].includes(this.mode))
                        this.after(0);
                }
                else if (distance(p, basket(p.team)) < 2.9)
                    this.shoot(p, .04, true);
                return;
            }
            if (this.air > 1.1) {
                this.passing = -1;
                if (this.mode === 9)
                    this.after(0);
            }
            return;
        }
        if (this.shot >= 0 && this.air < .49) {
            for (const p of this.players)
                if (p.team !== this.shot >> 1 && p.y > .25 && distance(p, b) < 1.1 && b.y < p.y + 2.5) {
                    if (!p.i) {
                        this.stats[5]++;
                        this.streak(45);
                        this.points += 3;
                    }
                    this.shot = -1;
                    b.vx *= -.6;
                    b.vy = -1;
                    this.msg('¡Tapón!');
                    break;
                }
        }
        if (this.shot >= 0 && [1, 2, 4, 5].includes(this.mode)) {
            if (b.y < 1.9 && b.vy < 0 || this.air > 2.5)
                this.resolve(false);
            return;
        }
        if (this.air > .32 && b.vy < 1.5 && b.y < 2.95 || this.air > 2.1) {
            for (const p of [...this.players].sort((x, y) => y.y - x.y)) {
                if (distance(p, b) < 1.06 && b.y < 1.95 + p.y) {
                    this.give(p.i);
                    this.assist = -1;
                    if (!p.i) {
                        this.stats[2]++;
                        this.streak(16);
                        this.points++;
                        this.msg('¡Rebote!');
                    }
                    if (this.mode === 6 || this.mode === 8 && p.team === 0 || this.mode === 9)
                        this.after(2);
                    return;
                }
            }
            if (this.air > 4)
                this.after(0);
        }
    }
    bot(p: Actor) {
        const own = this.current, level = this.cfg.difficulty, hoop = basket(p.team), m = this.mode;
        p.think -= dt;
        if (p.think <= 0) {
            p.think = [.4, .24, .12][level];
            let target: Point = this.b;
            if (own === p) {
                const d = distance(p, hoop);
                const other = this.players.find(q => q.team === p.team && p !== q);
                const mark = Math.min(...this.players.filter(q => p.team !== q.team).map(q => distance(p, q)));
                if (this.possession > .42 && (d < 2.5 || d < 7 && mark > 2.4 && this.rand() < .45 || this.possession > 5)) {
                    this.shoot(p, this.rand() * .64);
                    return;
                }
                if (other && this.possession > .9 && mark < 1.5 && distance(other, hoop) < d + 2 && this.rand() < .45) {
                    this.pass(p);
                    return;
                }
                target = { x: hoop.x, z: mark < 1.5 ? (p.z < 0 ? 1 : -1) * 2 : 0 };
            }
            else if (own && own.team === p.team) {
                target = m === 9 ? { x: 5, z: Math.sin(this.elapsed * 1.6) * 5 } : { x: clamp(own.x + (p.team ? -5 : 5), -11.4, 11.4), z: own.z < 0 ? 3.2 : -3.2 };
            }
            else if (own) {
                const mark = this.players.find(q => q.team !== p.team && q.i % 2 === p.i % 2) ?? own;
                const dir = mark.team ? -1 : 1;
                target = { x: mark.x + dir * 1.12 + mark.vx * level * .05, z: mark.z + mark.vz * .09 };
                if (m === 9)
                    target = { x: p.i === 2 ? 0 : 2, z: Math.sin(this.elapsed * 2 + p.i) * 4 };
                if (distance(p, own) < 1.55 && this.rand() < .13 + level * .05)
                    this.steal(p);
                if (this.charge > .24 && distance(p, own) < 2 && this.rand() < .4)
                    this.jump(p, 'tapa');
            }
            else if (this.shot >= 0) {
                target = basket(this.shot >> 1);
                if (distance(p, this.b) < 1.35 && this.b.y < 3.6 && this.rand() < .25)
                    this.jump(p, 'salto');
            }
            p.tx = target.x;
            p.tz = target.z;
        }
        this.run(p, p.tx - p.x, p.tz - p.z, distance(p, { x: p.tx, z: p.tz }) > 6);
    }
    tick(input: Controls) {
        if (this.done)
            return;
        this.elapsed += dt;
        this.ttl -= dt;
        this.net = Math.max(0, this.net - dt);
        this.flash = Math.max(0, this.flash - dt);
        this.slow = Math.max(0, this.slow - dt);
        if (this.freeze > 0) {
            if (this.mode === 9 || this.mode === 6)
                this.time = Math.max(0, this.time - dt);
            if(this.net>0 || this.b.y>.14)flight(this.b)
            for (const a of this.players){
                a.y=Math.max(0,a.y+a.vy*dt)
                a.vy=a.y>0?a.vy-14*dt:0
                a.vx=a.vz=0
                a.pose-=dt
            }
            this.freeze -= dt;
            if (this.freeze <= 0)
                this.reset(this.next, this.inboundNext);
            return;
        }
        if (this.inbound > 0) {
            input.tap.clear();
            input.released = false;
            if (this.current) {
                this.inbound = Math.max(dt, this.inbound - dt);
                if (this.inbound <= dt) this.pass(this.current);
            } else {
                this.loose();
                if (this.passing < 0) {
                    this.inbound = 0;
                    this.assist = -1;
                }
            }
            return;
        }
        this.time = Math.max(0, this.time - dt);
        this.hot = Math.max(0, this.hot - dt);
        if (this.time <= 0 && this.shot < 0) {
            if ([0, 3, 10].includes(this.mode) && this.score[0] === this.score[1]) {
                this.time = 10;
                this.msg('Alargue');
            }
            else {
                if (this.mode === 8)
                    this.points += Math.max(0, 10 - this.score[1]);
                this.done = true;
                return;
            }
        }
        const p = this.me, m = this.mode, v = input.move(), tap = input.tap;
        if (![1, 4].includes(m)&&!(this.dunk&&this.shot===0))
            this.run(p, v.x, v.z, input.down.has('shift'));
        if (tap.has('l') && p.cool <= 0 && !p.y) {
            p.hand *= -1;
            this.pose(p, 'cruce', .35);
            p.cool = .52;
            if (m === 2) {
                this.trick = (this.trick + 1) % 7;
                this.msg(tricks[this.trick]);
            }
        }
        if (tap.has(' '))
            this.jump(p, 'tapa');
        if (tap.has('e'))
            this.steal(p);
        if (m === 5 && this.index < cones.length && distance(p, cones[this.index]) < 1.2) {
            this.index++;
            this.msg(this.index === 5 ? '¡Al aro!' : '¡Bien!');
        }
        if (this.owner === 0) {
            if (tap.has('k'))
                this.pass(p);
            else if (m !== 9) {
                if (input.down.has('j'))
                    this.charge += dt;
                if (input.released || this.charge >= 1.1)
                    this.shoot(p, Math.min(1, Math.abs(this.charge - .54) * 1.9));
            }
        }
        else if (this.owner === 1 && tap.has('k'))
            this.pass(this.current!);
        input.released = false;
        tap.clear();
        for (const q of this.players) {
            q.cool -= dt;
            q.pose -= dt;
            if (q.i && !(this.dunk&&this.shot===q.i))
                this.bot(q);
            q.y = Math.max(0, q.y + q.vy * dt);
            q.vy = q.y > 0 ? q.vy - 14 * dt : 0;
            if (q.action === 'volcada' && q.pose > .25 && q.i === this.shot) {
                const h = basket(q.team);
                q.x += (h.x - q.dir * .375 - q.x) * Math.min(1,dt/Math.max(dt,.4-this.air));
                q.z -= q.z * Math.min(1,dt/Math.max(dt,.4-this.air));
            }
            for (const r of this.players)
                if (q.i > r.i) {
                    const d = distance(q, r);
                    if (d < .78 && d > .01 && q.y < .3 && r.y < .3) {
                        const dx = (q.x - r.x) * (.78 - d) / d * .5, dz = (q.z - r.z) * (.78 - d) / d * .5;
                        q.x += dx;
                        q.z += dz;
                        r.x -= dx;
                        r.z -= dz;
                    }
                }
        }
        if (this.current) {
            this.sync(this.current);
            this.possession += dt;
            if (this.possession > 12 && [0, 3, 10].includes(m)) {
                this.msg('Se acabó la posesión');
                this.after(this.owner < 2 ? 2 : 0);
            }
        }
        else if (this.freeze <= 0)
            this.loose();
    }
    result(): MatchResult { return { id: this.cfg.id, mode: this.mode, score: this.score, stats: this.stats, points: this.points }; }
}
