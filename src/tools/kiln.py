"""Kiln. Fixed assembly manipulator built for the Signal Floor in Blender.
Original stationary rig. Uses the Tidehall foundry helpers and no actor meshes.
Y up, +Z toward player. Piston stroke and paired grips are driven by kiln.js.
"""
from pathlib import Path
root=Path(__file__).resolve().parents[2]
foundry=Path(__file__).resolve().with_name('foundry.py')
exec(compile(foundry.read_text(encoding="utf-8"),str(foundry),"exec"))
iron=0x46525b
paint=0xf09d30
shade=0xd46621
sun=0xffc458
coal=0x17222b
gum=0x0b121a
silver=0x97aaa9
bone=0xeed3a0
blue=0x195257
alloy("KilnGlass",.51,.19)
alloy("KilnEye",.11,.16,0xffb335,3.54)
alloy("KilnLamp",0,.43,0xff8826,2.4)

def profile(x,y,z,sections,c,m=E,n=6):
    # Compound glass lens. Each section has its own tint.
    prev=None
    for d,w,h,r,luma in sections:
        ring=[]
        for k in range(4):
            for i in range(n+1):
                a=(k+i/n)*pi/2
                u=(1 if k in [0,3] else -1)*(w/2-r)+cos(a)*r
                v=(1 if k in [0,1] else -1)*(h/2-r)+sin(a)*r
                ring.append(g.vert((x+u,y+v,z+d)))
        if prev is None:g.face(ring[::-1],c,m,.6)
        else:
            for i in range(len(ring)):
                g.face([prev[i-1],prev[i],ring[i],ring[i-1]],c,m,luma)
        prev=ring
    g.face(prev,c,m,luma)
def axle(x,y,z,r,w,c,m=M,n=14):
    rod((x-.5*w,y,z),(x+.5*w,y,z),r,c,m,n)
def bevel(s,x,y,z,r):
    axle(x,y,z,r,.07,iron,M,18)
    axle(x+s*.045,y,z,r*.774,.029,silver,M,16)
    axle(x+s*.067,y,z,r*.483,.033,coal,B,8)
    axle(x+s*.092,y,z,r*.32,.019,honey,E,6)
def finish(origin,parent=None):
    item=end(origin)
    if parent:item.parent=parent
    return item
honey=0xd89a46

begin('KilnBase')
# Flanged cast-iron anchor with four expanding lugs. The bolt circle stays
# stationary. The armour above can slew independently of the deck casting.
for y,r,h,c,m in [
 (.038,.546,.076,coal,B),(.103,.602,.075,iron,M),(.146,.603,.037,shade,E),
 (.204,.556,.081,paint,E),(.259,.536,.045,coal,B),(.296,.472,.037,steel,M),
 (.342,.428,.081,iron,M),(.395,.419,.038,gum,B),(.428,.426,.03,shade,E)]:
    pad(0,y,0,r,h,c,m,40)
for i in range(8):
    a=pi*.25*i+.16
    x=.591*cos(a);z=-.591*sin(a)
    flat(x,.053,z,.237,.184,.099,iron,M,.064,a)
    pad(x,.117,z,.06,.044,steel,M,9)
    pad(x,.151,z,.045,.032,coal,M,6)
    if i%2==0:
        ring(0,.224,0,.564,.033,.054,sun,E,6,True,a,.29)
for j in range(9):
    a=pi*.5+(j-4)*.123
    flat(.534*cos(a),.2,-.534*sin(a),.049,.032,.069,coal,B,.006,a)
box(0,.188,.538,.401,.141,.174,coal,B,.043)
box(0,.196,.614,.351,.089,.061,iron,M,.026)
for i in range(6):
    box(-.131+i*.052,.196,.651,.036,.048,.019,0,'KilnLamp' if i<2 else M,.004)
end()

