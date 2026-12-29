# Arquitectura y decisiones

Proyecto autónomo en la raíz. Node 24, React 18, TypeScript estricto y Vite. El cliente funciona sin credenciales. Los paquetes se declaran en package.json. En este entorno sin acceso al registro usamos distribuciones npm disponibles localmente y el runner de Node para la lógica. Playwright usa Chrome. La UI mantiene el estado con React y la persistencia se concentra en un adaptador. Animación por CSS y requestAnimationFrame, efectos sonoros sintetizados por Web Audio.

## Límites

- data contiene catálogos, nombres de atributos, pesos, cartas y eventos en español.
- core recibe una instantánea y una decisión. Devuelve otra instantánea con el estado del generador actualizado. No importa React ni Three. Los índices se guardan en vez de volver a sortear al renderizar.
- MatchConfig es el evento de inicio. Un identificador de partida, temporada y etapa vincula MatchResult al único paso que lo acepta. El resultado de un desafío no cuenta como otro encuentro de liga.
- engine se carga con import dinámico. El modelo numérico avanza en pasos fijos, los controles aportan intenciones, el renderizador interpola poses y libera recursos al salir. Las variantes se definen por reglas.
- UI recibe instantáneas. La confirmación deportiva ocurre antes de la animación. Saltear una secuencia o montar de nuevo una vista no concede beneficios.
- El backend futuro podrá almacenar partidas versionadas y validar resultados. El cliente local no garantiza rankings competitivos fiables.

## Modelo de dominio previsto

| Agregado | Campos y relaciones |
| --- | --- |
| Partida | versión, id, revisión, semilla, modo, perfil, año, edad, etapa, índices de cartas, evento, contrato, historial, economía, mundo y carrera de DT |
| Perfil | nombre, apellido, apodo, país, ciudad, fecha deportiva de inicio, altura, peso, dorsal, mano, piel, pelo, calzado, accesorios, posición, club, duración y estilo |
| Desarrollo | mapa de 30 enteros 1…99, media ponderada derivada, arquetipo, potencial privado, experiencia, forma, fatiga, moral, lesión, química, adaptación, fama e idolatría |
| Mundo | ligas con país y nivel, clubes con identidad y calidad, integrantes con edad, posición, vínculo, minutos, retirados, rival y entrenador |
| Temporada | fecha, tabla de victorias y derrotas, clasificación, series, convocatoria, partidos y totales por competición, premios, gastos e ingresos |
| Planilla | id, rival, fase, tantos de ambos, puntos, rebotes, asistencias, robos, tapas, triples, dobles y triples dobles, participación |
| Contrato | equipo, procedencia, rol, sueldo mensual, plazo, minutos y objetivos. Una firma cambia el club y los vínculos |
| Evento | clave, grupo, condición, peso, texto, opciones y cambios inmediatos o diferidos con año de cobro |
| Patrimonio | saldo, salario, patrocinio, propiedades, mejoras y cosméticos. Registros locales de desafíos separados |
| Partido | configuración, nivel, duración, jugadores, atributos, identidad visual, tanteador inicial. Resultado final con planilla individual y puntos del desafío |
| Cancha | reloj, posesión, pelota con posición y velocidad 3D, actores con acción y objetivo, energía, salto, racha, estadísticas, memoria de repetición |
| Legado | temporadas cerradas, récords, logros, campeonatos, premios, clasificación histórica y continuación deportiva |
| Dirección | club, rol, presupuesto, fichajes, táctica, minutos, desarrollo, resultados y títulos propios |

Las interfaces ejecutables definen la versión persistida. ROADMAP distingue el alcance actual del modelo previsto. La copia anterior permite recuperar un guardado dañado. Importar genera una ranura nueva.

## Implementación local 0.3.0

La estructura agrupa módulos por responsabilidad para evitar carpetas vacías. Las rutas son relativas a src.

