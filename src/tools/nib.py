"""Nib • 03 rolling-ink plotter. Character meshes and rigid pivots for PawOffice.
Derived locally from the project's src/tools/shop.py loft tools and Pip / Mica
paint palette. No third-party meshes, fonts, sound or texture files are added.
The contact solver in nib.js uses the existing drawing terminal's coordinates.
"""
from pathlib import Path
import math
from math import sin,cos,pi,tau,sqrt
import bpy
from mathutils import Vector

repo=Path(__file__).resolve().parents[2]
out=Path(__file__).resolve().parents[1]/'assets'
out.mkdir(parents=True,exist_ok=True)
shop=repo/'src/tools/shop.py'
scope={'MODEL':'Nib','__file__':str(repo/'src/tools/shop.py')}
exec(compile(shop.read_text(encoding='utf-8'),str(shop),'exec'),scope)
for k in ('Part','rgb','loft','shape','tab','spool','stud','ring','cable','plate','face','blender','parts','read'):
    globals()[k]=scope[k]
H,A,R,L,Q,G='Hull','Alloy','Rubber','Lens','Aqua','Gold'
ivory,chalk,khaki='f4e3bf','fff0d5','baa689'
red,oxide,ochre='dc4228','872f20','f09f38'
ink,jet,gun,chrome,brass='142331','0b121d','354955','9da8a7','ba794a'
pool,cyan='153f49','80e7d8'

# A flattened fountain pen reservoir with a porcelain shoulder and a dark
# undercut waist. Its offset scroll carrier overhangs the starboard cheek.
body=Part('NibBody',(0,1.47,0))
def shell(material,tint,sections):shape(body,material,tint,sections,.77,40)
shell(A,gun,[(-.337,0,-.045,.226,.237),(-.277,0,-.034,.374,.313),(-.116,0,-.034,.488,.391),(.249,0,-.055,.44,.363),(.31,0,-.055,.306,.32)])
shell(R,jet,[(-.209,0,-.03,.453,.37),(-.12,0,-.032,.498,.387),(-.085,0,-.035,.488,.385)])
shell(H,red,[(-.299,0,-.05,.337,.281),(-.258,0,-.05,.418,.359),(-.204,0,-.037,.486,.403),(-.15,0,-.034,.50,.404),(-.137,0,-.034,.489,.395)])
shell(H,ivory,[(-.112,0,-.03,.493,.395),(-.094,0,-.038,.507,.423),(.062,0,-.044,.524,.445),(.192,0,-.047,.486,.434),(.302,0,-.069,.408,.385),(.341,0,-.081,.343,.315),(.359,0,-.085,.269,.273)])
shell(R,jet,[(.333,0,-.057,.308,.304),(.362,0,-.067,.306,.285),(.378,0,-.075,.294,.256)])
shell(H,red,[(.365,0,-.072,.298,.286),(.388,0,-.086,.287,.271),(.421,0,-.09,.215,.219),(.427,0,-.09,.181,.175)])
# Ink refill neck with a crosswise slotted brass cap and paint index.
spool(body,A,gun,1,(-.072,.417,-.05),[(0,.128),(.011,.145),(.023,.126)],24)
spool(body,A,brass,1,(-.072,.433,-.05),[(0,.111),(.019,.112),(.023,.101)],16)
tab(body,R,ink,(-.072,.458,-.05),(.143,.008,.024),.002)
for s in (-1,1):
    for j in range(3):
        tab(body,A,gun,(s*(.226-.022*j),.338+.014*j,-.21),(.027,.009,.123),.001)
# Rear curved radiator, belt clips, amber fiducials.
loft(body,A,ink,[(-.533,.23,.186,.021,.63),(-.499,.313,.244,.04,.5),(-.363,.326,.268,.044,.6)],32)
loft(body,H,red,[(-.55,.18,.136,.021,.5),(-.519,.254,.198,.024,.52),(-.481,.284,.221,.042,.57)],32)
tab(body,R,jet,(0,.032,-.554),(.334,.223,.026),.011)
for j in range(5):tab(body,A,gun,(-.005,.12-j*.044,-.574),(.301,.019,.042),.005)
for s in (-1,1):
    cable(body,A,brass,[(s*.234,.225,-.461),(s*.261,.128,-.51),(s*.241,-.102,-.491),(s*.153,-.252,-.357)],.014,8,4)
