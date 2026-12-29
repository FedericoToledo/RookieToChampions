"""Original 1.98 m player. Run from the root with Blender 4.2 in background mode."""
import bpy, os, math, random
from math import sin,cos,pi
from mathutils import Vector
out=os.path.abspath("public/models")
os.makedirs(out,exist_ok=True)
def build(low):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(14)
    arm=bpy.data.armatures.new("Plantel")
    rig=bpy.data.objects.new('Atleta',arm)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode="EDIT")
    def bone(name,position,parent=None):
        b=arm.edit_bones.new(name)
        b.head=position
        b.tail=Vector(position)+Vector((0,0,.05))
        if parent: b.parent=arm.edit_bones[parent]
    bone("Hips",(0,0,1.01))
    bone("Spine",(0,0,1.15),"Hips")
    bone("Neck",(0,0,1.625),"Spine")
    bone("Head",(0,0,1.747),"Neck")
    bone("Jaw",(0,-.07,1.774),"Head")
    for sign,S in [(-1,"R"),(1,"L")]:
        bone("Thigh"+S,(sign*.112,0,1),"Hips")
        bone("Shin"+S,(sign*.123,-.019,.546),"Thigh"+S)
        bone("Foot"+S,(sign*.123,0,.104),"Shin"+S)
        bone("Toe"+S,(sign*.123,-.135,.06),"Foot"+S)
        bone("Shoulder"+S,(sign*.11,0,1.556),"Spine")
        bone("Arm"+S,(sign*.244,0,1.551),"Shoulder"+S)
        bone("Forearm"+S,(sign*.296,.018,1.226),"Arm"+S)
        bone("Hand"+S,(sign*.323,-.026,.942),"Forearm"+S)
        for i in range(5):bone("Finger"+S+str(i),(sign*.32,-.066+i*.019,.855),"Hand"+S)
    bpy.ops.object.mode_set(mode='OBJECT')
    buckets={}
    # Sections use z, transverse radius, depth, x and forward offset.
    def loft(mat,profiles,bind,n=22,folds=False,uv=False):
        n=max(6,n//2) if low else n
        vertices,faces,weights,tex=buckets.setdefault(mat,([],[],[],[]))
        base=len(vertices)
        for row,(z,rx,ry,cx,front) in enumerate(profiles):
            for col in range(n+1):
                u=col/n
                a=(u-.25)*2*pi
                f=1+(.016*sin(a*12+z*9)+.011*cos(a*17-z*3) if folds else 0)
                vertices.append((cx+rx*sin(a)*f,-front-ry*cos(a)*f,z))
                weights.append(bind(z) if callable(bind) else {bind:1})
                tex.append((u,(z-1.044)/.596 if uv else row/(len(profiles)-1)))
                if col<n and row:
                    j=base+row*(n+1)+col
                    faces.append((j-n-1,j-n,j+1,j))
        for end in (0,len(profiles)-1):
            row=base+end*(n+1)
            ring=list(range(row,row+n))
            faces.append(ring if end else ring[::-1])
    def bulb(mat,b,x,z,f,rx,rz,ry,n=14):
        m=5 if low else 9
        loft(mat,[(z+rz*sin(a),rx*cos(a),ry*cos(a),x,f) for a in [-1.49+i*2.98/m for i in range(m+1)]],b,n)
    def mix(z,name,transitions):
        for height,width,nextbone in transitions:
            if z>height+width:break
            if z>height-width:
                t=(height+width-z)/(2*width)
                return {name:1-t,nextbone:t}
            name=nextbone
        return {name:1}
    spine=lambda z:mix(z,'Spine',[(1.13,.085,'Hips')])
    def center(mat,data,b,n=32,fold=False):
        loft(mat,[(z,w,d,0,f) for z,w,d,f in data],b,n,fold,mat=='Jersey')
    center('Skin',[(1.52,.215,.11,0),(1.598,.2,.1,0),(1.635,.135,.082,0),(1.66,.083,.079,0),(1.72,.07,.074,.003),(1.8,.062,.07,0)],lambda z:mix(z,'Neck',[(1.66,.055,'Spine')]))
    center('Jersey',[(1.044,.183,.123,0),(1.063,.192,.131,.003),(1.10,.189,.128,0),(1.126,.194,.136,0),(1.16,.182,.12,0),(1.24,.181,.124,0),(1.3,.195,.128,0),(1.395,.221,.145,0),(1.46,.237,.157,.002),(1.52,.235,.154,0),(1.57,.219,.134,.001),(1.606,.195,.112,0),(1.634,.121,.092,0)],spine,64,True)
    center('Trim',[(1.627,.13,.098,.002),(1.643,.111,.094,0),(1.648,.095,.088,0)],'Spine')
    center('Shorts',[(.923,.201,.132,0),(.966,.206,.139,-.004),(1.021,.192,.127,-.003),(1.086,.183,.123,0)],'Hips',40,True)
    center('Trim',[(1.028,.196,.134,0),(1.051,.194,.132,0)],'Hips')
    center('Skin',[(1.698,.035,.051,.061),(1.708,.062,.078,.038),(1.731,.081,.093,.018),(1.755,.092,.109,.003),(1.793,.098,.12,0),(1.825,.105,.124,0),(1.845,.102,.119,-.001),(1.864,.104,.126,0),(1.903,.105,.124,-.003),(1.942,.091,.106,-.008),(1.968,.067,.086,-.008),(1.981,.028,.043,-.01)],'Head',36)
    center('Hair',[(1.90,.108,.127,-.005),(1.932,.109,.128,-.006),(1.963,.091,.115,-.007),(1.985,.067,.081,-.005),(1.996,.025,.041,0)],'Head',26,True)
    center('Band',[(1.889,.109,.131,-.004),(1.914,.11,.13,-.003)],'Head')
    center('Beard',[(1.696,.044,.06,.059),(1.705,.069,.088,.037),(1.732,.084,.098,.018),(1.747,.092,.106,.006)],'Jaw')
    center('Skin',[(1.78,.018,.013,.124),(1.789,.026,.019,.126),(1.799,.019,.023,.128),(1.824,.012,.014,.121),(1.857,.011,.011,.115)],'Head',16)
    bulb('Lip','Jaw',0,1.753,.115,.034,.007,.008)
    bulb('Hair','Jaw',0,1.758,.119,.031,.0025,.005)
    for j in range(20 if low else 48):
        a=random.random()*pi*2;r=random.random()**.5
        bulb('Curl','Head',.091*sin(a)*r,1.982-.037*r*r,.098*cos(a)*r,.025,.027,.028,8)
    for sign,S in [(-1,'R'),(1,'L')]:
        x=sign*.043
        bulb('Skin','Head',sign*.101,1.81,-.011,.02,.038,.021)
        bulb('Lip','Head',sign*.112,1.812,-.009,.008,.023,.014)
        bulb('White','Head',x,1.831,.111,.024,.009,.009)
        bulb('Hair','Head',x,1.832,.12,.009,.009,.006)
        bulb('White','Head',x+.002,1.835,.126,.002,.002,.002,8)
        for i in range(3):bulb('Hair','Head',sign*(.026+i*.019),1.85+i*.004,.122-i*.009,.016,.005,.008,10)
        bulb('Hair','Head',sign*.098,1.878,0,.011,.057,.057)
        bulb('Beard','Jaw',sign*.078,1.759,.047,.015,.037,.04)
        def armW(z):return mix(z,'Arm'+S,[(1.226,.059,'Forearm'+S),(.942,.035,'Hand'+S)])
        def legW(z):return mix(z,'Thigh'+S,[(.546,.078,'Shin'+S),(.104,.034,'Foot'+S)])
        def side(mat,b,data,n=24,folds=False):loft(mat,[(z,w,d,x*sign,f) for z,x,w,d,f in data],b,n,folds)
        side('Skin',armW,[(.912,.322,.036,.042,.028),(.94,.323,.033,.04,.026),(1.015,.322,.04,.05,.016),(1.086,.315,.055,.067,.006),(1.142,.306,.06,.068,-.002),(1.196,.298,.049,.052,-.013),(1.226,.296,.05,.054,-.018),(1.258,.292,.052,.058,-.014),(1.315,.285,.066,.079,0),(1.369,.279,.073,.086,.005),(1.417,.269,.071,.078,0),(1.465,.26,.079,.088,.001),(1.517,.246,.094,.103,0),(1.558,.233,.096,.108,0),(1.596,.221,.079,.09,0),(1.62,.209,.048,.064,0),(1.631,.202,.022,.027,0)],28)
        side('Cuff',armW,[(.964,.322,.038,.047,.022),(1.025,.322,.046,.055,.015)])
        if sign==1:side('Sleeve',armW,[(.966,.322,.04,.048,.022),(1.073,.317,.056,.071,.007),(1.145,.306,.063,.072,-.002),(1.225,.296,.055,.062,-.012),(1.32,.286,.073,.087,.003),(1.399,.276,.08,.091,0)])
        bulb('Skin','Hand'+S,sign*.323,.899,.03,.032,.065,.054)
        for j in range(5):
            finger='Finger'+S+str(j)
            bulb('Skin',finger,sign*(.3 if j==0 else .327),.87 if not j else .828+abs(2-j)*.006,.077-j*.021,.012,.038 if not j else .055,.011,10)
        side('Skin',legW,[(.09,.123,.04,.05,0),(.17,.123,.044,.055,0),(.26,.123,.051,.065,-.004),(.345,.126,.072,.081,-.012),(.407,.126,.074,.085,-.012),(.467,.124,.061,.068,.005),(.51,.122,.061,.066,.019),(.546,.123,.065,.075,.022),(.58,.121,.067,.074,.018),(.632,.12,.079,.088,.014),(.71,.119,.094,.104,.01),(.83,.117,.102,.117,0),(.946,.109,.105,.116,0)])
        side('Shorts',lambda z:mix(z,'Hips',[(.973,.082,'Thigh'+S)]),[(.659,.122,.112,.121,.014),(.69,.122,.111,.119,.01),(.78,.12,.112,.123,.006),(.88,.115,.115,.13,0),(.966,.10,.116,.138,0),(1.014,.1,.099,.124,0)],36,True)
        side('Trim','Thigh'+S,[(.665,.122,.114,.123,.014),(.687,.122,.114,.124,.013)])
        side('Sock','Shin'+S,[(.102,.123,.044,.051,0),(.205,.123,.05,.063,-.001),(.291,.124,.064,.078,-.008),(.311,.124,.069,.081,-.011)])
        side('Trim','Shin'+S,[(.271,.123,.063,.074,-.008),(.284,.123,.067,.079,-.009)])
        if sign<0:side('Knee',legW,[(.449,.124,.071,.079,0),(.545,.123,.07,.08,.021),(.63,.12,.083,.092,.014)])
        side('Shoe','Foot'+S,[(.025,.123,.073,.163,.064),(.06,.123,.074,.16,.062),(.082,.123,.07,.149,.058),(.099,.123,.065,.122,.034),(.125,.123,.064,.09,.006),(.155,.123,.059,.08,-.004)])
        side('Sole','Foot'+S,[(0,.123,.063,.149,.061),(.012,.123,.078,.17,.066),(.039,.123,.078,.168,.065),(.045,.123,.073,.166,.065)])
        for j in range(4):bulb('White','Foot'+S,sign*.123,.094+j*.011,.159-j*.022,.047,.006,.009,10)
        bulb('Trim','Foot'+S,sign*.192,.067,.047,.008,.02,.067)
    for mat,(vs,faces,weights,tex) in buckets.items():
        mesh=bpy.data.meshes.new(mat)
        mesh.from_pydata(vs,[],faces)
        mesh.update()
        obj=bpy.data.objects.new(mat,mesh)
        bpy.context.collection.objects.link(obj)
        material=bpy.data.materials.new(mat)
        obj.data.materials.append(material)
        uv=mesh.uv_layers.new()
        for poly in mesh.polygons:
            poly.use_smooth=True
            for i in poly.loop_indices:uv.data[i].uv=tex[mesh.loops[i].vertex_index]
        groups={}
        for i,w in enumerate(weights):
            for key,value in w.items():
                if key not in groups:groups[key]=obj.vertex_groups.new(name=key)
                groups[key].add([i],value,'REPLACE')
        obj.parent=rig
        obj.modifiers.new("Rig","ARMATURE").object=rig
    path=os.path.join(out,"player-lite.glb" if low else "player.glb")
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',export_yup=True,export_animations=False,export_skins=True,export_materials='EXPORT')
for low in [True,False]:build(low)