"""Kite, review operator. Blender source for the forked sensor helmet, loupe,
flexible wiring, weight groups, expression geometry and six animation takes.
Coordinates use Y up, Z forward, converted at mesh and armature creation.
"""
from pathlib import Path
import math
from math import sin, cos, pi, sqrt, tau, acos
from mathutils import Vector, Quaternion, Euler
import bpy
import numpy as np

repo = Path(__file__).resolve().parents[2]
dest = Path(__file__).resolve().parents[1] / 'assets'
dest.mkdir(exist_ok=True, parents=True)
# Run the existing art library with its expected model-local coordinates.
shop = repo / 'src/tools/shop.py'
scope = dict(MODEL='Kite', __file__=str(repo / 'src/tools/shop.py'))
exec(compile(shop.read_text(encoding='utf-8'),str(shop),'exec'),scope)
for k in ('Part','rgb','read','shape','loft','spool','tab','cable','plate','face','ring','blender','materials','stud'):
    globals()[k]=scope[k]
sc=bpy.context.scene
sc.render.fps=30
bpy.context.preferences.filepaths.save_version=0
wood='ab724d';oxide='ad4126';curry='efa838';sun='ffb544';chalk='fff0c8'
mint='45b0a7';marine='186775';dusk='304655';coal='15202b';jet='0e151a'
brass='cc925a';pearl='dcdbbe';steel='8d9e9c';ivory='ebd5ab';flag='e45526'
H,A,R,G,L,F,C='Hull','Alloy','Rubber','Gold','Lens','Flag','Aqua'
if F not in materials:
    materials[F]=materials[R].copy()
    materials[F].name=F
for k,emit,power in [(G,(1.,.57,.087),1.6),(C,(.25,1.,.79),2.65)]:
    bs=materials[k].node_tree.nodes.get('Principled BSDF')
    bs.inputs['Emission Color'].default_value=(*emit,1)
    bs.inputs['Emission Strength'].default_value=power
materials[L].node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.17
# A complete articulated skin with a second low-cost facial primitive.
joints={}
groups={}
skin=Part('KiteShell')
def joint(name,xyz,parent):
    joints[name]=(Vector(xyz),parent)
    groups[name]=[]
def append(part,name,scale=(1,1,1),offset=(0,0,0)):
    shift=joints[name][0]+Vector(offset)
    points=[tuple(Vector([v[i]*scale[i] for i in range(3)])+shift) for v in part.verts]
    start=len(skin.verts)
    groups[name].extend(range(start,start+len(points)))
    skin.verts.extend(points)
    skin.tags.extend(part.tags)
    skin.faces.extend([[start+i for i in f] for f in part.faces])
    skin.colors.extend(part.colors)

