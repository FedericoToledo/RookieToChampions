import {Login,request,libraryOf,portable,type Account,type Session} from './ui/Login'
import {Ranking} from './ui/Ranking'
import {initialTier,profiles,tier} from './engine/graphics'
import {KeySettings} from './ui/KeySettings'
import {Clubs,ClubPicker} from './ui/Clubs'
import {Crest} from './ui/Uniform'
import {exhibitConfig} from './engine/showcase'
import Quick,{games2d} from './ui/Quick'
import {createRoot} from 'react-dom/client'
import {Component,type ReactNode,lazy,Suspense,useState,useEffect,useRef} from 'react'
import {Icon,Modal,Embers,type IconName} from './ui/common'
import {Ball} from './ui/Ball'
import {sound} from './ui/audio'
import {advance,create,legacyName} from './core/career'
import {save,slots,exportSave,readSave} from './core/save'
import {defaultProfile,type Career,type Profile,type MatchConfig,type MatchResult} from './core/model'
import {modes,hints,teams} from './data/catalog'
import Create,{looks} from './ui/Create'
import Hub from './ui/Career'
import './ui/style.css'
import './ui/motion.css'
import {Streak,menuArt} from './ui/Streak'
const Match=lazy(()=>import('./engine/Match'))
const entries:[IconName,string][]=[['book','Modo historia'],['user','Jugador'],['coach','Entrenador'],['manager','Manager general'],['pad','Partido arcade'],['day','Desafío diario'],['trophy','Salón de la fama'],['shop','Tienda de personalización']]
const day=()=>new Date().toLocaleDateString('sv-SE')
const daily=()=>Number(day().replaceAll('-',''))%10+1
const keyId=()=>crypto.randomUUID()
let pendingPlay=Promise.resolve()
function Activity(){
 const [stats,setStats]=useState({plays:347,registered:112})
 useEffect(()=>{
  if(portable||location.protocol!=='https:')return
  let active=true
  pendingPlay.then(()=>request<typeof stats>('stats')).then(data=>{if(active)setStats(data)}).catch(()=>{})
  return ()=>{active=false}
 },[])
 return <span className="activity" title="Base inicial de 347 partidas y 112 registrados más la actividad real">{stats.plays} veces jugadas · {stats.registered} registrados*</span>
}
function Menu({choose,list}:{list:Career[],choose:(i:number)=>void}){
 const [selected,set]=useState(0),[now,clock]=useState(new Date())
 useEffect(()=>{const id=setInterval(()=>clock(new Date()),1000);return()=>clearInterval(id)},[])
 useEffect(()=>{function handle(e:KeyboardEvent){
 if(document.querySelector('[role=dialog]')||e.target instanceof HTMLButtonElement&&e.key==='Enter')return
 if(['ArrowUp','ArrowDown','Enter'].includes(e.key)){e.preventDefault();if(e.key==='Enter')choose(selected);else {set((selected+(e.key==='ArrowDown'?1:7))%8);sound()}}
 }window.addEventListener('keydown',handle);return()=>window.removeEventListener('keydown',handle)},[selected,choose])
 const time=[23-now.getHours(),59-now.getMinutes(),59-now.getSeconds()].map(n=>String(n).padStart(2,'0')).join(':')
 return <main className="home">
 <div className="keyart"/><Embers/>
 <section className="menu"><h1 className="logo" aria-label="Rookie To Champion"><span>ROOKIE</span><span><i>TO</i>CHAMPION</span></h1>
 <p className="motto">Demuestra que eres el IDOLO!</p>
 <nav aria-label="Modos de juego">{entries.map(([icon,label],i)=><div className="entry" style={{animationDelay:60+i*32+'ms'}} key={i}>
 <button className={i===selected?'selected':''} onMouseEnter={()=>set(i)} onFocus={()=>set(i)} onClick={()=>choose(i)}>{i===selected?<Streak art={menuArt[i]}/>:<Icon name={icon} size={24}/>}<span>{label}</span>{icon==='day'&&<time><Icon name="clock" size={14}/>{time}</time>}{i===selected&&<Icon name="next" size={25}/>}</button></div>)}</nav></section>
 <Ranking list={list} now={now}/>
 <footer className="homefoot"><div><kbd>↑</kbd><kbd>↓</kbd> Navegar <kbd>Enter</kbd> Seleccionar</div><div className="version"><Activity/><b>Demo · V. 0.3.0</b><span className="notice">Fun game sin derechos reservados ni fines comerciales.</span></div></footer>
 </main>
}
function App(){
 const [coachName,setCoachName]=useState('')
 const [club,chooseClub]=useState(0)
 const [drill,setDrill]=useState(-1)
 const [demo]=useState(()=>create(defaultProfile,'libre',55310))
 const [page,view]=useState('home'),[dialog,show]=useState(''),[career,setCareer]=useState<Career>(),[list,load]=useState<Career[]>([])
 const [match,start]=useState<MatchConfig|undefined>(location.pathname==='/dev/graphics-showcase'||location.hash==='#cancha'?exhibitConfig:undefined),[error,warn]=useState(''),[motion,motionSet]=useState(localStorage.motion||'Completa'),[quality,setQuality]=useState(initialTier),[difficulty,level]=useState(+(localStorage.diff||1)),[audio,toggle]=useState(localStorage.sound!=='off'),[full,expand]=useState(!!document.fullscreenElement),[coins,cash]=useState(+(localStorage.coins||0)),[shoes,wear]=useState(+(localStorage.shoes||0))
 const input=useRef<HTMLInputElement>(null)
 const [account,identify]=useState<Account>(),[google,client]=useState(''),[checking,check]=useState(!portable),[pending,queueSize]=useState(0)
 const versions=useRef(new Map<string,string>()),queue=useRef(Promise.resolve())
 const restore=(rows:Career[])=>{
  load(rows)
  const previous=rows.find(c=>c.id===sessionStorage.activeCareer)
  if(previous)open(previous)
 }
 function connected(session:Session,initial=false){
  const library=libraryOf(session)
  versions.current=library.versions
  identify(session.user);client(session.google)
  if(initial)restore(library.rows)
  else{
   sessionStorage.removeItem('activeCareer')
   load(library.rows)
   show(page==='home'?'Mi cuenta':'')
  }
 }
 async function logout(){
  try{
   await queue.current
   await request('logout')
   identify(undefined);load([]);versions.current.clear();home()
   load(await slots())
  }catch{warn('No se pudo completar el cierre de sesión. Volvé a intentar.')}
 }
 function sync(c:Career,owner:Account){
  queueSize(n=>n+1)
  queue.current=queue.current.then(async()=>{
   const previous=versions.current.get(c.id)??null
   const operation=keyId()
   for(let attempt=0;attempt<4;attempt++){
    try{
     const saved=await request<{version:string}>('save',{account:owner.id,career:c,previous,operation})
     versions.current.set(c.id,saved.version)
     return
    }catch(e){
     if(attempt===3||(e instanceof Error&&e.name==='Rejected'))throw e
     await new Promise(resolve=>setTimeout(resolve,500*2**attempt))
    }
   }
  }).catch(e=>warn((e instanceof Error?e.message:'No se pudo guardar.')+' Exportá tu partida como respaldo.')).finally(()=>queueSize(n=>n-1))
 }
 useEffect(()=>{
  if(!pending)return
  const wait=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true}
  window.addEventListener('beforeunload',wait)
  return ()=>window.removeEventListener('beforeunload',wait)
 },[pending])
 async function reload(){
  try{
   if(!portable){
    const s=await request('session').catch(()=>null)
    if(s?.user){connected(s,true);return}
    client(s?.google||'')
   }
   restore(await slots())
  }catch{warn('No se pudieron cargar las partidas. Volvé a intentar.')}
  finally{check(false)}
 }
 useEffect(()=>{void reload();const handle=()=>expand(!!document.fullscreenElement);document.addEventListener('fullscreenchange',handle);return()=>document.removeEventListener('fullscreenchange',handle)},[])
 useEffect(()=>{document.body.dataset.motion=motion;localStorage.motion=motion;localStorage.quality=quality;localStorage.diff=difficulty},[motion,quality,difficulty])
 useEffect(()=>{if(!document.querySelector('.rapid'))window.scrollTo(0,0)},[page,career?.step])
 function update(c:Career){
 setCareer(c);sessionStorage.activeCareer=c.id
 load(prev=>[c,...prev.filter(s=>s.id!==c.id)])
 if(account)sync(c,account)
 else save(c).catch(()=>warn('Falló el guardado. Exportá la partida antes de salir.'))
 }
 const open=(c:Career)=>{setCareer(c);sessionStorage.activeCareer=c.id;view('hub');show('')}
 function make(p:Profile,mode:Career['mode']){const c=create(p,keyId(),Math.floor(Math.random()*4294967296),mode);update(c);open(c)}
 function choose(i:number){
 sound()
 const [icon,label]=entries[i]
 if(icon==='book'||icon==='user'){
  const next=icon==='book'?'story':'player'
  if(list.some(c=>c.mode===(icon==='book'?'Historia':'Jugador')))show(next)
  else view(next)
 }else show(label)
 }
 function play(cfg:MatchConfig){
  start(cfg)
  if(!portable&&location.protocol==='https:'){
   pendingPlay=request('play',{operation:crypto.randomUUID()}).then(()=>{}).catch(()=>{})
  }
 }
 function arcade(i:number,barrio=false){
 const isDay=dialog==='Desafío diario'
 const cfg:MatchConfig={id:isDay?day():keyId(),mode:i,team:teams[0].name,foe:teams[1].name,profile:{...defaultProfile,shoes},attrs:Array(30).fill(82),level:82,difficulty:isDay?1:difficulty,score:i===7?[98,99]:[0,0],seconds:[60,75,45,95,30,45,35,5,30,30,90][i],seed:isDay?Number(day().replaceAll('-','')):Date.now()>>>0,archetype:1}
 if(barrio)Object.assign(cfg,{id:'arcade-barrio',team:'Grises',foe:'Colorados',seconds:75})
 play(cfg);show('')
 }
 function finish(r:MatchResult){
 if(page==='hub'&&career)update(advance(career,{result:r}))
 const key=/^\d{4}-\d{2}-\d{2}$/.test(r.id)?'daily'+r.id:r.id==='arcade-barrio'?'recordBarrio':'record'+r.mode
 localStorage[key]=Math.max(Number(localStorage[key]||0),r.points)
 const prize=Math.min(100,Math.max(0,r.points*3))
 localStorage.coins=coins+prize;cash(coins+prize)
 }
 const home=()=>{view('home');show('');setCareer(undefined);sessionStorage.removeItem('activeCareer')}
 const library=['Partidas','player','story'].includes(dialog)
 const accountButton=<button className="saves loginBtn" onClick={()=>show(account?'Mi cuenta':'Login')}><Icon name="user" size={17}/>{account?'Cuenta':'Login'}</button>
 const settings=<><button className="square" aria-label={audio?'Silenciar':'Activar sonido'} title="Sonido" onClick={()=>{localStorage.sound=audio?'off':'on';toggle(!audio);sound()}}><Icon name={audio?'on':'off'}/></button><button className="square" aria-label="Ajustes" onClick={()=>show('Ajustes')}><Icon name="settings"/></button><button aria-label={full?'Salir de pantalla completa':'Pantalla completa'} title={full?'Volver al navegador':'Pantalla completa'} className="square fullscreen" onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen();else if(!document.documentElement.requestFullscreen)warn('Pantalla completa no disponible.');else document.documentElement.requestFullscreen().catch(()=>warn('Pantalla completa no disponible.'))}}><Icon name={full?'min':'max'}/></button></>
 return <div className={match?'':'webUI'} onClickCapture={e=>{if((e.target as HTMLElement).closest('button'))sound()}}>
 {match?<Suspense fallback={<div className="loading"><div className="fxTitle"><Streak art="balon_fuego"/>Encendiendo las luces…</div></div>}><Match settingsOpen={dialog==='Ajustes'} openSettings={()=>show('Ajustes')} config={match} quality={quality} quit={()=>{if(match.id==='exhibit'){if(location.protocol==='file:')location.hash='';else history.replaceState(null,'','/')}start(undefined)}} finish={finish}/></Suspense>:<>
 <header className={'top '+(page==='home'?'floating':'')}><div>{page==='home'?<><Ball/><span>Menú principal</span></>:<button onClick={home}><Icon name="back"/>Menú</button>}</div><div>{page==='home'&&<button className="saves" onClick={()=>show('Clubes')}><Icon name="shield" size={19}/>Clubes</button>}{page==='home'&&<button className="saves" onClick={()=>show('Partidas')}><Icon name="folder" size={19}/>Partidas</button>}{page==='home'&&accountButton}{settings}</div></header>
 {page==='home'?<Menu key={account?.id} choose={choose} list={list}/>:<div className="shell">{page==='hub'&&career?<Hub c={career} update={update} play={play} difficulty={difficulty}/>:<Create guest={!account} register={()=>show('Registro')} settingsOpen={dialog==='Ajustes'} openSettings={()=>show('Ajustes')} quality={quality} difficulty={difficulty} story={page==='story'} done={p=>make(p,page==='player'?'Jugador':'Historia')}/>}</div>}
 </>}
 {dialog&&<Modal key={dialog} title={library?'Mis partidas':dialog} close={()=>show('')}>
 {dialog==='Clubes'&&<Clubs/>}
 {(dialog==='Login'||dialog==='Registro')&&<Login signup={dialog==='Registro'} google={google} done={connected}/>}
 {dialog==='Mi cuenta'&&account&&<>
 <small>Sesión de {account.name}</small>
 <div className="actions"><button className="primary" onClick={()=>{view('story');show('')}}>Nuevo jugador</button><button onClick={()=>show('Partidas')}>Mis partidas</button></div>
 <h3>Continuar historia</h3>
 {!list.some(c=>c.mode==='Historia'||c.mode==='Jugador')&&<p>Todavía no hay jugadores en esta cuenta.</p>}
 {list.filter(c=>c.mode==='Historia'||c.mode==='Jugador').map(c=><div key={c.id} className="row"><span>{c.profile.first} {c.profile.last} · #{c.profile.number}<br/>{teams[c.profile.team].name} · {c.year}</span><button onClick={()=>open(c)}>Continuar</button></div>)}
 <div className="actions"><button disabled={pending>0} onClick={logout}>Cerrar sesión</button></div>
 </>}
 {library&&<><div className="actions"><button className="primary" onClick={()=>{view(dialog==='story'?'story':'player');show('')}}>Nueva carrera</button><button onClick={()=>input.current?.click()}><Icon name="upload"/>Importar</button></div><input hidden ref={input} type="file" accept=".json" onChange={async e=>{const file=e.target.files?.[0];if(file)try{const c=readSave(JSON.parse(await file.text()));c.id=keyId();update(c);open(c)}catch{warn('No pudimos abrir esa partida. Revisá el archivo.')}}}/>
 {list.length===0&&<p>Todavía no tenés partidas guardadas.</p>}{list.map(c=><div key={c.id} className="row"><span>{c.profile.first} {c.profile.last} · {c.mode}<br/>{teams[c.profile.team].name} · {c.year}</span><button onClick={()=>open(c)}>Continuar</button><button aria-label="Exportar" onClick={()=>exportSave(c)}><Icon name="download"/></button></div>)}</>}
 {dialog==='Ajustes'&&<>{<button onClick={()=>{localStorage.sound=audio?'off':'on';toggle(!audio)}}><Icon name={audio?'on':'off'}/>{audio?'Silenciar':'Activar sonido'}</button>}<label>Animación<select value={motion} onChange={e=>motionSet(e.target.value)}><option>Completa</option><option>Reducida</option><option>Instantánea</option></select></label><label>Hardware · gráficos 3D<select value={quality} onChange={e=>setQuality(tier(e.target.value))}><option value="Alta">Gama alta · Detalle</option><option value="Media">Gama media · Equilibrio</option><option value="Baja">Gama baja · Rendimiento</option></select></label><p>{profiles[quality].description}</p><label>Dificultad{match?" (próximo partido)":""}<select value={difficulty} onChange={e=>level(+e.target.value)}>{['Barrio','Profesional','Leyenda'].map((x,i)=><option key={x} value={i}>{x}</option>)}</select></label><KeySettings/><p>Los cambios se guardan en este dispositivo.</p></>}
 {['Entrenador','Manager general'].includes(dialog)&&<><p>{dialog==='Entrenador'?'Armá la rotación, elegí la táctica y desarrollá juveniles.':'Administrá el presupuesto y los fichajes del club.'}</p>{dialog==='Entrenador'&&<label>Nombre del técnico<input value={coachName} maxLength={20} placeholder={defaultProfile.first+' '+defaultProfile.last} onChange={e=>setCoachName(e.target.value)}/></label>}<ClubPicker id={club} select={chooseClub}/><div className="formation"><Crest id={club}/><button className="primary" onClick={()=>make({...defaultProfile,team:club,...(dialog==='Entrenador'&&coachName.trim()?{first:coachName.trim(),last:''}:{})},dialog as Career['mode'])}>Empezar en {teams[club].name}</button></div>{list.filter(c=>c.mode===dialog).map(c=><button className="decision" key={c.id} onClick={()=>open(c)}>Continuar · {c.profile.first} {c.profile.last} · {teams[c.profile.team].name} · {c.year}</button>)}</>}
 {dialog==='Práctica rápida'&&(drill<0?<div className="fields practiceList">{games2d.map((x,i)=><button key={i} onClick={()=>setDrill(i)}>{x}</button>)}</div>:<Quick c={demo} practice kind={drill} done={()=>setDrill(-1)}/>)}
 {dialog==='Partido arcade'&&<><button className='primary' onClick={()=>{setDrill(-1);show('Práctica rápida')}}>Práctica rápida · 2D</button> <p>Elegí la cancha. Cada punto de desafío suma tres fichas para la tienda.</p><div className="arcadelist">{modes.map((m,i)=><button key={m} onClick={()=>arcade(i)}><Icon name={i?'target':'pad'}/>{m}<small>{localStorage['record'+i]||0}</small></button>)}<button className="barrioMode" onClick={()=>arcade(0,true)}><Icon name="pad"/>2 vs 2 en el barrio<small>{localStorage.recordBarrio||0}</small></button></div></>}
 {dialog==='Desafío diario'&&<><small>{day()} · Récord local {localStorage['daily'+day()]||0}</small><h2>{modes[daily()]}</h2><p>{hints[daily()]}</p><button className="primary" onClick={()=>arcade(daily())}>Jugar desafío</button></>}
 {dialog==='Salón de la fama'&&<><p>Clasificación local por legado</p>{list.length?[...list].sort((a,b)=>b.legacy-a.legacy).map((c,i)=><div className="row" key={i}><b>{i+1}. {c.profile.first} {c.profile.last}</b>{legacyName(c.legacy)} · {c.legacy}</div>):<p>Tu primera carrera va a inaugurar el salón.</p>}<h3>Récords de arcade</h3>{modes.map((x,i)=><div className="row" key={x}>{x}<b>{localStorage['record'+i]||0}</b></div>)}</>}
 {dialog==='Tienda de personalización'&&<><small>{coins} fichas</small><p>Ganás fichas en la cancha. El modelo equipado se usa en arcade y al crear tu próximo jugador.</p>{looks.shoes.map((x,i)=>{const price=i<3||localStorage['shoe'+i]?0:(i-2)*30;return <div className="row" key={x}><span className="fxTitle shoeChoice" style={{color:['white','#999','orange','#c591ff','gold','cyan'][i]}}>{shoes===i&&<Streak art={i===5?'zapatillas_hielo':i===2?'zapatillas_fuego':'zapatillas'}/>} {x}</span><button disabled={shoes===i||price>coins} onClick={()=>{localStorage['shoe'+i]=1;localStorage.shoes=i;localStorage.coins=coins-price;cash(coins-price);wear(i)}}>{shoes===i?'Equipadas':price?price+' fichas':'Equipar'}</button></div>})}</>}
 </Modal>}
 {pending>0&&!match&&<small role="status" className="cloudSave">Guardando…</small>}
 {checking&&<div className="loading" role="status"><div className="fxTitle"><Streak art="balon_hielo"/>Cargando partidas…</div></div>}
 {error&&<button className="error" onClick={()=>warn('')}>{error} ×</button>}
 </div>
}
class Recovery extends Component<{children:ReactNode}>{
 state={failed:false}
 static getDerivedStateFromError(){return {failed:true}}
 render(){
  return this.state.failed?<div className="loading" role="alert"><section>No se pudo abrir esta pantalla.<br/><button onClick={()=>location.reload()}>Volver a cargar</button></section></div>:this.props.children
 }
}
createRoot(document.getElementById('root')!).render(<Recovery><App/></Recovery>)