import {teams} from '../data/clubs.ts'
import {players26} from '../data/players26.ts'
import {clamp,random,type Member} from './model.ts'

const usa=['Darius Tyler Cole Chris Isaiah Jalen Marcus Trey Andre Zach Logan Elijah Devin Jayden Desmond Miles Justin Nate Cameron Malik Julian Noah Caleb Anthony Leon Ryan Xavier KJ Jaden Isaiah Jaylen Mason DeAndre Jordan Ethan Donovan AJ Elijah Sean','Brooks Johnson Powell Green Banks Brown Harris Smith Ford Clark Davis Coleman Hayes Jackson Ellis Parker Scott Carter White Douglas Williams Miller Wilson Washington Hill Thompson Walker Anderson Butler Wood James Baker Reed Jones Taylor Bryant Robinson Lewis Richardson Mitchell Hall Collins Long Morgan Martin Thomas Crawford Spencer Owens Gray Allen King Young Gordon Lawson Fisher Longley Grimes Watson Stone Black Porter Duncan Parks Knight Anderson Hardy Schmidt Evans Wallace Robinson Riley Monroe Ross Moore Baker Franklin Perry Palmer Watson Scott Tucker Sanchez Nelson Walker Rowe Brown Morris Martin Lewis Owens Ford McCoy Holloway Lewis Simmons Banks Booker Bridges Grant Brooks George Moore Mack Marshall Bryant Mason Mitchell Dunn Henderson Payne Cooper Crawford Harris House Scott Edwards Green Price Kelly Phillips Adams Patterson Freeman Mills Washington Hancock McKenzie Reid Poole Vincent West Peters Collins Daniels Lopez Dean Sears Tillman Conley Murphy Taylor Woods Sanders Wilson Robertson Fox Collins Robinson George Gordon Cole Wells Foster Tucker Nash']
const pools=[
 ['Mateo Luciano Diego Gabriel Nicolás Juan Pablo Federico Mariano Gonzalo Agustín Bruno Joaquín','Cabrera Rojas Suárez Gallardo Ríos Torres Gómez Sosa Ruiz Morales Acuña Paz Quiroga Varela Díaz Romero Soria Álvarez Márquez Fernández Pérez Duarte'],
 usa,usa,usa,
 ['Alejandro Álex Pol Marc Albert Rubén Pau Joan Luis Sergio Jaime Jorge Pablo Víctor','García Pascual Gil Martínez Gómez Vidal Sánchez López Costa Navarro Muñoz López Rubio Domínguez Pérez Torres León Santos'],
 ['Luiz Paulo Pedro Rafael Gustavo João Lucas Gabriel Henrique Vinícius Caio André Leonardo Tiago','Barbosa da-Silva Santos Andrade Oliveira Nascimento Barbosa Alves Pereira Melo Carvalho Souza Ferreira Souza Costa Lima Pinto Ribeiro'],
 ['Marco Luca Matteo Davide Lorenzo Paolo Alessandro Giulio Simone Andrea Gabriele Federico Stefano','Romano Moretti Riva Serra Bianchi Rossi Esposito Ferri Galli Conti Vitale Greco Mancini Ricci Rizzo Caruso Russo'],
 ['Lucas Jules Maxime Léo Hugo Louis Nathan Mathis Paul Adrien Théo Noé Baptiste Antoine','Dubois Petit Lefèvre Garcia Thomas Richard Fontaine Girard Robin Morel Ndiaye Traoré Diallo Faure Martin Bernard Simon'],
 ['Nikos Giannis Dimitris Alexandros Giorgos Andreas Vasilis Antonis Christos Petros Kostas Panagiotis','Nikolaou Karalis Pappas Georgiou Alexiou Raptis Lamprou Zisis Markou Vasileiou Giannakis Manolis Antoniou Papadakis'],
 ['Emir Kerem Kaan Ali Efe Ahmet Mert Yiğit Mehmet Yusuf Burak Onur Emre Arda Can','Yılmaz Şahin Yıldız Demir Çelik Kaya Koç Öztürk Aslan Aydın Polat Can Kılıç Kurt Özkan Ersoy'],
 usa,
 ['Wang Zhang Liu Li Zhou Chen Xu Zhao Wu Sun Hu Yang Lin Huang Guo Deng','Jun Wei Hao Jie Ming Zihan Tao Peng Chen Jian Yu Han Haoran Yuchen Lei Rui Kai Cheng Xin Chao']
].map(pair=>pair.map(s=>[...new Set(s.split(' '))]))

