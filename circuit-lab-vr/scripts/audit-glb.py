import json,struct,pathlib,hashlib
root=pathlib.Path('public/models'); out={}
def accessor(d,b,i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];fmt={5126:'f',5125:'I',5123:'H',5121:'B'}[a['componentType']];width={'SCALAR':1,'VEC3':3,'VEC2':2,'VEC4':4}[a['type']];size=struct.calcsize(fmt)*width;offset=v.get('byteOffset',0)+a.get('byteOffset',0);return [struct.unpack_from('<'+fmt*width,b,offset+j*v.get('byteStride',size)) for j in range(a['count'])]
for p in sorted(root.glob('*.glb')):
 data=p.read_bytes();n=struct.unpack_from('<I',data,12)[0];d=json.loads(data[20:20+n]);b=data[28+n:]; comps=[]
 for mesh in d['meshes']:
  for pr in mesh['primitives']:
   pts=accessor(d,b,pr['attributes']['POSITION']);ids=[a[0] for a in accessor(d,b,pr['indices'])] if 'indices' in pr else list(range(len(pts)));parent={tuple(round(x,4) for x in pts[i]):tuple(round(x,4) for x in pts[i]) for i in ids}
   def find(x):
    if parent[x]!=x:parent[x]=find(parent[x])
    return parent[x]
   for i in range(0,len(ids),3):
    keys=[tuple(round(x,4) for x in pts[j]) for j in ids[i:i+3]]
    for k in keys[1:]:parent[find(k)]=find(keys[0])
   groups={}
   for pt in parent:groups.setdefault(find(pt),[]).append(pt)
   for pts2 in groups.values():
    if len(pts2)<4:continue
    lo=[min(pt[k] for pt in pts2) for k in range(3)];hi=[max(pt[k] for pt in pts2) for k in range(3)]
    comps.append(dict(material=d.get('materials',[{}])[pr.get('material',0)].get('name',''),min=lo,max=hi,vertices=len(pts2)))
 out[p.name]=dict(bytes=len(data),sha256=hashlib.sha256(data).hexdigest(),nodes=[x.get('name') for x in d.get('nodes',[])],textures=len(d.get('textures',[])),triangles=sum(d['accessors'][pr['indices']]['count']//3 for m in d['meshes'] for pr in m['primitives']),components=comps)
pathlib.Path('glb-audit.json').write_text(json.dumps(out,indent=2))
for name,x in out.items():
 print(name,x['triangles'],'triangles')
 print([(c['material'],c['min'],c['max']) for c in x['components'] if 'Metal' in c['material'] or name in ['servo.glb','led.glb']])
