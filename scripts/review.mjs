import fs from 'node:fs'
import {games2d} from '../src/minigames/rapid/rules.ts'
const stats=JSON.parse(fs.readFileSync('checks/metrics.json','utf8'))
const shots=(rows)=>rows.map(([name,title])=>{
 if(!fs.existsSync('checks/'+name+'.jpg'))throw Error('Falta '+name)
 return '<a href="'+name+'.jpg"><img loading="lazy" src="'+name+'.jpg" alt="'+title+'"><span>'+title+'</span></a>'
}).join('')
const m=stats.map(({mobile,viewport,readyMs,fps,heapMiB,triangles,draws,playerRatio})=>'<tr><th>'+(mobile?'Táctil emulado · Baja':'Escritorio · Alta')+'<br>'+viewport.width+' × '+viewport.height+'</th><td>'+fps+'</td><td>'+readyMs+' ms</td><td>'+heapMiB+' MiB</td><td>'+triangles.toLocaleString('es-AR')+'</td><td>'+draws+'</td><td>'+(playerRatio*100).toFixed(1)+' %</td></tr>').join('')
fs.writeFileSync('checks/revision.html',`<!doctype html>
<html lang="es-AR"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Revisión en cancha · Leyenda del Básquet</title>
<style>
*{box-sizing:border-box}body{margin:auto;padding:4vmin;max-width:1540px;background:#0b0d12;color:#fafafa;font:16px/1.5 Arial}h1,h2{font:italic clamp(32px,4vw,74px)/1 Impact,sans-serif;text-transform:uppercase}h2{margin-top:50px;font-size:32px}p{color:#b5c2d2;max-width:86ch}a{color:inherit;text-decoration:none;display:block;background:#1b202c;border-bottom:3px solid #354056}a:hover{border-color:#ff7819}img{width:100%;display:block;object-fit:contain}section{display:grid;gap:14px;grid-template-columns:repeat(2,minmax(0,1fr))}span{padding:10px 12px;display:block;font-weight:bold}small{font-weight:bold;color:#ff842e;text-transform:uppercase;letter-spacing:2px}.minis{grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr))}.minis img{height:345px}.touch img{height:515px}.touch{grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr))}table{border-collapse:collapse;min-width:675px;width:100%}div{overflow-x:auto}td,th{text-align:left;border-bottom:1px solid #3e4151;padding:10px}td{font:bold 18px monospace;color:#ffb774}@media(max-width:820px){section{grid-template-columns:1fr}}
</style><body><small>Plantel 06 · Modelos integrados</small>
<h1>Leyenda del Básquet</h1>
<p>Capturas del juego en Chrome. Tocá una imagen para verla en su tamaño original. La exhibición usa el uniforme 08 de Plantel 06. El partido usa las variantes dinámicas con los colores y dorsales del juego.</p>
<section>${shots([['antes','Partido inicial'],['arena','Partido actualizado'],['cancha','Exhibición · Cámara de ataque'],['retrato','Primer plano'],['tiro','Lanzamiento y defensa'],['volcada','Volcada · Imparable'],['festejo','Festejo'],['iluminacion','Iluminación y reflejos'],['concurso-1','Concurso de triples'],['concurso-2','Concurso de volcadas']])}</section>
<h2>Tribuna</h2>${shots([['publico','Primeras filas y gradas superiores']])}
<h2>Rendimiento</h2>
<div><table><tr><th>Perfil</th><th>FPS</th><th>Inicio</th><th>JS</th><th>Triángulos</th><th>Dibujos</th><th>Altura</th></tr>${m}</table></div>
<p>${stats[0].renderer}. Muestra de cinco segundos con el escenario de exhibición activo. Inicio mide desde la navegación hasta que Playwright encuentra los controles después de la espera de red. JS estima memoria utilizada por JavaScript, sin memoria gráfica. Las últimas columnas indican la carga de la pasada principal y la altura proyectada del protagonista respecto de la pantalla. Ambos perfiles corrieron en la misma computadora.</p>
<h2>Carrera</h2><section>${shots([['carrera-antes','Panel inicial'],['debut','Debut con desafío 2D'],['offers','Ofertas'],['paper','Diario anual'],['retired','Retiro'],['coach','Continuidad del DT']])}</section>
<h2>Controles táctiles</h2><section class="touch">${shots([['mobile-profile','Perfil'],['mobile-mini','Práctica dentro de la carrera'],['mobile-court','Final'],['cancha-movil','Exhibición']])}</section>
<h2>Veinte desafíos</h2><section class="minis">${shots(games2d.map((title,i)=>['reto-'+(i+1),(i+1)+' · '+title]))}</section>
<h2>Resultados</h2><section>${shots([['resolucion-0','Lanzamiento'],['resolucion-18','Jurado']])}</section></body></html>`)