begin('KilnTurret')
# Two reference rails alongside a chromed telescopic hydraulic cylinder.
for y,r,h,c,m in [(.028,.425,.074,steel,M),(.083,.403,.061,coal,B),
    (.136,.396,.083,paint,E),(.248,.282,.187,shade,E),
    (.326,.265,.074,iron,M),(.421,.204,.284,silver,M)]:
    pad(0,y,0,r,h,c,m,32)
for i in range(8):
    a=i*pi/4
    flat(.395*cos(a),.129,-.395*sin(a),.022,.052,.082,iron,M,.004,a)
for s in [-1,1]:
    pad(.288*s,.327,-.02,.049,.366,steel,M,10)
    pad(.288*s,.211,-.02,.072,.149,coal,M,10)
    pad(.288*s,.241,-.02,.076,.034,honey,E,10)
    disc(.225*s,.157,.298,.05,.106,iron,M,10)
    disc(.225*s,.157,.36,.038,.057,gum,B,10)
    cord([(.225*s,.157,.367),(.414*s,.225,.311),(.416*s,.251,.022),(.325*s,.249,-.314),(.104*s,.361,-.378)],.029,coal if s>0 else shade)
turret=finish((0,.438,0))

begin('KilnRam')
# Floating bridge between the lift cylinder and the large optical trunnion.
pad(0,-.091,0,.188,.264,steel,M,24)
pad(0,-.018,0,.283,.114,coal,B,24)
flat(0,.033,0,.802,.517,.122,iron,M,.102)
for s in [-1,1]:
    pad(.288*s,-.056,-.02,.027,.244,silver,M,10)
    pad(.288*s,.011,-.02,.064,.089,shade,E,10)
# Fixed saddle and gearbox for the arm. Rings stay concentric through the lift.
box(.14,.125,-.036,1.036,.203,.412,shade,E,.082)
box(.443,.308,-.03,.319,.366,.415,paint,E,.077)
axle(.465,.356,-.024,.177,.392,iron,M,20)
axle(.668,.356,-.024,.108,.042,coal,B,20)
for j in range(4):box(.344+.059*j,.242,.187,.034,.064,.028,coal,B,.003,-.21)
for s in [-1,1]:
    x=-.145+.37*s
    box(x,.218,-.044,.138,.413,.363,iron,M,.062)
    axle(x,.341,-.024,.187,.192,coal,B,20)
    bevel(s,x+.078*s,.341,-.024,.14)
# A narrow cable trough and pressure accumulator on the back of the casting.
box(.028,.238,-.258,.915,.341,.268,iron,M,.071)
box(.04,.21,-.415,.68,.193,.054,coal,B,.039)
for j in range(6):box(.172-j*.088,.216,-.451,.049,.139,.028,tin,M,.01)
for i in range(2):
    x=.317+i*.141
    pad(x,.357,-.309,.067,.482,shade if i else blue,E,12)
    for y in [.18,.52]:pad(x,y,-.309,.075,.046,tin,M,12)
    pad(x,.606,-.309,.052,.038,coal,B,10)
ram=finish((0,.414,0),turret)

# Kiln sees through the bearing itself. Aperture scale, pupil travel and the
# survey shutter are independent, preventing a human face on a robot torso.
begin('KilnCab')
disc(0,0,-.008,.388,.47,shade,E,36)
for z,r,d,c,m in [
 (-.246,.366,.069,iron,M),(-.303,.316,.044,coal,B),(-.324,.23,.054,shade,E),
 (-.115,.406,.215,paint,E),(.043,.428,.093,paint,E),(.095,.444,.051,sun,E),
 (.149,.428,.078,paint,E),(.222,.413,.091,iron,M),(.274,.384,.055,bone,E),
 (.305,.35,.036,gum,B),(.329,.313,.021,blue,M)]:
    disc(0,0,z,r,d,c,m,40)
