"""Pose the CC0 Blender Studio stylized male mesh in a single sleeping pose.
Landmarks are in millimetres, converted to game axes before posing."""
from mathutils import Matrix

with bpy.data.libraries.load(str(src.parent/'palette'/'PearlBase.blend')) as (data,out):
    out.meshes=data.meshes
base=out.meshes[0]

def ease(lo,hi,v):
    t=min(1,max(0,(v-lo)/(hi-lo)))
    return t*t*(3-2*t)

def pivot(p,center,axis,degrees):
    q=V(center)
    return q+Matrix.Rotation(math.radians(degrees),3,axis)@(p-q)

def sleep(x,y,z):
    s=1 if x>0 else -1
    u=abs(x)
    p=V((x,y,z))
    # Arms are separate below the armpit. Bring them in, flex forearms and
    # let the hands drop out of the line of the wrists.
    arm=ease(162,208,u)*ease(1440,1280,y)*ease(650,710,y)
    if arm:
        wrist=V((s*401,916,0))
        pos=p.lerp(wrist,.165*ease(961,840,y))
        pos=pivot(pos,(s*409,815,0),'Z',-s*11*ease(851,741,y))
        pos=pivot(pos,wrist,'X',12*ease(961,860,y))
        pos=pivot(pos,wrist,'Y',s*31*ease(1030,884,y))
        pos=pivot(pos,(s*327,1130,-33),'X',(-38 if s<0 else -13)*ease(1190,1060,y))
        pos=pivot(pos,(s*327,1130,-33),'Z',-s*4*ease(1160,1060,y))
        pos=pivot(pos,(s*186,1358,-19),'Z',-s*(14 if s<0 else 16))
        p=p.lerp(pos,arm)
    if x>0:
        p.y-=22*ease(60,214,u)*ease(615,730,y)
    # Feet point down, with one knee drawn further up in suspension.
    if y<958 and u<188:
        p.x+=(p.x-s*85)*.105*ease(115,0,abs(y-493))
        p=pivot(p,(s*98,80,0),'X',(27 if s<0 else 41)*ease(152,46,y))
        p=pivot(p,(s*85,492,0),'X',(48 if s<0 else 22)*ease(574,428,y))
        p=pivot(p,(s*85,492,0),'Z',-s*6*ease(570,410,y))
        p=pivot(p,(s*80,907,0),'X',(-33 if s<0 else -7)*ease(947,757,y))
        p=pivot(p,(s*80,907,0),'Z',s*4*ease(924,761,y))
    # Slight forward curl through the thorax. Tuck and turn the chin.
    p.z-=48*ease(792,1140,y)
    p.z+=41*ease(1250,1520,y)
    p.x*=.92
    if y>1410:
        neck=ease(1410,1492,y)
        p=V((p.x*(1-.065*neck),p.y-(y-1430)*.155*neck,p.z*(1-.15*neck)))
        p=pivot(p,(0,1445,-22),'X',18*neck)
        p=pivot(p,(0,1445,-22),'Y',-5*neck)
        p=pivot(p,(0,1445,-22),'Z',8*neck)
    return p*.00149+V((0,.961,-.04))


# Use the base below the neck. Rebuild the head with continuous, shallow
# planes so the closed lids read even at turntable scale.
import bmesh
from math import exp
bm=bmesh.new()
bm.from_mesh(base)
cut=bmesh.ops.bisect_plane(bm,geom=[*bm.verts,*bm.edges,*bm.faces],
    plane_co=(0,0,1.458),plane_no=(0,0,1),clear_outer=True)
rim=[e for e in cut['geom_cut'] if isinstance(e,bmesh.types.BMEdge)]
for h,scale in [(1.48,.78),(1.518,.85)]:
    new=bmesh.ops.extrude_edge_only(bm,edges=rim)['geom']
    rim=[e for e in new if isinstance(e,bmesh.types.BMEdge)]
    for v in new:
        if isinstance(v,bmesh.types.BMVert):
            v.co.x*=scale
            v.co.y*=scale
            v.co.z=h
bmesh.ops.holes_fill(bm,edges=rim)
bm.normal_update()
bm.to_mesh(base)
bm.free()

alloy('PearlSkin',.02,.86)
begin('PearlBody')
paint=[]
def skin_point(x,y,z,warm=0,shade=1):
    id=g.vert(sleep(x,y,z))
    color=V(rgb(0xffd5b5)).lerp(V(rgb(0xd87569)),warm)*shade
    paint.append((*color,1))
    return id
for vertex in base.vertices:
    x,z,y=vertex.co*1000
    skin_point(x,y,-z,.23*ease(55,0,abs(y-490)),1-.47*ease(1390,1500,y))
for face in base.polygons:g.face(face.vertices[:],ivory,'PearlSkin')

def join(row,last):
    for i in range(len(row)):
        g.face([last[i-1],last[i],row[i],row[i-1]],ivory,'PearlSkin')

# Each horizontal section runs from the nape to the front of the face.
profile=[
    (1487,11,91,108),(1493,34,40,118),(1502,53,-11,125),
    (1517,72,-57,131),(1536,84,-78,137),(1558,95,-91,143),
    (1575,99,-99,145),(1588,102,-103,145),(1603,104,-106,146),
    (1620,105,-108,146),(1646,105,-107,145),(1680,104,-103,141),
    (1712,100,-91,132),(1740,89,-81,117),(1763,70,-68,93),
    (1782,44,-49,61),(1791,15,-22,20)]
def relief(x,y):
    return 10*exp(-(x/15)**2-((y-1577)/18)**2)