| Archivo | Responsabilidad |
| --- | --- |
| core/model.ts | Contratos de dominio, miembros, temporadas, resultados, semilla LCG |
| core/GameFlowDirector.ts | Calcula desafío, importancia, elegibilidad, contador y token. Valida resultados y arma la planilla parcial de una posesión 2D |
| minigames/rapid y ui/Quick.tsx | Catálogo, reglas, tablero SVG, entradas y animación de veinte desafíos sin importar el motor WebGL |
| engine/camera.ts, stands.ts y showcase.ts | Encuadre por estado, instancias de público y tomas de verificación |
| core/career.ts | Transiciones de temporada, cambios de atributos, economía, premios, retiro y dirección |
| core/simulation.ts | Media, planillas, riesgo, series y puente de resultados |
| core/competition.ts | Calendario de rivales, cruces del resto de los clubes y tabla |
| core/contracts.ts | Mercado, importes, minutos y planteles por club visitado |
| core/save.ts | Cola de escritura, respaldo y validación en IndexedDB |
| data/catalog.ts y data/events.ts | Cartas, posiciones, estadísticas y dilemas |
| data/clubs.ts, season26.ts, players26.ts y nba.ts | Identificadores, ligas y datos documentados de los planteles |
| core/squads.ts | Producción determinista de fichas y rotaciones iniciales por club |
| ui/Clubs.tsx, Uniform.tsx y badges.ts | Explorador, composición de indumentaria y consulta opcional de escudos |
| engine/world.ts y engine/physics.ts | Movimiento y decisiones de los actores, resolución de posesión y trayectorias |
| engine/renderer.ts, court.ts y player.ts | Escena, geometría, poses, cámara y efectos |
| engine/controls.ts y engine/Match.tsx | Entradas, reloj acumulador, pausa, HUD y repetición |
| minigames/rules.ts | Integrantes, posiciones, límites y puntajes de variantes |
| ui y main.tsx | Vistas de React, selección de partida, sonido y enrutamiento local |

La revisión 4 guarda el contador, umbral, último desafío, número de ciclo y un historial con formato, tipo de prueba, temporada, etapa y resultado. Los archivos anteriores arrancan un ciclo sin reconstruir jugadas que no se registraban. La revisión 3 guarda planteles de equipos visitados, duelos y el tiempo muerto en curso. La revisión 2 incorporaba consecuencias pendientes e historial de entrenador. Las migraciones internas no importan bases de otros juegos.

### Índices estables

El orden de skills, teams, training, archetypes y events es parte del formato. Agregar al final o migrar índices antes de reordenar. Las estadísticas usan partidos, tantos, rebotes, asistencias, robos, tapas, triples, dobles-dobles, triples-dobles, títulos y MVP. El motor sólo aporta las acciones del tramo controlado. El marcador recibido ya incluye la ventaja inicial. En desafíos de entrenamiento el motor de carrera consume el puntaje y mejora la habilidad sin registrar otro partido.

### Persistencia y pruebas

La clave de partido usa id de ranura, temporada, etapa, cantidad de partidos, despedida y longitud del historial de desafíos. Cuando se confirma el resultado cambia la clave y se ignora un segundo envío. Las cartas y eventos se guardan al entrar al paso. Se conservan la revisión actual y la última copia válida en una transacción. La ranura activa se recuerda en sessionStorage. La tienda, preferencias, récords y fichas son locales al origen del navegador. La repetición conserva aproximadamente los últimos 3,5 segundos en memoria y no reejecuta la simulación.


## Revisión 5 de guardado

Las partidas de clubes reales usan un espacio nuevo en IndexedDB, `leyenda-clubes-26`. No se lee la biblioteca anterior al iniciar. Si el usuario importa un archivo antiguo de forma explícita, `migrateClubs` transforma los identificadores antes de validar la partida. Los índices en `season26.ts` tienen orden estable. Cambiar el orden de las filas requiere una revisión del esquema. Las fuentes de datos y las reglas de aproximación figuran en [DATOS.md](DATOS.md).


## Plantel 06

El modelo se prepara fuera del juego con scripts/plantel.mjs. El motor de partidos carga una variante según la calidad, comparte geometrías y aplica por jugador las opciones del perfil. El selector de cara acepta 0, 1 o 2. En guardados sin ese campo se usa 0. El formato sigue siendo la revisión 5. Las decisiones y los minijuegos rápidos permanecen independientes de Three.js.
