// Assets stay outside the JS bundle. Only the active screens request their artwork.
export const menuArt = ['balon_fuego','zapatillas_fuego','silbato_entrenador','tabla_jugadas',
  'aro_red_balon_fuego','reloj_posesion','trofeo_balon_oro','zapatillas_hielo']

const dialogs: Record<string,string> = {
  'Entrenador':menuArt[2], 'Manager general':menuArt[3], 'Partido arcade':menuArt[4],
  'Desafío diario':menuArt[5], 'Salón de la fama':menuArt[6], 'Tienda de personalización':menuArt[7],
  'Info':'tabla_jugadas', 'Clubes':'tribuna', 'Ranking':'trofeo_copa_cintas', 'Mis partidas':'trofeo_cristal',
  'Login':'balon_hielo', 'Registro':'munequeras', 'Mi cuenta':'medalla',
  'Ajustes':'inflador_balon', 'Práctica rápida':'conos', 'Pruebas rápidas':'conos',
  'Campus extraordinario':'mancuernas', 'Estadísticas':'trofeo_torre_negro_oro',
  'Trayectoria':'trofeo_laurel_oro', 'Plantel':'banco', 'Calendario':'reloj_posesion',
  'Entrenar':'mancuernas', 'Representante':'silbato_entrenador', 'Aspecto':'munequeras',
  'Retirarme':'anillo_campeon'
}
export const dialogArt = (name:string) => dialogs[name] ?? 'balon_fuego'

const season = ['trompeta','mancuernas','banco','tribuna','aro_red_balon','bebida_energizante',
  'conos','toalla','balon_fuego','aro_red','silbato_arbitro','trofeo_copa_plata','trofeo_copa_oro',
  'vuvuzelas','trofeo_estrella_mvp','trofeo_volcada_bronce','tabla_jugadas','trofeo_alas_plata']
export const careerArt = (step:number) => season[step] ?? 'zapatillas'
export const drills = ['aro_red_balon','tabla_jugadas','silbato_entrenador','balon_hielo','munequeras_fuego',
  'conos','aro_red','balon_roto','reloj_posesion','munequeras','aro_red_balon_fuego','zapatillas_fuego',
  'rodilleras','vendas','balon_fuego','medias','tabla_jugadas','mancuernas','trofeo_volcada_bronce','trofeo_copa_oro',
  'conos','banco','reloj_posesion','medias','tribuna','balon_fuego','aro_red_balon','rodilleras','tabla_jugadas','zapatillas_fuego']

function theme(art:string){
  if(art==='balon_roto')return 'miss'
  if(/hielo|plata|cristal|agua/.test(art))return 'ice'
  if(/trofeo|medalla|anillo/.test(art))return 'gold'
  if(/tabla|banco|silbato|conos/.test(art))return 'tactics'
  return 'fire'
}

export function Streak({art}:{art:string}){
  const path='motion/'+art+'.png'
  const src=(globalThis as typeof globalThis & {ldbModels?:Record<string,string>}).ldbModels?.[path] ?? '/'+path
  return <i key={art} aria-hidden="true" className="fxTrack" data-tone={theme(art)}>
    <i className="fxFlight"><i className="fxTail"/><img alt="" draggable={false} src={src} onLoad={e=>{e.currentTarget.dataset.ready="true"}}/><i className="fxSpark"/></i>
  </i>
}
