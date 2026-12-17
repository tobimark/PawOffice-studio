import * as T from 'three'
import {busy} from './roles.js'
const {cos,sin,atan2,hypot,sqrt,acos,PI}=Math
const clamp=T.MathUtils.clamp
const arc=(a,b)=>atan2(sin(b-a),cos(b-a))
const lerp=T.MathUtils.lerp

// Foot targets are in the lower deck's coordinate system. Never transport
// a planted boot with the root. Turning and reversing also consume steps.
export function walkway(stage,actor,land){
  const at=s=>actor.getObjectByName('Mica'+s)
  const root=at(''),spine=at('Spine')
  const road=new T.CatmullRomCurve3([
    [.963,10.32],[.915,9.21],[.224,8.448],[-1.42,7.625],[-2.282,6.63],[-2.295,5.336]
  ].map(p=>new T.Vector3(p[0],0,p[1])))
  const gait=road.getLength()
  const yaw0=-.139,yaw1=.663
  const p=new T.Vector3(),v=new T.Vector3(),q=new T.Quaternion(),Y=new T.Vector3(0,1,0)
  // Keep the pivot separate from the toe offset. Halfway between the two
  // rotating toes would pull the pelvis backwards every other pivot step.
  function mark(cx,cz,yaw,side){
    return {cx,cz,x:cx+.221*side*cos(yaw),z:cz-.221*side*sin(yaw),yaw}
  }
  function footprint(u,yaw,side){
    road.getPointAt(u,p)
    return mark(p.x,p.z,yaw,side)
  }
  const legs=[0,2].map((n,i)=>{
    const side=i*2-1,thigh=at('Thigh'+n),shin=at('Shin'+n),boot=at('Boot'+n)
    const b=new T.Box3()
    boot.traverse(m=>{if(m.isMesh){m.geometry.computeBoundingBox();b.union(m.geometry.boundingBox)}})
    return {thigh,shin,boot,upper:at('Upper'+n),side,pos:footprint(0,yaw0,side),
      heel:-b.min.y+.022,a:shin.position.length(),b:boot.position.length(),
      fa:atan2(-shin.position.z,-shin.position.y),fb:atan2(-boot.position.z,-boot.position.y)}
  })
  let progress=0,facing=yaw0,index=0,step=null,handle=null
  const exits=[]
  function reset(next){
    exits.length=0;handle=null
    progress=next?1:0;facing=next?yaw1:yaw0;step=null
    for(const leg of legs)leg.pos=footprint(progress,facing,leg.side)
  }
  // The original lever performance backs away after contact. Take ownership
  // of the feet before that part of the clip. Finish each pivot with *both*
  // boots on the new bearing before advancing, even on an interrupted cue.
  function rememberHandle(cue){
    const {x,z}=root.position,yaw=root.rotation.y
    // A replacement task can interrupt the approach with one boot aloft.
    // Resume from the actual planted foot instead of resetting both boots.
    const feet=cue>0&&cue<5.57?legs.map(({boot,side,heel})=>{
      actor.worldToLocal(boot.getWorldPosition(p))
      v.set(0,0,1).applyQuaternion(boot.getWorldQuaternion(q))
      return {x:p.x,z:p.z,cx:x,cz:z,yaw:atan2(v.x,v.z)-side*.096,lift:Math.max(0,p.y-heel)}
    }):null
    return {x,z,yaw,feet}
  }
  function leaveHandle({x,z,yaw,feet}){
    const table=road.getPointAt(1,p)
    const distance=hypot(table.x-x,table.z-z)
    if(distance<.001&&Math.abs(arc(yaw,yaw1))<.001)return
    if(feet)index=feet[0].lift>feet[1].lift?0:1
    legs.forEach((leg,i)=>{leg.pos=feet?.[i]||mark(x,z,yaw,leg.side)})
    function pivot(cx,cz,to){
      const d=arc(yaw,to),turns=Math.ceil(Math.abs(d)/.56)
      for(let j=1;j<=turns;j++)exits.push({cx,cz,angle:yaw+d*j/turns,period:.135})
      yaw+=d
      exits.push({cx,cz,angle:yaw,period:.135})
    }
    if(distance>.001){
      pivot(x,z,atan2(table.x-x,table.z-z))
      const steps=Math.ceil(distance/.28)
      for(let i=1;i<=steps+1;i++){
        const f=Math.min(1,i/steps)
        exits.push({cx:lerp(x,table.x,f),cz:lerp(z,table.z,f),angle:yaw,period:.186})
      }
    }
    pivot(table.x,table.z,yaw1)
  }
  function aligned(yaw){
    return Math.abs(arc(facing,yaw))<.001&&legs.every(l=>Math.abs(arc(l.pos.yaw,yaw))<.001)
  }
  function advance(dt,atTable){
    const end=atTable?1:0
    if(!step&&exits.length){
      const {cx,cz,angle,period}=exits.shift()
      const foot=legs[index++%2]
      step={foot,from:foot.pos,to:mark(cx,cz,angle,foot.side),angle,dest:1,t:0,period}
    }else if(!step){
      const sign=atTable?1:-1
      const u=clamp(progress+sign*.318/gait,0,1)
      road.getTangentAt(u,v)
      const want=progress!==end?atan2(sign*v.x,sign*v.z):atTable?yaw1:yaw0
      const d=arc(facing,want)
      const dest=Math.abs(d)>.73?progress:u
      const angle=facing+clamp(d,-.57,.57)
      if(progress===end&&aligned(want)){
        if(Math.abs(facing-want)>PI)reset(atTable)
        return true
      }
      const foot=legs[index++%2]
      step={foot,from:foot.pos,to:footprint(dest,angle,foot.side),angle,dest,t:0,period:dest===progress?.128:.205}
    }
    const a=step
    a.t=clamp(a.t+dt/a.period,0,1)
    const u=T.MathUtils.smoothstep(a.t,0,1)
    a.foot.pos={cx:lerp(a.from.cx,a.to.cx,u),cz:lerp(a.from.cz,a.to.cz,u),
      x:lerp(a.from.x,a.to.x,u),z:lerp(a.from.z,a.to.z,u),yaw:lerp(a.from.yaw,a.to.yaw,u)}
    if(a.t>=1){progress=a.dest;facing=a.angle;step=null;land?.()}
  }
  function tick(dt,job,lever,cue=-1){
    const atTable=busy(job)||lever
    const gripping=lever&&cue<18.65
    if(handle&&!gripping){leaveHandle(handle);handle=null}
    // Reaching progress 1 only places the leading foot. Do not hand the
    // root to the console pose until the trailing boot and turn are done.
    const settled=advance(dt,atTable)
    if(settled&&atTable&&(!lever||gripping)){
      if(gripping)handle=rememberHandle(cue)
      return
    }
    const [l,r]=legs.map(j=>j.pos)
    const x=(l.cx+r.cx)/2,z=(l.cz+r.cz)/2,yaw=(l.yaw+r.yaw)/2
    const air=step?sin(PI*step.t):0
    let h=Infinity
    for(const limb of legs){
      const {pos,a,b,heel,thigh}=limb
      const dx=pos.x-x,dz=pos.z-z
      limb.u=dx*cos(yaw)-dz*sin(yaw)-thigh.position.x
      limb.v=dx*sin(yaw)+dz*cos(yaw)
      const lift=step?.foot===limb?Math.max(.112*air,(step.from.lift||0)*(1-step.t)):0
      limb.y=heel+lift
      h=Math.min(h,limb.y+sqrt(Math.max(.02,(a+b-.024)**2-limb.u**2-limb.v**2))-thigh.position.y)
    }
    root.position.set(x,h,z);root.rotation.y=yaw
    for(const limb of legs){
      const {a,b,thigh,shin,boot,side,u,v,y,fa,fb}=limb
      const dy=h+thigh.position.y-y
      const knee=acos(clamp((dy*dy+u*u+v*v-a*a-b*b)/(2*a*b),-1,1))
      const hip=atan2(-v,hypot(u,dy))-atan2(b*sin(knee),a+b*cos(knee))
      thigh.rotation.set(hip-fa,0,atan2(u,dy),'ZXY')
      shin.rotation.set(knee+fa-fb,0,0)
      boot.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert()
        .multiply(q.setFromAxisAngle(Y,limb.pos.yaw-yaw+side*.096))
      limb.upper.rotation.x+=v*1.14
    }
    stage.ground({feet:legs.map(l=>l.boot),focus:spine})
  }
  return {tick,restore(job){reset(busy(job))},get home(){return !step&&progress===0&&aligned(yaw0)}}
}
