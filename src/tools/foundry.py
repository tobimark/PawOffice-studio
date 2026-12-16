# PawOffice Tidehall. Dimensions use the game's x/right, y/up, z/front system.
import bpy, math, mathutils, random
from pathlib import Path
from math import sin,cos,pi,sqrt
V=mathutils.Vector
D=Path(__file__).resolve().parents[1]/'assets'
D.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(77)
mats={}
def alloy(name,metal,rough,tint=0,power=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    if power:
        p.inputs['Base Color'].default_value=(.02,.02,.02,1)
        p.inputs['Emission Color'].default_value=(*rgb(tint),1)
        p.inputs['Emission Strength'].default_value=power
    else:
        p.inputs['Base Color'].default_value=(1,1,1,1)
        col=m.node_tree.nodes.new('ShaderNodeVertexColor')
        col.layer_name='Ink'
        m.node_tree.links.new(col.outputs['Color'],p.inputs['Base Color'])
    mats[name]=m
def rgb(n):return [((n>>k&255)/255)**2.2 for k in (16,8,0)]
alloy('Enamel',.37,.46)
alloy('Gunmetal',.78,.31)
alloy('Bakelite',.11,.7)
alloy('Filament',0,.33,0xffcf81,3.8)
alloy('Coolant',0,.4,0x71faf3,2.4)
alloy('Tail',0,.33,0xff4326,3)
alloy('Tubelight',0,.28,0xffedd2,3.3)
alloy('TaskLight',0,.35,0xffc26e,4.2)
M='Gunmetal';B='Bakelite';E='Enamel'
blk=0x141d2a;gray=0x334857;dark=0x20323f;steel=0x7d8f97;tin=0x637581;teal=0x278186
copper=0xc16e41;gold=0xe59639;red=0xc4432b;milk=0xe5d6b7;jet=0x0a1018;ice=0x6abdb9
alloy('Brass',.61,.39)
alloy('Porcelain',.08,.64)
alloy('Green',0,.35,0x82ef9f,1.9)
alloy('Soft',0,.38,0xffac55,1.85)
alloy('Blue',0,.35,0x43b5ca,1.62)
alloy('Ruby',0,.45,0xf34932,1.68)
br='Brass';P='Porcelain';jade=0x287a78;lime=0xbdd9ca;iris=0x275474;ox=0x873828;blue=0x25445d;peel=0xcb8138
class Kit:
    def __init__(self,n,origin=(0,0,0),yaw=0):
        self.n=n; self.v=[]; self.f=[]; self.c=[]; self.mat=[]
        self.b=V(origin);self.yaw=yaw
    def vert(self,p):
        x,y,z=p
        a=self.yaw
        x,y,z=V((x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)))+self.b
        self.v.append((x,-z,y))
        return len(self.v)-1
    def face(self,ids,c,m=E,k=1):
        self.f.append(tuple(ids))
        self.mat.append(list(mats).index(m))
        self.c.append(tuple(min(1,v*k) for v in rgb(c))+(1,))
    def tube(self,pts,r,c,m=B,n=9):
        # Parallel transport along a polyline. Hard end caps and a faceted satin finish.
        ps=list(map(V,pts))
        prev=None; ax=None
        for j,p in enumerate(ps):
            d=(ps[min(j+1,len(ps)-1)]-ps[max(j-1,0)]).normalized()
            if ax is None:ax=d.orthogonal()
            ax=(ax-d*ax.dot(d)).normalized(); ay=d.cross(ax)
            R=r if isinstance(r,(float,int)) else r[j]
            ring=[self.vert(p+R*(ax*cos(i*2*pi/n)+ay*sin(i*2*pi/n))) for i in range(n)]
            if prev is None:self.face(ring[::-1],c,m)
            else:
                for i in range(n):self.face((prev[i-1],prev[i],ring[i],ring[i-1]),c,m)
            prev=ring
        self.face(prev,c,m)
    def plate(self,x,y,z,w,h,d,c,m=E,r=.012,a=0,flat=False):
        if (min(w,h)<.074 and max(w,h)<.39 and (r<=.012 or d<.04)) or r<=0:
            rows=[]
            for t in [-d/2,d/2]:
                vs=[]
                for u,v in [(w/2,h/2),(-w/2,h/2),(-w/2,-h/2),(w/2,-h/2)]:
                    X=u*cos(a)-v*sin(a);Y=v*cos(a)+u*sin(a)
                    vs.append(self.vert((x+X,y+t,z-Y) if flat else (x+X,y+Y,z+t)))
                rows.append(vs)
            lo,hi=rows
            self.face(lo[::-1],c,m,.7)
            for i in range(4):self.face((lo[i-1],lo[i],hi[i],hi[i-1]),c,m,.82)
            self.face(hi,c,m)
            return
        r=min(r,w*.47,h*.47)
        b=min(.016,r*.38,d*.28)
        last=None
        for k,(dr,t) in enumerate([(b,-d/2),(0,-d/2+b),(0,d/2-b),(b,d/2)] if b>.002 else [(0,-d/2),(0,d/2)]):
            ring=[]
            for l in range(4):
                for i in range(3 if r>.024 else 2):
                    angle=(l+i/(2 if r>.024 else 1))*pi/2
                    u=(w/2-r)*(1 if l in (0,3) else -1)+(r-dr)*cos(angle)
                    v=(h/2-r)*(1 if l<2 else -1)+(r-dr)*sin(angle)
                    X=u*cos(a)-v*sin(a);Y=v*cos(a)+u*sin(a)
                    ring.append(self.vert((x+X,y+t,z-Y) if flat else (x+X,y+Y,z+t)))
            if last:
                for i in range(len(ring)):self.face((last[i-1],last[i],ring[i],ring[i-1]),c,m,1.3 if k==3 else .86)
            else:self.face(ring[::-1],c,m,.7)
            last=ring
        self.face(last,c,m)
    def finish(self):
        mesh=bpy.data.meshes.new(self.n);mesh.from_pydata(self.v,[],self.f)
        for m in mats.values():mesh.materials.append(m)
        colors=mesh.color_attributes.new(name='Ink',type='BYTE_COLOR',domain='CORNER')
        for p,col,mat in zip(mesh.polygons,self.c,self.mat):
            p.material_index=mat
            for i in p.loop_indices:colors.data[i].color=col
        mesh.update()
        o=bpy.data.objects.new(self.n,mesh)
        bpy.context.scene.collection.objects.link(o)
        return o

