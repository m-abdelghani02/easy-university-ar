from pathlib import Path
import bpy,sys,json,math
from mathutils import Vector
root=Path(__file__).resolve().parents[1];models=root/'public/models'
kind=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'heart'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(models/(kind+'.glb')))
scene=bpy.context.scene
if kind=='heart':
    for obj in list(scene.objects):
        if obj.type=='MESH' and not obj.name.startswith('heart.'):bpy.data.objects.remove(obj,do_unlink=True)
    for image in bpy.data.images:
        if max(image.size)>1024:image.scale(1024,1024)
    bpy.ops.export_scene.gltf(filepath=str(models/'heart.glb'),export_format='GLB',export_animations=True,export_yup=True,export_image_format='JPEG',export_jpeg_quality=85)
    scene.frame_start=0;scene.frame_end=24;scene.render.fps=24
else:
    # Decimate detailed static geometry; preserve every animated blend shape.
    for obj in list(scene.objects):
        if obj.type=='MESH' and not obj.data.shape_keys and len(obj.data.polygons)>500:
            bpy.context.view_layer.objects.active=obj;mod=obj.modifiers.new('Web detail budget','DECIMATE');mod.ratio=.45;bpy.ops.object.modifier_apply(modifier=mod.name)
    # Browser uses the original Unity export; Blender is only used for USDZ here.
    # Sample the complete timeline at 10 fps for the USDZ preview.
    scene.frame_start=1;scene.frame_end=505;scene.frame_step=3;scene.render.fps=24
# Parent all top-level objects to one physical-scale mount for AR Quick Look.
scene.frame_set(scene.frame_start)
meshes=[o for o in scene.objects if o.type=='MESH']
points=[o.matrix_world@Vector(p) for o in meshes if max(o.scale)>0.0001 for p in o.bound_box]
lo=Vector([min(p[i] for p in points) for i in range(3)]);hi=Vector([max(p[i] for p in points) for i in range(3)]);centre=(lo+hi)/2
mount=bpy.data.objects.new('Easy University AR mount',None);scene.collection.objects.link(mount)
for obj in list(scene.objects):
    if obj!=mount and obj.parent is None:obj.parent=mount
scale=.25/max(hi.z-lo.z,.01);mount.scale=Vector((scale,scale,scale));mount.location=-centre*scale;mount.location.z+=(hi.z-lo.z)*scale/2
bpy.context.scene.world=None
props={p.identifier for p in bpy.ops.wm.usd_export.get_rna_type().properties}
args={'filepath':str(models/(kind+'.usdz')),'export_animation':True,'selected_objects_only':False,'visible_objects_only':False,'export_materials':True,'export_lights':False}
for key,value in [('export_armatures',True),('export_shapekeys',True),('convert_orientation',True),('export_global_forward_selection','NEGATIVE_Z'),('export_global_up_selection','Y')]:
    if key in props:args[key]=value
bpy.ops.wm.usd_export(**args)
print(json.dumps({'kind':kind,'glb_bytes':(models/(kind+'.glb')).stat().st_size,'usdz_bytes':(models/(kind+'.usdz')).stat().st_size,'animation_exported':True}))
