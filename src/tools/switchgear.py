"""Reclaimed signal monitor for the east bay. Run headless in Blender.

The visible CRT and silk-screened type are browser surfaces. Dimensions here
are the Three.js convention x right, y up, z towards the viewer in metres.
"""
from pathlib import Path

lib = Path(__file__).resolve().with_name('foundry.py')
exec(compile(lib.read_text(encoding="utf-8"), str(lib), "exec"))

origin = (7.555, 0, -1.237)
yaw = -.183
hull, cap, surround = 0x254557, 0x346168, 0x163140
rubber, recess, pewter = 0x101D23, 0x091219, 0x85969B
oxide, ochre, sea = 0x885230, 0xC68A48, 0x60ABA8
chip = random.Random(211)


def contour(x, y, z, width, height, radius, steps=4):
    line = []
    for k in range(4):
        cx = (.5*width - radius) * (1 if k in (0, 3) else -1)
        cy = (.5*height - radius) * (1 if k < 2 else -1)
        for j in range(steps+1):
            phi = (k + j/steps)*pi*.5
            line.append(g.vert((x + cx + radius*cos(phi), y + cy + radius*sin(phi), z)))
    return line


def lip(x, y, layers, closed=False):
    # Each ring is a station in the lathed cross section of a rounded rectangle.
    # Width, height, radius, forward distance, colour and finish up to that ring.
    prev = None
    for w,h,r,z,c,m in layers:
        line = contour(x,y,z,w,h,r)
        if prev is None:
            if closed:g.face(line[::-1],c,m,.58)
        else:
            for i in range(len(line)):
                g.face([prev[i-1],prev[i],line[i],line[i-1]],c,m)
        prev = line
    if closed:g.face(line,c,m)


def scuff(x,y,z,theta,count,length,finish=M):
    # Broken flecks along edges that catch a sleeve, not randomly over the glass.
    for _ in range(count):
        a = chip.random()*length
        b = chip.uniform(-.008,.008)
        u,v = x+a*cos(theta)-b*sin(theta),y+a*sin(theta)+b*cos(theta)
        box(u,v,z,chip.uniform(.012,.036),chip.uniform(.005,.012),.0025,
            chip.choice([0x687777,0x92725B,0x9B9D90]),finish,0,theta+chip.uniform(-.23,.23))


def jack(x,y,z,colour):
    disc(x,y,z,.096,.037,recess,B,20)
    disc(x,y,z+.03,.073,.047,pewter,M,6)
    disc(x,y,z+.061,.067,.039,colour,E,12)
    disc(x,y,z+.094,.053,.057,rubber,B,12)
    for k in range(3):disc(x,y,z+.126+k*.026,.048,.015,colour,M,12)


def rotary(x,theta):
    y = 1.46
    disc(x,y,.506,.128,.018,recess,B,32)
    for i in range(9):
        b = pi*(.5+.76*(i-4)/4)
        box(x+.116*cos(b),y+.116*sin(b),.518,.012 if i%2 else .022,
            .007,.005,0x9F9D89,P,0,b)
    disc(x,y,.541,.091,.074,0x222F35,M,24)
    disc(x,y,.584,.082,.022,0x3E535B,E,24)
    disc(x,y,.6,.069,.014,rubber,B,24)
    for i in range(16):
        b = i*pi/8
        box(x+.089*cos(b),y+.089*sin(b),.555,.012,.014,.056,0x576974,M,0,b)
    box(x+.039*cos(theta),y+.039*sin(theta),.609,.062,.013,.004,milk,P,0,theta)


