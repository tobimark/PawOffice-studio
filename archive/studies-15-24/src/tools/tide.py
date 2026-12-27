"""Three articulated tidepool prototypes for the offline atlas.
Run with Blender in background mode. All dimensions use game coordinates.
"""
from pathlib import Path
foundry=Path(__file__).with_name('foundry.py')
exec(compile(foundry.read_text(encoding='utf8'),str(foundry),'exec'))
tau=2*pi
pairs=[(-1,'L'),(1,'R')]
gild=0xe7a14b
pearl=0xfde9c2
scarlet=0xd33924
wine=0x852326
ink=0x101823
denim=0x20436b
azure=0x317da4
celadon=0x6cd9c4
viridian=0x317466
ochre=0xe97535
alloy('SeaGlass',.32,.18)
alloy('Lunar',0,.22,0x6bdef6,1.75)
alloy('Nimbus',0,.3,0xffae47,2.2)
alloy('Silk',.24,.43)
smooth=[]

def attach(pos=(0,0,0),parent=None):
    o=end(pos)
    o.parent=parent
    for i,j in smooth:
        for p in range(i,j):o.data.polygons[p].use_smooth=True
    smooth.clear()
    return o

def export(name):
    bpy.context.preferences.filepaths.save_version=0
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.shading.color_type='VERTEX'
            view.overlay.show_overlays=False
            view.region_3d.view_location=(0,0,1.23)
            view.region_3d.view_distance=4.1
            view.region_3d.view_rotation=V((-.75,1,-.29)).to_track_quat('-Z','Y')
    bpy.ops.wm.save_as_mainfile(filepath=str(D/(name+'.blend')),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(D/(name+'.glb')),export_format='GLB',export_yup=True,
        export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='MATERIAL')
    for obj in list(bpy.data.objects):bpy.data.objects.remove(obj,do_unlink=True)

def sections(rows,paint,mat=E,n=24,flip=1,cap=True):
    """Closed rings progressing along the local normal. Paint may vary per cell."""
    for i,point in enumerate(rows):
        row=[g.vert(point(tau*j/n)) for j in range(n)]
        if i==0:
            col=paint(0,0) if callable(paint) else paint
            if cap:g.face(row[::-flip],col,mat)
            start=len(g.f)
        else:
            for j in range(n):
                col=paint(i,j) if callable(paint) else paint
                g.face([prev[j-1],prev[j],row[j],row[j-1]][::flip],col,mat)
        prev=row
    smooth.append((start,len(g.f)))
    if cap:g.face(row[::flip],col,mat)

def hull(rows,c,m=E,n=36):
    sections([lambda a,z=z,w=w,h=h,y=y:(w*cos(a),y+h*sin(a),z) for z,w,h,y in rows],c,m,n)

