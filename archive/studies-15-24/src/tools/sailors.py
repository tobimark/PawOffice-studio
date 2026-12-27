"""Dockside character studies. Run in Blender 5.2, game axes Y up, Z forward."""
from pathlib import Path
foundry=Path(__file__).with_name('foundry.py')
factory=compile(foundry.read_text(encoding='utf8'),str(foundry),'exec')
exec(factory)
sides=[(-1,'L'),(1,'R')]
smooth=[]

def finish(parent=None,x=0,y=0,z=0):
    obj=end((x,y,z))
    obj.parent=parent
    for start,stop in smooth:
        for i in range(start,stop):obj.data.polygons[i].use_smooth=True
    smooth.clear()
    return obj

def lathe(x,y,z,rings,c,m=E,n=28,front=False):
    # Each section = axial distance, x radius, optional depth radius and centre shift.
    for k,row in enumerate(rings):
        t,w,*extra=row
        d=extra[0] if extra else w
        dx=extra[1] if len(extra)>1 else 0
        dz=extra[2] if len(extra)>2 else 0
        vs=[]
        for i in range(n):
            a=i*2*pi/n
            X=x+dx+w*cos(a)
            Z=dz-d*sin(a)
            vs.append(g.vert((X,y-Z,z+t) if front else (X,y+t,z+Z)))
        if not k:
            g.face(vs[::-1],c,m)
            start=len(g.f)
        else:
            for j in range(n):g.face((prev[j-1],prev[j],vs[j],vs[j-1]),c,m)
        prev=vs
    smooth.append((start,len(g.f)))
    g.face(prev,c,m)

def orb(x,y,z,w,h,d,c,m=E,n=20):
    rs=[(h*sin(i*pi/12),w*max(.01,cos(i*pi/12)),d*max(.01,cos(i*pi/12))) for i in range(-6,7)]
    lathe(x,y,z,rs,c,m,n)

def shaft(x,y,z,r,w,c,m=M,n=20):
    rod((x-w/2,y,z),(x+w/2,y,z),r,c,m,n)

def inlay(points,z,thick,c,m=E):
    # Convex piece in the face plane.
    if sum(p[0]*q[1]-q[0]*p[1] for p,q in zip(points,points[1:]+points[:1]))<0:points=points[::-1]
    a,b=[[g.vert((x,y,t)) for x,y in points] for t in (z-thick,z)]
    g.face(a[::-1],c,m)
    g.face(b,c,m)
    for i in range(len(a)):g.face((a[i-1],a[i],b[i],b[i-1]),c,m,.8)

def sparkle(x,y,z,r,c,m):
    for k in range(4):
        a=k*pi/2
        p=[(x+d*cos(a)-t*sin(a),y+d*sin(a)+t*cos(a)) for d,t in [(0,0),(.26*r,-.26*r),(r,0),(.26*r,.26*r)]]
        inlay(p,z,.012,c,m)

def place(x=0,y=0,z=0,a=0):
    g.b=V((x,y,z))
    g.yaw=a

