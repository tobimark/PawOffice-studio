"""Greenhouse keeper and astronomical clock. Blender 5.2, Y-up game dimensions."""
from pathlib import Path
f=Path(__file__).with_name('foundry.py')
exec(compile(f.read_text(encoding='utf8'),str(f),'exec'))
alloy('Greenhouse',.22,.14)
alloy('Obsidian',.28,.24)
alloy('Gilt',.49,.31)
alloy('Flora',.04,.69)
alloy('MilkGlass',.04,.38)
alloy('Spray',.12,.23,0x46c7dd,.72)
alloy('IrisLight',.12,.32,0x78ebc6,1.52)
alloy('Blush',.05,.37,0xff6136,.83)
alloy('Starlight',.12,.29,0xffc560,2.17)
F='Flora';G='Gilt';I='MilkGlass';L='Starlight';O='Obsidian'
pale=0xffe8b2;sun=0xf5ac42;leaf=0x609144;lime=0xafcf51;pine=0x174e47
crock=0xc75838;sage=0x5caa8a;tea=0x2b7768;ink=0x101f2d;shell=0xf3cd84
navy=0x202a4d;dusk=0x304677;indigo=0x426294;lagoon=0x15888c;moon=0xe5cc9e
smooth=[]
def part(pos=(0,0,0),parent=None):
    o=end(pos);o.parent=parent
    for a,b in smooth:
        for i in range(a,b):o.data.polygons[i].use_smooth=True
    smooth.clear()
    return o

def loft(x,y,z,rows,c,m=E,n=24,angle=0):
    # radius across and in depth, height, optional offsets in the tilted frame
    prev=None
    for w,d,h,*shift in rows:
        row=[]
        for j in range(n):
            a=j*2*pi/n
            X=w*cos(a)+(shift[0] if shift else 0)
            Z=-d*sin(a)+(shift[1] if len(shift)>1 else 0)
            row.append(g.vert((x+X*cos(angle)-h*sin(angle),y+h*cos(angle)+X*sin(angle),z+Z)))
        if prev is None:
            g.face(row[::-1],c,m);start=len(g.f)
        else:
            for i in range(n):g.face((prev[i-1],prev[i],row[i],row[i-1]),c,m)
        prev=row
    smooth.append((start,len(g.f)))
    g.face(prev,c,m)

def oval(x,y,z,w,h,d,c,m=E,n=20,a=0):
    loft(x,y,z,[(w*max(.008,cos(v*pi/12)),d*max(.008,cos(v*pi/12)),h*sin(v*pi/12)) for v in range(-6,7)],c,m,n,a)

def limb(a,b,r,c,m=E):
    rod(a,b,r,c,m,16)
    for k in (.16,.82):
        p=lambda u:tuple(V(a).lerp(V(b),u))
        rod(p(k-.06),p(k+.06),r*1.09,sun,G,16)

def sprig(x,y,z,h,a,c):
    loft(x,y,z,[(.008,.008,0),(.186*h,.084*h,.23*h),(.29*h,.091*h,.55*h),(.24*h,.067*h,.79*h),(.012,.012,h)],c,F,14,a)
    rod((x,y,z),(x-.87*h*sin(a),y+.87*h*cos(a),z+.08*h),.009,0xd0dd76,F)

def star(x,y,z,r,m=L):
    for a,w in [(0,.28),(pi/2,.18)]:
        box(x,y,z,2*r*w,r*1.52,.02,0,m,.003,a)
    box(x,y,z+.002,r*.73,r*.73,.019,0,m,.003,.785)

