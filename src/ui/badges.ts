import {teams} from '../data/clubs'
import {useSyncExternalStore} from 'react'

const key='escudos-26'
const local=new Map<number,string>()
const savedKey=(id:number)=>key+'-'+id
const failed=new Set<number>()
const waiting=new Map<number,Promise<void>>()
let enabled=localStorage.getItem(key)==='on',version=0
const subs=new Set<()=>void>()
function emit(){version++;for(const fn of subs)fn()}
const subscribe=(cb:()=>void)=>{subs.add(cb);return ()=>{subs.delete(cb)}}
export function useBadges(){
 useSyncExternalStore(subscribe,()=>version)
 return enabled
}
export function switchBadges(){
 enabled=!enabled
 localStorage.setItem(key,enabled?'on':'off')
 failed.clear()
 emit()
}
const schoolIds=[130,12,150,248,356,57,66,2509,41,127,238,333,2599,2633,2250,158,258,8,97,2641,2305,2294,275,252,194,2608,328,26,96,2390,251,153,222,139,61,2,152,2541,245,228]
const slug=(s:string)=>s.toLowerCase().replace(/ st\.$/,' state').replace(/[^a-z0-9]/g,'')
let schools:Promise<Map<string,number>>|undefined
async function schoolLogo(id:number){
 const t=teams[id]
 let n:number|undefined=schoolIds[t.source]
 if(!n){
  schools??=fetch('https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball/teams?limit=500',{signal:AbortSignal.timeout(7000)})
   .then(r=>r.json()).then(data=>{
    const map=new Map<string,number>()
    for(const {team} of data.sports[0].leagues[0].teams){
     for(const name of [team.location,team.shortDisplayName])if(name)map.set(slug(name),+team.id)
    }
    return map
   }).catch(e=>{schools=undefined;throw e})
  n=(await schools).get(slug(t.name))
 }
 if(n)return 'https://a.espncdn.com/i/teamlogos/ncaa/500/'+n+'.png'
}
async function source(id:number){
 const t=teams[id]
 if(t.l===1)return 'https://cdn.nba.com/logos/nba/'+t.ref+'/global/L/logo.svg'
 if(t.l===3)return schoolLogo(id)
 const lang=t.l===0?'es':t.l===11?'zh':'en'
 const url='https://'+lang+'.wikipedia.org/w/api.php?origin=*&action=query&format=json&formatversion=2&prop=pageimages&piprop=name%7Cthumbnail&pithumbsize=200&pilicense=any&redirects=1&titles='+encodeURIComponent(t.ref)
 const response=await fetch(url,{signal:AbortSignal.timeout(6500)})
 const page=(await response.json()).query.pages[0]
 const src=page?.thumbnail?.source
 if(src?.startsWith('https://upload.wikimedia.org/')&&(/logo|escudo|crest|emblem|badge|盾|徽|標誌/i.test(page.pageimage)||/\.svg$/i.test(page.pageimage)))return src as string
}
export function badge(id:number){
 return enabled?local.get(id):undefined
}
export function badgeState(id:number){
 return !enabled?'Distintivo recreado':failed.has(id)?'Sin conexión o escudo no disponible · Recreación':local.has(id)?'Escudo en línea':'Buscando escudo…'
}
export async function requestBadge(id:number){
 if(!enabled||local.has(id)||failed.has(id))return
 if(waiting.has(id))return waiting.get(id)
 const task=async()=>{
  try{
   const cached=localStorage.getItem(savedKey(id))
   const url=cached??await source(id)
   if(!url)throw Error()
   const img=new Image()
   img.referrerPolicy='no-referrer'
   img.src=url
   await img.decode()
   local.set(id,url)
   if(!cached)void cacheImage(id,url)
  }catch{failed.add(id)}
  finally{waiting.delete(id);emit()}
 }
 waiting.set(id,task())
 return waiting.get(id)
}
// Las imágenes externas sin permiso CORS se muestran sólo durante la sesión.
async function cacheImage(id:number,url:string){
 try{
  const response=await fetch(url,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)})
  if(!response.ok)return
  const blob=await response.blob()
  if(!blob.type.startsWith('image/')||blob.size>350000)return
  const reader=new FileReader()
  reader.onload=()=>{
   try{localStorage.setItem(savedKey(id),String(reader.result))}catch{/* cuota del navegador */}
  }
  reader.readAsDataURL(blob)
 }catch{/* el escudo ya se está mostrando */}
}