begin('LineBox')
# Wide, shallow rear casting and two narrow wall rails. The monitor sits in
# rubber shock mounts and can slide out below the upper patching strip.
box(0,2.035,-.278,2.98,4.157,.64,0x1C3340,E,.155)
box(0,2.031,.055,2.88,3.994,.17,rubber,B,.102)
box(0,2.4,.175,2.784,3.075,.461,hull,E,.12)
for side in (-1,1):
    x = 1.417*side
    box(x,2.066,.122,.138,3.984,.212,0x233440,M,.041)
    for y in (.238,1.08,3.57,3.9):
        box(x,y,.227,.162,.179,.116,dark,M,.028)
        stud(x,y,.287,.034)
    # Pair of hand grips on the sides of the removable CRT, with old paint
    # on the aluminium centre section where the machine has been handled.
    for y in (1.833,3.22):
        box(x,y,.336,.146,.204,.259,0x2C4E55,E,.05)
        stud(x,y,.469,.025)
    cord([(x,1.835,.35),(x,1.88,.508),(x,2.01,.609),(x,2.19,.618),
          (x,2.93,.618),(x,3.081,.601),(x,3.183,.517),(x,3.22,.354)],
         .041,0x60747C,M)
    pad(x,2.519,.618,.052,.82,rubber,B,14)
    for y in (2.103,2.932):
        pad(x,y,.618,.055,.041,ochre if side==1 else tin,br,12)
    scuff(x,2.519,.67,pi/2,4,.083)

# The blacked-out back of the aperture ends at z=.518. The rebate is slightly
# oversized to keep the very corners of a 2.40 x 1.50 picture clear when viewed
# through the multiple stepped beads at normal operating distance.
box(0,2.52,.411,2.738,1.888,.116,surround,E,.111)
box(0,2.52,.485,2.551,1.639,.066,0x060F18,B,.071)
lip(0,2.52,[
    (2.742,1.827,.122,.431,hull,E),
    (2.742,1.827,.122,.542,0x243D43,E),
    (2.722,1.807,.114,.567,cap,E),
    (2.686,1.771,.103,.58,0x568184,E),
    (2.597,1.689,.089,.58,cap,E),
    (2.577,1.669,.082,.564,0x183139,E),
    (2.572,1.664,.081,.575,0x40545A,M),
    (2.563,1.655,.076,.586,0x5E7376,M),
    (2.545,1.637,.069,.586,rubber,B),
    (2.514,1.606,.061,.581,0x233035,B),
    (2.468,1.56,.04,.55,recess,B),
    (2.445,1.545,.03,.533,rubber,B),
    (2.445,1.545,.03,.496,recess,B),
])
ports(0,2.52,.581,2.624,1.721)
scuff(-1.036,3.399,.582,0,8,.164)
scuff(.997,1.655,.582,0,6,.135)
scuff(-1.327,2.058,.582,pi/2,6,.17)
# Formed brow with an underside light trap and folded metal trim.
box(0,3.47,.509,2.748,.124,.433,hull,E,.033)
box(0,3.455,.713,2.709,.071,.047,cap,E,.016)
box(0,3.407,.621,2.62,.023,.228,rubber,B,.009)
box(.804,3.456,.738,.404,.027,.005,ochre,E)
scuff(-1.258,3.481,.738,0,6,.121)

# Serial plate on a separate service cassette. The silk-screen belongs to the
# language-aware browser skin, along with the printed legends on the keycaps.
box(0,3.701,.298,2.736,.303,.374,0x314C56,E,.067)
box(-.45,3.682,.504,1.503,.22,.041,0x6B7F80,M,.036)
box(-.45,3.682,.525,1.481,.197,.024,0x162D34,B,.022)
for x in (-1.148,.248):stud(x,3.682,.537,.015)
box(-1.277,3.682,.497,.045,.147,.028,ochre,E)
box(.803,3.687,.495,.82,.162,.062,0x152634,B,.033)
for j in range(9):
    x=.47+j*.055
    box(x,3.687,.527,.018,.089,.013,0x36505C,M,.006,.105)
for i,col in enumerate(('Blue','Soft')):
    x=1.029+.103*i
    disc(x,3.687,.535,.035,.021,0x445C64,M,14)
    disc(x,3.687,.55,.019,.013,0,col,12)