last=None
for y,width,back,front in profile:
    row=[]
    for k in range(48):
        a=k*tau/48
        x=width*sin(a)
        z=(front+back+(front-back)*cos(a))/2
        if cos(a)>0:z+=relief(x,y)
        blush=.42*exp(-((abs(x)-57)/36)**2-((y-1581)/18)**2)*max(0,cos(a))
        row.append(skin_point(x,y,z,blush,1-.22*ease(1630,1700,y)))
    if last:join(row,last)
    else:g.face(row[::-1],ivory,'PearlSkin')
    last=row
g.face(last,ivory,'PearlSkin')
for s in [-1,1]:
    last=None
    for k in range(-4,5):
        a=k*.368
        row=[skin_point(s*(101+16*cos(a)*sin(i*tau/14)),1575+31*sin(a),
                        18+18*cos(a)*cos(i*tau/14),.27) for i in range(14)]
        if s<0:row.reverse()
        if last:join(row,last)
        else:g.face(row[::-1],ivory,'PearlSkin')
        last=row
    g.face(last,ivory,'PearlSkin')
human=end()
attr=human.data.color_attributes['Ink']
for loop in human.data.loops:attr.data[loop.index].color=paint[loop.vertex_index]
for p in human.data.polygons:p.use_smooth=True
bpy.data.meshes.remove(base)

# Two tapered brush strokes. Leave the rest of the face uninterrupted.
begin('PearlFeatures')
for s in [-1,1]:
    lid=[]
    for i in range(13):
        u=i/12
        x=21+48*u
        y=1611+5*u-5*sin(pi*u)
        z=19.5+126.5*sqrt(1-(x/104.6)**2)+relief(x,y)+1
        lid.append(sleep(x*s,y,z))
    g.tube(lid,[.0005+.0032*sin(pi*i/12)**.55 for i in range(13)],0x392939,B,8)
end()

# Locks are curved, flattened tapers, with a few longer strands floating
# free of the nape. Keep the temple leads and the crown socket exposed.
alloy('PearlHair',.17,.52)
begin('PearlHair')
midnight=0x101b2c
indigo=0x1b2c44
slate=0x233950
def lock(knots,c,axis=(0,0,1),depth=.53):
    knots=list(map(V,knots))
    pts=[]
    for i in range(len(knots)-1):
        a,b,d,e=knots[max(0,i-1)],knots[i],knots[i+1],knots[min(i+2,len(knots)-1)]
        for j in range(5):
            t=j/5
            pts.append(.5*(2*b+(-a+d)*t+(2*a-5*b+4*d-e)*t*t+(-a+3*b-3*d+e)*t*t*t))
    pts.append(knots[-1])
    last=None
    for i,p in enumerate(pts):
        tangent=(pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]).to_3d().normalized()
        wide=V(axis).cross(tangent).normalized()
        high=tangent.cross(wide)
        row=[]
        for k in range(10):
            a=tau*k/10
            v=p.to_3d()+max(.7,p.w)*(wide*cos(a)+high*sin(a)*depth)
            row.append(g.vert(sleep(*v)))
        if last:
            for k in range(10):
                g.face([last[k-1],last[k],row[k],row[k-1]],c,'PearlHair',1.28 if k==3 else 1)
        else:g.face(row[::-1],c,'PearlHair')
        last=row
    g.face(last,c,'PearlHair')
# Scalp and swept back layers.
last=None
for y,w,d,z in [(1640,99,113,12),(1674,110,131,18),(1711,114,132,15),
                (1754,103,117,12),(1792,72,81,10),(1807,27,32,2)]:
    row=[g.vert(sleep(w*sin(k*tau/32),y,z+d*cos(k*tau/32))) for k in range(32)]
    if last:
        for k in range(32):g.face([last[k-1],last[k],row[k],row[k-1]],midnight,'PearlHair')
    last=row
g.face(last,midnight,'PearlHair')
for i in range(-4,5):
    a=i*.325
    x,z=sin(a),-cos(a)
    lift=23*sin(i*4)
    lock([(72*x,1761,82*z,30),(94*x,1690,105*z,39),
          (99*x+12,1600,108*z,31),(113*x+8,1542+lift,111*z,18),
          (145*x-19,1518+lift,148*z,1)],indigo if i%3==1 else midnight,(x,0,z))
for s in [-1,1]:
    lock([(s*74,1738,-22,37),(s*103,1666,-16,33),(s*115,1606,-27,20),
          (s*148,1581,-42,6),(s*169,1586,-54,1)],indigo,(s,0,0))
    lock([(s*60,1740,82,35),(s*95,1681,76,30),(s*105,1612,69,18),
          (s*97,1549,75,1)],midnight,(s,0,.6))
# Asymmetric parting. The space under the fringe frames the two lids.
lock([(46,1772,74,31),(2,1741,126,45),(-53,1687,133,40),
      (-83,1617,111,20),(-89,1542,85,1)],indigo)
lock([(46,1754,101,27),(23,1700,145,33),(-17,1655,154,21),
      (-55,1624,148,1)],midnight)
lock([(43,1763,95,19),(14,1712,151,24),(-31,1663,159,13),
      (-73,1643,139,1)],slate)
lock([(49,1753,97,17),(73,1719,127,32),(88,1671,119,26),
      (102,1609,96,11),(124,1590,80,1)],indigo)
lock([(47,1746,100,18),(49,1692,140,19),(60,1656,134,11),
      (80,1623,126,1)],midnight)
lock([(32,1787,43,24),(-33,1779,98,37),(-86,1739,91,34),
      (-120,1691,72,17),(-146,1686,42,1)],indigo)
lock([(-25,1759,108,19),(-77,1702,133,25),(-116,1652,108,12),
      (-151,1645,77,1)],midnight)
lock([(51,1779,52,23),(95,1762,77,30),(119,1719,65,18),
      (147,1703,34,1)],midnight)
end()
