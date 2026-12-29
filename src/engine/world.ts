export function actor(i: number) { return { i, team: i >> 1, x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, dir: i < 2 ? 1 : -1, energy: 100, delay: 0, action: 'reposo', pose: 0, cool: 0, think: 0, tx: 0, tz: 0, run: 0, hand: 1 }; }
export type Actor = ReturnType<typeof actor>;