stud(1.284,3.687,.487,.025)

# The lower bezel is one casting across the three sockets. Deep black collars
# make mechanically depressed keys read without any added outlines.
box(0,1.437,.362,2.792,.411,.212,0x18333F,E,.048)
box(0,1.447,.461,2.755,.379,.073,0x34565E,E,.037)
for x in (-.76,0,.76):
    box(x,1.46,.501,.686,.307,.056,0x19262D,B,.036)
    box(x,1.46,.526,.652,.276,.039,recess,B,.034)
    box(x,1.301,.5,.324,.009,.009,steel,M)
for side in (-1,1):
    rotary(1.24*side,pi*(.48+.163*side))
    stud(1.321*side,1.313,.501,.018)

# Low-mounted heat exchanger. Louvered metal fins replace the spinning light
# source. A few dark hose connections run below the control face.
box(0,.676,.177,2.793,1.123,.429,0x233F4E,E,.092)
for side in (-1,1):
    x = side*.751
    box(x,.737,.384,1.099,.813,.078,0x4C616A,M,.061)
    box(x,.737,.418,1.064,.784,.036,recess,B,.045)
    for k in range(9):
        y = 1.05-.078*k
        box(x,y,.448,.908,.034,.099,dark,M,.012)
        box(x,y+.014,.493,.907,.014,.022,0x4E686F,M,.005)
    ports(x,.737,.437,.995,.708)
box(0,.734,.422,.298,.839,.111,0x3C5C61,E,.037)
for k,(x,y,c) in enumerate([(0,.965,oxide),(0,.698,teal)]):
    jack(x,y,.486,c)
    s = k*2-1
    cord([(x,y,.608),(x+.156*s,y-.052,.772),(x+.512*s,y-.406,.813),
          (x+.991*s,.178,.651),(1.376*s,.146,.562),(1.453*s,.27,.39),
          (1.459*s,.641,.226)],.045,0x793A29 if k==0 else rubber,B)
hazard(0,.41,.485,4,.042)
for j in range(3):
    x = .902 + .131*j
    z = .086+j*.081
    pad(x,3.956,z,.065,.114,0x91603B,br,12)
    cord([(x,3.976,z),(x,4.063,z),(x-.098,4.148,z-.059),
          (x-.453,4.159,z-.22),(x-.673,4.063,z-.496)],.036,
          [0x345A65,rubber,oxide][j],B)
body = end(origin,yaw)

for name,x,col,sidewall in (
    ('KeyHost',-.76,0x71C5C0,0x347D83),
    ('KeyModel',0,0xE2D6B8,0x998F7D),
    ('KeyPatch',.76,0xEFA658,0xAB5D32),
):
    begin(name)
    lip(0,0,[
        (.598,.227,.042,-.09,recess,B),
        (.598,.227,.042,-.017,rubber,B),
        (.598,.227,.042,.022,sidewall,P),
        (.583,.212,.037,.045,sidewall,P),
        (.56,.195,.026,.055,col,P),
    ],True)
    # A shallow physical ridge at the lower end of each sculpted cap.
    box(0,-.077,.056,.235,.006,.004,sidewall,P,.002)
    key=end((x,1.46,.58))
    key.parent=body

# Preserve local transforms in the editable source and the runtime asset.
bpy.context.preferences.filepaths.save_version=0
bpy.context.scene['Artlab']='Relay House / Switchgear 07'
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        view=space.region_3d
        view.view_distance=6.9
        view.view_location=(7.555,1.237,2.141)
        view.view_rotation=V((.311,1,-.091)).to_track_quat('-Z','Y')
        space.shading.color_type='VERTEX'
bpy.ops.wm.save_as_mainfile(filepath=str(D/'Switchgear.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(D/'Switchgear.glb'),export_format='GLB',export_yup=True,
    export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='MATERIAL')