def bud():
    # Galoshes fixed to the floor, telescoping knee stems inside the apron.
    begin('Pattens')
    for s in [-1,1]:
        x=s*.24
        loft(x,0,.04,[(.183,.285,0),(.204,.3,.044),(.203,.286,.09)],ink,B,28)
        loft(x,0,.04,[(.199,.287,.085),(.206,.292,.139),(.188,.263,.201),(.157,.18,.25,0,-.058),(.151,.163,.32,0,-.06)],crock)
        pad(x,.29,-.022,.166,.045,sun,G)
        pad(x,.326,-.022,.137,.03,ink,B)
        pad(x,.45,-.022,.104,.28,steel,M)
        pad(x,.39,-.022,.118,.047,gray,M)
        for j in [-1,0,1]:box(x+j*.062,.143,.331-.014*abs(j),.033,.033,.01,pale,I,.002,.785)
    part()
    begin('Apron')
    loft(0,0,0,[(.31,.26,-.31),(.378,.34,-.253),(.439,.385,.033),(.425,.36,.131),(.304,.282,.252)],tea,E,40)
    pad(0,-.245,0,.36,.049,sun,G)
    pad(0,.212,0,.344,.09,crock,E)
    pad(0,.286,0,.272,.12,gray,B)
    for s in [-1,1]:
        rod((.223*s,.188,.222),(.18*s,.008,.348),.042,0xae673d,B)
        disc(.184*s,.019,.375,.036,.037,sun,G)
        disc(.184*s,.019,.4,.013,.015,steel,M,6)
        oval(.422*s,.068,0,.103,.115,.116,ink,B)
    box(0,-.059,.349,.345,.21,.077,shell,I,.071)
    box(0,-.076,.392,.251,.096,.016,ink,B,.032)
    for i in range(4):box((i-1.5)*.055,-.076,.407,.034,.052,.012,0,'Green' if i<3 else 'Soft',.004)
    for s in [-1,1]:
        x=s*.19
        pad(x,-.002,-.331,.119,.43,0x9bd6b6,I,18)
        for y in (-.164,.16):pad(x,y,-.331,.139,.06,copper,G)
        cord([(x,.21,-.33),(x,.314,-.378),(x*.84,.34,-.204)],.026,dark,B)
    body=part((0,.797,0))
    begin('Pot')
    loft(0,0,-.03,[(.325,.31,-.351),(.463,.417,-.31),(.552,.495,-.168),(.584,.519,.202),(.539,.493,.278)],sage,E,48)
    # Glazed face inset under the projecting brim.
    for z,w,h,d,c,m in [(.29,1.015,.502,.321,pine,B),(.327,.966,.493,.323,pale,I),(.362,.916,.443,.303,ink,O)]:
        box(0,-.018,z,w,h,d,c,m,.215)
    for s in [-1,1]:
        for x,r,c,m in [(.52,.174,tea,E),(.597,.145,sun,G),(.623,.102,crock,E),(.652,.051,steel,M)]:
            rod((s*(x-.047),-.014,0),(s*(x+.033),-.014,0),r,c,m,24)
        for j in range(3):box(s*(.275+j*.029),-.096,.515,.017,.036,.012,0,'Blush',.001,-.38)
    cord([(-.066,-.074,.516),(0,-.11,.52),(.065,-.074,.516)],.013,0,'IrisLight')
    for j in range(3):box(0,-.107+j*.067,-.538,.31,.032,.038,pine,B,.01)
    pad(0,.263,-.03,.615,.093,crock,E,56)
    pad(0,.225,-.03,.6,.019,sun,G,56)
    pad(0,.313,-.03,.544,.029,shell,I,56)
    pad(0,.338,-.03,.467,.052,0x543c34,B,48)
    ring(0,.369,-.03,.474,.029,.025,sun,G,48,True)
    for i in range(16):
        a=i*pi/8
        oval(.581*cos(a),.289,-.03+.581*sin(a),.022,.022,.022,pale,I,8)
    for i in range(18):
        a=i*pi/9
        oval(.337*cos(a),.373,-.03+.339*sin(a),.064,.029,.052,[tea,leaf,lime][i%3],F,9)
    head=part((0,.658,0),body)
    for s,tag in [(-1,'L'),(1,'R')]:
        begin('Bean'+tag)
        oval(0,0,0,.045,.081,.017,0,'IrisLight')
        oval(-.016,.043,.014,.013,.015,.007,0,'Tubelight',10)
        part((.189*s,.004,.518),head)
    begin('Cloche')
    loft(0,.37,-.03,[(.459,.459,0),(.456,.455,.266),(.41,.41,.43),(.326,.326,.559),(.213,.213,.641),(.119,.119,.671),(.02,.02,.686)],0xbfffdc,'Greenhouse',48)
    part(parent=head)
    begin('Stopper')
    pad(0,1.046,-.03,.112,.051,sun,G)
    pad(0,1.081,-.03,.071,.042,copper,G)
    ring(0,1.153,-.03,.089,.029,.033,sun,G,24)
    part(parent=head)
    begin('Shoot')
    cord([(0,0,0),(-.075,.161,0),(-.023,.33,0),(.102,.423,0),(.155,.377,.018)],.017,leaf,F)
    sprig(-.06,.147,0,.326,1.067,leaf)
    sprig(-.043,.255,-.01,.283,.587,lime)
    sprig(-.03,.296,-.083,.298,-1.265,leaf)
    sprig(.09,.409,.014,.163,-1.33,lime)
    shoot=part((0,.361,-.03),head)
    begin('Berry')
    loft(0,0,0,[(.02,.026,-.247),(.085,.086,-.191),(.137,.123,-.103),(.13,.12,-.041),(.078,.065,0)],0xe64132,F)
    for i in range(4):
        for j in range(9):
            a=(j+i*.5)*2*pi/9;r=[.129,.138,.118,.084][i]
            oval(r*cos(a),-.056-i*.045,r*.917*sin(a),.009,.013,.009,pale,I,7)
    for i in range(5):
        a=i*2*pi/5
        oval(.064*cos(a),-.009,.065*sin(a),.056,.026,.051,leaf,F,11)
    part((.158,.386,.013),shoot)
    for s,tag in [(-1,'Pour'),(1,'Wave')]:
        begin(tag)
        limb((0,0,0),(s*.157,-.174,.09),.068,steel,M)
        oval(.168*s,-.189,.09,.099,.095,.098,tea)
        disc(.167*s,-.189,.176,.059,.039,sun,G,12)
        limb((.173*s,-.179,.103),(s*.218,-.292,.247),.075,crock)
        oval(.215*s,-.302,.234,.135,.127,.12,shell,I)
        if s==1:
            for j in range(3):oval(.2+.06*j,-.367,.267+j*.018,.04,.096,.048,sun,E,12,.12*j)
            oval(.13,-.315,.303,.05,.072,.051,sun)
        else:
            g.tube([(-.209,-.29,.237),(-.316,-.283,.298),(-.503,-.185,.351),(-.61,-.164,.369)], [.093,.105,.057,.093],tea,E,20)
            oval(-.604,-.165,.368,.099,.092,.093,tea)
            rod((-.611,-.166,.368),(-.666,-.216,.377),.098,sun,G,22)
            rod((-.666,-.216,.377),(-.673,-.224,.378),.078,ink,B,18)
        part((s*.442,.064,0),body)
    begin('Planter')
    loft(0,0,0,[(.176,.176,.003),(.183,.183,.057),(.223,.223,.228)],crock,E)
    pad(0,.225,0,.243,.067,0xd87846,E)
    pad(0,.244,0,.201,.051,0x51322a,B)
    ring(0,.092,0,.203,.021,.018,pale,I,32,True)
    bin=part((-1.022,0,.43))
    begin('Seedling')
    cord([(0,0,0),(.022,.111,0),(.035,.22,0)],.017,leaf,F)
    sprig(.016,.092,0,.203,1.01,leaf)
    sprig(.016,.129,0,.207,-.86,lime)
    sprig(.028,.151,-.016,.216,.27,leaf)
    part((0,.262,0),bin)
    for j in range(11):
        begin('Drop'+str(j))
        oval(0,0,0,.022,.038,.022,0,'Spray',9)
        droplet=part((-1.08,.39+j*.032,.455))
        droplet.hide_set(True)
    save('Bud')

