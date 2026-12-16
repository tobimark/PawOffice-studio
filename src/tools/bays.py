"""Forward three stations of the PawOffice signal floor. Positive z faces the player.

There are three independent node origins. Glass inserts are centred at
(0, .238, .767) for CaptainDesk and (0, 1.065, .024) for both workstations.
"""
from pathlib import Path
foundry=Path(__file__).resolve().with_name('foundry.py')
exec(compile(foundry.read_text(encoding="utf-8"),str(foundry),"exec"))

F=-.64
ink=0x111921
green=0x275452
jade=0x316868
blue=0x355264
oxide=0x874631
honey=0xb87843
bone=0xbeb99f
paper=0x9ca998
iron=0x42545d
forest=0x243b3a
rubber=0x141d24
cool=0x4a9e9a
navy=0x162732
chart=0x34565b
sulfur=0xddad60
russet=0x914929
rng=random.Random(606)
alloy("Frost",0,.53,0xaed8d2,1.08)
alloy("Warm",0,.49,0xebae63,1.13)

def hatch(x,y,z,w,h,body,inner):
    box(x,y,z,w,h,.032,body,E,.027)
    box(x,y,z+.014,w-.065,h-.055,.027,inner,B,.012)
def screw(x,y,z):
    disc(x,y,z,.021,.005,ink,B,8)
    disc(x,y,z+.005,.015,.007,steel,M,6)
    box(x,y,z+.01,.021,.004,.003,rubber,B,0,.4)
def connector(x,y,z):
    disc(x,y,z,.059,.03,ink,B,12)
    disc(x,y,z+.026,.048,.045,steel,M,8)
    disc(x,y,z+.063,.036,.044,ink,B,10)
def handle(x,y,z,w,c=steel,r=.022):
    for side in (-1,1):
        a=x+side*w*.5
        disc(a,y,z+.018,r*1.53,.042,ink,B,10)
        disc(a,y,z+.057,r*1.1,.082,c,M,9)
    rod((x-w*.5-.011,y,z+.093),(x+w*.5+.011,y,z+.093),r,c,M,9)
    rod((x-w*.318,y,z+.093),(x+w*.318,y,z+.093),r*1.21,dark,B,10)
def printnum(x,y,z,num,pitch=.031):
    # Small enamelled stencil in the cabinet nose.
    digits={'0':['111','101','101','101','111'],'5':['111','100','111','001','111'],'6':['111','100','111','101','111']}
    for j,ch in enumerate(num):
        for row,line in enumerate(digits[ch]):
            for k,letter in enumerate(line):
                if letter=='1':
                    u=x+(4*j-3+k)*pitch
                    v=y+(2-row)*pitch
                    g.face([g.vert((u+dx*pitch,v+dy*pitch,z)) for dx,dy in [
                        (-.502,-.502),(.502,-.502),(.502,.502),(-.502,.502)
                    ]],bone,B)
def foot(x,z,width,depth,top):
    flat(x,F+.036,z,width,depth,.067,rubber,B,.062)
    flat(x,F+.105,z,width-.01,depth-.035,.095,iron,M,.064)
    flat(x,F+.16,z,width-.086,depth-.101,.08,ink,B,.031)
    flat(x,(F+.16+top)/2,z,width-.16,depth-.193,top-F-.16,blue,E,.027)
    flat(x,top-.065,z,width-.086,depth-.066,.102,dark,M,.044)
def conduit(x,z,u,h,c):
    # Coupling grommet, lead down to service race, flush deck connector.
    flat(x,h,z,.112,.127,.057,ink,B,.03)
    cord([(x,h,z),(x,h-.13,z+.07),(x*.95,h-.347,z+.161),(u,F+.244,z+.255),(u,F+.058,z+.224)],.025,c,B)
    pad(u,F+.034,z+.224,.076,.064,tin,M,9)
    pad(u,F+.071,z+.224,.049,.036,jet,B,9)
def transom(width,d,front):
    # A thin rubber bumper stops shop carts marking the exposed brass belt.
    flat(0,.255,0,width-.11,d-.055,.104,ink,B,.08)
    flat(0,.307,0,width,d,.087,front,E,.119)
    flat(0,.361,0,width+.014,d+.013,.044,steel,M,.128)
    flat(0,.388,0,width,d,.062,front,E,.125)
    for s in (-1,1):
        for j in range(2):
            x=s*(width/2-.138-.061*j)
            box(x,.33,d/2+.011,.057,.154,.059,jet,B,.013)
    # Chips at the bezel and handles, deliberately leaving broad paint planes.
    for i in range(24):
        x=rng.uniform(-width*.412,width*.412)
        box(x,rng.choice([.306,.373]),d/2+.01,rng.uniform(.016,.052),rng.uniform(.003,.011),.002,rng.choice([iron,tin]),M,0,rng.uniform(-.11,.11))
