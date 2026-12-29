# Plan verificable

Estado de la edición local 0.3.0. Las casillas describen pruebas o flujos concretos. Una casilla verificada no certifica toda la fase.

## 1. Carrera

- [x] Crear, elegir entre cinco posiciones y tres cartas compatibles, entrenar, firmar, simular 24 fechas, jugar eliminatorias, leer el diario y retirarse.
- [x] Conservar partidas en IndexedDB, recargar en el mismo paso, exportar e importar otra ranura. Leer esquemas locales 1, 2 y 3 en el esquema 4.
- [x] Probar seis semillas de 16 a 39 años, totales por partido, lesiones, límites, ranking y continuidad como DT.
- [x] Importar una partida del esquema 3 en Chrome, dañar su registro principal en una base efímera y recuperar el respaldo. Avanzar y recargar la copia reparada.
- [ ] Validar recuperación ante cortes de escritura, conflictos entre varias pestañas y navegadores con almacenamiento limitado.
- [ ] Afinar contratos plurianuales, cesiones con retorno, negociación de cláusulas y topes salariales.

## 2. Motor

- [x] Compilar Three.js como módulo diferido, simular a 120 Hz, comprobar cruces de ambos aros y rebote en tablero. Ejecutar el 2 contra 2 en Chrome.
- [x] Revisar la vista de cancha con personajes articulados, numeración, controles, parquet, aros y gradas en escritorio y emulación táctil.
- [ ] Mejorar contacto entre manos y pelota, protección del balón, bloqueos indirectos, defensa de zona y cambios de marca. Extender las poses a un sistema completo de animación.

## 3. Arcade

- [x] Disputar el cierre de cinco segundos, pausar, reanudar, reproducir los últimos segundos y conservar el resultado.
- [x] Comprobar el lanzamiento con carga, turbo, pases y tres intentos con cinco jueces.
- [ ] Completar diez coreografías distintas de volcada y habilidades exclusivas por arquetipo. Hoy hay variaciones de giro, salto y brazos que se reutilizan entre trucos.
- [ ] Validar mando físico, mezcla de sonido de estadio, repeticiones multicámara y selección libre de compañero.

## 4. Integración

- [x] Comprobar el debut sin cancha 3D y disputar una final 3D con entradas táctiles, recargar después de la bocina y comparar el tanteador con la planilla.
- [x] Probar un entrenamiento 3D desde la carrera y comprobar que no suma partidos. Resolver un desafío de precisión 2D.
- [x] Ejecutar las once reglas del motor hasta el fin reglamentario u objetivo mediante entradas automatizadas.
- [ ] Afinar dificultad y duración con personas. Profundizar el circuito, el concurso de volcadas, los desbloqueos del playground y los escenarios específicos. Probar manualmente cada desafío 2D y 3D.

## 5. Mundo

- [x] Verificar 112 eventos originales en 16 categorías y tabla completa con diferencias de tantos que suman cero.
- [x] Contabilizar ligas, copas, convocatorias, premios y legado. Conservar planteles visitados.
- [ ] Ampliar el draft, las copas y los mundiales a cuadros completos. Hoy las copas y la selección se resuelven en cruces abreviados. Profundizar rivalidades, patrocinadores, fichajes entre terceros, amistades y capítulos de historia.
- [ ] Balancear títulos, rachas, economía y lesiones con más semillas. La clasificación histórica y los récords son locales.

## 6. Dirección

- [x] Pasar a entrenador tras una carrera, asignar minutos, desarrollar juveniles, cambiar de club, recuperar la rotación y definir una final con tiempo muerto.
- [ ] Diferenciar la dirección general de la técnica. Comparten simulación, operaciones y plantel. Faltan contratos individuales a largo plazo, gestión de selecciones y dirección por cuartos.

## 7. Publicación

- [x] Revisar capturas en Chrome de escritorio y emulación de 390 × 844. Compilar TypeScript y ejecutar pruebas de lógica e interfaz.
- [ ] Medir FPS y memoria en teléfonos físicos. Añadir resolución adaptativa, selección automática de niveles de detalle y pruebas en Safari y Firefox.
- [ ] Completar cinemáticas de premiación y despedida, trofeo 3D, accesibilidad y tipografía empaquetada multiplataforma.
- [ ] Verificar instalación limpia desde el registro, revisar licencias antes de publicar y preparar distribución. Cuentas, sincronización y rankings online quedan para la etapa de backend.

## Actualización 0.2 · Estado de aceptación

- [x] A. Inspección de módulos, herramientas locales y capturas del proyecto previo. Consultar UPDATE.md.
- [ ] A. Comparación directa con los dos adjuntos. No llegaron al espacio de trabajo.
- [x] B. Director persistente, seis o siete desafíos, elegibilidad de finales, campus y despedida elegida. Un error de WebGL permite salir y seguir simulando.
- [x] C. Probar en Chrome la entrada y la resolución de los 20 desafíos del catálogo. Verificar un resultado 2D antes de continuar, recargar y comprobar su impacto en la ranura.
- [x] D. Verificar cancha, defensa, lanzamiento, primer plano, volcada y festejo desde la ruta de exhibición. Medir el encuadre y revisar que el HUD deje visible el balón.
- [x] E. Un mismo modelo articulado con dos niveles de detalle, uniforme dinámico, sombras y control de contacto. Reflejos planares en Media y Alta. Animación esquelética, poses e IK compartidas entre las once modalidades.
- [ ] E. Finalizar las correcciones de malla y animación detalladas en ASSETS.md. Ampliar la variedad del público de primera fila, cuerpo técnico, banco y prensa. Completar las transiciones de manos, la anticipación de salto y el aterrizaje. El fuego usa partículas con shader. Quedan humo, electricidad, líneas de velocidad y postprocesado selectivo.
- [x] F. Registrar tiempos de entrada, cuadros por segundo y memoria JS en Chrome de escritorio con dos tamaños y calidades. Los datos están en checks/metrics.json. Los límites de la medición figuran en checks/revision.html.
- [ ] F. Contrastar contra equipos de gama media físicos y medir memoria de GPU. Balancear tiempos y frecuencia de las actividades voluntarias con jugadores. Los porcentajes de interacción son una guía de diseño.


## Clubes reales y camisetas

- [x] Validar la rotación, los dorsales, los rivales y el mercado de los 574 equipos.
- [x] Verificar tablas de 24 fechas en las 12 ligas.
- [x] Probar el catálogo, las camisetas y la elección de equipo en Chrome de escritorio y en vista móvil.
- [ ] Completar los planteles y promedios faltantes con fichas documentadas. Ver [cobertura](DATOS.md).
- [ ] Verificar la disponibilidad real y los permisos de uso de cada escudo y uniforme antes de publicar.


## Integración de Plantel 06

- [x] Generar dos niveles de detalle y validar pesos, formas, UV y 65 huesos.
- [x] Verificar cancha, primer plano, lanzamiento, volcada y festejo en el navegador.
- [x] Adaptar las prendas al perfil, al dorsal y a la liga.
- [ ] Revisar movimientos con estaturas extremas en un teléfono físico y completar clips deportivos de autor.
