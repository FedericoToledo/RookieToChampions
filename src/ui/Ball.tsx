import {ballFile} from '../engine/ballFile'
import { useEffect, useRef } from 'react';
// Esfera pequeña proyectada en perspectiva ortográfica para evitar cargar WebGL en el menú.
export function Ball() {
    const ref = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const ctx = ref.current!.getContext('2d')!;
        const size = 80, frame = ctx.createImageData(size, size);
        const image = new Image()
        let pixels: Uint8ClampedArray
        image.onload = () => {
            const surface = document.createElement('canvas')
            surface.width = 320
            surface.height = 160
            const source = surface.getContext('2d')!
            source.drawImage(image,0,0,320,160)
            pixels = source.getImageData(0,0,320,160).data
            draw(1)
        }
        image.src = (globalThis as typeof globalThis & {ldbModels?:Record<string,string>}).ldbModels?.[ballFile] ?? '/models/'+ballFile
        let id = 0, last = 0;
        function draw(t: number) {
            if (t - last > 33 || !last) {
                last = t;
                const angle = document.body.dataset.motion === 'Completa' ? t * .00085 : .8;
                const cs = Math.cos(angle), sn = Math.sin(angle);
                for (let row = 0; row < size; row++)
                    for (let col = 0; col < size; col++) {
                        const u = (col - 39.5) / 39, v = (row - 39.5) / 39, r = 1 - u * u - v * v;
                        if (r < 0)
                            continue;
                        const x = .866 * u + .5 * v, y = .866 * v - .5 * u, z = Math.sqrt(r), a = x * cs - z * sn, b = x * sn + z * cs;
                        const longitude = Math.floor(320*(.5+Math.atan2(a,b)/(2*Math.PI)))%320
                        const latitude = Math.min(159,Math.floor(160*(.5+Math.asin(y)/Math.PI)))
                        const sample = 4*(latitude*320+longitude)
                        const light = .68+.54*z-.23*y-.18*x
                        const i = 4*(row*size+col)
                        for(let c=0;c<3;c++) frame.data[i+c]=pixels[sample+c]*light
                        frame.data[i + 3] = 255;
                    }
                ctx.putImageData(frame, 0, 0);
            }
            id = requestAnimationFrame(draw);
        }
        return () => { image.onload=null; cancelAnimationFrame(id) }
    }, []);
    return <span className="ballLogo"><canvas ref={ref} width="80" height="80"/></span>;
}
