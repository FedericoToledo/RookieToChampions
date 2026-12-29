import {useEffect,useState,useRef,type PointerEvent} from 'react'
import {Ball,Floor,range,Shot,FindPass,Dice,type Challenge} from './board'
import {Duel,Steal,Block} from './duels'
import {hash} from './rules'
import {teams} from '../../data/catalog'
import {sound} from '../../ui/audio'

const arrows=['←','↑','→','↓']
export function Cross({s,k,level,finish}:Challenge){
 const [p,set]=useState(0),[mistakes,miss]=useState(0),start=useRef([0,0])
 const moves=range(6+level).map(i=>Math.floor(hash(s,13+i)*4))
 function input(i:number){
 if(moves[p]!==i){if(mistakes>=Math.floor(k*2))finish(false,'Te leyeron el cambio de mano.');miss(mistakes+1);return}
 sound('bounce');set(p+1);if(p+1===moves.length)finish(true,'¡Dejaste atrás a todos!')
 }
 useEffect(()=>{const press=(e:KeyboardEvent)=>{const i=['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].indexOf(e.key);if(i!==-1){e.preventDefault();input(i)}}
 window.addEventListener('keydown',press);return()=>window.removeEventListener('keydown',press)})
 return <><div className="qmeta">{p} / {moves.length} · Errores {mistakes}</div>
 <div className="drill" onPointerDown={e=>{start.current=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId)}} onPointerUp={e=>{const dx=e.clientX-start.current[0],dy=e.clientY-start.current[1];if(Math.max(Math.abs(dx),Math.abs(dy))>15)input(Math.abs(dx)>Math.abs(dy)?dx<0?0:2:dy<0?1:3)}}>
 <h2>{moves.map((i,j)=><span key={j} style={{color:j===p?'orange':j<p?'#46dba8':'#778395'}}>{arrows[i]}</span>)}</h2>
 <Ball key={p} style={{left:30+p%3*20+'%',top:'65%'}}/></div>
 <div className="qbuttons">{arrows.map((a,i)=><button key={a} onClick={()=>input(i)}>{a}</button>)}</div></>
}
export function Zone({s,k,t,level,finish}:Challenge){
 const [round,set]=useState(0),[hits,add]=useState(0),[start,reset]=useState(0)
 const open=Math.floor(hash(s,round+100)*6),frac=(t-start)/(1700+550*k-105*round-level*85)
 function play(i:number){
 const next=hits+Number(i===open)
 add(next);reset(t);set(round+1);sound(i===open?'win':'bounce')
 if(round===5)finish(next>=4,next+' coberturas correctas')
 }
 useEffect(()=>{if(frac>=1)play(-1)},[frac])
 return <><div className="qmeta">Coberturas {hits}/4 · Ataque {round+1}/6</div><Floor><div className="zones">{range(6).map(i=><button key={i} aria-label={'Sector '+(i+1)} onClick={()=>play(i)}>{i===open?<span style={{translate:'0 '+(60-frac*100)+'%'}}>▲</span>:i+1}</button>)}</div></Floor></>
}
type Pt=[number,number]
const dist=(a:Pt,b:Pt)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function DrawPass({k,t,level,finish}:Challenge){
 const [points,set]=useState<Pt[]>([]),[travel,go]=useState(-1)
 const goal:Pt=[87,48+30*Math.sin(t/830)]
 const enemies=range(3).map((i):Pt=>[27+i*21,50+29*Math.sin(t/(770-62*level)+i*2.1)])
 function pt(e:PointerEvent<SVGSVGElement>):Pt{const r=e.currentTarget.getBoundingClientRect();return [(e.clientX-r.left)*100/r.width,(e.clientY-r.top)*100/r.height]}
 function move(e:PointerEvent<SVGSVGElement>){
 if(travel>=0||!e.currentTarget.hasPointerCapture(e.pointerId)||!points.length)return
 const b=pt(e),a=points.at(-1)!,n=Math.ceil(dist(a,b)/2)
 set([...points,...range(n).map((_,i):Pt=>[a[0]+(b[0]-a[0])*(i+1)/n,a[1]+(b[1]-a[1])*(i+1)/n])])
 }
 const idx=travel<0?0:Math.min(points.length-1,Math.floor((t-travel)/7))
 const b=points[idx]??[9,50]
 const checked=useRef(0)
 useEffect(()=>{
 if(travel<0)return
 for(let j=checked.current;j<=idx;j++)if(enemies.some(a=>dist(a,points[j])<9-k*3)){finish(false,'Te cortaron la línea de pase.');return}
 checked.current=idx+1
 if(idx===points.length-1){const made=dist(goal,b)<9+k*9;finish(made,made?'¡Pase entre tres!':'El pase llegó lejos del receptor.')}
 },[idx,travel])
 return <Floor><svg className="drawpass" viewBox="0 0 100 100" preserveAspectRatio="none" onPointerDown={e=>{if(travel<0&&dist(pt(e),[9,50])<15){set([[9,50]]);e.currentTarget.setPointerCapture(e.pointerId)}}} onPointerMove={move} onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)&&points.length>1)go(t)}}>
 <polyline points={points.join(' ')} stroke="#ffe36e" strokeWidth="1" strokeDasharray="2" fill="none"/>
 {enemies.map(([x,y],i)=><ellipse key={i} cx={x} cy={y} rx={5} ry={8} fill="#ed3945" stroke="#fff"/>)}
 <ellipse cx={goal[0]} cy={goal[1]} rx="5.8" ry="9" fill="#009bff" stroke="#fff"/><ellipse cx={b[0]} cy={b[1]} rx="3.9" ry="6" fill="orange" stroke="#311100"/></svg></Floor>
}
export function Locker({s,k,finish}:Challenge){
 const [open,set]=useState<number[]>([]),[found,save]=useState<number[]>([]),[tries,count]=useState(0)
 const deck=range(8).sort((a,b)=>hash(s,a)-hash(s,b)).map(i=>i%4)
 useEffect(()=>{if(open.length===2){const id=setTimeout(()=>set([]),700);return()=>clearTimeout(id)}},[open])
 const max=7+Math.round(k*6)
 function flip(i:number){
 if(open.length===0)set([i])
 else {count(tries+1)
 if(deck[i]===deck[open[0]]){sound('win');save([...found,...open,i]);set([]);if(found.length===6){finish(true,'¡Vestuario unido!');return}}
 else set([...open,i])
 if(tries+1===max)finish(false,'Se acabaron los intentos.')
 }}
 return <><div className="qmeta">{found.length/2}/4 parejas · {max-tries} intentos</div><div className="locker">{deck.map((j,i)=>{const visible=open.includes(i)||found.includes(i);return <button key={i} disabled={visible||open.length>1} onClick={()=>flip(i)}>{visible?<b style={{background:['#ef7518','#346ccc','#8a60c7','#009277'][j]}}>{[23,8,14,5][j]}</b>:'?'}</button>})}</div></>
}
export function Routes({s,k,t,finish}:Challenge){
 const route=[0,1,4,3,6,7,8,5,2],dirs=[2,3,0,3,2,2,1,1]
 const [rot,set]=useState(()=>dirs.map((d,i)=>(d+1+Math.floor(hash(s,7+i)*3))%4))
 const reached=rot.findIndex((n,i)=>n!==dirs[i]),left=12500+k*7000-t
 useEffect(()=>{if(left<=0)finish(false,'El DT cerró la pizarra.')},[left])
 return <><div className="qmeta">Ruta 1 a 9 · {(left/1000).toFixed(1)} s</div><div className="gridq routes">{range(9).map(j=>{const i=route.indexOf(j);return <button key={j} className={i<reached||reached<0?'right':i===reached?'attack':''} disabled={i===8} onClick={()=>{const next=rot.slice();next[i]=(next[i]+1)%4;set(next);if(next.every((a,b)=>a===dirs[b]))finish(true,'¡La ruta funciona!')}}><small>{i+1}</small>{i===8?'◎':arrows[rot[i]]}</button>})}</div></>
}
export function Jury({s,k,finish}:Challenge){
 const [picked,set]=useState<number[]>([])
 const clips=['Giro y volcada','Triple del empate','Pase picado','La jugada del DT','Rebote en el aire','Tiro sobre la hora']
 const tags=['Aire','Cierre','Equipo','Equipo','Aire','Cierre'],fav=tags[s%6]
 return <><p>El jurado busca <strong>{fav.toLowerCase()}</strong>. Elegí tres clips.</p><div className="clips">{clips.map((name,i)=><button key={i} className={picked.includes(i)?'active':''} onClick={()=>set(picked.includes(i)?picked.filter(j=>j!==i):picked.length<3?[...picked,i]:picked)}><i style={{backgroundPosition:[50,100,50,0,0,0][i]+'% '+[50,100,0,50,100,0][i]+'%'}}/>{name}<small>{tags[i]}</small></button>)}</div>
 <button className="primary" disabled={picked.length!==3} onClick={()=>{const score=48+18*picked.filter(i=>tags[i]===fav).length+Math.round(k*10+hash(s,picked[0])*12);finish(score>=82,'Jurado · '+Math.min(100,score)+'/100')}}>Presentar</button></>
}
export function Tournament(props:Challenge){
 const [round,set]=useState(0),[start,reset]=useState(0),[lost,lose]=useState(false)
 const stages=['Grupo','Octavos','Cuartos','Semi','Final'],games=[Duel,Steal,Shot,Block,Dice]
 const Game=games[Math.min(round,4)],offset=props.s%teams.length
 return <><div className="bracket">{stages.map((name,i)=><div className={i===round?'now':i<round?'pos':''} key={i}>{name}<br/>{teams[(offset+i)%teams.length].name.slice(0,5)}<br/>{i<round?'✓':i===round&&lost?'×':'·'}</div>)}</div>
 <p>{['Evitá el lado cubierto','Tocá la pelota cuando quede en verde','Frená en verde','Saltá con la pelota sobre la cabeza','Buscá full, escalera, póker o generala'][round]}</p>
 {round<5&&<Game {...props} t={props.t-start} key={round} finish={(won,msg)=>{if(!won){lose(true);props.finish(false,msg);return}set(round+1);reset(props.t);if(round===4)props.finish(true,'¡Campeones invictos!')}}/>}</>
}