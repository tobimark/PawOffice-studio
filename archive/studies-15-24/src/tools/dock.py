"""The dockyard courier and the harbour photographer. Y up, lens faces +Z."""
from pathlib import Path
foundry=Path(__file__).with_name('foundry.py')

def fresh():
    exec(compile(foundry.read_text(encoding='utf8'),str(foundry),'exec'),globals())
    alloy('LensCoating',.27,.11)
    alloy('BlackChrome',.61,.27)
    alloy('Emerald',.08,.57,0x53efb6,1.8)
    alloy('Frost',.2,.2,0xd4fdff,1.4)
    alloy('Hide',.04,.61)
    alloy('FlashLamp',.1,.37,0xffecd4,.38)

fresh()
smooth=[]
def finish(pos=(0,0,0),parent=None,pitch=0,roll=0):
    o=end(pos)
    o.parent=parent
    o.rotation_euler.x=pitch
    o.rotation_euler.y=-roll
    for a,b in smooth:
        for i in range(a,b):o.data.polygons[i].use_smooth=True
    smooth.clear()
    return o

def profile(x,y,z,rows,c,m=E,n=32,up=False,power=1):
    """Rounded or turned cross sections, with a hard cap and continuous side."""
    def dist(v):return math.copysign(abs(v)**power,v)
    previous=None
    for d,w,h in rows:
        row=[]
        for i in range(n):
            a=2*pi*i/n
            u=w*dist(cos(a))
            v=h*dist(sin(a))
            row.append(g.vert((x+u,y+d,z-v) if up else (x+u,y+v,z+d)))
        if previous:
            for i in range(n):g.face((previous[i-1],previous[i],row[i],row[i-1]),c,m)
        else:g.face(row[::-1],c,m)
        previous=row
    g.face(row,c,m)
    start=len(g.f)-n*(len(rows)-1)-1
    smooth.append((start,len(g.f)-1))

def orb(x,y,z,w,h,d,c,m=E,n=16):
    profile(x,y,z,[(d*sin(a*pi/10),w*cos(a*pi/10),h*cos(a*pi/10)) for a in range(-5,6)],c,m,n)
def shaft(x,y,z,r,length,c,m=M,n=20):
    rod((x-length/2,y,z),(x+length/2,y,z),r,c,m,n)
def save_character(name):
    bpy.context.preferences.filepaths.save_version=0
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.overlay.show_overlays=False
            v.shading.color_type='VERTEX'
            v.region_3d.view_location=(0,0,1.26)
            v.region_3d.view_distance=4.5
            v.region_3d.view_rotation=V((-.41,1,-.19)).to_track_quat('-Z','Y')
    bpy.ops.wm.save_as_mainfile(filepath=str(D/(name+'.blend')),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(D/(name+'.glb')),export_format='GLB',export_yup=True,
        export_cameras=False,export_lights=False,export_animations=False,export_vertex_color='MATERIAL')

sides=[(-1,'L'),(1,'R')]
saffron=0xe79825
lemon=0xf8b83b
rust=0xb95819
ebony=0x262531
ivory=0xf3dfae
night=0x091824
bronze=0xb36036
honey=0xe6a554
iron=0x4c5d66
silver=0xcad5cf
emerald='Emerald'
glass='LensCoating'