def rail(x,z,h,w,m):
    pad(x,.461,z,.078,.107,rubber,B,12)
    pad(x,(h+.45)*.5,z,.036,h-.45,tin,M,10)
    pad(x,.694,z,.051,.172,dark,M,10)
    x1=x+w*.275
    rod((x,h,z),(x1,h+.222,z+.425),.034,tin,M,9)
    for u,v,d in [(x,h,z),(x1,h+.222,z+.425)]:
        disc(u,v,d,.071,.104,dark,E,14)
        disc(u,v,d+.067,.038,.033,honey,M,10)
        screw(u,v,d+.083)
    rod((x1,h+.222,z+.425),(x+w*.849,h+.222,z+.425),.023,tin,M,9)
    flat(x+w*.846,h+.148,z+.447,.731,.204,.128,iron,M,.063)
    flat(x+w*.846,h+.113,z+.447,.733,.225,.079,dark,E,.064)
    flat(x+w*.846,h+.069,z+.45,.579,.157,.02,0,m,.052)
    box(x+w*.846,h+.084,z+.557,.567,.025,.013,0,m,.004)
    cord([(x,.44,z),(x-.082,.519,z-.029),(x-.054,h-.176,z-.051),(x,h,z-.034),(x1,h+.165,z+.375),(x+.697*w,h+.186,z+.382)],.012,jet)

# Captain's desk. The lacquered green plinth is keyed to the terminal's bottom
# casting. No loose props obstruct the camera or the two sides of the keyboard.
begin("CaptainDesk")
for s in [-1,1]:
    foot(s*.982,0,.449,1.018,.18)
    flat(s*.978,-.143,.007,.39,.966,.503,forest,E,.074)
    x=s*.975
    box(x,-.132,.486,.321,.442,.088,ink,B,.032)
    box(x,-.094,.544,.28,.261,.027,green,E,.019)
    box(x,-.078,.564,.224,.082,.021,ink,B,.015)
    box(x,-.074,.588,.207,.042,.034,tin,M,.007)
    for i in range(3):box(x,-.308+i*.026,.539,.197,.012,.029,tin,M,0)
    for k in (-1,1):
        screw(x+k*.114,.002,.557)
    rod((s*.764,F+.248,-.273),(s*.325,.136,-.273),.066,iron,M,7)
    connector(s*.849,.194,.676)
    cord([(s*.849,.194,.747),(s*.859,.098,.782),(s*.738,-.208,.721),(s*.638,-.273,.478),(s*.582,-.171,-.221),(s*.638,.135,-.417)],.022,ink)
conduit(-.677,-.503,-.485,.17,dark)
conduit(-.548,-.522,-.344,.17,oxide)
box(0,-.013,-.349,1.762,.206,.118,dark,M,.028)
box(0,.173,0,2.211,.219,1.337,forest,E,.07)
transom(2.521,1.48,0x714832)
flat(0,.406,0,2.475,1.443,.019,0x956643,E,.116)
flat(0,.41,.002,2.216,1.293,.020,forest,B,.091)
for s in [-1,1]:
    flat(s*1.136,.418,0,.065,1.309,.019,honey,M,.026)
    for z in (-.516,.516):pad(s*1.136,.43,z,.017,.007,tin,M,8)
    box(s*.58,.214,.702,.271,.114,.082,iron,M,.015)
    for i in range(4):box(s*.58+i*.052-.078,.218,.749,.018,.069,.021,jet,B,.004,-.211)
    box(s*1.079,.238,.732,.103,.157,.084,blue,E,.031)
    screw(s*1.079,.236,.782)
box(0,.228,.699,.83,.225,.093,navy,E,.041)
box(0,.238,.736,.656,.175,.038,tin,M,.026)
box(0,.238,.751,.588,.145,.024,ink,B,.019)
for x in (-.364,.364):screw(x,.243,.752)
end((-1.25,0,10.34))

