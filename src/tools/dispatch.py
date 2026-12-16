"""Mica's luggable dispatch terminal. Coordinates are in the Three.js room.

The clamshell and SendKey have independent pivots. Closing the display means
changing DispatchLid.rotation.x from -10 to 90 degrees. The master type area is
1.36 x .76 at (-.045, .540, .094) local to the hinge. Key legends are geometry
so the device retains its printed details even without a loaded font.
"""
from pathlib import Path
foundry = Path(__file__).resolve().with_name('foundry.py')
exec(compile(foundry.read_text(encoding="utf-8"), str(foundry), "exec"))

Ivory=0xc9bb9a
Bone=0xe6d4b0
Duck=0x18505b
Petrol=0x28707a
Edge=0xa79e89
Coal=0x11232a
Ink=0x0b161a
Sun=0xffac37
base=(.059,.42,5.201)
hinge=(.059,.800,4.802)

def rounded(x,y,z,w,h,r,flatplate,steps):
    row=[]
    for k in range(4):
        cx=(w*.5-r)*(1 if k in (0,3) else -1)
        cy=(h*.5-r)*(1 if k in (0,1) else -1)
        for i in range(steps+1):
            a=(k+i/steps)*pi*.5
            u=cx+r*cos(a)
            v=cy+r*sin(a)
            row.append(g.vert((x+u,y,z-v) if flatplate else (x+u,y+v,z)))
    return row

def loft(x,y,z,layers,flatplate=True,steps=3,hollow=False):
    """Successive rounded profiles include convex and recessed front lips."""
    first=last=None
    for t,w,h,r,c,m,k in layers:
        row=rounded(x,y+t if flatplate else y,z if flatplate else z+t,w,h,r,flatplate,steps)
        if first is None:
            first=row
            if not hollow:g.face(row[::-1],c,m,.54)
        else:
            for i in range(len(row)):
                g.face([last[i-1],last[i],row[i],row[i-1]],c,m,k)
        last=row
    if hollow:
        for i in range(len(row)):
            g.face([last[i-1],last[i],first[i],first[i-1]],jet,B,.5)
    else:
        g.face(last,c,m)

def rivet(x,y,z,r=.012):
    pad(x,y,z,r*1.25,.003,jet,B,10)
    pad(x,y+.002,z,r,.004,tin,M,10)
    flat(x,y+.004,z,r*1.42,.25*r,.001,Ink,B,0,.62)

def bead(x0,x1,y,z,r,c,m=M,n=16):
    rod((x0,y,z),(x1,y,z),r,c,m,n)

def cap(x,y,z,w,d,c,m=B):
    # Injection-moulded skirts and a gently recessed top.
    loft(x,y,z,[
        (-.054,w-.003,d-.003,.010,c,m,1),
        (-.049,w,d,.011,c,m,.40),
        (-.038,w,d,.011,c,m,.62),
        (-.007,w-.013,d-.013,.012,c,m,.76),
        (.001,w-.020,d-.020,.010,c,m,1.22),
        (0,w-.032,d-.030,.008,c,m,.89),
    ],steps=1)

# Packed 3 x 5 legends, with dark ink on the alphas and pale ink on modifiers.
font={
    '0':0o75557,'1':0o26227,'2':0o71747,'3':0o71717,'4':0o55711,'5':0o74717,
    '6':0o64757,'7':0o71122,'8':0o75757,'9':0o75713,'A':0o25755,'B':0o65656,
    'C':0o74447,'D':0o65556,'E':0o74647,'F':0o74644,'G':0o74557,'H':0o55755,
    'I':0o72227,'J':0o11152,'K':0o55655,'L':0o44447,'M':0o57755,'N':0o57775,
    'O':0o75557,'P':0o75744,'Q':0o75573,'R':0o75655,'S':0o34716,'T':0o72222,
    'U':0o55557,'V':0o55552,'W':0o55775,'X':0o55255,'Y':0o55222,'Z':0o71247,
    '.':0o00002,',':0o00024,'/':0o11244,'+':0o02720,'-':0o00700,'?':0o71202,
    ':':0o02020,'<':0o24720,'>':0o21720,'^':0o27222,'!':0o22202,'=':0o07070,
}
def legend(x,y,z,text,c=Coal):
    pitch=.0060 if len(text)<2 else .005
    for j,ch in enumerate(text):
        for row in range(5):
            mask=(font[ch] >> ((4-row)*3)) & 7
            if not mask:continue
            left=x+(j-(len(text)-1)*.5)*pitch*4
            for col in range(3):
                if mask & (4>>col):
                    u=left+(col-1)*pitch
                    v=z+(row-2)*pitch
                    g.face([g.vert((u+dx*pitch,y,v+dz*pitch)) for dx,dz in [
                        (-.51,-.51),(-.51,.51),(.51,.51),(.51,-.51)
                    ]],c,B)

