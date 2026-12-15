import bpy,math,sys,os
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=sys.argv[-1])
s=bpy.context.scene
pts=[o.matrix_world@Vector(p) for o in s.objects if o.type=='MESH' for p in o.bound_box]
lo,hi=[Vector([f(p[i] for p in pts) for i in range(3)]) for f in (min,max)]
c=(lo+hi)/2;size=(hi-lo).length
s.world=bpy.data.worlds.new('studio');s.world.color=(.58,.61,.65)
bpy.ops.object.camera_add();a=s.camera=bpy.context.object;a.data.type='ORTHO';a.data.ortho_scale=size*1.06
for i,ang in [(1,0),(2,.95),(3,2.9)]:
 a.location=c+Vector((math.sin(ang),-math.cos(ang),.14))*size*2
 a.rotation_euler=(c-a.location).to_track_quat('-Z','Y').to_euler()
 for k in ['location','rotation_euler']:a.keyframe_insert(data_path=k,frame=i)
bpy.ops.object.light_add(type='SUN');bpy.context.object.data.energy=2;bpy.context.object.rotation_euler=(.7,-.45,-.2)
s.frame_start=1;s.frame_end=3;s.render.fps=24;s.cycles.samples=6;s.cycles.use_denoising=False
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=os.path.splitext(sys.argv[-1])[0]+".blend")