def box(*args,**kwargs):g.plate(*args,**kwargs)
def flat(*args,**kwargs):g.plate(*args,**kwargs,flat=True)
def rod(p,q,r,c,m=M,n=10):g.tube([p,q],r,c,m,n)
def disc(x,y,z,r,d,c,m=M,n=16):rod((x,y,z-d/2),(x,y,z+d/2),r,c,m,n)
def stud(x,y,z,r=.019):
    disc(x,y,z,r*1.35,.007,jet,B,10)
    disc(x,y,z+.008,r,.014,steel,M,6)
    box(x,y,z+.016,r*1.36,r*.29,.004,jet,B,.001,.63)
def ports(x,y,z,w,h):
    for i in (-1,1):
        for j in (-1,1):stud(x+i*w*.5,y+j*h*.5,z)
def slot(x,y,z,w,h):
    box(x,y,z,w,h,.018,jet,B,.01)
    for i in range(int(h/.052)):box(x,y+h/2-.022-i*.052,z+.012,w*.9,.014,.026,gray,M,.003)
def hazard(x,y,z,count,size=.09):
    box(x,y,z,count*size*1.3+.06,size*1.12,.015,blk,B)
    for j in range(count):box(x+size*1.3*(j-(count-1)*.5),y,z+.01,size*.49,size*1.04,.012,gold,E,.001,-.48)
