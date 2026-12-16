// A and B have different link lengths. Author the performance as footprints and
// a task-space handle path so the two machines can operate the same equipment.
import {Vector3, Quaternion, Box3} from 'three'

const {PI,sin,cos,min,max,hypot,sqrt,acos,atan2}=Math
const mix=(a,b,h)=>a+(b-a)*h
const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
const ease=(t,a,b)=>smooth((t-a)/(b-a))
const arc=(t,a,b)=>sin(PI*ease(t,a,b))
const hold=(t,a,b,c,d)=>ease(t,a,b)-ease(t,c,d)
const knee=(a,b,d)=>acos(min(1,max(-1,(d*d-a*a-b*b)/(2*a*b))))
const split=(a,b,j)=>atan2(b*sin(j),a+b*cos(j))
const X=new Vector3(1,0,0),Y=new Vector3(0,1,0),Z=new Vector3(0,0,1)


// Each entry places just one boot. Pivot by opening the leading toe first.
function footprints(scale,relay){
  const home=relay?[-1.073,.603,.413]:[-2.295,5.336,.663]
  const end=[-1.647,5.551,1.614]
  const path=(p,yaw,w=0)=>[mix(home[0],end[0],p),mix(home[1],end[1],p),yaw,w]
  const out=[path(0,1.049,.036),path(.09,1.103,.021),path(.47,1.378),path(.798,1.437),end,end]
  const back=[path(.92,.923),path(.873,.812),path(.466,.812),path(.129,.714),home,home]
  const lists=[[],[]]
  const add=(line,start,duration,first)=>{
    const dt=duration/line.length
    line.forEach((v,i)=>lists[(first+i)%2].push({t0:start+dt*i,t1:start+dt*(i+.94),v}))
  }
  if(!relay){
    add(out,.991,4.578,1)
    add(back,19.12,5.55,0)
  }
  return (q,i)=>{
    const s=i*2-1
    let a=home,b=home,h=0,air=0
    for(const {t0,t1,v} of lists[i]){
      if(q<t0)break
      if(q<t1){
        h=ease(q,t0,t1);air=sin(PI*h);b=v
        break
      }
      a=b=v
    }
    const yaw=mix(a[2],b[2],h)
    const offset=s*scale*((relay?.204:.221)+mix(a[3]||0,b[3]||0,h)+.034*air+.028*Math.abs(b[2]-a[2])*air)
    return {
      x:mix(a[0],b[0],h)+offset*cos(yaw),z:mix(a[1],b[1],h)-offset*sin(yaw),yaw,
      air,tilt:.148*air*cos(PI*h),lift:air*(relay?.094:.107)
    }
  }
}