for j in range(12):
    a=pi*j/6
    x=cos(a);y=sin(a)
    box(.419*x,.419*y,.084,.067,.07,.131,shade if j%3 else iron,E,.011,a)
    disc(.366*x,.366*y,.304,.017,.021,iron,M,8)
    if j%3==1:
        box(.366*x,.366*y,.314,.048,.019,.011,coal,B,0,a+.39)
ring(0,0,.339,.312,.019,.014,tin,M,40)
# Smoked welding cassette. Bolt-on brow, replaceable ceramic trim, air vents.
profile(0,0,0,[(.291,.71,.44,.113,.72),(.333,.868,.463,.117,.92),
 (.409,.877,.465,.128,1.),(.447,.827,.411,.096,.93)],iron,M)
profile(0,0,0,[(.422,.818,.408,.097,.94),(.457,.79,.38,.081,1.)],bone,E)
profile(0,0,0,[(.451,.742,.33,.079,.94),(.483,.686,.291,.066,.84),
 (.491,.62,.261,.048,1.)],0x07121b,'KilnGlass',10)
for s in [-1,1]:
    box(.408*s,.001,.41,.068,.181,.143,shade,E,.026)
    disc(.406*s,0,.487,.024,.021,coal,M,10)
    for k in range(3):box(.365*s,-.056+.052*k,.476,.017,.024,.013,coal,M)
    box(.371*s,.07,.472,.024,.022,.028,0,'KilnLamp')
box(0,.222,.407,.734,.069,.189,paint,E,.021)
box(0,.185,.446,.66,.028,.106,shade,E,.01)
for j in range(5):box(-.116+j*.058,-.268,.353,.03,.067,.041,jet,B,.007,-.15)
# Cast sun visor doubles as a lifting eye. Off-centre service beacon.
ring(0,0,.222,.469,.056,.346,paint,E,22,False,.63,1.881)
ring(0,0,.396,.464,.036,.019,shade,E,24,False,.647,1.848)
for i in [-1,1]:
    x=i*.169
    box(x,.461,.102,.069,.159,.098,iron,M,.02,-.197*i)
axle(0,.539,.101,.031,.311,iron,M,11)
axle(0,.539,.101,.042,.237,coal,B,10)
# Striped warning vane on the left of the hub.
rod((-.308,.179,-.084),(-.463,.333,-.084),.043,iron,M,11)
pad(-.465,.387,-.084,.078,.073,iron,M,13)
pad(-.465,.473,-.084,.059,.099,0,'KilnLamp',14)
pad(-.465,.532,-.084,.054,.03,steel,M,14)
for i in range(3):
    a=i*pi*2/3
    pad(-.465+.061*cos(a),.475,-.084+.061*sin(a),.009,.143,coal,B,6)
for s in [-1,1]:
    axle(.388*s,0,0,.125,.211,iron,M,20)
    bevel(s,.477*s,0,0,.112)
for j in range(3):
    a=.978+j*.39
    for i in range(3):
        box(.443*cos(a)+i*.011,.443*sin(a),.408,.024,.009,.006,iron,M,.001,-.15)
head=finish((-.145,.341,-.024),ram)

begin('KilnIris')
# Dual slatted thermometers brighten and squint together.
for side in [-1,1]:
    for j in range(3):
        box(side*(.091+.039*j),.008*j,0,.028,.071+.026*j,.013,0,'KilnEye',.004,-.18*side)
finish((0,0,.507),head)

# The arm sits outboard of the gearbox on its X axle. Both bearing centres
# are joint origins. The fork straddles the rotating cylinder heel.
begin('KilnArm')
axle(0,0,0,.15,.206,iron,M,16)
bevel(1,.109,0,0,.139)
box(0,.164,-.028,.188,.219,.165,paint,E,.045)
box(0,.199,-.113,.131,.227,.058,shade,E,.026)
box(0,.199,.055,.118,.131,.022,iron,M,.018)
for j in range(3):
    box(0,.159+j*.036,.068,.059,.017,.012,sun,E,.004)
