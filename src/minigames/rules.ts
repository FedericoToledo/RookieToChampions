export const stations = [{ x: 12, z: -6.95 }, { x: 7.15, z: -5.05 }, { x: 5.1, z: 0 }, { x: 7.15, z: 5.05 }, { x: 12, z: 6.95 }];
export const cones = [{ x: -6, z: -3 }, { x: -2, z: 2.6 }, { x: 2, z: -2.6 }, { x: 6, z: 2.6 }, { x: 9, z: 0 }];
export const tricks = ['Una mano', 'Dos manos', 'Invertida', 'Giro de 180°', 'Giro de 360°', 'Molino', 'Entre las piernas', 'Alley-oop', 'Sobre la marca', 'Impacto máximo'];
export const target = (mode: number) => mode === 3 ? 7 : mode === 10 ? 11 : Infinity;
export const limit = (mode: number) => mode === 1 ? 25 : mode === 4 ? 5 : mode === 2 ? 3 : Infinity;
export function lineup(mode: number) {
    if ([1, 2, 4, 5].includes(mode))
        return [0];
    if ([3, 6].includes(mode))
        return [0, 2];
    return [0, 1, 2, 3];
}
export function judges(accuracy: number, trick: number, success: boolean) {
    return [0, 1, 2, 3, 4].map(i => Math.min(10, Math.round((success ? 5 : 1) + (1 - accuracy) * 3 + (trick + i) % 3)));
}
