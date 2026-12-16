"""Morph · Harbor survey fitter / seat 05.
Y up and +Z towards the player. Hand-built tool housings, articulated counter-
weighted caliper arms, a telescoping thorax and an independent rangefinder.
"""
from pathlib import Path
src=Path(__file__).resolve().with_name('foundry.py')
exec(compile(src.read_text(encoding="utf-8"),str(src),"exec"))
from mathutils import Euler
from math import tau
sc=bpy.context.scene
sc.render.fps=30
bpy.context.preferences.filepaths.save_version=0
alloy('Smoked',.47,.173)
alloy('Pulse',0,.23,0x68fff4,3.8)
petrol=0x134050
spruce=0x206a70
aqua=0x4ab7aa
ink=0x0b1621
brass=0xc6843e
silk=0xf5ddb0
wax=0xe3bd79
saffron=0xffac20
ochre=0xc66514
citrus=0xffcd49
rust=0xcc4124
verm=0xf65421
slate=0x304352
gilt=0xe1a451

joints={}
groups={}
def bone(k,pos,parent='Base'):
    joints[k]=(pos,parent)
def mark(k,offset=(0,0,0),yaw=0):
    global binding
    binding=k
    g.b=V(offset)
    g.yaw=yaw
    groups.setdefault(k,[])
    groups[k].append([len(g.v),None])
def close():
    groups[binding][-1][1]=len(g.v)
def xyz(p):
    x,y,z=p
    return V((x,-z,y))

# Turned parts with bevels. Ring topology stays concentric at each depth.
def revolve(profiles,c,m=E,n=40):
    prev=None
    for z,r in profiles:
        row=[g.vert((r*cos(k*tau/n),r*sin(k*tau/n),z)) for k in range(n)]
        if prev is None:g.face(row[::-1],c,m,.81)
        else:
            for i in range(n):g.face([prev[i-1],prev[i],row[i],row[i-1]],c,m)
        prev=row
    g.face(prev,c,m)
def hob(x,y,z,r,depth,c,m=M,n=18):
    rod((x-depth/2,y,z),(x+depth/2,y,z),r,c,m,n)

def component(file):
    path=Path(__file__).with_name(file)
    exec(compile(path.read_text(encoding="utf-8"),str(path),"exec"),globals())
# Tapered pressings. A single section is a round-corner rectangle divided
# into four quadrants, with a different roll-off at every change of depth.
def pressed(profile,c,m=E,vertical=False,steps=4):
    prev=None
    for d,w,h,r,xx,yy in profile:
        ring=[]
        for i in range(4):
            for j in range(steps+1):
                a=(i+j/steps)*pi*.5
                dx=(w*.5-r)*(1 if i in (0,3) else -1)+r*cos(a)
                dy=(h*.5-r)*(1 if i in (0,1) else -1)+r*sin(a)
                ring.append(g.vert((xx+dx,d,yy-dy) if vertical else (xx+dx,yy+dy,d)))
        if not prev:g.face(ring[::-1],c,m,.78)
        else:
            for j in range(len(ring)):
                g.face([prev[j-1],prev[j],ring[j],ring[j-1]],c,m)
        prev=ring
    g.face(prev,c,m)
def badge(x,y,z):
    box(x,y,z,.218,.14,.026,petrol,E,.021)
    for j,mask in enumerate(['1111101','1101011']):
        for bit,(dx,dy,w,h) in zip(mask,[(0,.046,.054,.014),(-.026,.023,.014,.046),(.026,.023,.014,.046),(0,-.046,.054,.014),(-.026,-.023,.014,.046),(0,0,.054,.014),(.026,-.023,.014,.046)]):
            if bit=='1':box(x+(j-.5)*.084+dx,y+dy,z+.016,w,h,.008,silk,E,0)
def cap(x,y,z,r,s,c=brass):
    for rr,d,t,col,mat,n in [(1,.04,0,ink,B,20),(.88,.048,.035,c,br,24),(.64,.02,.067,slate,M,8),(.36,.023,.079,steel,M,6)]:
        hob(x+t*s,y,z,r*rr,d,col,mat,n)
bone('Base',(0,1.161,0),None)
bone('Spine',(0,1.27,0))
bone('Head',(0,2.127,.023),'Spine')
bone('Visor',(0,2.392,.041),'Head')
for s,side in [(-1,'L'),(1,'R')]:
    bone('Thigh'+side,(.251*s,1.161,0))
    bone('Shin'+side,(.251*s,.671,0),'Thigh'+side)
    bone('Foot'+side,(.251*s,.185,0),'Shin'+side)
    bone('Arm'+side,(.577*s,1.9,0),'Spine')
    bone('Elbow'+side,(.577*s,1.398,0),'Arm'+side)
    bone('Wrist'+side,(.577*s,.896,0),'Elbow'+side)
    for j,k in [(-1,'A'),(1,'B')]:
        bone('Grip'+k+side,(.577*s+.084*j,.788,0),'Wrist'+side)