def diver():
    sea=0x217472
    hose=0x1b2934
    rust=0x9e5233
    bronze=0xde8d4a
    coal=0x102a35
    begin('Suit')
    lathe(0,0,0,[(-.08,.27,.2),(-.01,.401,.288),(.16,.473,.356),(.38,.464,.371),(.64,.41,.306),(.69,.35,.31)],sea,B)
    lathe(0,0,0,[(.123,.484,.375),(.25,.486,.391)],hose,B)
    # Weighted belt segments.
    for i in range(12):
        a=i*pi/6
        place(.468*sin(a),.186,.375*cos(a),a)
        box(0,0,0,.189,.115,.064,tin if i else bronze,br if not i else M,.019)
        if i:
            for s,_ in sides:disc(s*.058,0,.032,.018,.009,steel,M,6)
        else:
            box(0,0,.034,.13,.067,.019,blk,B)
            box(0,0,.044,.084,.041,.014,bronze,br)
    place()
    for s,_ in sides:
        # Twin strapped tanks, braided valve feeds, brass shoulder yoke.
        x=s*.219
        drum(x,.46,-.436,.166,.82,rust)
        pad(x,.897,-.436,.09,.078,bronze,br)
        pad(x,.96,-.436,.038,.084,steel)
        pad(x,1.,-.436,.09,.026,red,E,10)
        cord([(x,.936,-.436),(.465*s,1.,-.455),(.664*s,.81,-.298),(.598*s,.56,.043)],.049,hose)
        cord([(.266*s,.644,.228),(.315*s,.529,.307),(.33*s,.37,.273),(.314*s,.24,.277)],.056,rust,B)
        stud(.32*s,.408,.324,.022)
        orb(.474*s,.492,0,.17,.178,.193,hose,B)
    for y,r,h,c,m in [(.59,.458,.116,rust,E),(.661,.504,.043,bronze,br),(.697,.459,.031,blk,B),(.724,.438,.033,bronze,br)]:
        pad(0,y,0,r,h,c,m,40)
    # Depth gauge, numerals, sectors and needle.
    disc(0,.426,.37,.151,.06,bronze,br,32)
    disc(0,.426,.403,.125,.015,milk,P,32)
    for i in range(-5,6):
        a=i*.399
        box(.093*sin(a),.426+.093*cos(a),.413,.011,.031,.011,red if i>2 else blk,B,.001,-a)
    body=finish(None,0,.592,0)
    begin('Needle')
    box(0,.033,0,.012,.129,.01,red,E)
    disc(0,0,.009,.023,.012,coal,M)
    finish(body,0,.426,.424)
    begin('Helm')
    lathe(0,0,0,[(-.566,.087),(-.522,.232),(-.421,.38),(-.274,.5),(-.11,.558),(.082,.562),(.214,.534),(.307,.478),(.359,.447)],0xb86132,E,44,True)
    # Thick bronze hatch with twelve countersunk bolts.
    for z,r,w,d,c,m in [(.336,.486,.092,.073,rust,br),(.389,.48,.092,.065,bronze,br),(.424,.415,.024,.044,coal,B),(.447,.404,.023,.038,gold,br)]:
        ring(0,0,z,r,w,d,c,m,48)
    lathe(0,0,0,[(.391,.391),(.462,.385),(.502,.311),(.528,.193),(.537,.007)],0x0b252d,'Glass',48,True)
    for i in range(12):
        a=(i+.5)*pi/6
        x=.448*cos(a);y=.448*sin(a)
        disc(x,y,.425,.027,.016,rust,br,8)
        disc(x,y,.434,.019,.018,steel,M,6)
    for s,_ in sides:
        for x,r,w,c,m in [(.506,.225,.11,rust,E),(.561,.214,.058,bronze,br),(.586,.166,.026,jet,B)]:
            shaft(s*x,0,0,r,w,c,m,28)
        for i in range(-2,3):box(.6*s,.052*i,0,.03,.021,.326-.014*i*i,bronze,br)
        # Rear helmet louvers.
        place(.271*s,.014,-.463,pi-.54*s)
        disc(0,0,0,.128,.054,rust,E)
        disc(0,0,.029,.102,.031,jet,B)
        for i in range(-1,2):box(0,i*.042,.05,.204-.024*i*i,.016,.02,bronze,br)
        place()
    # Top lifting eye and exhaust valve.
    pad(0,.567,0,.127,.04,rust,E)
    ring(0,.64,0,.095,.034,.053,bronze,br,24)
    pad(-.324,.47,.063,.066,.17,bronze,br)
    pad(-.324,.543,.063,.085,.027,gray,M)
    pad(-.324,.566,.063,.057,.021,steel)
    ring(0,.008,.529,.356,.009,.009,0x347476,P,22,False,.86,1.26)
    helmet=finish(body,0,1.097,0)
    begin('Eyes')
    for s,_ in sides:
        box(.134*s,0,0,.08,.164,.02,0,'Coolant',.039)
        for i in range(3):box(.134*s,.035*(i-1),.012,.079,.006,.008,sea,E,0)
    finish(helmet,0,-.014,.539)
    for s,k in sides:
        begin('Boot'+k)
        # Wide keel, toe guard and gusseted gaiter.
        box(0,.067,.035,.446,.134,.618,hose,B,.059)
        for i in range(-2,3):box(0,.049,.031+i*.112,.459,.066,.043,gray,B)
        box(0,.143,.038,.463,.097,.619,steel,M,.032)
        lathe(0,0,.032,[(.152,.218,.303),(.217,.222,.306),(.286,.193,.266),(.333,.176,.182,0,-.068)],sea,E,22)
        box(0,.203,.294,.367,.115,.122,bronze,br,.05)
        for x,_ in sides:stud(.113*x,.202,.352,.021)
        pad(0,.333,-.037,.19,.047,bronze,br)
        for i in range(7):pad(0,.361+i*.042,-.037,.18 if i%2 else .167,.054,hose if i%2 else gray,B)
        finish(None,.265*s,0,0)
        begin('Arm'+k)
        orb(0,0,0,.172,.184,.18,sea,E)
        shaft(s*.15,0,0,.106,.074,bronze,br)
        shaft(s*.19,0,0,.055,.018,steel,M,8)
        for i in range(5):pad(0,-.134-.045*i,0,.154 if i%2 else .14,.057,coal if i%2 else hose,B)
        orb(0,-.365,0,.13,.132,.13,hose,B)
        arm=finish(body,.581*s,.513,0)
        begin('Fist'+k)
        lathe(0,0,0,[(-.341,.159),(-.29,.164),(-.11,.148),(-.04,.121)],sea,E)
        for y in [-.337,-.105]:pad(0,y,0,.172,.056,bronze,br,24)
        orb(0,-.46,0,.147,.181,.147,rust,B)
        for i in range(-1,2):orb(i*.084,-.514,.057,.055,.113,.1,0x823f28,B,12)
        orb(-s*.11,-.454,.092,.069,.083,.084,peel,B,12)
        if s>0:
            # Dorsal search lamp points down along the forearm.
            for y,r,h,c,m in [(-.174,.104,.19,gray,M),(-.27,.123,.079,bronze,br),(-.315,.104,.028,coal,B),(-.33,.088,.015,0,'TaskLight')]:
                pad(.143,y,.109,r,h,c,m,18)
        fore=finish(arm,0,-.367,0)
        if s<0:
            begin('Anchor')
            ring(0,-.088,0,.103,.025,.041,bronze,br,28)
            box(0,-.321,0,.058,.327,.065,tin,M)
            box(0,-.227,0,.376,.055,.057,bronze,br)
            ring(0,-.267,0,.243,.043,.057,steel,M,22,False,-2.89,2.64)
            for a,_ in sides:
                inlay([(.275*a,-.257),(.14*a,-.324),(.241*a,-.398)],.038,.075,steel,M)
                orb(.184*a,-.228,0,.039,.039,.04,rust,E,12)
            finish(fore,0,-.528,.141)
    for i in range(7):
        begin('Bubble'+str(i))
        ring(0,0,0,.064,.006,.009,ice,'Blue',18)
        ring(0,0,0,.066,.012,.01,0,'Coolant',6,False,1.68,.947)
        disc(.037,-.022,0,.009,.011,0,'Coolant')
        finish(helmet,-.324,.61+.068*i,.063)

