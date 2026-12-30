export const STEP = 1 / 120, RIM = 12.45, HEIGHT = 3.05, GRAVITY = 14;
export interface Point {
    x: number;
    z: number;
}
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const basket = (team: number) => ({ x: team ? -RIM : RIM, z: 0 });
export const ball = () => ({ x: 0, z: 0, y: 1, vx: 0, vz: 0, vy: 0 });
export type Ball = ReturnType<typeof ball>;
export function launch(b: Ball, p: Point, height: number, duration: number) {
    b.vx = (p.x - b.x) / duration;
    b.vz = (p.z - b.z) / duration;
    b.vy = (height - b.y) / duration + GRAVITY * duration / 2;
}
// La pelota se integra en metros. Solo el cruce descendente del plano suma puntos.
export function flight(b: Ball) {
    const last = b.y;
    b.x += b.vx * STEP;
    b.z += b.vz * STEP;
    b.y += b.vy * STEP - GRAVITY * STEP * STEP / 2;
    b.vy -= GRAVITY * STEP;
    const side = Math.sign(b.x), dist = Math.abs(b.x);
    if (dist >= 13.03 && dist < 13.27 && b.vx * side > 0 && Math.abs(b.z) < 1.13 && b.y > 2.8 && b.y < 4.32) {
        b.vx *= -.64;
        b.x = 13.02 * side;
    }
    const rad = Math.hypot(dist - RIM, b.z);
    if (last >= HEIGHT && b.y < HEIGHT && rad < .205)
        return side;
    if (Math.abs(b.y - HEIGHT) < .065 && Math.abs(rad - .29) < .085 && b.vy < -.8 && last > HEIGHT) {
        b.vy *= -.52;
        b.y = HEIGHT + .14;
        b.vx = b.vx * .28 + (b.x - side * RIM) * 4;
        b.vz = b.vz * .28 + b.z * 4;
    }
    if (b.y < .13) {
        b.y = .13;
        b.vy = Math.abs(b.vy) * .6;
        b.vx *= .8;
        b.vz *= .8;
    }
    if (dist > 13.85 && b.vx * side >= 0) {
        b.x = side * 13.85;
        b.vx *= -.6;
    }
    if (Math.abs(b.z) > 7.35) {
        b.z = 7.35 * Math.sign(b.z);
        b.vz *= -.6;
    }
    return 0;
}
