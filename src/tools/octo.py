"""Octo / A-Juan. A walking, soft-jointed optical technician for station 06.
The eight chains are modelled in contact pose. Each socket is a separate
metal island, the inner hoses span adjacent flexure rings.
No external meshes. Y up and +Z towards the player in builder coordinates.
"""
from pathlib import Path
src=Path(__file__).resolve().with_name('foundry.py')
exec(compile(src.read_text(encoding="utf-8"),str(src),"exec"))
carmine=0xab3025
peel=0xe4512d
scar=0x8c2824
biscuit=0xffdb9c
pale=0xefe1bc
gilt=0xcc8236
wine=0x502832
seal=0x11232a
jade=0x23787e
alloy("OctoGlass",.49,.148)
alloy("Cup",.19,.43)
alloy("Gilt",.68,.321)
alloy("OLED",.04,.24,0x68fff4,3.8)
G="Gilt"
def hook(obj,parent):
    obj.parent=parent
    return obj

# The outside shell follows an offset ovoid. The crown tips toward the back.
def bell(profile,col,mat=E,start=0,arc=2*pi,n=56):
    prev=None
    for y,r,z0 in profile:
        row=[]
        for i in range(n+1):
            a=start+arc*i/n
            row.append(g.vert((r*sin(a),y,r*.925*cos(a)+z0)))
        if prev is not None:
            for i in range(n):g.face([prev[i],prev[i+1],row[i+1],row[i]],col,mat)
        prev=row
def lens(z0,x0,y0,profile,col,mat,n=40):
    prev=None
    for z,r in profile:
        row=[g.vert((x0+r*cos(i*2*pi/n),y0+r*sin(i*2*pi/n),z0+z)) for i in range(n)]
        if prev:
            for i in range(n):g.face([prev[i-1],prev[i],row[i],row[i-1]],col,mat)
        prev=row
    g.face(prev,col,mat)
def glyph(s,x,y,z,c):
    for d,pattern in enumerate(s):
        for bit,(dx,dy,w,h) in zip(pattern,[(0,.034,.039,.011),(-.02,.017,.01,.036),(.02,.017,.01,.036),(0,-.034,.039,.011),(0,0,.039,.011),(-.02,-.017,.01,.036),(.02,-.017,.01,.036)]):
            if bit=='1':box(x+d*.064+dx,y+dy,z,w,h,.008,c,E,0)

begin('OctoMantle')
# Hard lower lip above the radial distribution manifold.
dome=[(-.465,.312,0),(-.41,.428,0),(-.302,.503,0),(-.178,.55,-.01),(-.031,.578,-.023),(.087,.599,-.041),(.197,.588,-.066),(.312,.549,-.103),(.436,.465,-.151),(.524,.357,-.188),(.586,.207,-.21),(.605,.059,-.219),(.605,0,-.219)]
bell(dome,scar)
# Separate orange ceramic plates with dark rubber expansion joints.
for i in range(8):
    a=pi*.25*i
    bell([(h,r+.009,z) for h,r,z in dome[5:-1]],peel if i not in (2,6) else carmine,E,a-.384,.768,9)
    bell([(.101,.615,-.041),(.13,.617,-.047)],pale if i in (0,1,7) else carmine,E,a-.383,.766,9)
    if i in (2,6):bell([(.188,.604,-.068),(.307,.566,-.103)],jade,E,a-.371,.742,9)
    if i==0:
        for j in range(3):bell([(.444,.469,-.155),(.52,.381,-.189)],pale,E,a-.28+j*.226,.094,3)
# Crown seal, oil filler and loop handle
for z,y,r,h,c,m in [(-.22,.6,.162,.051,seal,B),(-.22,.637,.143,.044,gilt,G),(-.22,.663,.117,.037,jade,E),(-.22,.684,.086,.013,seal,B)]:
    pad(0,y,z,r,h,c,m)
for s in (-1,1):
    pad(s*.061,.709,-.22,.016,.06,gilt,G,12)
