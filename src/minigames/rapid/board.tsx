import {useState,useEffect,useRef,type ReactNode} from 'react'
import {sound} from '../../ui/audio'
import {combination,defense,drop,hash,line,pegs,sequence,wave} from './rules'
export interface Challenge {s:number;level:number;k:number;t:number;finish:(won:boolean,msg:string)=>void}
export const range=(n:number)=>sequence(n,i=>i)
export function Ball({style={}}:{style?:React.CSSProperties}){return <span className="orb" style={style}/>}
export function Meter({x,w}:{x:number,w:number}){return <div className="meter" style={{'--width':w+'%'} as React.CSSProperties}><b style={{left:x+'%'}}/></div>}
export function Floor({children}:{children:ReactNode}){return <div className="floor"><i className="paint"/>{children}</div>}
export function Shot({s,k,t,level,finish}:Challenge){
 const w=6+k*10-level, x=100*(1-wave(t,1080-level*80))
 function fire(){
 const d=Math.abs(x-50),made=d<=w||d<w+11&&hash(s,1)<k
 finish(made,d<2.7?'¡Perfecto! Ni tocó el aro.':made?'¡Adentro!':'Pegó en el hierro.')
 }
 return <><div className="shot-art"><div className="hoop"/><Ball/></div><Meter x={x} w={w}/><button className="primary" onClick={fire}>Lanzar</button></>
}
export function Tactics({s,k,t,level,finish}:Challenge){
 const [start,replay]=useState(0),[p,set]=useState(0)
 const n=4+Math.floor(level/2),ms=520+260*k
 const moves=range(16).sort((a,b)=>hash(s,a)-hash(s,b)).slice(0,n)
 const i=Math.floor((t-start)/ms),show=i<n
 const points=moves.slice(0,show?i+1:p).map(m=>(m%4*25+12.5)+','+(Math.floor(m/4)*25+12.5)).join(' ')
 return <><div className="qmeta">{show?'Memorizá':'Tu turno'} · {p} / {n}<button disabled={!!start||show} onClick={()=>{replay(t);set(0)}}>Repetir × {start?0:1}</button></div>
 <div className="gridq tactics4"><svg viewBox="0 0 100 100"><defs><marker id="arr" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto"><path d="M0,0 L4,2 L0,4" fill="white"/></marker></defs><polyline markerMid="url(#arr)" points={points} fill="none" stroke="white" strokeDasharray="2 1"/></svg>{range(16).map(j=><button aria-label={'Casilla '+(j+1)} disabled={show} key={j} className={show&&j===moves[i]?'lit':moves.slice(0,p).includes(j)?'right':''} onClick={()=>{if(j!==moves[p])finish(false,'Se cortó la jugada.');else if(p+1===n)finish(true,'¡Sistema completo!');else set(p+1)}}>{show&&j===moves[i]?'●':moves.slice(0,p).includes(j)?'✓':j+1}</button>)}</div></>
}
const spots=[[13,23],[33,65],[50,30],[68,71],[87,18]]
export function FindPass({s,t,k,level,finish}:Challenge){
 const [p,set]=useState(0),[start,reset]=useState(0),[lives,use]=useState(2),[last,from]=useState([50,92])
 const n=5+Math.min(3,level),ms=2600+1000*k-level*220
 const options=range(5).filter(i=>spots[i]!==last)
 const free=options[Math.floor(hash(s,p+3*lives)*options.length)]
 function pass(i:number){
 reset(t)
 if(i===free){sound('pick');from(spots[i]);set(p+1);if(p+1===n)finish(true,'¡Asistencia al corte!')}
 else if(lives<2)finish(false,'Pase interceptado.');else {sound('bounce');use(lives-1)}
 }
 useEffect(()=>{if(t-start>ms)pass(-1)},[t])
 return <><div className="qmeta">{p}/{n} pases · {lives} vidas <progress max={ms} value={Math.max(0,ms-t+start)}/></div><Floor>
 {spots.map(([x,y],i)=><button aria-label={'Compañero '+(i+1)} key={i} style={{left:x+'%',top:y+'%'}} onClick={()=>pass(i)} className={'pawn'+(spots[i]===last?' carrier':'')}>{i+1}</button>)}
 {spots.filter((_,i)=>i!==free).map(([x,y],i)=><i key={i} className="marker" style={{left:(x+Math.sin(t/280+i)*4)+'%',top:y+12+'%'}}>×</i>)}
 <Ball style={{left:last[0]+'%',top:last[1]+'%'}}/></Floor></>
}
export function Dice({s,k,finish}:Challenge){
 const [turn,set]=useState(0),[held,hold]=useState<number[]>([]),[dice,roll]=useState([1,2,3,4,5])
 const combo=turn?combination(dice):''
 function toss(){
 const next=dice.map((d,i)=>held.includes(i)?d:1+Math.floor(hash(s+turn*5000,i+14)*6))
 if(turn&&held.length&&hash(s,turn+440)<k*.28){const idx=next.findIndex((_,i)=>!held.includes(i));if(idx>=0)next[idx]=dice[held[0]]}
 set(turn+1);roll(next)
 sound('bounce');const result=combination(next)
 if(turn===2||result==='¡Generala!')finish(!!result,result||'Sin combinación. Se enfría el equipo.')
 }
 return <><div className="qmeta">Tirada {turn}/3 · {combo||'Guardá tocando'}</div><div className="dicebox">{dice.map((d,i)=><button key={held.includes(i)?'h'+i:turn+'d'+i} disabled={!turn} className={held.includes(i)?'kept':''} onClick={()=>hold(held.includes(i)?held.filter(j=>i!==j):[...held,i])}>{turn?'⚀⚁⚂⚃⚄⚅'[d-1]:'?'}</button>)}</div><button className="primary" disabled={held.length===5} onClick={toss}>Tirar dados</button>{combo&&<button onClick={()=>finish(true,combo)}>Plantarse</button>}</>
}
export function Four({s,k,level,finish}:Challenge){
 const [b,set]=useState(range(25).map(()=>0))
 const won=line(b,1),lost=line(b,2)
 function put(i:number){
 const arr=b.slice();arr[i]=1
 if(line(arr,1).length)finish(true,'¡Cuatro pases y doble!')
 else if(arr.every(Boolean))finish(false,'Se cerró la defensa.')
 else {arr[defense(arr,hash(s,b.filter(Boolean).length)<.58+.09*level-.36*k)]=2;if(line(arr,2).length)finish(false,'La defensa armó la línea.')}
 set(arr)
 }
 const run=won.length?won:lost
 return <div className="gridq four">{!!run.length&&<svg viewBox="0 0 100 100"><polyline points={run.map(i=>(i%5*20+10)+','+(Math.floor(i/5)*20+10)).join(' ')} stroke={won.length?'#ffab26':'#ff5854'} strokeWidth="1.8" fill="none" /><circle r="3.4" fill="orange" stroke="#391510" strokeWidth=".65"><animateMotion dur=".52s" fill="freeze" path={'M'+run.map(i=>(i%5*20+10)+','+(Math.floor(i/5)*20+10)).join(' L')+' Q80 0,50 5'}/></circle></svg>}{b.map((v,i)=><button aria-label={'Posición '+(i+1)} key={i} disabled={!!v} className={won.includes(i)||lost.includes(i)?'lit':v===2?'red':v?'attack':''} onClick={()=>put(i)}>{['','●','×'][v]}</button>)}</div>
}
export function Pachinko({s,t,k,finish}:Challenge){
 const [start,set]=useState(-1),[col,select]=useState(2)
 const path=useRef<number[][]>([]),played=useRef(0)
 const idx=Math.min(Math.floor((t-start)*.12),path.current.length-1)
 const [x,y,hit]=path.current[idx]??[25+col*50,8,0]
 const labels=['Pérdida','Falta','Doble','Triple','2 + 1','Decisiva']
 useEffect(()=>{
 if(start<0)return
 if(path.current.slice(played.current,idx+1).some(p=>p[2]))sound('bounce')
 played.current=idx+1
 if(idx===path.current.length-1){const n=Math.floor(x/50);finish(n>=2||n===1&&hash(s,7)<k,labels[n]+(n===1?' · Libres según técnica':''))}
 },[idx])
 return <div className="plinko"><div>{range(6).map(i=><button key={i} className={col===i?'active':''} disabled={start>=0} onClick={()=>select(i)}>{i+1}</button>)}</div>
 <svg viewBox="0 0 300 260">{pegs.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r="3.3" fill={Math.hypot(x-p.x,y-p.y)<19?'orange':'#9ab0c4'}/>)}{labels.map((l,i)=><g key={i}><rect x={50*i+1} y="235" width="48" height="24" rx="3" fill={['#af3846','#b78b29','#267654','#0f865b','#168e70','#9b49d6'][i]}/><text x={i*50+25} y="250" fontSize="9" textAnchor="middle" fill="white">{l}</text></g>)}<circle cx={x} cy={y} r={hit?9:6} fill="#ff7016" stroke="#fff"/></svg>
 <button className="primary" disabled={start>=0} onClick={()=>{path.current=drop(s,col);played.current=0;set(t)}}>Soltar</button></div>
}