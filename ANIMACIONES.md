# Rookie To Champion · Animación arcade · guía de integración

## Ejecución

Usar Node 24 y las dependencias del proyecto. Ejecutar `npm run dev` desde Basketjs y abrir la dirección que muestra Vite. El partido está en `/` y el laboratorio independiente en `/lab.html`. Para producción ejecutar `npm run build` y `npm run preview`. Se generan las dos entradas en dist. Para generar la versión autónoma Rookie To Champion.html ejecutar npm run portable después de compilar. La versión con el nombre anterior se conserva por separado. La base de guardado del juego no cambió. Al abrir un HTML local con otro nombre Chrome puede usar otro almacenamiento.

## Controles

* En el concurso de volcadas, L recorre los siete trucos anteriores y las veinte especiales. Mantener J y soltar en rango. El concurso conserva el criterio de distancia y el jurado. Si no hay espacio para el apoyo en el tablero, se elige Power Slam.
* En partido arcade, entrar con velocidad mayor a 7 y habilidad de volcada de al menos 70 habilita la selección ponderada. La selección evita las tres últimas variantes y restringe la patada según distancia y presión. Shift + K inicia un pase aéreo si el compañero está en el suelo, a menos de 2,8 m del aro y menos de 8 m del pasador.
* Con posesión, L cruza, L con movimiento lateral baja el balón y Shift + L lo mueve por detrás. Son trayectorias procedurales y la separación de los muslos aún requiere verificación.
* En el laboratorio, seleccionar una especial en la lista para abrir sus curvas. El arrastre de cámara permite orbitar, desplazar y acercar. El recorrido naranja muestra el balón y el verde la pelvis. Las rotaciones se expresan en vueltas con signo, altura en metros del origen del actor, tiempos en segundos y suspensión como fracción. Guardar escribe en localStorage por ID. Restaurar vuelve a los valores del código. El partido toma los valores de acro.ts y no importa automáticamente los ajustes locales.
* El laboratorio admite salidas de 0,6 a 6,5 m y ángulos de ±90 grados. La opción de ensayo omite el límite normal de distancia y la sustitución automática de la patada. Desactivar el ajuste al aro permite medir el efecto de perder la corrección horizontal. Los saltos largos de ensayo no amplían el alcance de tiro del partido.

### Controles adicionales con posesión

En partido arcade y modalidades 3, 7 y 10, usar el teclado mientras el jugador está en el piso. Estas variantes son opcionales. Los botones táctiles originales conservan su función.

| Tecla | Movimiento |
| --- | --- |
| 1 / 2 | Doble cruce / hesitation |
| 3 / 4 | Medio giro con retorno / vuelta completa |
| 5 / 6 | Paso atrás / finta de tiro |
| 7 / 8 | Finta de pase / proteger el balón |

Mantener el modificador al pulsar K o al soltar J. El tiro modificado evita la selección automática de volcada.

| Modificador | K · Pase | J · Tiro |
| --- | --- | --- |
| Ninguno | Pecho | Contextual |
| Z | Picado | Fadeaway |
| X | Alto | Paso atrás |
| C | Una mano | Gancho |
| V | Por detrás | Bandeja derecha |
| B | En salto | Bandeja izquierda |
| N | Pecho | Bandeja invertida |

En el laboratorio, después de las volcadas aparecen las secuencias de carrera, giros, manejo, pases y tiros. La cámara acompaña la carrera para ver las manos. El jugador en el laboratorio de pases usa un receptor simulado por World que no se dibuja.

## Defensa, carrera y salto

El laboratorio incluye Defensa baja, Trote, Salto vertical, Salto en carrera y Salto con turbo. El control Salto permite ensayar valores de 1 a 99 sin modificar el personaje guardado. Las muestras de carrera siguen al jugador con la cámara. La medición en metros indica la elevación de la raíz, no la altura de las manos.

En partido, Espacio activa el salto. Desde parado el impulso es vertical. En movimiento se conserva parte de la velocidad de entrada, con control en el aire reducido. El salto normal usa una carga de entre 0,106 y 0,17 s, flexión y extensión coordinadas, rodilla adelantada al correr y recepción amortiguada. Tiros y pases en salto acortan la preparación para respetar la salida del balón. Las volcadas conservan las curvas acrobáticas específicas.