# Twin continuous tracks, low ballast, rear radiator and balanced hitch.
begin('Chassis')
box(0,.52,-.286,1.19,.76,1.332,dark,B,.17)
box(0,.915,-.299,1.415,.563,1.173,saffron,E,.144)
box(0,.848,-.887,1.172,.491,.345,rust,E,.099)
pad(0,1.199,-.259,.479,.109,blk,B)
pad(0,1.257,-.259,.431,.066,silver,M)
pad(0,1.31,-.259,.349,.081,night,B)
box(0,.884,.287,1.096,.321,.07,rust,E,.052)
slot(0,.888,.335,.552,.251)
box(0,.686,.331,1.305,.123,.201,iron,M,.045)
hazard(0,.677,.436,6,.079)
for s,_ in sides:
    x=s*.734
    box(x,.307,-.262,.274,.377,.931,iron,M,.067)
    for z in [-.717,-.262,.193]:
        shaft(x,.307,z,.236,.329,dark,M)
        shaft(s*.917,.307,z,.182,.056,rust,E)
        shaft(s*.948,.307,z,.151,.034,lemon,E)
    box(x,.703,-.255,.452,.167,1.521,rust,E,.073)
    flat(x,.787,-.258,.463,1.512,.101,saffron,E,.095)
    box(x,.712,.497,.326,.122,.06,jet,B,.035)
    box(x,.712,.534,.215,.072,.033,0,'Tubelight',.018)
    shaft(s*.748,.951,-.368,.172,.201,jet,B)
    shaft(s*.92,.951,-.368,.108,.271,steel,M)
    shaft(s*1.049,.853,-.773,.076,.436,iron,M)
    disc(s*.428,.885,.339,.088,.039,blk,B)
    disc(s*.428,.885,.377,.067,.048,0,'Soft')
    pad(s*.495,1.149,-1.059,.094,.468,dark,M)
    pad(s*.495,1.304,-1.059,.114,.236,steel,M)
    pad(s*.495,1.453,-1.059,.088,.151,blk,M)
    ring(s*.495,1.537,-1.059,.093,.027,.04,silver,M,24,True)
    for i in range(3):pad(s*.495,1.258+i*.047,-1.059,.116,.016,iron,M)
g.yaw=pi
box(0,.844,1.046,.77,.41,.042,rust,E,.062)
slot(0,.858,1.078,.658,.302)
for s,_ in sides:
    disc(s*.469,.901,1.063,.071,.041,jet,B)
    disc(s*.469,.901,1.096,.048,.033,0,'Ruby')
    stud(s*.48,.701,1.061)
    cord([(.256*s,1.102,.881),(.245*s,1.268,.79),(.12*s,1.329,.566)],.034,blk)
base=finish()
radius=.268
for i in range(28):
    begin('Tread'+str(i))
    for s,_ in sides:
        x=s*.734
        box(x,0,0,.385,.061,.119,0x21232a,B,.014)
        box(x,.031,0,.371,.016,.044,iron,M,.009)
        shaft(s*.934,0,0,.031,.043,steel,M,10)
    path=i*(1.82+2*pi*radius)/28
    if path<.91:a=0;z=path-.455
    elif path<.91+pi*radius:a=(path-.91)/radius;z=.455
    elif path<1.82+pi*radius:a=pi;z=1.365+pi*radius-path
    else:a=pi+(path-1.82-pi*radius)/radius;z=-.455
    finish((0,.307+radius*cos(a),z-.262+radius*sin(a)),base,a)
for i in range(3):
    begin('Hub'+str(i))
    for s,_ in sides:
        shaft(s*.968,0,0,.095,.034,dark,M)
        shaft(s*.992,0,0,.059,.042,steel,M,6)
        for j in range(6):
            a=j*pi/3
            shaft(s*.968,.123*sin(a),.123*cos(a),.017,.012,blk,M,6)
    finish((0,.307,(i-1)*.455-.262),base)

# Raised collar, amber helmet and a face with small luminous cheeks.
begin('Cab')
box(0,0,-.062,1.324,.798,.908,lemon,E,.233)
box(0,0,.308,1.356,.74,.252,rust,E,.233)
box(0,0,.404,1.307,.686,.143,ebony,B,.195)
box(0,0,.477,1.213,.577,.049,night,glass,.181)
for s,_ in sides:
    shaft(.627*s,.004,-.048,.213,.113,ebony,B)
    shaft(.684*s,.004,-.048,.19,.108,saffron,E)
    shaft(.736*s,.004,-.048,.14,.034,steel,M)
    shaft(.747*s,.004,-.048,.101,.05,iron,M)
    shaft(.777*s,.004,-.048,.048,.025,ebony,M,6)
    stud(.582*s,.21,.464,.017)
    stud(.582*s,-.21,.464,.017)
    for j in range(3):box(s*(.352+j*.033),-.138,.507,.016,.049,.01,0,'Soft',.005,-.35)
    box(s*.459,-.345,.295,.189,.044,.244,ivory,P,.013)
