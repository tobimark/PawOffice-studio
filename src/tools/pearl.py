"""Pearl · Tidehall 12, the silent sleeper. Run in Blender with -b -P."""
from pathlib import Path
src=Path(__file__).with_name('foundry.py')
exec(compile(src.read_text(encoding='utf8'),str(src),'exec'))
from math import tau

ivory=0xffe7bf
ink=0x102330
oil=0x183b49
sea=0x21515a
sun=0xe0812e
brass=0xe59646
alloy('Glaze',.18,.34)
G='Glaze'

# Horizontal cross sections in game coordinates. Optional offset and superellipse.
def loft(profile,c,m=G,n=28,power=1):
    last=None
    def curve(t):return math.copysign(abs(t)**power,t)
    for y,w,d,z in profile:
        row=[g.vert((w*curve(sin(k*tau/n)),y,z+d*curve(cos(k*tau/n)))) for k in range(n)]
        if last:
            for i in range(n):g.face([last[i-1],last[i],row[i],row[i-1]],c,m)
        else:g.face(row[::-1],c,m)
        last=row
    g.face(last,c,m)

def bulb(x,y,z,w,h,d,c,m=G):
    g.b.x+=x
    loft([(y+h*sin(a),w*cos(a),d*cos(a),z) for a in (i*.29 for i in range(-5,6))],c,m,18)
    g.b.x-=x

def taper(a,b,steps,c,m=G,n=16):
    g.tube([V(a).lerp(V(b),u) for u,r in steps],[r for u,r in steps],c,m,n)

def socket(a,b,r):
    taper(a,b,[(0,r),(.23,r),(.28,r*.78),(.95,r*.78),(1,r*.68)],ink,M)
    for u,v,k,c,m in [(.18,.32,1,brass,br),(.37,.49,.85,0,'Soft'),(.53,.76,.9,oil,E),(.82,.93,.78,tin,M)]:
        taper(a,b,[(u,k*r),(v,k*r)],c,m,12)

portrait=src.with_name('pearl_body.py')
exec(compile(portrait.read_text(encoding='utf8'),str(portrait),'exec'))

# Flexible portion between each pair of strain reliefs. Keep its endpoints
# straight so the corrugated sleeve meets the ferrules along their axis.
def hose(name,points,color,r):
    begin(name)
    pts=list(map(V,points))
    path=[]
    for i in range(len(pts)-1):
        a,b,c,d=pts[max(0,i-1)],pts[i],pts[i+1],pts[min(i+2,len(pts)-1)]
        for j in range(10):
            t=j/10
            path.append(.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t))
    path.append(pts[-1])
    g.tube(path,r,color,G,14)
    length=0
    arc=[0]
    for i,(a,b) in enumerate(zip(path,path[1:])):
        length+=(b-a).length
        arc.append(arc[-1]+(b-a).length)
        if length>.068:
            v=(b-a).normalized()*.009
            rod(a-v,a+v,r*1.1,brass if i%13==0 else gray,M,12)
            length-=.068
    obj=end()
    if name=='PearlCrown':
        # U follows the centreline, including both vertical end sections.
        uv=obj.data.uv_layers.new(name='Flow')
        for loop in obj.data.loops:
            row=loop.vertex_index//14
            if row<len(arc):uv.data[loop.index].uv=(arc[row]/arc[-1],0)

# Separate feeds for the occipital, sternum and thoracic ports.
begin('PearlPorts')
crown=sleep(0,1772,-44)
cranial=crown+V((0,.116,-.051))
heart=sleep(0,1271,118)
spine=sleep(0,1300,-75)
socket(crown,cranial,.081)
socket(heart,heart+V((0,0,.153)),.092)
socket(spine,spine-V((0,0,.173)),.098)
for s in [-1,1]:
    temple=sleep(97*s,1660,14)
    socket(temple,temple+V((.048*s,0,0)),.041)
    cord([temple+V((.048*s,0,0)),temple+V((.099*s,.012,-.013)),
          (.293*s,3.49,-.126),(.258*s,3.617,-.23),(.331*s,3.821,-.322),(.33*s,3.937,-.33)],.017,ink)
    pad(.33*s,3.941,-.33,.046,.127,brass,br)
    # Paired monitoring leads under the collarbones.
    pin=sleep(91*s,1318,98)
    socket(pin,pin+V((0,0,.059)),.032)
    cord([pin+V((0,0,.055)),pin+V((.038*s,-.082,.135)),
          (.335*s,2.57,.317),(.555*s,2.422+.133*s,.231),(.721*s,2.58+.188*s,-.018),
          (.785*s,3.12,-.144),(.626*s,3.64,-.449),(.52*s,4,-.553)],.012,0xae5430)
    pad(.52*s,3.933,-.553,.045,.123,tin,M)
