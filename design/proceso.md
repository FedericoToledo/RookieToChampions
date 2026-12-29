# Del atlas al jugador compartido

El objetivo fue usar una malla corporal para el plantel, variar el físico por altura y peso, cambiar las caras y permitir que cada club vista el mismo uniforme con sus propios mapas.

## Qué cambió

| Etapa | Observación y decisión |
| --- | --- |
| [Atlas](atlas) y [kit de ocho vistas](Kit-08-v5) | Los cortes planos deformaban cabezas de perfil y separaban rodillas. Conservamos las láminas y coordenadas como historia. El partido usa una malla continua. |
| [Primera base](history/Ocho-Final.blend) y [V1](history/Plantel-1.blend) | Mantuvimos el rig del FBX. Unimos superficies, cerramos bordes abiertos antes del remallado y transferimos pesos. Separamos cabeza, pelo, camiseta, short, medias y zapatillas. |
| [V2](history/v2.png) | La camiseta quedaba separada de la espalda. Ajustamos los paneles con intersecciones sobre el torso, revisamos las sisas en guardia y modelamos las medias alrededor del tobillo. |
| [V3](history/v3.png) | Normalizamos la escala con altura de referencia de 476 píxeles. La grilla de 10 píxeles permitió revisar cuello, cintura, bajo, medias y suela. Ajustamos el 8 en la zona central de la UV. |
| [V4](history/v4.png) | Incorporamos las muestras de piel y tejido, el despliegue UV del cuerpo y la inspección en T. El archivo uv4.blend conserva Tono, necesario para hornear de nuevo. |
| [V5 descartada](history/v5.png) | La elevación excesiva del trapecio ocultaba el cuello y endurecía la silueta. Conservamos la idea de dibujar volumen muscular en coordenadas de reposo. |
| [V6 aprobada](../player/Plantel6/Hombros.png) | Volvimos a V4 para mantener el cuello visible, elevar ligeramente la zona media y redondear el deltoides. Suavizamos el dibujo y corregimos la separación de los tirantes sobre las clavículas. |

## Receta de la versión actual

1. tools/sculpt.py modifica las coordenadas de reposo y las claves de forma. Conserva la UV de V4 y guarda el triángulo, la posición tridimensional y el tono para cada esquina.
2. tools/bake.cjs usa coordenadas baricéntricas para evaluar el dibujo sobre la superficie. La máscara independiente se combina con el tono y el detalle de la muestra. Se extiende el borde para reducir líneas oscuras a distancia.
3. tools/export.py adapta la camiseta, conserva la base blanca y asigna los mapas. La información de color ya horneada se retira de los atributos de vértice. tools/wire.cjs obtiene las guías directamente del GLB exportado.
4. scripts/plantel.mjs crea los niveles de detalle del partido. El controlador comparte geometría, clona esqueletos y materiales y ajusta Robusto y Delgado también en las prendas.
5. Revisá la [comparación](../player/Plantel6/Grilla.png), los [brazos abiertos](../player/Plantel6/Abiertos.png), la [espalda](../player/Plantel6/Trapecios.png) y la [guardia](../player/Plantel6/Guardia.png). Al modificar animaciones, verificá las manos, el balón y el apoyo de ambos pies en el motor.

## Herramientas y alcance

Las tres skills de esta rama documentan el trabajo después de realizarlo. Se usaron Blender, scripts de geometría y horneado, ImageGen para muestras y caras, Three.js y pruebas en Chrome con Playwright. Se consultó la [guía de materiales PBR](https://www.agskills.dev/EL4CTEO/blender-skills/blender-pbr-materials). Los mapas resultantes y la escena intermedia permiten repetir la última etapa sin instalar esa guía ni volver a generar imágenes.

Las escenas antiguas y las láminas de design/reference sirven para rastrear decisiones. La reconstrucción automatizada empieza en V4 y utiliza las prendas ya diseñadas. No reconstruye desde cero el modelado artístico original a partir del FBX. Los pliegues usan interpolación con amortiguación y no simulan colisiones de tela.