rod((-.061,.742,-.22),(.061,.742,-.22),.017,gilt,G)
for y,r,d,c,m in [(-.481,.342,.096,jet,B),(-.44,.432,.076,jade,E),(-.39,.476,.038,gilt,G),(-.354,.493,.045,carmine,E),(-.33,.494,.021,pale,E)]:
    pad(0,y,0,r,d,c,m,56)
for i in range(16):
    t=i*pi/8
    flat(.438*sin(t),-.448,.438*cos(t),.039,.029,.063,seal if i%4 else biscuit,M if i%4 else E,.003,t)
# Low cheek casing, rear fan and side drive covers.
for s in (-1,1):
    for r,x,c,m in [(.215,.553,jet,B),(.196,.589,biscuit,E),(.155,.619,gilt,G),(.131,.629,seal,B),(.093,.637,jade,E)]:
        rod(((x-.052)*s,-.086,-.108),(x*s,-.086,-.108),r,c,m,24)
    for j in range(6):
        a=j*pi/3
        rod((.58*s,-.086+.171*sin(a),-.108+.171*cos(a)),(.597*s,-.086+.171*sin(a),-.108+.171*cos(a)),.013,steel,M,8)
    cord([(.611*s,-.098,-.122),(.612*s,-.201,-.25),(.458*s,-.318,-.319),(.337*s,-.422,-.238)],.027,jet)
    for j in range(3):
        box((.338+.044*j)*s,-.268,.376-j*.036,.03,.067,.042,biscuit,E,.006,-s*.34)
disc(0,-.105,-.531,.248,.111,seal,B,24)
disc(0,-.105,-.59,.204,.026,steel,M,24)
for j in range(-3,4):box(0,-.105+j*.047,-.609,.38-j*j*.022,.028,.021,jet,B)
# Raised porcelain serial plate, printed warning strokes.
box(0,.239,.458,.251,.133,.085,seal,B,.039)
box(0,.239,.505,.237,.119,.022,jade,E,.03)
glyph(['1111011','1101111'],-.031,.239,.521,pale)
for s in (-1,1):stud(s*.092,.24,.52,.011)
for j in range(3):
    a=-.69-j*.162
    r=.571
    disc(sin(a)*r,.266,.444*cos(a)-.039,.046-j*.007,.021,pale,E,12)
# Protruding siphon of nested black rubber and yellow brass.
for z,r,d,c,m in [(.454,.152,.162,carmine,E),(.548,.123,.064,seal,B),(.594,.109,.066,gilt,G),(.646,.112,.042,biscuit,E),(.666,.084,.013,wine,B),(.676,.059,.014,jet,B)]:
    disc(0,-.247,z,r,d,c,m,32)
ring(0,-.247,.68,.069,.009,.012,gilt,G,32)
# Recovery beacon on the port side.
rod((-.456,.246,-.136),(-.598,.477,-.165),.036,seal,M,12)
pad(-.598,.49,-.165,.073,.052,gilt,G,16)
pad(-.598,.556,-.165,.049,.091,0,'Soft',16)
pad(-.598,.608,-.165,.054,.021,steel,M,16)
# Lower the crown above the optics without skewing either optical barrel.
for k,(x,z,y) in enumerate(g.v):
    if y>.261:g.v[k]=(x,z,.261+.72*(y-.261))
mantle=end((0,1.398,0))
mantle.scale=(.70,)*3

# Motion platform. The stationary pressure manifold carries all eight sockets.
# The armoured vest pivots only a little while the head scans a pair of slides.
begin('OctoChassis')
for y,r,h,c,m in [(-.195,.296,.078,jet,B),(-.13,.389,.073,jade,E),(-.111,.406,.025,gilt,G),
                  (.174,.29,.118,jet,B),(.192,.304,.03,steel,M),(.224,.219,.075,seal,B),
                  (.25,.231,.019,gilt,G),(.282,.179,.088,jet,B)]:
    pad(0,y,0,r,h,c,m,40)
