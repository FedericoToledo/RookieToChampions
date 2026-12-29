export const positions = ['Base', 'Escolta', 'Alero', 'Ala-pívot', 'Pívot'];
export const codes = ['PG', 'SG', 'SF', 'PF', 'C'];
export const roles = [
    'Manejás el ritmo. Pase y velocidad, poco juego interior.', 'Abrís la cancha. Triple y agilidad, menos fuerza.', 'Atacás de frente. Defendés y definís en carrera.', 'Te hacés fuerte en el poste. Potencia a cambio de velocidad.', 'Mandás bajo los aros. Rebote y tapa, menos tiro exterior.'
];
export const skills = [
    'Corta distancia', 'Media distancia', 'Triple', 'Tiros libres', 'Bandejas', 'Volcadas', 'Manejo', 'Pase', 'Visión', 'Poste', 'Defensa interior', 'Defensa exterior', 'Robos', 'Tapones', 'Rebote ofensivo', 'Rebote defensivo', 'Velocidad', 'Aceleración', 'Salto', 'Fuerza', 'Resistencia', 'Agilidad', 'Durabilidad', 'Liderazgo', 'Inteligencia', 'Concentración', 'Confianza', 'Disciplina', 'Competitividad', 'Presión'
];
export const weights = [[6, 7, 8, 12, 16, 17, 21, 24], [1, 2, 3, 4, 6, 11, 21, 29], [1, 4, 5, 11, 12, 16, 18, 28], [0, 5, 9, 10, 14, 15, 18, 19], [0, 9, 10, 13, 14, 15, 19, 22]];
export const styles = ['Cabulero', 'Mixto', 'Habilidoso', 'Arcade'];
export const rarity = ['Común', 'Poco común', 'Rara', 'Épica', 'Legendaria', 'Mítica'];
export const colors = ['#c8d0db', '#5be39d', '#4dbdff', '#bd82ff', '#ffbb36', '#ff5579'];
export type Card = {
    name: string;
    desc: string;
    level: number;
    boost: number[][];
    pos?: number[];
};
export const archetypes: Card[] = [
    { name: 'Francotirador', desc: 'Un metro libre y se hace de noche.', level: 2, boost: [[2, 10], [25, 5]], pos: [0, 1, 2] },
    { name: 'Rey del aire', desc: 'El aro te queda a mano.', level: 3, boost: [[5, 12], [18, 6]], pos: [1, 2, 3, 4] },
    { name: 'General de cancha', desc: 'Ves el pase antes que tu compañero.', level: 3, boost: [[7, 10], [8, 8]], pos: [0, 1, 2] },
    { name: 'Muro defensivo', desc: 'Por acá no pasa nadie.', level: 1, boost: [[10, 8], [13, 7]], pos: [3, 4] },
    { name: 'Dueño de la pintura', desc: 'A dos metros sos imparable.', level: 2, boost: [[0, 9], [9, 8]], pos: [3, 4] },
    { name: 'Imán de rebotes', desc: 'La segunda pelota es tuya.', level: 1, boost: [[14, 7], [15, 9]], pos: [2, 3, 4] },
    { name: 'Sexto hombre', desc: 'Entrás frío y cambiás el partido.', level: 0, boost: [[26, 7], [28, 6]] },
    { name: 'Todoterreno', desc: 'Hacés el trabajo que nadie mira.', level: 1, boost: [[11, 6], [20, 8], [7, 4]] },
    { name: 'Talento generacional', desc: 'El club habla de vos hace años.', level: 5, boost: [[24, 12], [18, 9], [1, 10], [6, 8]] },
    { name: 'Sangre fría', desc: 'La bocina te suena a música.', level: 4, boost: [[29, 14], [3, 9], [25, 6]] },
    { name: 'Genio del potrero', desc: 'La vereda te enseñó a gambetear.', level: 2, boost: [[6, 10], [17, 7]], pos: [0, 1, 2] },
    { name: 'Ladrón de guante blanco', desc: 'Leés el pique y salís de contra.', level: 1, boost: [[12, 8], [11, 6]], pos: [0, 1, 2] },
    { name: 'Máquina de puntos', desc: 'Siempre encontrás un hueco.', level: 3, boost: [[1, 8], [4, 9], [0, 4]] },
    { name: 'Capitán de barrio', desc: 'Nadie baja los brazos a tu lado.', level: 0, boost: [[23, 9], [27, 5]] }
];
export const training: Card[] = [
    { name: 'Mil triples antes de dormir', desc: 'El utilero ya te dejó las llaves. Mañana pesan las piernas.', level: 2, boost: [[2, 5], [20, -2]] },
    { name: 'El rey del parquet', desc: 'Un pique por baldosa, sin mirar abajo.', level: 1, boost: [[6, 4], [16, 3]] },
    { name: 'Aire de montaña', desc: 'Subís el cerro mientras el barrio duerme.', level: 2, boost: [[20, 6], [19, 2]] },
    { name: 'Clase de leyenda', desc: 'Un viejo capitán te enseña a leer las ayudas.', level: 4, boost: [[24, 4], [7, 5], [23, 3]] },
    { name: 'El vuelo', desc: 'Apuntá al cuadrado y dejá la marca bien arriba.', level: 5, boost: [[18, 7], [5, 5]] },
    { name: 'Persiana baja', desc: 'Tu rival se queda sin línea de fondo.', level: 1, boost: [[11, 4], [12, 3]] },
    { name: 'A los codazos', desc: 'Ganale la posición al más grandote.', level: 3, boost: [[15, 5], [14, 4], [10, 3]] },
    { name: 'Silencio en la línea', desc: 'No escuches al que agita la toalla.', level: 0, boost: [[3, 4], [25, 2]] },
    { name: 'Último cuarto', desc: 'Dobles en la cara del defensor con el reloj en rojo.', level: 3, boost: [[1, 5], [29, 5]] }
];
export {teams,leagues,rivalId} from './clubs.ts'
export const names = 'Tomás Costa|Bruno Lagos|Ivo Rey|Mateo Farías|Nico Rossi|Luca Cruz|Teo Molina|Santi Sosa|Alex Díaz|Franco Solís|Leo Prado|Juan Valle|Manu Paz|Alan Arenas|Max Rivas|Dante Ferrer|Rafa Núñez|Enzo Serra|Ciro Vera|Simón Soto'.split('|');
export const stages = [
    'Arranca la temporada', 'Pretemporada', 'Mercado de pases', 'Presentación del equipo', 'Primera rueda', 'Fuera de la cancha', 'Trabajo especial', 'Entretiempo', 'El clásico', 'Segunda rueda', 'Clasificación', 'Playoffs', 'La gran final', 'Selección nacional', 'Noche de premios', 'La tapa del año', 'Renovaciones', 'Fin de temporada'
];
export const stats = ['Partidos', 'Puntos', 'Rebotes', 'Asistencias', 'Robos', 'Tapones', 'Triples', 'Dobles-dobles', 'Triples-dobles', 'Títulos', 'MVP'];
export const modes = [
    '2 contra 2', 'Concurso de triples', 'Concurso de volcadas', 'Uno contra uno', 'Libres bajo presión', 'Circuito de habilidades', 'Rey del rebote', 'El último tiro', 'Defensor del año', 'Pases de precisión', 'Playground'
];
export const hints = [
    'Atacá el aro de la derecha. Gana el que más puntos meta.', 'Cinco estaciones, 25 pelotas. La última de cada tanda vale doble.', 'Entrá en carrera y soltá cerca del aro. Usá L para cambiar el truco.', 'Mano a mano a siete puntos.', 'Clavá cinco libres antes de la bocina.', 'Pasá por cada marca en orden y definí en el aro.', 'Saltá con espacio para quedarte con el rebote.', 'Perdés por uno. Quedan cinco segundos.', 'Evitá que anoten. Cada recuperación suma.', 'Acercá la pelota al compañero con K. Cuidado con los cortes.', 'Dos contra dos en la calle. El primero a once se queda en cancha.'
];
