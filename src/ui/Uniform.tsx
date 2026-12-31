import {Insignia} from './Insignia'
import {Streak} from './Streak'
import {useId,useState} from 'react'
import {teams} from '../data/clubs'
import './clubs.css'

const light=(c:string)=>parseInt(c.slice(1,3),16)*.3+parseInt(c.slice(3,5),16)*.59+parseInt(c.slice(5),16)*.11>156
const shield='M10 10 Q50 1 90 10 L87 53 Q84 77 50 96 Q16 77 13 53Z'
function BadgeArt({id}:{id:number}){
 const t=teams[id],a=t.color,b=t.trim,ink=light(a)?'#151724':'white'
 const clip=useId().replaceAll(':','')
 if(t.l===1&&['LAL','BOS','CHI','NYK','GSW'].includes(t.code))return <Insignia code={t.code}/>
 const round=t.l!==0&&t.source%3!==1
 const boca=t.name==='Boca Juniors',casla=t.name==='San Lorenzo'
 const path=round?'M50 4a46 46 0 1 1 0 92a46 46 0 1 1 0-92':shield
 return <g fontFamily="Impact, sans-serif" textAnchor="middle">
 <defs><clipPath id={clip}><path d={path}/></clipPath></defs>
 <path d={path} fill={a} stroke={b} strokeWidth="7"/>
 <g clipPath={'url(#'+clip+')'}>
 {boca?<>{[17,29,65,76,87].map((y,i)=><text key={y} x="50" y={y+3} fill={b} fontSize="10">{'★'.repeat([7,7,6,4,2][i])}</text>)}<text x="50" y="55" fill={b} fontSize="25" textLength="65" lengthAdjust="spacingAndGlyphs">CABJ</text></>:casla?<><path d="M20 0V100M50 0V100M80 0V100" stroke={b} strokeWidth="15"/><path d="M0 28H100V65H0Z" fill="#fff"/><text x="50" y="56" fontSize="25" fill={a}>CASLA</text></>:<>
 {round?<g stroke={b} strokeWidth="3" fill="none"><circle cx="50" cy="50" r="36"/><path d="M50 14V86M20 25Q58 50 20 75M80 25Q42 50 80 75"/></g>:<path d="M-2 88L95 0M27 110L120 26" stroke={b} strokeWidth="13"/>}
 <g transform="rotate(-7 50 50)"><path d="M0 32H100V67H0Z" fill={a} stroke={b} strokeWidth="2"/>
 <text x="50" y="61" fill={ink} fontSize="28" textLength="66" lengthAdjust="spacingAndGlyphs">{t.code}</text></g>
 </>}
 </g><path d={path} stroke={b} strokeWidth="2" fill="none"/>
 </g>
}
function Mark({id}:{id:number}){
 return <BadgeArt id={id}/>
}
export function Crest({id}:{id:number}){
 return <span className="crest" title={teams[id].name}><svg viewBox="-3 -3 106 106" role="img" aria-label={'Escudo de '+teams[id].name}><Mark id={id}/></svg></span>
}
type Wearer={team:number,last:string,number:number|string}
export function Jersey({p,away=false,grey=false}:{p:Wearer,away?:boolean,grey?:boolean}){
 const t=teams[p.team],boca=!grey&&t.name==='Boca Juniors'
 const white=t.color==='#f6f5f1'?'#36258b':'#f9fafc'
 const color=grey?'#85898e':away?white:t.color,edge=grey?'#383f49':away?t.color:t.trim
 const stripe=!grey&&!away&&['San Lorenzo','Peñarol de Mar del Plata','Instituto de Córdoba','Unión de Santa Fe','Barça','Baskonia','Fenerbahçe','Olympiacos','Botafogo'].includes(t.name)
 const ink=light(color)?light(edge)?'#111925':edge:'#fff'
 const outline=stripe?'#121526':light(color)?'#fff':light(edge)?'#101829':edge
 const word=grey?p.last.toLocaleUpperCase('es'):(t.name==='Golden State Warriors'?'WARRIORS':boca?'BOCA':t.name==='San Lorenzo'?'SAN LORENZO':t.l===1?t.name.split(' ').at(-1)!:t.name.length>14?t.name.split(' ')[0]:t.name).toUpperCase()
 const curve=useId().replaceAll(':','')+'arc'
 const band='M34 1 Q38 15 50 22 Q62 16 66 1 M25 6 C30 25 24 40 14 46 M75 6 C70 25 76 40 86 46'
 return <div className="kit" role="img" aria-label={grey?'Camiseta gris · '+p.last+' '+p.number:'Camiseta '+(away?'visitante':'local')+' de '+t.name+' · '+p.last+' '+p.number}>
 <div className="fabric" style={{backgroundColor:color}}>
 <svg viewBox="0 0 100 125" textAnchor="middle" fontFamily="Impact, sans-serif">
 {stripe&&<path d="M20 0V125M40 0V125M60 0V125M80 0V125" stroke={edge} strokeWidth="10"/>}
 {!grey&&!away&&t.name==='Flamengo'&&<path d="M0 16H100M0 36H100M0 56H100M0 76H100M0 96H100M0 116H100" stroke={edge} strokeWidth="10"/>}
 <path d="M14 42Q29 71 20 124H9ZM86 42Q71 71 80 124H91Z" fill={edge}/>
 <path d="M15 43Q31 72 22 122M85 43Q69 72 78 122" stroke={edge} strokeWidth=".65" fill="none"/>
 <path d="M34 0H66Q62 16 50 22Q38 16 34 0" fill={color}/>
 <path d="M34 0H66Q62 16 50 22Q38 16 34 0" fill="#000" opacity=".25"/>
 <path d={band} stroke={edge} strokeWidth="3" fill="none"/>
 <path d={band} stroke={ink} strokeWidth=".55" fill="none"/>
 {boca&&<path d="M10 36Q50 37 90 36V53Q50 54 10 53Z" fill={edge}/>}
 {!grey&&<svg x="61" y="25" width="9" height="9" viewBox="-3 -3 106 106"><Mark id={p.team}/></svg>}
 <path d="M31 31l3-4h1l-3 4zm2 0 3-4h1l-3 4zm2 0 3-4h1l-3 4z" fill={ink}/>
 <defs><path id={curve} d={boca?'M21 50H79':'M21 51Q50 43 79 51'}/></defs>
 <g fill={ink} paintOrder="stroke" strokeLinejoin="round">
 <text fontStyle={t.name==="Los Angeles Lakers"?"italic":"normal"} fontSize={boca?13:10} stroke={boca?'none':outline} strokeWidth="1.35" fill={boca?color:ink} textLength={Math.min(50,word.length*6.5)} lengthAdjust="spacingAndGlyphs"><textPath href={'#'+curve} startOffset="50%">{word}</textPath></text>
 <text key={p.number} x="50" y="81" fontSize="32" stroke={outline} strokeWidth="2">{p.number}</text>
 {!grey&&<text x="50" y="92" fontSize="6.2" letterSpacing=".45" stroke={outline} strokeWidth=".8" textLength={Math.min(47,p.last.length*3.4)} lengthAdjust="spacingAndGlyphs">{p.last.toLocaleUpperCase('es')}</text>}
 </g>
 <rect x="28" y="111" width="11" height="6" rx=".5" fill="#15191d" stroke="#dadada" strokeWidth=".35"/>
 <text x="33.5" y="115" fontSize="3.4" fill="#efefef">RTC</text>
 </svg></div></div>
}
export function Wardrobe({p}:{p:Wearer}){
 const [away,change]=useState(false)
 return <div className="wardrobe"><Jersey p={p} away={away}/><div className="variants fxTitle"><Streak art={away?'medias':'munequeras'}/>{['Local','Visitante'].map((label,i)=><button type="button" key={label} aria-pressed={away===!!i} onClick={()=>change(!!i)}>{label}</button>)}</div></div>
}