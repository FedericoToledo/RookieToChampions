# Recursos de Rookie To Champion

## Cartas de carrera

La cuadrícula adicional [cartas-12.png](public/cartas-12.png) contiene 12 escenas de 362 × 362 px. Se generó con ImageGen a partir de la referencia de nueve ilustraciones aportada por el usuario. El juego combina ambas hojas en las cartas de arquetipo y entrenamiento. Los encuadres se ajustan en `src/ui/cardArt.ts`.

Consigna de generación resumida

> Componé una lámina horizontal 4 × 3 con doce ilustraciones cuadradas independientes, sin márgenes, texto ni marcas. Conservá el estilo de cómic deportivo de la referencia, los uniformes negros, la luz de estadio, las pinceladas violetas y azules y la pelota naranja. De izquierda a derecha, ilustrá el gesto final del tirador, la volcada invertida, el pase sin mirar, el tapón, el poste bajo, el festejo del banco, el entrenamiento en la montaña, la cancha en la terraza, el trofeo, la pelota en la red, el cruce entre las piernas y la arenga del capitán.

## Uniformes de la interfaz

La base de tela blanca transparente de 1122 × 1402 en `public/camiseta.png` se generó con ImageGen para este proyecto. La máscara y las capas de relieve en `src/ui/clubs.css` conservan pliegues y costuras. El SVG en `src/ui/Uniform.tsx` agrega franjas, nombre, apellido, dorsal y marca del club. Las variantes de juego son recreaciones. El catálogo incluye distintivos locales y admite escudos en línea desde NBA, ESPN e imágenes de Wikipedia. Ver [fuentes y límites de uso](DATOS.md).

## Plantel 06

El paquete de origen aportado por el usuario está en **player/Plantel6**. La escena Plantel.glb contiene el esqueleto de 65 huesos, las mallas, la guardia y los mapas de piel y tela. Cara1.png, Cara2.png, OchoRemera.png y OchoPantalon.png aportan las variantes. Plantel.blend queda como fuente editable. Kit-08-v5 es un atlas para vistas en dos dimensiones y no interviene en el partido.

Para regenerar los dos GLB ejecutá **npm run plantel** con Chrome y las dependencias instaladas. Después ejecutá **npm run build** y **npm run portable**. El proceso de scripts/plantel.mjs simplifica índices con meshoptimizer, conserva pesos y formas de cada vértice retenido y reduce resolución y tamaño de las texturas con el codificador JPEG del navegador. La carpeta player se usa sólo para lectura.

| Calidad | Archivo en public/models | Triángulos | Tamaño |
| --- | --- | ---: | ---: |
| Alta y media | plantel6.glb | 59.916 | 7,09 MB |
| Baja | plantel6-lite.glb | 28.897 | 2,84 MB |

**src/engine/plantel.ts** comparte las geometrías entre jugadores. Clona materiales y esqueletos, interpola Robusto y Delgado según peso y estatura y actualiza Pliegue y Extension en las dos prendas. Los uniformes de partido usan las UV de Plantel 06 con una textura generada en Canvas. La exhibición usa el conjunto azul 08 entregado. Las caras son variantes del mismo cuerpo.

**src/engine/player.ts** usa los canales de piernas de Guardia en reposo. Para correr, defender, saltar y preparar el tiro genera curvas adaptadas a la orientación original de los huesos. La posición de los brazos combina gestos y cinemática inversa hacia el balón. La suela se aproxima con el tobillo y la punta. Las poses deportivas son procedurales. Puede haber deslizamiento en cambios de dirección o separación de la mano en las alturas extremas. Los modelos anteriores player.glb y player-lite.glb quedan como material de referencia fuera del HTML portátil.

La licencia MIT de Three.js figura en player/Plantel6/Three-License.txt. El paquete no declara una licencia de redistribución de los modelos y mapas. Antes de un lanzamiento comercial se debe confirmar esa autorización.

## Arte de tribuna

`public/models/tribuna.png` se creó con la herramienta integrada ImageGen para las filas lejanas. La textura no identifica a atletas o franquicias reales. El público próximo usa instancias generadas por `src/engine/stands.ts`.

### Instrucción original para ImageGen

Original panoramic sports arena crowd texture for an arcade basketball video game background, very wide landscape 3:1 aspect ratio. The ENTIRE image edge to edge is densely filled with the steep tiered seating of a packed indoor stadium viewed from court level straight across the court, camera pointing at the stands, telephoto lens, horizontally level rows. Photorealistic sports television shot of about 65 tiny adult spectators per row and about 16 rows, many diverse individual people wearing navy, charcoal, white, a scattering of vivid orange shirts, some clapping and some cheering with raised arms, realistic faces. Aisles stairs and black railings at intervals. Cool deep blue black shadows with warm rim light on the fans, dim cinematic detailed stadium lighting, very high contrast, spectators visible. Seats and people extend past all four edges. No court, no players, no floor, no sky, no roof, no horizon, no center of attention, no banners, no flags, no typography, no branding, no visible logos. Consistent density and brightness at both edges for seamless tiling.

## Procedencia y distribución

La portada y los atlas de cartas están registrados en [ART.md](ART.md). Las imágenes generadas se rigen por los términos del servicio de generación aplicables a la cuenta. No se incluyeron recursos gráficos extraídos de otros juegos. Three.js y sus ejemplos se distribuyen bajo MIT. Las fuentes de sistema se solicitan por CSS sin empaquetar los archivos de tipografía. Antes de distribuir comercialmente corresponde revisar los avisos de dependencias y la cadena de derechos del conjunto.
