import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {audience} from './stands'
import * as T from 'three';
import { HEIGHT, RIM } from './physics';
import { cones } from '../minigames/rules';
export const pi = Math.PI;
export function texture(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    paint(canvas.getContext('2d')!);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
}
export function label(text: string, bg: string, fg = 'white', size = 74) {
    return texture(512, 128, c => { c.fillStyle = bg; c.fillRect(0, 0, 512, 128); c.fillStyle = fg; c.font = size + 'px Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 256, 67, 500); });
}
function courtTexture(street: boolean, international: boolean,team:string,club:string) {
    return texture(2048, 1024, c => {
        const paint = street ? '#234858' : international ? '#075ebd' : '#242638', accent = street ? '#36ebda' : international ? '#78dcff' : club;
        c.fillStyle = paint;
        c.fillRect(0, 0, 2048, 1024);
        c.translate(1024, 512);
        c.scale(62, 62);
        for (let j = -30; j < 30; j++)
            for (let i = -9; i < 9; i++) {
                const x = i * 1.97 + (j % 2) * .96, z = j * .25, l = street ? 36 : 61;
                c.fillStyle = 'hsl(' + (street ? 212 : 31) + ' ' + (street ? 10 : 57) + '% ' + (l + Math.random() * 10) + '%)';
                c.fillRect(x, z, 1.97, .25);
                c.fillStyle = '#381c1622';
                c.fillRect(x, z, 1.97, .008);
                c.fillRect(x, z, .01, .25);
                for (let k = 0; k < 15; k++) {
                    c.fillStyle = k%2?'#fff5d51a':'#59301911';
                    c.fillRect(x, z + Math.random() * .24, Math.random() * 1.97, .008);
                }
            }
        c.lineWidth = .062;
        c.strokeStyle = 'white';
        function circle(x: number, y: number, r: number, start = 0, end = pi * 2) { c.beginPath(); c.arc(x, y, r, start, end); c.stroke(); }
        c.strokeRect(-14, -7.5, 28, 15);
        c.fillStyle = 'white';
        c.fillRect(-.03, -7.5, .06, 15);
        for (const side of [1, -1]) {
            c.save();
            c.scale(side, 1);
            c.fillStyle = paint;
            c.fillRect(8.2, -2.45, 5.8, 4.9);
            c.fillStyle = accent;
            c.fillRect(13.72, -2.45, .26, 4.9);
            c.strokeRect(8.2, -2.45, 5.8, 4.9);
            circle(8.2, 0, 1.8);
            circle(RIM, 0, 1.28, pi / 2, pi * 1.5);
            circle(RIM, 0, 6.75, pi * .568, pi * 1.432);
            c.fillStyle = 'white';
            for (const s of [-1, 1]) {
                c.fillRect(11.02, s * 6.6, 3, .06);
                for (let i = 0; i < 4; i++)
                    c.fillRect(9.1 + i * 1.1, s * 2.45, .06, s * .19);
            }
            c.restore();
        }
        c.fillStyle = paint;
        c.beginPath();
        c.arc(0, 0, 2.13, 0, 2 * pi);
        c.fill();
        c.strokeStyle = accent;
        c.lineWidth = .12;
        circle(0, 0, 1.96);
        c.save();
        c.rotate(-.15);
        c.fillStyle = 'white';
        c.textAlign = 'center';
        c.font = '1.5px Impact, sans-serif';
        c.fillText('RTC',0,.37,3.2)
        c.font='.35px Impact, sans-serif';c.fillStyle=accent;c.fillText(team.toUpperCase(),0,1.03,2.7)
        c.restore();
        const glow = c.createLinearGradient(-7, -7, 7, 7);
        glow.addColorStop(0, '#ffffff03');
        glow.addColorStop(.38, '#ffffff36');
        glow.addColorStop(.53, '#ffffff05');
        glow.addColorStop(1, '#fff2');
        c.fillStyle = glow;
        c.fillRect(-14, -7.5, 28, 15);
    });
}
export function sphereMap() {
    return texture(512, 256, c => {
        c.fillStyle = '#ff7018';
        c.fillRect(0, 0, 512, 256);
        for (let i = 0; i < 15000; i++) {
            c.fillStyle = '#2510012b';
            c.fillRect(Math.random() * 512, Math.random() * 256, 1.8, 1.8);
        }
        c.strokeStyle = '#301816';
        c.lineWidth = 5;
        for (let i = 0; i < 4; i++) {
            c.beginPath();
            c.moveTo(i * 128, 0);
            c.lineTo(i * 128, 256);
            c.stroke();
        }
        for (const n of [0, 1]) {
            c.beginPath();
            for (let x = 0; x < 513; x += 2)
                c.lineTo(x, 128 + n * 73 * Math.sin(x * pi / 128));
            c.stroke();
        }
        c.fillStyle='#21140f';c.font='italic 900 18px Arial';c.fillText('VOLTA',157,93)
    });
}
export function court(scene: T.Scene, mode: number, low: boolean, international: boolean, team:string,club:string) {
    const street = mode === 10, orange = international ? '#58ceff' : street ? '#1de0c7' : '#ff6017';
    const grain=texture(512,512,c=>{
        c.fillStyle='#808080';c.fillRect(0,0,512,512)
        for(let i=0;i<1700;i++){c.fillStyle=i%2?'#fff2':'#0002';c.fillRect(Math.random()*512,Math.random()*512,Math.random()*116,1)}
    })
    grain.colorSpace=T.NoColorSpace;grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(5,6)
    const floor=new T.Mesh(new T.PlaneGeometry(33.03,16.52),new T.MeshPhysicalMaterial({map:courtTexture(street,international,team,club),roughness:.72,roughnessMap:grain,bumpMap:grain,bumpScale:.0015,clearcoat:.34,clearcoatRoughness:.27}))
    floor.receiveShadow=true
    floor.rotation.x = -pi / 2;
    scene.add(floor);
    const cube = new T.BoxGeometry(), mats = new Map<string, T.Material>();
    function mat(color: string) { if (!mats.has(color))
        mats.set(color, new T.MeshStandardMaterial({ color })); return mats.get(color)!; }
    function box(x: number, y: number, z: number, w: number, h: number, d: number, m: string | T.Material) {
        const mesh = new T.Mesh(cube, typeof m === 'string' ? mat(m) : m);
        mesh.scale.set(w, h, d);
        mesh.position.set(x, y, z);
        scene.add(mesh);
        return mesh;
    }
    const line = (points: T.Vector3[], color: string) => { const l = new T.Line(new T.BufferGeometry().setFromPoints(points), new T.LineBasicMaterial({ color })); scene.add(l); return l; };
    const rims: T.Group[] = [],boards:T.Mesh[]=[];
    const padArt=texture(512,768,c=>{
        c.fillStyle='#151c2b';c.fillRect(0,0,512,768)
        c.fillStyle=orange
        c.beginPath();c.moveTo(0,0);c.lineTo(250,0);c.lineTo(20,768);c.lineTo(0,768);c.fill()
        c.fillStyle='#fffe';c.font='italic 130px Impact';c.textAlign='center'
        c.fillText('RTC',256,389,400)
        c.font='41px Impact';c.fillText('★   CANCHA   ★',256,465)
        for(let j=1;j<5;j++){c.fillStyle='#0003';c.fillRect(0,153*j,512,5);c.fillStyle='#fff1';c.fillRect(0,153*j+6,512,3)}
    })
    const cushion=new T.MeshStandardMaterial({map:padArt,roughness:.57})
    const clock=texture(256,128,()=>{})
    const display=new T.MeshBasicMaterial({map:clock,toneMapped:false})
    let seconds=-1
    function tickClock(value:number){
        if(value===seconds)return
        seconds=value
        const c=(clock.image as HTMLCanvasElement).getContext('2d')!
        c.fillStyle='#0c080d';c.fillRect(0,0,256,128)
        c.shadowBlur=8;c.shadowColor='#ff2300';c.fillStyle='#ff5731';c.font='bold 110px monospace';c.textAlign='center'
        c.fillText(String(seconds).padStart(2,'0'),128,100);clock.needsUpdate=true
    }
    const leds = new T.MeshBasicMaterial({ color: orange });
    const panels = ['ROOKIE TO CHAMPION', 'VOLÁ MÁS ALTO', 'RTC   /   2 VS 2', 'BARRIO 23'].map((s, i) => new T.MeshBasicMaterial({ map: label(s, i % 2 ? '#121420' : orange, i % 2 ? '#fff' : '#18191d', 62) }));
    for (const side of [-1, 1]) {
        const x = side * RIM;
        box(side * 15.3, 1.64, 0, .58, 3.28, .7, '#1c1c29');
        const padding=new T.Mesh(new RoundedBoxGeometry(1.04,1.81,1.21,2,.09),cushion)
        padding.position.set(side*15.3,.905,0);padding.castShadow=true;scene.add(padding)
        box(side*15.3,.12,0,1.19,.22,1.29,'#141926')
        box(side*14.39,2.94,0,1.92,.105,.16,'#525963').rotation.z=-side*.49
        box(side*13.22,2.79,0,.14,.125,2.5,orange)
        box(side*13.22,4.67,0,.14,.57,1.04,'#121319')
        const face=new T.Mesh(new T.PlaneGeometry(1,.5),display)
        face.position.set(side*13.141,4.67,0);face.rotation.y=-side*Math.PI/2;scene.add(face)
        box(side * 14.28, 3.35, 0, 2.36, .26, .26, '#313643');
        const glass = new T.MeshPhysicalMaterial({ color: '#b3deff', transparent: true, opacity: .29, roughness: .08 });
        boards.push(box(side * 13.22, 3.58, 0, .08, 1.59, 2.45, glass));
        for (const [w, h, base] of [[1.23, 1.59, 2.78], [.45, .6, 3.05]]) {
            for (const s of [-1, 1]) {
                box(side * 13.16, base + h / 2, w * s, .07, h, .055, 'white');
                box(side * 13.16, base + h / 2 + s * h / 2, 0, .07, .06, w * 2, 'white');
            }
        }
        box(side * 12.96, HEIGHT, 0, .56, .08, .14, orange);
        const hoop = new T.Group();
        hoop.position.set(x, HEIGHT, 0);
        scene.add(hoop);
        rims.push(hoop);
        const rim = new T.Mesh(new T.TorusGeometry(.29, .027, 8, 32), new T.MeshStandardMaterial({ color: '#ff3d00', metalness: .3 }));
        rim.rotation.x = pi / 2;
        hoop.add(rim);
        for (const s of [1, -1])
            for (let j = 0; j < 10; j++) {
                const l = line(Array.from({ length: 7 }, (_, k) => { const a = j * pi / 5 + k * .26 * s; return new T.Vector3(Math.cos(a) * (.285 - k * .018), -k * .095, Math.sin(a) * (.285 - k * .018)); }), '#ffffff');
                hoop.add(l);
            }
        box(16 * side, 2, -3, .32, 4, .32, '#202333');
        for (let i = 0; i < 4; i++)
            box(16 * side, 4.3, -4 + i * .62, .2, .5, .52, new T.MeshBasicMaterial({ color: '#ffe7cf' }));
    }
    for (let i = -3; i <= 3; i++)
        box(i * 4.6, .4, -8.3, 4.56, .79, .26, panels[(i + 4) % 4]);
    const crowd=street?undefined:audience(scene,low,club)
    if(street)for (let i=-10; i < 11; i++) {
            box(i * 2.6, 2, -14, 2.5, 4 + Math.random() * 10, 3, '#192031');
            box(i * 2.6, 3 + Math.random() * 1.6, -12.43, 1.33, .32, .08, leds);
        }
    const markers = mode === 5 ? cones.map(p => { const mesh = new T.Mesh(new T.ConeGeometry(.34, .87, 12), new T.MeshStandardMaterial({ color: orange })); mesh.position.set(p.x, .44, p.z); scene.add(mesh); return mesh; }) : [];
    const ring = new T.Mesh(new T.RingGeometry(.41, .451, 36), new T.MeshBasicMaterial({ color: '#ff6000', side: T.DoubleSide }));
    ring.rotation.x = -pi / 2;
    scene.add(ring);
    return { rims, boards, markers, ring, crowd,tickClock };
}
