import {Color,MathUtils,Vector3} from 'three'

const {damp,lerp,clamp,smoothstep:ease}=MathUtils
const {sin,cos,PI}=Math

// Keep the enamel and the drive nozzles untouched. The production GLB
// shares the iris material with the nozzles, so isolate just the ring once,
// before scene shader warm-up. No new lamp, mesh or fullscreen effect.
function eyeSignal(pip){
  const eye=pip.getObjectByName('PipOptics')
  const ring=eye?.children.find(n=>n.material?.name==='Aqua')
  if(!ring)return ()=>{}
  const glow=eye.children.find(n=>n.isSprite)?.material.color
  const lens=ring.material=ring.material.clone()
  const palette=(ink,fill,light)=>[new Color(ink),new Color(fill),new Color(light)]
  const aqua=[lens.emissive.clone(),lens.color.clone(),glow?.clone()]
  const amber=palette(0xffaf3e,0xd58432,0xffbd66)
  const copper=palette(0xff8728,0xbb6624,0xff9348)
  const fault=palette(0xfa5b3b,0xbd4336,0xff744f)
  let at=aqua,remaining=0
  return (guide,dt)=>{
    const wanted=guide?.fault?fault:!guide?.waiting||guide.iris==='original'?aqua:
      guide.iris==='copper'?copper:amber
    if(at!==wanted){remaining=.67;at=wanted}
    if(!remaining)return
    remaining=guide?.snap||!dt?0:Math.max(0,remaining-dt)
    const mix=remaining?1-Math.exp(-9*dt):1
    lens.emissive.lerp(at[0],mix)
    lens.color.lerp(at[1],mix)
    if(glow)glow.lerp(at[2],mix)
  }
}

// Keep the original A1 mesh and joint animation from projection(). Only the
// flight path changes. The invisible operator root drives all five costumes.
export function assistant({pip},driver){
  let lead,progress,attention=0,bank=0
  const flight=escort()
  const signal=eyeSignal(pip)
  function greet(s){
    // Let a roll finish before arming another one.
    if(s.t-s.lastSpin<1.42)return
    s.lastSpin=s.t
  }
  function tick(s,dt){
    const {t,spin=1}=s
    const {x,z}=driver.position
    // Project the curved walk onto the line joining the two stops. This
    // also works when a request is withdrawn and the operator turns back.
    const target=clamp(((.963-x)*3.258+(10.32-z)*4.984)/35.452,0,1)
    if(lead===undefined)lead=progress=target
    lead=damp(lead,target,12,dt)
    const before=progress
    progress=damp(progress,lead,12,dt)
    const p=progress
    const cross=ease(p,.15,.76)
    const depth=ease(p,.17,.94)
    // Climb before crossing the operator's shoulder. Pass above the sight
    // line from the approval camera, then descend on the left of the dais.
    const up=ease(p,.045,.30)-ease(p,.625,.904)
    const speed=dt>0?clamp((p-before)*4/dt,-1,1):0
    bank=damp(bank,speed,5,dt)
    attention=damp(attention,s.hover==='pip'?1:0,7,dt)
    const side=2*cross-1
    const glance=(1-attention)*(1-up)*(ease(t%9.53,4.52,5.27)-ease(t%9.53,5.95,6.83))
    const flip=sin(PI*spin),age=t-s.lastSpin
    const dip=age>=0&&age<.34?sin(PI*age/.34)**2:0
    pip.scale.setScalar(.92)
    pip.position.set(
      lerp(2.52,-3.49,cross)+.055*sin(t*.915),
      1.25+.079*sin(t*2.166)+2.92*up+.307*flip-.174*dip,
      lerp(10,4.51,depth)+.081*cos(t*.721)+.128*attention-.11*flip
    )
    pip.rotation.set(
      -.155+.063*sin(t*1.254)-.165*attention+.155*glance-.156*flip-.119*bank,
      side*(.195+.617*glance)+.09*sin(t*1.064)-.395*bank,
      -.054+.072*sin(t*1.647)+.179*bank+.12*attention+2*PI*spin,'YXZ'
    )
    const move=s.breaks?.paths.pip,a=s.breaks?.actions.pip
    if(move){
      pip.position.x+=move.x;pip.position.y+=move.y;pip.position.z+=move.z
      pip.rotation.y+=move.turn
    }
    if(a){
      const f=a.amount,beat=f*sin(a.u*PI*4)
      if(a.name==='yes')pip.rotation.x+=.42*beat
      if(a.name==='no')pip.rotation.y+=.76*beat
      if(a.name==='peek'){pip.position.z+=.43*f;pip.rotation.z-=.64*f}
      if(a.name==='bow'){pip.position.y-=.53*f;pip.rotation.x+=.84*f}
      if(a.name==='orbit'){
        pip.position.x-=.81*f;pip.position.z+=.58*beat
        pip.position.y+=.39*f;pip.rotation.z+=.38*beat
      }
    }
    signal(s.guide,dt)
    if(s.guide)flight.tick(pip,s.guide,t,dt,spin)
  }
  return {tick,greet,get flight(){return flight}}
}

