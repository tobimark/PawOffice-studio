walk_frames=156


def walk_targets(frame):
    """Return planted boot targets in deck space for an out-and-back walk."""
    # Each straight section uses three steps: enter, pass and collect.
    # All longitudinal motion happens between the turns, with both feet
    # pointing down the path. Settle briefly before and after each pivot.
    distance=.60
    boots=[]
    weight=0.
    for s in (-1,1):
        i=0 if s<0 else 1
        advance=swing=bearing=0.
        for start,direction in [(6,1),(81,-1)]:
            for step in range(i,3,2):
                begin=start+step*8
                p=pulse(frame,begin,begin+8)
                advance+=direction*distance*(1 if i else .5)*p
                swing+=sin(pi*p)
        # Inside foot opens first. Alternating boots describe short arcs
        # about the same centre. The last foot closes to the new bearing.
        for start in [33,108]:
            for step in range(1-i,8,2):
                begin=start+step*5
                p=pulse(frame,begin,begin+5)
                after=min(step+1,7)
                before=max(step-1,0)
                bearing+=pi*(after-before)*p/7
                swing+=.67*sin(pi*p)
        radius=.251+.023*swing
        boots.append((s*radius*cos(bearing),advance-s*radius*sin(bearing),bearing,swing))
        weight-=s*swing
    yaw=(boots[0][2]+boots[1][2])*.5
    # The legs, not a compensating spin on the stationary boots, take the
    # full heading change. Let the optics lead the shoulders into each turn.
    lead=sum(pulse(frame,a-6,a+6)-pulse(frame,a+24,a+40) for a in (33,108))
    advance=distance*(pulse(frame,6,30)-pulse(frame,81,105))
    return boots,weight,yaw,advance,lead


