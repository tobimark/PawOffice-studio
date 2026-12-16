// The reel librarian. All poses use the shot clock, including the two counter-rotating fans.
import { Matrix4, Quaternion, Vector3 } from 'three'

const {sin,cos,PI}=Math
function ease(t,a,b){
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return u*u*(3-2*u)
}
const span=(t,a,b,c,d)=>ease(t,a,b)-ease(t,c,d)
const pulse=(t,a,b)=>sin(PI*ease(t,a,b))
const mix=(a,b,u)=>a+(b-a)*u

// Two rigid links. The elbow folds away from the stem and the wrist keeps
// the opposing pads parallel to the handle's world Z axle throughout the pull.
function makeArmSolver(arm,fore,gripper){
  const a=fore.position.length(), b=gripper.position.length()
  const start=new Vector3(),end=new Vector3(),d=new Vector3(),pole=new Vector3()
  const hinge=new Vector3(),up=new Vector3(),front=new Vector3(),elbow=new Vector3()
  const base=new Quaternion(),shoulder=new Quaternion(),wrist=new Quaternion()
  const mat=new Matrix4()
  function basis(toward,from,out){
    up.subVectors(toward,from).normalize()
    front.crossVectors(hinge,up)
    return out.setFromRotationMatrix(mat.makeBasis(hinge,up,front))
  }
  return (target,blend,clear,inset,contact)=>{
    arm.parent.getWorldQuaternion(base)
    arm.getWorldPosition(start)
    end.copy(target)
    // Approach from above. The open fingers clear the bar before sliding sideways.
    end.y+=.157*clear
    end.x-=inset
    // Work in world dimensions, including the uniform scale of this particular rig.
    const scale=arm.parent.matrixWorld.getMaxScaleOnAxis()
    d.subVectors(end,start)
    const dist=Math.min((a+b)*scale-.0001,Math.max(Math.abs(a-b)*scale+.0001,d.length()))
    d.normalize()
    pole.set(-.84,-.64,-.25)
    hinge.crossVectors(d,pole).normalize()
    pole.crossVectors(hinge,d)
    const along=((a*a-b*b)*scale*scale+dist*dist)/(2*dist)
    const sag=Math.sqrt(Math.max(0,a*a*scale*scale-along*along))
    elbow.copy(start).addScaledVector(d,along).addScaledVector(pole,sag)
    basis(start,elbow,shoulder)
    basis(elbow,end,wrist)
    arm.quaternion.slerp(base.invert().multiply(shoulder),blend)
    fore.quaternion.slerp(shoulder.invert().multiply(wrist),blend)
    gripper.quaternion.slerp(wrist.invert(),blend)
    return contact?gripper.getWorldPosition(end).distanceTo(target):null
  }
}

export function makeWisp(scene){
  const node=key=>scene.getObjectByName('Wisp'+key)
  const hull=node(''),head=node('Head'),scope=node('Scope'),loom=node('Loom')
  const arm=node('Arm'),fore=node('Fore'),claw=node('Grip'),solve=makeArmSolver(arm,fore,claw)
  const reader=node('Reader'),bands=Array.from({length:15},(_,i)=>node('Band'+i))
  const pair=name=>[node(name+0),node(name+1)]
  const nozzles=pair('Lift'),rotors=pair('Rotor'),whips=pair('Antenna'),jaws=pair('Jaw')
  hull.scale.setScalar(.874)
  return ({t,read=0,call=0,ring=0,look=0,trick=0,grip})=>{
    const ping=pulse(trick,.043,.348)+.65*pulse(trick,.35,.623)
    const tune=span(trick,.038,.28,.756,.993)
    const hello=Math.max(call,look,tune)
    const reception=Math.max(.56*hello,ring,tune,read)
    const bob=sin(t*2.35)
    const survey=sin(t*1.17)
    const helloTurn=(1-read)*hello
    // Keep the lift servos stable while the jaws are on a fixed pin.
    // The head and twin fans remain free to answer a call during a read.
    const free=1-.825*ease(read,.5,.92)
    const x=-7.357+.045*survey*free+.989*read
    const y=1.727+(.053*bob-.131*ping+.041*hello)*free-.159*read
    const z=1.47+(.076*sin(t*1.56)+.136*tune)*free-1.024*read
    hull.position.set(x,y,z)
    const yaw=-.103+.21*survey*free-.731*read+.645*helloTurn
    hull.rotation.set(.021+(.036*bob+.129*ping)*free+.132*read,yaw,(.039*cos(1.12*t)+.088*ping)*free-.078*read,'YXZ')
    head.rotation.set(.04+.03*bob-.113*hello+.136*read,-.059+.107*sin(t*1.74)+.33*helloTurn+.127*reception*sin(t*4.67),-.035+.141*hello+.113*ping,'YXZ')
    scope.position.z=.088+.022*bob+.072*reception+.043*read
    scope.rotation.z=t*1.26+.57*reception
    loom.rotation.set(.078*sin(t*2.024)-.181*read,0,.101*survey-.233*read+.126*ping)

    const carrier=mix(.162*sin(t*1.52),.14*sin(t*8.15),reception)
    reader.position.x=carrier
    reader.scale.set(1+.36*ping,1+.39*reception+.45*read,1)
    for(let i=0;i<bands.length;i++){
      const peak=Math.exp(-.32*(i-7-carrier/.038)**2)
      const wave=.5+.5*sin(t*6.19+1.23*i)
      bands[i].scale.y=.28+.73*peak+.31*wave+reception*(1.68*wave+peak)
    }

    const reach=ease(read,.13,.92)
    for(let i=0;i<2;i++){
      const side=i*2-1
      nozzles[i].rotation.set(.838+.065*cos(t*2.06+i)-.524*read+.182*ping,
        -.16*side,-side*(.22+.151*reception+.062*sin(t*2.58+i))-.153*read,'YXZ')
      rotors[i].rotation.y=side*(8.1*t+3.1*read+1.22*reception)
      whips[i].rotation.set(-.247-.032*sin(t*4.41+i)-.31*read,0,
        -side*(.17+.024*sin(t*1.77)+.31*reception+.087*ping))
      jaws[i].rotation.z=side*mix(.048+.35*ping+.057*(1-cos(t*2.7)),1.039-.479*read,reach)
    }
    arm.rotation.set(.47+.076*bob+.259*read-.2*ping,0,.114+.188*tune)
    fore.rotation.set(-.991-.091*survey+.175*read-.214*ping,0,0)
    claw.rotation.set(.221-.28*ping,-.13,.03)
    return {gap:reach>0?solve(grip,reach,0,0,reach===1):null}
  }
}
