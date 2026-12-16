// Skiff walks the arc in alternating diagonals. Feet are planted in world
// coordinates so the same shot can be sampled in either direction.
import {Vector3} from 'three'
const {sin,cos,hypot,acos,atan2,PI,min,max}=Math
const mix=(a,b,t)=>a+(b-a)*t
const clamp=u=>min(1,max(0,u))
const ease=(q,a,b)=>{const u=clamp((q-a)/(b-a));return u*u*(3-2*u)}
const bell=(q,a,b)=>sin(PI*ease(q,a,b))
const hold=(q,a,b,c,d)=>ease(q,a,b)-ease(q,c,d)
const angle=u=>acos(max(-1,min(1,u)))
const scale=.936
const X=u=>mix(4.769,5.234,u)
const Z=u=>mix(5.95,6.17,u)+.049*sin(PI*u)
const heading=u=>mix(-.494,.848,u)

// Each pair covers the same path one half-step apart, with a pause to settle.
function plant(leg,u){
  const yaw=heading(u)
  const x=leg.sx*mix(.826,.804,u),z=leg.sz*mix(.614,.483,u)
  return {
    x:X(u)+scale*(x*cos(yaw)+z*sin(yaw)),
    z:Z(u)+scale*(z*cos(yaw)-x*sin(yaw)),
    yaw:yaw+atan2(leg.sx*.467,leg.sz*.37)
  }
}