# Sister stations. Both were built around 9-inch chart tubes, but one uses a
# plotter and the other a binocular slide comparator with two input trays.
def station(s):
    color=0x385c61 if s<0 else 0x45596b
    accent=0x9d542c if s<0 else 0x337779
    front=0x325264 if s<0 else 0x2d5958
    for side in (-1,1):
        foot(side*.851,-.022,.484,.968,.249)
        box(side*.845,-.037,.388,.297,.468,.096,navy,E,.039)
        box(side*.845,-.021,.441,.241,.374,.035,iron,M,.014)
        for i in range(5):box(side*.845,-.12+i*.048,.466,.127,.02,.025,ink,B,.003)
        flat(side*.849,-.287,.025,.348,.812,.098,accent,E,.049)
    # Recessed roll-stock storage, adjustable footbar and cable duct.
    box(0,.049,-.255,1.502,.426,.611,dark,E,.081)
    box(0,.071,.069,1.246,.307,.077,ink,B,.058)
    for i in range(3):
        x=(i-1)*.393
        box(x,.071,.112,.363,.232,.088,iron,E,.034)
        box(x,.012,.163,.194,.06,.021,bone,E,.007)
        handle(x,.106,.157,.222,tin,.013)
    rung((-.896,F+.28,.391),(.896,F+.28,.391),.036)
    rod((-.486,F+.28,.391),(.486,F+.28,.391),.057,rubber,B,12)
    for i in range(2):conduit(s*(.29+i*.116),-.453,s*(.365+i*.151),.076,ink if i else oxide)
    transom(2.504,1.368,front)
    flat(.064*s,.416,.02,2.201,1.251,.011,navy,B,.082)
    # Work number on a metal tag. Front audio jacks and small bank of switches.
    box(.787*s,.29,.707,.472,.205,.048,ink,B,.034)
    box(.787*s,.29,.738,.443,.177,.024,accent,E,.022)
    printnum(.787*s,.29,.754,'05' if s<0 else '06',.025)
    for x in (-.167,.167):screw(.787*s+x,.29,.751)
    for i in range(2):
        x=s*(.332+i*.139)
        connector(x,.252,.679)
        cord([(x,.252,.748),(x,.143,.874),(x*.75,.003,.732),(x*.556,-.034,.413),(x*.431,.169,.31)],.017,ink if i else dark)
    box(-.392*s,.264,.703,.996,.112,.074,ink,B,.017)
    for j in range(9):
        x=-s*(.128+j*.063)
        box(x,.264,.75,.041,.067,.028,accent if j==6 else iron,E,.007)
    for i in range(2):disc(-s*(.746+i*.067),.263,.746,.018,.027,0,'Warm' if i==0 else 'Frost',9)

    # Offset monitor on a stepped post. Glass insert in local +Z, flush with
    # the dark lip. Side controls remain clear even from a low camera.
    flat(0,.461,-.339,.701,.492,.087,iron,M,.061)
    box(0,.552,-.352,.434,.216,.251,dark,E,.033)
    box(0,1.021,-.389,1.353,.88,.559,color,E,.102)
    box(0,1.047,-.117,1.413,.86,.127,accent,E,.083)
    box(0,1.054,-.057,1.343,.805,.033,dark,E,.068)
    box(0,1.065,-.024,1.18,.674,.05,iron,M,.084)
    box(0,1.065,.001,1.123,.628,.036,0x0a1720,B,.042)
    for i in [-1,1]:
        for j in [-1,1]:screw(i*.621,1.049+j*.314,-.034)
        knob(i*.629,1.044,-.034,.048,tin)
        for j in range(5):box(i*(.214+j*.055),.692,-.031,.034,.034,.027,steel,M,.002)
    box(0,.691,-.037,.261,.042,.022,0,'Frost',.008)
    for i in range(8):
        flat(-.437+i*.104,1.465,-.378,.034,.181,.012,ink,B,.005)
    rail(s*1.107,-.463,1.517,-s*.663,'Warm' if s<0 else 'Frost')

# Rover. Folded chart, wax pencil, paper spools and a brass heading rose.
begin('SurveyDesk')
station(-1)
flat(.128,.46,.346,1.336,.509,.073,iron,M,.064)
flat(.127,.5,.346,1.259,.454,.022,chart,B,.032)
for i in range(13):flat(-.442+i*.095,.513,.343,.004,.402,.003,cool,B,0)
for i in range(5):flat(.131,.514,.159+i*.089,1.166,.006,.003,cool,B,0)
for i,z in enumerate([.324,.268,.303,.229,.292,.191,.209]):
    x=-.385+i*.177
    if i:rod((x-.177,.52,prev),(x,.52,z),.008,sulfur,E,6)
    pad(x,.524,z,.024,.016,bone,E,8)
    prev=z
for i in [-1,1]:
    x=.127+i*.592
    rod((x,.532,.146),(x,.532,.53),.046,paper,E,12)
    for z in [.144,.532]:
        rod((x,.532,z-.027),(x,.532,z+.027),.056,oxide,E,10)