for j in range(3):tab(body,G if j==1 else H,ochre,(-.032+j*.032,-.126,-.543),(.018,.034,.017),.001)
# Lift impeller screened by an annular collector. Fins are recessed underneath.
spool(body,A,jet,1,(0,-.313,-.101),[(-.122,.132),(-.099,.203),(.051,.235)],32)
ring(body,A,gun,1,(0,-.333,-.101),[(-.079,.171),(-.112,.185),(-.093,.24),(-.076,.251),(.046,.235),(.061,.201)],36)
ring(body,H,khaki,1,(0,-.372,-.101),[(-.023,.246),(-.019,.256),(.001,.26),(.008,.249)],36)
ring(body,Q,cyan,1,(0,-.418,-.101),[(-.007,.191),(-.015,.212),(-.006,.232),(.009,.243),(.017,.218)],36)
# A single gimballed reading lens. Everything outboard of the threaded spindle
# turns as an optical unit; the concentric glints dilate independently.
loft(body,R,ink,[(.222,.384,.198,.053,.61),(.317,.433,.235,.034,.73),(.392,.405,.206,.025,.78)],36)
loft(body,H,ivory,[(.237,.415,.205,.048,.61),(.338,.449,.241,.052,.63),(.381,.437,.236,.057,.69),(.409,.397,.215,.042,.66)],40)
loft(body,A,gun,[(.403,.399,.189,.04,.66),(.425,.381,.185,.035,.68),(.44,.364,.173,.033,.69)],36)
loft(body,L,'0d2029',[(.432,.377,.173,.031,.61),(.449,.361,.151,.033,.67),(.463,.326,.14,.035,.7)],36)
# A metal shade chamfered to keep glare off the drafting sensor.
plate(body,H,red,[(-.397,.189),(-.356,.265),(-.208,.286),(.273,.269),(.364,.238),(.401,.189),(.25,.213),(-.207,.224)],2,.307,.455,.008)
for s in (-1,1):stud(body,(s*.31,.104,.449),.015)
tab(body,A,gun,(.245,.019,.464),(.13,.129,.013),.006)
# Device address 03, tiny stacked stencilled bars.
for off,n in [(.211,0),(.268,3)]:
    segs=[(0,.039,.037,.009),(0,-.039,.037,.009),(.017,.018,.009,.041),(.017,-.018,.009,.041)]
    segs+= [(-.017,0,.009,.082)] if n==0 else [(0,0,.031,.008)]
    for x,y,w,h in segs:tab(body,H,chalk,(off+x,.02+y,.473),(w,h,.004),.0004)
optic=Part('NibOptic',(-.075,.033,.448),body)
spool(optic,A,jet,2,(0,0,0),[(-.039,.206),(-.004,.223),(.033,.222),(.058,.192)],40)
ring(optic,A,brass,2,(0,0,0),[(.023,.19),(.018,.22),(.039,.217),(.069,.192),(.071,.171)],40)
ring(optic,H,ivory,2,(0,0,0),[(.064,.16),(.049,.193),(.063,.195),(.083,.175),(.086,.162)],40)
spool(optic,L,'072b36',2,(0,0,0),[(.047,.17),(.081,.16),(.113,.14),(.131,.098),(.137,.042)],40)
for i in range(12):
    a=tau*i/12
    spool(optic,A,gun,2,(.181*cos(a),.181*sin(a),.076),[(-.004,.009),(.005,.007)],8)
iris=Part('NibIris',(0,0,.129),optic)
ring(iris,Q,cyan,2,(0,0,0),[(-.008,.076),(-.013,.111),(.002,.106),(.006,.078)],36)
spool(iris,Q,cyan,2,(0,0,.01),[(-.007,.035),(.009,.035),(.013,.029)],20)
spool(iris,Q,cyan,2,(-.037,.065,.014),[(0,.017),(.007,.017)],10)

# Main winding cassette. The exposed dark core, concentric ribbon and seven
# cutouts are modelled on both sides so that it reads well from the front too.
drum=Part('NibReel',(.466,.099,-.078),body)
spool(drum,A,gun,0,(0,0,0),[(-.184,.21),(-.072,.256),(.107,.256),(.133,.112)],40)
for j in range(7):
    x=-.033+j*.025
    spool(drum,R,ink if j%2 else '2b3342',0,(x,0,0),[(-.013,.295),(.012,.295)],36)