export function makeSkiff(scene){
  const node=key=>scene.getObjectByName('Skiff'+key)
  const root=node(''),body=node('Body'),head=node('Head'),mast=node('Antenna')
  const arm=node('Arm'),grip=node('Grip')
  root.scale.setScalar(scale)
  // Double the standard service link for the station-height console. Both
  // pivots use exactly the stock bearing and the same painted hydraulic rod.
  const elbow=arm.clone(false)
  elbow.name='SkiffElbow'
  elbow.position.set(0,0,.309)
  for(const mesh of arm.children){
    if(mesh!==grip&&mesh.isMesh){
      const link=mesh.clone(false)
      link.name='Extended'+mesh.name
      elbow.add(link)
    }
  }
  arm.add(elbow)
  elbow.add(grip)
  const end=new Vector3(),target=new Vector3()
  const legs=Array.from({length:4},(_,i)=>{
    const sx=i%2?1:-1,sz=i<2?1:-1
    const leg={sx,sz,pair:sx===sz?1:0,upper:node('Upper'+i),lower:node('Lower'+i),pad:node('Foot'+i)}
    leg.anchors=Array.from({length:6},(_,k)=>plant(leg,ease(k,0,5)))
    return leg
  })
  const L=.309,r=hypot(.309,.082),seat=atan2(.082,.309)
  return ({t,q,call=0,look=0,reply=0,trick=0,grip:pin,verdict=0,proof=-1,waiting=0})=>{
    scene.worldToLocal(target.copy(pin))
    const p=t*1.57
    const journey=ease(q,.98,5.8)-ease(q,19,24.8)
    const phase=clamp((q-1)/4.78)*10-clamp((q-19)/5.7)*10
    // The operator releases the wheel once the sample stops. Indicate the
    // offending corner of the CRT, then look back towards the artist.
    const indicate=verdict<0?hold(proof,2.218,2.632,3.396,4.027):0
    const extend=hold(q,6.17,7,10.96,12.12)
    const contact=hold(q,6.85,7.49,10.62,11.3)
    const reach=hold(q,6.9,7.5,10.6,11.21)
    const rise=hold(q,5.61,6.41,11.56,12.49)
    const watch=hold(q,11.91,13.41,18.32,19.74)
    const work=hold(q,.04,.62,24.83,25.94)
    const gait=hold(q,1,1.46,5.34,5.78)+hold(q,19,19.53,24.18,24.7)
    const stride=sin(PI*phase)
    const brace=hold(trick,.12,.27,.68,.94)+hold(q,.03,.19,.68,1.02)+hold(q,16.3,16.89,17.8,18.55)
    const tap=bell(trick,.235,.42)+.7*bell(trick,.495,.645)
      +.72*bell(q,.15,.41)+.55*bell(q,.46,.74)
      +bell(q,16.9,17.31)+.75*bell(q,17.4,17.79)
    const thump=bell(trick,.414,.495)+.7*bell(trick,.645,.735)
      +.6*bell(q,.41,.486)+.51*bell(q,.74,.83)
      +bell(q,17.31,17.4)+.74*bell(q,17.79,17.9)
    const alert=call*(1-work)
    const yaw=heading(journey)
    const cy=cos(yaw),sy=sin(yaw)
    const shift=-.071*brace+.024*gait*stride
    // The short working arm borrows its stroke from the legs. Rise on four
    // dampers, move forward to latch, then lean back against the handle.
    const recoil=.048*bell(q,6.35,6.91)+.076*bell(q,11.02,12.11)
    const bx=X(journey)+cy*shift-recoil+.102*reach
    const bz=Z(journey)-sy*shift-.017*rise
    const height=.662+.013*sin(p*1.67)-.055*thump+.045*tap
      -.029*gait*stride*stride-.076*bell(q,5.18,5.87)-.048*bell(q,12.28,12.83)
      +.059*watch+.037*alert
    const by=mix(height,mix(.973,1.16,reach),rise)
    root.position.set(bx,0,bz)
    root.rotation.y=yaw
    body.position.set(0,by/scale,0)
    const focus=hold(q,4.0,5.34,11.71,12.74)
    const survey=hold(q,12.4,14.4,18.43,19.87)
    const ear=bell(trick,.02,.22)+bell(q,0,.26)+.6*bell(q,14.5,15.2)
    const glance=bell(t%7.5,.9,3.8)-.54*bell(t%7.5,5.6,7.3)
    const nod=bell(trick,.71,.887)+.86*bell(q,24.63,25.49)
    const report=hold(proof,2.168,2.467,3.8,4.04)
    const ahead=hold(q,.51,1.07,2.77,5.15)-hold(q,18.58,19.28,22.43,24.99)
    head.rotation.set(
      .045*sin(p)-.085*ear+.12*brace+.17*thump+.17*nod-.218*focus-.352*survey-.12*reply-.115*look+.217*report*max(0,verdict)*sin((proof-2.289)*8.34)+.134*waiting,
      (mix(.35*glance-.87*alert,.20,look))*(1-work)+.055*sin(p*.73)+.71*ahead-.25*ear+.28*brace+.27*focus+.236*survey+.50*reply-.833*report-.504*report*max(0,-verdict)*sin((proof-2.137)*10.11)-.327*waiting,
      .035*sin(2*p)+.104*ear-.087*focus-.06*reply,'YXZ')
    mast.rotation.set(-.057*sin(p*2)+.18*ear-.32*tap+.31*thump+.12*gait*stride-.32*rise,
      0,.05*sin(3*p)+.19*brace-.23*nod+.13*alert)

    // Elbow-up analytic solution in the plane through the bearing and grip.
    const dx=(target.x-bx)/scale-.269*cy-.433*sy
    const dz=(target.z-bz)/scale+.269*sy-.433*cy
    const dy=(target.y-by)/scale+.071
    const flat=hypot(dx,dz),dist=hypot(flat,dy)
    const elevation=atan2(dy,flat)+angle((dist*dist+L*L-r*r)/(2*L*dist))
    const bend=angle((dist*dist-L*L-r*r)/(2*L*r))
    const a=mix(mix(mix(-1.22+.054*sin(p)+.097*tap,1.008,extend),elevation,contact),.917,indicate)
    const b=mix(mix(mix(1.411+.04*sin(p)-.122*tap,.36,extend),elevation-bend,contact),.442,indicate)
    const az=mix(mix(.294-.11*extend,atan2(dx,dz)-yaw,contact),.384,indicate)
    arm.rotation.set(-a,az,0,'YXZ')
    elbow.rotation.set(seat+a-b,0,0)
    grip.rotation.set(b-seat,-(yaw+az)*extend,.066*cos(p)*(1-extend),'XYZ')
    for(let i=0;i<legs.length;i++){
      const {pair,upper,lower,pad,anchors}=legs[i]
      const n=clamp((phase-pair)/10)*5
      const j=min(4,Math.floor(n)),u=ease(n-j,.018,.49)
      const lift=sin(PI*u)
      const s=anchors[j],e=anchors[j+1]
      const x=(mix(s.x,e.x,u)-bx)/scale,z=(mix(s.z,e.z,u)-bz)/scale
      const stomp=i===1?tap:0
      const fx=cy*x-sy*z-upper.position.x
      const fz=sy*x+cy*z-upper.position.z+.15*stomp
      const fy=body.position.y-.006-.084-.022/scale-.127*lift-.224*stomp
      const turn=atan2(fx,fz),d=hypot(fx,fz)
      const knee=angle((d*d+fy*fy-.478**2-.741**2)/(2*.478*.741))
      const hip=-atan2(d,fy)-atan2(.741*sin(knee),.478+.741*cos(knee))
      upper.rotation.set(hip,turn,0,'YXZ')
      lower.rotation.set(knee,0,0)
      pad.rotation.set(-hip-knee+.127*stomp+.096*lift,mix(s.yaw,e.yaw,u)-turn-yaw,0,'XYZ')
    }
    return {gap:q>=7.5&&q<=10.6&&indicate===0?grip.getWorldPosition(end).distanceTo(pin):null}
  }
}