vest=[(-.117,.342,0),(-.083,.416,0),(-.034,.444,-.01),(.091,.437,-.011),(.146,.393,-.01),(.173,.281,0)]
bell(vest,seal,B)
for i in range(8):
    a=pi*.25*i
    c=pale if i in (0,1,7) else (jade if i in (2,6) else carmine)
    bell([(h,r+.012,z) for h,r,z in vest],c,E,a-.377,.754,8)
    bell([(h,r+.017,z) for h,r,z in vest[:2]],gilt if i%2 else scar,G,a-.372,.744,8)
# Inset gauge with three amber panes and two grommets.
box(0,.034,.383,.339,.174,.071,seal,B,.045)
box(0,.034,.419,.303,.14,.012,jet,B,.034)
for j in range(3):box(.021+j*.037,.035,.43,.018,.064,.012,0,'Soft',.005)
for j in range(2):box(-.094+j*.034,.035,.43,.015,.083,.01,gilt,G,.005)
for s in (-1,1):
    stud(s*.132,.032,.433,.009)
    # Hinged, painted covers protect the side hose unions.
    for x,r,c,m in [(.441,.136,jet,B),(.478,.118,peel,E),(.498,.086,pale,E),(.508,.064,seal,B),(.517,.039,gilt,G)]:
        rod(((x-.067)*s,.007,-.048),(x*s,.007,-.048),r,c,m,24)
    cord([(.321*s,.067,-.205),(.44*s,.128,-.273),(.444*s,.011,-.341),(.244*s,-.088,-.312)],.021,seal)
    for j in range(2):
        a=.49+.074*j
        bell([(.03,.461,-.011),(.098,.454,-.011)],peel,E,s*a-.021,.042,3)
for j in range(4):box(0,-.038+j*.044,-.418,.293,.022,.035,seal,B,.009)
chassis=end((0,.795,0))

for side,s in [('L',-1),('R',1)]:
    begin('OctoLens'+side)
    for z,r,d,c,m in [(0,.269,.148,carmine,E),(.071,.252,.093,seal,B),(.104,.249,.048,gilt if s>0 else biscuit,G if s>0 else E),(.139,.225,.043,seal,B)]:
        disc(0,0,z,r,d,c,m,40)
    ring(0,0,.163,.214,.015,.018,steel,M,40)
    lens(0,0,0,[(.153,.201),(.182,.196),(.206,.172),(.222,.137),(.23,.079),(.232,.02)],0x0b1c2a,"OctoGlass")
    ring(0,0,.102,.28,.044,.177,peel,E,27,False,.45,2.24)
    ring(0,0,.195,.276,.022,.022,scar,E,27,False,.47,2.20)
    for j in range(7):
        a=.49+j*.36
        disc(cos(a)*.249,sin(a)*.249,.199,.012,.007,tin,M,9)
    mount=hook(end((.272*s,-.03,.403),s*.148),mantle)
    begin('OctoEye'+side)
    box(0,0,0,.095,.15,.023,0,'OLED',.044)
    box(-.01,.024,.014,.057,.091,.012,0,'Tubelight',.027)
    box(-.075,.079,-.008,.032,.037,.014,0,'Coolant',.016)
    hook(end((0,0,.239)),mount)
    begin('OctoSlide'+side)
    box(0,0,0,.253,.205,.037,jet,B,.014)
    box(0,0,.024,.214,.181,.019,gilt,G,.01)
    box(0,0,.036,.166,.154,.011,jade,E,.012)
    for x in [-1,1]:
        for j in range(4):box(x*.108,.063-.042*j,.039,.013,.024,.011,seal,B,.002)
    for x,y in [(-1,1),(1,1),(-1,0),(0,0),(1,0),(0,-1)]:
        box(x*.041,y*.041,.045,.036,.037,.006,0,'Coolant' if s==1 else 'Soft',.002)
    # Slides on their pickup slots at the forward edge of the twin tray.
    end((s*.18,.145,.87))