for x in (-.078,.147):
    ring(drum,H,red,0,(x,0,0),[(-.012,.263),(-.018,.328),(-.005,.357),(.016,.354),(.03,.341),(.03,.258)],48)
    ring(drum,A,brass,0,(x,0,0),[(.026,.31),(.027,.339),(.038,.333),(.037,.323)],48)
    for k in range(7):
        a=tau*k/7
        pts=[(r*cos(a+b),r*sin(a+b)) for r,b in [(.082,-.17),(.142,-.12),(.281,.189),(.276,.406),(.208,.324),(.099,.255)]]
        plate(drum,H,ivory if x>0 else red,pts,0,x-.012,x+.026,.004)
        spool(drum,A,gun,0,(x,.294*cos(a),.294*sin(a)),[(.029,.014),(.035,.013)],9)
spool(drum,A,ink,0,(.119,0,0),[(.01,.103),(.072,.138),(.11,.124),(.124,.09)],24)
spool(drum,H,red,0,(.119,0,0),[(.116,.102),(.132,.088),(.139,.061)],24)
spool(drum,A,chrome,0,(.262,0,0),[(-.011,.052),(.012,.047)],6)
spool(drum,R,ink,0,(.273,0,0),[(0,.022),(.006,.021)],6)
for a in [.592,.706,.82]:
    plate(drum,H,ivory,[(r*cos(a+j),r*sin(a+j)) for r,j in [(.269,0),(.306,0),(.306,.053),(.269,.053)]],0,.176,.182,.001)
# Replaceable inkwell on the port side. A visible ink meter sits behind guards.
reservoir=(-.482,.007,-.004)
spool(body,A,gun,1,reservoir,[(-.309,.083),(-.231,.151),(.133,.151),(.277,.113)],28)
spool(body,L,pool,1,reservoir,[(-.216,.153),(.194,.153)],28)
for y in (-.236,.195):
    spool(body,H,red,1,reservoir,[(y-.039,.15),(y-.021,.174),(y+.029,.174),(y+.039,.155)],28)
    spool(body,A,brass,1,reservoir,[(y+.017,.172),(y+.031,.173)],28)
spool(body,A,gun,1,reservoir,[(.207,.132),(.256,.139),(.279,.082),(.322,.068)],24)
spool(body,H,khaki,1,reservoir,[(.311,.092),(.34,.091),(.352,.072)],16)
for j in range(7):tab(body,G if j<4 else H,ivory,(-.486,-.139+j*.043,.151),(.064 if j%2==0 else .039,.017,.007),.002)
for x in (-.583,-.385):
    cable(body,A,brass,[(x,-.227,.113),(x,-.16,.135),(x,.145,.135),(x,.191,.116)],.011,8,3)
cable(body,R,ink,[(-.485,.309,-.029),(-.556,.347,-.126),(-.592,.312,-.296),(-.456,.251,-.408),(-.225,.082,-.459)],.028,9,5)
cable(body,H,red,[(-.505,-.26,.044),(-.478,-.378,.121),(-.327,-.37,.223),(-.23,-.27,.174)],.023,8,5)
cable(body,R,jet,[(.484,-.145,-.311),(.488,-.285,-.224),(.404,-.355,-.073),(.268,-.309,.035)],.028,9,5)

# The suspended drawing linkage. Both barrels point along local +Z; their right
# angle clevises, guide rails and flexible tubes rotate on independent pivots.
mount=Part('NibMount',(0,-.308,.197),body)
spool(mount,A,gun,0,(0,0,0),[(-.114,.08),(-.092,.107),(.098,.107),(.121,.08)],24)
for s in (-1,1):spool(mount,H,red,0,(.112*s,0,0),[(-.02,.079),(.019,.079)],20)
base=Vector((0,1.162,.197))
wrist=Vector((-.196,.846,.64))
p=Vector((.79,-.67,-.08));v=wrist-base;u=v.normalized()
l1,l2=.566,.875
advance=(l1*l1-l2*l2+v.length_squared)/(2*v.length)
elbow=base+u*advance+(p-u*p.dot(u)).normalized()*sqrt(l1*l1-advance*advance)
boom=Part('NibBoom',base)
loft(boom,A,ink,[(0,.083,.086,.005,.73),(.13,.1,.077,0,.57),(.473,.072,.076,0,.76),(.556,.066,.059,.004,.92)],20)
loft(boom,H,ivory,[(.079,.098,.072,.007,.5),(.114,.112,.087,0,.41),(.326,.086,.086,0,.54),(.389,.076,.061,.003,.43)],22)
for j in range(3):tab(boom,A,gun,(0,.085,.173+j*.035),(.122,.013,.012),.002)
for s in (-1,1):
    spool(boom,A,chrome,2,(s*.061,.024,.332),[(0,.019),(.209,.019)],12)
    cable(boom,R,ink,[(s*.042,-.03,.076),(s*.055,-.121,.158),(s*.052,-.106,.379),(s*.061,-.026,.516)],.017,8,4)