begin('DispatchBase')
# Four rubber insulators sit inside the rotary table's raised edge.
for x in [-.645,.645]:
    for z in [-.389,.422]:
        pad(x,-.004,z,.068,.060,Ink,B,12)
        pad(x,.019,z,.082,.018,tin,M,12)

# Main case with a low mid-body seam, fingerscoop and side bumpers.
loft(0,0,.006,[
    (.015,1.563,1.048,.128,Coal,B,1),
    (.033,1.662,1.108,.116,Coal,B,.82),
    (.057,1.738,1.146,.089,Duck,E,.92),
    (.119,1.758,1.156,.084,Duck,E,1),
    (.132,1.741,1.141,.088,Petrol,E,1.18),
    (.135,1.703,1.107,.077,Ink,B,.86),
    (.150,1.703,1.107,.077,Coal,B,.62),
    (.158,1.758,1.158,.085,Edge,E,.72),
    (.180,1.742,1.145,.080,Ivory,E,1),
    (.193,1.709,1.108,.066,Bone,E,1.1),
    (.196,1.679,1.073,.059,Ivory,E,1),
],steps=4)
for side in [-1,1]:
    box(.633*side,.087,.575,.257,.069,.021,blk,B,.015)
    for i in range(5):
        box(side*(.548+i*.042),.086,.587,.021,.043,.007,tin,M,.002,-.31)
    for z in (-.115,.468):
        rivet(side*.817,.196,z,.014)
    # Rolled side guards and small grips.
    for z in [-.37,.266]:
        flat(side*.864,.094,z,.063,.355,.112,Coal,B,.024)
        flat(side*.864,.141,z,.052,.319,.035,gray,E,.016)
        for i in range(6):
            flat(side*.864,.160,z+(i-2.5)*.043,.038,.018,.006,blk,B,0)
box(0,.090,.585,.717,.069,.039,Ink,B,.023)
box(0,.081,.600,.653,.031,.023,steel,M,.012)
for s in [-1,1]:
    box(.371*s,.089,.602,.062,.083,.051,Petrol,E,.021)
    stud(.371*s,.091,.630,.009)

# Keywell. The alpha rows are staggered, with one large space bar and
# the amber confirmation key isolated in its own protected channel.
flat(-.117,.197,.151,1.336,.626,.015,0x806950,E,.040)
flat(-.117,.204,.151,1.314,.606,.015,Ink,B,.037)
flat(.643,.197,.150,.268,.626,.019,Duck,E,.034)
flat(.643,.209,.266,.241,.180,.012,jet,B,.020)
flat(.642,.212,.405,.206,.051,.013,Coal,B,.010)
flat(.641,.220,.405,.173,.018,.004,0,'Soft',.005)
for side in [-1,1]:
    flat(.642+.120*side,.227,.268,.025,.165,.052,0x9e7951,br,.010)
rows=['!1234567890-','QWERTYUIOP+=','ASDFGHJKL:<>','^ZXCVBNM,./?']
poly=[0xc9bfa9,0xcac0a6,0xcdbda0,0xc3b89e,0xbfb8a6]
for j,row in enumerate(rows):
    y=.267-.002*j
    z=-.077+.114*j
    for i,ch in enumerate(row):
        x=-.682+.101*i+[0,.017,.031,.014][j]
        mode=(j==0 and i==0) or (j==3 and i==0) or (i>9 and j in [1,2])
        tint=(ox if ch=='!' else Petrol) if mode else random.choice(poly)
        cap(x,y,z,.093,.100,tint)
        legend(x,y+.001,z,ch,Bone if mode else Coal)
        if ch in 'FJ':flat(x,y+.002,z+.024,.022,.005,.002,Bone,B,0)
