import bpy as b, numpy as np, bmesh
from mathutils import Vector
from math import *
from pathlib import Path
root=Path.cwd();dest=root/'work/Plantel6'
sc=b.context.scene;sc.frame_set(1)
arm=b.data.objects['Armature'];arm.data.pose_position='REST'
body,top,short,socks=[b.data.objects[n] for n in ['Cuerpo','Remera','Pantalon','Media']]
def arr(ob):return np.array([p.co[:] for p in ob.data.vertices])
dest.mkdir(exist_ok=True)
def g(x,c,w):return exp(-((x-c)/w)**2)
def sat(x):return min(1,max(0,x))
def change(ob,fn):
 for v in ob.data.vertices:
  d=Vector(fn(*v.co))-v.co;v.co+=d
  if ob.data.shape_keys:
   for key in ob.data.shape_keys.key_blocks:key.data[v.index].co+=d
 ob.data.update()
def lift(x,y,z,kit=False):
 u=abs(x);s=copysign(1,x)
 if z>1.24:
  k=g(u,.069,.089)*sat((z-1.36)/.133)*sat((1.63-z)/.078)
  dz=.009*g(u,.112,.045)*sat((z-1.395)/.105)-.012*k*g(u,.062,.034)
  # raise inner shoulder and widen the neck transition
  x-=s*.006*g(u,.06,.055)*g(z,1.527,.062)*sat(u/.045)
  if y>0:y+=.003*k*sat(y/.055)
  if kit:
   dz-=(.018+.023*sat((u-.068)/.061))*sat((z-1.39)/.103)
   x-=s*.006*g(u,.124,.042)*sat((z-1.395)/.081)
  else:
   dz-=(.008+.019*sat((u-.075)/.067))*sat((z-1.383)/.107)*sat((.29-u)/.078)*sat((1.6-z)/.069)*sat((u-.035)/.042)
   d=g(u,.207,.052)*g(z,1.433,.071)
   z+=(z-1.423)*.18*d+.006*d
   y+=(y-.025)*.127*d
   z-=.004*g(u,.178,.038)*g(z,1.48,.042)
   y+=.003*g(u,.279,.012)*g(z,1.428,.033)
   x+=s*.013*g(u,.217,.069)*g(z,1.451,.066)
  z+=dz
  if not kit:
   y+=.005*g(u,.080,.056)*g(z,1.415,.085)*sat(y/.055)
   y-=.007*g(u,.083,.067)*g(z,1.344,.040)*sat(-y/.065)
   y+=.004*g(z,1.294,.011)*g(u,.082,.06)*sat(-y/.07)
 if not kit and 1.01<z<1.27:
  y-=.004*g(u,.041,.031)*sum(g(z,c,.03) for c in [1.224,1.156,1.087])*sat(-y/.08)
 return x,y,z
change(body,lift)
change(top,lambda x,y,z:lift(x,y,z,True))

# soften the transition at the base of the neck
adj=[[] for _ in body.data.vertices]
for e in body.data.edges:
 i,j=e.vertices;adj[i].append(j);adj[j].append(i)
area=[v.index for v in body.data.vertices if abs(v.co.x)<.175 and 1.425<v.co.z<1.605]
for step in range(12):
 delta={}
 for i in area:
  v=body.data.vertices[i];x,y,z=v.co
  d=sum((body.data.vertices[j].co for j in adj[i]),Vector())/len(adj[i])-v.co
  delta[i]=d*(.55*g(abs(x),.075,.071)*g(z,1.56,.057))
 for i,d in delta.items():
  body.data.vertices[i].co+=d
  for key in body.data.shape_keys.key_blocks:key.data[i].co+=d
import json
me=body.data;me.calc_loop_triangles();uv=me.uv_layers.active.data
data={'uv':[tuple(l.uv) for l in uv],'tris':[tuple(p.loops) for p in me.loop_triangles],'tones':[tuple(me.color_attributes['Tono'].data[l.vertex_index].color[:3]) for l in me.loops],'xyz':[tuple(me.vertices[l.vertex_index].co) for l in me.loops]}
(root/'work/fibers.json').write_text(json.dumps(data))
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(root/'work/uv6.blend'))