fore=Part('NibCrosshead',elbow)
spool(fore,A,ink,0,(0,0,0),[(-.127,.074),(-.091,.102),(.096,.102),(.128,.07)],22)
for s in (-1,1):
    spool(fore,H,red,0,(s*.104,0,0),[(-.021,.096),(.021,.096)],24)
    spool(fore,A,chrome,0,(s*.129,0,0),[(-.011,.048),(.011,.048)],8)
    spool(fore,A,chrome,2,(s*.049,-.003,.034),[(0,.024),(.79,.024)],12)
    spool(fore,A,gun,2,(s*.049,-.003,.034),[(.032,.035),(.34,.035),(.39,.028)],12)
loft(fore,H,red,[(.102,.097,.057,0,.56),(.152,.113,.067,.002,.47),(.411,.094,.056,.003,.49),(.478,.08,.037,.003,.67)],20)
loft(fore,A,gun,[(.66,.08,.037,.002,.54),(.703,.086,.061,.003,.42),(.862,.076,.062,.007,.63)],16)
tab(fore,H,ivory,(0,.068,.218),(.149,.012,.026),.002)
cable(fore,R,ink,[(-.016,.043,.018),(-.044,.102,.127),(-.059,.104,.399),(-.074,.039,.724),(-.002,.066,.866)],.018,8,4)
stylus=Part('NibStylus',wrist)
spool(stylus,A,gun,1,(0,0,0),[(-.321,.041),(-.193,.064),(.163,.066),(.211,.038)],24)
spool(stylus,H,ivory,1,(0,0,0),[(-.233,.061),(-.206,.073),(.147,.073),(.175,.053)],24)
spool(stylus,H,red,1,(0,0,0),[(.123,.077),(.183,.082),(.198,.074),(.205,.063)],24)
spool(stylus,A,brass,1,(0,0,0),[(-.069,.078),(-.051,.095),(.04,.096),(.061,.074)],24)
spool(stylus,A,chrome,2,(0,0,.088),[(0,.043),(.022,.038)],8)
spool(stylus,A,ink,1,(0,0,0),[(-.277,.06),(-.198,.083),(-.158,.073)],24)
for j in range(3):spool(stylus,A,brass,1,(0,-.19-.028*j,0),[(-.01,.077),(.002,.077)],18)
# Split gold nib with a breather hole and a luminous glass contact bead.
face(stylus,A,'e4aa59',[(0,-.433),(-.064,-.323),(-.042,-.266),(.043,-.266),(.064,-.323)],-.024,.048,.005)
tab(stylus,R,jet,(0,-.376,.026),(.006,.09,.003),.001)
spool(stylus,R,jet,2,(0,-.329,.024),[(0,.015),(.005,.015)],12)
spool(stylus,Q,cyan,1,(0,-.429,0),[(-.006,.005),(.002,.014),(.015,.014)],12)
tab(stylus,A,brass,(.074,.13,.012),(.011,.149,.032),.004)
for item in parts:item.finish()
for part,direction in [(boom,elbow-base),(fore,wrist-elbow)]:
    ob=part.object
    ob.rotation_mode='QUATERNION'
    ob.rotation_quaternion=Vector((0,-1,0)).rotation_difference(Vector(blender(direction)).normalized())
for a in bpy.context.screen.areas:
    if a.type=='VIEW_3D':
        sh=a.spaces.active
        sh.shading.type='SOLID'
        sh.shading.color_type='VERTEX'
        sh.shading.show_cavity=True
        sh.overlay.show_overlays=False
        sh.region_3d.view_location=(0,0,1.137)
        sh.region_3d.view_distance=3.63
        sh.region_3d.view_rotation=Vector((-.42,1,-.27)).to_track_quat('-Z','Y')
bpy.context.preferences.filepaths.save_version=0
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Nib.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/'Nib.glb'),export_format='GLB',export_animations=False,
    export_yup=True,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
doc,data=read(out/'Nib.glb')
assert all('COLOR_0' in p['attributes'] for m in doc['meshes'] for p in m['primitives'])
print('Nib triangles',sum(doc['accessors'][p['indices']]['count']//3 for m in doc['meshes'] for p in m['primitives']))