begin('MorphHull')
component('morph_legs.py')
# Pelvis, rotary seal and gimbal. The cooling lines are the only panels
# to bend with the two bones. Metal parts have one rigid influence.
mark('Base')
pressed([(1.036,.285,.238,.042,0,0),(1.142,.374,.39,.066,0,0),(1.238,.438,.385,.076,0,0),
         (1.263,.396,.351,.076,0,0)],slate,M,True)
hob(0,1.161,0,.101,.552,ink,B,24)
box(0,1.169,.184,.302,.13,.084,petrol,E,.042)
box(0,1.169,.226,.173,.089,.023,silk,E,.021)
for i in [-1,0,1]:box(i*.042,1.168,.242,.018,.063,.01,verm if i==1 else ink,E,.002,-.23)
for y,r,h,c,m in [(1.26,.209,.061,ink,B),(1.3,.201,.052,brass,br),(1.328,.196,.035,slate,M)]:
    pad(0,y,0,r,h,c,m,32)
for i in range(18):
    a=tau*i/18
    flat(.197*sin(a),1.3,.197*cos(a),.02,.022,.035,ink,B,0,a)
flex=len(g.v)
for s in (-1,1):
    for d,c,r in [(.016,ink,.031),(-.039,verm,.023)]:
        cord([(.137*s,1.234,.102+d),(.253*s,1.26,.083+d),(.292*s,1.373,.131+d),
            (.277*s,1.516,.064+d),(.278*s,1.617,.022+d)],r,c,B)
flexEnd=len(g.v)
close()
# Chest: petrol cast housing with a cream, chamfered breastplate. The
# stamped number is deliberately larger than all the other markings.
mark('Spine')
for y,r,h,c,m in [(1.356,.159,.178,tin,M),(1.372,.187,.055,ink,B),(1.422,.183,.034,steel,M),(1.467,.206,.051,slate,M)]:
    pad(0,y,.003,r,h,c,m,32)
pressed([(1.442,.424,.326,.055,0,.011),(1.472,.503,.447,.072,0,.018),(1.764,.728,.532,.084,0,-.005),
         (1.982,.703,.495,.09,0,-.019),(2.042,.527,.388,.061,0,-.015)],petrol,E,True)
pressed([(.134,.654,.382,.065,0,1.793),(.213,.752,.382,.08,0,1.81),
         (.285,.677,.339,.066,0,1.789),(.326,.552,.251,.049,0,1.775)],silk)
# Switchboard on the sternum, tungsten work lamp and its wire guard.
badge(-.124,1.767,.329)
box(.121,1.774,.327,.218,.141,.04,slate,M,.043)
box(.121,1.778,.349,.187,.101,.026,ink,B,.031)
for j in range(4):
    box(.066+.037*j,1.782,.366,.022,.063,.014,0,'Soft' if j<3 else M,.004,-.18)
for s in (-1,1):
    stud(.242*s,1.866,.324,.012)
    box(.268*s,1.704,.316,.027,.063,.025,verm,E,.003,-.22*s)
    for i in range(4):
        box((.261+i*.021)*s,1.579+i*.081,.115,.118,.053,.155,ink,B,.019,.27*s)
box(0,1.556,.239,.371,.097,.067,ink,B,.021)
for j in range(7):
    box(-.141+j*.047,1.557,.275,.023,.064,.023,tin,M,.004,-.19)
box(0,1.98,.202,.398,.062,.105,slate,M,.024)
box(0,1.986,.258,.224,.029,.028,0,'Soft',.008)
# Two different service fittings on the shoulders. Rear generator with
# lift loops, top cooling fins and a whip aerial offset to the port side.
hob(0,1.9,0,.102,1.161,tin,M,28)
for s in (-1,1):
    for x,r,d,c,m in [(.359,.174,.144,ink,B),(.408,.148,.066,brass,br),(.453,.13,.064,slate,M)]:
        hob(x*s,1.9,0,r,d,c,m,24)
    cord([(.244*s,1.644,-.211),(.384*s,1.682,-.23),(.421*s,1.825,-.169),(.422*s,1.922,-.087)],.031,ink)
    cord([(.239*s,1.917,-.226),(.292*s,2.047,-.207),(.374*s,2.052,-.066),(.446*s,1.947,-.043)],.022,verm if s>0 else steel,E)