El módulo athletics.ts toma los atributos de carrera descontada la fatiga. Salto y energía determinan la altura, Aceleración acorta la preparación, Velocidad modifica el desplazamiento y Agilidad acorta la recuperación. El entrenamiento también afecta el gasto de turbo, los pases, la tolerancia al soltar el tiro, el robo, la resistencia al contacto, el bloqueo y los rebotes. Para rivales se usa la potencia del club, con ajustes de −9, 0 o +9 por dificultad y diferencias de rol. Si el equipo no figura en el catálogo se usa una base de 70. No se iguala al rival con el nivel del usuario. En partida rápida se mantienen los atributos base del modo.

Con energía completa, una prueba en carrera sin turbo y entrada constante dio estos resultados. Cada fila varía todos los atributos del jugador al mismo tiempo.

| Atributos | Altura | Avance en vuelo | Tiempo de vuelo |
| --- | --- | --- | --- |
| 30 | 0,52 m | 2,14 m | 0,55 s |
| 95 | 0,97 m | 4,93 m | 0,75 s |
| 95 desde parado | 0,97 m | 0 m | 0,75 s |

## Tribuna

crowd.ts dibuja seis imágenes 2D en una sola textura al cargar el partido. Las primeras tres alternan a 3 cambios por segundo. Durante los 1,65 s posteriores a un enceste, robo o intercepción, las últimas tres alternan a 7 cambios por segundo. El motor registra el tiempo restante en las repeticiones. stands.ts conserva la imagen superior, luces, escaleras y estructura del estadio. Se eliminaron las mallas individuales del público y los asientos instanciados. El modo callejero conserva su entorno sin tribuna.

## Diseño

- `src/engine/world.ts` conserva la autoridad del partido a 120 Hz. Controla posesión, tiro, bloqueo, contacto entre actores, selección, rebotes y marcador. El cruce descendente se comprueba en `physics.ts`. La puntería conserva la desviación según habilidad, presión, energía y velocidad.
- `dunk.ts` define la referencia, el vuelo retenido, los puntos del aro y las curvas de entrada. El tiro de referencia suelta a los 48 pasos. La pelota vuela libre hasta el aro después de soltarse.
- `acro.ts` contiene la biblioteca indexada desde 10 hasta 29, curvas por variante, rotación acumulada, postura y recorrido del balón. El tiempo de caída se obtiene del integrador discreto. El pivote está a un metro sobre la raíz. La rotación se evalúa antes de corregir los brazos. El rebote de tablero usa una curva con contacto en el plano frontal desplazado por el radio del balón. La recepción en ensayo emplea un origen de pase predefinido.
- `DunkEvents` registra hitos programados y añade el resultado real de anotación o bloqueo. Los tiempos previstos de apoyo y recuperación no son sensores de colisión. La simulación conserva el control de la liberación y de la anotación.
- `hands.ts` construye la orientación de cada palma con los huesos del índice, medio y meñique. La rotación del codo se expresa en el espacio del brazo. La mano libre sigue el antebrazo con los dedos curvados en tres falanges. Durante el pique cambia el eje de la palma. El contacto con el balón o el aro tiene prioridad sobre la pose de carrera.
- `handling.ts` comparte las fases de giro, cambio de mano y desplazamiento del balón. Los pases tienen 0,10 s de preparación antes del vuelo libre. El picado divide la trayectoria en dos tramos con contacto a 13 cm del piso.
- `player.ts` adapta la pose de enlace de Plantel 06. Usa el mezclador de Three.js, pasos por distancia, contrarrotación, respuesta amortiguada a la aceleración, IK analítica de dos segmentos y referencias en ToeBase y HandMiddle1. El bloqueo de pie se suelta por altura, fase, alcance o discontinuidad temporal. El modelo debe tener los mismos nombres y jerarquía de huesos.
- `Match.tsx` aplica la pausa de impacto en movimiento completo antes de acumular pasos de física. `renderer.ts` anima tablero y aro. `lab.ts` evalúa World y player cada dos pasos y guarda transformaciones para reproducir en ambas direcciones a 60 muestras por segundo. Cambiar una curva vuelve a evaluar la secuencia.
- Las mediciones I/D están en centímetros redondeados. En liberación representan distancia del hueso de referencia al centro menos radio. Un signo negativo indica penetración. La mano libre puede tener valores grandes. Entre seis y nueve cuadros después de soltar, se mide distancia al objetivo del aro. La medición no certifica la superficie de toda la malla.

