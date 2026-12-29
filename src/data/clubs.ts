import {season26} from './season26.ts'

export const leagues=[
 ['Argentina','Liga Nacional'],['Estados Unidos','NBA'],['Estados Unidos','NBA G League'],
 ['Estados Unidos','NCAA División I'],['España','Liga Endesa · ACB'],['Brasil','Novo Basquete Brasil'],
 ['Italia','Serie A · LBA'],['Francia','Betclic Élite'],['Grecia','Greek Basketball League'],
 ['Turquía','Basketbol Süper Ligi'],['Australia','NBL'],['China','CBA']
]

export const teams=season26.flatMap((group,l)=>group.map(([source,name,pair,power,code,ref,wins,losses])=>{
 const [color,trim]=pair.split('-').map(c=>'#'+c)
 const [country,league]=leagues[l]
 const location:Record<string,string>={'Raptors 905':'Canadá','Toronto Raptors':'Canadá','Mexico City Capitanes':'México','MoraBanc Andorra':'Andorra','AS Monaco':'Mónaco','New Zealand Breakers':'Nueva Zelanda'}
 return {l,source,name,league,country:location[name]??country,color,trim,code,power,ref,wins,losses}
}))
export const leagueIds=leagues.map((_,l)=>teams.flatMap((t,i)=>t.l===l?[i]:[]))
export const teamAt=(l:number,source:number)=>leagueIds[l].find(id=>teams[id].source===source)!
const pairs:number[][][]=[
 [[2,16],[13,3],[15,17],[1,7],[4,10],[0,11],[9,8],[14,12],[5,6]],
 [[0,1],[2,3],[4,5],[6,7],[8,9],[10,11],[12,13],[14,15],[16,17],[18,19],[20,21],[22,23],[24,25],[26,27],[28,29]],[],
 [[0,9],[2,31],[10,13],[28,18],[3,19],[6,21]],
 [[1,11],[8,14],[6,9],[2,3],[16,5]],[[8,19],[9,6],[1,16],[12,13]],[[3,15],[8,12],[6,9]],
 [[8,12],[6,4],[15,14]],[[7,8],[1,10],[0,9]],[[5,6],[0,2],[3,12]],[[4,7],[3,8],[6,9],[1,2]],[[3,12],[1,5],[4,8]]
]
export function rivalId(id:number){
 const {l,source,ref}=teams[id], ids=leagueIds[l]
 const pair=pairs[l].find(p=>p.includes(source))
 if(pair)return teamAt(l,pair[0]===source?pair[1]:pair[0])
 const group=l===3?ids.filter(i=>teams[i].ref===ref):ids
 return group.length>1?group[(group.indexOf(id)+1)%group.length]:ids[(ids.indexOf(id)+1)%ids.length]
}