box(0,1.748,-.289,.536,.555,.244,slate,M,.064)
box(0,1.782,-.422,.452,.416,.092,spruce,E,.044)
box(0,1.803,-.471,.321,.229,.018,ink,B,.033)
for j in range(5):box(0,1.724+j*.04,-.487,.296,.02,.039,tin,M,.008)
for s in (-1,1):
    pad(s*.261,1.735,-.351,.079,.447,saffron if s<0 else aqua,E,18)
    for y in (1.552,1.88):pad(s*.261,y,-.351,.089,.034,slate,M,20)
    pad(s*.261,1.956,-.351,.068,.07,ink,B)
    cord([(s*.137,2.005,-.239),(s*.133,2.079,-.311),(s*.132,2.065,-.411),(s*.132,1.986,-.421)],.02,brass,br)
for y,r,h,c,m in [(2.032,.182,.065,slate,M),(2.075,.149,.061,ink,B),(2.134,.099,.156,steel,M),(2.121,.114,.032,brass,br)]:
    pad(0,y,.023,r,h,c,m,28)
for j in range(3):pad(-.31,2.011+j*.054,-.32,.052-j*.007,.061,ink,B)
rod((-.31,2.11,-.32),(-.385,2.62,-.35),.013,slate,M)
rod((-.385,2.62,-.35),(-.391,2.664,-.351),.022,verm,E)
close()

# Helmet: narrow horizontal furnace glass behind a projecting hard hat.
# The stripe, repair patch, strobe and headset make the two sides distinct.
mark('Head',(0,2.127,.023))
pressed([(-.259,.373,.225,.083,0,.235),(-.203,.562,.341,.088,0,.215),
         (-.088,.64,.368,.109,0,.223),(.114,.626,.36,.078,0,.213),
         (.215,.581,.306,.057,0,.209)],ink,B)
pressed([(.134,.637,.281,.066,0,.223),(.206,.614,.248,.055,0,.211),
         (.245,.559,.217,.045,0,.217)],slate,M)
pressed([(.238,.538,.189,.04,0,.222),(.256,.511,.172,.044,0,.222),
         (.271,.429,.148,.046,0,.221)],0x08131d,'Smoked')
pressed([(.298,.677,.52,.082,0,.012),(.356,.665,.517,.078,0,.002),
         (.408,.569,.406,.08,0,-.017),(.423,.439,.321,.073,0,-.018)],saffron,E,True)
box(0,.325,.24,.658,.067,.166,ochre,E,.028)
box(0,.348,.273,.657,.041,.14,saffron,E,.019)
box(0,.309,.313,.534,.026,.057,ink,B,.009)
for i in [-1,1]:
    box(i*.184,.431,-.018,.032,.014,.261,ochre,E,.004)
    for j in range(3):box(i*(.202+j*.029),.335,.345,.015,.037,.007,silk,E,.002,-.231)
    hob(.306*i,.214,-.003,.139,.111,petrol,E,24)
    cap(.362*i,.222,-.003,.122,i,spruce if i>0 else gilt)
    box(.278*i,.178,.168,.044,.155,.104,saffron if i>0 else ochre,E,.019,.098*i)
    stud(i*.283,.205,.226,.013)
# Separate breathing filter along the jaw, rear heat fins.
box(0,.083,.167,.379,.089,.111,petrol,E,.021)
box(0,.079,.226,.218,.048,.03,ink,B,.012)
for i in range(-2,3):box(i*.037,.082,.241,.015,.03,.017,tin,M,.004,.2)
for i in range(-2,3):box(i*.071,.199,-.261,.045,.089,.026,slate,M,.009)
box(.098,.421,-.083,.099,.037,.156,silk,E,.011)
box(.098,.439,-.06,.104,.007,.042,verm,E,0)
close()
# External monocular magnifier. Offset hinge is parallel to the X axis.
mark('Visor',(0,2.392,.041))
hob(-.382,0,0,.052,.113,slate,M)
rod((-.395,0,0),(-.38,-.037,.315),.028,brass,br)
rod((-.381,-.037,.312),(-.206,-.039,.319),.027,petrol,E)
for z,r,d,c,m in [(.318,.127,.057,slate,M),(.354,.113,.029,brass,br),(.372,.099,.018,petrol,E)]:
    ring(-.106,-.039,z,r,.021,d,c,m,36)
for j in range(4):
    a=j*pi*.5
    box(-.106+.092*cos(a),-.039+.092*sin(a),.383,.023,.009,.006,0,'Blue',0,a)
disc(-.382,-.038,.329,.038,.03,verm,E,12)
close()

