export const STEP = 1 / 120, RIM = 12.45, HEIGHT = 3.05, GRAVITY = 14;
export function beyondArc(p:Point,team:number){
    const depth=RIM-(team?-p.x:p.x)
    return depth<1.43?Math.abs(p.z)>=6.6:Math.hypot(depth,p.z)>=6.75
}
export interface Point {
    x: number;
    z: number;
}
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const basket = (team: number) => ({ x: team ? -RIM : RIM, z: 0 });
export const ball = () => ({ x: 0, z: 0, y: 1, vx: 0, vz: 0, vy: 0, contact: 0, drive: 0 });
export type Ball = ReturnType<typeof ball>;
export function launch(b: Ball, p: Point, height: number, duration: number) {
    b.drive=0;b.contact=0
    b.vx = (p.x - b.x) / duration;
    b.vz = (p.z - b.z) / duration;
    b.vy = (height - b.y) / duration + GRAVITY * duration / 2;
}
// La pelota se integra en metros. Solo el cruce descendente del plano suma puntos.
export function flight(b: Ball) {
    b.contact=0
    const last=b.y,oldX=b.x,oldZ=b.z
    const gravity=GRAVITY+b.drive
    b.x += b.vx * STEP;
    b.z += b.vz * STEP;
    b.y += b.vy * STEP - gravity * STEP * STEP / 2;
    b.vy -= gravity * STEP;
    const side = Math.sign(b.x), dist = Math.abs(b.x);
    if (dist >= 13.03 && dist < 13.27 && b.vx * side > 0 && Math.abs(b.z) < 1.13 && b.y > 2.8 && b.y < 4.32) {
        b.contact=2; b.vx *= -.72;
        b.x = 13.02 * side;
    }
    // Sweep the ring plane so a fast dunk cannot skip a contact.
    if(last>=HEIGHT && b.y<HEIGHT){
        const t=(last-HEIGHT)/(last-b.y)
        const dx=oldX+(b.x-oldX)*t-side*RIM,dz=oldZ+(b.z-oldZ)*t
        const rad=Math.hypot(dx,dz)
        b.drive=0
        if(rad<.205)return side
        if(rad<=.38){
            const speed=Math.min(12,Math.hypot(b.vx,b.vy,b.vz))
            const kick=2.55+speed*.36
            b.contact=1
            b.y=HEIGHT+.065
            b.x=side*RIM+dx;b.z=dz
            b.vy=2.55+speed*.43
            b.vx=dx/rad*kick+b.vx*.09
            b.vz=dz/rad*kick+b.vz*.09
        }
    }
    if (b.y < .13) {
        if(b.vy< -2)b.contact=3
        b.drive=0; b.y = .13;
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
