import bpy,json
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
for kind in ['heart','biology']:
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 bpy.ops.wm.usd_import(filepath=str(root/'public/models'/(kind+'.usdz')),import_visible_only=False)
 scene=bpy.context.scene
 meshes=[o for o in scene.objects if o.type=='MESH']
 report={'asset':kind,'meshes':len(meshes),'actions':len(bpy.data.actions),'frames':[]}
 for frame in [1,8,16,24] if kind=='heart' else [1,80,160,240,320,400,504]:
  scene.frame_set(frame);dg=bpy.context.evaluated_depsgraph_get();coords=[]
  for obj in meshes:
   evaluated=obj.evaluated_get(dg)
   if len(evaluated.data.vertices):
    for v in list(evaluated.data.vertices)[::37]:
     p=evaluated.matrix_world@v.co;coords.extend(round(x,5) for x in p)
  report['frames'].append({'frame':frame,'signature':hash(tuple(coords))})
 print('USDZ_INSPECTION '+json.dumps(report))