// Camera clearance is measured from the real screen cut-outs. Keep the
// assistant beside a device and look towards it, never sit in front of it.
export const stops={
  desk:[-1.96,2.61,9.35,.48],
  halo:[2.735,1.12,4.65,-.91],
  screen:[-2.37,2.48,1.28,-1.06],
  rack:[5.14,2.54,1.76,.93],
  archive:[-4.18,1.88,1.88,-1.03],
  forge:[1.65,2.16,2.32,1.27],
  edit:[-4.23,1.83,5.25,-1.13],
  run:[4.17,1.34,5.93,1.12],
  rover:[-3.14,1.52,10.22,-1.03],
  kite:[2.89,1.10,10.18,1.08],
  report:[-2.92,2.64,9.32,.63]
}
const arc=(a,b)=>Math.atan2(sin(b-a),cos(b-a))
export function escort(){
  const current=new Vector3(),from=new Vector3(),dest=new Vector3(),vel=new Vector3(),tangent=new Vector3(),last=new Vector3()
  let mark='home',start=0,duration=0,yaw=0,tilt=0,started=false,high=0,roll=0
  let settled=true
  function tick(pip,guide,t,dt,spin=1){
    const goal=Object.hasOwn(stops,guide.target)?guide.target:'home'
    const stop=stops[goal]
    const base=pip.position
    const restYaw=pip.rotation.y
    if(!started){
      current.copy(base)
      yaw=restYaw
      started=true
    }
    if(stop){
      dest.fromArray(stop)
      dest.x+=.048*sin(1.47*t)
      dest.y+=.074*sin(2.64*t)+.042*sin(1.06*t)
      dest.z+=.054*cos(1.3*t)
    }else dest.copy(base)
    if(mark!==goal){
      mark=goal
      start=t
      from.copy(current)
      const length=from.distanceTo(dest)
      duration=guide.snap?0:clamp(.73+length*.163,.86,2.7)/(guide.speed||1)
      tangent.copy(vel).multiplyScalar(duration).clampLength(0,Math.min(length*.51,3.8))
      // The centre aisle has an open flight corridor above the projection.
      // Climb for lateral crossings even when the destination is moving.
      high=Math.max(from.y,dest.y,Math.min(3.82,Math.max(from.y,dest.y)+length*.43))
    }
    const u=duration?clamp((t-start)/duration,0,1):1
    // Bank into horizontal travel after liftoff. Keep an absolute cruise
    // height even when the moving shoulder target descends before arrival.
    const f=ease(u,.14,.86),air=sin(PI*u)**2
    const climb=ease(u,0,.34)*ease(1-u,0,.34)
    settled=u>=1
    last.copy(current)
    current.lerpVectors(from,dest,f).addScaledVector(tangent,u*(1-u)**2)
    current.y=lerp(current.y,high,climb)
    if(dt)vel.copy(current).sub(last).multiplyScalar(1/dt)
    const glance=ease(t%4.77,1.12,1.79)-ease(t%4.77,2.86,3.51)
    const wanted=stop?stop[3]*(.32+.67*glance):restYaw
    const bearing=wanted+arc(wanted,Math.atan2(vel.x,vel.z))*air*.74
    yaw+=arc(yaw,bearing)*(guide.snap?1:1-Math.exp(-7.3*dt))
    tilt=damp(tilt,clamp(-vel.y*.049,-.34,.29),7.1,dt)
    roll=damp(roll,clamp(-vel.x*.061,-.39,.39),6.4,dt)
    const nod=stop&&guide.waiting?sin(PI*clamp((t-start-duration)/.52,0,1))**2:0
    pip.position.copy(current)
    pip.rotation.x+=tilt+.24*nod+(stop?.077*glance:0)
    pip.rotation.y=yaw
    pip.rotation.z+=roll
    if(stop)pip.position.y+=.18*sin(PI*spin)
  }
  return {tick,get target(){return mark},get settled(){return settled}}
}
