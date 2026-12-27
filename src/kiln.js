// Original fixed assembly tender. All anchors remain on the floor, only
// the upper turntable and its two actuators articulate. No locomotion.
import {MathUtils,BufferGeometry,Float32BufferAttribute,MeshBasicMaterial,Color} from 'three'
const {sin,PI}=Math
const smooth=(t,l,h)=>MathUtils.smoothstep(t,l,h)
const arc=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d))
// Keep the slatted optics of the original welding visor. Each strip can
// change length and elevation, from a sleepy arc to a compressed wedge.
function louvers(eye){
  const count=8,positions=new Float32Array(count*2*4*3),faces=[]
  for(let i=0;i<positions.length/3;i+=4)faces.push(i,i+1,i+2,i,i+2,i+3)
  const geo=new BufferGeometry()
  const p=new Float32BufferAttribute(positions,3)
  geo.setAttribute('position',p)
  geo.setIndex(faces)
  const light=new MeshBasicMaterial()
  const calm=new Color(0xffc15b),focus=new Color(0xffe6a3),hot=new Color(0xff4821)
  eye.geometry=geo
  eye.material=light
  eye.frustumCulled=false
  return (ready,strain,smile,refuse)=>{
    for(let i=0;i<count*2;i++){
      const s=i<count?-1:1,u=(i%count)/(count-1),k=2*u-1
      const x=s*(.061+.0215*(i%count))
      const y=(.019-.042*k*k)*(1-ready+smile*.76)+(.041*strain-.025*refuse)*k
      const h=.017+.007*(1-Math.abs(k))+ready*(.05-.019*k*k)*(1-.68*smile)-.028*strain*(1-u)
      const j=i*4
      p.setXYZ(j,x-.01085,y-h,0)
      p.setXYZ(j+1,x+.01085,y-h,0)
      p.setXYZ(j+2,x+.01085,y+h,0)
      p.setXYZ(j+3,x-.01085,y+h,0)
    }
    p.needsUpdate=true
    light.color.copy(calm).lerp(focus,ready).lerp(hot,strain).multiplyScalar(3.2+.67*strain)
  }
}
export function kiln(gltf){
  const node=name=>gltf.scene.getObjectByName('Kiln'+name)
  const turret=node('Turret'), ram=node('Ram'), head=node('Cab'), eye=node('Iris')
  const boom=node('Arm'),elbow=node('Elbow'),piston=node('Piston'),pitch=node('Pitch'),wrist=node('Wrist')
  const retracted=piston.position.z
  const a=node('JawA'),b=node('JawB')
  const light=louvers(eye)
  let state='idle',weight=0,duty=0,motion='',age=9,yaw=null,speed=0
  function set(value){
    if(value==='work'&&state!=='work')duty=0
    state=value
  }
  // A backwards seek in the atlas starts a new sample of the same state.
  // Keep the assigned state in sync with staff and clear just its history.
  function rewind(){
    weight=duty=turret.rotation.y=0
    motion=''
    age=9
  }
  function emote(name){motion=name;age=0}
  function tick(dt,t){
    age+=dt
    weight=MathUtils.damp(weight,state==='work'?1:0,5,dt)
    if(state==='work')duty+=dt
    const u=duty%4.6
    const ready=smooth(speed,.04,.62),strain=smooth(speed,.64,.965)
    const reach=weight*arc(u,.35,1.14,3.54,4.27)
    const close=weight*arc(u,1.25,1.6,3.35,3.68)
    const press=weight*(arc(u,.7,1.22,1.66,2.1)+arc(u,2.72,3.16,3.54,4.1))
    const turn=weight*arc(u,1.72,2.5,3.98,4.55)
    const ack=arc(age,0,.23,1.19,1.61)
    const wave=motion==='wave'?ack:0
    const yes=motion==='yes'?ack:0
    const no=motion==='no'?ack:0
    const inspect=motion==='inspect'?arc(age,0,.61,1.55,2.23):0
    const stretch=motion==='stretch'?arc(age,0,.68,1.53,2.23):0
    const beat=sin(age*PI*3.4)
    const rest=(1-weight)*(1-Math.max(ack,inspect,stretch))*(1-ready)
    const sweep=sin(2.28*t)*ready
    turret.rotation.y=MathUtils.damp(turret.rotation.y,(yaw??.27+.25*weight+.25*ready)+.18*sweep-turn*.18+.117*rest*sin(t*1.17)+.348*no*beat,5,dt)
    ram.position.y=.414+.019*sin(2.24*t)+.079*reach-.096*press+.093*wave+.066*yes*beat+.106*stretch-.056*inspect+.019*strain*sin(10*t)
    head.rotation.x=-.169+.063*rest*sin(t*2.52)+.229*press+.182*yes*(beat+1)-wave*.108+.241*inspect-.158*stretch
    head.rotation.z=.31*inspect-.181*stretch+.052*strain*sin(t*6.4)
    eye.position.x=.041*rest*sin(t*1.83)+.019*weight+.038*sweep+.051*inspect
    eye.position.y=.011*sin(t*1.36)-.019*press+.019*wave-.024*inspect
    const blink=(1-strain)*arc((t+.44)%4.8,0,.052,.082,.166)
    eye.scale.y=(1-.93*blink)*(1-.19*press-.26*no)
    eye.scale.x=1+.08*wave+.16*yes
    light(ready,strain,wave+yes,no)
    // Parallel shoulder and elbow pins. Keep gestures within the fork's
    // travel even if a tray starts moving halfway through a stretch.
    boom.rotation.x=.021+.082*rest*sin(t*1.5)+.46*reach+.112*press+.12*sweep+.328*inspect-.141*stretch+.096*wave*beat
    const bend=.517+.073*rest*sin(t*2.14)-.487*reach+.259*press-.99*wave-1.42*stretch-.472*inspect-.33*ready
    elbow.rotation.x=MathUtils.clamp(bend,-.95,Math.min(.59,.62-boom.rotation.x))
    // The rod stays coaxial with the barrel. Level the tool at the pin on
    // the end of the rod, then roll the chuck about its own spindle.
    piston.position.z=retracted+Math.max(.216*reach,.165*stretch,.143*inspect)
    pitch.rotation.x=-boom.rotation.x-elbow.rotation.x-.121
    wrist.rotation.z=wave*.424*beat+.944*stretch*sin(4*age)+.582*inspect*sin(5*age)
    // Damp the motor vibration as the pads meet their mechanical stop.
    const open=-.39-.198*wave*beat+.145*inspect*(1+beat)+.096*strain*sin(t*7.2)
    a.rotation.z=MathUtils.lerp(open,.012,close)
    b.rotation.z=-a.rotation.z
  }
  return {face:eye,set,rewind,emote,tick,aim(angle){yaw=angle},load(value){speed=MathUtils.clamp(value,0,1)}}
}