g.yaw=pi
plate(0,-.087,.523,.853,.375,rust)
slot(0,-.092,.57,.61,.22)
g.yaw=0
profile(0,.265,-.019,[(0,.638,.491),(.133,.682,.528),(.185,.672,.521),(.327,.598,.457),
    (.407,.501,.38),(.457,.347,.29),(.478,.131,.184)],saffron,E,40,True,.64)
profile(0,.311,.056,[(0,.722,.589),(.027,.768,.617),(.075,.755,.607),(.094,.691,.556)],lemon,E,44,True,.66)
cord([(0,.437,.503),(0,.589,.46),(0,.731,.222),(0,.746,-.124),(0,.678,-.396),(0,.42,-.549)],.044,lemon,E)
for s,_ in sides:
    for j in range(3):box((.253+j*.066)*s,.485,.492-j*.026,.041,.084,.035,ivory,P,.008,-.33)
box(0,.48,.51,.243,.159,.062,blk,B,.032)
box(0,.48,.546,.174,.039,.021,ivory,P,.01)
box(0,.48,.546,.039,.119,.021,ivory,P,.01)
pad(-.451,.617,-.129,.104,.068,blk,B)
pad(-.451,.718,-.129,.077,.159,rust,E)
pad(-.451,.809,-.129,.081,.027,lemon,E)
cab=finish((0,1.667,-.237),base)
begin('Beacon')
orb(0,0,.067,.055,.063,.028,0,'TaskLight')
finish((-.451,.717,-.129),cab)
for s,k in sides:
    begin('Pupil'+k)
    box(0,0,0,.119,.187,.02,0,emerald,.057)
    box(-.024,.047,.011,.042,.043,.01,0,'Frost',.02)
    finish((.242*s,.013,.515),cab)
    begin('Brow'+k)
    box(0,0,0,.201,.042,.017,0,emerald,.019)
    finish((.252*s,.168,.52),cab,0,.065*s)
begin('Smile')
cord([(-.103,.025,0),(-.063,-.01,0),(0,-.024,0),(.063,-.01,0),(.103,.025,0)],.011,0,emerald)
finish((0,-.093,.517),cab)

# The boom is a coupled yoke with two rams and a self-levelling carriage.
arm_length=1.299
angle=.536
start=V((0,.951,-.368))
tip=V((0,-sin(angle),cos(angle)))
begin('Arms')
for s,_ in sides:
    x=s*1.115
    flat(x,.0,.651,.153,1.306,.199,saffron,E,.069)
    box(x+s*.078,.0,.713,.023,.119,.862,rust,E,.01)
    for j in range(3):box(x+s*.094,.004,.627+j*.088,.019,.121,.046,ivory,P,.01)
    for z in [0,arm_length]:
        shaft(x,0,z,.131,.167,lemon,E)
        shaft(x+s*.088,0,z,.092,.037,iron,M)
        shaft(x+s*.115,0,z,.056,.034,silver,M,6)
        shaft(x+s*.134,0,z,.026,.012,blk,M,6)
    shaft(x+s*.084,0,.756,.069,.121,iron,M)
finish(start,base,angle)
pin=V((0,.845,-.773))
axis=start+tip*.756-pin
for name in ['Hydraulic','Piston']:
    begin(name)
    for s,_ in sides:
        x=1.258*s
        if name=='Hydraulic':
            shaft(x,0,0,.092,.139,lemon,E)
            shaft(x+s*.077,0,0,.049,.035,steel,M,6)
            disc(x,0,.295,.064,.511,iron,M)
            for z in [.103,.425,.493]:disc(x,0,z,.076,.034,lemon,E)
            disc(x,0,.546,.072,.038,blk,B)
        else:
            disc(x,0,-.307,.037,.603,silver,M)
            shaft(x,0,0,.071,.104,dark,M)
            shaft(x+s*.066,0,0,.039,.036,honey,br,6)
    finish(pin if name=='Hydraulic' else pin+axis,base,math.atan2(-axis.y,axis.z))
