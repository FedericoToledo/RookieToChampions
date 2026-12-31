export const games2d=['El tiro perfecto','La pizarra del entrenador','Encontrá al compañero libre','La generala del básquet','El mano a mano','Cuatro en línea táctico','El rebote decisivo','La pelota impredecible','El triple sobre la bocina','El robo perfecto','Concurso de tiros libres','El crossover','Defensa de zona','El tapón','El pase imposible','El vestuario','La jugada secreta','El rey de la pintura','El premio a la mejor jugada','El camino al campeonato',
 'Slalom de conos','Quinteto justo','Cinco segundos','Orden de salida','Luces del estadio',
 'Pase adelantado','Salto inicial','Cerrá la jugada','Ronda de pases','Escalera de bandejas']
export const help=[
 'Frená el indicador en verde. En amarillo decide tu puntería. El centro es perfecto.',
 'Mirá el recorrido y repetí las casillas en orden. Podés verlo una vez más.',
 'Tocá al compañero sin marca antes de que lo cierren. Tenés dos vidas.',
 'Buscá escalera, full, póker o generala. Tocá los dados que querés guardar antes de volver a tirar.',
 'Leé el amague y elegí una salida que el defensor no cubra.',
 'Poné cuatro naranjas en línea, también vale diagonal. La defensa juega después de vos.',
 'Capturá cuando se junten los dos círculos. Ganá tres de cinco.',
 'Elegí un carril y soltá la pelota. Los últimos cuatro casilleros tienen premio.',
 'Arrastrá desde la pelota hacia arriba y soltá. Anticipá dónde va a estar el aro.',
 'Tocá la pelota cuando se aleje de la mano y se encienda el aro verde.',
 'Frená primero la dirección y después la potencia. Meté tres de cinco.',
 'Seguí las flechas en orden con el teclado, los botones o deslizando el dedo.',
 'Cerrá el sector por donde viene el rival rojo. Frená cuatro de seis ataques.',
 'Esperá que la pelota supere la frente y saltá antes de que salga de la mano.',
 'Dibujá un pase desde la pelota hasta el compañero celeste sin tocar a los defensores.',
 'Encontrá las cuatro parejas de camisetas antes de que se termine el tiempo.',
 'Girá los tramos de la pizarra hasta unir la pelota y el aro por la ruta marcada.',
 'Mantené apretado para empujar y soltá para ceder. Sumá tres segundos en la zona verde.',
 'Elegí tres jugadas que le gusten al jurado y presentá tu compilado.',
 'Superá las cinco fases. Cada cruce cambia la consigna y una derrota te deja afuera.',
 'Elegí un carril libre antes de que los conos lleguen a tu pelota. Pasá cinco filas.',
 'Elegí cinco jugadores que sumen exactamente el presupuesto marcado. Tocá de nuevo para quitar.',
 'Iniciá la cuenta y frenala a los cinco segundos. El reloj se oculta después del primer segundo.',
 'Tocá las camisetas de menor a mayor dorsal. Dos errores te dejan afuera.',
 'Encendé las nueve luces. Cada toque invierte esa luz y sus vecinas en cruz.',
 'Pasá al compañero que se mueve arriba. La pelota tarda medio segundo en llegar. Acertá dos de tres.',
 'Cuando aparezca SALTÁ, tocá la pelota antes que el rival. Si te adelantás, perdés.',
 'Elegí la defensa que frena cada ataque. Ganá tres de cuatro posesiones.',
 'Recorré cada línea una sola vez pasando la pelota entre jugadores. Podés deshacer pases.',
 'Alterná las manos hasta completar la escalera. Un toque con la misma mano te hace bajar un peldaño.'
]
export const sequence=(n:number,fn:(i:number)=>number)=>Array.from({length:n},(_,i)=>fn(i))
export const hash=(s:number,i:number)=>((Math.imul((s+i*21799)^((s+i*21799)>>>13),0x5bd1e995)>>>0)/4294967296)
export const wave=(t:number,ms:number)=>Math.abs((t/ms%2)-1)
export function combination(dice:number[]){
 const freq=sequence(6,i=>dice.filter(d=>d===i+1).length).sort((a,b)=>b-a)
 if(freq[0]===5)return '¡Generala!'
 if(freq[0]===4)return 'Póker'
 if(freq[0]===3&&freq[1]===2)return 'Full'
 if(freq[0]===1&&Math.max(...dice)-Math.min(...dice)===4)return 'Escalera'
 return ''
}
export function line(board:number[],player:number){
 for(let i=0;i<25;i++)for(const [x,y] of [[1,0],[0,1],[1,1],[-1,1]]){
 if(i%5+3*x>=5||i%5+3*x<0||Math.floor(i/5)+3*y>=5)continue
 const path=sequence(4,j=>i+(x+5*y)*j)
 if(path.every(k=>board[k]===player))return path
 }
 return []
}
export function defense(b:number[],best:boolean){
 const free=sequence(25,i=>i).filter(i=>!b[i])
 for(const p of [2,1])for(const i of free){
 const copy=b.slice();copy[i]=p
 if(line(copy,p).length&&(best||p===2))return i
 }
 return free.sort((a,c)=>Math.abs(a-12)-Math.abs(c-12))[0]
}
export const pegs=Array.from({length:7},(_,y)=>sequence(8-y%2,x=>24+x*36+y%2*18).map(x=>({x,y:43+y*26}))).flat()
export function drop(seed:number,col:number){
 const path=[[25+50*col,8,0]]
 let x=path[0][0],y=8,vx=hash(seed,col)*32-16,vy=0
 const dt=1/120
 for(let i=0;y<236&&i<960;i++){
 let hit=0
 vy+=640*dt;x+=vx*dt;y+=vy*dt
 if(x<7||x>293){vx*=-.79;x=Math.max(7,Math.min(293,x))}
 for(const peg of pegs){
 const dx=x-peg.x,dy=y-peg.y,d=Math.hypot(dx,dy)||.01
 if(d<9){
 const nx=dx/d,ny=dy/d,v=vx*nx+vy*ny
 x=peg.x+nx*9;y=peg.y+ny*9
 if(v<0){vx-=1.59*v*nx;vy-=1.59*v*ny;hit=1}
 }}
 path.push([x,y,hit])
 }
 return path
}