# Full length boom arms. Offset pressure rams guide the upper arm, the
# lower linkage has an asymmetric removable guard and a three-shoe tool.
for s,side in [(-1,'L'),(1,'R')]:
    mark('Arm'+side,joints['Arm'+side][0])
    hob(0,0,0,.176,.276,slate,M,32)
    cap(.146*s,0,0,.155,s,gilt if s>0 else steel)
    pressed([(-.122,.327,.321,.053,0,0),(.056,.402,.425,.073,.02*s,0),
         (.153,.372,.392,.067,.022*s,0),(.198,.254,.292,.061,.017*s,0)],
         saffron if s<0 else silk,E,True)
    box(.014*s,.022,.203,.33,.15,.043,ochre if s<0 else petrol,E,.027)
    box(.014*s,.035,.23,.275,.064,.029,ink,B,.018)
    for k in range(3):
        box((-.08+k*.079)*s,.032,.251,.046,.039,.017,0,'Soft' if s<0 else 'Blue',0,-.355*s)
    for k in [-1,1]:
        box(.205*s,.016,k*.119,.053,.172,.041,slate,M,.021)
    if s<0:
        pad(-.08,.209,-.054,.077,.064,ink,B,20)
        pad(-.08,.265,-.054,.057,.091,0,'Soft',18)
        pad(-.08,.31,-.054,.058,.02,slate,M,18)
    else:
        for i in range(3):
            box(.051*i-.031,.192,0,.022,.019,.189,verm,E,.003)
    pad(0,-.274,0,.102,.301,ink,B,18)
    for i in range(4):
        pad(0,-.18-.048*i,0,.116,.024,slate,M,18)
    pad(0,-.419,0,.075,.167,tin,M,20)
    rod((s*.115,-.105,.074),(s*.115,-.391,.074),.036,steel,M)
    pad(s*.115,-.246,.074,.057,.171,spruce,E,16)
    cord([(.013,-.089,-.09),(.062*s,-.184,-.166),(.069*s,-.38,-.147),(0,-.478,-.084)],.031,ink)
    cord([(-.05*s,-.056,-.091),(-.067*s,-.251,-.138),(-.056*s,-.36,-.122),(.008,-.452,-.026)],.019,verm,E)
    box(.0,-.256,.108,.134,.15,.05,spruce,E,.031)
    box(0,-.241,.137,.076,.022,.014,silk,E,.004)
    close()
    mark('Elbow'+side,joints['Elbow'+side][0])
    hob(0,0,0,.124,.296,ink,B,24)
    cap(s*.141,0,0,.114,s)
    for j in (-1,1):
        box(j*.117,-.092,0,.054,.213,.127,slate,M,.032)
        disc(j*.116,-.081,.061,.023,.033,wax,br,12)
    # Thick primary forearm contrasts with fine chrome tool-head.
    col=saffron if s>0 else spruce
    pad(0,-.327,0,.127,.318,slate,M,24)
    pressed([(-.439,.236,.241,.049,0,0),(-.39,.319,.336,.05,0,.011),
             (-.199,.363,.36,.069,.009*s,.014),(-.129,.312,.306,.062,0,0)],col,E,True)
    box(0,-.256,.188,.176,.197,.038,ink,B,.026)
    for j in range(4):
        box(0,-.307+j*.038,.212,.118,.023,.021,tin if j!=3 else silk,M if j!=3 else E,.007)
    pad(0,-.443,0,.159,.059,ink,B,24)
    pad(0,-.456,0,.164,.023,brass,br,24)
    pad(0,-.489,0,.101,.063,steel,M,24)
    box(s*.167,-.271,0,.062,.243,.16,slate,M,.024)
    for k in range(3):
        box(s*.196,-.327+k*.054,0,.014,.029,.126,ochre if k==1 else silk,E,.003)
    close()
    mark('Wrist'+side,joints['Wrist'+side][0])
    disc(0,-.036,0,.104,.174,ink,B,18)
    disc(0,-.034,.095,.073,.037,slate,M,18)
    disc(0,-.034,.116,.041,.012,0,'Coolant',12)
    box(0,-.108,0,.269,.094,.173,petrol,E,.033)
    close()
    for j,k in [(-1,'A'),(1,'B')]:
        name='Grip'+k+side
        mark(name,joints[name][0])
        box(.025*j,-.076,0,.069,.166,.169,slate,M,.032,j*.185)
        box(.018*j,-.146,0,.09,.092,.153,brass if j==s else silk,E,.018,-j*.42)
        box(-.022*j,-.176,0,.045,.066,.132,ink,B,.012)
        disc(0,0,.081,.047,.046,ink,B,14)
        stud(0,0,.11,.025)
        for t in range(2):box(j*.047,-.064-t*.038,.084,.032,.016,.009,saffron,E,.002)
        close()
