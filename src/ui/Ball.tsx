import { useEffect, useRef } from 'react';
// Esfera pequeña proyectada en perspectiva ortográfica para evitar cargar WebGL en el menú.
export function Ball() {
    const ref = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const ctx = ref.current!.getContext('2d')!;
        const size = 80, frame = ctx.createImageData(size, size);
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
                        const seam = Math.min(Math.abs(a), Math.abs(y), Math.abs(b), Math.abs(Math.abs(a) - .68 - .21 * y * y));
                        const light = seam < .046 ? .08 : .72 + .45 * z - .21 * y - .17 * x;
                        const i = 4 * (row * size + col);
                        frame.data[i] = 255 * light;
                        frame.data[i + 1] = 98 * light;
                        frame.data[i + 2] = 19 * light;
                        frame.data[i + 3] = 255;
                    }
                ctx.putImageData(frame, 0, 0);
            }
            id = requestAnimationFrame(draw);
        }
        draw(1);
        return () => cancelAnimationFrame(id);
    }, []);
    return <span className="ballLogo"><canvas ref={ref} width="80" height="80"/></span>;
}