# Six smaller bearing limbs and two prehensile arms. Changes in curvature
# are carried through a parallel-transport frame, including the curled tips.
def centreline(i,n):
    s=1 if i%2 else -1
    if i<6:
        t=[2.61,1.834,1.208][i//2]
        seq=[(.338,.734,0),(.55,.614,-.038),(.64,.322,-.071),(.724,.115,-.08),(.902,.084,-.057),(1.044,.076,.057),(1.094,.076,.186),(1.043,.093,.256)]
        if i<2:seq=[(r*.88,y,b*.84) for r,y,b in seq]
        elif i<4:seq=seq[:4]+[(1.02,.083,-.13),(1.256,.112,-.071),(1.356,.277,-.016),(1.299,.401,.068),(1.184,.394,.071)]
        else:seq=seq[:4]+[(.987,.081,-.047),(1.19,.079,.031),(1.262,.124,.155),(1.235,.201,.232)]
        seq=[(r*.89,y,b*.9) for r,y,b in seq]
        pts=[V((s*(r*sin(t)+b*cos(t)),y,r*cos(t)-b*sin(t))) for r,y,b in seq]
    else:
        pts=[V((x*s,y,z)) for x,y,z in [( .237,.735,.269),(.38,.57,.427),(.348,.25,.646),(.365,.114,.85),(.525,.165,.98),(.67,.338,1.019),(.64,.513,.94),(.54,.546,.924),(.49,.456,.954)]]
    samples=[pts[0]]
    p=[pts[0]]+pts+[pts[-1]]
    for j in range(len(p)-3):
        a,b,d,e=p[j:j+4]
        for k in range(1,21):
            t=k/20
            samples.append(.5*(2*b+(-a+d)*t+(2*a-5*b+4*d-e)*t*t+(-a+3*b-3*d+e)*t*t*t))
    lengths=[0]
    for j in range(len(samples)-1):lengths.append(lengths[-1]+(samples[j+1]-samples[j]).length)
    result=[]
    index=1
    for j in range(n):
        pos=lengths[-1]*j/(n-1)
        while index<len(lengths)-1 and lengths[index]<pos:index+=1
        result.append(samples[index-1].lerp(samples[index],(pos-lengths[index-1])/(lengths[index]-lengths[index-1])))
    return result

sc=bpy.context.scene
bones={};groups={}
def attach(start,bone):
    groups.setdefault(bone,[]).extend(range(start,len(g.v)))
begin("OctoFlex")
for i in range(8):
    n=17 if i<6 else 25
    line=centreline(i,n)
    side=1 if i%2 else -1
    outer=V((side,0,0))
    last=None
    for j,p in enumerate(line):
        k=j/(n-1);name='OctoArm%d_%02d'%(i,j)
        bones[name]=p
        z=(line[min(n-1,j+1)]-line[max(0,j-1)]).normalized()
        if j==0:outer=V((p.z,0,-p.x)).normalized()*side
        outer=(outer-outer.dot(z)*z).normalized()
        normal=z.cross(outer)
        # normal points up the front of the curled arm for the left side.
        top=normal*side
        def at(x,y,h):return p+x*outer+y*top+h*z
        thick=(.129 if i<6 else .144)-(.083 if i<6 else .094)*k
        radius=min(thick,p.y-.007)
        length=(line[1]-line[0]).length
        start=len(g.v)
        # Oil resistant bellows between plated segments, continuous skin.
        row=[g.vert(p+radius*.79*(cos(m*pi/7)*outer+sin(m*pi/7)*normal)) for m in range(14)]
        if last:
            for m in range(14):g.face([last[m-1],last[m],row[m],row[m-1]],jet,B)
        last=row
        if not j%2 or j==n-1:
            # Tapered overlapping lacquered shells with a small dorsal inlay.
            h=length*(.86 if j else .42)
            r=radius
            pos=p.copy()
            if j==n-1:h=length*.44
            rings=[]
            for b,scale in [(-1.,.86),(-.74,1),(.64,.965),(.948,.816)]:
                ringrow=[g.vert(pos+h*b*z+r*scale*(cos(m*pi/8)*outer+sin(m*pi/8)*normal)) for m in range(16)]
                if rings:
                    prev=rings[-1]
                    for m in range(16):
                        facecol=(peel if i>=6 or j>9 else carmine) if j%6 else jade
                        if j==2 or j==n-5:facecol=biscuit if i!=7 or j==2 else jade
                        if (sin((m-.5)*pi/8)*side)<-.74:facecol=wine
                        g.face([prev[m-1],prev[m],ringrow[m],ringrow[m-1]],facecol,E,.78 if b==.948 else 1)
                rings.append(ringrow)
            g.face(rings[0][::-1],scar,E)
            g.face(rings[-1],scar,E)
            rod(at(r*.912,0,0),at(r*1.04,0,0),r*.325,seal,B,10)
            rod(at(r*1.03,0,0),at(r*1.115,0,0),r*.192,gilt,G,8)
            # Ivory vacuum cups on the inside of the coil. Leave the low
            # bearing pads flush to the deck instead of pushing them through.
            for off in ([-.58,.58] if i>=6 and j<n*.71 else [0]):
                u=(-top+outer*off).normalized()
                if i>=6 and j>=10:u=(-top*.54+outer*.84).normalized()
                if i>=6 and 4<=j<=8:u=(top*.68+outer*.74).normalized()
                if i in (4,5) and j>=10:u=(top*.67-outer*.74).normalized()
                if i in (2,3) and j>=12:u=(outer*(-1)).normalized()
                radiusCup=min(.034,r*(.342 if j<n*.71 else .488))
                dist=1.27*r
                if u.y<0:dist=min(dist,(p.y-.006-radiusCup*.56)/-u.y)
                dist=max(.74*r,dist)
                rod(p+u*.71*r,p+u*dist,radiusCup,biscuit,'Cup',12)
                rod(p+u*dist,p+u*(dist+.004),radiusCup*.621,wine,B,12)
                rod(p+u*(dist+.004),p+u*(dist+.008),radiusCup*.242,gilt,G,8)
            if j==n-1:
                rod(p+z*h*.81,p+z*h*1.13,r*.785,gilt,G,14)
                rod(p+z*h,p+z*(h*1.13+.014),r*.543,seal,B,14)
        attach(start,name)
# Machine a flat, compliant patch at the points bearing the load.
for k,(x,z,y) in enumerate(g.v):
    if y<.009:g.v[k]=(x,z,.009)
limbs=end()
arm=bpy.data.armatures.new('OctoJoints')
rig=bpy.data.objects.new('OctoRig',arm)
sc.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for name,(x,y,z) in bones.items():
    bone=arm.edit_bones.new(name)
    bone.head=(x,-z,y);bone.tail=(x,-z,y+.034)
    bone.roll=0
bpy.ops.object.mode_set(mode='OBJECT')
arm.display_type='STICK'
limbs.parent=rig
mod=limbs.modifiers.new('Vacuum harness','ARMATURE')
mod.object=rig
for name,ids in groups.items():limbs.vertex_groups.new(name=name).add(ids,1.,'REPLACE')
bpy.context.preferences.filepaths.save_version=0
sc['Artlab']='Signal Floor / Octo 07'
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        region=area.spaces.active.region_3d
        region.view_distance=3.31
        region.view_location=(0,0,.92)
        region.view_rotation=V((-.22,1,-.28)).to_track_quat('-Z','Y')
        area.spaces.active.shading.color_type='VERTEX'
bpy.ops.wm.save_as_mainfile(filepath=str(D/'Octo.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(D/'Octo.glb'),export_format='GLB',export_yup=True,export_skins=True,export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='MATERIAL')

