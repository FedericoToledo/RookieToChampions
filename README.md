# Rookie To Champion

Juego local, con interfaz rioplatense, simulación de carrera y cancha 3D. Versión de desarrollo 0.3.0.

## Jugar sin servidor

Abrí **Rookie To Champion.html** en Chrome. Contiene el juego, las ilustraciones y el motor 3D. El almacenamiento de archivos locales depende del navegador y de la ubicación del archivo. Para continuar una carrera local, usá el mismo navegador y mantené el archivo en su ubicación original. Para regenerar el HTML ejecutá `npm run build` y después `npm run portable`.

## Jugar en Windows con servidor local

Abrí **JUGAR.cmd** desde la carpeta del proyecto. Inicia Vite Preview en [127.0.0.1, puerto 4173](http://127.0.0.1:4173/) y abre el navegador. Mantené la consola abierta mientras jugás. Usá siempre el mismo navegador, perfil y dirección para acceder a tus partidas. La copia actual del proyecto incluye dependencias y compilación local.

Necesitás Node 24 y un navegador moderno. La cancha requiere WebGL 2. El resto del juego se puede usar sin aceleración gráfica. Si trasladás sólo los archivos fuente, instalá las dependencias con `npm install` y ejecutá `npm run build`. El registro no fue accesible en este entorno. El lockfile se generó sin conexión con los paquetes npm disponibles en Windows. La instalación limpia en otras plataformas sigue pendiente de validación.

## Clubes y camisetas

Entrá en **Clubes** desde la portada. Elegí una liga, un equipo y un jugador para probar la camiseta de local o visitante. La opción **Activar escudos en línea** permite consultar imágenes externas con un distintivo local de respaldo. El catálogo y la carrera funcionan sin conexión. Consultá [DATOS.md](DATOS.md) para ver cobertura, estimaciones y fuentes. Las partidas nuevas se guardan en un espacio independiente.

## Probar la actualización

- Para practicar cualquiera de los 20 desafíos sin modificar tu carrera, entrá en **Partido arcade → Práctica rápida · 2D**.
- En **Ajustes → Hardware** elegí gama baja para priorizar rendimiento, media para equilibrar detalle y fluidez o alta para activar reflejos y sombras suaves. En **Aspecto** podés cambiar la cara de tu jugador.
- Para ver la escena en el HTML portátil, agregá `#cancha` al final de la dirección. Con JUGAR.cmd abierto podés usar [la exhibición gráfica](http://127.0.0.1:4173/dev/graphics-showcase). Los controles permiten elegir la toma y congelar la animación. La exhibición no genera premios.
- [Resumen visual](checks/revision.html) reúne capturas de ejecución, mediciones y pruebas. [ASSETS.md](ASSETS.md) explica cómo preparar los modelos del plantel.

## Controles

- Elegí Jugador y completá las cuatro pantallas. En la prueba de ingreso, los cuatro minijuegos valen 17,5 puntos cada uno. El partido de barrio aporta hasta 30 puntos más. La nota de ingreso determina las ofertas de clubes. Para ganar el campeonato hay que ganar cuatro partidos de la serie final.
- En Lectura del rival y Circuito de cancha podés ganar inteligencia y agilidad. Cada minijuego previo al clásico suma dos tantos al ganador para el marcador inicial. Simular no suma. La dificultad del rival 3D depende de la liga y del ajuste elegido. En el barrio se juega en fácil.
- En Partido arcade, abrí Práctica rápida · 2D y elegí entre 30 minijuegos. El filtro Nuevos muestra los diez últimos.
- Movete con WASD o flechas. J lanza o quita, Espacio salta o tapa y K pasa, pide la pelota o marca al rival. Mantené Shift izquierdo para correr. Para el turbo, tocá dos veces y mantené la segunda pulsación. Soltá J en verde para tirar. Escape pausa.
- En pantalla táctil usá el joystick y los botones de la derecha. En mando estándar usá palanca izquierda, A para tiro, B para pase, X para amague, Y para salto y gatillos superiores para robo y turbo.
- En la carrera, abrí Info para acceder a las herramientas del jugador. En Entrenar podés recuperar una lesión. En Representante se hacen inversiones y se pide un traspaso.
- El juego guarda las carreras de invitados en el navegador y las de usuarios registrados en su cuenta. Desde Partidas podés continuar una carrera guardada. Recargar una partida en curso restaura la última decisión confirmada. Si recargás durante un partido antes de la bocina, volvés al paso que lo lanzó.

## Desarrollo

- `npm run dev` inicia el servidor de desarrollo. El puerto de desarrollo usa un espacio de guardado distinto del lanzador.
- `npm run build` controla tipos y compila en dist.
- `npm test` corre pruebas de reglas y simulación sin interfaz mediante Node.
- `npm run e2e` ejecuta Playwright con Chrome sobre el build. Usa rutas locales de Playwright para servir dist sin conexiones de red y deja capturas en checks.
- Los documentos GAME_DESIGN.md, ARCHITECTURE.md, ROADMAP.md y ART.md detallan mecánicas, decisiones, pendientes y arte. No se configuraron cuentas, servidores de rankings ni servicios de pago.
## Animaciones de Rookie To Champion

Ver [controles, pruebas y limitaciones](ANIMACIONES.md). El laboratorio está en /lab.html con el servidor de desarrollo o la vista previa de Vite.