begin('Fork')
shaft(0,0,0,.062,2.114,iron,M)
for s,_ in sides:
    shaft(.879*s,0,0,.092,.311,rust,E)
    box(.347*s,0,.307,.144,.076,.723,steel,M,.026)
    box(.347*s,.01,.656,.139,.05,.082,honey,br,.022)
    box(.347*s,.116,.008,.161,.276,.111,iron,M,.018)
fork=finish(start+tip*arm_length,base)
begin('Crate')
flat(0,.065,0,1.117,.581,.054,0x73442d,'Hide',.041)
for j in range(2):
    y=.147+.118*j
    for s,_ in sides:
        box(0,y,.278*s,1.168,.109,.049,[0xaf6633,0xbc773b][j],'Hide',.024)
        box(.553*s,y,0,.053,.109,.526,0xaf6633,'Hide',.01)
for s,_ in sides:
    box(.489*s,.204,0,.079,.256,.623,teal,E,.019)
    for z in [-1,1]:
        g.yaw=pi if z<0 else 0
        for h in [.129,.259]:stud(.489*s,h,.316,.014)
    g.yaw=0
box(0,.209,.311,.247,.148,.036,ivory,P,.024)
for s in [-1,0,1]:disc(.054*s,.23+.015*(1-abs(s)),.332,.019,.014,rust,E)
orb(0,.184,.333,.049,.029,.009,rust,E)
for i in [-1,0,1]:
    x=.352*i
    profile(x,.106,0,[(0,.133,.135),(.215,.16,.16),(.23,.169,.169),(.29,.169,.169)],jade,E,20,True)
    pad(x,.357,0,.177,.05,lime,E)
    pad(x,.395,0,.146,.031,0x452d26,'Hide')
    for j in range(4):
        g.yaw=j*pi/2+.373
        g.b=V((x,.412,0))
        g.tube([(0,0,.009),(0,.068,.088),(0,.099,.154),(0,.084,.199)],[.015,.054,.034,.001],0x67b766 if j%2 else 0x368559,P,8)
        g.b=V((0,0,0));g.yaw=0
crate=finish((0,0,.357),fork)
for i,n in enumerate('LMR'):
    begin('Stem'+n)
    rod((0,0,0),(0,.209,0),.017,0x427839,P)
    disc(0,.209,.012,.073,.063,gold,E)
    orb(0,.209,.051,.064,.064,.029,lemon,P)
    stem=finish(((i-1)*.352,.408,0),crate)
    for j in range(7):
        begin('Bloom'+n+str(j))
        g.tube([(0,.031,0),(0,.086,.009),(0,.116,.026),(0,.134,.035)],[.011,.038,.03,.004],
               [0xfc8a52,0xffead0,0xfc8a52][i],P,10)
        finish((0,.209,0),stem,0,j*2*pi/7)
save_character('Sprocket')

# Iris: a twin-lens field camera, its upper finder follows the visitor.
fresh()
claret=0x973354
ruby=0xba4554
berry=0x68273e
midnight=0x282538
indigo=0x3d4466
cherry=0x71383d
satin='BlackChrome'
aqua=0x23969f
champagne=0xf3bc6d
begin('Turret')
pad(0,0,0,.264,.106,midnight,B)
pad(0,.046,0,.271,.034,honey,br)
pad(0,.09,0,.198,.067,indigo,E)
shaft(0,.135,0,.085,.449,cherry,E)
for s,_ in sides:shaft(s*.218,.135,0,.064,.049,honey,br)
pad(0,-.082,0,.178,.129,indigo,E)
pad(0,-.154,0,.194,.033,honey,br)
orb(0,-.213,0,.067,.06,.067,0,'Soft')
for i in range(3):
    g.yaw=i*2*pi/3+pi
    orb(0,-.035,.186,.095,.095,.095,bronze,br)
