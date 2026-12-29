import * as T from 'three';
import { court, pi, sphereMap } from './court';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {broadcast} from './camera'
import type {Plantel} from './plantel'
import { player } from './player';
import type { World, Actor } from './world';

import { teams } from '../data/catalog';
export function snapshot(w: World) {
    return {
        possession:w.possession,players: w.players.map(a => ({ ...a })), b: { ...w.b }, owner: w.owner, elapsed: w.elapsed, trick: w.trick, charge: w.charge, flash: w.flash, net: w.net, side: w.side, slow: w.slow, hot: w.hot, index: w.index
    };
}
export type Frame = ReturnType<typeof snapshot>;
export function renderer(container: HTMLElement, w: World, quality: string,template:Plantel) {
    const low = quality === 'Baja';
    const gl = new T.WebGLRenderer({ antialias: !low, powerPreference: 'high-performance' });
    container.appendChild(gl.domElement);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(44, 1, .1, 100);
    gl.outputColorSpace=T.SRGBColorSpace
    gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.05
    gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap
    scene.background = new T.Color('#070c16');scene.fog = new T.FogExp2('#0b1425', .024)
    const pmrem=new T.PMREMGenerator(gl)
    const room=new RoomEnvironment()
    const env=pmrem.fromScene(room,.04);scene.environment=env.texture;scene.environmentIntensity=.24
    room.dispose();pmrem.dispose()
    const light = new T.DirectionalLight(0xffedde, 2.28)
    light.position.set(4,12,5);light.castShadow=true
    light.shadow.mapSize.setScalar(low?512:1536)
    Object.assign(light.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.1,far:34})
    light.shadow.camera.updateProjectionMatrix();light.shadow.normalBias=.017;light.shadow.bias=-.00025
    const fill=new T.DirectionalLight('#aecfff',1.35);fill.position.set(-4,3,-6)
    scene.add(light,light.target,fill,new T.HemisphereLight('#eeeefa','#ae7755',.86))
    const team=teams[w.cfg.profile.team].color
    const {rims,markers,ring,crowd,tickClock}=court(scene,w.mode,low,w.cfg.team===w.cfg.profile.country,w.cfg.team,team)
    const actors=w.players.map(a=>player(scene,template,a.i,w.cfg))
    container.dataset.model=template.low?'Plantel 06 Lite':'Plantel 06'
    const mirror=low?null:new Reflector(new T.PlaneGeometry(28,15),{textureWidth:quality==='Alta'?640:384,textureHeight:quality==='Alta'?360:216,clipBias:.002,multisample:0})
    if(mirror){
       mirror.rotation.x=-Math.PI/2;mirror.position.y=.006
       const mat=mirror.material as T.ShaderMaterial
       mat.transparent=true;mat.depthWrite=false;mat.uniforms.color.value.set('#bfc3cc')
       mat.fragmentShader=mat.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );', 'vec2 uv=vUv.xy/vUv.w; vec4 base=texture2D(tDiffuse,uv)*0.4+(texture2D(tDiffuse,uv+vec2(0.,.006))+texture2D(tDiffuse,uv-vec2(0.,.006)))*.3;').replace('base.rgb, color ), 1.0','base.rgb, color ), 0.235')
       scene.add(mirror)
    }
    const ballskin=sphereMap()
    const b=new T.Mesh(new T.SphereGeometry(.13,28,20),new T.MeshStandardMaterial({map:ballskin,bumpMap:ballskin,bumpScale:.0035,roughness:.49}))
    b.castShadow=true;scene.add(b)
    const shadow = new T.Mesh(new T.CircleGeometry(.118, 16), new T.MeshBasicMaterial({ color: 'black', transparent: true, opacity: .45 }));
    shadow.rotation.x = -pi / 2;
    scene.add(shadow);
    const sparks = new T.InstancedMesh(new T.BoxGeometry(.085, .2, .04), new T.MeshBasicMaterial({ color: '#ffc74f' }), 48);
    scene.add(sparks);
    const dummy = new T.Object3D();
    const trail = new T.Mesh(new T.TorusGeometry(.47, .065, 6, 32), new T.MeshBasicMaterial({ color: '#ffe748' }));
    trail.rotation.x = pi / 2;
    scene.add(trail);
    const update=broadcast(cam,w.mode)
    const energy=new T.PointLight(0xff6300,0,3.4)
    scene.add(energy)
    const pin=new T.Vector3()
    const trails=new T.Points(new T.BufferGeometry(),new T.ShaderMaterial({
       blending:T.AdditiveBlending,transparent:true,depthWrite:false,
       vertexShader:`attribute float burn;
       varying float life;
       void main(){
        vec4 view=modelViewMatrix*vec4(position,1.);
        life=1.-burn;
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp((8.+life*106.)/-view.z,1.,30.);
       }`,
       fragmentShader:`varying float life;
       void main(){
        float power=max(0.,1.-length((gl_PointCoord-.5)*vec2(2.,1.65)));
        gl_FragColor=vec4(mix(vec3(1.,.09,.003),vec3(1.,.71,.08),life*life),power*life*.84);
       }`
    }))
    const burn=new T.BufferAttribute(new Float32Array(120),1)
    trails.geometry.setAttribute('burn',burn)
    const shock=new T.Mesh(new T.RingGeometry(.46,.5,56),new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,color:0xffd388,blending:T.AdditiveBlending,depthWrite:false}))
    scene.add(shock)
    const heat=new T.BufferAttribute(new Float32Array(120*3),3)
    trails.geometry.setAttribute('position',heat);trails.frustumCulled=false;scene.add(trails)
    const mark=document.createElement('div');mark.className='playerMark';container.appendChild(mark)
    const meter=document.createElement('div');meter.className='courtMeter';container.appendChild(meter)
    let scale=1,budgetTime=0,budgetFrames=0
    function resize() {
        const width = container.clientWidth, height = container.clientHeight;
        cam.aspect = width / height;
        cam.fov = cam.aspect < 1 ? 56 : 43;
        cam.updateProjectionMatrix();
        gl.setPixelRatio(Math.min(window.devicePixelRatio, low ? .78 : quality === 'Media' ? 1 : 1.55)*scale);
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
                const next=rate<27?Math.max(.72,scale-.14):rate>54?Math.min(1,scale+.07):scale
                if(next!==scale){scale=next;resize()}
                budgetTime=budgetFrames=0
            }
        }
        const p: Actor = f.players[0], ball = f.b;
        tickClock(Math.max(0,Math.ceil(12-f.possession)))
        crowd?.(f.elapsed,Math.min(1.45,f.net*3+Number(f.hot>0)*.4+Number(w.time<5)*.22))
        b.position.set(ball.x,ball.y,ball.z)
        b.rotation.z=f.elapsed*(ball.vx>0?8:-8)
        f.players.forEach((a,i)=>actors[i](a,f.elapsed,a.i===f.owner,f.trick,a.i?0:f.charge,b.position,f.owner))
        light.target.position.set(p.x,0,p.z);light.position.set(p.x+5,12,p.z+5)
        shadow.position.set(ball.x, .025, ball.z);
        ring.position.set(p.x, .035, p.z);
        trail.visible = f.hot > 0;
        trail.position.set(p.x,.054,p.z)
        trail.scale.setScalar(1.33+.08*Math.sin(f.elapsed*13))
        shock.visible=f.flash>0
        shock.position.set(12.45*f.side,3.05,0)
        shock.lookAt(cam.position)
        shock.material.opacity=f.flash*2.4
        shock.scale.setScalar(1+(.35-f.flash)*13)
        b.material.emissive.set(f.hot ? '#ff4c00' : 'black');
        light.color.set(f.hot ? '#ffbe80' : '#fff2dd');
        markers.forEach((a, i) => { a.visible = i >= f.index; a.material.color.set(i === f.index ? '#10f698' : '#ff6010'); });
        rims.forEach((r, i) => { const n = (i ? 1 : -1) === f.side ? f.net : 0; r.rotation.x = Math.sin(n * 21) * n * .28; r.scale.y = 1 + n * .66; });
        sparks.visible = f.flash > 0 || f.hot > 0;
        if (sparks.visible)
            for (let i = 0; i < 48; i++) {
                const a = i * 2.4, t = f.flash ? 1 - f.flash / .35 : (i / 48 + f.elapsed * 1.8) % 1;
                dummy.position.set((f.flash ? 12.45 * f.side : p.x) + Math.sin(a) * (.45 + t * 1.3), (f.flash ? 3 : 0) + t * (1 + i % 4) * .6, Math.cos(a) * (.45 + t) + (f.flash ? 0 : p.z));
                dummy.rotation.set(a, t * 9, 0);
                dummy.updateMatrix();
                sparks.setMatrixAt(i, dummy.matrix);
            }
        sparks.instanceMatrix.needsUpdate = true;
        energy.position.copy(b.position);energy.intensity=f.hot?3:0
        trails.visible=f.hot>0
        if(f.hot>0){
           for(let j=0;j<120;j++){
             const phase=(j*.153+f.elapsed*2)%1
             burn.setX(j,phase)
             heat.setXYZ(j,ball.x+Math.cos(j*7)*.14-phase*(ball.vx||p.vx)*.06,ball.y+phase*(.18+j%8*.06),ball.z+Math.sin(j*13)*.14-phase*(ball.vz||p.vz)*.06)
           }
           burn.needsUpdate=heat.needsUpdate=true
        }
        const state=update(f,delta,replay,focus)
        container.dataset.camera=state
        container.dataset.playerRatio=String((pin.set(p.x,p.y+2*w.cfg.profile.height/200,p.z).project(cam).y-pin.set(p.x,p.y,p.z).project(cam).y)*.5)
        pin.set(p.x,p.y+w.cfg.profile.height/100+.18,p.z).project(cam)
        mark.style.left=(pin.x+1)*50+'%';mark.style.top=(1-pin.y)*50+'%'
        mark.style.display=f.slow>0||f.flash>0?'none':'block'
        mark.textContent=f.owner===0?'▼  VOS  •':'▼  VOS'
        meter.style.left=mark.style.left;meter.style.top=mark.style.top
        meter.style.display=f.charge>0?'block':'none'
        meter.style.setProperty('--progress',Math.min(98,f.charge*92)+'%')
        gl.render(scene,cam)
        container.dataset.triangles=String(gl.info.render.triangles)
        container.dataset.draws=String(gl.info.render.calls)
    }
    function dispose() {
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
        mark.remove();meter.remove();trails.geometry.dispose();trails.material.dispose()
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