def bunny():
    orange=0xf28636
    plum=0x903d2b
    cream=0xffdfab
    coral=0xe75236
    leather=0x874627
    begin('Coat')
    lathe(0,0,0,[(-.031,.204,.152),(.019,.308,.219),(.103,.339,.257),(.259,.297,.238),(.466,.26,.182),(.516,.172,.164)],orange,E)
    lathe(0,0,0,[(.016,.313,.23),(.061,.339,.25)],plum,B)
    for i in range(3):disc(.016,.11+i*.099,.254-i*.014,.023,.021,gold,br)
    cord([(-.221,.501,.049),(-.174,.439,.17),(0,.34,.244),(.305,.193,.224)],.039,leather,B)
    pad(0,.527,0,.222,.092,coral,E)
    orb(0,.506,-.208,.137,.075,.074,plum,B)
    orb(0,.126,-.251,.147,.132,.132,cream,P)
    # Airmail satchel with edge piping and buckle.
    place(.341,.14,.127,.48)
    box(0,0,0,.289,.282,.207,plum,B,.054)
    box(0,0,.058,.273,.254,.142,coral,E,.039)
    box(0,.046,.132,.294,.134,.042,orange,E,.031)
    box(0,-.03,.156,.061,.129,.019,leather,B)
    stud(0,-.027,.167,.023)
    for i in range(-2,3):box(i*.044,.005,.156,.024,.006,.01,milk,P)
    place()
    disc(0,.344,-.241,.079,.078,gold,br)
    body=finish(None,0,.417,0)
    begin('Key')
    disc(0,0,-.121,.038,.242,bronze,br)
    box(0,0,-.243,.37,.047,.044,bronze,br)
    for s,_ in sides:ring(.187*s,0,-.243,.117,.034,.044,gold,br,24)
    finish(body,0,.344,-.228)
    begin('Head')
    lathe(0,0,0,[(-.359,.136,.119),(-.328,.297,.224),(-.264,.424,.304),(-.141,.496,.359),(-.043,.501,.38),(.11,.459,.354),(.238,.395,.269),(.327,.239,.178),(.358,.097,.065)],cream,P,40)
    for s,_ in sides:
        shaft(.47*s,-.03,0,.117,.111,coral,E)
        shaft(.534*s,-.03,0,.067,.034,gold,br)
        orb(.298*s,-.148,.289,.067,.031,.019,0xe7855f,P)
        cord([(0,-.138,.394),(.009*s,-.164,.391),(.041*s,-.18,.387),(.065*s,-.158,.381)],.008,plum,B)
        orb(.176*s,.098,.34,.049,.011,.022,leather,B,12)
    orb(0,-.117,.389,.037,.027,.023,plum,B)
    # Post cap, raised winged brass seal and an enameled bill.
    lathe(0,0,0,[(.206,.394,.328),(.284,.406,.297),(.34,.446,.344),(.39,.405,.301),(.42,.29,.229)],coral,E)
    pad(0,.426,0,.047,.021,gold,br)
    lathe(0,0,0,[(.219,.406,.333),(.272,.409,.327)],leather,B)
    orb(0,.202,.242,.372,.035,.193,orange,E)
    for s,_ in sides:
        for i in range(3):box(.1*s,.345-.021*i,.342,.097-i*.018,.015,.019,gold,br,0,.15*s)
    disc(0,.322,.344,.073,.031,bronze,br)
    sparkle(0,.322,.37,.053,0,'Soft')
    head=finish(body,0,.91,0)
    for s,k in sides:
        begin('Eye'+k)
        orb(0,0,0,.055,.082,.029,0x341b27,'Glass')
        orb(-.012,.03,.024,.017,.019,.008,0,'Tubelight',10)
        orb(.018,-.041,.023,.014,.009,.01,peel,E,10)
        finish(head,.174*s,-.035,.357)
        begin('Ear'+k)
        lathe(0,0,0,[(-.055,.066,.069),(.122,.091,.072),(.344,.128,.081),(.533,.116,.067),(.628,.081,.045),(.673,.027,.018)],cream,E)
        lathe(0,0,.058,[(.095,.021,.014),(.34,.077,.032),(.506,.063,.024),(.593,.019,.011)],0xf1946d,P)
        pad(0,.041,0,.103,.056,bronze,br)
        pad(0,.083,0,.105,.024,coral,E)
        obj=finish(head,.28*s,.29,-.127)
        obj.rotation_euler.y=-.226*s
        begin('Leg'+k)
        pad(0,-.086,0,.091,.258,cream,P)
        pad(0,-.177,0,.117,.054,gold,br)
        box(0,-.36,.053,.261,.113,.409,plum,B,.054)
        lathe(0,0,.048,[(-.317,.132,.206),(-.25,.134,.2),(-.211,.121,.159),(-.175,.108,.102,0,-.041)],coral,E)
        box(0,-.272,.247,.164,.032,.022,milk,P,.01)
        finish(body,s*.17,0,0)
        begin('Arm'+k)
        orb(0,0,0,.136,.149,.139,orange,E)
        pad(0,-.145,0,.093,.205,orange,E)
        pad(0,-.225,0,.101,.06,plum,B)
        pad(0,-.247,0,.111,.022,gold,br)
        arm=finish(body,.34*s,.427,0)
        begin('Hand'+k)
        pad(0,-.084,0,.075,.174,cream,P)
        pad(0,-.128,0,.088,.037,orange,E)
        orb(0,-.239,0,.102,.12,.1,cream,P)
        orb(-s*.084,-.211,.063,.048,.067,.056,orange,E)
        finish(arm,0,-.253,0)
    begin('Letter')
    box(0,.146,0,.441,.277,.027,milk,P,.023)
    inlay([(-.214,.268),(.214,.268),(0,.105)],.026,.012,cream,P)
    for s,_ in sides:
        box(.108*s,.186,.025,.007,.267,.011,leather,B,.002,-.93*s)
        for i in range(5):box(.209*s,.058+i*.044,.022,.016,.028,.011,red if i%2 else blue,E,0,.31)
    disc(0,.114,.038,.049,.022,coral,E,10)
    sparkle(0,.114,.053,.029,gold,br)
    finish(bpy.data.objects['HandL'],0,-.31,.058)