rod((-.268,.54,.49),(.278,.54,.411),.018,honey,E,6)
rod((.278,.54,.411),(.346,.54,.401),.016,steel,M,7)
# Map tube rack, capped containers.
for x,z,h,c in [(-.91,-.028,.493,gray),(-1.047,.042,.381,forest),(-.841,.116,.531,iron)]:
    pad(x,.422+h/2,z,.085,h,c,E,12)
    pad(x,.422+h,z,.081,.042,bone,B,12)
    pad(x,.403+h,z,.093,.039,honey,M,12)
    pad(x,.443+h,z,.043,.004,dark,B,12)
pad(-.884,.514,.392,.236,.191,navy,E,24)
ring(-.884,.605,.392,.235,.039,.037,honey,M,24,True)
for i in range(20):
    a=pi*i*.1
    flat(-.884+.171*cos(a),.613,.392-.171*sin(a),.055 if i%5==0 else .024,.012,.014,paper,E,0,a)
flat(-.884,.632,.392,.204,.037,.023,russet,E,.008,1.17)
pad(-.884,.644,.392,.03,.021,tin,M,9)
# spring levers on the operator edge
flat(.966,.454,.251,.298,.751,.094,iron,M,.035)
for j in range(3):
    flat(.962,.511,.218+j*.13,.225,.104,.059,oxide if j==2 else bone,B,.022)
pad(.964,.532,-.003,.094,.087,dark,B,13)
pad(.964,.584,-.003,.082,.026,honey,M,13)
# Give the elbows room to swing when turning into the aisle to the drawing table.
end((-6.34,0,9.62),.51)

# Kite. Optical slide gate, A / B stocks, matched comparator dials.
begin('ProofDesk')
station(1)
for i,c in [(-1,tin),(1,cool)]:
    x=.254*i
    flat(x,.466,.327,.461,.59,.099,iron,E,.034)
    flat(x,.528,.337,.398,.479,.054,rubber,B,.026)
    flat(x,.558,.327,.317,.437,.017,chart,E,.019)
    for j in range(5):
        for s in [-1,1]:
            flat(x+s*.128,.57,.181+j*.071,.023,.042,.009,steel,M,0)
    for j in range(3):
        flat(x,.571,.213+j*.113,.19,.091,.012,c if i==1 or j!=1 else oxide,E,.006)
    for z in [.114,.561]:rod((x-.187,.597,z),(x+.187,.597,z),.039,iron,M,12)
rod((-.558,.676,.327),(.558,.676,.327),.031,tin,M,12)
for i in [-1,1]:
    box(i*.552,.566,.327,.073,.312,.138,blue,E,.034)
    disc(i*.552,.68,.377,.039,.055,honey,M,10)
    flat(i*.251,.706,.327,.324,.108,.103,navy,E,.028)
    flat(i*.251,.647,.327,.256,.077,.022,0,'Frost',.008)
flat(-.883,.452,.144,.497,.83,.064,iron,M,.04)
for j in range(3):
    for k in range(2):
        x=-.966+.168*k;z=.153+j*.148
        flat(x,.511,z,.157,.128,.071,ink,B,.019)
        flat(x,.548,z,.128,.102,.016,cool if j==1 else bone,E,.015)
for j in range(2):
    x=-.994+.211*j
    pad(x,.531,-.086,.092,.102,navy,B,14)
    pad(x,.577,-.086,.084,.037,steel,M,14)
    flat(x,.599,-.086,.028,.125,.014,ink,B,.005,.14+j)
# Rack with two checker rolls and a restrained split status tell-tale.
box(.934,.716,.036,.364,.566,.406,green,E,.062)
box(.934,.716,.225,.337,.541,.102,ink,B,.035)
for j in range(2):
    y=.701+j*.179
    disc(.934,y,.28,.082,.037,steel,M,16)
    disc(.934,y,.312,.067,.039,honey if j else cool,E,13)
    disc(.934,y,.333,.032,.012,ink,B,9)
box(.934,.546,.279,.241,.052,.017,0,'Warm',.004)
cord([(.924,.613,.061),(.899,1.162,-.191),(.831,1.197,-.218),(.72,.673,-.197),(.474,.587,-.274)],.017,ink)
end((6.18,0,9.9),-.51)

bpy.context.preferences.filepaths.save_version=0
bpy.context.scene['Artlab']='Signal Floor / Forward benches'
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        region=area.spaces.active.region_3d
        region.view_distance=14
        region.view_location=(0,-9.6,.38)
        region.view_rotation=V((.097,1,-.507)).to_track_quat('-Z','Y')
        area.spaces.active.shading.color_type='VERTEX'
bpy.ops.wm.save_as_mainfile(filepath=str(D/'Bays.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(D/'Bays.glb'),export_format='GLB',export_yup=True,export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='MATERIAL')