turret=finish((0,1,0))
for i in range(3):
    a=i*2*pi/3+pi
    sn,cs=sin(a),cos(a)
    x=.806*sn;z=.806*cs
    begin('Foot'+str(i))
    pad(0,.041,0,.123,.082,jet,B)
    pad(0,.082,0,.124,.061,indigo,E)
    pad(0,.112,0,.123,.026,honey,br)
    orb(0,.138,0,.086,.083,.086,champagne,br)
    finish((x,0,z))
    # Each half points at the opposite socket; overlap is internal.
    angle=math.asin((.806-.186)/math.hypot(.62,.827))
    begin('Stalk'+str(i))
    pad(0,.285,0,.046,.573,silver,M)
    pad(0,.087,0,.064,.05,honey,br)
    for j in range(7):pad(0,.143+j*.03,0,.047,.008,midnight,B)
    lower=finish((x,.138,z))
    lower.rotation_euler.z=a
    lower.rotation_euler.x=-angle
    begin('Sleeve'+str(i))
    pad(0,-.276,0,.074,.543,cherry,E)
    pad(0,-.285,0,.077,.353,claret,E)
    for y in [-.095,-.165,-.454,-.533]:pad(0,y,0,.084,.028,champagne,br)
    pad(0,-.492,0,.088,.056,midnight,B)
    upper=finish((.186*sn,.965,.186*cs))
    upper.rotation_euler.z=a
    upper.rotation_euler.x=-angle

# Leather case with stitched margins and two separate optical axes.
begin('Camera')
box(0,.646,0,1.112,1.218,.674,midnight,B,.142)
box(0,.65,-.019,1.108,1.186,.668,claret,'Hide',.125)
box(0,.631,-.016,1.152,1.109,.568,claret,'Hide',.102)
box(0,.657,.307,1.054,1.145,.078,honey,br,.103)
box(0,.658,.349,1.031,1.117,.039,ruby,E,.095)
box(0,.662,.372,.961,1.029,.037,claret,'Hide',.072)
for s,k in sides:
    for j in range(16):box(s*.453,.216+j*.059,.393,.01,.027,.006,0xff9b76,'Hide',.002)
    for y in [.149,1.152]:stud(.433*s,y,.373,.018)
    for y in [.162,1.105]:
        box(.565*s,y,-.009,.059,.088,.556,honey,br,.025)
    shaft(s*.567,.719,-.023,.157,.143,midnight,B)
    shaft(s*.639,.719,-.023,.168,.085,honey,br,32)
    shaft(s*.69,.719,-.023,.144,.041,indigo,E,32)
    shaft(s*.721,.719,-.023,.08,.034,bronze,br)
    for j in range(24):
        a=j*2*pi/24
        shaft(s*.644,.719+.166*sin(a),-.023+.166*cos(a),.007,.06,champagne,br,6)
    for t in range(4):
        a=.051*t+.293
        box(s*a,.801,.407,.018,.053,.016,honey,br,.002,-.39)
# Leather camera strap hangs clear of winding key.
cord([(-.632,.903,-.131),(-.766,.899,-.12),(-.847,.528,-.062),(-.86,.093,-.227),
      (-.714,-.064,-.376),(-.594,.162,-.364),(-.614,.491,-.266)],.028,berry,'Hide')
for y,z in [(.903,-.131),(.491,-.266)]:shaft(-.601,y,z,.062,.102,honey,br)
# Rear viewfinder, advance window and embossed emblem.
g.yaw=pi
box(0,.625,.351,.942,.997,.071,berry,'Hide',.068)
box(0,.625,.388,.867,.913,.021,honey,br,.041)
box(0,.625,.403,.84,.887,.017,midnight,B,.036)
box(0,.93,.419,.513,.178,.04,steel,M,.06)
box(0,.935,.446,.401,.121,.032,night,glass,.04)
ring(0,.522,.427,.218,.017,.028,honey,br)
ring(0,.522,.427,.171,.011,.025,bronze,br)
for i in range(8):
    a=i*pi/4
    box(0,.522,.427,.033,.22 if i%2==0 else .174,.019,honey,br,.009,a/2)