for x,w,txt,c in [(-.670,.116,'FN',gray),(-.531,.142,'ALT',Duck),(-.115,.672,'',Edge),(.291,.125,'<',Petrol),(.421,.115,'>',gray)]:
    cap(x,.259,.380,w,.107,c)
    legend(x,.261,.380,txt,Bone)
flat(-.115,.261,.380,.173,.008,.003,0x897a67,B,.003)
# Spare edit buttons and paired luminous annunciators.
for z,txt,c in [(-.018,'DEL',gray),(.086,'TAB',0x40646e)]:
    cap(.641,.261,z,.191,.088,c)
    legend(.641,.263,z,txt,Bone)
for i in range(3):
    flat(.588+i*.053,.211,-.108,.044,.036,.012,jet,B,.005)
    flat(.588+i*.053,.217,-.108,.027,.014,.006,0 if i==0 else gray,'Blue' if i==0 else B,.003)
for i in range(3):
    flat(-.702+.052*i,.197,.494,.032,.041,.003,[ox,peel,gold][i],E,0,-.31)
for i in range(8):
    flat(.587+i*.021,.197,.489,.011,.029,.003,Ink,B,0)

# Clutch housing and hinge pin. All moving lid components clear the deck
# through the complete 100 degree closing rotation.
flat(0,.235,-.368,1.57,.304,.083,Coal,B,.032)
flat(0,.270,-.372,1.532,.269,.032,Petrol,E,.029)
bead(-.816,.815,.380,-.399,.047,steel)
for side in [-1,1]:
    x=side*.767
    box(x,.29,-.390,.113,.192,.208,gray,M,.026)
    flat(x,.235,-.386,.153,.275,.046,blk,B,.031)
    rivet(x,.258,-.291,.013)
    for offset,w,r,c,m in [
        (0,.097,.083,Petrol,E),(-.060,.020,.073,Ink,B),
        (.055,.031,.071,copper,br),(.084,.027,.059,blk,B),
        (.105,.020,.044,tin,M),(.122,.015,.029,gold,br)]:
        xx=x+offset*side
        bead(xx-w*.5,xx+w*.5,.380,-.399,r,c,m)
# A threaded side power jack and braided cable to the rotary platform.
for lo,hi,r,c,m in [(.861,.898,.051,jet,B),(.898,.927,.045,tin,M),(.927,.946,.044,peel,E),(.946,.978,.029,blk,B)]:
    bead(lo,hi,.106,-.060,r,c,m,12)
cord([(.970,.106,-.060),(1.022,.104,-.055),(1.052,.078,.030),
      (1.020,.046,.152),(.912,.039,.294),(.797,.042,.551),(.665,.095,.688)],.018,0x183a40,B)
for y,r,d,c in [(.015,.083,.056,Ink),(.052,.063,.036,Petrol),(.078,.050,.031,tin),(.103,.027,.041,blk)]:
    pad(.665,y,.688,r,d,c,M,12)
end(base)

begin('SendKey')
cap(0,0,0,.209,.141,Sun)
flat(0,-.045,0,.219,.152,.013,0,'Soft',.01)
end((.700,.671,5.470))

begin('DispatchLid')
# The hinge axis is the local X axis of the complete display assembly.
for side in [-1,1]:
    for k in range(4):
        u=side*(.446+.066*k)
        bead(u-.031,u+.031,0,0,.062,Duck if k!=2 else copper,E if k!=2 else br)
    box(.532*side,.038,-.012,.220,.078,.089,Duck,E,.018)
