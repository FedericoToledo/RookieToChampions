---
name: plantel-materiales
description: Preparar texturas de piel, musculatura, UV, tejido y uniformes intercambiables de los jugadores de RookieToChampions.
---

Usá player/Plantel6 como referencia aprobada. Leé design/proceso.md. Si se requiere una nueva muestra y está disponible imagegen, pedí un escaneo plano sin luces especulares, pliegues, sombra ni silueta. Muestras.png conserva el material generado, piel arriba y tejido abajo. Para repetir la versión actual utilizá las muestras y prendas guardadas.

Trabajá en coordenadas de reposo. tools/sculpt.py emite posiciones por esquina, triángulos, UV y tonos en work/fibers.json. tools/bake.cjs interpola esos valores por texel y dibuja las inserciones musculares antes de hornear color y normales. Conservá la dilatación de 8 píxeles. Musculatura.png tiene gris medio neutro y el resultado ya está integrado. No vuelvas a multiplicarlo sobre Piel.png.

Usá color sRGB y datos lineales para normales y rugosidad. Verificá que el color por vértice no duplique el sombreado horneado. Revisá a distancia de partido y en detalle. Si los poros parecen manchas, reducí el contraste y la escala antes de aumentar resolución.

Para otro equipo conservá la ropa blanca. Usá PNG de 1536 por lado y la UV transparente correspondiente, con frente a la izquierda. Extendé el color fuera de las islas, verificá las franjas y el número al girar y exportá sin la guía. Las bases textiles son entradas del proceso. Regenerá las guías con tools/wire.cjs tras exportar en work/Plantel6. Comprobá ambas prendas con $plantel-threejs.