for s,_ in sides:
    box(.481*s,.653,.39,.067,.373,.067,iron,M)
    stud(.481*s,.799,.428)
g.yaw=0
# Lid with darkroom rollers, backwind key and shutter release.
flat(0,1.224,0,1.13,.694,.112,indigo,E,.112)
flat(0,1.271,0,1.125,.689,.03,honey,br,.089)
flat(0,1.294,0,1.045,.641,.035,claret,E,.083)
box(0,1.318,-.028,.738,.058,.156,iron,M,.021)
box(0,1.349,-.028,.666,.013,.075,jet,B,.006)
for k in [-1,1]:shaft(0,1.359,-.028+k*.058,.021,.651,bronze,br)
for x in [-.4,.4]:
    pad(x,1.339,.157,.089,.068,honey,br)
    pad(x,1.397,.157,.07,.064,ivory,P)
# Enamel badge with an eight-point wind rose.
for j in range(2):box(-.35,1.046,.416,.129,.129,.035,honey,br,.014,pi*j/4)
disc(-.35,1.046,.44,.049,.014,0,'Soft')
disc(-.35,1.046,.456,.019,.011,claret,E)
# Camera finder and jewel glass.
disc(0,.929,.401,.276,.081,berry,E,40)
disc(0,.929,.441,.258,.06,honey,br,40)
disc(0,.929,.487,.239,.071,indigo,E,40)
ring(0,.929,.53,.232,.016,.026,champagne,br)
disc(0,.929,.532,.209,.034,night,glass,44)
orb(0,.929,.543,.199,.199,.052,0x12223a,glass,36)
orb(-.117,1.051,.578,.027,.014,.011,0,'Frost')
orb(-.073,1.079,.578,.011,.009,.007,0,'Frost')
# Extensible flash support.
rod((.537,1.068,.025),(.765,1.068,.025),.049,honey,br)
pad(.765,1.059,.025,.062,.322,indigo,E)
pad(.765,1.221,.025,.068,.027,honey,br)
# Focusing rails.
for s,_ in sides:
    disc(.371*s,.229,.473,.035,.234,steel,M)
    disc(.371*s,.229,.51,.044,.089,honey,br)
camera=finish((0,.135,0),turret)
begin('Finder')
disc(0,0,0,.11,.012,0,'Emerald',28)
disc(0,0,.014,.085,.016,aqua,E,28)
disc(0,0,.03,.068,.025,night,glass,28)
orb(-.04,.043,.048,.022,.022,.009,0,'Tubelight')
orb(.024,-.017,.048,.008,.008,.009,0,'Frost')
finish((0,.929,.595),camera)
begin('Shade')
ring(0,0,0,.273,.047,.12,claret,E,28,False,.106,pi-.212)
ring(0,0,.06,.275,.016,.024,honey,br,28,False,.106,pi-.212)
finish((0,.929,.521),camera)
begin('Bellows')
for j in range(6):
    # Each pleat has opposing dark and highlighted leaves.
    for k in range(2):
        sections=[]
        for t in [k,k+1]:
            z=(2*j+t)/12
            w=.324+.047*(t%2);h=.216+.035*(t%2)
            sections.append([g.vert((u*w,v*h,z)) for u,v in [(1,1),(-1,1),(-1,-1),(1,-1)]])
        b,f=sections
        for i in range(4):g.face((b[i-1],b[i],f[i],f[i-1]),berry if k else midnight,'Hide')
bellows=finish((0,.405,.391),camera)
bellows.scale.y=.211
begin('LensBoard')
box(0,0,0,.817,.55,.083,indigo,E,.074)
box(0,0,.045,.776,.503,.025,champagne,br,.064)
box(0,0,.061,.749,.484,.035,midnight,B,.053)
for s,_ in sides:
    disc(.371*s,-.176,-.146,.021,.283,silver,M)
    for y in [-.175,.175]:stud(s*.319,y,.085,.016)