def cord(pts,r=.034,c=jet,m=B):
    pieces=[]
    v=[V(p) for p in pts];v=[v[0]]+v+[v[-1]]
    for j in range(1,len(v)-2):
        a,b,d,e=v[j-1:j+3]
        for k in range(6):
            t=k/6
            pieces.append(.5*(2*b+(-a+d)*t+(2*a-5*b+4*d-e)*t*t+(-a+3*b-3*d+e)*t*t*t))
    g.tube(pieces+[v[-1]],r,c,m,9)


def begin(name,origin=(0,0,0),yaw=0):
    global g
    g=Kit(name,origin,yaw)
def end(origin=None,rot=0):
    o=g.finish()
    if origin:
        x,y,z=origin
        o.location=(x,-z,y)
    o.rotation_euler.z=rot
    return o
def save(name):
    bpy.context.preferences.filepaths.save_version=0
    bpy.context.scene['Artlab']='Tidehall / PawOffice 07'
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            rg=area.spaces.active.region_3d
            rg.view_distance=14
            rg.view_location=(0,-1.7,1.36)
            rg.view_rotation=V((-.15,1,-.28)).to_track_quat('-Z','Y')
            area.spaces.active.shading.color_type='VERTEX'
    bpy.ops.wm.save_as_mainfile(filepath=str(D/(name+'.blend')),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(D/(name+'.glb')),export_format='GLB',export_yup=True,export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='MATERIAL')
def ring(x,y,z,r,w,d,c,m=M,n=42,up=False,a=0,arc=2*pi):
    # Front and rear annular faces with independent inner and outer walls.
    first=None
    for i in range(n+1):
        alpha=a+i*arc/n
        row=[]
        for radius,off in [(r-w,-d/2),(r,-d/2),(r,d/2),(r-w,d/2)]:
            dx=radius*cos(alpha)
            dy=radius*sin(alpha)
            row.append(g.vert((x+dx,y+off,z-dy) if up else (x+dx,y+dy,z+off)))
        if not i:first=row
        else:
            for j in range(4):g.face([prev[j-1],prev[j],row[j],row[j-1]][::-1],c,m,1 if j in (0,3) else .83)
        prev=row
    if arc<2*pi-.001:g.face(first,c,m);g.face(prev[::-1],c,m)
def knob(x,y,z,r,c):
    disc(x,y,z,r*.99,.03,jet,B)
    disc(x,y,z+.046,r*.76,.086,c)
    disc(x,y,z+.09,r*.66,.011,c,E)
    box(x-.17*r,y+.36*r,z+.099,r*.12,r*.49,.011,milk,P,.002,.45)
def pad(x,y,z,r,h,c,m=M,n=32):
    rod((x,y-h*.5,z),(x,y+h*.5,z),r,c,m,n)
def spool(x,y,z,r,width,c,m=M,n=24):
    disc(x,y,z,r,width,c,m,n)
    for s in [-1,1]:disc(x,y,z+s*width*.49,r*1.12,width*.13,dark,M,n)
def lamp(x,y,z,w,c='Soft'):
    box(x,y,z,w+.135,.14,.12,blk,B,.027)
    box(x,y-.01,z+.049,w+.12,.105,.061,steel,M,.021)
    box(x,y-.014,z+.083,w,.066,.032,0,c,.022)
    for a in [-1,1]:box(x+a*(w*.5+.039),y,z+.034,.056,.141,.129,gold,E)
def plate(x,y,z,w,h,c=blue):
    box(x,y,z,w,h,.064,blk,B,.04)
    box(x,y,z+.033,w-.038,h-.044,.04,c,E,.027)
    ports(x,y,z+.055,w-.114,h-.107)
def rung(start,end,r=.042):
    rod(start,end,r,steel,M)
    for a in [start,end]:
        b=tuple((a[i]*.86+(end if a==start else start)[i]*.14) for i in range(3))
        rod(a,b,r*1.23,gray,M)
def drum(x,y,z,r,h,c,m=E):
    pad(x,y,z,r,h,c,m)
    for t in [-.46,-.3,.32,.46]:
        pad(x,y+t*h,z,r+.016,.046,tin,M)
    pad(x,y+.495*h,z,r*.89,.027,dark,M)
    pad(x+r*.36,y+.515*h,z,.047,.034,gray,M)