export function prospect(l:number,index:number){
 const [first,last]=pools[l]
 const n=(index*7919+131)%(first.length*last.length)
 return first[n%first.length]+' '+last[Math.floor(n/first.length)].replace('-',' ')
}
const positions:Record<string,number>={
 'LeBron James':2,'Stephen Curry':0,'Austin Reaves':1,'Jaylen Brown':2,'Jayson Tatum':3,'Shai Gilgeous-Alexander':0,'Victor Wembanyama':4,'Giannis Antetokounmpo':3,'Luka Dončić':0,'Kevin Durant':3,'Anthony Edwards':1,'Kyrie Irving':0,'Tyrese Haliburton':0,'Damian Lillard':0,'Jimmy Butler':2,'Anthony Davis':4
}
const roles:Record<string,number>={PG:0,SG:1,SF:2,PF:3,C:4,Base:0,Escolta:1,Alero:2,'Ala-pivote':3,Centro:4,Center:4,Forward:2,'Alero, Escolta':2}
const stars=/Campazzo|Tavares|Deck$|Hezonja|Laprov[ií]ttola|Punter|Shengelia|Veselý|Cotton|Giorgetti|Vega$|Cuello|Safar|Cáffaro|Saiz|Brussino|Marcos Mata|Sabin|Delía|Copello|Schattmann|Ledesma|Luka Vildoza|Carsen Edwards|Huertas|Llull|Larkin|Vezenkov|Fournier|Lessort|Nunn/
export type Player=Member & {line:number[],real:boolean,measured:boolean,number:string}
export function squad(id:number):Player[]{
 const club=teams[id],l=club.l,entries=players26[l]?.[club.source]??[]
 const rng={seed:3247685+id*314159},u=()=>random(rng)
 const jerseys=new Set(entries.map(r=>r[2]).filter(Boolean))
 const roster:Player[]=[]
 for(let i=0;i<Math.max(12,entries.length);i++){
  const entry=entries[i],real=!!entry
  let [name,role,number,age,...line]=entry??['','','',0]
  const measured=line.length===7
  if(!real)name=prospect(l,club.source*13+i+(l===2?4800:0))
  if(!number){
   number=String(i+1)
   while(jerseys.has(number))number=String(+number+1)
   jerseys.add(number)
  }
  if(!age)age=18+Math.floor(u()*(l===3?5:16))
  let pos=positions[name]??roles[role]
  if(pos===undefined){
   if(!real){
    const counts=Array.from({length:5},(_,j)=>roster.filter(r=>r.pos===j).length)
    pos=counts.indexOf(Math.min(...counts))
   }else pos=role==='G'?(measured?line[4]>=4.8?0:1:i%2):role==='G/F'?1+i%2:role==='F/C'?3+i%2:2+i%2
  }
  const bonus=real&&(entries.length<=4||stars.test(name))?5+Math.floor(u()*5):Math.floor(u()*15)-8
  const [gp,min,pts,reb,ast,stl,blk]=line
  const level=measured?clamp(Math.round(60+.32*min+.53*pts+.48*reb+.76*ast+stl+blk+Math.min(gp/16,3)),60,99):clamp(club.power+bonus,39,97)
  roster.push({name,age,pos,level,number,real,measured,line,minutes:0,bond:32})
 }
 roster.sort((a,b)=>b.level-a.level)
 const budget=[200,240,240,200,200,200,200,200,200,200,200,200][l]
 const games=[36,82,36,Number(club.wins)+Number(club.losses),34,38,30,30,24,30,33,42][l]
 const weights=roster.map((_,i)=>Math.max(4,31-i*2.7))
 const sum=weights.reduce((a,b)=>a+b,0)
 const round=(x:number)=>Math.round(x*10)/10
 roster.forEach((p,i)=>{
  if(p.measured)return
  const min=weights[i]*budget/sum
  const rate=min*(.86+u()*.28)
  p.line=[Math.max(1,Math.round(games*(.61+.39*u()))),round(min),round(rate*(.40+(p.level-club.power)*.012)),round(rate*(.093+p.pos*.04)),round(rate*[.218,.132,.091,.07,.047][p.pos]),round(rate*(.024+u()*.027)),round(rate*(.004+p.pos*.01)*(.6+u()))]
 })
 return roster
}

// Dos quintetos, con el mismo presupuesto de 240 minutos que maneja el DT.
export function rotation(id:number,year:number):Member[]{
 const club=teams[id],elapsed=Math.max(0,year-2026)
 const pool=squad(id).map(p=>{
  if(!elapsed)return p
  p.age+=elapsed
  if(p.age>(club.l===3?23:38)){
   p.name=prospect(club.l,id*311+elapsed*37+Number(p.number))
   p.real=p.measured=false
   p.age=club.l===3?20:19+Number(p.number)%12
   p.level=clamp(club.power+Number(p.number)%13-6,40,95)
   p.line=[]
  }else p.level=clamp(p.level+Math.min(elapsed,3)-Math.max(0,p.age-32)*2,40,99)
  return p
 })
 return Array.from({length:10},(_,i)=>{
  const fit=(p:Player)=>p.level-6*Math.abs(p.pos-i%5)
  pool.sort((a,b)=>fit(b)-fit(a))
  return {...pool.shift()!,minutes:i<5?28:20,bond:25+(id*7+i*13)%31}
 })
}