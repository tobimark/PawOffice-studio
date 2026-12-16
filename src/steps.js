import {MathUtils,Quaternion,Vector3} from 'three'
const {sqrt,atan2,acos,hypot,sin,cos,min}=Math
const safe=x=>MathUtils.clamp(x,-1,1)

// The exported short Walk returns to its starting point. For travel use
// the same two-link leg dimensions, this time with fixed deck footprints.
export function fittingWalk(scene){
  const node=key=>scene.getObjectByName('Morph'+key)
  const hips=node('Base'),spine=node('Spine'),head=node('Head')
  const vertical=new Vector3(0,1,0),q=new Quaternion()
  const legs=['L','R'].map((suffix,i)=>{
    const get=part=>node(part+suffix)
    const hip=get('Thigh'),knee=get('Shin'),foot=get('Foot')
    return {i,side:i?1:-1,hip,knee,foot,arm:get('Arm'),a:knee.position.length(),b:foot.position.length()}
  })
  return path=>{
    if(!path)return
    const gait=path.stride*(path.phase==='forward'?1:.27)
    hips.position.x-=.049*path.stride
    // Lower the pelvis before reaching; the stance leg must not stretch.
    for(const l of legs){
      const f=path.foot(l.i,l.hip.position.x,0)
      l.x=f.x-l.hip.position.x-hips.position.x
      l.z=f.z-hips.position.z
      l.y=.185+.119*f.lift
      l.turn=f.yaw
      const length=l.a+l.b-.009
      hips.position.y=min(hips.position.y,l.y+sqrt(Math.max(.12,length*length-l.x*l.x-l.z*l.z)))
    }
    for(const {a,b,x,y,z,turn,side,hip,knee,foot,arm} of legs){
      const drop=hips.position.y-y
      const bend=acos(safe((drop*drop+z*z+x*x-a*a-b*b)/(2*a*b)))
      const pitch=-atan2(z,hypot(x,drop))-atan2(b*sin(bend),a+b*cos(bend))
      hip.rotation.set(pitch,0,atan2(x,drop),'ZXY')
      knee.rotation.set(bend,0,0)
      foot.quaternion.copy(hip.quaternion).multiply(knee.quaternion).invert()
        .multiply(q.setFromAxisAngle(vertical,turn+.073*side))
      arm.rotation.x+=side*.36*gait
    }
    spine.rotation.y+=.21*path.look-.088*gait
    spine.rotation.x+=.056*path.walk
    head.rotation.y+=.48*path.look
  }
}

// The four stock arms have distinct socket positions. Each diagonal pair
// reaches its next pads together while the other pair supports the chassis.
export function crabWalk(scene){
  const node=name=>scene.getObjectByName('Skiff'+name)
  const root=node(''),body=node('Body'),arm=node('Arm'),mast=node('Antenna'),head=node('Head'),claw=node('Grip')
  const legs=Array.from({length:4},(_,i)=>({
    sx:i%2?1:-1,sz:i<2?1:-1,upper:node('Upper'+i),lower:node('Lower'+i),pad:node('Foot'+i)
  }))
  return (path,action)=>{
    if(!action&&!path)return
    const {name,amount:m=0,u=0}=action||{}
    const beat=m*sin(13*u),alert=name==='peek'?m:0,salute=name==='salute'?m:0
    const bob=name==='spring'?m*(-.064-.103*cos(4*Math.PI*u)):0
    head.rotation.y+=(name==='no'?.62*beat:0)+alert*.51*sin(u*6)
    head.rotation.x+=(name==='yes'?.41*beat:0)-alert*.31-.24*salute
    mast.rotation.z+=.49*salute-.71*bob
    arm.rotation.x-=.88*salute
    claw.rotation.z+=.97*salute*sin(19*u)
    if(!path&&!bob&&!alert)return
    const scale=root.scale.x
    if(path){
      root.position.x+=path.x;root.position.z+=path.z
      root.rotation.y=path.yaw
      head.rotation.y-=.34*path.u
      head.rotation.x-=.16*path.u
    }
    body.position.y+=bob+.156*alert-(path ? .035*path.stride**2 : 0)
    for(const {sx,sz,upper,lower,pad} of legs){
      const x=scale*.826*sx,z=scale*.614*sz
      const f=path?.foot(sx===sz?1:0,x,z)??{x,z,lift:0,yaw:0}
      if(name==='wave'&&sx===1&&sz===1){
        const pulse=at=>Math.sin(Math.PI*MathUtils.smoothstep(action.t,at-.33,at))
        const tap=pulse(1.73)+.71*pulse(2.14)
        f.lift+=tap*1.35;f.z+=.128*tap
      }
      const dx=f.x/scale-upper.position.x,dz=f.z/scale-upper.position.z
      const dy=body.position.y-.006-.084-.022/scale-.164*f.lift
      const turn=atan2(dx,dz),d=hypot(dx,dz)
      const knee=acos(safe((d*d+dy*dy-.478**2-.741**2)/(2*.478*.741)))
      const hip=-atan2(d,dy)-atan2(.741*sin(knee),.478+.741*cos(knee))
      upper.rotation.set(hip,turn,0,'YXZ')
      lower.rotation.set(knee,0,0)
      pad.rotation.set(-hip-knee+.096*f.lift,atan2(sx*.467,sz*.37)+f.yaw-turn,0,'XYZ')
    }
  }
}
