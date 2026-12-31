import {profiles,resolution,tier} from './graphics'
import {VFXManager} from '../vfx/manager'
import * as T from 'three';
import { court, pi } from './court';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {broadcast} from './camera'
import type {Plantel} from './plantel'
import { player } from './player';
import type { World, Actor } from './world';

import { teams } from '../data/catalog';
export function snapshot(w: World) {
    return {
        fx:{cues:w.fx.cues.slice()},possession:w.possession,rimHit:w.rimHit,cheer:w.cheer,players: w.players.map(a => ({ ...a })), b: { ...w.b }, owner: w.owner, elapsed: w.elapsed, trick: w.trick, charge: w.charge, flash: w.flash, net: w.net, side: w.side, slow: w.slow, hot: w.hot, index: w.index
    };
}
export type Frame = ReturnType<typeof snapshot>;
export function renderer(container: HTMLElement, w: World, quality: string,template:Plantel) {
    const name=tier(quality),profile=profiles[name],low=name==='Baja'
    container.dataset.quality=name
    const gl = new T.WebGLRenderer({ antialias: profile.aa, powerPreference: 'high-performance' });
    container.appendChild(gl.domElement);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(44, 1, .1, 100);
    const fx=new VFXManager(scene,template.effects,gl)
    gl.outputColorSpace=T.SRGBColorSpace
    gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.05
    gl.shadowMap.enabled=profile.shadow>0;gl.shadowMap.type=profile.reflection?T.PCFSoftShadowMap:T.BasicShadowMap
    scene.background = new T.Color('#070c16');scene.fog = new T.FogExp2('#0b1425', .024)
    const pmrem=new T.PMREMGenerator(gl)
    const room=new RoomEnvironment()
    const env=pmrem.fromScene(room,.04);scene.environment=env.texture;scene.environmentIntensity=.24
    room.dispose();pmrem.dispose()
    const light = new T.DirectionalLight(0xffedde, 2.28)
    light.position.set(4,12,5);light.castShadow=profile.shadow>0
    light.shadow.mapSize.setScalar(profile.shadow||1)
    Object.assign(light.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.1,far:34})
    light.shadow.camera.updateProjectionMatrix();light.shadow.normalBias=.017;light.shadow.bias=-.00025
    const fill=new T.DirectionalLight('#aecfff',1.35);fill.position.set(-4,3,-6)
    scene.add(light,light.target,fill,new T.HemisphereLight('#eeeefa','#ae7755',.86))
    const team=teams[w.cfg.profile.team].color
    const {rims,boards,markers,ring,crowd,tickClock}=court(scene,w.mode,low,w.cfg.team===w.cfg.profile.country,w.cfg.team,team)
    const actors=w.players.map(a=>player(scene,template,a.i,w.cfg))
    container.dataset.model=template.low?'Plantel 06 Lite':'Plantel 06'
    const mirror=!profile.reflection?null:new Reflector(new T.PlaneGeometry(28,15),{textureWidth:640,textureHeight:360,clipBias:.002,multisample:0})
    if(mirror){
       mirror.rotation.x=-Math.PI/2;mirror.position.y=.006
       const mat=mirror.material as T.ShaderMaterial
       mat.transparent=true;mat.depthWrite=false;mat.uniforms.color.value.set('#bfc3cc')
       mat.fragmentShader=mat.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );', 'vec2 uv=vUv.xy/vUv.w; vec4 base=texture2D(tDiffuse,uv)*0.4+(texture2D(tDiffuse,uv+vec2(0.,.006))+texture2D(tDiffuse,uv-vec2(0.,.006)))*.3;').replace('base.rgb, color ), 1.0','base.rgb, color ), 0.235')
       scene.add(mirror)
    }
    const skinUrl=(globalThis as typeof globalThis & {ldbModels?:Record<string,string>}).ldbModels?.['balon.webp']??'/models/balon.webp'
    const ballskin=new T.TextureLoader().load(skinUrl)
    ballskin.colorSpace=T.SRGBColorSpace
    ballskin.wrapS=T.MirroredRepeatWrapping
    ballskin.repeat.x=2
    const b=new T.Mesh(new T.SphereGeometry(.13,28,20),new T.MeshStandardMaterial({map:ballskin,bumpMap:ballskin,bumpScale:.0035,roughness:.49}))
    b.castShadow=true;scene.add(b)
    const shadow = new T.Mesh(new T.CircleGeometry(.118, 16), new T.MeshBasicMaterial({ color: 'black', transparent: true, opacity: .45 }));
    shadow.rotation.x = -pi / 2;
    scene.add(shadow);
    const update=broadcast(cam,w.mode)
    const energy=new T.PointLight(0xff6300,0,3.4)
    scene.add(energy)
    const pin=new T.Vector3()
    const mark=document.createElement('div');mark.className='playerMark';container.appendChild(mark)
    const meter=document.createElement('div');meter.className='courtMeter';container.appendChild(meter)
    let scale=1,budgetTime=0,budgetFrames=0
    function resize() {
        const width = container.clientWidth, height = container.clientHeight;
        cam.aspect = width / height;
        cam.fov = cam.aspect < 1 ? 56 : 43;
        cam.updateProjectionMatrix();
        const ratio=resolution(name,width,height,window.devicePixelRatio)*scale
        gl.setPixelRatio(ratio)
        gl.domElement.style.imageRendering=low&&ratio<=.66?'pixelated':'auto'
        gl.setSize(width, height);
    }
    resize();
    window.addEventListener('resize', resize);
    function draw(f: Frame, delta: number,replay=false,focus=false) {
        // Dejar margen entre subidas y bajadas evita redimensionar en cada cuadro.
        if(delta>0&&delta<=.1){
            budgetFrames++;budgetTime+=delta
            if(budgetTime>=2){
                const rate=budgetFrames/budgetTime
                const next=rate<27?Math.max(profile.minScale,scale-.12):rate>54?Math.min(1,scale+.07):scale
                if(next!==scale){scale=next;resize()}
                budgetTime=budgetFrames=0
            }
        }
        const p: Actor = f.players[0], ball = f.b;
        tickClock(Math.max(0,Math.ceil(12-f.possession)))
        crowd?.(f.elapsed,f.cheer)
        b.position.set(ball.x,ball.y,ball.z)
        b.rotation.z=f.elapsed*(ball.vx>0?8:-8)
        f.players.forEach((a,i)=>actors[i](a,f.elapsed,a.i===f.owner,f.trick,a.i?0:f.charge,b.position,f.owner))
        light.target.position.set(p.x,0,p.z);light.position.set(p.x+5,12,p.z+5)
        shadow.position.set(ball.x, .025, ball.z);
        ring.position.set(p.x, .035, p.z);
        b.material.emissive.set(f.hot ? '#ff4c00' : 'black');
        light.color.set(f.hot ? '#ffbe80' : '#fff2dd');
        markers.forEach((a, i) => { a.visible = i >= f.index; a.material.color.set(i === f.index ? '#10f698' : '#ff6010'); });
        boards.forEach(board=>{
            const pulse=Math.sign(board.position.x)===f.side?Math.max(f.net,f.rimHit):0
            board.rotation.z=Math.sin(pulse*68)*pulse*(f.trick===29?.065:.025)
        })
        rims.forEach((r, i) => { const n = (i ? 1 : -1) === f.side ? Math.max(f.net,f.rimHit) : 0; r.rotation.x=Math.sin(n*56)*n*.35; r.scale.y=1+(f.net>0?n*(1.22+.4*Math.cos((.5-n)*44)):0); });
        energy.position.copy(b.position);energy.intensity=f.hot?3:0
        if(f.net>0){energy.position.set(f.side*12.4,2.92,0);energy.intensity=36*f.net*f.net}
        const state=update(f,delta,replay,focus)
        container.dataset.camera=state
        container.dataset.playerRatio=String((pin.set(p.x,p.y+2*w.cfg.profile.height/200,p.z).project(cam).y-pin.set(p.x,p.y,p.z).project(cam).y)*.5)
        pin.set(p.x,p.y+w.cfg.profile.height/100+.18,p.z).project(cam)
        mark.style.left=(pin.x+1)*50+'%';mark.style.top=(1-pin.y)*50+'%'
        mark.style.display=f.slow>0||f.flash>0?'none':'block'
        mark.textContent='▼'
        meter.style.left=mark.style.left;meter.style.top=mark.style.top
        meter.style.display=f.charge>0?'block':'none'
        meter.style.setProperty('--progress',Math.min(98,f.charge*92)+'%')
        cam.updateMatrixWorld()
        fx.draw(f.fx.cues,f.elapsed,cam)
        gl.render(scene,cam)
        container.dataset.triangles=String(gl.info.render.triangles)
        container.dataset.draws=String(gl.info.render.calls)
    }
    function dispose() {
        fx.dispose()
        window.removeEventListener('resize', resize);
        const geometries = new Set<T.BufferGeometry>(), materials = new Set<T.Material>();
        scene.traverse(obj => {
            if (obj instanceof T.Mesh || obj instanceof T.Line) {
                geometries.add(obj.geometry);
                materials.add(obj.material);
                if (obj instanceof T.InstancedMesh)
                    obj.dispose();
            }
        });
        geometries.forEach(g => g.dispose());
        materials.forEach(m => { if ('map' in m && m.map instanceof T.Texture)
            m.map.dispose(); if(m instanceof T.MeshStandardMaterial){m.bumpMap?.dispose();m.roughnessMap?.dispose();m.normalMap?.dispose()} m.dispose(); });
        mark.remove();meter.remove()
        mirror?.dispose();light.shadow.dispose();env.dispose()
        scene.traverse(o=>{if(o instanceof T.SkinnedMesh)o.skeleton.dispose()
          if(o instanceof T.Sprite){o.material.map?.dispose();o.material.dispose()}
        })
        gl.dispose();
        gl.forceContextLoss();
        gl.domElement.remove();
    }
    return { draw, dispose };
}
