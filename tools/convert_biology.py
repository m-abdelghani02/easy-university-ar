from pathlib import Path
import json,struct,array
root=Path(__file__).resolve().parents[1]
src=root/'tools/unity-export'
d=json.loads((src/'biology.json').read_text());raw=(src/'biology.bin').read_bytes()
g={'asset':{'version':'2.0','generator':'Easy University · Unity material and animation export'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[],'meshes':[],'materials':[],'bufferViews':[],'accessors':[],'animations':[],'images':[],'textures':[],'samplers':[{'wrapS':10497,'wrapT':10497,'magFilter':9729,'minFilter':9987}]}
texture_indices={}
def add_texture(relative):
    if not relative:return None
    if relative in texture_indices:return texture_indices[relative]
    path=src/relative
    if not path.is_file():return None
    while len(blob)%4:blob.append(0)
    data=path.read_bytes();view=len(g['bufferViews']);g['bufferViews'].append({'buffer':0,'byteOffset':len(blob),'byteLength':len(data)});blob.extend(data)
    image=len(g['images']);g['images'].append({'name':path.stem,'bufferView':view,'mimeType':'image/png'})
    index=len(g['textures']);g['textures'].append({'sampler':0,'source':image});texture_indices[relative]=index;return index
blob=bytearray()
def accessor(values,kind,ctype=5126,limits=False):
    width={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[kind]
    data=array.array('f' if ctype==5126 else 'I',values).tobytes()
    while len(blob)%4:blob.append(0)
    view=len(g['bufferViews']);g['bufferViews'].append({'buffer':0,'byteOffset':len(blob),'byteLength':len(data)});blob.extend(data)
    a={'bufferView':view,'componentType':ctype,'count':len(values)//width,'type':kind}
    if limits:a['min']=[min(values[i::width]) for i in range(width)];a['max']=[max(values[i::width]) for i in range(width)]
    g['accessors'].append(a);return len(g['accessors'])-1
def read(s,integer=False):return list(struct.unpack_from('<'+('I' if integer else 'f')*s['count'],raw,s['offset']))
for m in d['materials']:
    color=m['color'];opacity=max(0,min(1,m.get('opacity',1)))
    shader=m.get('shader','')
    extra={'shader':shader,'detailScale':m.get('detailScale',1),'bumpStrength':m.get('bumpStrength',0),'smoothness':m.get('smoothness',.45),'opacity':opacity,'rimStrength':m.get('rimStrength',0),'normalStrength':m.get('normalStrength',0),'intensity':m.get('intensity',1),'rimColor':m.get('rimColor',[0,0,0]),'emission':m.get('emission',[0,0,0])}
    detail=add_texture(m.get('detailTexture'));normal=add_texture(m.get('normalTexture'))
    if detail is not None:extra['detailTexture']=detail
    if normal is not None:extra['normalTexture']=normal
    rough=max(.12,min(1,1-extra['smoothness']))
    alpha=opacity if shader.endswith('/Membrane') or shader.endswith('/Cytoplasm') else 1
    color_rgba=color[:3]+[alpha]
    mat={'name':m['name'],'pbrMetallicRoughness':{'baseColorFactor':color_rgba,'metallicFactor':0,'roughnessFactor':rough},'doubleSided':False,'extras':{'easyUniversity':extra}}
    if alpha<1:mat['alphaMode']='BLEND'
    if any(abs(x)>1e-5 for x in extra['emission']):mat['emissiveFactor']=extra['emission']
    g['materials'].append(mat)
meshcache={}
def mesh_for(index,material):
    key=(index,material)
    if key in meshcache:return meshcache[key]
    m=d['meshes'][index];p={'attributes':{'POSITION':accessor(read(m['vertices']),'VEC3',limits=True)},'indices':accessor(read(m['indices'],True),'SCALAR',5125)}
    if m['normals']['count']:p['attributes']['NORMAL']=accessor(read(m['normals']),'VEC3')
    if m['uv']['count']:p['attributes']['TEXCOORD_0']=accessor(read(m['uv']),'VEC2')
    if material>=0:p['material']=material
    if m['morphs']:p['targets']=[{'POSITION':accessor(read(s),'VEC3',limits=True)} for s in m['morphs']]
    obj={'name':m['name'],'primitives':[p]}
    if m['morphs']:obj['weights']=[0]*len(m['morphs'])
    meshcache[key]=len(g['meshes']);g['meshes'].append(obj);return meshcache[key]
for f in d['frames']:
    for key,width in [('position',3),('rotation',4),('scale',3)]:f[key]=[f[key][i:i+width] for i in range(0,len(f[key]),width)]
    f['weights']=[[v] if d['nodes'][i]['mesh']>=0 and d['meshes'][d['nodes'][i]['mesh']]['morphs'] else [] for i,v in enumerate(f['weights'])]
first=d['frames'][0]
for i,n in enumerate(d['nodes']):
    obj={'name':f"n{i}_{n['name']}",'translation':first['position'][i],'rotation':first['rotation'][i],'scale':first['scale'][i]}
    if i==0:obj['translation']=[0,0,0]
    if n['mesh']>=0:obj['mesh']=mesh_for(n['mesh'],n['material'])
    g['nodes'].append(obj)
    if n['parent']>=0:g['nodes'][n['parent']].setdefault('children',[]).append(i)
times=accessor([f['time'] for f in d['frames']],'SCALAR',limits=True)
anim={'name':'Mitosis · seven phases','samplers':[],'channels':[]}
for i,n in enumerate(d['nodes']):
    if i==0:continue
    for key,path,kind in [('position','translation','VEC3'),('rotation','rotation','VEC4'),('scale','scale','VEC3'),('weights','weights','SCALAR')]:
        values=[f[key][i] for f in d['frames']]
        if not values[0] or all(v==values[0] for v in values):continue
        a=accessor([x for v in values for x in v],kind)
        sampler=len(anim['samplers']);anim['samplers'].append({'input':times,'output':a,'interpolation':'STEP' if path=='scale' else 'LINEAR'})
        anim['channels'].append({'sampler':sampler,'target':{'node':i,'path':path}})
g['animations']=[anim];g['buffers']=[{'byteLength':len(blob)}]
if not g['images']:
    g.pop('images');g.pop('textures');g.pop('samplers')
j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4);blob+=b'\0'*((-len(blob))%4)
out=root/'public/models/biology.glb';out.write_bytes(struct.pack('<III',0x46546c67,2,28+len(j)+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob)
print(json.dumps({'file':str(out),'megabytes':out.stat().st_size/1e6,'meshes':len(g['meshes']),'animation_channels':len(anim['channels'])}))
