from pathlib import Path
import json,struct,array
root=Path(__file__).resolve().parents[1]
src=root/'tools/unity-export'
d=json.loads((src/'biology.json').read_text());raw=(src/'biology.bin').read_bytes()
g={'asset':{'version':'2.0','generator':'Easy University · Unity MCP export'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[],'meshes':[],'materials':[],'bufferViews':[],'accessors':[],'animations':[]}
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
    name=m['name'].lower();c=m['color'];alpha=1
    if any(k in name for k in ['membrane','cytoplasm','gel interior','envelope']):c=[.12,.52,.83,1];alpha=.13 if 'gel' in name or 'cytoplasm' in name else .22
    mat={'name':m['name'],'pbrMetallicRoughness':{'baseColorFactor':c[:3]+[alpha],'metallicFactor':.18,'roughnessFactor':.32},'doubleSided':True}
    if alpha<1:mat['alphaMode']='BLEND'
    if any(k in name for k in ['spindle','microtubule','centrosome','fluorescent']):mat['emissiveFactor']=[v*.25 for v in c[:3]]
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
j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4);blob+=b'\0'*((-len(blob))%4)
out=root/'public/models/biology.glb';out.write_bytes(struct.pack('<III',0x46546c67,2,28+len(j)+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob)
print(json.dumps({'file':str(out),'megabytes':out.stat().st_size/1e6,'meshes':len(g['meshes']),'animation_channels':len(anim['channels'])}))
