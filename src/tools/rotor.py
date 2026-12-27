"""小旋 / Rotor. Desktop helicopter from the supplied nine-second reference.
Build in game axes, Y up, nose +Z. All articulated parts have local pivots.
"""
from pathlib import Path
foundry = Path(__file__).with_name('foundry.py')
exec(compile(foundry.read_text(encoding='utf8'),str(foundry),'exec'))
sky=0x4e83b3
surf=0x366895
deep=0x305371
burnt=0xde7125
tip=0xfc882e
bronze=0xc57949
nickel=0xb4c4c5
alloy('RotorGlass',.47,.17)
alloy('RotorPixels',.14,.3,0xff982e,2.8)
alloy('RotorCopper',.48,.39)
alloy('RotorBlade',.33,.49)
smooth=[]

def finish(pos=(0,0,0),parent=None):
    obj=end(pos)
    obj.parent=parent
    for a,b in smooth:
        for i in range(a,b):obj.data.polygons[i].use_smooth=True
    smooth.clear()
    return obj

def shell(samples,c,m=E,n=48,axis='z',chin=False):
    """Sections are (axial position, width radius, height radius, centre height)."""
    previous=None
    for depth,w,h,offset in samples:
        row=[]
        for j in range(n):
            a=2*pi*j/n
            x=w*cos(a)
            y=h*sin(a)
            if chin:
                y*=1-.226*max(0,-sin(a))**3
            point=(x,depth,-y) if axis=='y' else (x,y+offset,depth)
            row.append(g.vert(point))
        if previous is None:
            g.face(row[::-1],c,m)
            start=len(g.f)
        else:
            for j in range(n):g.face((previous[j-1],previous[j],row[j],row[j-1]),c,m)
        previous=row
    smooth.append((start,len(g.f)))
    g.face(previous,c,m)

def turned(values,c,m=E,n=24,axis='z'):
    shell([(z,r,r,0) for z,r in values],c,m,n,axis)

def ball(x,y,z,r,c,m=M,n=20):
    g.tube([(x,y+r*sin(a*pi/16),z) for a in range(-8,9)],
           [r*max(.01,cos(a*pi/16)) for a in range(-8,9)],c,m,n)

def shaft(x,y,z,r,w,c,m=M,n=20):
    rod((x-w/2,y,z),(x+w/2,y,z),r,c,m,n)

# Torso with a recessed belly pan, collar, chest beacon and access panel.
begin('RotorBody')
g.b=V((0,0,-.038))
shell([(.112,.113,.131,0),(.136,.22,.239,0),(.17,.289,.303,0),(.234,.37,.388,0),
       (.32,.425,.451,0),(.425,.465,.492,0),(.558,.483,.512,0),(.7,.469,.493,0),
       (.79,.416,.427,0),(.89,.29,.31,0)],sky,E,48,'y')
pad(0,.135,0,.204,.041,deep,E)
pad(0,.107,0,.152,.022,gray,M)
pad(0,.093,0,.104,.018,blk,B)
pad(0,.081,0,.054,.015,0,'Soft')
pad(0,.793,0,.424,.044,deep,E,48)
pad(0,.817,0,.408,.03,steel,M,48)
pad(0,.843,0,.4,.034,jet,B,48)
for s in [-1,1]:
    shaft(.445*s,.589,.11,.119,.079,blk,B)
    shaft(.483*s,.589,.11,.101,.036,nickel,M)
    ball(.503*s,.589,.11,.082,gray,M)
    # Forward shoulder bolt and little painted alignment stripe.
    shaft(.58*s,.589,.11,.032,.021,bronze,br,8)
    cord([(0,.502,.512),(.183*s,.502,.472),(.274*s,.409,.391),(.382*s,.403,.273),
          (.442*s,.431,.142)],.007,deep,B)
    stud(s*.156,.474,.477,.012)
    disc(.273*s,.268,.307,.104,.084,gray,B)
disc(0,.641,.508,.081,.057,deep,E)
disc(0,.641,.546,.064,.036,bronze,br)
disc(0,.641,.566,.048,.023,0,'Tubelight')
for s in [-1,1]:
    box(.096*s,.642,.504,.07,.019,.019,steel,M)
    box(.082*s,.61,.505,.052,.011,.014,deep,E)
for i in range(3):
    box((i-1)*.054,.378,.485-abs(i-1)*.004,.03,.05,.013,deep,B,.005,-.49)
body=finish()

# The boom tapers up to a striped rudder. There is no tail rotor in the clip.
begin('RotorTail')
shell([(-1.668,.067,.064,.94),(-1.626,.092,.091,.932),(-1.47,.117,.111,.905),
       (-1.16,.176,.155,.852),(-.86,.244,.2,.786),(-.568,.334,.271,.68),(-.28,.4,.347,.538)],sky,E,32)
