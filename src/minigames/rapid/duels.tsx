import {useState,useEffect,useRef,type PointerEvent} from 'react'
import {Ball,Floor,Meter,range,type Challenge} from './board'
import {hash,wave} from './rules'
import {sound} from '../../ui/audio'

function Rival({x=50,y=0,hand=0,home=false}:{x?:number,y?:number,hand?:number,home?:boolean}){
 return <svg className="rival" style={{left:x+'%',bottom:y+'%'}} viewBox="0 0 120 150">
 <path d="M45 91L24 113L17 145M75 91L96 113L103 145" stroke="#b57150" strokeWidth="13" fill="none"/>
 <path d="M40 69L80 69L100 105L74 109L60 94L46 109L20 105Z" fill={home?"#103e8d":"#a3223a"}/>
 <path d={'M40 39 L24 '+(56-hand*31)+' L9 '+(35-hand*30)+' M80 39 L96 '+(56-hand*31)+' L111 '+(35-hand*30)} fill="none" stroke="#c57956" strokeLinecap="round" strokeWidth="12"/>
 <path d="M35 33L49 29Q60 48 71 29L85 33L77 79L43 79Z" fill={home?"#186bd1":"#cb243d"} stroke="#ffe6b3" strokeWidth="2"/>
 <rect x="47" y="3" width="26" height="29" rx="11" fill="#b9714f"/><path d="M46 16V5Q58 -4 74 4V16L69 9H51Z" fill="#211b1d"/>
 <path d="M51 14L58 16M62 16L69 14M55 23H65" stroke="#241c1d" strokeWidth="2"/>
 <text x="60" y="66" fill="white" fontSize="24" fontFamily="Impact" textAnchor="middle">{home?'23':'11'}</text></svg>
}
export function Duel({s,t,k,finish}:Challenge){
 const block=Math.floor(hash(s,21)*3),hint=t>1200-k*850
 const [lane,go]=useState(-1)
 return <><div className="faceoff"><div className="hoop"/><Rival x={lane>=0?21+block*29:50+(hint?block-1:Math.sin(t/100)*(1-k))*(9+k*9)} hand={block===1&&hint?1:0}/><Ball style={{left:lane<0?'50%':20+lane*30+'%',top:lane<0?'86%':lane===block?'50%':'12%'}}/></div><div className="qbuttons">{['Izquierda','Suspensión','Derecha'].map((x,i)=><button key={x} onClick={()=>{go(i);finish(i!==block,i===block?'¡Tapón del rival!':i===1?'Suspensión limpia.':'¡Bandeja pasada!')}}>{x}</button>)}</div></>
}
export function Rebound({t,k,level,finish}:Challenge){
 const [n,set]=useState(0),[hits,add]=useState(0),[start,reset]=useState(0)
 const time=t-start,span=1560-level*90-n*60,pos=Math.max(0,1-time/span)
 function capture(){const h=hits+Number(Math.abs(pos-.22)<.062+k*.095)
 if(h>hits)sound('win')
 set(n+1);reset(t);add(h)
 if(n===4)finish(h>=3,h+' de 5 rebotes')
 }
 useEffect(()=>{if(time>span+100&&n<5)capture()},[time])
 return <><div className="qmeta">{n}/5 · {hits} capturas</div><div className="rings"><i/><i style={{width:40+pos*170,borderColor:Math.abs(pos-.22)<.062+k*.095?'#5bf684':'orange'}}/><div className="hoop"/><Ball style={{top:51-Math.abs(Math.sin(time/230))*14+'%'}}/></div><button className="primary" onClick={capture}>Capturar</button></>
}
export function Buzzer({t,level,k,finish}:Challenge){
 const [aim,set]=useState([43,70]),[shot,fire]=useState(-1)
 const hoop=52+28*Math.sin(t/(970-level*95))
 const u=shot<0?0:Math.min(1,(t-shot)/820*.81,(t-shot)/1680+.42)
 const point=(f:number)=>[14+aim[0]*f,85-aim[1]*f+f*f*42]
 const [x,y]=point(u)
 useEffect(()=>{if(shot>=0&&(y>=38&&u>.78||u>=1)){const made=Math.abs(x-hoop)<6+7*k&&Math.abs(y-41)<11+k*6;finish(made,made?'¡De tres sobre la chicharra!':'La pelota quedó afuera.')}},[u])
 function move(e:PointerEvent<HTMLDivElement>){
 const r=e.currentTarget.getBoundingClientRect()
 set([Math.max(8,100*(e.clientX-r.left)/r.width-14),Math.min(108,Math.max(22,(85-100*(e.clientY-r.top)/r.height)*1.36))])
 }
 return <><div className="launch" onPointerDown={e=>{if(shot<0){e.currentTarget.setPointerCapture(e.pointerId);move(e)}}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)&&shot<0)move(e)}} onPointerUp={()=>{if(shot<0)fire(t)}}>
 <div className="hoop" style={{left:hoop+'%',top:'41%',translate:'-50%'}}/>
 {range(16).map(i=>{const pt=point(i/16);return <i key={i} style={{left:pt[0]+'%',top:pt[1]+'%'}}/>})}
 <Ball style={{left:x+'%',top:y+'%'}}/></div><small>Potencia {Math.round(aim[1])} · Ángulo {Math.round(Math.atan2(aim[1],aim[0])*57.3)}°</small></>
}
export function Steal({t,k,level,finish}:Challenge){
 const cycle=t/(415-30*level),v=Math.sin(cycle),open=Math.abs(v)>.95-k*.14
 return <><div className="faceoff"><Rival/><button aria-label="Robar" className={'steal '+(open?'safe':'')} style={{left:50+32*v+'%',top:84-36*Math.abs(v)+'%'}} onClick={()=>finish(open,open?(v>.9?'¡Robo y contraataque!':'¡Robo limpio!'):Math.abs(v)<.55?'El rival te pasó.':'Llegaste antes. Falta personal.')}><Ball/></button></div><small>Esperá la luz verde</small></>
}
export function Free({t,k,level,finish}:Challenge){
 const [phase,set]=useState(0),[fine,lock]=useState(0),[hits,add]=useState(0)
 const n=Math.floor(phase/2),x=wave(t,960-n*72-level*40+(phase%2)*133)*100,w=10+k*14-n
 function shoot(){
 if(phase%2===0)lock(x)
 else {const h=hits+Number(Math.abs(fine-50)<=w&&Math.abs(x-50)<=w);add(h);if(h>hits)sound('win');if(phase===9)finish(h>=3,h+' de 5 desde la línea')}
 set(phase+1)
 }
 return <><div className="qmeta">Libres {Math.min(5,n+1)}/5 · {hits} adentro</div><div className="shot-art" style={{translate:Math.sin(t/56)*n*(1-k)*5+'px'}}><div className="hoop" style={{right:'44%'}}/><Ball key={n} style={{left:(phase%2?fine:x)+'%',top:'84%'}}/><div className="vertical"><Meter x={phase%2?x:0} w={w}/></div></div><Meter x={phase%2?fine:x} w={w}/><button className="primary" onClick={shoot}>{phase%2?'Fijar potencia':'Fijar dirección'}</button></>
}
export function Block({s,t,k,level,finish}:Challenge){
 const start=1150+hash(s,1)*1570
 const u=(t-start)/(650-level*55),up= u<0?.38*Math.max(0,Math.sin(Math.PI*Math.min(t/770,1))):Math.max(0,Math.sin(Math.min(1,u)*Math.PI))
 useEffect(()=>{if(u>1.03)finish(false,'El tiro ya salió.')},[u])
 return <><div className="faceoff"><Rival y={up*14} hand={up}/><Ball style={{left:'50%',top:Math.max(5,46-up*41)+'%'}}/></div><button className="primary" onClick={()=>finish(Math.abs(u-.54)<.09+.19*k,u<.45-.19*k?'Compraste el amague.':u>.63+.19*k?'Llegaste tarde.':'¡Tapón perfecto!')}>¡Saltar!</button></>
}
export function Paint({t,k,level,finish}:Challenge){
 const down=useRef(false),x=useRef(50),last=useRef(0),held=useRef(0)
 const center=50+25*Math.sin(t/(950-level*70)),w=11+10*k
 useEffect(()=>{const dt=Math.min(80,t-last.current);last.current=t
 x.current=Math.max(1,Math.min(99,x.current+dt*(down.current?.061:-.046)))
 if(Math.abs(x.current-center)<w)held.current+=dt
 if(held.current>=3000)finish(true,'¡Ganaste la posición!')},[t])
 return <><div className="qmeta">Posición · {(held.current/1000).toFixed(1)} / 3 s</div>
 <div className="postup"><Rival home x={28+x.current*.27}/><Rival x={50+x.current*.27}/><Ball style={{top:'32%',left:18+x.current*.27+'%'}}/></div><div className="push"><span style={{width:x.current+'%'}}/><i style={{left:center-w+'%',width:w*2+'%'}}/><b style={{left:x.current+'%'}}>◆</b></div>
 <button className="primary" style={{touchAction:'none'}} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);down.current=true}} onLostPointerCapture={()=>down.current=false}>Empujar</button></>
}