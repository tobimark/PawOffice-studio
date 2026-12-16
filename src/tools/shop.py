"""Windpost maintenance shop. Sweep cross sections and preserve the original
vertex paints, in glTF coordinates (+Y vertical, +Z forward).
"""
import json
import math
from math import sin, cos, pi
from pathlib import Path
import struct
import bpy
import bmesh
from mathutils import Vector

HERE=Path(__file__).resolve().parent
ORIGINAL=HERE/'palette'
OUT=HERE/(MODEL+'.glb')
def read(path):
    data=path.read_bytes()
    size=struct.unpack_from('<I',data,12)[0]
    return json.loads(data[20:20+size]),data[28+size:]

source,binary=read(ORIGINAL/'Pip.glb')
palette={m['name']:m for m in source['materials']}
palette.update({m['name']:m for m in read(ORIGINAL/'Mica.glb')[0]['materials'] if m['name']=='Lens'})
def get(index):
    a=source['accessors'][index]
    b=source['bufferViews'][a['bufferView']]
    fmt={5123:'H',5125:'I',5126:'3f'}[a['componentType']]
    start=b.get('byteOffset',0)+a.get('byteOffset',0)
    return list(struct.iter_unpack('<'+fmt,binary[start:start+a['count']*struct.calcsize('<'+fmt)]))

def rgb(code):
    return tuple((v/255.)**2.2 for v in bytes.fromhex(code))
def blender(pt):
    x,y,z=pt
    return (x,-z,y)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
group=bpy.data.collections.new(MODEL)
sc.collection.children.link(group)
materials={}
for m,spec in palette.items():
    material=bpy.data.materials.new(m)
    material.use_nodes=True
    nd=material.node_tree
    bs=nd.nodes.get('Principled BSDF')
    vertex=nd.nodes.new('ShaderNodeVertexColor')
    vertex.layer_name='Color'
    vertex.location=(-275,260)
    nd.links.new(vertex.outputs['Color'],bs.inputs['Base Color'])
    bs.inputs['Metallic'].default_value=spec['pbrMetallicRoughness']['metallicFactor']
    bs.inputs['Roughness'].default_value=spec['pbrMetallicRoughness']['roughnessFactor']
    if 'emissiveFactor' in spec:
        bs.inputs['Emission Color'].default_value=(*spec['emissiveFactor'],1.)
        bs.inputs['Emission Strength'].default_value=spec['extensions']['KHR_materials_emissive_strength']['emissiveStrength']
    materials[m]=material

parts=[]
class Part:
    def __init__(self,name,translation=(0,0,0),parent=None):
        parts.append(self)
        self.name=name
        self.translation=translation
        self.parent=parent
        self.verts=[]; self.faces=[]; self.tags=[]; self.colors=[]
    def add(self,verts,faces,mat,color):
        base=len(self.verts)
        self.verts.extend(verts)
        self.faces.extend([base+i for i in tri] for tri in faces)
        self.tags.extend([mat]*len(faces))
        if isinstance(color,str):
            self.colors.extend([rgb(color)]*len(verts))
        else:
            self.colors.extend(color)
    def finish(self):
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata([blender(v) for v in self.verts],[],self.faces)
        mesh.update()
        attrs=mesh.color_attributes.new(name='Color',domain='POINT',type='FLOAT_COLOR')
        mesh.color_attributes.active_color_index=0
        for color,a in zip(self.colors,attrs.data):a.color=(*color,1)
        slots=list(dict.fromkeys(self.tags))
        for slot in slots:mesh.materials.append(materials[slot])
        for p,m in zip(mesh.polygons,self.tags):
            p.material_index=slots.index(m)
            p.use_smooth=True
        mesh.set_sharp_from_angle(angle=math.radians(50))
        ob=bpy.data.objects.new(self.name,mesh)
        group.objects.link(ob)
        if self.parent is not None:ob.parent=self.parent.object
        ob.location=blender(self.translation)
        self.object=ob

def solid(part,verts,faces,mat,col,bevel=0):
    bm=bmesh.new()
    v=[bm.verts.new(p) for p in verts]
    for f in faces:bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if bevel:
        bmesh.ops.bevel(bm,geom=list(bm.edges)+list(bm.verts),offset=bevel,segments=3,
                        profile=.52,affect='EDGES',clamp_overlap=True)
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bm.verts.index_update()
    bm.normal_update()
    verts=[tuple(v.co) for v in bm.verts]
    faces=[[v.index for v in f.verts] for f in bm.faces]
    colors=[tuple(k*(.87+.13*max(-1.,min(1.,v.normal.y*1.6+.35))) for k in rgb(col)) for v in bm.verts]
    part.add(verts,faces,mat,colors)
    bm.free()

def link(n,k):
    faces=[list(range(n)),list(range(n*(k-1),n*k))]
    for j in range(0,(k-1)*n,n):
        for i in range(n):
            l=(i+1)%n
            faces.append([j+i,j+l,j+n+l,j+n+i])
    return faces

def plate(part,mat,col,pts,axis,lo,hi,bevel=.004):
    verts=[]
    for val in [lo,hi]:
        for pt in pts:
            pt=list(pt)
            pt.insert(axis,val)
            verts.append(pt)
    solid(part,verts,link(len(pts),2),mat,col,bevel)

def spool(part,mat,col,axis,center,sections,n=28):
    verts=[]
    for offset,radius in sections:
        for i in range(n):
            a=2*pi*i/n
            p=[radius*cos(a),radius*sin(a)]
            p.insert(axis,offset)
            verts.append(tuple(x+y for x,y in zip(p,center)))
    solid(part,verts,link(n,len(sections)),mat,col)

