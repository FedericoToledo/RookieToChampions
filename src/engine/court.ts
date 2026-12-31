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
function courtTexture(street: boolean, international: boolean,team:string,club:string,half=false) {
    return texture(2048, 1024, c => {
        const paint = street ? '#234858' : international ? '#075ebd' : '#242638', accent = street ? '#36ebda' : international ? '#78dcff' : club;
        c.fillStyle = paint;
        c.fillRect(0, 0, 2048, 1024);
        c.translate(1024, 512);
        c.scale(62, 62);
        if(half){
            c.fillStyle='#465867';c.fillRect(-17,-9,34,18)
            for(let n=0;n<50000;n++){
                c.fillStyle=n%2?'#10273835':'#d1dfd329'
                c.fillRect(Math.random()*18-1,Math.random()*17-8.5,.028,.026)
            }
            c.fillStyle='#263b47';c.fillRect(-17,-9,17,18)
            c.fillStyle='#ea7142';c.fillRect(0,-7.6,14,.13);c.fillRect(0,7.47,14,.13)
        }else for (let j = -30; j < 30; j++)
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
        c.strokeRect(half?0:-14,-7.5,half?14:28,15);
        c.fillStyle = 'white';
        c.fillRect(-.03, -7.5, .06, 15);
        for (const side of half?[1]:[1,-1]) {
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
        if(half)return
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
export function court(scene: T.Scene, mode: number, low: boolean, international: boolean, team:string,club:string,half=false) {
    const street = half || mode === 10, orange = international ? '#58ceff' : street ? '#1de0c7' : '#ff6017';
    const grain=texture(512,512,c=>{
        c.fillStyle='#808080';c.fillRect(0,0,512,512)
        for(let i=0;i<1700;i++){c.fillStyle=i%2?'#fff2':'#0002';c.fillRect(Math.random()*512,Math.random()*512,Math.random()*116,1)}
    })
    grain.colorSpace=T.NoColorSpace;grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(5,6)
    const floor=new T.Mesh(new T.PlaneGeometry(33.03,16.52),new T.MeshPhysicalMaterial({map:courtTexture(street,international,team,club,half),roughness:half?.98:.72,roughnessMap:grain,bumpMap:grain,bumpScale:.0015,clearcoat:half?0:.34,clearcoatRoughness:.27}))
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
    for (const side of half?[1]:[-1,1]) {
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
    if(!half)for (let i = -3; i <= 3; i++)
        box(i * 4.6, .4, -8.3, 4.56, .79, .26, panels[(i + 4) % 4]);
    const crowd=street?undefined:audience(scene,low,club)
    if(half)neighborhood(scene,box)
    else if(street)for (let i=-10; i < 11; i++) {
            box(i * 2.6, 2, -14, 2.5, 4 + Math.random() * 10, 3, '#192031');
            box(i * 2.6, 3 + Math.random() * 1.6, -12.43, 1.33, .32, .08, leds);
        }
    const markers = mode === 5 ? cones.map(p => { const mesh = new T.Mesh(new T.ConeGeometry(.34, .87, 12), new T.MeshStandardMaterial({ color: orange })); mesh.position.set(p.x, .44, p.z); scene.add(mesh); return mesh; }) : [];
    const ring = new T.Mesh(new T.RingGeometry(.41, .451, 36), new T.MeshBasicMaterial({ color: '#ff6000', side: T.DoubleSide }));
    ring.rotation.x = -pi / 2;
    scene.add(ring);
    return { rims, boards, markers, ring, crowd,tickClock };
}

// One illustrated facade and a repeating wire panel keep the street light on mobile.
function neighborhood(scene:T.Scene,box:(x:number,y:number,z:number,w:number,h:number,d:number,m:string|T.Material)=>T.Mesh){
 scene.background=new T.Color('#f6b78c')
 scene.fog=new T.FogExp2('#b9847e',.018)
 const metal='#263545'
 box(6,-.14,-6,80,.18,60,'#353c49')
 box(6,.01,-9,70,.14,1.5,'#a2a29a')
 box(6,.01,-16,70,.16,2.4,'#afaca1')
 for(let i=-5;i<=7;i++)box(i*4,-.04,-12.4,2,.015,.09,'#f5c65e')
 const skyline=texture(2048,768,c=>{
  const sky=c.createLinearGradient(0,0,0,768)
  sky.addColorStop(0,'#637ea3');sky.addColorStop(.65,'#ffc08a');sky.addColorStop(1,'#ff9768')
  c.fillStyle=sky;c.fillRect(0,0,2048,768)
  for(let i=0;i<36;i++){
   c.fillStyle='#977e89';c.fillRect(i*59,185+140*Math.sin(i*8),64,680)
  }
  const signs=['TALLER','CAFÉ 24','BARRIO 23','KIOSCO','LA ESQUINA','CLUB SOCIAL','GARAGE','PIZZA']
  for(let i=0;i<8;i++){
   const x=256*i,y=225+65*(i%4)
   c.fillStyle=['#865044','#475869','#a36248','#496968'][i%4];c.fillRect(x,y,256,770-y)
   c.fillStyle='#233140';c.fillRect(x,y,256,10);c.fillRect(x+30,y-32,55,32)
   c.fillStyle='#ffffff20'
   for(let r=y+14;r<640;r+=7)c.fillRect(x,r,256,1)
   for(let j=0;j<4;j++)for(let k=0;y+78+k*82<639;k++){
    const u=x+19+j*61,v=y+26+k*82
    c.fillStyle='#242937';c.fillRect(u-3,v-2,40,53)
    c.fillStyle=(i+j*3+k*5)%4?'#364355':'#ffd784';c.fillRect(u,v,34,45)
    c.fillStyle='#192836';c.fillRect(u+15,v,3,46);c.fillRect(u,v+20,34,3);c.fillRect(u-6,v+45,46,5)
   }
   c.fillStyle='#172735';c.fillRect(x+9,645,237,123)
   c.fillStyle=i%2?'#eb9355':'#38c2ae';c.fillRect(x+9,645,237,35)
   c.fillStyle='#152332';c.font='italic bold 25px Arial';c.textAlign='center';c.fillText(signs[i],x+128,672,220)
   for(let j=0;j<4;j++){c.fillStyle=j%2?'#405367':'#ba885b';c.fillRect(x+16+j*57,687,52,76)}
  }
 })
 box(6,10,-19,56,20,3,new T.MeshBasicMaterial({map:skyline}))
 const wire=texture(128,128,c=>{
  c.strokeStyle='#263441ad';c.lineWidth=2
  for(let i=-128;i<=256;i+=32){
   c.beginPath();c.moveTo(i,0);c.lineTo(i+128,128);c.moveTo(i,0);c.lineTo(i-128,128);c.stroke()
  }
 })
 wire.wrapS=wire.wrapT=T.RepeatWrapping;wire.repeat.set(28,4)
 const fence=new T.Mesh(new T.PlaneGeometry(23,3.3),new T.MeshBasicMaterial({map:wire,transparent:true,depthWrite:false}))
 fence.position.set(7,1.7,-8.21);scene.add(fence)
 for(let i=-5;i<=19;i+=3)box(i,1.72,-8.25,.092,3.5,.092,metal)
 for(const h of [.17,3.38])box(7,h,-8.25,24,.075,.075,metal)
 for(const x of [-2,8,18]){
  box(x,3.2,-9.2,.12,6.4,.12,metal)
  box(x,6.38,-8.48,.12,.13,1.55,metal)
  box(x,6.27,-7.8,.48,.14,.84,new T.MeshBasicMaterial({color:'#fff0b7'}))
 }
 const mural=texture(1024,192,c=>{
  c.fillStyle='#122c40';c.fillRect(0,0,1024,192)
  for(let i=0;i<28;i++){
   c.fillStyle=['#ed6731','#ebad56','#158880','#246377'][i%4]
   c.beginPath();c.moveTo(i*39-90,192);c.lineTo(i*39+90,0);c.lineTo(i*39+10,175);c.fill()
  }
  c.font='italic bold 134px Impact, sans-serif';c.textAlign='center';c.fillStyle='#081c2b';c.fillText('BARRIO 23',520,157,810)
  c.fillStyle='#fff2d1';c.fillText('BARRIO 23',511,148,810)
 })
 box(7,.73,-8.05,8,1.46,.22,new T.MeshBasicMaterial({map:mural}))
 for(const x of [1,13]){
  box(x,.45,-7.89,2.5,.12,.48,'#b4673a')
  for(const s of [-1,1])box(x+s,.22,-7.89,.11,.48,.4,metal)
 }
 for(const [x,color] of [[-1,'#227582'],[14,'#d85932']] as const){
  box(x,.55,-14,4.3,.74,1.9,color);box(x,1.11,-14,2.52,.64,1.73,'#253949')
  for(const s of [-1,1]){
   const tire=new T.Mesh(new T.CylinderGeometry(.38,.38,.28,14),new T.MeshStandardMaterial({color:'#141922'}))
   tire.rotation.x=pi/2;tire.position.set(x+s*1.37,.34,-13.09);scene.add(tire)
  }
 }
}