def animate(action,u):
    """Bake in Morph's Y-up joint space, with the camera on the +Z side."""
    from mathutils import Matrix

    def q(pitch=0,yaw=0,roll=0):
        return Euler((pitch,yaw,roll),'XYZ').to_quaternion()

    def hold(a,b,c,d):
        return pulse(u,a,b)-pulse(u,c,d)

    phase=tau*u
    breath=.5-.5*cos(phase)
    sway=sin(phase)
    echo=sin(phase*2)
    walk=action=='Walk'
    preview=action=='Plan'
    waving=action=='Wave'
    work=1. if action=='Work' else hold(.026,.226,.79,.992) if preview else 0.
    open_map=hold(.23,.40,.63,.79) if preview else 1.
    visor=hold(.116,.238,.735,.865) if preview else work
    wave=hold(.032,.285,.70,.976) if waving else 0.
    wave_beat=hold(.205,.324,.636,.769)*sin((u-.24)*tau*4) if waving else 0.
    agree=(hold(.105,.282,.312,.495)+.69*hold(.51,.641,.672,.884)) if action=='Yes' else 0.
    refuse=(hold(.066,.216,.233,.405)-hold(.302,.484,.528,.708)+
            .46*hold(.618,.768,.786,.946)) if action=='No' else 0.

    boots=[(-.251,0.,0.,0.),(.251,0.,0.,0.)]
    weight=heading=advance=lead=0.
    if walk:
        boots,weight,heading,advance,lead=walk_targets(u*walk_frames)
    ch,sh=cos(heading),sin(heading)
    stride=((boots[0][0]-boots[1][0])*sh+(boots[0][1]-boots[1][1])*ch)/.30
    up=.008*breath if not walk else .019*abs(weight)-.031*hold(0,.052,.946,1)
    shift=.007*sway+.049*weight-.018*wave
    dip=-.028+up-.025*work-.023*agree-.009*abs(refuse)
    pelvis=V((shift*ch,1.161+dip,advance-shift*sh))
    pbone('Base').location=(pelvis.x,dip,pelvis.z)
    rot('Base',0,heading)
    for (s,side),(bx,bz,bearing,swing) in zip([(-1,'L'),(1,'R')],boots):
        # Rotate the plane of the knee to account for lateral weight shift,
        # then solve the two unequal links in that plane.
        a,b=.490,.486
        ankle=.185+.092*swing
        drop=pelvis.y-ankle
        ahead=bx*sh+(bz-advance)*ch
        lateral=bx*ch-(bz-advance)*sh-shift-.251*s
        bank=math.atan2(lateral,drop)
        vertical=math.hypot(drop,lateral)
        d=math.hypot(vertical,ahead)
        if d>a+b+.00001:raise ValueError((action,u,side,'overextended leg',d))
        hip=-math.atan2(ahead,vertical)-math.acos(min(1,(a*a+d*d-b*b)/(2*a*d)))
        knee=math.acos(max(-1,min(1,(d*d-a*a-b*b)/(2*a*b))))
        rot('Thigh'+side,hip,0,bank)
        rot('Shin'+side,knee)
        sole=q(.063*swing,bearing-heading+s*.073)
        pbone('Foot'+side).rotation_quaternion=q(hip+knee,0,bank).inverted() @ sole

    # Let the eyes lead the scan. The loupe closes after the shoulders start
    # lifting, then unlocks before the plan folds away.
    scan=sin(phase*2-.68)
    pitch=.022+.012*breath+.083*work+.056*agree+.032*stride
    yaw=.029*sway+.063*wave+.095*refuse-.118*stride+.041*scan*work+.147*lead
    lean=.013*sway+.057*wave-.042*weight-.027*work*echo
    rot('Spine',pitch,yaw,lean)
    spine=q(pitch,yaw,lean)
    salute=hold(.166,.278,.303,.451) if waving else 0.
    rot('Head',-.136+.024*echo+.278*agree+.117*salute+work*(.364+.037*cos(phase*2)),
        .091*sway*(1-work)+.407*refuse-.131*wave+work*(.193*scan-.025)+.329*lead,
        -.016*breath-.132*wave-.062*refuse+.026*echo*work)
    rot('Visor',-1.10+1.10*visor)

    for s,side in [(-1,'L'),(1,'R')]:
        # Slight splay keeps the fingers clear of the hip and knee guards.
        # Fold the port elbow in before it sweeps past the survey desk.
        tuck=hold(101/walk_frames,114/walk_frames,139/walk_frames,153/walk_frames) if walk and s<0 else 0.
        upper=q(.064+.031*echo-s*.284*stride,s*.037,s*(.16+.023*breath-.146*tuck))
        lower=q(-.367-.044*sway+.084*s*stride-.055*tuck)
        hand=q(.155+.022*echo,.044*s,-s*.058)
        squeeze=.028+.027*breath

        if s>0 and waving:
            # Shoulder winds up first, then the forearm, then two pinches.
            upper=upper.slerp(q(-.53,.575,.853+.057*wave_beat),wave)
            lower=lower.slerp(q(-1.952+.068*wave_beat),hold(.08,.291,.705,.922))
            palm=q(-.14,-.095,2.95+.40*wave_beat)
            hand=hand.slerp((spine @ upper @ lower).inverted() @ palm,
                            hold(.182,.314,.675,.813))
            squeeze+=.169*(hold(.278,.355,.383,.442)+hold(.482,.559,.585,.659))-.041*wave

        if work:
            # Place the centre of each jaw exactly on the projected paper's
            # edge. Solve wrist position after removing the 21 cm tool offset.
            half=.255+open_map*(.22+.031*cos(phase*2))
            edge=V((s*half+.024*sway,
                    1.434+.013*echo+s*(.031+.019*sway),
                    .688+.026*cos(phase)+s*.041*echo))
            palm=q(-.398+.059*echo,.05*scan,-s*1.286+.044*sway)
            wrist=edge-palm @ V((0,-.21,0))
            # Work in spine space. The elbow pole holds clear of both the
            # rib cage and the paper while the pitch hinge stays single-axis.
            shoulder=V((s*.577,.630,0))
            delta=spine.inverted() @ (wrist-pelvis-V((0,.109,0)))-shoulder
            along=delta.normalized()
            pole=V((s*.714,-1,-.333))
            outward=(pole-along*along.dot(pole)).normalized()
            half_bend=math.acos(min(1,delta.length/1.004))
            y=-(along*cos(half_bend)+outward*sin(half_bend))
            z=along*sin(half_bend)-outward*cos(half_bend)
            arm=Matrix((y.cross(z),y,z)).transposed().to_quaternion()
            elbow=q(-2*half_bend)
            upper=upper.slerp(arm,work)
            lower=lower.slerp(elbow,work)
            hand=hand.slerp((spine @ arm @ elbow).inverted() @ palm,work)
            squeeze+=work*(.095+.014*s*scan)

        pbone('Arm'+side).rotation_quaternion=upper
        pbone('Elbow'+side).rotation_quaternion=lower
        pbone('Wrist'+side).rotation_quaternion=hand
        rot('GripA'+side,0,0,squeeze)
        rot('GripB'+side,0,0,-squeeze)


for action,span in [('Idle',138),('Work',108),('Plan',138),('Walk',walk_frames),
                    ('Wave',66),('Yes',42),('No',48)]:
    take=bpy.data.actions.new(action)
    take.use_fake_user=True
    rig.animation_data.action=take
    previous={}
    for frame in range(span+1):
        animate(action,frame/span)
        for pb in rig.pose.bones:
            # Equivalent quaternion signs must stay continuous for Blender's
            # component curves, especially as the wrist turns to face inwards.
            orientation=pb.rotation_quaternion
            if frame and orientation.dot(previous[pb.name])<0:orientation.negate()
            previous[pb.name]=orientation.copy()
            pb.keyframe_insert(data_path='rotation_quaternion',frame=frame+1,group=pb.name)
        pbone('Base').keyframe_insert(data_path='location',frame=frame+1,group='MorphBase')
