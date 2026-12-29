import bpy as b, numpy as np, bmesh
from mathutils import Vector
from math import *
from pathlib import Path
root=Path.cwd();dest=root/'work/Plantel6'
sc=b.context.scene;sc.frame_set(1)
arm=b.data.objects['Armature'];arm.data.pose_position='REST'
body,top,short,socks=[b.data.objects[n] for n in ['Cuerpo','Remera','Pantalon','Media']]
def arr(ob):return np.array([p.co[:] for p in ob.data.vertices])
for a in list(body.data.color_attributes):body.data.color_attributes.remove(a)
def reshape():
 for v in top.data.vertices:
  x,y,z=v.co;u=abs(x)
  k=min(1,max(0,(z-1.393)/.064))*min(1,max(0,(u-.026)/.038))
  depth=(y-.018)
  offset=Vector((copysign(.003*k,x),.24*k*depth,.012*k))
  v.co+=offset
  for key in top.data.shape_keys.key_blocks:key.data[v.index].co+=offset
 top.data.update()
reshape()
images={}
for ob in [body,top,short]:
 m=ob.data.materials[0];nt=m.node_tree
 nt.nodes.clear()
 def node(kind,x,y):
  n=nt.nodes.new(kind);n.location=(x,y);return n
 def tex(name,x,y,color=False):
  n=node('ShaderNodeTexImage',x,y)
  if name not in images:
   im=b.data.images.load(str(dest/(name+'.png')),check_existing=False);im.name=name+'_V6'
   if not color:im.colorspace_settings.name='Non-Color'
   im.pack();images[name]=im
  n.image=images[name];return n
 bs=node('ShaderNodeBsdfPrincipled',0,0);out=node('ShaderNodeOutputMaterial',340,0)
 nt.links.new(bs.outputs[0],out.inputs[0])
 name='Piel' if ob==body else 'Tejido'
 albedo=tex('Piel' if ob==body else ob.name,-680,320,True)
 nt.links.new(albedo.outputs[0],bs.inputs[0])
 relief=tex(name+'Normal',-680,-350)
 nm=node('ShaderNodeNormalMap',-315,-350);nm.inputs[0].default_value=.62 if ob==body else .84
 nt.links.new(relief.outputs[0],nm.inputs[1]);nt.links.new(nm.outputs[0],bs.inputs['Normal'])
 rough=tex(name+'Rugosidad',-680,0);nt.links.new(rough.outputs[0],bs.inputs['Roughness'])
 if ob!=body:
  extra=tex('Ocho'+ob.name,-1040,320,True)
  extra.label='Uniforme 08'
arm.data.pose_position='POSE'
sc.frame_set(1)
b.context.preferences.filepaths.save_version=0
dest.mkdir(exist_ok=True)
b.ops.wm.save_as_mainfile(filepath=str(dest/'Plantel.blend'),compress=True)
b.ops.export_scene.gltf(filepath=str(dest/'Plantel.glb'),export_format='GLB',export_animation_mode='ACTIVE_ACTIONS',export_rest_position_armature=True,export_morph=True,export_morph_normal=True)