skin=end()
# Shape keys describe continuous capsule contours, all driven by eye bones.
def eyes(shape):
    global groups
    groups={}
    begin('MorphLED')
    for s in (-1,1):
        mark('Head',(.105*s,2.346,.023))
        def contour(t):
            x=.002
            y=.025*t
            r=.024
            if shape=='Focus':
                x=.053*t;y=.014*s*t-.008;r=.014
            if shape=='Smile':
                x=.041*t;y=.015-.036*t*t;r=.013
            if shape=='Blink' or (shape=='Wink' and s>0):
                x=.042*t;y=-.01+.005*t*t;r=.009
                if shape=='Wink':y=.036*abs(t)-.021
            return V((x,y,.279-.245*(x*x+y*y))),r
        prev=None
        for j in range(23):
            t=max(-1,min(1,(j-11)/8))
            v,r=contour(t)
            tangent=(contour(t+.002)[0]-contour(t-.002)[0]).normalized()
            a=V((tangent.y,-tangent.x,0)).normalized()
            b=tangent.cross(a).normalized()
            tip=(j-11-t*8)*.49
            row=[]
            for k in range(12):
                az=tau*k/12
                row.append(g.vert(v+tangent*r*sin(tip)+(a*r*cos(az)+b*.01*sin(az))*cos(tip)))
            if prev:
                for i in range(12):g.face([prev[i-1],prev[i],row[i],row[i-1]],0,'Pulse')
            prev=row
        close()
    return g
skinmap=groups
led=eyes('Base').finish()
ledmap=groups
led.shape_key_add(name='Basis')
for mood in ['Blink','Smile','Focus','Wink']:
    key=led.shape_key_add(name=mood,from_mix=False)
    key.value=0.0
    for p,v in zip(key.data,eyes(mood).v):p.co=v

rig=bpy.data.objects.new('MorphRig',bpy.data.armatures.new('MorphArmature'))
sc.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for k,(pos,parent) in joints.items():
    bone=rig.data.edit_bones.new('Morph'+k)
    bone.head=xyz(pos)
    bone.tail=bone.head+V((0,0,.112))
    if parent:bone.parent=rig.data.edit_bones['Morph'+parent]
bpy.ops.object.mode_set(mode='OBJECT')
rig.data.display_type='STICK'
for mesh,binding in [(skin,skinmap),(led,ledmap)]:
    mesh.parent=rig
    mesh.modifiers.new('Skin','ARMATURE').object=rig
    for name,chunks in binding.items():
        group=mesh.vertex_groups.new(name='Morph'+name)
        for start,endIndex in chunks:group.add(list(range(start,endIndex)),1.,'REPLACE')
for i in range(flex,flexEnd):
    w=min(.99,max(.01,(skin.data.vertices[i].co.z-1.25)/.29))
    for k,f in [('Spine',w),('Base',1-w)]:
        skin.vertex_groups['Morph'+k].add([i],f,'REPLACE')
rig.animation_data_create()
def pbone(k):return rig.pose.bones['Morph'+k]
for b in rig.pose.bones:b.rotation_mode='QUATERNION'
def rot(name,pitch=0,yaw=0,roll=0):
    pbone(name).rotation_quaternion=Euler((pitch,yaw,roll),'XYZ').to_quaternion()
def pulse(x,l,r):
    t=min(1.,max(0.,(x-l)/(r-l)))
    return t*t*(3.-2*t)
component('morph_motion.py')
rig.animation_data.action=bpy.data.actions['Idle']
sc.frame_start=1
sc.frame_end=139
sc.frame_set(1)
bpy.context.view_layer.update()
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        sh=area.spaces.active
        sh.shading.type='SOLID';sh.shading.color_type='VERTEX';sh.shading.show_cavity=True
        sh.overlay.show_overlays=False
        sh.region_3d.view_location=(0,0,1.308)
        sh.region_3d.view_distance=4.18
        sh.region_3d.view_rotation=V((-.36,1,-.185)).to_track_quat('-Z','Y')
sc['Artlab']='Morph / 05 / chart planning'
bpy.ops.wm.save_as_mainfile(filepath=str(D/'Morph.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(D/'Morph.glb'),export_format='GLB',export_animations=True,
    export_yup=True,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False,
    export_skins=True,export_morph=True,export_morph_animation=False,
    export_frame_range=False,export_animation_mode='ACTIONS',export_force_sampling=True)