export function makeWalker(scene,animations,id){
  const relay=id==='Relay', scale=relay?.946:1
  const get=name=>scene.getObjectByName(name)
  const root=get('Mica'),spine=get('MicaSpine'),head=get('MicaHelm')
  const spineY=spine.position.y
  const steps=footprints(scale,relay)
  const handPoint=relay?new Vector3(.012,-.532,0):new Vector3(0,-.468,0)
  const joints=[0,2].map(n=>{
    const thigh=get('MicaThigh'+n),shin=get('MicaShin'+n),boot=get('MicaBoot'+n)
    const fore=get('MicaFore'+n),upper=get('MicaUpper'+n)
    const bounds=new Box3()
    boot.traverse(child=>{
      if(child.isMesh){
        child.geometry.computeBoundingBox()
        bounds.union(child.geometry.boundingBox)
      }
    })
    return {thigh,shin,boot,upper,fore,ear:get('Ear'+n),eye:get('MicaEye'+n),
      a:shin.position.length(),b:boot.position.length(),heel:-bounds.min.y,
      ah:atan2(-shin.position.z,-shin.position.y),bh:atan2(-boot.position.z,-boot.position.y)}
  })
  const axis=new Quaternion(),goal=new Quaternion(),local=new Vector3(),palm=new Vector3()
  const wrist=joints[0].fore.position
  const al=wrist.length(),bl=handPoint.length()
  const aa=atan2(wrist.x,-wrist.y),ba=atan2(handPoint.x,-handPoint.y)
  root.scale.setScalar(scale)
  return ({t,q,call=0,look=0,reply=0,trick=0,grip,press=0,drawing=0,study=0,point=0,high=0,ask=0,anticipate=0,blocked=0,accept=0,nod=0,focusLeft=0})=>{
    const active=hold(q,.02,.72,24.92,25.9)
    const attention=(1-active)*call
    const wave=hold(trick,.076,.298,.69,.917)*(1-active)
    const greeting=arc(trick,.098,.49)*(1-active)
    const ack=arc(q,.027,.93)
    const approach=hold(q,.43,1.71,5.13,5.96)
    const returnHome=hold(q,18.96,19.87,24.06,24.86)
    const lean=hold(q,5.69,7.17,10.64,12.41)
    const grasp=hold(q,5.86,7.47,10.61,12.04)
    const effort=lean*press
    const beacon=hold(q,9.78,12.96,18.14,19.61)
    const far=beacon*reply
    const breath=sin(t*(relay?1.76:2.07))
    const feet=[steps(q,0),steps(q,1)]
    const yaw=(feet[0].yaw+feet[1].yaw)/2
    const lateral=(feet[0].air-feet[1].air)*(relay?.024:.036)
    const px=(feet[0].x+feet[1].x)/2+lateral*cos(yaw)
    const pz=(feet[0].z+feet[1].z)/2-lateral*sin(yaw)
    const flex=.015+.012*active+.018*ack+.026*effort+.021*greeting
    let height=Infinity
    for(const [i,f] of feet.entries()){
      const {thigh,a,b,heel}=joints[i]
      const dx=(f.x-px)/scale,dz=(f.z-pz)/scale
      f.u=dx*cos(yaw)-dz*sin(yaw)-thigh.position.x
      f.v=dx*sin(yaw)+dz*cos(yaw)
      f.h=heel+f.lift+.022/scale
      height=min(height,f.h+sqrt(max(.01,(a+b-flex)**2-f.u*f.u-f.v*f.v))-thigh.position.y)
    }
    root.position.set(px,height*scale,pz)
    root.rotation.set(0,yaw,0)
    const swing=(feet[0].v-feet[1].v)*.84
    spine.position.y=spineY+.008*breath
    spine.rotation.set(.019+.013*breath+.055*(approach+returnHome)+.073*ack+.055*lean+.062*effort,
      -.087*swing-.068*lean+ .102*beacon-.079*wave+.605*point-.319*high-.232*ask+.633*blocked+.519*accept-.402*focusLeft,.012*sin(t*1.14)-.61*lateral-.038*lean,'YXZ')

    // At rest the two actors scan at different rates. Ears react before the
    // head and the head anticipates each change in direction.
    const eyesOnYou=max(ask,look,wave)*(1-active)
    const monitor=attention*(1-eyesOnYou)
    const glance=hold(q,.53,1.2,2.1,3.55)
    const homeLook=hold(q,18.56,19.38,20.23,21.32)
    const inspect=hold(q,4.76,6.43,9.7,11.8)
    const quiet=(1-active)*(1-eyesOnYou)
    head.rotation.set(
      -.026+.039*sin(1.48*t)+.18*ack+.187*greeting-.069*eyesOnYou+.234*monitor+
      (relay?.37:.265)*inspect-.266*beacon-.101*far+.088*returnHome+.276*drawing+.092*study-.077*ask+.15*anticipate+.098*Math.abs(point)-.264*high+.248*nod-.073*accept,
      (-.23+.151*sin(.82*t+.52))*quiet-.942*monitor-.048*eyesOnYou+.301*glance-
      .226*approach-.196*inspect+.165*beacon+.824*far-.578*homeLook+.268*returnHome+(relay?.814:-.683)*eyesOnYou+.339*study*(1-focusLeft)-.207*drawing+.945*point-.265*high+.154*ask+.918*blocked+1.33*accept-.983*focusLeft,
      -.047+.051*sin(1.2*t)+.93*lateral-(relay?.217:.141)*eyesOnYou+.129*attention+.127*far-.089*drawing-.027*study,
      'YXZ')
    const blink=1-.93*max(hold(t%4.83,1.438,1.509,1.537,1.609),hold(t%7.21,3.14,3.19,3.22,3.31))
    for(const [i,j] of joints.entries()){
      const {thigh,shin,boot,ear,eye,upper,fore,a,b,ah,bh}=j
      const side=i*2-1,f=feet[i]
      const dy=height+thigh.position.y-f.h
      const k=knee(a,b,hypot(f.u,dy,f.v))
      const hip=atan2(-f.v,hypot(f.u,dy))-split(a,b,k)
      thigh.rotation.set(hip-ah,0,atan2(f.u,dy),'ZXY')
      shin.rotation.set(k+ah-bh,0,0)
      boot.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert()
        .multiply(axis.setFromAxisAngle(Y,f.yaw-yaw+side*.096)).multiply(axis.setFromAxisAngle(X,f.tilt))
      eye.scale.y=blink*(1-.171*lean-.183*greeting-.089*attention)
      const twitch=max(0,sin(t*3.2+i*.71))**17
      ear.rotation.set(0,.098*side*attention,-side*(.015+.025*sin(2*t+i)+.102*twitch+
        .344*ack+.207*wave+.243*attention+.145*lean+.184*far))
      const salute=i===0?wave:0
      const flutter=salute*sin(PI*trick*(relay?5:7))
      const check=i===1&&relay?hold(q,.143,.582,1.08,1.86)+hold(q,13.07,14.01,16.71,17.92):0
      upper.rotation.set(-.082+.84*side*swing-.13*salute-.134*check+.133*lean,0,
        side*(.122+.016*breath+.047*approach)-(relay?1.174:1.701)*salute-.129*flutter+.155*check)
      fore.rotation.set(-.322-.079*sin(1.91*t+i)-.54*salute-1.471*check,-.515*check,
        -.035*side-1.001*salute-.268*flutter-.609*check)
      // One open palm offers a decision to the viewer. During delegation,
      // the shoulders lead a sweep toward the selected work area.
      const lead=max(0,side*point)
      upper.rotation.x-=.632*lead+.159*high*lead
      upper.rotation.z+=side*(.817+.438*high)*lead
      fore.rotation.z+=side*.2*lead
      fore.rotation.x-=.216*lead
      if(i===1){
        upper.rotation.x-=ask*.887
        upper.rotation.z+=ask*.457
        fore.rotation.x-=ask*.684
        fore.rotation.y+=ask*.362
        fore.rotation.z+=ask*.176
      }
    }
    let gap=null
    const reach=relay?drawing:grasp
    if(reach>0){
      // Transform the actual handle into the shoulder frame. The elbow pivots
      // are not collinear on either model, so undo both factory offsets.
      const {upper,fore}=joints[0]
      spine.worldToLocal(local.copy(grip)).sub(upper.position)
      const k=-knee(al,bl,local.length())
      const h=atan2(-hypot(local.x,local.z),-local.y)-split(al,bl,k)
      goal.setFromAxisAngle(Y,atan2(local.x,local.z)).multiply(axis.setFromAxisAngle(X,h))
        .multiply(axis.setFromAxisAngle(Z,-aa))
      upper.quaternion.slerp(goal,reach)
      goal.setFromAxisAngle(Z,aa).multiply(axis.setFromAxisAngle(X,k)).multiply(axis.setFromAxisAngle(Z,-ba))
      fore.quaternion.slerp(goal,reach)
      if(reach===1)gap=fore.localToWorld(palm.copy(handPoint)).distanceTo(grip)
    }
    return {gap}
  }
}
