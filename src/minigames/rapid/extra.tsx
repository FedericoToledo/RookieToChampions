import {useEffect,useState} from 'react'
import {Ball,range,type Challenge} from './board'
import {hash,wave} from './rules'
import './extra.css'

function shuffled(s:number,n:number){
 return range(n).sort((a,b)=>hash(s,a)-hash(s,b))
}

export function Slalom({s,t,k,level,finish}:Challenge){
 const [lane,move]=useState(1)
 const [row,advance]=useState(0)
 const period=1550+300*k-120*level
 const phase=(t-650)/period-row
 const safe=Math.floor(hash(s,row)*3)
 useEffect(()=>{
  if(phase<1)return
  if(lane!==safe)finish(false,'Tocaste un cono.')
  else if(row===4)finish(true,'¡Cinco filas limpias!')
  else advance(row+1)
 },[phase,lane,safe,row,finish])
 return <><div className="extraLabel">Fila {Math.min(row+1,5)} / 5</div>
 <div className="lanes">{range(3).map(i=><button key={i} aria-label={['Izquierda','Centro','Derecha'][i]} aria-pressed={i===lane} onClick={()=>move(i)}>
 {safe!==i&&<i style={{top:Math.max(0,phase)*76+'%'}}/>}{i===lane&&<Ball/>}
 </button>)}</div></>
}

export function Payroll({s,finish}:Challenge){
 const prices=shuffled(s,8).map(i=>9+i*2)
 const target=shuffled(s+1009,8).slice(0,5).reduce((a,i)=>a+prices[i],0)
 const [chosen,pick]=useState<number[]>([])
 const sum=chosen.reduce((a,i)=>a+prices[i],0)
 function toggle(i:number){
  const next=chosen.includes(i)?chosen.filter(j=>j!==i):[...chosen,i]
  if(next.length>5)return
  pick(next)
  if(next.length===5&&next.reduce((a,j)=>a+prices[j],0)===target)finish(true,'¡Plantel completo y cuentas en orden!')
 }
 return <><div className="extraLabel">{chosen.length} / 5 jugadores · $ {sum} de {target}</div>
 <div className="extraGrid fourCols">{prices.map((v,i)=><button key={i} aria-pressed={chosen.includes(i)} onClick={()=>toggle(i)}>$ {v}</button>)}</div></>
}

export function BlindClock({k,t,level,finish}:Challenge){
 const [start,begin]=useState<number>()
 const tolerance=Math.round(420+k*350-level*40)
 const elapsed=start===undefined?0:t-start
 function stop(){
  const diff=Math.abs(elapsed-5000)
  finish(diff<=tolerance,'Frenaste en '+(elapsed/1000).toFixed(2)+' s.')
 }
 return <><div className="extraLabel">Margen ±{(tolerance/1000).toFixed(2)} s</div>
 <div className={start===undefined?"clockDigits":"clockDigits clockRunning"}>{elapsed>1000?'–.––':(elapsed/1000).toFixed(2)}</div>
 <button className="primary" onClick={()=>start===undefined?begin(t):stop()}>{start===undefined?'Iniciar':'Frenar'}</button></>
}

export function Numbers({s,level,finish}:Challenge){
 const [next,advance]=useState(0),[miss,penalty]=useState(0)
 const n=level>1?12:9
 const nums=shuffled(s,50).slice(0,n)
 const order=[...nums].sort((a,b)=>a-b)
 function hit(v:number){
  if(v!==order[next]){
   if(miss)finish(false,'El próximo era el '+order[next]+'.')
   else penalty(1)
  }else if(next===n-1)finish(true,'¡Todos en orden!')
  else advance(next+1)
 }
 return <><div className="extraLabel">{next} / {n} · Errores {miss} / 2</div>
 <div className="extraGrid">{nums.map(v=><button className="bib" key={v} disabled={v<order[next]} onClick={()=>hit(v)}>{v}</button>)}</div></>
}

function switchAt(i:number){
 return range(9).reduce((mask,j)=>Math.abs(i%3-j%3)+Math.abs(Math.floor(i/3)-Math.floor(j/3))<=1?mask|(1<<j):mask,0)
}
export function Lights({s,level,finish}:Challenge){
 const all=511
 // Start from a solved board and undo a few valid moves.
 const [mask,set]=useState(()=>shuffled(s,9).slice(0,2+Math.floor(level/2)).reduce((m,i)=>m^switchAt(i),all))
 return <div className="extraGrid lights">{range(9).map(i=><button key={i} aria-pressed={!!(mask&(1<<i))} aria-label={'Luz '+(i+1)} onClick={()=>{
  const next=mask^switchAt(i)
  set(next)
  if(next===all)finish(true,'¡Estadio encendido!')
 }}>✦</button>)}</div>
}