disc(0,.94,-1.664,.07,.057,tip,E)
disc(0,.94,-1.694,.048,.027,0,'Ruby')
shell([(-1.237,.168,.149,.864),(-1.214,.173,.153,.86)],deep,E,32)
# Loft each paint band through the same cross-section.
rudder=[(.847,-1.691,-1.355,.042),(.99,-1.692,-1.39,.045),(1.126,-1.68,-1.428,.044),
        (1.257,-1.666,-1.47,.039),(1.388,-1.651,-1.51,.033),(1.413,-1.633,-1.54,.026)]
for i,(y,z0,z1,w) in enumerate(rudder):
    row=[g.vert((w*a,y,z0+(z1-z0)*t)) for a,t in [(.56,0),(-.56,0),(-1,.106),(-1,.84),(-.47,1),(.47,1),(1,.84),(1,.106)]]
    if i:
        for j in range(8):g.face((low[j-1],low[j],row[j],row[j-1]),tip if i in (1,3,5) else sky,E,.8 if j in (1,5) else 1)
    low=row
g.face(low,tip,E)
for s in [-1,1]:
    g.b=V((s*.24,.762,-.86));g.yaw=s*1.36
    box(0,0,0,.343,.15,.046,deep,E,.038)
    box(0,0,.025,.302,.116,.017,jet,B,.026)
    for j in range(-2,3):box(j*.054,0,.037,.014,.117,.016,steel,M,.002,-.22*s)
    stud(-s*.182,0,.043,.012)
finish(parent=body)

# Helmet. Its lower lip is flatter than the spherical crown.
begin('RotorHead')
rows=[]
for i in range(26):
    a=-1.56+i*(1.56+.387)/25
    rows.append((.586*sin(a),.586*cos(a),.6*cos(a),0))
shell(rows,sky,E,64,chin=True)
shell([(.212,.547,.562,0),(.26,.536,.547,0),(.304,.505,.516,0)],sky,E,64,chin=True)
shell([(.291,.518,.529,0),(.307,.511,.522,0),(.319,.498,.512,0)],blk,B,64,chin=True)
shell([(.301,.509,.52,0),(.322,.501,.511,0),(.338,.484,.495,0)],bronze,'RotorCopper',64,chin=True)
# Crown seam, rivets and rounded earpiece vents.
cord([(0,.604*cos(a),.59*sin(a)) for a in (-1.36,-1.,-.62,-.31,0,.24,.38,.52)],.006,deep,B)
for s in [-1,1]:
    shaft(.551*s,-.145,-.006,.157,.076,surf,E,32)
    shaft(.59*s,-.145,-.006,.137,.03,nickel,M,32)
    shaft(.605*s,-.145,-.006,.119,.018,jet,B,32)
    for j in range(-2,3):
        box(.617*s,-.145+j*.041,-.006,.016,.014,.222-j*j*.015,steel,M,.004)
    shaft(.481*s,-.242,.228,.044,.067,deep,B,12)
    shaft(.521*s,-.242,.228,.034,.026,tip,br,8)
    shaft(.54*s,-.242,.228,.017,.008,jet,B,6)
    # Short inspection louvres either side of the rear helmet.
    g.b=V((.271*s,.108,-.514));g.yaw=pi-.48*s
    disc(0,0,-.009,.107,.052,deep,E,24)
    disc(0,0,.017,.085,.009,blk,B,24)
    for j in range(-2,3):box(0,.029*j,.024,.163-.014*j*j,.012,.01,steel,M,.004)
    g.b=V((0,0,0));g.yaw=0
    stud(s*.368,-.33,.258,.015)
    pad(s*.162,.578,0,.028,.042,tip,br,8)
# Bearing stack and retaining bolts.
pad(0,.6,0,.155,.061,deep,E)
pad(0,.633,0,.118,.038,sky,E)
pad(0,.657,0,.071,.024,gray,M)
pad(0,.752,0,.044,.2,bronze,'RotorCopper')
pad(0,.715,0,.094,.026,gold,br)
head=finish((0,1.209,0),body)
begin('RotorVisor')
shell([(.331+.301*sin(i*pi/40),.478*cos(i*pi/40),.486*cos(i*pi/40),0) for i in range(20)]
      +[(.632,.0005,.0005,0)],0x152531,'RotorGlass',64,chin=True)
finish(parent=head)
# Static GLB also has lit eyes; the atlas replaces them with a curved LED field.
begin('RotorLeds')
for s in [-1,1]:
    for j in range(-6,7):
        for i in range(-6,7):
            dx=(i+.5*(j%2))*.022;dy=j*.019
            if dx*dx+dy*dy>.0149:continue
            x=.224*s+dx;y=-.057+dy
            z=.331+.301*sqrt(1-(x/.478)**2-(y/.486)**2)
            disc(x,y,z,.009,.024,0xffbe5c,'RotorPixels',6)
finish(parent=head)

