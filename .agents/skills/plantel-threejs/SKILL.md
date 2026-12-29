---
name: plantel-threejs
description: Verificar y empaquetar Plantel 06 para Three.js, sus variantes normal y lite, las animaciones de partido y el visor local.
---

Leé README.md y player/Plantel6/LEEME.md. Elegí el flujo según el consumidor. El visor carga Plantel.glb y los PNG de las caras y la ropa. El motor de partido carga public/models/plantel6.glb o plantel6-lite.glb con texturas adicionales internas, huesos sin prefijo y el clip Guardia. No intercambies los cargadores.

Conservá materiales y esqueletos independientes por jugador. Aplicá las formas de peso también a las prendas. En el visor jugador.actualizar(delta) ya avanza el mixer. En el motor las acciones deportivas se crean en src/engine/player.ts.

Ejecutá npm test y, cuando cambies la visualización, npm run visor y npm run smoke. Controlá que las capturas de work correspondan al modelo modificado. Por defecto el visor usa player/Plantel6, mientras npm run rebuild escribe en work/Plantel6. Para probar un candidato usá una copia aislada del repositorio y reemplazá allí los mapas y el GLB antes de generar el visor. Revisá hombros, axilas, cintura, entrepierna y rodillas con camiseta y sin ella. Comprobá la vuelta de brazos abiertos a reposo, las caras y ambos extremos de contextura.

Para publicar los dos niveles de detalle ejecutá npm run plantel sobre el maestro aceptado. Comprobá pesos, claves y recuentos con npm test. El visor de guardia no prueba carreras ni contacto con el balón. Para estos casos probá la integración en el juego y registrá lo que quede pendiente.