disc(0,0,.088,.273,.103,iron,M,44)
disc(0,0,.152,.254,.049,champagne,br,44)
board=finish((0,.405,.602),camera)
begin('Barrel')
disc(0,0,.041,.233,.103,indigo,E,48)
disc(0,0,.074,.249,.033,honey,br,48)
for j in range(40):
    a=j*pi/20
    disc(.237*cos(a),.237*sin(a),.026,.009,.068,honey,br,6)
disc(0,0,.102,.237,.044,midnight,B,48)
ring(0,0,.125,.18,.012,.024,champagne,br)
for j in range(32):
    a=j*pi/16
    box(.208*cos(a),.208*sin(a),.127,.026 if j%4==0 else .012,.008,.008,ivory,P,.002,a)
disc(0,0,.132,.164,.024,night,glass,40)
orb(0,0,.144,.151,.151,.045,0x172845,glass,36)
finish((0,0,.173),board)
begin('Aperture')
disc(0,0,0,.128,.009,0x305567,satin,8)
for i in range(8):
    a=i*pi/4
    rod((.128*cos(a),.128*sin(a),.011),(.085*cos(a-.31),.085*sin(a-.31),.011),.004,ice,M,6)
disc(0,0,.012,.084,.014,night,glass,8)
orb(-.05,.058,.029,.035,.015,.007,0,'Blue')
finish((0,0,.367),board)

# A polished scalloped reflector and warm magnesium bulb.
begin('Reflector')
pad(0,-.198,0,.034,.392,champagne,br)
disc(0,0,0,.098,.152,cherry,E)
profile(0,0,0,[(.007,.072,.072),(.055,.16,.16),(.153,.251,.251),(.192,.268,.268),
               (.208,.268,.268),(.207,.248,.248),(.162,.237,.237),(.074,.157,.157),(.029,.063,.063)],
        0xf0d3af,M,40)
ring(0,0,.202,.273,.023,.034,honey,br)
for j in range(18):
    a=j*pi/9
    rod((.085*cos(a),.085*sin(a),.052),(.243*cos(a),.243*sin(a),.181),.006,silver,M,6)
disc(0,0,.091,.084,.137,honey,br)
orb(0,0,.198,.106,.106,.11,0,'FlashLamp',24)
finish((.765,1.38,.025),camera)

# A physical card. The tiny silhouette belongs to the same harbour.
begin('Print')
box(0,.305,0,.574,.61,.018,0xffedd5,P,.022)
for i,c in enumerate([0x25495d,0x47748a,0x355e76,0x255675,0x406982,0xe38860,0xf29463,0xd76b55,0x925375,0x594879,0x384366]):
    box(0,.111+i*.044,.011,.494,.045,.009,c,P,.001)
disc(.086,.358,.018,.064,.01,0xffcf7d,P,16)
for j in range(5):box(.081+sin(j)*.019,.262-j*.033,.019,.12-j*.016,.015,.009,0xfcab6c,P,.001)
for i in range(8):box(-.231+i*.033,.168,.023,.036,.143-.124*i/7,.013,0x172540,P,.001)
for j in range(5):box(-.115,.255+j*.036,.023,.082-j*.006,.036,.014,ivory if j%2==0 else ruby,P,.001)
box(-.115,.431,.025,.072,.051,.014,0,'Soft',.001)
box(-.115,.463,.025,.088,.025,.014,midnight,P,.001)
box(-.115,.484,.025,.036,.025,.014,midnight,P,.001)
for x,y in [(.158,.491),(.189,.439),(-.014,.514),(-.201,.404)]:
    box(x,y,.022,.017,.017,.009,ivory,P,.001,pi/4)
for s,_ in sides:box(.158*s,.048,.015,.113,.009,.008,honey,br,.001)
finish((0,.744,-.028),camera)
save_character('Iris')