src,blob=read(repo / 'src/tools/palette/Rover.glb')
def attr(i):
    a=src['accessors'][i];v=src['bufferViews'][a['bufferView']]
    return np.frombuffer(blob,{5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']],offset=v.get('byteOffset',0)+a.get('byteOffset',0),count=a['count']*(3 if a['type']=='VEC3' else 1)).reshape(-1,3)
def retool(node,bone,scale,tint,exclude=()):
    m=next(n for n in src['nodes'] if n['name']==node)
    p=Part('base')
    for primitive in src['meshes'][m['mesh']]['primitives']:
        slot=src['materials'][primitive['material']]['name']
        if slot in exclude:continue
        pos=attr(primitive['attributes']['POSITION'])
        col=attr(primitive['attributes']['COLOR_0']).copy()
        if slot==H:
            lum=col.max(axis=1)
            mask=lum>.129
            col[mask]=np.minimum(1,np.asarray(rgb(tint))*np.power(lum[mask,None]/.645,.42))
        if slot==F:col=col*[.22,.72,.95]
        p.add(pos,attr(primitive['indices']),slot,col)
    append(p,bone,scale)

a=.383;b=.392
ank=.124
hip=ank+a+b
joint('KiteHips',(0,hip,0),None)
joint('KiteSpine',(0,hip+.09,0),'KiteHips')
joint('KiteHead',(0,1.724,.021),'KiteSpine')
joint('KiteGlass',(.274,1.72,.286),'KiteHead')
retool('MicaSpine','KiteSpine',(.80,.682,.74),marine,(F,)) 
# Correct offset between the belt and the lower spine and weight the hips.
for i in groups['KiteSpine']:
    x,y,z=skin.verts[i];skin.verts[i]=(x,y-.09,z)
groups['KiteHips']=[i for i in groups['KiteSpine'] if skin.verts[i][1]<hip+.102]
groups['KiteSpine']=[i for i in groups['KiteSpine'] if skin.verts[i][1]>=hip+.102]
for s in (-1,1):
    side='L' if s>0 else 'R'
    k=str(s+1)
    joint(side+'Hip',(.143*s,hip,0),'KiteHips')
    joint(side+'Knee',(.143*s,ank+b,0),side+'Hip')
    joint(side+'Ankle',(.143*s,ank,0),side+'Knee')
    joint(side+'Arm',(.312*s,hip+.473,0),'KiteSpine')
    joint(side+'Elbow',(.347*s,hip+.149,0),side+'Arm')
    joint(side+'Fin',(.315*s,1.772,-.052),'KiteHead')
    retool('MicaThigh'+k,side+'Hip',(.823,a/.621,.89),ivory)
    retool('MicaShin'+k,side+'Knee',(.86,b/.623,.89),curry if s>0 else ivory)
    retool('MicaBoot'+k,side+'Ankle',(.89,ank/.159,.9),marine if s>0 else curry)
    retool('MicaUpper'+k,side+'Arm',(.812,.677,.84),curry if s<0 else ivory)
    retool('MicaFore'+k,side+'Elbow',(.895,.727,.866),ivory if s<0 else curry)
# Reinforced neck bellows and an ivory gorget. The back carries two spools
# of inspection cord which curve to dock either side of the chest.
collar=Part('Collar')
shape(collar,H,ivory,[ (.369,0,0,.156,.133),(.397,0,.007,.21,.182),(.427,0,.008,.23,.195),(.498,0,.007,.204,.167),(.51,0,0,.177,.155) ],.68,32)
for j in range(3):
    spool(collar,R,coal,1,(0,.516+j*.024,0),[(0,.13),(.008,.142),(.021,.134)],24)
for s in (-1,1):
    side=s*.14
    spool(collar,A,dusk,1,(side,.114,-.194),[(0,.065),(.013,.079),(.258,.079),(.275,.062)],20)
    for y in (.142,.332):spool(collar,H,curry,1,(side,y,-.194),[(0,.082),(.025,.083)],20)
    cable(collar,R,coal,[(side,.375,-.2),(side*1.35,.463,-.16),(side*1.21,.482,.02),(side*1.06,.454,.132),(side,.356,.171)],.016,10)
    stud(collar,(side,.35,.174),.017)
tab(collar,R,jet,(0,.314,.204),(.242,.106,.027),.011)
for j in range(4):tab(collar,G if j==3 else A,curry if j==3 else steel,(-.071+j*.037,.311,.219),(.017,.045,.009),.003)
tab(collar,H,flag,(.084,.315,.22),(.023,.062,.007),.002)
append(collar,'KiteSpine')
# A genuine multi-weight region. The cross-wound cloth loom bends elastically
# across the waist while the plate islands keep rigid joint weights.
loom=Part('Loom')
for s in (-1,1):
    cable(loom,F,flag if s==1 else marine,[(s*.106,.048,.137),(s*.124,.127,.148),(s*.15,.178,.14),(s*.136,.279,.151)],.016,10)
loomstart=len(skin.verts)
append(loom,'KiteHips')
loomend=len(skin.verts)
groups['KiteHips']=groups['KiteHips'][:-(loomend-loomstart)]

# Flight recorder helmet. An inset curved lens, segmented brow, a split fin
# per channel, and the hinged reading glass are unique to the inspection role.
head=Part('Cockpit')
loft(head,H,curry,[(-.247,.182,.123,.006,.84),(-.227,.25,.19,.012,.82),(-.167,.317,.231,.016,.68),(-.081,.343,.244,.017,.66),(.082,.34,.242,.015,.68),(.183,.309,.205,.003,.69),(.2,.291,.187,.001,.7)],44)
loft(head,R,coal,[(.092,.31,.215,-.011,.75),(.136,.333,.218,-.012,.73),(.197,.312,.192,-.014,.72),(.236,.282,.174,-.016,.71)],44)
loft(head,A,steel,[(.182,.291,.186,-.017,.76),(.202,.305,.19,-.017,.76),(.224,.304,.185,-.018,.76),(.239,.286,.175,-.018,.76)],48)
loft(head,R,jet,[(.207,.292,.177,-.018,.73),(.234,.294,.178,-.018,.71),(.249,.266,.16,-.018,.69)],48)
loft(head,L,'09161d',[(.225,.285,.169,-.018,.7),(.249,.276,.162,-.018,.67),(.262,.239,.142,-.018,.69),(.277,.175,.094,-.018,.73),(.28,.071,.047,-.018,.75)],48)
# Brim sweeps across the crown. Chip notches are inset into its front lip.
shape(head,H,sun,[(.133,0,.148,.258,.107),(.171,0,.138,.31,.129),(.194,0,.123,.303,.132),(.206,0,.093,.259,.115)],.59,32)
shape(head,R,dusk,[(.123,0,.174,.26,.084),(.136,0,.165,.283,.097),(.144,0,.166,.276,.096)],.57,32)
for j in range(3):tab(head,A,steel,(-.151+j*.03,.168,.267),(.012,.024,.007),.002)
for s in (-1,1):
    for mat,tint,x,r,d in [(R,coal,.301,.172,.051),(A,dusk,.344,.157,.028),(H,ivory,.361,.132,.029),(R,jet,.387,.096,.008),(A,brass,.395,.075,.014)]:
        spool(head,mat,tint,0,(0,-.013,-.024),[(s*x,r*.85),(s*(x+.005),r),(s*(x+d),r*.96)],28)
    for j in range(3):
        tab(head,A,dusk,(s*.409,-.044+j*.03,-.024),(.01,.014,.078),.001)
    # Rear seams lock the flight recorder stack.
    tab(head,A,steel,(s*.15,.021,-.228),(.03,.207,.034),.006)
    stud(head,(s*.218,-.175,.189),.013)
    f=Part('Fin')
    ys=.938 if s<0 else 1.072
    def vane(mat,col,points,z,w,bevel=.004):
        face(f,mat,col,[(s*x,y*ys) for x,y in points],z,w,bevel)
    vane(A,dusk,[(-.036,-.018),(.015,-.03),(.125,.313),(.108,.423),(.037,.397),(-.026,.127)],-.036,.073,.011)
    vane(H,ivory if s<0 else curry,[(-.032,.128),(.05,.4),(.106,.425),(.135,.407),(.103,.246),(.057,.111)],-.043,.104,.013)
    vane(R,jet,[(.007,.142),(.062,.36),(.094,.378),(.099,.358),(.055,.14)],.058,.01,.002)
    vane(G,sun,[(.025,.165),(.054,.297),(.069,.302),(.04,.165)],.069,.004,.001)
    vane(H,flag,[(.024,.329),(.111,.32),(.121,.35),(.034,.359)],.061,.012,.002)
    spool(f,A,steel,2,(0,0,0),[(-.052,.049),(-.04,.061),(.04,.06),(.052,.046)],20)
    stud(f,(0,0,.053),.028)
    append(f,('L' if s>0 else 'R')+'Fin')
for j in range(4):
    tab(head,R,jet,(0,.072-.036*j,-.249),(.202,.018,.024),.005)
tab(head,H,oxide,(0,.012,-.266),(.055,.196,.025),.008)
spool(head,A,brass,2,(.274,-.004,0),[(.148,.027),(.234,.035),(.278,.033)],20)
spool(head,A,dusk,2,(.274,-.004,0),[(.243,.042),(.259,.044),(.264,.037)],20)
append(head,'KiteHead')
glass=Part('Glass')
tab(glass,A,brass,(-.031,0,.01),(.102,.035,.038),.005)
spool(glass,A,steel,2,(0,0,0),[(0,.038),(.018,.041),(.025,.035)],20)
stud(glass,(0,0,.026),.019)
ring(glass,A,brass,2,(-.156,0,.013),[(-.018,.094),(-.017,.103),(-.01,.108),(.014,.108),(.019,.104),(.019,.096),(.013,.09),(-.015,.09)],36)
ring(glass,A,dusk,2,(-.156,0,.013),[(-.02,.089),(-.02,.093),(.021,.093),(.024,.088),(.023,.085),(-.018,.085)],36)
for k in range(4):
    x,y=cos(pi*.5*k),sin(pi*.5*k)
    tab(glass,G,curry,(-.156+x*.085,y*.085,.039),(.007+.018*abs(x),.007+.018*abs(y),.006),.002)
append(glass,'KiteGlass')
skin.finish()
# Luminous eyes and mouth share topology in every expression. The four
# shape keys can be mixed independently of the six armature clips.
def diodes(expression):
    part=Part('KiteLED')
    for s in (-1,1,0):
        def contour(t):
            if s==0:
                x,y,r=.021*t,-.093,.0067
                if expression=='Smile':x,y,r=.049*t,-.106+.022*t*t,.008
                if expression=='Focus':x,y=.018*t+.018,-.095+.006*t
                if expression=='Concern':x,y=.044*t,-.089-.018*t*t
            else:
                x,y,r=.112*s,-.006+.035*t,.023
                if expression=='Blink':x+=.044*t;y=-.021+.005*t*t;r=.008
                if expression=='Smile':x+=.04*t;y=.015-.035*t*t;r=.014
                if expression=='Focus':x+=.032*t;y=-.009+.016*t*s;r=.014
                if expression=='Concern':x+=.018*t;y=-.006-.021*t*s;r=.02
            return Vector((x,y,.288-.10*x*x-.21*y*y)),r
        pts=[]
        for j in range(17):
            t=max(-1,min(1,(j-8)/5))
            v,r=contour(t)
            tangent=(contour(t+.002)[0]-contour(t-.002)[0]).normalized()
            perp=Vector((tangent.y,-tangent.x,0)).normalized()
            kink=(j-8-5*t)*.49
            for k in range(10):
                alpha=k*tau/10
                pt=v+tangent*r*sin(kink)+perp*r*cos(alpha)*cos(kink)
                pt.z+=.006*sin(alpha)*cos(kink)
                pts.append(tuple(pt+joints['KiteHead'][0]))
        scope['solid'](part,pts,scope['link'](10,17),C,'94ffdc')
    return part
led=diodes('Base')
led.finish()
led.object.shape_key_add(name='Basis')
for expression in ('Blink','Smile','Focus','Concern'):
    key=led.object.shape_key_add(name=expression,from_mix=False)
    for p,v in zip(key.data,diodes(expression).verts):p.co=blender(v)

arm=bpy.data.armatures.new('KiteJoints')
rig=bpy.data.objects.new('KiteRig',arm)
sc.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for name,(pivot,parent) in joints.items():
    bone=arm.edit_bones.new(name)
    bone.head=blender(pivot)
    bone.tail=bone.head+Vector((0,0,.105))
    bone.roll=0
    if parent:bone.parent=arm.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
arm.display_type='STICK'
rig.show_in_front=False
for obj in (skin.object,led.object):
    obj.parent=rig
    mod=obj.modifiers.new('Skin','ARMATURE')
    mod.object=rig
    mod.use_deform_preserve_volume=False
for name,ids in groups.items():
    group=skin.object.vertex_groups.new(name=name)
    if ids:group.add(ids,1.,'REPLACE')
for i in range(loomstart,loomend):
    t=(skin.verts[i][1]-hip-.048)/.23
    t=max(.01,min(.99,t))
    for n,w in [('KiteHips',1.-t),('KiteSpine',t)]:
        skin.object.vertex_groups[n].add([i],w,'REPLACE')
led.object.vertex_groups.new(name='KiteHead').add(list(range(len(led.verts))),1.,'REPLACE')
rig.animation_data_create()
rest=Quaternion((1,0,0,0))
for pb in rig.pose.bones:pb.rotation_mode='QUATERNION'
def rot(name,pitch=0,yaw=0,roll=0):
    rig.pose.bones[name].rotation_quaternion=Euler((pitch,yaw,roll),'XYZ').to_quaternion()
def pulse(x,l,r):
    t=min(1.,max(0.,(x-l)/(r-l)))
    return t*t*(3.-2*t)
def animate(action,u):
    phase=tau*u
    walk=action=='Walk'
    wave=action=='Wave'
    work=action=='Work'
    nod=action=='Yes'
    veto=action=='No'
    greeting=(pulse(u,0,.246)-pulse(u,.726,1)) if wave else 0
    answer=(pulse(u,0,.18)-pulse(u,.735,1)) if nod or veto else 0
    breathe=.5-.5*cos(phase)
    bump=sin(phase*2)
    scan=sin(phase-.65)
    sweep=sin(phase*.5)
    lift=.009*breathe
    # In-place walk with a planted sole for the stance half, then toe-off.
    # Knee flex controls the change in height on idle and inspection takes.
    h=hip-.025+lift
    if walk:h=hip-.054+.02*sin(phase)**2
    if work:h=hip-.037+.009*bump
    rig.pose.bones['KiteHips'].location=(.018*sin(phase) if walk else .007*sin(phase),h-hip,0)
    rot('KiteHips',0,0,0)
    rot('KiteSpine',(.144+.044*bump if work else .016+.014*breathe)+answer*.068,.135*scan if work else .039*sin(phase)+(.143*cos(phase) if walk else 0)+greeting*.182,.017*sin(phase)+greeting*.1)
    rot('KiteHead',(.274+.108*scan if work else -.028+.044*bump)+(.396 if nod else .057)*answer*(.5-.5*cos(phase*2)),
        (.194*scan if work else .11*sin(phase))+(.43*answer*sin(phase*2) if veto else 0)-greeting*.284,
        -.036*cos(phase)-.116*greeting+.057*answer)
    rot('KiteGlass',0,0,0 if work else -1.53+.047*sin(phase))
    for s in (-1,1):
        side='L' if s>0 else 'R'
        th=phase+(pi if s<0 else 0)
        rot(side+'Fin',-.155+.06*cos(th)-.112*answer,0,-s*(.113+.062*sin(th*2)+.152*work+.254*answer+.206*greeting))
        upper=-.073+.064*sin(th)
        elbow=-.238-.08*cos(th)
        arm=s*(.084+.025*cos(th))
        sweeparm=s*.066
        forearm=s*.042
        if walk:upper=.439*cos(th);elbow=-.338+.124*sin(th)
        if work:
            upper=-.555-.093*sin(th*2)
            elbow=-1.145+.162*cos(th*2)
            sweeparm=-s*.33
            arm=s*.122
            forearm=-s*.133
        if wave and s<0:
            upper-=greeting*.406
            elbow-=greeting*.267
            arm-=greeting*1.83
            sweeparm-=greeting*.15
            forearm-=greeting*(.89+.44*sin(phase*3.1))
        if nod and s>0:elbow-=.91*answer
        rot(side+'Arm',upper,sweeparm,arm)
        rot(side+'Elbow',elbow,0,forearm)
        z=-.21*cos(th) if walk else 0
        y=h-ank-(max(0.,sin(th))**1.67*.115 if walk else 0)
        d=min(a+b,sqrt(y*y+z*z))
        q0=-math.atan2(z,y)-acos(min(1.,(a*a+d*d-b*b)/(2*a*d)))
        q1=pi-acos(max(-1.,min(1.,(a*a+b*b-d*d)/(2*a*b))))
        rot(side+'Hip',q0,0,.007*s)
        rot(side+'Knee',q1,0,0)
        rot(side+'Ankle',-q0-q1+(max(0.,sin(th))*.21 if walk else 0),s*.089,-s*.007)

for action,span in [('Idle',120),('Work',102),('Walk',32),('Wave',52),('Yes',38),('No',40)]:
    anim=bpy.data.actions.new(action)
    anim.use_fake_user=True
    rig.animation_data.action=anim
    for frame in range(0,span+1,2):
        animate(action,frame/span)
        for pb in rig.pose.bones:
            pb.keyframe_insert(data_path='rotation_quaternion',frame=frame+1,group=pb.name)
            if pb.name=='KiteHips':pb.keyframe_insert(data_path='location',frame=frame+1,group=pb.name)
rig.animation_data.action=bpy.data.actions['Idle']
sc.frame_start=1
sc.frame_end=121
sc.frame_set(1)
bpy.context.view_layer.update()
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        sh=area.spaces.active
        sh.shading.type='SOLID';sh.shading.color_type='VERTEX';sh.shading.show_cavity=True
        sh.overlay.show_overlays=False
        sh.region_3d.view_location=(0,0,1.079)
        sh.region_3d.view_distance=3.73
        sh.region_3d.view_rotation=Vector((-.38,1,-.15)).to_track_quat('-Z','Y')
sc['Artlab']='Kite / 06 / inspection'
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'Kite.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(dest/'Kite.glb'),export_format='GLB',export_animations=True,
        export_yup=True,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False,
        export_skins=True,export_morph=True,export_morph_animation=False,
        export_frame_range=False,export_animation_mode='ACTIONS',export_force_sampling=True)
doc,_=read(dest/'Kite.glb')
print('Kite',[(a['name'],len(a['channels'])) for a in doc['animations']],len(doc['skins']),[m.get('extras') for m in doc['meshes']])
