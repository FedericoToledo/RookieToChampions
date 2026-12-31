import { useRef, useEffect, useState, type PointerEvent } from 'react';
import type { MatchConfig, MatchResult } from '../core/model';
import { modes, hints } from '../data/catalog';
import { World } from './world';
import {loadAthlete,names} from './plantel'
import {setup,takes} from './showcase'
import { renderer, snapshot, type Frame } from './renderer';
import {bindings,keyName} from './bindings'

import { Controls } from './controls';
import { STEP } from './physics';
import { Icon } from '../ui/common';
import { sound,courtAudio } from '../ui/audio';
import './arena.css';
type Props = {
    config: MatchConfig;
    quality: string;
    openSettings:()=>void;
    settingsOpen:boolean;
    quit: () => void;
    finish: (r: MatchResult) => void;
};
export default function Match({ config, quality, quit, finish,openSettings,settingsOpen }: Props) {
    const canvas = useRef<HTMLDivElement>(null), [w] = useState(() => new World(config)), [input] = useState(() => new Controls(()=>w.offense));
    const [status, set] = useState('intro'), [, redraw] = useState(0), [count, number] = useState(3), [error, fail] = useState('');
    const [audio]=useState(courtAudio)
    useEffect(()=>{
        audio.active(['playing','count','end'].includes(status))
        if(status==='end'&&w.matchPlay)audio.finish()
        return ()=>audio.active(false)
    },[status,audio])
    const state = useRef('intro'), frames = useRef<Frame[]>([]), resume = useRef('playing');
    const m = w.mode,showcase=config.id==='exhibit'
    const take=useRef(0),hold=useRef(false),detail=useRef(new URLSearchParams(location.search).has('detalle')),[loaded,ready]=useState(false),[,bump]=useState(0)
    const [retry,retryLoad]=useState(0)
    const [model,asset]=useState<Awaited<ReturnType<typeof loadAthlete>>>()
    useEffect(()=>{let live=true
        const timer=window.setTimeout(()=>{if(live){live=false;fail('La cancha tardó demasiado en cargar. Revisá tu conexión e intentá de nuevo.')}},25000)
        loadAthlete(quality==='Baja').then(g=>{clearTimeout(timer);if(live)asset(g)}).catch(e=>{clearTimeout(timer);console.error(e);if(live)fail('No se pudo cargar el modelo de jugador.')});return()=>{live=false;clearTimeout(timer)}},[quality,retry])
    function display(i:number){hold.current=false;detail.current=new URLSearchParams(location.search).has('detalle');take.current=i;setup(w,i);change('showcase');bump(n=>n+1)}
    const stickId=useRef<number|null>(null)
    const pressed=useRef(new Map<number,string>())
    const [full,setFull]=useState(!!document.fullscreenElement)
    useEffect(()=>{
        const sync=()=>setFull(!!document.fullscreenElement)
        document.addEventListener('fullscreenchange',sync)
        return ()=>document.removeEventListener('fullscreenchange',sync)
    },[])
    async function fullscreen(){
        try{
            if(document.fullscreenElement)await document.exitFullscreen()
            else await document.documentElement.requestFullscreen()
        }catch{w.msg('Pantalla completa no disponible en este navegador')}
    }
    useEffect(()=>{
        input.clear()
        if(settingsOpen)input.unbind()
        else input.keys=bindings()
        if(!settingsOpen&&model)input.bind()
        return ()=>input.unbind()
    },[input,settingsOpen,model])
    const key=(action:string)=>keyName(input.keys[action])
    function change(s: string) { stickId.current=null;pressed.current.clear();input.clear(); state.current = s; set(s); }
    function pause() { if (state.current === 'playing')
        change('paused');
    else if (state.current === 'paused')
        change('playing'); }
    useEffect(() => {
        if(!model)return
        let view: ReturnType<typeof renderer>;
        try {
            view = renderer(canvas.current!, w, quality,model);ready(true);if(showcase)display(0)
        }
        catch (e) {console.error(e);
            fail('No se pudo abrir WebGL 2. Probá con aceleración gráfica o volvé a la carrera.');
            return;
        }
        let last = performance.now(), remaining = 0, raf = 0, ui = 0, wait = 0, rec = 0, replay = 0, bounce = 0;
        w.event = s => { if (s === 'bounce') {
            if (w.elapsed - bounce < .25)
                return;
            bounce = w.elapsed;
        } if(s==="win")audio.score(w.excitement,w.dunk,w.matchPlay&&w.shot<2);else sound(s); };

        function blur() { if (state.current === 'playing')
            change('paused'); input.clear(); }
        window.addEventListener('blur', blur);
        function loop(now: number) {
            const delta = Math.min(.1, (now - last) / 1000);
            last = now;
            ui += delta;
            input.poll();
            if (input.tap.delete('escape'))
                pause();
            if(state.current==='showcase'){
                if(hold.current){view.draw(w,delta,false,take.current===1);raf=requestAnimationFrame(loop);return}
                if(take.current===2||take.current===3){
                    const dunkTake=take.current===3
                    const stop=Math.min(delta,w.hitStop)
                    w.hitStop-=stop
                    remaining+=(delta-stop)*(dunkTake?1:.8)
                    while(remaining>=STEP/w.playbackRate){
                        remaining-=STEP/w.playbackRate
                        w.tick(input)
                        if(w.hitStop>0)break
                    }
                    if((w.freeze>0&&(!dunkTake||w.freeze<.22))||w.elapsed-wait>3.5){wait=w.elapsed;setup(w,take.current)}
                    if(detail.current&&w.air>=(take.current===3?.369:.316)){hold.current=true;bump(n=>n+1)}
                }else{
                    w.elapsed+=delta;wait=w.elapsed
                    if(take.current!==4)w.sync(w.me)
                    else {w.me.pose=1;w.flash=Math.max(.001,w.flash-delta*.21);w.net=Math.max(0,w.net-delta*.32);w.b.y=Math.max(.13,w.b.y-delta*1.8)}
                }
                view.draw(w,delta,false,take.current===1)
                if(ui>.07){ui=0;redraw(x=>x+1)}
                raf=requestAnimationFrame(loop);return
            }
            if (state.current === 'count') {
                wait += delta;
                number(Math.max(0,3-Math.floor(wait/.8)));
                if (wait >= 3.2) {
                    change('playing');
                }
            }
            if (state.current === 'playing') {
                const pause = document.body.dataset.motion === 'Completa' ? Math.min(w.hitStop,delta) : 0;
                w.hitStop=Math.max(0,w.hitStop-delta);
                audio.tick(delta,w.finale,w.owner>=2,w.owner===0||w.owner===1)
                remaining += delta-pause;
                while (!w.done) {
                    const cost=STEP/w.playbackRate
                    if(remaining<cost)break
                    remaining-=cost
                    w.tick(input);
                    if(w.hitStop>0)break
                    if (++rec % 4 === 0) {
                        frames.current.push(snapshot(w));
                        if (frames.current.length > 105)
                            frames.current.shift();
                    }
                }
                if (w.done) {
                    frames.current.push(snapshot(w));
                    finish(w.result());
                    change('end');
                }
                if (ui > .045) {
                    ui = 0;
                    redraw(x => x + 1);
                }
            }
            if (state.current === 'replay') {
                replay += delta * 22;
                view.draw(frames.current[Math.min(Math.floor(replay), frames.current.length - 1)], delta,true);
                if (replay >= frames.current.length) {
                    replay = 0;
                    change(resume.current);
                }
            }
            else if (state.current === 'playing' || state.current === 'count' || ui > 0.15) {
                view.draw(w, delta);
                if (ui > .15)
                    ui = 0;
            }
            raf = requestAnimationFrame(loop);
        }
        view.draw(w, 1);
        raf = requestAnimationFrame(loop);
        return () => { cancelAnimationFrame(raf); window.removeEventListener('blur', blur); view.dispose(); };
    }, [input, quality, w,model]);
    function release(e:PointerEvent<HTMLButtonElement>){
        const action=pressed.current.get(e.pointerId)
        pressed.current.delete(e.pointerId)
        if(action&&![...pressed.current.values()].includes(action))input.lift(action)
    }
    function touch(action:string,label:string){
        return <button className={'key-'+(action.trim()||'jump')} onPointerDown={e=>{
            e.currentTarget.setPointerCapture(e.pointerId)
            pressed.current.set(e.pointerId,action)
            input.press(action)
        }} onPointerCancel={release} onPointerUp={release} onLostPointerCapture={release}>{label}</button>
    }
    const stick = (e: PointerEvent<HTMLDivElement>) => {
        if (stickId.current!==e.pointerId||!e.currentTarget.hasPointerCapture(e.pointerId))
            return;
        const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width * .37), z = (e.clientY - r.top - r.height / 2) / (r.height * .37), len = Math.max(1, Math.hypot(x, z));
        input.x = x / len;
        input.z = z / len;
        e.currentTarget.style.setProperty('--move',input.x*68+'% '+input.z*68+'%')
    };
    const centerStick=(e:PointerEvent<HTMLDivElement>)=>{
        if(stickId.current!==e.pointerId)return
        stickId.current=null
        input.x=input.z=0
        e.currentTarget.style.removeProperty('--move')
    };
    const won = w.score[0] > w.score[1], ongoing = status === 'playing'||status==='showcase', end = status === 'end', paused = status === 'paused', defending = w.owner >= 2;
    const offense=w.offense
    return <div className="arena">
 <div ref={canvas} className="webgl"/>
 {showcase&&loaded&&<div className="takes">{takes.map((name,i)=><button key={i} className={take.current===i?'active':''} onClick={()=>display(i)}>{name}</button>)}<button onClick={()=>{detail.current=false;hold.current=!hold.current;bump(n=>n+1)}}>{hold.current?'Seguir':'Congelar'}</button><button onClick={quit}>Menú</button></div>}
 <header className="score">
 {([0,1]).map(team=><div key={team} className={'sideScore side'+team}>
 <span><i>{(team?config.foe:config.team).slice(0,2)}</i>{team?config.foe:config.team}</span>
 <b key={w.score[team]}>{w.score[team]}</b>
 {(w.owner>>1)===team&&<em/>}</div>)}
 <time className={w.time<=5?'urgent':''}>{w.time.toFixed(1)}<small>{config.id==='arcade-barrio'?'BARRIO':w.halfCourt?'PRUEBA':m?'RELOJ':'4° CUARTO'}</small></time>
 <div className="ribbon">{m?modes[m]+' · '+w.points+' PTS '+(m===1?w.attempts+'/25':m===2?w.attempts+'/3':m===4?w.attempts+'/5':m===5?w.index+'/5':''):(w.halfCourt?'2 VS 2 · UN ARO / ':'2 VS 2  /  ')+(w.owner<0?'EN JUEGO':(defending?'DEFENDÉ':'ATACÁ →')+'  ·  '+Math.ceil(12-w.possession)+' s')}</div>
 </header>
 {!showcase&&(ongoing||paused||status==='intro')&&<>
 <button className="gameSettings square" aria-label="Ajustes" title="Ajustes" onClick={()=>{if(ongoing)pause();openSettings()}}><Icon name="settings"/></button>
 <button className="gameFull square" title={full?'Volver al navegador':'Pantalla completa'} aria-label={full?'Salir de pantalla completa':'Pantalla completa'} onClick={fullscreen}><Icon name={full?'min':'max'}/></button></>}
 {ongoing && <>
 {!showcase&&<button className="stop square" aria-label="Pausa" onClick={pause}><Icon name="pause"/></button>}
 {[0,1].map(side=><div key={side} className={'rosterHUD squad'+side}>
 {w.players.filter(a=>a.team===side).map(a=><div key={a.i} className={a.i===0&&w.hot?'onfire':''}>
 {a.i===0&&<b className="aimPercent" aria-label={'Precisión '+w.precision+'%'}>{w.precision}%</b>}<span>{a.i?'CPU':'VOS'}</span> {names(config)[a.i]} {a.i===w.owner&&'●'}
 <i style={{width:a.energy+'%'}}/></div>)}
 {side===0&&<section><span>{w.hot?'IMPARABLE '+Math.ceil(w.hot)+' s':'RACHA'}</span><progress max={100} value={w.hot?100:w.heat}/></section>}
 </div>)}
 {w.ttl>0&&<div className="flashCall" key={w.text}>{w.text}</div>}
 {!showcase&&<div className="touch"><div className="stick" onPointerDown={e => { if(stickId.current!==null)return;stickId.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);stick(e); }} onPointerMove={stick} onPointerUp={centerStick} onPointerCancel={centerStick} onLostPointerCapture={centerStick}><i style={{translate:'var(--move, 0 0)'}}/></div>
 <div className="padActions">
 {touch(' ',offense?'Saltar':'Tapar')}
 {m===2?touch('l','Truco'):touch(offense?'k':'mark',offense?'Pase':'Marcar')}
 {touch('shift',input.turbo?'Turbo':'Correr')}
 {touch(offense?'j':'e',offense?'Lanzar':'Quitar')}
 </div></div>}</>}
 {status === 'count' && <div key={count} className={'call tipoff'+(count===0?' blast':'')}><b><svg viewBox="0 0 400 400"><text fill="white" ref={el=>{
  if(!el)return
  const bounds=el.getBBox()
  el.setAttribute('transform','translate('+(200-bounds.x-bounds.width/2)+' '+(200-bounds.y-bounds.height/2)+')')
 }}>{count}</text></svg></b>{Array.from({length:18},(_,i)=><i key={i} style={{rotate:i*20+'deg'}}/>)}</div>}
 {status === 'replay' && <button className="call" onClick={() => change(resume.current)}>Repetición · Saltar</button>}
 {(status === 'intro' || paused || end) && <div className="cover"><section className="panel">
 <small>{config.team} &nbsp; VS &nbsp; {config.foe}</small>
 <h1>{paused ? 'Pausa' : end ? (m && ![3, 7, 10].includes(m) ? 'Fin del desafío' : won ? '¡Ganaste!' : 'Esta vez no se dio') : w.halfCourt?'2 vs 2 · Cancha del barrio':modes[m]}</h1>
 {error ? <><p role="alert">{error}</p><button onClick={()=>{fail('');asset(undefined);ready(false);retryLoad(x=>x+1)}}>Reintentar</button></> : !loaded ? <p role="status">Preparando la cancha y los jugadores…</p> : end ? <><h2>{[1, 2, 4, 5, 6, 8, 9].includes(m) ? w.points + ' PTS' : w.score.join(' – ')}</h2><p>{w.points} {w.points === 1 ? 'punto' : 'puntos'} de desafío · +{Math.min(100, w.points * 3)} fichas</p><p>{w.stats[1]} PTS · {w.stats[2]} REB · {w.stats[3]} AST · {w.stats[4]} ROB · {w.stats[5]} TAP</p></> : <><p>{w.halfCourt?'Los dos equipos atacan el mismo aro. Después de cada canasta, el rival saca desde el fondo.':hints[m]}</p><p className="mobileHelp">Mantené Lanzar y soltá en verde. {w.matchPlay?'Doble toque en Lanzar para fintar al costado y tirar.':''} {m===2?'Tocá Truco para cambiar de volcada.':''} Mantené Correr para acelerar o tocá dos veces y sostené para activar el turbo. Sin pelota, mantené Marcar para correr hacia el rival con pelota. Girá el teléfono para ver más cancha.</p><p className="keyboardHelp">Movete con {['w','a','s','d'].map(key).join(' ')} o las flechas. Para tirar, mantené {key('j')} y soltá en verde. {w.matchPlay?'Doble toque para finta lateral y tiro.':''}</p><p className="keyboardHelp">{key('j')} lanzar / quitar · {key(' ')} saltar / tapar · {key('k')} pasar / marcar</p><p className="keyboardHelp">{key('shift')} correr · doble toque y mantener para turbo · {key('escape')} pausa{m===2?' · '+key('l')+' cambiar truco':''}</p></>}
 <div className="actions">{!error && <button disabled={!loaded} className="primary" onClick={() => end ? quit() : change(paused || document.body.dataset.motion === 'Instantánea' ? 'playing' : 'count')}>{end ? 'Continuar' : paused ? 'Reanudar' : 'A la cancha'}<Icon name="play"/></button>}
 {(end || paused) && frames.current.length > 1 && <button onClick={() => { resume.current = status; change('replay'); }}>Repetición</button>}
 {!end && <button onClick={quit}>Volver</button>}</div>
 </section></div>}
 </div>;
}