end()

hose('PearlCrown',[cranial,cranial+V((0,.072,-.04)),(-.17,3.771,-.137),
                   (-.405,3.697,-.179),(-.652,3.729,-.129),(-.715,3.848,-.118)],oil,.043)
hose('PearlHeart',[heart+V((0,0,.148)),heart+V((0,0,.296)),(.091,2.776,.568),
                   (.452,2.624,.618),(.504,2.418,.692),(.01,2.224,.743),(-.403,1.938,.628),
                   (-.361,1.559,.483),(.183,1.249,.476),(.529,1.087,.55),(.592,.708,.558)],0x3d2928,.045)
hose('PearlSpine',[spine-V((0,0,.15)),spine-V((0,0,.293)),(-.203,2.972,-.739),
                   (-.535,2.858,-.71),(-.762,2.362,-.444),(-.758,1.683,-.29),
                   (-.685,1.143,-.437),(-.623,.845,-.548),(-.623,.705,-.548)],oil,.058)

alloy('PearlTrace',0,.5,0xffb24a,2)
begin('PearlVessel')
# Turned and painted collars, ceramic insulation, index marks and lid vents.
for y,r,h,c,m in [
    (.068,1.214,.132,ink,B),(.146,1.282,.074,tin,M),(.21,1.263,.065,oil,M),
    (.323,1.23,.193,sea,E),(.43,1.267,.045,brass,br),(.48,1.202,.058,ink,M),
    (.52,1.176,.045,tin,M),(.552,1.15,.021,oil,M),
    (4.003,1.152,.026,oil,M),(4.047,1.188,.069,ink,M),(4.121,1.251,.095,brass,br),
    (4.239,1.221,.157,sea,E),(4.336,1.153,.051,tin,M),(4.4,1.012,.083,oil,M),
    (4.47,.778,.072,sea,E),(4.519,.491,.043,ink,M),(4.55,.295,.041,brass,br)]:
    pad(0,y,0,r,h,c,m,72)
for y in [.571,3.986]:
    ring(0,y,0,1.145,.061,.039,oil,M,72,True)
    ring(0,y,0,.976,.026,.013,0,'Coolant',72,True)
    ring(0,y,0,.68,.037,.013,0,'Blue',72,True)
    ring(0,y,0,.51,.044,.013,steel,M,72,True)
    pad(0,y,0,.35,.028,teal,E,48)
    pad(0,y,0,.26,.036,0,'Blue',48)
for y in [.547,4.008]:
    ring(0,y,0,1.154,.033,.024,0,'Blue',72,True)
for i in range(12):
    g.yaw=i*tau/12
    for y in [.308,4.222]:
        if i==0:continue
        if i%3==0:
            box(0,y,1.229,.33,.265,.137,ink,M,.04)
            box(0,y,1.307,.253,.238,.067,sun,E,.04)
            for s in [-1,1]:stud(s*.078,y,1.345,.026)
        else:
            box(0,y,1.219,.37,.133,.038,oil,M,.035)
            for j in range(-3,4):box(j*.045,y,1.248,.023,.091,.022,tin if y<1 else brass,M,.005,-.32)
    flat(0,4.443,.889,.191,.122,.026,ink,M)
    pad(0,4.471,.889,.048,.051,brass,br,6)
    flat(0,.569,.89,.049,.117,.014,teal)
g.yaw=0
# The pressure gauge below reads the tank. This recessed phosphor display
# belongs to the upper, neural circuit. Bake a trace for static GLB readers.
box(0,4.212,1.221,.862,.309,.173,ink,M,.058)
box(0,4.212,1.306,.767,.248,.062,brass,br,.044)
box(0,4.212,1.339,.689,.19,.027,jet,B,.038)
for s in [-1,1]:
    stud(s*.393,4.212,1.313,.019)
    box(.457*s,4.212,1.194,.074,.173,.048,ink,M)
    for i in range(3):box(.457*s,4.163+i*.049,1.226,.045,.023,.021,0,'Soft')
for i in range(70):
    a=i*.18
    x=(i-34.5)*.0088
    y=4.212+.017*sin(2*a)+.01*sin(5*a)+.042*sin(7*a)*max(0,cos(a))**6
    box(x,y,1.359,.009,.021,.006,0,'PearlTrace',0)
