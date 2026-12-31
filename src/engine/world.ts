import {neighborhoodCourt} from '../core/model.ts'
import {Effects} from '../vfx/events.ts'
import {cheerSeconds} from './crowd.ts'
import {ratings,jumpState,prepareJump,verticalStep} from './athletics.ts'
import {handleBall,handles,startHandle} from './handling.ts'
import {distanceDunk,DunkEvents,library,releaseTime,warp,attachment} from './acro.ts'
import {slam,smooth} from './dunk.ts'
import { clamp, random, zero, type MatchConfig, type MatchResult } from '../core/model.ts';
import { stations, cones, tricks, judges, lineup, limit, target } from '../minigames/rules.ts';
import { beyondArc, basket, ball, distance, flight, launch, STEP, HEIGHT, type Point } from './physics.ts';
import type { Controls } from './controls.ts';
// Keep the green window fixed. Only the rate at which it is reached changes.
export function aimRate(p:Actor){
 const range=distance(p,basket(p.team))
 const deep=clamp((range-6.75)/(24.9-6.75),0,1)
 return (1+3*deep)*(p.pace===2?1.18:p.pace===1?1.12:1)
}
export function actor(i: number,profile:ReturnType<typeof ratings>) { return { ...jumpState(),ratings:profile,i, team: i >> 1, x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, dir: i < 2 ? 1 : -1, energy: 100, exhausted:false, pace:0, feintAt:0, delay: 0, action: 'reposo', pose: 0, cool: 0, think: 0, tx: 0, tz: 0, run: 0, hand: 1, fakeSide:1, bounce:0, cross:0, delivery:0, recoilX:0, recoilZ:0 }; }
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
    passOrigin={x:0,y:0,z:0};
    passBounce?:{at:number,left:number,target:Point};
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
    rimHit=0;
    fx=new Effects();
    passFrom?:{x:number,y:number,z:number};
    hitStop=0;
    cheer=0;
    events=new DunkEvents();
    accuracy = 0;
    lastAim=0
    private runUntil=0
    private runningShot=false
    private tapUntil=0
    private fakeUntil=0
    private pressTime=0
    private clearShotInput(){
        this.tapUntil=this.fakeUntil=this.pressTime=0
    }
    get timingError(){return Math.min(1,Math.abs(this.charge-.54)*(2.48-this.a[26]*.0075))}
    get precision(){return this.charge?Math.round(100*(1-this.timingError)):this.lastAim}
    panel: number[] = [];
    text = '';
    ttl = 0;
    flash = 0;
    net = 0;
    side = 1;
    next = 0;
    dunk = false;
    origin = {x:0,y:0,z:0};
    aim: Point = {x:0,z:0};
    flightTime=0;
    slow = 0;
    get playbackRate() {
        if(!this.dunk||this.shot<0)return 1
        const t=this.air/releaseTime(this.trick)
        const apex=this.trick<10?.64:(1+(library[this.trick-10]?.timing.takeoff??.09))*.5
        return .7+.42*smooth(t/.28)-.68*smooth((t-.28)/(apex-.28))
            +1.22*smooth((t-apex)/(1-apex))
    }
    shotFrom = 0;
    event: (s: string) => void = () => { };
    constructor(cfg: MatchConfig) {
        this.cfg = cfg;
        this.mode = cfg.mode;
        this.time = cfg.seconds;
        this.score = [...cfg.score];
        this.seed = cfg.seed;
        this.players = lineup(cfg.mode).map(i=>actor(i,ratings(cfg,i)));
        this.players[0].hand = cfg.profile.hand === 'Derecha' ? 1 : -1;
        // Keep the opening toss reproducible without consuming the shot RNG.
        const away=this.matchPlay && !this.halfCourt && random({seed:Math.imul(cfg.seed,0x9e3779b1)})>=.5
        this.reset(this.mode === 8 || away ? 2 : 0, true);
    }
    get offense(){
        return ![6,8].includes(this.mode)&&(this.owner===0||this.owner===1||[1,2,4,5,9].includes(this.mode))
    }
    get halfCourt(){return neighborhoodCourt(this.cfg)&&this.matchPlay}
    private goal(team:number){return this.halfCourt?0:team}
    get matchPlay(){return this.mode===0||this.mode===3||this.mode===10}
    pursuing = false
    private scramble(){
        if(!this.matchPlay||this.pursuing)return
        this.pursuing=true
        this.dunk=false
        this.assist=-1
        for(const p of this.players)p.think=0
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
        if(this.shot>=0)this.fx.rewind(10+this.shot)
        if(this.owner>=0&&this.owner!==i)this.fx.rewind(this.owner)
        this.pursuing=false
        this.clearShotInput()
        this.runningShot=false;this.runUntil=0
        this.owner = i;
        this.passing = -1;
        this.shot = -1;
        this.charge = 0;
        this.possession = 0;
        this.dunk = false;
        const p = this.current!;
        this.b.drive=this.b.contact=this.b.vx=this.b.vy=this.b.vz=0;
        this.pose(p, 'recibe', .16);
        this.sync(p);
    }
    sync(p: Actor) {
        const speed=Math.hypot(p.vx,p.vz)
        const cycle = p.bounce
        const transfer=p.action==='cruce'&&p.pose>0
        const phase=1-p.pose/.35
        const sweep=transfer?Math.sin(Math.PI*phase):0
        const dribble = 4*cycle*(1-cycle);
        this.b.x = p.x + p.dir * (.34+Math.min(.16,speed*.016));
        this.b.z = p.z + p.hand * .43;
        this.b.y = p.y + .13 + dribble * 1.02;
        if(transfer){
            const behind=p.cross===2,low=p.cross===1
            this.b.x+=p.dir*sweep*(behind?-.97:low?-.43:.18)
            this.b.z=-Math.cos(phase*Math.PI)*p.hand*.48+p.z
            this.b.y=p.y+.13+(.88-.18*Number(low))*(1-sweep)
        }else if(speed>7)this.b.y-=.18*dribble
        handleBall(p,this.b)
        if(p.flight>0&&p.action==='salto'){
            const gather=Math.min(1,(p.loadTime-p.load+p.elapsed)*10)
            this.b.x+=(p.x+p.dir*.4-this.b.x)*gather
            this.b.z+=(p.z+p.hand*.15-this.b.z)*gather
            this.b.y+=(p.y+1.4-this.b.y)*gather
        }
        if (this.charge && p.i === 0) {
            this.b.y = 1.84 + p.y;
            this.b.z = p.z;
        }
        if (!p.flight&&this.b.y < .23 && (transfer?Math.abs(phase-.5)<.012:cycle<dt*3))this.event("bounce")
    }
    inbound = 0;
    private restart?:{passer:Actor,receiver?:Actor,side:number,phase:'fetch'|'carry'|'throw'|'enter',z:number}
    private startRestart(team:number){
        const [passer,receiver]=this.players.filter(p=>p.team!==team)
            .sort((a,b)=>distance(a,this.b)-distance(b,this.b))
        this.restart={passer,receiver,side:this.goal(team)?-1:1,phase:'fetch',z:0}
        this.owner=this.shot=this.passing=this.assist=-1
        this.pursuing=this.dunk=false
        this.charge=this.possession=this.hitStop=0
        this.b.vx*=.12;this.b.vz*=.12;this.b.vy=Math.max(-6,this.b.vy)
        this.b.drive=0
    }
    private resumePlay(){
        const play=this.restart!,{passer,receiver,side}=play
        const b=this.b
        const walk=(p:Actor,x:number,z:number)=>{
            const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
            const pace=Math.min(5.8,d/dt)
            p.vx=d?dx*pace/d:0;p.vz=d?dz*pace/d:0
            p.x+=p.vx*dt;p.z+=p.vz*dt
            if(Math.abs(p.vx)>.3)p.dir=Math.sign(p.vx)
            if(p.pose<=0)p.action=pace>1?'corre':'reposo'
            return d<.06
        }
        for(const p of this.players){
            p.pose-=dt;p.cool-=dt;p.think=0
            this.integrate(p)
            if(p===passer)continue
            const target=p===receiver?(this.halfCourt?4.9:9.6):(this.halfCourt?8.5:5.4)
            walk(p,side*target,p===receiver?2.2:p.i%2?3:-2.5)
        }
        if(play.phase==='fetch'){
            flight(b)
            walk(passer,b.x,b.z)
            if(distance(passer,b)<.22&&b.y<1.3&&passer.y===0){
                play.phase='carry';play.z=clamp(b.z,-6,6)
                passer.bounce=.5
                const pickup={...b}
                this.give(passer.i)
                Object.assign(b,pickup)
            }
        }else if(play.phase==='carry'){
            const ready=walk(passer,14.55*side,play.z)
            passer.dir=-side
            const {x,y,z}=b
            this.sync(passer)
            const blend=Math.min(1,dt*23)
            b.x=x+(b.x-x)*blend;b.y=y+(b.y-y)*blend;b.z=z+(b.z-z)*blend
            if(ready&&(!receiver||distance(receiver,{x:(this.halfCourt?4.9:9.6)*side,z:2.2})<.1)){
                this.msg('Saque de fondo',.65)
                if(receiver){this.pass(passer);play.phase='throw'}
                else play.phase='enter'
            }
        }else if(play.phase==='throw'){
            this.loose()
            if(this.passing<0)play.phase='enter'
        }else{
            const ready=walk(passer,13.45*side,play.z)
            if(this.current){
                this.current.bounce=(this.current.bounce+dt*2.1)%1
                this.sync(this.current)
            }
            if(ready){this.restart=undefined;this.assist=-1}
        }
    }

    reset(i: number, baseline = false) {
        this.inbound = 0;
        this.restart=undefined;
        this.clearShotInput()
        this.fx.reset()
        this.freeze = 0;
        this.passFrom=undefined;this.hitStop=0;this.events.reset();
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
            Object.assign(p,jumpState())
            p.recoilX=p.recoilZ=0;
            p.bounce = 0;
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
        if(this.halfCourt){
            for(const p of this.players){
                const attack=p.team===(i>>1)
                p.x=(p.i%2?7:4.5)+(attack?0:2.5)
                p.z=p.i%2?-3.8:1.3
                p.dir=attack?1:-1
            }
            this.give(i)
            return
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
            passer.bounce = .5;
            this.give(passer.i);
            this.inbound = .65;
            this.msg('Saque de fondo', .9);
        }
        else
            this.give(i);
    }
    after(i: number, wait = .85) {
        this.pursuing=false
        this.freeze = wait;
        this.next = this.mode === 8 ? 2 : [1, 2, 4, 5, 6, 9].includes(this.mode) ? 0 : i;
        this.owner = this.shot = this.passing = -1;
    }
    get finale(){return this.matchPlay?clamp(1-this.time/20,0,1):0}
    get excitement(){return Math.min(1,(this.dunk?.65+.26*this.dunkPower():this.value===3?.58:.16)+this.finale*.41)}
    private stride=new Map<number,number>()
    private cameras(x:number,power:number){
        // Cosmetic variation must leave the simulation RNG untouched.
        const count=power?5+Math.floor(power*8):2
        for(let i=0;i<count;i++){
            const seed=this.elapsed*17+i*2.4
            const y=2.3+4.4*Math.abs(Math.sin(seed*3.1))
            const bright=power>.55&&i%3===0
            this.fx.emit(bright?'superflash':'camara',clamp(x*.77+Math.cos(seed)*10,-17,17),
                y,-9.55-.68*y,.42+power*.58+.23*Math.sin(seed*4),0,0)
            this.fx.cues[this.fx.cues.length-1].time-=i%4*.026
        }
    }
    run(p: Actor, x: number, z: number, turbo = false, running=turbo) {
        const len = Math.max(1, Math.hypot(x, z));
        const moving=Math.hypot(x,z)>.08
        if(p.energy<=1)p.exhausted=true
        if(p.energy>=18)p.exhausted=false
        const run=moving&&running&&!p.flight&&!p.exhausted
        const fast=run&&turbo
        p.pace=fast?2:run?1:0
        const cost=17-p.ratings.stamina*.07, recovery=6+p.ratings.stamina*.035
        p.energy=clamp(p.energy+dt*(run?-cost*p.pace:recovery*(moving?1:2)))
        if(run&&(p.action==='cruce'||handles.some(h=>h.action===p.action)))p.pose=0
        const speed = (4.55+p.ratings.speed*.028) * (fast ? 1.42 : run ? 1.16 : .82) * (this.hot && p.i === 0 ? 1.25 : 1) * (p.action === 'cruce' && p.pose > 0 ? 1.7 : 1);
        const smoothing = dt * (p.flight>0?.52:p.load>0?3:8+p.ratings.accel*.12);
        if(p.action==='paso'&&p.pose>.16){x=-p.dir*.72;z=0}
        if(p.action==='pausa'&&p.pose>.16){x*=.12;z*=.12}
        const oldSpeed=Math.hypot(p.vx,p.vz)
        if(fast&&(p.i===0||p.i===this.owner)){
            const travel=this.stride.get(p.i)
            const next=(travel??0)+oldSpeed*dt
            if(travel===undefined||Math.floor(next/1.45)!==Math.floor(travel/1.45)){
                const lateral=Math.floor(next/1.45)%2?.16:-.16
                this.fx.emit('fuego_intenso',p.x-(.34*x+lateral*z)/len,.19,p.z-(.34*z-lateral*x)/len,
                    travel===undefined?.67:.37,0,.08,p.i+30)
            }
            this.stride.set(p.i,next)
        }else{
            this.stride.delete(p.i)
            this.fx.rewind(p.i+30)
        }
        if(fast&&oldSpeed>7.4&&this.owner===p.i&&(p.vx*x+p.vz*z)/(len*oldSpeed)>.7){
            const dx=p.vx/oldSpeed,dz=p.vz/oldSpeed
            this.fx.emit(this.hot?'carrera_turbo':'carrera_normal',p.x-dx*.6,.16,p.z-dz*.6,1,Math.atan2(dz,dx),.51,p.i)
        }else this.fx.rewind(p.i)
        p.vx += (x / len * speed - p.vx) * smoothing;
        p.vz += (z / len * speed - p.vz) * smoothing;
        p.x = clamp(p.x + dt * p.vx, this.halfCourt?.25:-13.5, 13.5);
        p.z = clamp(p.z + dt * p.vz, -7, 7);
        if (Math.abs(p.vx) > .7&&!(p.action==="paso"&&p.pose>0))
            p.dir = Math.sign(p.vx);
        p.run += Math.hypot(p.vx, p.vz) * dt * 2.1;
        if (p.pose <= 0)
            p.action = Math.hypot(p.vx, p.vz) > 1 ? fast ? 'turbo' : 'corre' : p.i === this.owner ? 'pique' : 'defensa';
    }
    jump(p: Actor, action: string) {
        if(prepareJump(p,action,this.hot>0&&p.i===0))
            this.pose(p,action,p.loadTime+p.flight+.055)
    }
    steal(p: Actor) {
        const q = this.current;
        if (!q || q.team === p.team || p.cool > 0)
            return;
        this.pose(p, 'robo', .24);
        p.cool = 1.48-.005*p.ratings.agility;
        if (q.pose > 0 && q.action === 'cruce' || distance(q, p) > 1.55)
            return;
        if (this.rand() < clamp((p.i===0?.54:.19)+(p.ratings.steal-q.ratings.handling)*.004,.06,.84)) {
            this.fx.ball('robo_balon',this.b,1,Math.atan2(p.z-q.z,p.x-q.x))
            this.give(p.i);
            this.cheer=cheerSeconds;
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
    pass(p: Actor, aerial=false,style=0) {
        this.fx.rewind(p.i)
        const q = this.players.find(x => x.team === p.team && x !== p);
        if (!q)
            return;
        this.owner = -1;
        p.delivery=style
        this.passBounce=undefined
        if(aerial&&this.mode===0&&distance(q,basket(this.goal(q.team)))<2.8&&distance(p,q)<8&&q.y===0){
            this.pose(p,'pase',.35)
            this.assist=p.i
            this.passFrom={x:p.x+p.dir*.35,y:p.y+1.55,z:p.z}
            this.shoot(q,.04,true)
            return
        }
        this.passing = q.i;
        this.passer = p.i;
        this.air = 0;
        this.charge = 0;
        this.pose(p, 'pase', .35);
        this.passOrigin={x:this.b.x,y:this.b.y,z:this.b.z}
        if(style===5)prepareJump(p,'pase')
    }
    releasePass(p:Actor,q:Actor){
        const style=p.delivery
        const b=this.b
        b.x=p.x+p.dir*(style===4?-.34:.38)
        b.z=p.z+p.hand*(style===4?.55:style===3?.43:0)
        b.y=p.y+(style===2?2.05:style===4?1.05:style===5?1.89:1.4)
        const duration=clamp(distance(p,q)/(13+p.ratings.pass*.05),style===1?.38:.22,.95)
        const target={x:q.x+q.vx*duration*.45,z:q.z+q.vz*duration*.45}
        if(this.air>=.1-dt*.5){
            if(distance(p,q)>10)this.fx.ball('choque_lateral_aire',b,.92,Math.atan2(target.z-b.z,target.x-b.x))
        }
        if(style===1){
            const at=Math.round(duration*.56/dt)*dt
            this.passBounce={at:this.air+at,left:duration-at,target}
            launch(b,{x:b.x+(target.x-b.x)*.56,z:b.z+(target.z-b.z)*.56},.13,at)
        }else launch(b,target,1.3,duration)
    }
    shoot(p: Actor, accuracy: number, lob = false, rehearsal=false,style=0,turbo=false) {
        if(!lob)this.passFrom=undefined
        const hoop = basket(this.goal(p.team)), d = distance(p, hoop), mine = p.i === 0, m = this.mode;
        if (m === 5 && this.index < cones.length) {
            this.msg('Pasá por las marcas');
            this.charge = 0;
            return;
        }
        this.accuracy = accuracy;
        if(mine)this.lastAim=Math.round(100*(1-accuracy))
        this.shotFrom = p.x;
        this.attempts++;
        const defenders = this.players.filter(q => q.team !== p.team);
        const pressure = defenders.reduce((sum, q) => sum + Math.max(0, 1 - distance(p, q) / 2.6), 0);
        p.delivery=style
        const byDistance=turbo&&d<=Math.min(6.5,3.4+p.ratings.dunk*.031+(p.pace===2?.5:0))&&mine&&!style&&!lob&&[0,2,3,7,10].includes(m)
        const dunk = !style&&(byDistance||d < (mine ? 1.35 + this.a[5] / 78 : 1.45+p.ratings.dunk*.015) || lob || (rehearsal&&m===2&&d<=6.51)) && m !== 4;
        this.dunk = dunk;
        const triple = beyondArc(p,this.goal(p.team)) || m === 1;
        this.value = m === 4 ? 1 : triple ? 3 : 2;
        const skill = mine ? this.a[m === 4 ? 3 : dunk ? 5 : triple ? 2 : d < 3 ? 4 : 1] : dunk?p.ratings.dunk:p.ratings.shooting;
        const speed = Math.hypot(p.vx, p.vz);
        const spread = (dunk ? .08 : .095 + Math.max(0, d - 3) * .027 + Math.max(0, d - 8) * .09) + (100 - skill) * .003 + accuracy * (dunk ? .36 : .62) + pressure * .24 + (mine ? (100 - this.a[26]) * .001 : 0) + speed * .014 + (100 - p.energy) * .0015;
        const deviation = .68 * spread * (.05 + this.rand() * .95) * (this.hot && mine ? .55 : 1);
        const angle = this.rand() * Math.PI * 2;
        this.owner = -1;
        this.air = 0;
        this.fx.rewind(p.i)
        this.shot = p.i;
        this.passing = -1;
        this.charge = 0;
        p.dir = this.goal(p.team) ? -1 : 1;
        if(!dunk)this.jump(p, 'tiro');
        else Object.assign(p,jumpState())
        this.b.x = p.x + p.dir * .32;
        this.b.y = 2.1 + p.y;
        this.b.z = p.z;
        if (dunk) {
            this.origin={x:p.x,y:p.y,z:p.z};
            p.vy = 0;
            p.vx=p.vz=0;
            this.slow=0
            this.trick=byDistance?distanceDunk(p,this.goal(p.team)):lob?(this.passFrom?28:7):mine&&this.hot?9:m===2?this.trick:Math.floor(this.rand()*7)
            if(byDistance&&this.trick===28)this.passFrom={x:p.x+p.dir*.35,y:p.y+1.45,z:p.z+p.hand*.25}
            if(!byDistance&&!rehearsal&&this.trick===27&&(d<1.45||pressure>.7||p.x*p.dir>12.2))this.trick=10
            this.events.start(this.trick)
            this.cameras(p.x,this.dunkPower())
            this.pose(p, 'volcada', releaseTime(this.trick)+.42);
            this.msg(library[this.trick-10]?.name??tricks[this.trick]);
            Object.assign(this.b,attachment(p,0,this.trick,this.passFrom));
        }
        else {
            if(style===1||style===2)p.vx=-p.dir*(style===2?4:2.4)
            if(style===4||style===5)p.hand=style===4?p.dir:-p.dir
            this.pose(p,style>=4?'bandeja':triple?'triple':d<3?'bandeja':'tiro',.67)
        }
        const miss=dunk?Math.min(.355,deviation):deviation
        this.aim={x:hoop.x+Math.cos(angle)*miss,z:Math.sin(angle)*miss};
        this.flightTime=.68+d*.051;
        this.b.vx=this.b.vy=this.b.vz=0;
        this.event('pick');
    }
    resolve(made: boolean) {
        if(!made)this.fx.rewind(10+this.shot)
        const m = this.mode, i = this.shot, team = i >> 1;
        if (m === 2) {
            this.panel = judges(this.accuracy, this.trick, made && this.dunk);
            this.points += this.panel.reduce((a, b) => a + b, 0);
            this.msg('Jurado · ' + this.panel.join('  '), 1.6);
        }
        if (made) {
            if(this.dunk)this.events.history.push('score')
            this.net = .5;
            const rim=basket(this.goal(team))
            const choices=this.dunk
                ?['volcada_fuego','explosion_radial','explosion_humo_fuego','explosion_estrella_morada']
                :this.value===3||this.hot?['enceste_aro_fuego','destello_radial_azul','explosion_estrella_morada']
                :['enceste_aro','destello_diamante','destello_radial_azul']
            const effect=this.fx.variant('rim',choices,this.dunk?this.trick:0)
            const energy=this.excitement
            this.fx.emit(effect,rim.x,HEIGHT,0,1+energy*.36)
            this.cameras(rim.x,energy)
            this.fx.emit(this.dunk?this.fx.variant('burst',['fuego_intenso','onda_azul','chispas_doradas','arco_morado'],this.trick):'chispas_doradas',rim.x,HEIGHT-.26,0,this.dunk?1.24:.68)
            this.fx.emit('humo_denso',rim.x,HEIGHT-.44,0,.65+.55*energy)
            this.fx.later(.09,'explosion_humo_fuego',rim.x,HEIGHT-.24,0,.43+.73*energy)
            this.fx.later(.25,'fuego_intenso',rim.x,HEIGHT-.52,0,.36+.78*energy)
            if(energy>.5){
                this.fx.later(.32,'explosion_radial',rim.x,HEIGHT-.18,0,.64+.53*energy)
                this.fx.later(.49,'humo_denso',rim.x,HEIGHT-.28,0,.95+.34*energy)
            }
            const waves=this.dunk?4:energy>.5?2:0
            for(let wave=1;wave<=waves;wave++){
                for(let j=0;j<3+Math.floor(energy*5);j++){
                    const phase=this.elapsed*13+wave*9+j*2.3
                    const y=2.4+4*Math.abs(Math.cos(phase))
                    this.fx.later(.35*wave+j*.024,energy>.7&&j%3===0?'superflash':'camara',
                        16*Math.sin(phase),y,-9.55-.68*y,.48+energy*.64+.15*Math.cos(phase))
                }
            }
            this.cheer=cheerSeconds;
            if(this.dunk)this.hitStop=.001;
            this.side = this.goal(team) ? -1 : 1;
            this.flash = .35;
            this.event('win');
            this.score[team] += this.value;
            const scorer = this.players.find(p => p.i === i);
            if (scorer && !this.dunk)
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
        if(made&&this.matchPlay){this.startRestart(team);return}
        this.after(team ? 0 : 2, m === 2 ? 1.65 : .65);
    }
    private dunkPower(){
        return Math.min(1,distance(this.origin,basket(this.goal(this.shot>>1)))/6+(this.trick>=10?.28:.06))
    }
    private dunkContact(){
        const b=this.b
        for(const p of this.players){
            if(p.i===this.shot)continue
            const reach=p.action==='tapa'||p.action==='salto'||p.action==='robo'
            const dy=b.y-p.y
            const d=distance(p,b)
            if(dy<.1||dy>(reach?2.16+p.ratings.block*.0045:1.98)||d>(reach&&dy>1.1?.77:.39))continue
            const attacker=this.players.find(a=>a.i===this.shot)!
            this.pose(attacker,'rechazo',.36)
            this.events.block()
            this.fx.rewind(10+this.shot)
            this.fx.ball('tapon',b,1.1)
            if(!p.i&&p.team!==attacker.team){this.stats[5]++;this.streak(45);this.points+=3}
            b.drive=0
            b.vx=d>.01?6*(b.x-p.x)/d:-6*attacker.dir
            b.vz=d>.01?6*(b.z-p.z)/d:0
            b.vy=dy>2?-2:2.4
            this.dunk=false
            this.shot=-1
            this.scramble()
            this.msg(p.team===attacker.team?'Rebote':'\u00a1Tap\u00f3n!')
            return true
        }
        return false
    }
    loose() {
        const b = this.b;
        this.air += dt;
        if(this.passing>=0&&this.air<.1+dt/2){
            const p=this.players.find(v=>v.i===this.passer)!
            const q=this.players.find(v=>v.i===this.passing)!
            this.releasePass(p,q)
            const t=Math.min(1,this.air/.1)
            const weight=1-t*t*(3-2*t)
            b.x+=(this.passOrigin.x-b.x)*weight
            b.y+=(this.passOrigin.y-b.y)*weight
            b.z+=(this.passOrigin.z-b.z)*weight
            if(t<.999){
                b.vx=b.vy=b.vz=0
                this.passBounce=undefined
            }
            return
        }
        if(!this.dunk&&this.shot>=0&&this.air<=.2+dt/2){
            const q=this.players.find(p=>p.i===this.shot)!
            const lift=this.air/.2
            const style=q.delivery
            const side=style===3?.54:style>=4?.36:0
            b.x=q.x+q.dir*(style===6?.32-.61*lift:style===3?.14:.32+.09*lift)
            b.z=q.z+side*q.hand
            b.y=q.y+1.8+lift*(style===3?.39:.27)
            if(this.air>=.2-dt/2){
                this.cameras(q.x,0)
                launch(b,this.aim,HEIGHT,this.flightTime)
            }
            return
        }
        if(this.dunk&&this.shot>=0&&this.air<=releaseTime(this.trick)+dt/2){
            const q=this.players.find(p=>p.i===this.shot)!
            Object.assign(b,attachment(q,this.air,this.trick,this.passFrom))
            if(this.dunkContact())return
            if(this.air>=releaseTime(this.trick)-dt/2){
                launch(b,this.aim,HEIGHT,slam.crossing)
                b.drive=82+(this.trick>=10?28:0)
                b.vy+=b.drive*slam.crossing*.5
            }
            return
        }
        const cross = flight(b);
        if(this.halfCourt&&b.x<.13){b.x=.13;b.vx=Math.abs(b.vx)*.6}
        if(b.contact===1){
            this.fx.ball('chispas',b,1.22)
            this.rimHit=.27;this.side=Math.sign(b.x)
            this.event('bounce')
            if(this.dunk){
                this.fx.rewind(10+this.shot)
                this.events.history.push('rimMiss')
                const attacker=this.players.find(p=>p.i===this.shot)
                if(attacker)this.pose(attacker,'rechazo',.32)
            }
        }
        // Keep the shooter for a possible second crossing after a rim hit.
        if(this.shot>=0&&(b.contact===1||b.contact===3||
           (b.vy<0&&b.y<HEIGHT&&this.air>.32)))this.scramble()
        if (this.shot >= 0 && cross === (this.goal(this.shot>>1) ? -1 : 1)) {
            this.resolve(true);
            return;
        }
        if (this.passing >= 0) {
            if(this.passBounce&&this.air>=this.passBounce.at-dt*.5){
                b.y=.13
                launch(b,this.passBounce.target,1.3,this.passBounce.left)
                this.passBounce=undefined
                this.event('bounce')
            }
            const receiver = this.players.find(p => p.i === this.passing)!;
            for (const p of this.players) {
                if (p.i === this.passer || b.y > 2.35 + p.y || distance(p, b) > (p === receiver ? (this.restart?.52:1.28) : .66))
                    continue;
                if(p!==receiver)this.fx.ball('robo_balon',b)
                const from = this.passer;
                this.give(p.i);
                this.assist = from;
                if (p === receiver && this.mode === 9) {
                    this.points += 2;
                    this.msg('¡Pase al pecho!');
                    this.after(0, .45);
                }
                else if (p !== receiver) {
                    this.cheer=cheerSeconds;
                    this.msg('Intercepción');
                    if (p.i === 0) {
                        this.stats[4]++;
                        this.streak(30);
                    }
                    if ([8, 9].includes(this.mode))
                        this.after(0);
                }
                else if (distance(p, basket(this.goal(p.team))) < 2.9)
                    this.shoot(p, .04, true);
                return;
            }
            if (this.air > 1.1 || (this.matchPlay && (b.contact===3 ||
                (this.air>.25 && b.vy<0 && b.y<.8 && !this.passBounce)))) {
                this.scramble()
                this.passing = -1;
                if (this.mode === 9)
                    this.after(0);
            }
            return;
        }
        if (this.shot >= 0 && this.air < (this.dunk?releaseTime(this.trick)+.09:.49)) {
            for (const p of this.players)
                if (p.team !== this.shot >> 1 && p.y > .25 && distance(p, b) < 1.1 && b.y < p.y + 2.16+p.ratings.block*.0045) {
                    if (!p.i) {
                        this.stats[5]++;
                        this.streak(45);
                        this.points += 3;
                    }
                    this.fx.ball('tapon',b,.95,Math.atan2(p.vz,p.vx))
                    const attacker=this.players.find(q=>q.i===this.shot)
                    if(attacker){
                        this.pose(attacker,'rechazo',.36)
                        attacker.recoilX=-.44*attacker.dir
                        attacker.recoilZ=(attacker.z-p.z)*.25
                    }
                    this.pose(p,'tapa',.23)
                    if(this.dunk){this.events.block();this.fx.rewind(10+this.shot)}
                    b.drive=0
                    this.dunk=false
                    this.scramble()
                    this.shot = -1;
                    b.vx *= -.6;
                    b.vy = -1;
                    this.msg('¡Tapón!');
                    return;
                }
        }
        if (this.shot >= 0 && [1, 2, 4, 5].includes(this.mode)) {
            if (b.y < 1.9 && b.vy < 0 || this.air > 2.5+(this.dunk?releaseTime(this.trick):0))
                this.resolve(false);
            return;
        }
        if (this.pursuing && this.shot<0 || this.air > .32 && b.vy < 1.5 && b.y < 2.95 || this.air > 2.1+(this.dunk?releaseTime(this.trick):0)) {
            for (const p of [...this.players].sort((x, y) => y.y - x.y)) {
                if(p.action==='rechazo'&&p.pose>.18)continue
                if (distance(p, b) < 1.06 && b.y < 1.65+p.ratings.rebound*.004 + p.y) {
                    const rebound=this.shot>=0||this.mode===6
                    this.give(p.i);
                    this.assist = -1;
                    if (!p.i && rebound) {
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
            if (!this.matchPlay && this.air > 4)
                this.after(0);
        }
    }
    private feint(p:Actor){
        if(p.pace||p.pose>0||p.cool>0||p.flight||p.y||this.elapsed<p.feintAt||
           ![0,3,7,10].includes(this.mode)||Math.hypot(p.vx,p.vz)<.8)return
        const skill=(p.ratings.handling+p.ratings.focus)/200
        p.feintAt=this.elapsed+3.5-2*skill
        if(this.players.some(q=>q.team!==p.team&&distance(p,q)<3.2)&&this.rand()<.12+.55*skill)
            startHandle(p,Math.floor(this.rand()*handles.length))
    }
    bot(p: Actor) {
        const own = this.current, level = this.cfg.difficulty, hoop = basket(this.goal(p.team)), m = this.mode;
        if(!own && this.matchPlay && (this.pursuing || this.shot<0)){
            // Track the live ball, including wall bounces. Lead it only while far away.
            const d=distance(p,this.b)
            const lead=Math.min(.24,Math.max(0,d-1)/15)
            p.tx=clamp(this.b.x+this.b.vx*lead,-13.5,13.5)
            p.tz=clamp(this.b.z+this.b.vz*lead,-7,7)
            this.run(p,p.tx-p.x,p.tz-p.z,d>3)
            if(this.pursuing&&d<1.1&&this.b.vy<0&&this.b.y>2.3&&this.b.y<3.25&&!p.flight&&!p.load)
                this.jump(p,'salto')
            p.think=0
            return
        }
        const streetRival=this.halfCourt && p.team===1
        p.think -= dt;
        if (p.think <= 0) {
            p.think = clamp(.58-p.ratings.agility*.0046,.105,.43)+(streetRival ? .16 : 0);
            let target: Point = this.b;
            if (own === p) {
                const d = distance(p, hoop);
                const other = this.players.find(q => q.team === p.team && p !== q);
                const mark = Math.min(...this.players.filter(q => p.team !== q.team).map(q => distance(p, q)));
                if (this.possession > .42 && (d < 2.5 || d < 7 && mark > 2.4 && this.rand() < .45 || this.possession > 5)) {
                    this.shoot(p, this.rand() * (.98-p.ratings.focus*.005));
                    return;
                }
                if (other && this.possession > .9 && mark < 1.5 && distance(other, hoop) < d + 2 && this.rand() < .45) {
                    this.pass(p);
                    return;
                }
                target = { x: hoop.x, z: mark < 1.5 ? (p.z < 0 ? 1 : -1) * 2 : 0 };
            }
            else if (own && own.team === p.team) {
                target = m === 9 ? { x: 5, z: Math.sin(this.elapsed * 1.6) * 5 } : { x: clamp(own.x + (this.goal(p.team) ? -5 : 5), -11.4, 11.4), z: own.z < 0 ? 3.2 : -3.2 };
            }
            else if (own) {
                const mark = this.players.find(q => q.team !== p.team && q.i % 2 === p.i % 2) ?? own;
                const dir = this.goal(mark.team) ? -1 : 1;
                target = { x: mark.x + dir * (streetRival?1.85:1.12) + mark.vx * level * .05, z: mark.z + mark.vz * .09 };
                if (m === 9)
                    target = { x: p.i === 2 ? 0 : 2, z: Math.sin(this.elapsed * 2 + p.i) * 4 };
                if (distance(p, own) < 1.55 && this.rand() < (streetRival ? .04 : .025+p.ratings.steal*.0023))
                    this.steal(p);
                if (this.charge > .24 && distance(p, own) < 2 && this.rand() < (streetRival ? .1 : .13+p.ratings.block*.004))
                    this.jump(p, 'tapa');
            }
            else if (this.shot >= 0) {
                target = basket(this.goal(this.shot >> 1));
                if (distance(p, this.b) < 1.35 && this.b.y < 3.6 && this.rand() < .07+p.ratings.rebound*.0027)
                    this.jump(p, 'salto');
            }
            p.tx = target.x;
            p.tz = target.z;
        }
        this.run(p, p.tx - p.x, p.tz - p.z, distance(p, { x: p.tx, z: p.tz }) > 6);
        if(this.current===p)this.feint(p)
    }
    integrate(p:Actor){
        const fall=p.vy<0
        verticalStep(p)
        if(fall&&p.y===0){
            if(p.impact>1)this.fx.emit('humo_caida',p.x,0,p.z,.87,0,.32,p.i)
        }
    }
    tick(input: Controls) {
        if (this.done)
            return;
        this.elapsed += dt;
        this.fx.tick(this.elapsed)
        this.events.tick()
        if(this.current && !this.inbound){
            const p=this.current
            p.bounce=(p.bounce+dt*(2.1+.085*Math.hypot(p.vx,p.vz)))%1
        }
        this.ttl -= dt;
        this.rimHit=Math.max(0,this.rimHit-dt)
        this.net = Math.max(0, this.net - dt);
        this.cheer=Math.max(0,this.cheer-dt)
        this.flash = Math.max(0, this.flash - dt);
        this.slow = Math.max(0, this.slow - dt);
        if(this.restart){
            input.tap.clear();input.released=false
            this.resumePlay()
            return
        }
        if (this.freeze > 0) {
            if (this.mode === 9 || this.mode === 6)
                this.time = Math.max(0, this.time - dt);
            if(this.net>0 || this.b.y>.14)flight(this.b)
            for (const a of this.players){
                this.integrate(a)
                a.vx=a.vz=0
                a.pose-=dt
            }
            this.freeze -= dt;
            if (this.freeze <= 0)
                this.reset(this.next);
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
        if(this.owner!==0)this.clearShotInput()
        const fake=this.fakeUntil>0
        if(fake){
            const phase=clamp(1-(this.fakeUntil-this.elapsed)/.42,0,1)
            v.x=0
            v.z=p.fakeSide*(phase<.32?-.65:phase<.78?1:0)
            tap.delete(' ')
        }
        if (![1, 4].includes(m)&&!(this.dunk&&this.shot===0))
        {
            let {x,z}=v
            const target=input.down.has('mark')?this.current:undefined
            const marking=target&&target.team!==p.team
            if(marking){
                x=target.x+(this.halfCourt?1.08:-1.08)-p.x;z=target.z-p.z
            }
            const chase=marking&&Math.hypot(x,z)>.45
            this.run(p,x,z,!fake&&input.turbo,!fake&&(input.down.has('shift')||chase))
            if(this.owner===0&&p.pace)this.runUntil=this.elapsed+.24
        }
        if(this.owner===0&&[0,3,7,10].includes(m)&&!p.y&&p.cool<=0&&!this.charge&&!p.pace&&!input.down.has("j")&&!tap.has("k")){
            const index=handles.findIndex(h=>tap.has(h.key))
            if(index>=0){
                startHandle(p,index)
            }else this.feint(p)
        }
        if (tap.has('l') && (!p.pace||m===2) && !(this.dunk&&this.shot===0) && p.cool <= 0 && !p.y) {
            p.hand *= -1;
            p.cross=input.down.has("shift")?2:Math.abs(v.z)>.45?1:0;
            this.pose(p, 'cruce', .35);
            p.cool = .71-.0025*p.ratings.handling;
            if (m === 2) {
                this.trick = this.trick===6?10:this.trick===29?0:this.trick+1;
                this.msg(library[this.trick-10]?.name??tricks[this.trick]);
            }
        }
        if (tap.has(' ')&&!(this.dunk&&this.shot===0))
            this.jump(p, this.owner===0?'salto':'tapa');
        if (tap.has('e'))
            this.steal(p);
        if (m === 5 && this.index < cones.length && distance(p, cones[this.index]) < 1.2) {
            this.index++;
            this.msg(this.index === 5 ? '¡Al aro!' : '¡Bien!');
        }
        if (this.owner === 0) {
            const style=[0,3,7,10].includes(m)?['z','x','c','v','b','n'].findIndex(key=>input.down.has(key))+1:0
            if (tap.has('k')){
                this.clearShotInput()
                this.pass(p,input.down.has('shift'),style===6?0:style)
            }
            else if (m !== 9) {
                const held=input.down.has('j')
                if(this.tapUntil&&tap.has('j')&&!p.pace&&!p.y){
                    this.tapUntil=0
                    this.fakeUntil=this.elapsed+.42
                    p.fakeSide=Math.abs(p.z)>5.8?-Math.sign(p.z):Math.sign(v.z)||p.hand
                    this.pose(p,'lateral',.42)
                    this.charge=.04
                }else if(this.fakeUntil){
                    this.charge=Math.min(1.1,this.charge+dt*aimRate(p))
                    if(this.elapsed>=this.fakeUntil){
                        this.clearShotInput()
                        if(!held)this.shoot(p,this.timingError)
                    }
                }else if(this.tapUntil){
                    if(this.elapsed>=this.tapUntil||p.pace){
                        this.clearShotInput()
                        this.shoot(p,this.timingError)
                    }
                }else{
                    if(held||input.released){
                        if(!this.charge)this.runningShot=this.runUntil>this.elapsed
                        if(held){
                            this.pressTime+=dt
                            this.charge=Math.min(1.1,this.charge+dt*aimRate(p))
                        }
                    }
                    const running=p.pace>0||this.runningShot
                    if(input.released||this.charge>=1.1&&running){
                        if(!running&&!style&&this.pressTime<.16&&this.charge<.34&&!p.y&&[0,3,7,10].includes(m)&&this.time>.25){
                            this.tapUntil=this.elapsed+.22
                            this.charge=Math.max(.01,this.charge)
                        }else{
                            this.clearShotInput()
                            this.shoot(p,this.timingError,false,false,style,running)
                        }
                    }
                }
            }
        }
        else if (this.owner === 1 && tap.has('k'))
            this.pass(this.current!);
        input.released = false;
        tap.clear();
        for (const q of this.players) {
            q.recoilX*=Math.exp(-9*dt)
            q.recoilZ*=Math.exp(-9*dt)
            q.cool -= dt;
            q.pose -= dt;
            if (q.i && !(this.dunk&&this.shot===q.i))
                this.bot(q);
            this.integrate(q)
            if (this.dunk && q.i===this.shot && this.air<releaseTime(this.trick)-dt/2) {
                Object.assign(q,warp(this.origin,this.goal(q.team),this.air+dt,this.trick))
                q.vy=0
                const duration=releaseTime(this.trick)
                const at=(fraction:number)=>this.air<duration*fraction&&this.air+dt>=duration*fraction
                if(at(.72)&&this.trick>=10){
                    const id=this.fx.variant('windup',['destello_diamante','chispas','destello_radial_azul'],this.trick)
                    this.fx.emit(id,this.b.x,this.b.y,this.b.z,.57,0,.35,10+q.i)
                }
            }
            for (const r of this.players)
                if (q.i > r.i) {
                    const d = distance(q, r);
                    if (d < .78 && d > .01 && q.y < .3 && r.y < .3) {
                        const dx = (q.x - r.x) * (.78 - d) / d * .5, dz = (q.z - r.z) * (.78 - d) / d * .5;
                        const hit=((r.vx-q.vx)*(q.x-r.x)+(r.vz-q.vz)*(q.z-r.z))/d
                        if(hit>2.3){
                            const x=(q.x+r.x)*.5,z=(q.z+r.z)*.5
                            const choices=hit>6?['choque_fuerte','choque_lateral_fuerte','choque_lateral_electrico']:['choque_leve','choque_lateral_aire','humo_choque_lateral']
                            this.fx.emit(this.fx.variant('contact',choices),x,1.08,z,.86,Math.atan2(dz,dx),.45)
                            const strength=Math.min(.43,hit*.047)/d
                            const balance=(r.ratings.strength-q.ratings.strength)*.005
                            q.recoilX=(q.x-r.x)*strength*(1+balance)
                            q.recoilZ=(q.z-r.z)*strength*(1+balance)
                            r.recoilX=(r.x-q.x)*strength*(1-balance)
                            r.recoilZ=(r.z-q.z)*strength*(1-balance)
                        }
                        q.x += dx;
                        q.z += dz;
                        r.x -= dx;
                        r.z -= dz;
                    }
                }
        }
        if(this.halfCourt)for(const p of this.players)p.x=Math.max(.25,p.x)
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
