# Plantel 06

Abrí Visor.html en Chrome con WebGL 2. El botón Blanco recupera el uniforme base. El selector Uniforme 08 vuelve a cargar los mapas del ejemplo. Elegí Postura para comparar los brazos en reposo y abiertos. Ver musculatura oculta la camiseta. Mapas permite ver las texturas de piel y del equipo 08 con su UV. La cámara del visor es ortográfica.

## Integración

Copiá los archivos GLB y PNG a /Plantel6/ e importá el módulo en tu aplicación con three instalado.

    import {cargarPlantel} from './plantel.mjs'
    const crear = await cargarPlantel('/Plantel6/')
    const jugador = await crear({alturaCm:195,pesoKg:91,cara:0})
    scene.add(jugador.modelo)
    await jugador.cambiarEquipo({
      remera:'/Plantel6/OchoRemera.png',
      pantalon:'/Plantel6/OchoPantalon.png'
    })
    // En el bucle de render, con delta en segundos
    jugador.actualizar(delta)

Llamá a crear para cada jugador. Las instancias comparten geometría, con esqueletos y materiales de uniforme independientes. Las caras disponibles son 0, 1 y 2. La altura se aplica como escala uniforme y el peso interpola las formas corporales y ambas prendas. Usá cambiarEquipo() sin argumentos para volver a blanco. El GLB solo carga la base blanca. Elegí los mapas Ocho en Blender desde los nodos de textura de las prendas para ver el equipo de muestra.

## Arte y pruebas

Los dos PNG de ropa blanca y las variantes Ocho usan mapas de 1536 × 1536. Frente a la izquierda y espalda a la derecha. Los PNG terminados en -UV muestran la malla. Cambió la distribución desde V2. Redibujá los diseños de equipo sobre las plantillas nuevas. El dorsal está impreso en OchoRemera.png.

El cuerpo usa Cuerpo-UV.png y Piel.png a 2048 × 2048. Para editar, superponé la UV transparente y ocultala al guardar el color. En las prendas usá Remera-UV y Pantalon-UV. Las normales y la rugosidad son mapas de datos lineales, derivados de muestras generadas. La piel y la ropa tienen mapas de color sRGB. El visor utiliza los mapas incorporados al GLB y el uniforme de muestra. La postura de brazos abiertos se obtiene del esqueleto en reposo técnico. La guardia es la única animación. No se probaron saltos ni carreras. Este paquete conserva la calidad de edición y necesita optimización para móviles.

Musculatura.png es el dibujo de volumen independiente, con gris medio neutro. El sombreado ya está integrado en Piel.png y PielNormal.png. Para verlo elegí Musculatura en Mapas. Grilla.html compara la referencia y las capturas a la misma escala. Las capturas usan el jugador base de 195 cm y 91 kg.