def cat():
    fur=0x242536
    hood=0x234567
    lapis=0x136577
    gem=0x4cbfb6
    begin('Cloak')
    lathe(0,0,0,[(-.031,.199,.156),(.16,.29,.204),(.51,.294,.201),(.694,.222,.187)],fur,B)
    # Bell-shaped cloak, open at the front. Scalloped panels, brass lining.
    for j,(h,w,d) in enumerate([(-.076,.625,.412),(-.039,.62,.406),(.016,.597,.389),(.082,.557,.358),(.365,.432,.253),(.617,.394,.279),(.729,.271,.22)]):
        row=[]
        for i in range(41):
            a=.51*(1-j/7)+(2*pi-1.02*(1-j/7))*i/40
            scallop=cos(i*pi/2)*(1-j/6)
            row.append(g.vert(((w+.029*scallop)*sin(a),h+.065*cos(a)+.034*scallop,(d+.03*scallop)*cos(a)-.08)))
        if j:
            for i in range(1,len(row)):
                ids=[prev[i-1],prev[i],row[i],row[i-1]]
                g.face(ids,bronze if j==1 else lapis if j==2 or i in [1,40] else hood,E,1 if i%4<2 else .82)
                g.face(ids[::-1],0x613040,B)
        prev=row
    lathe(0,0,0,[(.588,.311,.244),(.654,.395,.297),(.735,.367,.312),(.792,.251,.22)],lapis,E)
    cord([(-.32,.669,.179),(-.211,.564,.253),(0,.493,.265),(.211,.564,.253),(.32,.669,.179)],.017,bronze,br)
    sparkle(0,.495,.301,.139,gold,br)
    sparkle(0,.495,.313,.087,0,'Coolant')
    for i in range(3):disc(0,.173+.078*i,.224,.019,.014,gold,br)
    body=finish(None,0,.534,0)
    begin('Mask')
    lathe(0,0,0,[(-.385,.128,.177),(-.32,.324,.288),(-.2,.48,.341),(-.08,.508,.389),(.111,.482,.366),(.251,.389,.293),(.344,.212,.13),(.359,.104,.069)],fur,B,36)
    for s,_ in sides:
        place(.235*s,-.011,.338,s*.41)
        orb(0,0,.006,.132,.134,.029,0x0b1826,B)
        place()
        for j in range(3):
            rod((s*.27,-.154-j*.036,.31),(s*(.629-.022*j),-.101-j*.078,.342),.006,bronze,br,6)
        cord([(0,-.161,.396),(.026*s,-.191,.386),(.066*s,-.188,.373),(.095*s,-.164,.373)],.008,steel,P)
    inlay([(-.047,-.137),(.047,-.137),(0,-.176)],.407,.024,bronze,br)
    sparkle(0,.18,.372,.061,bronze,br)
    for s,_ in sides:sparkle(.084*s,.18,.348,.027,gold,br)
    head=finish(body,0,1.077,0)
    for s,k in sides:
        begin('Eye'+k)
        orb(0,0,0,.113,.112,.034,0,'Soft')
        orb(0,0,.031,.037,.108,.011,jet,B)
        sparkle(-.027,.04,.047,.032,0,'Tubelight')
        eye=finish(head,.251*s,-.013,.375)
        eye.rotation_euler.z=s*.41
        begin('Ear'+k)
        lathe(0,0,0,[(-.056,.218,.155),(.08,.185,.12,.024*s),(.32,.072,.056,.122*s),(.427,.013,.017,.155*s)],fur,B,16)
        lathe(0,0,0,[(.056,.104,.024,.027*s,.111),(.093,.107,.021,.048*s,.119),
              (.216,.072,.023,.094*s,.083),(.349,.012,.016,.138*s,.051)],0x9b4550,B,12)
        if s==1:
            ring(.153,.048,.099,.089,.021,.026,gold,br,19)
            sparkle(.153,-.063,.106,.066,0,'Blue')
        finish(head,.279*s,.215,-.044)
        begin('Shoe'+k)
        pad(0,.376,0,.096,.489,fur,B)
        pad(0,.265,0,.117,.054,bronze,br)
        lathe(0,0,.051,[(.048,.133,.206),(.119,.142,.196),(.19,.127,.163),(.241,.114,.109,0,-.044)],lapis,E)
        box(0,.049,.05,.27,.098,.41,fur,B,.039)
        for i in range(-1,2):orb(i*.068,.09,.239,.022,.022,.014,bronze,br,10)
        finish(None,.176*s,0,0)
        begin('Paw'+k)
        orb(0,-.164,0,.102,.268,.109,hood,E)
        pad(0,-.366,0,.099,.034,bronze,br)
        orb(0,-.46,0,.105,.129,.113,fur,B)
        for i in range(-1,2):orb(i*.05,-.534,.05,.035,.052,.051,gray,B,10)
        finish(body,s*.334,.579,.136)
    begin('Tail')
    shape=[(0,0,0),(-.29,-.12,-.206),(-.547,-.192,-.29),(-.854,-.127,-.253),(-1.019,.117,-.152),(-1.075,.361,-.095),(-.975,.613,-.091),(-.797,.609,-.083)]
    cord(shape,.077,fur,B)
    rod((-.988,.069,-.167),(-1.032,.149,-.14),.083,gold,br)
    rod((-1.048,.189,-.13),(-1.069,.247,-.113),.083,gem,E)
    orb(-.797,.609,-.083,.092,.083,.083,fur,B)
    finish(body,0,-.194,-.191)
    begin('Lamp')
    ring(0,-.109,0,.13,.017,.031,bronze,br,22)
    lathe(0,0,0,[(-.312,.155),(-.278,.151),(-.247,.082),(-.201,.042)],lapis,E,8)
    pad(0,-.313,0,.159,.039,bronze,br,8)
    pad(0,-.612,0,.147,.044,bronze,br,8)
    pad(0,-.649,0,.116,.031,lapis,E,8)
    pad(0,-.693,0,.039,.074,gold,br,8)
    for i in range(6):
        x=.124*cos(pi*i/3);z=.124*sin(pi*i/3)
        rod((x,-.321,z),(x,-.614,z),.013,bronze,br)
    orb(0,-.463,0,.086,.147,.086,0,'Filament',16)
    lamp=finish(bpy.data.objects['PawR'],0,-.475,.068)
    begin('Moth')
    orb(0,0,0,.027,.071,.026,0,'Soft',10)
    for s,_ in sides:rod((0,.051,0),(s*.04,.101,.01),.005,bronze,br)
    moth=finish(None,.97,1.83,.156)
    for s,k in sides:
        begin('Wing'+k)
        inlay([(0,0),(.14*s,.111),(.158*s,.039),(.111*s,-.035),(.063*s,-.062)],.008,.016,0,'Blue')
        sparkle(.097*s,.016,.013,.033,0,'Tubelight')
        finish(moth)

for name,build in [('Brine',diver),('Poppy',bunny),('Wick',cat)]:
    if name!='Brine':exec(factory)
    alloy('Glass',.32,.184)
    bronze=0xecab58
    build()
    bpy.context.preferences.filepaths.save_version=0
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.shading.color_type='VERTEX'
            view.overlay.show_overlays=False
            view.region_3d.view_location=(0,0,1.16)
            view.region_3d.view_distance=4
            view.region_3d.view_rotation=V((-.39,1,-.12)).to_track_quat('-Z','Y')
    bpy.ops.wm.save_as_mainfile(filepath=str(D/(name+'.blend')),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(D/(name+'.glb')),export_format='GLB',export_yup=True,
        export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='MATERIAL')