# Flush brass serial plate and small analogue pressure gauge.
box(0,.312,1.249,.71,.32,.172,ink,M,.035)
plate(0,.312,1.351,.654,.302,oil)
for i,rows in enumerate([['010','110','010','010','111'],['111','001','111','100','111']]):
    for j,row in enumerate(rows):
        for k,ch in enumerate(row):
            if ch=='1':box((i*4+k-3)*.032,.377-j*.032,1.412,.032,.032,.008,ivory,P,0)
for s in [-1,1]:
    box(s*.191,.314,1.413,.064,.022,.018,0,'Soft')
    g.yaw=s*.986
    for y in [.45,4.08]:
        box(0,y,1.204,.221,.26,.194,sun,E,.046)
        stud(0,y,1.308,.038)
    rod((0,.48,1.223),(0,4.02,1.223),.049,steel,M,14)
    for y in [.646,3.868]:
        pad(0,y,1.223,.079,.223,oil,M,12)
        pad(0,y,1.223,.082,.046,brass,br)
    g.yaw=s*2.23
    rod((0,.49,1.189),(0,4.037,1.189),.061,oil,M,14)
    rod((0,.488,1.235),(0,4.021,1.235),.033,brass,br,12)
    for y in [.586,1.22,3.33,3.944]:pad(0,y,1.193,.092,.104,tin,M)
    for y in [.47,4.092]:box(0,y,1.181,.244,.248,.213,sea,E,.043)
g.yaw=-.692
for i in range(27):
    box(0,.853+i*.106,1.123,.086 if i%5==0 else .04,.009,.006,ivory,P,0)
g.yaw=-.548
disc(0,.373,1.236,.201,.218,ink)
disc(0,.373,1.35,.175,.046,brass,br,32)
disc(0,.373,1.379,.141,.02,ivory,P,32)
for i in range(13):
    a=-.54+i*.343
    box(.111*cos(a),.373+.111*sin(a),1.397,.032,.012,.009,ink if i>2 else red,B,0,a)
box(.028,.404,1.411,.159,.019,.011,red,E,0,.85)
stud(0,.373,1.42,.026)
g.yaw=.575
hazard(0,.325,1.256,4,.11)
g.yaw=0
for x,y,z,s in [(-.715,4.007,-.118,-1),(.592,.563,.558,1),(-.623,.563,-.548,1)]:
    socket((x,y,z),(x,y+s*.161,z),.11)
for x,z in [(-.742,.379),(.775,-.362),(-.32,.74),(.32,-.74)]:
    pad(x,.588,z,.1,.053,tin,M)
    pad(x,.62,z,.064,.019,0,'Coolant')
end()

# Static translucent fallback for external GLB viewers.
def clear(name,tint,alpha):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value=(*rgb(tint),1)
    p.inputs['Alpha'].default_value=alpha
    p.inputs['Roughness'].default_value=.16
    m.diffuse_color=(*rgb(tint),alpha)
    m.surface_render_method='BLENDED'
    mats[name]=m
clear('PearlGlass',0xb6fafa,.11)
clear('PearlBrine',0x117675,.31)
clear('PearlAir',0xaaffff,.48)
begin('PearlWindow')
ring(0,2.28,0,1.118,.022,3.46,0xffffff,'PearlGlass',96,True)
pad(0,2.17,0,1.093,3.23,0xffffff,'PearlBrine',96)
end()

begin('PearlFoam')
for i in range(68):
    x,z=[(-.742,.379),(.775,-.362),(-.32,.74),(.32,-.74)][i%4]
    r=random.uniform(.014,.052) if i%3 else random.uniform(.009,.018)
    bulb(x+random.uniform(-.118,.118),random.uniform(.67,3.72),z+random.uniform(-.118,.118),r,r,r,0xffffff,'PearlAir')
end()

bpy.context.preferences.filepaths.save_version=0
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        view=area.spaces.active
        view.shading.type='SOLID'
        view.shading.color_type='VERTEX'
        view.overlay.show_overlays=False
        view.region_3d.view_location=(0,0,2.28)
        view.region_3d.view_distance=7.1
        view.region_3d.view_rotation=V((-.21,1,-.08)).to_track_quat('-Z','Y')
bpy.data.objects['PearlWindow'].display_type='WIRE'
bpy.ops.wm.save_as_mainfile(filepath=str(D/'Pearl.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(D/'Pearl.glb'),export_format='GLB',export_yup=True,
    export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='MATERIAL')