loft(0,.523,0,[
    (-.122,1.606,.929,.114,Petrol,E,1),
    (-.108,1.703,.978,.096,Duck,E,.87),
    (-.085,1.747,1.001,.082,Duck,E,1),
    (-.040,1.756,1.004,.081,Petrol,E,1),
    (-.035,1.728,.989,.077,Coal,B,.63),
    (-.021,1.728,.989,.077,Ink,B,.62),
    (-.019,1.762,1.011,.086,Edge,E,.67),
    (.020,1.746,1.003,.083,Ivory,E,.93),
    (.038,1.712,.980,.072,Bone,E,1.1),
    (.041,1.682,.950,.058,Ivory,E,1),
],False,5)
# Open chrome-lined aperture. The glass itself is the room's text surface.
CX=-.045
loft(CX,.54,0,[
    (.040,1.506,.907,.070,Coal,B,1),
    (.061,1.490,.891,.065,Duck,E,1.05),
    (.090,1.461,.859,.055,Petrol,E,1.04),
    (.099,1.435,.834,.044,0x536666,M,1.05),
    (.099,1.410,.808,.032,Coal,B,.93),
    (.094,1.376,.776,.016,jet,B,.60),
    (.060,1.372,.773,.012,Ink,B,.62),
],False,4,True)
box(CX,.540,.064,1.387,.789,.050,0x061117,B,.014)
# Three fixing screws secure the field-replaceable right speaker strip.
box(.761,.55,.045,.112,.786,.021,0x97876c,E,.027)
box(.761,.55,.058,.099,.761,.013,0x1f3840,B,.026)
for i in range(17):
    y=.409+i*.026
    box(.761,y,.064,.071,.016,.005,jet,B,.005)
    box(.761,y-.004,.068,.060,.005,.004,0x839087,M,0)
disc(.761,.287,.070,.041,.026,blk,B)
disc(.761,.287,.083,.034,.021,tin,M)
disc(.761,.287,.098,.026,.008,Coal,B)
box(.761,.297,.103,.005,.022,.004,Bone,P,0,-.45)
for y in [.357,.883]:stud(.761,y,.066,.009)
for x in (-.812,.812):
    for y in (.099,.961):stud(x,y,.041,.011)
box(-.485,.079,.049,.386,.064,.022,0x152832,E,.012)
for x in (-.666,-.303):stud(x,.079,.060,.005)
# A repaired lower edge, a stamped three-stripe maker's mark, and status lens.
for i,c in enumerate([ox,peel,gold]):
    box(-.246+i*.030,.078,.043,.020,.042,.004,c,E,0,-.25)
for i in range(8):
    box(.425+i*.021,.080,.043,.010,.030,.004,0x6a6b60,B,0)
box(.675,.080,.046,.102,.041,.013,Ink,B,.008)
box(.675,.080,.054,.072,.020,.012,0,'Blue',.005)
for x in [-.65,.65]:
    box(x,.993,.045,.110,.044,.027,Coal,B,.013)
    box(x,.997,.059,.074,.014,.010,gray,M,.005)

# Rear cover and carrying handle are visible with the lid folded.
box(0,.520,-.129,1.468,.752,.033,0x244550,E,.062)
for x in [-.564,.564]:
    for i in range(9):box(x,.300+i*.052,-.149,.172,.022,.014,Ink,B,.004)
for side in [-1,1]:
    box(side*.377,.830,-.154,.112,.110,.048,gray,M,.024)
    rod((side*.377,.830,-.175),(side*.377,.901,-.228),.027,tin,M)
bead(-.390,.390,.901,-.228,.029,steel,M)
bead(-.310,.310,.901,-.228,.038,blk,B)
for x in [-.307,.307]:bead(x-.008,x+.008,.901,-.228,.041,copper,br)
box(0,.488,-.152,.427,.233,.014,0x9c8b67,E,.021)
box(0,.488,-.163,.381,.185,.012,Duck,E,.014)
# Inset paw emblem on the closed lid, with its toes toward the hinge.
for j,row in enumerate([' 11 11 ',' 11 11 ','1     1','1  1  1','  111  ',' 11111 ',' 11 11 ']):
    for i,ch in enumerate(row):
        if ch=='1':box((i-3)*.022,.488+(j-3)*.022,-.172,.023,.023,.007,Bone,P,0)
lid=end(hinge)
lid.rotation_euler.x=-pi/18
lid['hingeOpenDegrees']=-10
lid['hingeFoldedDegrees']=90
lid['glassCenter']=[-.045,.540,.094]
lid['glassSize']=[1.36,.76]

bpy.context.preferences.filepaths.save_version=0
bpy.context.scene['Artlab']='Relay House / Dispatch'
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        rg=area.spaces.active.region_3d
        rg.view_distance=2.8
        rg.view_location=(.059,-5.22,1.045)
        rg.view_rotation=V((.256,1,-.369)).to_track_quat('-Z','Y')
        area.spaces.active.shading.color_type='VERTEX'
bpy.ops.wm.save_as_mainfile(filepath=str(D/'Dispatch.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(D/'Dispatch.glb'),export_format='GLB',export_yup=True,export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='MATERIAL')
