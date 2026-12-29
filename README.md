# Rookie to Champions · Jugadores 3D

La versión aprobada es **Plantel 06**. Esta rama contiene el diseño de los jugadores, el visor y el módulo de animación del partido. El juego completo, la cancha y la carrera quedan fuera de esta entrega.

![Referencia y comprobación de hombros](player/Plantel6/Hombros.png)

## Abrir el jugador

Cloná la rama y abrí `player/Plantel6/Visor.html` localmente en Chrome con WebGL 2. GitHub muestra los archivos HTML como código. La vista funciona sin servidor. Elegí brazos abiertos o reposo, ocultá la remera y revisá la espalda. En Mapas se puede superponer la UV. [Grilla](player/Plantel6/Grilla.html) usa la misma escala en las tres orientaciones.

```sh
git clone --branch design/jugadores-3d https://github.com/FedericoToledo/RookieToChampions.git
cd RookieToChampions
```

## Elegir los archivos

| Necesidad | Archivos |
| --- | --- |
| Editar el modelo | [Plantel.blend](player/Plantel6/Plantel.blend), [referencia](player/modelo.png) y [rig original](player/character.fbx) |
| Ver el maestro en Three.js | [Plantel.glb](player/Plantel6/Plantel.glb), [módulo y ejemplo](player/Plantel6/LEEME.md) |
| Cargar jugadores durante el partido | [Normal](public/models/plantel6.glb) de 59.916 triángulos y [lite](public/models/plantel6-lite.glb) de 28.897 |
| Editar piel | [UV](player/Plantel6/Cuerpo-UV.png), [color](player/Plantel6/Piel.png), [musculatura](player/Plantel6/Musculatura.png), [normales](player/Plantel6/PielNormal.png) y [rugosidad](player/Plantel6/PielRugosidad.png) |
| Cambiar de equipo | [UV de remera](player/Plantel6/Remera-UV.png), [UV de pantalón](player/Plantel6/Pantalon-UV.png) y los PNG blancos y Ocho en la misma carpeta |

## Skills del proyecto

Abrí Codex desde la raíz de esta copia. Para repetir todo el flujo usá las tres skills en orden. Para un cambio puntual elegí la que corresponda.

1. [$plantel-anatomia](.agents/skills/plantel-anatomia/SKILL.md) para proporciones, rig y calce.
2. [$plantel-materiales](.agents/skills/plantel-materiales/SKILL.md) para UV, piel, relieve y ropa.
3. [$plantel-threejs](.agents/skills/plantel-threejs/SKILL.md) para exportación, visor y motor.

[Proceso, referencias y decisiones entre versiones](design/proceso.md)

## Reconstrucción y pruebas

Usamos Node 24, Chrome, Blender 4.2 y las dependencias fijadas en el lockfile. Ejecutá desde la raíz. Para reconstruir el maestro, Blender debe estar en PATH o en la variable de entorno BLENDER con la ruta completa al ejecutable.

```sh
npm ci
npm run rebuild
npm test
npm run visor
npm run smoke
node tools/grid.cjs
```

- `rebuild` parte de la escena intermedia design/uv4.blend. Escribe el candidato y las texturas en work/Plantel6. No aplica las transformaciones otra vez al maestro.
- `test` comprueba rig, claves, mapas, triángulos y compilación de la integración. Si hay un candidato también compara sus mapas byte por byte con los registrados. Un cambio deliberado de arte requiere revisar esas diferencias.
- `visor` empaqueta el maestro registrado en work/Visor.html. `smoke` abre ese HTML y guarda capturas en work. `grid.cjs` toma esas capturas para armar la comparación. Para probar una revisión usá una copia de trabajo separada con el candidato en player/Plantel6.
- `npm run plantel` regenera y **sobrescribe** ambos GLB en public/models a partir del maestro registrado. Se requiere Chrome.

## Motor de partido

Serví public como raíz web. En [plantel.ts](src/engine/plantel.ts), loadAthlete recibe un booleano para baja calidad. En [player.ts](src/engine/player.ts), player recibe escena, plantilla, índice 0–3 y configuración. Devuelve la función que actualiza la pose de cada actor. Los movimientos deportivos se calculan en código. El GLB contiene un solo clip de guardia.

Se incluyeron los contratos mínimos de configuración, actor y textura para poder compilar el módulo fuera del juego. El catálogo de clubes está vacío en esta copia. El juego aporta sus colores y datos mediante src/data/clubs.ts. Al integrar, conservá las implementaciones completas del juego para model, court, world y clubs.

El juego usa nombres de huesos simplificados y mapas internos adicionales. El visor y su módulo usan el maestro. Los dos formatos tienen cargadores diferentes.

## Procedencia

El FBX y modelo.png fueron aportados para el proyecto. [Licencia de Three.js](player/Plantel6/Three-License.txt). Esta entrega no otorga licencias adicionales de terceros. Revisá los permisos de los recursos antes de una distribución comercial.