## Validación

Ejecutar `npm test`. Después de `npm run build`, ejecutar individualmente con Node los scripts de navegador de tests. Requieren Chrome.

| Prueba | Resultado observado |
| --- | --- |
| npm test | 71 pruebas aprobadas, incluidas las 11 modalidades |
| dunk.test.mjs | 120 combinaciones de referencia, dos aros, dos manos dominantes y cruce único con puntería centrada |
| acro.test.mjs | 20 movimientos por 7 salidas, 140 ensayos, marcador, eventos, aterrizaje, distancia al tablero del balón, bloqueo, pase, sustitución y recorrido angular |
| athletics.test.mjs | Salto, diferencias por entrenamiento y rival, impulso único y festejos ante tres eventos |
| motion.mjs | 28 capturas de postura, carrera y saltos en varias fases |
| hands.mjs | Ocho ciclos de 121 muestras, ambas manos. Se verificó que la normal de la palma no apunte hacia arriba y que la base del dedo medio no se levante de forma excesiva. Se capturaron además 22 variantes de manejo, pases y tiros |
| handling.test.mjs | Ocho movimientos con posesión, cinco pases modificados y seis lanzamientos modificados |
| lab.mjs | Cuatro apariencias en la referencia de dos manos. A 1,8 m y 0 grados, error redondeado de 0 cm al soltar y al agarrar. Avance y retroceso |
| lab-acro.mjs | 20 especiales en Chrome, muestra frontal, mano activa a menos de 3 cm en liberación, puntuación y persistencia de ajustes |
| arcade.mjs y contests.mjs | Partido, pausa, repetición, concursos y regreso al menú |
| animation-fps.mjs | Muestra de 5 s, Chrome sin ventana, 1200 × 720, calidad baja, carrera con turbo. 50,95 FPS promedio, mediana 16,7 ms y percentil 95 de 16,8 ms. Mide requestAnimationFrame y no tiempo de GPU |

## Referencias y límites

Se revisaron textos y muestras de las 15 demostraciones de [Monkey](https://zerowing.in/monkey/), en particular apoyo de la punta, torsión, anticipación, inercia y corrección del contacto. Se consultaron el [catálogo de recursos](https://github.com/gamedev-skills/awesome-gamedev-agent-skills), [locomoción procedural en Three.js](https://github.com/PabloMesquida/three-procedural-locomotion), [Motion Matching y su licencia MIT](https://github.com/orangeduck/Motion-Matching/blob/main/LICENSE), [movimientos deportivos de CMU](https://mocap.cs.cmu.edu/search.php?maincat=4&subcat=1) y [condiciones de Mixamo](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html). La portada de Mixamo no devolvió contenido legible y el chat enlazado no fue accesible. No se incorporaron clips, modelos ni código descargados. Se reutilizó Three.js 0.169.0 con licencia MIT y los modelos locales existentes.

Quedan pendientes la medición de deslizamiento de pies en secuencias completas, colisiones de toda la malla, rendimiento durante partidos completos, equivalencia de todos los contactos en cada altura y ángulo, retargeting a otras jerarquías y pulido de las transiciones. La reacción a choques es articular y direccional. No hay un ragdoll activo ni una biblioteca completa de caídas y levantadas. Falta verificar penetraciones en el cambio entre piernas y por la espalda, transiciones de muñeca en fintas y todas las variantes contra defensores. El laboratorio aún no cubre la defensa. Faltan comparación histórica, colisionadores y edición individual de todos los eventos. La inspección visual fue por muestras, sin una línea base de FPS previa.