def loft(part,mat,col,sections,n=40):
    verts=[]
    for z,rx,ry,y,power in sections:
        for i in range(n):
            a=2*pi*i/n
            curve=lambda t:math.copysign(abs(t)**power,t)
            verts.append((rx*curve(cos(a)),y+ry*curve(sin(a)),z))
    solid(part,verts,link(n,len(sections)),mat,col)


def borrow(part,node,scale,skip=(),color=None):
    item=next(i for i in source['nodes'] if i['name']==node)
    for p in source['meshes'][item['mesh']]['primitives']:
        slot=source['materials'][p['material']]['name']
        if slot in skip:continue
        pos=get(p['attributes']['POSITION'])
        col=get(p['attributes']['COLOR_0'])
        idx=get(p['indices'])
        xyz=[tuple(a*b for a,b in zip(pt,scale)) for pt in pos]
        faces=[tuple(el[0] for el in tri) for tri in zip(idx[::3],idx[1::3],idx[2::3])]
        part.add(xyz,faces,slot,color if color and slot=='Hull' else col)

# Horizontal shell cross sections.
def shape(p,mat,col,sections,f=1,n=36):
    verts=[]
    for y,x,z,rx,rz in sections:
        for i in range(n):
            a=2*pi*i/n
            curve=lambda t:math.copysign(abs(t)**f,t)
            verts.append((x+rx*curve(cos(a)),y,z+rz*curve(sin(a))))
    solid(p,verts,link(n,len(sections)),mat,col)
def face(p,mat,col,pts,z,d=.012,b=.003):plate(p,mat,col,pts,2,z,z+d,b)
def trace(p,mat,col,path,w,z):
    face(p,mat,col,path+[(x,y-w) for x,y in reversed(path)],z,w*.42,w*.15)
def stud(p,xyz,r=.018):
    spool(p,A,steel,2,xyz,[(0,r),(.008,r),(.011,r*.67)],10)
    spool(p,R,ink,2,xyz,[(.011,r*.46),(.012,r*.45)],6)
def both(pts,s):return [(x*s,y) for x,y in pts]

H,A,R='Hull','Alloy','Rubber'
ink,deep,teal,sea='192531','193949','27636b','458485'
cream,ivory,brass,gold,steel,red='e6d3ac','f1e4c8','ad7951','ecaa44','7e929b','bc4728'

def cable(p,mat,col,pts,r=.017,n=10,samples=6):
    pts=[Vector(v) for v in pts]
    arr=[pts[0]]+pts+[pts[-1]]
    curve=[]
    for j in range(len(pts)-1):
        a,b,c,d=arr[j:j+4]
        for k in range(samples):
            t=k/samples
            curve.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t))
    curve.append(pts[-1])
    v=[]
    for i,pt in enumerate(curve):
        axis=(curve[min(i+1,len(curve)-1)]-curve[max(0,i-1)]).normalized()
        if i==0: u=axis.orthogonal().normalized()
        else: u=(u-axis*u.dot(axis)).normalized()
        w=axis.cross(u)
        for k in range(n):
            angle=k*2*pi/n
            v.append(tuple(pt+(cos(angle)*u+sin(angle)*w)*r))
    solid(p,v,link(n,len(curve)),mat,col)
def tab(p,mat,col,xyz,dims,b=.009):
    x,y,z=xyz;w,h,d=[a*.5 for a in dims]
    face(p,mat,col,[(x-w,y-h),(x+w,y-h),(x+w,y+h),(x-w,y+h)],z-d,2*d,b)
def ring(p,mat,col,axis,center,sections,n=36):
    verts=[]
    for d,r in sections:
        for i in range(n):
            a=2*pi*i/n
            pt=[r*cos(a),r*sin(a)];pt.insert(axis,d)
            verts.append(tuple(x+y for x,y in zip(center,pt)))
    faces=link(n,len(sections)+1)[2:]
    solid(p,verts,[[ix%len(verts) for ix in f] for f in faces],mat,col)
def save():
    for part in parts:
        part.finish()
    for ar in bpy.context.screen.areas:
        if ar.type=='VIEW_3D':
            sh=ar.spaces.active
            sh.shading.type='SOLID'
            sh.shading.color_type='VERTEX'
            sh.shading.show_cavity=True
            sh.overlay.show_overlays=False
            sh.region_3d.view_location=(0,0,1.08)
            sh.region_3d.view_distance=4.2
            sh.region_3d.view_rotation=(Vector((0,0,0))-Vector((1.45,-4.8,1.9))).to_track_quat('-Z','Y')
    bpy.context.scene.render.engine='BLENDER_EEVEE'
    bpy.context.view_layer.update()
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/(MODEL+'.blend')),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(OUT),export_format='GLB',export_animations=False,
        export_yup=True,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
    doc,data=read(OUT)
    # Reuse the exact material definitions from A1, including its emissive extension.
    doc['materials']=[palette[m['name']] for m in doc['materials']]
    doc['extensionsUsed']=['KHR_materials_emissive_strength']
    def join_glb(path,doc,data):
        head=json.dumps(doc,separators=(',',':')).encode('utf-8')
        head+=b' '*(-len(head)%4)
        data+=b'\0'*(-len(data)%4)
        path.write_bytes(struct.pack('<4sIII4s',b'glTF',2,len(head)+len(data)+28,len(head),b'JSON')+head+
                         struct.pack('<I4s',len(data),b'BIN\0')+data)
    join_glb(OUT,doc,data)
    assert all('COLOR_0' in p['attributes'] for m in doc['meshes'] for p in m['primitives'])
    print(MODEL,[(n['name'],n.get('translation')) for n in doc['nodes']])
    print('triangles',sum(doc['accessors'][p['indices']]['count']//3 for m in doc['meshes'] for p in m['primitives']))