def feather(x,y,z,h,w,a,c,tip=True):
    loft(x,y,z,[(.009,.012,-h),(.54*w,.032,-h*.88),(.91*w,.049,-h*.57),(w,.054,-h*.24),(.81*w,.043,-.03),(.021,.014,.027)],c,E,14,a)
    def spot(t,d=0):return (x+h*t*sin(a),y-h*t*cos(a),z+d)
    rod(spot(.13,.052),spot(.82,.041),.007,shell,G,7)
    if tip:
        box(*spot(.785,.044),.46*w,.116*h,.011,sun,G,.009,a+.785)

def owl():
    begin('Astrolabe')
    loft(0,0,0,[(.621,.621,0),(.643,.643,.05),(.633,.633,.09),(.564,.564,.14),(.518,.518,.242),(.536,.536,.267)],navy,E,48)
    for y,r in [(.061,.652),(.146,.574),(.262,.583),(.311,.551)]:
        pad(0,y,0,r,.029,shell,G,56)
    pad(0,.287,0,.542,.046,ink,B,52)
    pad(0,.193,0,.556,.046,0x194850,E,48)
    for j in range(36):
        a=2*pi*j/36
        pad(.559*cos(a),.194,.559*sin(a),.012,.045 if j%3 else .076,sun,G,8)
    # Two struts and rollers carry the rotating sky ring behind the tail.
    for s in [-1,1]:
        x=s*.241
        limb((x,.211,-.445),(x,.519,-.757),.053,navy)
        rod((x,.511,-.757),(x,.604,-.757),.047,copper,G)
        disc(x,.609,-.757,.066,.095,ink,B,24)
        disc(x,.609,-.811,.049,.026,shell,G,16)
        disc(x,.609,-.83,.023,.028,copper,G,6)
    part()
    begin('Perch')
    for s in [-1,1]:
        x=.238*s
        limb((x,.346,0),(x,.633,0),.087,dark)
        for i in [-1,0,1]:
            xx=x+.082*i
            cord([(x+.03*i,.406,-.017),(xx,.406,.111),(xx,.371,.221),(xx,.321,.235)],.032,sun,G)
        pad(x,.46,0,.125,.079,copper,G)
    # enamel breast and chevron-edged coverts
    loft(0,0,-.033,[(.26,.24,.51),(.423,.383,.62),(.528,.448,.932),(.516,.46,1.17),(.451,.378,1.436),(.328,.282,1.53)],dusk,E,44)
    for j in range(3):
        for s in range(-2,3):
            x=.156*s
            y=.85+j*.159+.026*abs(s)
            z=.406-.099*(s*.5)**2-.054*(j-1)**2
            feather(x,y,z,.244,.1,.092*s,moon if j!=1 else shell,False)
    for s in [-1,0,1]:
        feather(s*.145,.996,-.419,.596,.135,s*.225,indigo)
    ring(0,1.136,.45,.218,.033,.129,copper,G,32)
    disc(0,1.136,.505,.192,.046,navy,O,32)
    for j in range(12):
        a=pi*j/6
        box(.154*sin(a),1.136+.154*cos(a),.532,.012,.048 if j%3==0 else .024,.019,shell,G,.002,-a)
    pad(0,1.433,0,.464,.103,ink,B,40)
    pad(0,1.434,0,.484,.042,sun,G,44)
    perch=part()
    begin('Hour')
    box(0,.047,0,.02,.124,.019,0,L)
    box(0,.125,0,.04,.04,.018,0,L,.002,.785)
    disc(0,0,.016,.039,.038,sun,G)
    part((0,1.136,.551),perch)
    begin('Mask')
    loft(0,0,-.066,[(.344,.266,-.386),(.5,.397,-.326),(.589,.453,-.193),(.606,.458,.08),(.526,.402,.251),(.333,.309,.354),(.154,.166,.381)],navy,E,42)
    for s in [-1,1]:
        x=.277*s
        oval(x,-.02,.193,.339,.341,.211,moon,I,26)
        disc(x,0,.337,.281,.144,copper,G,36)
        disc(x,0,.408,.256,.065,ink,B,40)
        ring(x,0,.445,.253,.027,.041,shell,G,44)
        ring(x,0,.468,.222,.012,.021,0,L,44)
        oval(x,0,.451,.21,.21,.059,0x101e36,O,30)
        for j in range(8):
            a=j*pi/4
            disc(x+.266*sin(a),.266*cos(a),.412,.013,.019,sun,G,8)
        # A gilded brow tapers into an angular ear tuft.
        cord([(.024*s,.162,.404),(.245*s,.286,.334),(.471*s,.29,.205),(.655*s,.429,.139)],.037,sun,G)
        for j in range(3):
            feather(.6*s,.15-.069*j,.093,.199,.067,.46*s,indigo if j%2==0 else lagoon)
    for j in range(3):
        feather((j-1)*.17,.122,-.493,.274,.132,(j-1)*.34,indigo)
    disc(0,.121,-.506,.119,.045,shell,G,10)
    disc(0,.121,-.538,.084,.034,lagoon,E,10)
    for y,r in [(.19,.061),(.109,.041),(.052,.024)]:
        box(0,y,.415,r,r,.026,0,L,.004,.785)
    loft(0,-.097,.435,[(.006,.011,-.169,0,.087),(.061,.071,-.093,0,.071),(.092,.091,-.021,0,.036),(.032,.038,.028)],sun,G,10)
    head=part((0,1.829,0),perch)
    for s,tag in [(-1,'L'),(1,'R')]:
        begin('Eye'+tag)
        oval(0,0,0,.137,.145,.024,lagoon,I)
        ring(0,0,.022,.114,.017,.016,0,'IrisLight',28)
        oval(0,0,.023,.089,.099,.017,jet,O)
        oval(-.037,.045,.041,.034,.034,.008,0,'Tubelight',12)
        disc(.033,-.027,.046,.011,.008,0,L,9)
        part((.277*s,0,.507),head)
        begin('Tuft'+tag)
        loft(0,0,0,[(.13,.091,-.041),(.119,.088,.114),(.057,.044,.201),(.008,.007,.311)],dusk,E,11,-.579*s)
        loft(0,0,.066,[(.07,.022,.006),(.057,.031,.088),(.005,.009,.211)],lagoon,E,10,-.579*s)
        part((s*.446,.195,.079),head)
        begin('Mantle'+tag)
        for j in range(3):
            feather(.058*s,.024-j*.104,.02+j*.018,.57-j*.107,.152,.34*s,lagoon if j==1 else indigo)
        disc(.043*s,0,.118,.153,.217,navy,E,24)
        ring(.043*s,0,.234,.118,.036,.032,sun,G,24)
        star(.043*s,0,.248,.071)
        wing=part((s*.461,1.324,.044),perch)
        for j in range(6):
            begin('Pinion'+tag+str(j))
            feather(0,0,0,.908-.043*j,.107,0,[navy,dusk,indigo,lagoon,dusk,navy][j])
            feather(0,0,.059,.549-.026*j,.113,0,indigo if j%2 else dusk,False)
            part(((.093-j*.012)*s,-.115,.002-j*.063),wing)
    # Brass armillary with counterbalanced planet, suspended behind the head.
    begin('Arc')
    ring(0,0,0,.972,.036,.044,sun,G,80)
    ring(0,0,0,.904,.012,.022,0x77b2a6,G,80)
    for j in range(48):
        a=j*pi/24
        c=0 if j%6==0 else shell
        box(.936*sin(a),.936*cos(a),0,.019,.098 if j%6==0 else .048,.045,c,L if j%6==0 else G,.003,-a)
    for s in [-1,1]:
        disc(.935*s,0,.032,.073,.091,copper,G)
        disc(.935*s,0,.082,.044,.021,sun,G)
    part((0,1.616,-.757),perch)
    begin('Planet')
    oval(0,.974,.079,.087,.087,.087,0,L)
    ring(0,.974,.072,.132,.018,.033,shell,G,32)
    oval(0,-.961,.027,.057,.057,.057,0,'IrisLight')
    part((0,1.616,-.689),perch)
    save('Orrery')

bud()
for obj in list(bpy.context.scene.objects):
    bpy.data.objects.remove(obj,do_unlink=True)
owl()