def oval(x,y,z,w,h,d,c,m=M,n=14):
    sections([lambda a,b=i*pi/n:(x+w*cos(a)*cos(b),y+h*sin(a)*cos(b),z+d*sin(b))
              for i in range(1-n//2,n//2)],c,m,n)

def ball(x,y,z,r,c,m=M,n=12):oval(x,y,z,r,r,r,c,m,n)

def pivot(x,y,z,s,r,c):
    for u,w,d,col,m in [(0,1,.94,ink,B),(.45,.82,.23,c,E),(.62,.5,.18,gild,br),(.737,.24,.08,gray,M)]:
        rod((x+s*r*(u-d/2),y,z),(x+s*r*(u+d/2),y,z),r*w,col,m,16)

def plume(rows,c,axis='x',edge=pearl):
    # Each row is depth, centre, width, height, thickness. Layer coloured
    # borders and pinstripes on both sides of a tapered flexible vane.
    def sample(t,a):
        z,x,w,y,h=t
        return (x+w*cos(a),y+h*sin(a),z) if axis=='x' else (x+h*cos(a),y+w*sin(a),z)
    def color(i,j):
        if i==1:return edge
        if j%10 in (0,1):return girdle
        if j%10 in (2,9):return edge
        return c
    girdle=gild if c!=pearl else scarlet
    sections([lambda a,r=t:sample(r,a) for t in rows],color,'Silk',20)

def koi():
    begin('KoiBody')
    hull([(-.44,.255,.312,.018),(-.305,.314,.41,.016),(-.09,.39,.493,.013),
          (.14,.436,.557,.016),(.33,.45,.572,.019),(.557,.431,.531,.019),
          (.71,.398,.482,.004)],pearl,P)
    # Overlapping enamel scales. Their rounded ends follow the trunk taper.
    def tile(t,a,r):
        d=(.222-.195*cos(t))*(1-r)-.028
        b=a+sin(t)*.252*(1-r)
        w=.452-.357*(z+d-.35)**2+.013+.018*r
        return (w*cos(b),.017+(w*1.26+.007)*sin(b),z+d)
    for i,z in enumerate([-.43,-.225,-.02,.185]):
        for j in range(13):
            a=(j-.5*(i%2))*tau/13
            k=sin(a)+.35*sin(2*a+3.4*i)
            c=scarlet if k>.39 else (0xf29443 if k>.2 else (pearl if (i+j)%4 else 0xe3c58e))
            for r in [0,.085,.38,.76,.982]:
                row=[g.vert(tile(tau*h/14,a,r)) for h in range(14)]
                if r:
                    for h in range(14):g.face((prev[h-1],prev[h],row[h],row[h-1]),gild if r==.085 else c,br if r==.085 else E)
                prev=row
    hull([(.465,.455,.558,.02),(.515,.457,.557,.018),(.563,.442,.54,.018)],ink,B)
    hull([(.513,.457,.563,.02),(.544,.457,.557,.018),(.566,.449,.549,.018)],gild,br)
    # Porcelain cheeks, vermilion crown, gill vents and the brass mouth.
    hull([(.55,.444,.544,.019),(.712,.441,.503,.019),(.895,.416,.447,.01),
          (1.066,.352,.373,-.013),(1.193,.259,.26,-.055),(1.25,.191,.158,-.09),
          (1.275,.112,.097,-.103)],lambda i,j:scarlet if sin((j-.5)*tau/36) > [.3,.26,.46,.58,.65,.83,.96][i] else pearl,P)
    oval(0,.456,.792,.203,.066,.18,scarlet,E,24)
    pad(0,.517,.792,.093,.032,gild,br)
    pad(0,.535,.792,.069,.016,0,'Soft')
    disc(0,-.11,1.258,.118,.055,ink,B,32)
    ring(0,-.11,1.286,.118,.022,.039,gild,br,32)
    for s,k in pairs:
        for j in range(3):
            cord([(s*(.417-.009*j),.192,.622+.054*j),(s*(.444-.004*j),.068,.645+.054*j),
                  (s*(.434-.007*j),-.089,.642+.054*j),(s*(.407-.009*j),-.18,.619+.054*j)],.016,wine,E)
        g.b=V((s*.335,.044,1.004));g.yaw=s*.94
        disc(0,0,0,.186,.108,wine,E,32)
        disc(0,0,.05,.168,.057,gild,br,32)
        oval(0,0,.068,.151,.151,.088,ink,'SeaGlass',24)
        ring(0,0,.121,.128,.011,.018,copper,br,32)
        for a in range(5):
            disc(.153*cos(1.257*a),.153*sin(1.257*a),.082,.009,.009,pearl,P,8)
        g.b=V((0,0,0));g.yaw=0
        pivot(s*.389,-.18,.461,s,.139,scarlet)
        oval(.12*s,-.085,1.257,.055,.045,.036,gild,br)
    # Two enamel ridges trace the dorsal fin.
    plume([(-.531,0,.024,.832,.012),(-.41,0,.138,.723,.024),
           (-.207,0,.251,.618,.038),(.04,0,.217,.648,.048),(.313,0,.113,.599,.036),(.41,0,.044,.572,.02)],scarlet,'y')
    body=attach((0,1.34,.084))
    for s,k in pairs:
        begin('KoiEye'+k)
        oval(0,0,0,.079,.087,.021,0,'Nimbus',18)
        oval(.009*s,-.004,.011,.044,.054,.016,ink,'SeaGlass')
        ball(-.018,.031,.029,.019,0,'Tubelight')
        o=attach((s*.457,.047,1.092),body)
        o.rotation_euler.z=.94*s
        begin('KoiFin'+k)
        plume([(-.762,s*.491,.016,-.286,.012),(-.627,s*.448,.102,-.262,.027),
               (-.387,s*.341,.18,-.196,.042),(-.189,s*.229,.183,-.121,.036),
               (-.053,s*.135,.119,-.048,.029),(.046,0,.059,0,.022)],scarlet)
        attach((s*.485,-.18,.461),body)
        begin('KoiWhisker'+k)
        pts=[(t,t*t) for t in [i/18 for i in range(19)]]
        g.tube([(s*.653*t,-.226*sin(pi*t)+.033*u,.213*sin(pi*t)-.456*u) for t,u in pts],
               [.018-.008*t for t,u in pts],gild,br,9)
        ball(.653*s,.033,-.456,.036,0,'Soft')
        attach((s*.12,-.085,1.257),body)

    tail=body
    for i,(start,r,r2) in enumerate([(-.329,.34,.242),(-.281,.241,.154),(-.254,.167,.091)]):
        begin('KoiLink'+str(i))
        hull([(-.327,r2*.78,r2*.98,0),(-.255,r2,r2*1.17,0),(-.189,r2*1.16,r2*1.35,0),
              (-.075,r*.982,r*1.232,0),(-.024,r,r*1.242,0),(.024,r*.974,r*1.22,0),
              (.134,r*.83,r*1.06,0)],lambda j,k:[ink,ink,pearl,scarlet if i!=1 else pearl,gild,ink,wine][j])
        for s,k in pairs:
            pivot(.903*s*r,0,-.082,s,.207*r,copper)
        tail=attach((0,.019 if not i else 0,start),tail)
    for s,k in pairs:
        begin('KoiFan'+k)
        plume([(-.81,0,.026,.717*s,.014),(-.699,0,.122,.578*s,.023),(-.539,0,.214,.402*s,.038),
               (-.362,0,.221,.24*s,.054),(-.172,0,.135,.111*s,.066),(.043,0,.067,0,.061)],scarlet,'y')
        plume([(-.716,.006*s,.011,.267*s,.008),(-.591,.006*s,.083,.214*s,.017),
               (-.432,.012*s,.119,.15*s,.031),(-.29,.012*s,.07,.095*s,.032),
               (-.12,.006*s,.034,.039*s,.022)],pearl,'y')
        attach((0,.033*s,-.254),tail)
    export('Koi')

def manta():
    begin('MantaBody')
    hull([(-.97,.096,.075,-.032),(-.813,.196,.164,-.022),(-.614,.393,.241,0),
          (-.311,.542,.308,.016),(.11,.626,.369,.048),(.467,.587,.362,.048),
          (.694,.51,.31,.021),(.847,.391,.207,.014),(.933,.267,.116,.019),(.958,.126,.061,.007)],
         lambda i,j:celadon if sin((j-.5)*tau/36)<-.33 else denim)
    # A four-point astrolabe inlaid in the arched roof.
    pad(0,.387,.207,.237,.061,ink,B)
    ring(0,.424,.207,.219,.025,.026,gild,br,32,True)
    for j in range(8):
        a=pi*j/4
        r=.181 if j%2==0 else .102
        tri=[g.vert((x*cos(a)-z*sin(a),.426,.207+x*sin(a)+z*cos(a)))
             for x,z in [(0,-.042),(0,.042),(r,0)]]
        g.face(tri,0,'Lunar' if j%2==0 else 'Soft')
        pad(.208*cos(a),.445,.207+.208*sin(a),.011,.016,pearl,P,8)
    pad(0,.428,.207,.058,.018,gild,br)
    ball(0,.435,.207,.037,0,'Soft')
    oval(0,.023,.77,.484,.248,.247,0x0c2137,'SeaGlass',28)
    cord([(-.38,-.104,.882),(-.222,-.184,.902),(0,-.217,.899),
          (.222,-.184,.902),(.38,-.104,.882)],.016,gild,br)
    cord([(-.063,-.038,1.01),(0,-.069,1.012),(.063,-.038,1.01)],.012,0,'Lunar')
    for s,k in pairs:
        for j in range(4):
            cord([(s*.474,-.14,.285-.114*j),(s*.324,-.268,.201-.112*j),
                  (s*.184,-.297,.161-.117*j)],.018,denim,B)
        # Swept dorsal rudders and telescopic wing hinges.
        plume([(-.887,.118*s,.018,.451,.009),(-.791,.122*s,.084,.366,.019),
               (-.598,.156*s,.174,.224,.027),(-.39,.165*s,.116,.219,.024),
               (-.24,.165*s,.051,.28,.009)],denim,'y',celadon)
        rod((s*.517,.024,-.52),(s*.517,.024,.587),.106,gray,M)
        for z in [-.506,-.354,.071,.322,.565]:disc(s*.517,.024,z,.114,.046,gild,br)
        ball(s*.389,.09,.875,.033,0,'Soft')
    body=attach((0,1.362,.182))
    for s,k in pairs:
        begin('MantaEye'+k)
        oval(0,0,0,.064,.104,.041,0,'Coolant',20)
        oval(.026*s,.041,.02,.022,.026,.022,0,'Tubelight')
        o=attach((s*.204,.053,.982),body)
        o.rotation_euler.z=s*.263
        begin('MantaHorn'+k)
        path=[(0,0,0),(.042*s,-.047,.183),(.104*s,-.081,.33),(.137*s,-.073,.458),
              (.144*s,-.031,.55),(.121*s,.027,.612),(.088*s,.109,.617)]
        g.tube(path,[.153,.149,.13,.091,.072,.052,.017],azure,E,18)
        cord([(x+s*.026,y-.016,z+.032) for x,y,z in path[2:]],.022,gild,br)
        ball(*path[-1],.038,0,'Lunar')
        attach((s*.403,-.084,.646),body)

        def wing(samples,outer):
            # Interpolate painted navigation marks on the actual upper airfoil.
            def at(x,t):
                for a,b in zip(samples,samples[1:]):
                    if x<=b[0]:break
                u=(x-a[0])/(b[0]-a[0])
                z,w,h,y=[a[i]+(b[i]-a[i])*u for i in range(1,5)]
                return (s*x,y+h*sqrt(1-t*t)+.007,z+w*t)
            def colour(i,j):
                if i==1 and not outer:return gild
                if i>=len(samples)-2 and outer:return (azure if i==len(samples)-2 else gild)
                if j in (5,6):return celadon
                if j in (7,8):return azure
                if j in (15,16):return gild
                return denim if j<=5 or j>=17 else 0x24546f
            sections([lambda a,x=x,z=z,w=w,h=h,y=y:(s*x,y+h*cos(a),z+w*sin(a))
                      for x,z,w,h,y in samples],colour,E,20,s)
            for t in [.89,-.906]:
                g.tube([at(r[0],t) for r in samples],.012,0,'Lunar',8)
            route=[(.071,.36),(.243,.21),(.325,-.243),(.57,.213)]
            pts=[at(x,t) for x,t in route]
            for a,b in zip(pts,pts[1:]):rod(a,b,.008,pearl,P)
            for j,p in enumerate(pts):
                ball(*p,.019+.01*(j==2),0,'Tubelight' if j==2 else 'Lunar',10)
            for x,t in [(.16,-.54),(.36,.61),(.52,-.28)]:ball(*at(x,t),.011,0,'Lunar',8)
        begin('MantaWing'+k)
        wing([(-.05,-.007,.619,.103,0),(.022,-.007,.608,.11,0),(.214,-.033,.537,.104,.02),
              (.427,-.063,.416,.088,.033),(.629,-.113,.305,.066,.042),(.69,-.114,.286,.045,.041)],False)
        disc(s*.683,.045,-.115,.06,.587,ink,B)
        for z in [-.379,-.121,.136]:disc(s*.683,.045,z,.064,.073,gild,br)
        inner=attach((s*.517,.024,0),body)
        begin('MantaTip'+k)
        wing([(0,-.114,.274,.046,0),(.11,-.138,.255,.06,.016),(.27,-.204,.209,.045,.039),
              (.472,-.306,.177,.031,.115),(.62,-.46,.103,.025,.237),
              (.699,-.592,.059,.017,.32),(.764,-.724,.011,.011,.437)],True)
        ball(.764*s,.437,-.724,.037,0,'Coolant')
        attach((s*.683,.045,0),inner)

    parent=body
    for i in range(5):
        begin('MantaLink'+str(i))
        r=.085-.011*i
        disc(0,0,-.106,r,.223,denim,E)
        disc(0,0,-.157,r+.004,.029,gild,br)
        ball(0,0,0,r+.012,azure,E)
        if i==4:
            plume([(-.487,0,.009,0,.008),(-.239,0,.167,0,.044),(-.1,0,.036,0,.018)],azure)
            oval(0,.032,-.262,.044,.035,.09,0,'Lunar')
        parent=attach((0,-.019 if not i else 0,-.9 if not i else -.212),parent)
    export('Manta')

def nautilus():
    begin('NautilusHouse')
    # A fluted logarithmic shell. The long tangential mouth continues the
    # outer turn, keeping the lip clear when the crab ducks backwards.
    def shell(t,a):
        k=math.exp(-.206*t)
        r=.746*k
        w=k*(1+.026*cos(t*13))
        return (.701*w*cos(a),.746+(.546*w*sin(a)-r)*cos(t),-.238+(.546*w*sin(a)-r)*sin(t))
    times=[i*pi/52 for i in range(182)]
    def bands(i,j):
        if i<3:return viridian
        m=(i+round(1.66*cos(j*tau/32)))%16
        return (gild if m==0 else 0x378576 if m in (1,2,3,4) else 0x509e8b if m<13 else 0x80bca6)
    sections([lambda a,z=z:(.719*cos(a),.556*sin(a),z) for z in [.263,.006]]
             +[lambda a,t=t:shell(t,a) for t in times],bands,E,32,-1,False)
    # Dark bell interior. Profiled lip with insulated studs.
    hull([(-.424,.57,.445,0),(-.11,.633,.486,0),(.247,.668,.495,0)],ink,B)
    disc(0,0,-.268,.548,.018,ink,B,32)
    for z,w,h,r,c,m in [(.094,.698,.547,.037,gild,br),(.17,.701,.539,.04,ink,B),
                        (.236,.698,.527,.078,viridian,E),(.288,.695,.533,.041,gild,br)]:
        g.tube([(w*cos(tau*j/48),h*sin(tau*j/48),z) for j in range(49)],r,c,m,12)
    for j in range(12):
        a=tau*j/12
        stud(.704*cos(a),.534*sin(a),.322,.016)
    for s,k in pairs:
        # Raised spiral rail, key blocks and bearing cap.
        g.tube([shell(t,pi*(1-s)/2) for t in times[:130:2]],.024,gild,br)
        for j in [5,16,27,38,49,60,71,82,93]:
            p=shell(times[j],pi*(1-s)/2)
            ball(*p,.041,viridian,E)
            ball(p[0]+s*.031,p[1],p[2],.019,pearl,P)
        pivot(.249*s,.746,-.238,s,.214,viridian)
        pivot(.358*s,.746,-.238,s,.124,copper)
        for i in range(3):
            z=-.58+.299*i
            ball(s*.618,-.207,z,.111,gray,M)
            # Triangular spring legs stay planted while the front slides.
            g.tube([(s*.568,-.204,z),(s*.781,-.069,z),(s*.927,-.162,z),
                    (s*1.007,-.464,z),(s*1.019,-.642,z)],
                   [.082,.119,.114,.074,.041],ochre,E,12)
            pivot(.901*s,-.156,z,s,.101,wine)
            oval(1.02*s,-.638,z,.092,.092,.12,ink,B)
            pad(s*1.02,-.704,z,.103,.049,gray,M,12)
            pad(s*1.02,-.557,z,.066,.027,gild,br,12)
    house=attach((0,.729,0))
    begin('NautilusCab')
    oval(0,0,0,.584,.341,.378,ochre,E,28)
    oval(0,-.074,.177,.472,.233,.241,0xffb469,E,22)
    cord([(-.127,.004,.394),(-.055,-.034,.418),(0,-.018,.422),
          (.055,-.034,.418),(.127,.004,.394)],.018,wine,B)
    for s,k in pairs:
        pad(.254*s,.229,.106,.137,.153,wine,E)
        pad(.254*s,.305,.106,.132,.04,gild,br)
        ball(.25*s,-.025,.378,.039,scarlet,E)
        for j in range(2):disc((.214+.081*j)*s,.041,.369-.026*j,.014,.014,pearl,P,8)
        pivot(.502*s,-.017,.103,s,.142,ochre)
    cab=attach((0,0,.488),house)
    for s,k in pairs:
        begin('NautilusNeck'+k)
        pad(0,.061,0,.089,.208,ink,B)
        pad(0,.151,0,.091,.037,copper,br)
        pad(0,.263,0,.071,.226,steel,M)
        pad(0,.339,0,.086,.051,gild,br)
        neck=attach((s*.254,.289,.106),cab)
        begin('NautilusLens'+k)
        oval(0,0,0,.203,.216,.168,ochre,E,20)
        disc(0,0,.09,.198,.112,wine,E,24)
        disc(0,0,.138,.185,.047,gild,br,24)
        oval(0,0,.147,.163,.166,.092,ink,'SeaGlass',24)
        lens=attach((0,.486,0),neck)
        begin('NautilusPupil'+k)
        oval(0,0,0,.091,.108,.038,0,'Soft',18)
        oval(-s*.004,0,.027,.06,.078,.023,ink,'SeaGlass',18)
        ball(-.027,.042,.043,.022,0,'Tubelight')
        ball(.021,-.039,.046,.008,pearl,P,8)
        attach((0,0,.214),lens)
        begin('NautilusArm'+k)
        rod((0,0,0),(s*.201,-.034,.154),.099,steel,M)
        rod((s*.161,-.021,.114),(s*.237,-.042,.171),.117,wine,E)
        pivot(.209*s,-.039,.145,s,.107,ochre)
        disc(.251*s,-.044,.271,.081,.231,steel,M)
        disc(.251*s,-.044,.31,.101,.042,gild,br)
        arm=attach((s*.511,-.022,.108),cab)
        begin('NautilusClaw'+k)
        oval(0,0,.083,.249,.242,.219,scarlet,E,20)
        oval(.109*s,.011,.201,.192,.221,.176,ochre,E,18)
        g.tube([(s*.114,0,.195),(s*.17,.038,.392),(s*.148,.051,.564),
                (s*.088,.053,.653),(s*.031,.046,.715)],
               [.138,.14,.094,.07,.023],ochre,E,16)
        for i in range(3):ball(.04*s,.013,.338+.078*i,.051,pearl,P)
        for i in range(3):ball(s*(.151-.068*i),.186,.152+.043*i,.027,gild,br)
        pad(-s*.121,.179,.239,.075,.05,ink,B,16)
        pad(-s*.121,.204,.239,.058,.019,gild,br,12)
        claw=attach((s*.251,-.044,.381),arm)
        claw.scale=(1.226,)*3 if s==1 else (.81,)*3
        begin('NautilusJaw'+k)
        g.tube([(0,0,0),(-s*.059,.018,.121),(-s*.048,.029,.284),
                (s*.014,.043,.388),(s*.102,.044,.458)],
               [.124,.097,.077,.058,.019],scarlet,E,16)
        for i in range(3):ball(.034*s,.024,.113+.079*i,.039,pearl,P)
        attach((-s*.122,0,.229),claw)
    export('Nautilus')

koi()
manta()
nautilus()