export function LeadPass({t,s,k,level,finish}:Challenge){
 const [start,pass]=useState<number>(),[tries,setTries]=useState(0),[hits,setHits]=useState(0)
 const x=(ms:number)=>10+80*wave(ms+s%1000,1750-120*level)
 const elapsed=start===undefined?0:t-start
 useEffect(()=>{
  if(start===undefined||elapsed<500)return
  const count=hits+Number(Math.abs(x(start+500)-50)<10+k*10)
  setHits(count);setTries(tries+1);pass(undefined)
  if(count===2||tries+1-count===2)finish(count===2,count===2?'¡Dos asistencias!':'El pase se fue largo.')
 },[t,start])
 return <><div className="extraLabel">{hits} aciertos · {tries} / 3 pases</div>
 <div className="passLane"><b style={{left:x(t)+'%'}}>11</b><Ball style={{left:'50%',top:85-Math.min(1,elapsed/500)*67+'%'}}/></div>
 <button className="primary" disabled={start!==undefined} onClick={()=>pass(t)}>Pasar</button></>
}

export function Tipoff({t,k,s,level,finish}:Challenge){
 const release=2200+hash(s,81)*3000
 const late=t-release>690+250*k-55*level
 useEffect(()=>{if(late)finish(false,'El rival llegó antes.')},[late])
 return <button className="jumpBall" data-go={t>=release} onClick={()=>finish(t>=release&&!late,t<release?'Te adelantaste al árbitro.':late?'Llegaste tarde.':'¡Primera posesión!')}>
 <Ball/>{t>=release?'¡SALTÁ!':'Esperá…'}</button>
}

const plays=[
 ['Triple desde la esquina','Puntear'],
 ['Pase cruzado','Interceptar'],
 ['Bandeja al aro','Tapar']
]
export function ReadDefense({s,finish}:Challenge){
 const [round,advance]=useState(0),[wins,set]=useState(0),[last,feedback]=useState('')
 const play=shuffled(s+Math.floor(round/3)*93,3)[round%3]
 function choose(i:number){
  const score=wins+Number(i===play)
  if(score===3||round+1-score===2)return finish(score===3,score===3?'¡Defensa cerrada!':'La respuesta era '+plays[play][1]+'.')
  feedback(i===play?'¡Bien!':'Era '+plays[play][1])
  set(score);advance(round+1)
 }
 return <><div className="extraLabel">{last&&last+' · '}{wins} / 3 aciertos</div><h3>{plays[play][0]}</h3>
 <div className="extraGrid defensePick">{plays.map((p,i)=><button key={i} onClick={()=>choose(i)}>{p[1]}</button>)}</div></>
}

const nodes=[[50,14],[84,45],[72,85],[28,85],[16,45]]
const links=[[0,1],[1,2],[2,3],[3,4],[4,0],[0,2],[2,4]]
export function PassingLoop({s,finish}:Challenge){
 const [path,set]=useState([s%2?0:4])
 const last=path.at(-1)!
 function used(a:number,b:number){return path.some((v,i)=>i>0&&((v===a&&path[i-1]===b)||(v===b&&path[i-1]===a)))}
 function can(i:number){return i!==last&&!used(i,last)&&links.some(pair=>pair.includes(i)&&pair.includes(last))}
 return <><div className="extraLabel">{path.length-1} / {links.length} pases</div>
 <div className="passDiagram"><svg viewBox="0 0 100 100" aria-hidden>{links.map(([a,b])=><line key={a+'-'+b} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} stroke={used(a,b)?'#445364':'#ffc274'} strokeWidth="1.2"/>)}</svg>
 {nodes.map(([x,y],i)=><button key={i} disabled={!can(i)} aria-pressed={i===last} style={{left:x+'%',top:y+'%'}} onClick={()=>{
  set([...path,i])
  if(path.length===links.length)finish(true,'¡La pelota pasó por todas las líneas!')
 }}>{i+1}</button>)}</div>
 <button disabled={path.length<2} onClick={()=>set(path.slice(0,-1))}>Deshacer pase</button></>
}

export function Layups({level,s,finish}:Challenge){
 const [step,set]=useState(0)
 const goal=10+level*2
 const side=(s+step)%2
 return <><div className="extraLabel">Peldaño {step} / {goal}</div>
 <div className="ladder">{range(goal).map(i=><i key={i} className={i<step?'filled':''}/>)}</div>
 <div className="hands">{['Izquierda','Derecha'].map((name,i)=><button key={i} aria-pressed={i===side} onClick={()=>{
  const next=Math.max(0,step+(i===side?1:-1))
  set(next)
  if(next===goal)finish(true,'¡Bandejas con las dos manos!')
 }}>{name}</button>)}</div></>
}
