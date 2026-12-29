---
name: plantel-anatomia
description: Ajustar el cuerpo compartido, hombros, rig y calce de Plantel 06 en Blender a partir de modelo.png. Usar para cambios de proporción o intersección de prendas.
---

Trabajá desde la raíz de RookieToChampions. Consultá design/proceso.md para conocer las correcciones aceptadas y los descartes. Para reproducir la versión aprobada usá design/uv4.blend y tools/sculpt.py. Para retoques manuales abrí una copia de player/Plantel6/Plantel.blend, que ya tiene los cambios aplicados. Evitá aplicar la escultura dos veces.

Medí en proyección ortográfica a la misma altura. Compará mandíbula, base del cuello, deltoides, cintura, bajo, borde de medias y suela. En esta referencia el cuello queda visible y el deltoides redondeado sobresale lateralmente. Si parece encogido, comprobá el tirante y la posición del hombro antes de subir el trapecio. Revisá frente, perfil y espalda en reposo y con los brazos abiertos. Separá el ajuste de la prenda del de la piel.

Preservá los 65 huesos y los pesos. Desplazá Basis y todas las claves de cada vértice con el mismo delta. Controlá Robusto y Delgado en cuerpo y ropa simultáneamente. En tools/export.py se ajustan las clavículas de la camiseta antes de exportar.

Para regenerar, seguí README.md. Si cambia la topología o la UV, continuá con $plantel-materiales. Antes de entregar revisá con $plantel-threejs.
