# Actualización 0.2 · Auditoría y plan

Se trabaja sobre la aplicación React/Vite existente. Las capturas iniciales están en checks/antes.jpg y checks/carrera-antes.jpg. En la de escritorio el jugador mide unos 106 px sobre 720, el balón queda tapado, el piso domina el encuadre y las gradas repiten sólidos facetados. La cámara a 11 m, sombras circulares y cabeza de proporción infantil explican buena parte de la diferencia con los objetivos escritos. No llegaron las imágenes externas de referencia. No es posible una comparación directa con la segunda.

La [guía de El Ídolo](https://www.potrerofutbol.ar/el-idolo) describe carreras por semilla, resolución breve de momentos decisivos, decisiones con riesgo y zona de entrenamiento. La conexión interactiva desde Chrome fue denegada. Nuestro diseño usa posesiones contextualizadas y práctica libre separada de la carrera.

1. Preservar el motor estadístico, el contrato de partido, IndexedDB, el menú y la cancha arcade. Migrar versión 3 y validar elegibilidad también en la recepción de resultados.
2. Implementar los seis primeros desafíos, probar entradas, añadir los restantes y verificar imágenes y efectos deportivos.
3. Generar GLB con Blender 4.2 local. Ensayar en la ruta de exhibición, calibrar la cámara y reutilizar el render en todas las modalidades.
4. Verificar las carreras, administración, carga diferida, controles táctiles, métricas y archivo portátil.

## Resultado de las pruebas locales

El director arranca un ciclo con umbral estable. Al resolver un desafío en carrera, el panel conserva el fotograma de resolución mientras IndexedDB recibe el siguiente estado. Continuar descarta esa vista. Las prácticas del menú no afectan la partida. La simulación de dos mitades de once partidos más dos fechas destacadas completa la liga de 24 partidos.

La prueba con semilla 88 recorre 23 temporadas, 208 pruebas breves y 30 especiales completados, con comprobaciones después de serializar. Otras seis semillas verifican la carrera estadística hasta el retiro. En Chrome se recorrió la carrera hasta el modo entrenador sin cargar Three.js. La prueba de recuperación importa una versión 3 en una sesión de prueba, daña el registro principal y comprueba el respaldo y la siguiente escritura. El ensayo táctil comprueba guardado al resolver, salida de una final antes de jugar, resultado de final, estadísticas, retiro e importación. Las pruebas del catálogo alcanzan una resolución por desafío. Una resolución puede ser victoria, derrota o vencimiento del tiempo. La prueba de la copa compuesta no garantiza haber superado las cinco rondas en una única sesión.

El encuadre de ataque de escritorio pasó de alrededor del 15 % en la captura inicial a cerca del 32 % de altura proyectada. El plano de detalle aumenta la escala. En vertical se priorizan el aro y las líneas de pase, por lo que el personaje ocupa menos altura. El HUD reduce las instrucciones a la introducción y a la pausa. La galería checks/revision.html reúne las capturas, condiciones y mediciones.

La edición es local y sigue en desarrollo. El nivel de terminación artística no se considera certificado. Consultá ROADMAP.md y ASSETS.md para ver el alcance pendiente.