for s in [-1,1]:
    box(.113*s,.301,-.045,.054,.222,.124,paint,E,.024)
    axle(.115*s,.408,0,.135,.066,iron,M,20)
    bevel(s,.153*s,.408,0,.116)
rod((-.092,.084,-.111),(-.092,.352,-.111),.018,silver,M,9)
cord([(.031,.01,-.092),(.109,.045,-.174),(.16,.248,-.214),(.13,.397,-.129),(.11,.42,-.068)],.023,gum)
arm=finish((.779,.356,-.024),ram)

begin('KilnElbow')
# Centre the gland, slide and springs on the same local Z axis.
axle(0,0,0,.111,.156,shade,E,20)
axle(0,0,0,.07,.181,steel,M,16)
flat(0,.012,.116,.148,.172,.154,shade,E,.041)
flat(0,0,.264,.199,.244,.19,shade,E,.036)
flat(0,.013,.274,.21,.229,.172,paint,E,.045)
box(0,0,.384,.213,.174,.058,iron,M,.033)
box(0,0,.417,.168,.13,.033,coal,B,.034)
disc(0,0,.433,.071,.025,tin,M,16)
for s in [-1,1]:
    disc(s*.077,.088,.277,.038,.269,steel,M,10)
    disc(s*.077,.088,.222,.044,.143,iron,M,10)
    for j in range(4):
        disc(s*.077,.088,.159+j*.031,.048,.016,silver,M,10)
elbow=finish((0,.408,0),arm)

# The piston only translates. A cross pin at its tip carries the pitch
# bearing, followed by a separate rotary chuck and two parallel jaw pins.
begin('KilnPiston')
disc(0,0,-.228,.05,.364,steel,M,16)
disc(0,0,-.081,.061,.037,iron,M,16)
axle(0,0,0,.074,.146,iron,M,16)
for s in [-1,1]:
    axle(s*.081,0,0,.06,.019,paint,E,16)
    axle(s*.094,0,0,.031,.015,silver,M,8)
piston=finish((0,0,.57),elbow)

begin('KilnPitch')
disc(0,0,.072,.058,.078,iron,M,16)
disc(0,0,.105,.078,.026,shade,E,16)
pitch=finish((0,0,0),piston)

begin('KilnWrist')
disc(0,0,0,.073,.027,steel,M,16)
box(0,0,.028,.231,.121,.048,iron,M,.041)
for s in (-1,1):
    disc(s*.106,0,.027,.061,.049,paint,E,16)
    disc(s*.106,0,.105,.024,.14,iron,M,12)
    disc(s*.106,0,.178,.032,.018,steel,M,12)
    disc(s*.106,0,.191,.018,.016,coal,B,6)
wrist=finish((0,0,.125),pitch)

for s in [-1,1]:
    begin("KilnJaw"+("A" if s<0 else "B"))
    disc(0,0,0,.047,.109,paint,E,16)
    box(0,-.091,0,.069,.215,.112,shade,E,.029)
    box(0,-.107,.046,.077,.131,.039,paint,E,.017)
    box(-.031*s,-.196,.006,.117,.072,.118,iron,M,.026)
    box(-.078*s,-.172,.006,.038,.096,.116,coal,B,.011)
    disc(0,-.078,.057,.019,.029,steel,M,8)
    finish((s*.106,0,.111),wrist)

bpy.context.preferences.filepaths.save_version=0
bpy.context.scene['Artlab']='Signal Floor / Kiln automatic tool changer'
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        region=area.spaces.active.region_3d
        region.view_distance=3
        region.view_location=(0,0,.925)
        region.view_rotation=V((-.42,1,-.264)).to_track_quat('-Z','Y')
        area.spaces.active.shading.color_type='VERTEX'
bpy.ops.wm.save_as_mainfile(filepath=str(D/'Kiln.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(D/'Kiln.glb'),export_format='GLB',export_yup=True,export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='MATERIAL')