# Opposed blades with pitched airfoil sections, solid tips and moving linkage.
begin('RotorProp')
pad(0,0,0,.111,.045,copper,'RotorCopper')
pad(0,.036,0,.081,.039,sky,E)
pad(0,.061,0,.052,.013,deep,E)
pad(0,-.128,0,.125,.034,bronze,br)
for s in [-1,1]:
    rod((s*.104,-.131,0),(s*.143,-.006,0),.012,bronze,br)
    ball(s*.109,-.127,0,.024,tip,br,12)
    shaft(s*.117,0,0,.032,.094,bronze,br)
    for j,(x,w,thick) in enumerate([(.109,.032,.016),(.17,.047,.018),(.42,.076,.016),
             (1.063,.091,.011),(1.151,.09,.011),(1.266,.076,.009),(1.302,.045,.007)]):
        row=[]
        for i in range(12):
            a=2*pi*i/12
            z=w*sin(a)
            row.append(g.vert((s*x,thick*cos(a)+.154*z+.022*x*x,s*z)))
        if j:
            for i in range(12):
                g.face((prev[i-1],prev[i],row[i],row[i-1]),tip if j==4 else 0xdc8150,'RotorBlade')
        prev=row
    g.face(prev,bronze,'RotorBlade')
finish((0,.871,0),head)

def point(obj,direction):
    x,y,z=direction
    obj.rotation_euler=V((x,-z,y)).to_track_quat('-Y','Z').to_euler()

for s,k in [(-1,'L'),(1,'R')]:
    begin('RotorBoot'+k)
    shaft(0,0,0,.063,.129,bronze,br)
    rod((0,0,0),(s*.045,-.072,.076),.049,gray,M)
    box(.038*s,-.085,.117,.163,.262,.147,surf,E,.079)
    box(.038*s,-.085,.174,.165,.26,.074,nickel,M,.081)
    box(.038*s,-.085,.208,.142,.237,.035,blk,B,.069)
    for j in range(-1,2):box(.038*s,-.085+.046*j,.229,.091,.016,.009,gray,B)
    boot=finish((.278*s,.259,.277),body)
    boot.rotation_euler.y=.43*s

    shoulder=V((s*.503,.589,.072))
    elbow=V((s*.659,.402,.164))
    begin('RotorStrut'+k)
    disc(0,0,.079,.043,.112,gray,M)
    disc(0,0,.128,.047,.024,nickel,M)
    link=finish(shoulder,body)
    point(link,elbow-shoulder)
    begin('RotorRam'+k)
    disc(0,0,.5,.026,1,nickel,M)
    ram=finish(shoulder,body)
    point(ram,elbow-shoulder)
    ram.scale.y=(elbow-shoulder).length
    begin('RotorGrip'+k)
    ball(0,0,0,.069,gray,M)
    shaft(0,0,0,.044,.153,nickel,M)
    for a in (-1,1):shaft(.081*a,0,0,.032,.016,tip,br,8)
    disc(0,0,.082,.045,.073,blk,B)
    turned([(.081,.061),(.11,.084),(.233,.113),(.246,.113)],sky)
    turned([(.232,.11),(.24,.118),(.308,.113),(.322,.095)],nickel,M)
    disc(0,0,.321,.092,.024,blk,B)
    disc(0,0,.341,.078,.026,tip,br)
    disc(0,0,.365,.058,.029,gray,M)
    shaft(0,0,.377,.035,.1,steel,M)
    grip=finish(elbow,body)
    point(grip,(s*.102,-.93,.34))
    for a,suffix in [(1,'A'),(-1,'B')]:
        begin('RotorJaw'+k+suffix)
        shaft(0,0,0,.027,.061,nickel,M,14)
        for b in [-1,1]:shaft(.032*b,0,0,.014,.008,jet,B,8)
        # Flat inner lands contact a 92 mm shank when closed.
        shape=[(0,-.018),(.073,-.018),(.102,-.024),(.12,-.009),(.084,.017),(.012,.024)]
        for j,x in enumerate([-.024,.024]):
            row=[g.vert((x,a*y,z)) for z,y in shape]
            if j:
                for i in range(len(row)):
                    g.face([prev[i-1],prev[i],row[i],row[i-1]][::a],nickel,M)
            g.face(row[::-a if j else a],nickel,M)
            prev=row
        box(0,-.023*a,.071,.051,.01,.063,blk,B,.002)
        jaw=finish((0,.074*a,.379),grip)
        jaw.rotation_euler.x=-a*.244

begin('RotorBolt')
shaft(.011,0,0,.046,.346,nickel,M)
for i in range(14):
    x=-.147+i*.016
    if abs(x)>.03:shaft(x,0,0,.049,.007,tin,M,16)
shaft(.176,0,0,.092,.068,nickel,M,6)
shaft(.141,0,0,.086,.013,steel,M)
shaft(.212,0,0,.05,.006,gray,M,6)
shaft(.216,0,0,.033,.006,bronze,br,6)
finish((1.091,.623,.497))

bpy.context.preferences.filepaths.save_version=0
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        view=area.spaces.active
        view.shading.color_type='VERTEX'
        view.overlay.show_overlays=False
        view.region_3d.view_location=(0,0,1.05)
        view.region_3d.view_distance=3.6
        view.region_3d.view_rotation=V((-.39,1,-.12)).to_track_quat('-Z','Y')
bpy.ops.wm.save_as_mainfile(filepath=str(D/'Rotor.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(D/'Rotor.glb'),export_format='GLB',export_yup=True,
    export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='MATERIAL')
