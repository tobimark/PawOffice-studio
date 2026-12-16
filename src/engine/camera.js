import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {rise} from './projection.js'

// Position, attention point, vertical field of view. Each work area has clear
// space around the active wrist. The exterior looks through the real glazing.
export const shots={
  home:[-.936,3.027,13.684,-.331,.942,5.234,28.624],
  room:[-1.087,6.867,20.281,-.072,.941,3.324,35.132],
  team:[-4.011,4.544,10.347,-6.295,1.107,3.727,35.537],
  archive:[-8.096,2.359,4.299,-7.091,1.79,.187,45.627],
  edit:[-5.144,4.059,8.984,-5.656,.791,5.169,35.044],
  cafe:[-4.922,1.925,4.312,-4.044,1.601,.091,48.397],
  screen:[-3.935,2.762,2.914,-4.541,2.522,-.892,31.31],
  cookie:[-2.643,1.924,1.605,-3.982,1.183,.088,26.576],
  print:[3.546,2.587,6.566,6.204,1.301,.452,36.38],
  run:[4.223,2.962,10.095,5.808,.384,6.138,36.38],
  operator:[.102,1.894,10.565,-.891,.706,5.463,33.478],
  lens:[.847,1.85,8.059,.063,1.065,5.142,35.102],
  sky:[.44,2.597,-.019,-.237,2.584,-8,52.164],
  window:[.227,2.68,6.875,.174,2.469,-1.815,35.428],
  cast:[.204,2.037,.946,-.158,2.562,-5.183,46.804],
  inside:[.621,1.203,8.107,.197,1.532,5.185,49.627]
}
const V=(...a)=>new T.Vector3(...a)
const width=16/9
const ln=T.MathUtils.lerp
const angle=(normal,aspect)=>{
  // Keep the entire right-wall monitor, including its upper lip, in a
  // wide browser window. Regular 16:9 and taller shots retain their FOV.
  const fit=T.MathUtils.clamp(width/aspect,.94,2.81)
  return 360*Math.atan(Math.tan(Math.PI*normal/360)*fit)/Math.PI
}

export function framing(stage,canvas,s){
  const {camera,focus,lens}=stage
  const orbit=new OrbitControls(camera,canvas)
  orbit.enableDamping=true;orbit.dampingFactor=.108
  orbit.enablePan=false;orbit.zoomSpeed=.92;orbit.rotateSpeed=.438
  orbit.maxPolarAngle=Math.PI*.529
  orbit.minPolarAngle=.393
  orbit.minAzimuthAngle=-1.321;orbit.maxAzimuthAngle=1.321
  orbit.minDistance=1.285;orbit.maxDistance=23.787
  let flight=null,name='home',custom=false,alt=false,normal=shots.home[6]
  function frame(next,duration=1){
    name=next
    const a=shots[next]
    custom=false
    const end=V(...a.slice(0,3)),look=V(...a.slice(3,6))
    const distance=camera.position.distanceTo(end)
    // Rise gently past the central table on long lateral journeys.
    const lateral=Math.abs(camera.position.x-end.x)
    // Duck under the green shade over the artist's desk when approaching
    // the reader from the pair of workstations.
    const clearance=next==='archive'?-.527:next==='team'?1.092:Math.min(1.293,.158*lateral)
    flight={from:camera.position.clone(),to:end,source:orbit.target.clone(),look,normal,goal:a[6],
      arc:distance>3?clearance:0,back:lateral>5.5?1.312:0,u:0,duration}
    orbit.enableDamping=false
    orbit.update()
    orbit.enableDamping=true
    orbit.minDistance=next==='inside'||next==='lens'?.986:next==='room'?3.741:1.524
    orbit.maxDistance=next==='room'?24.667:next==='inside'?4.157:next==='sky'||next==='cast'?12.974:21.778
    orbit.maxAzimuthAngle=next==='room'?.583:1.334
    orbit.minAzimuthAngle=-orbit.maxAzimuthAngle
    if(!duration)update(0)
  }
  function update(d){
    if(flight){
      const f=flight
      f.u=Math.min(1,f.duration?f.u+d/f.duration:1)
      const m=rise(f.u,0,1)
      camera.position.lerpVectors(f.from,f.to,m)
      const bump=Math.sin(m*Math.PI)
      camera.position.y+=bump*f.arc
      camera.position.z+=bump*f.back
      orbit.target.lerpVectors(f.source,f.look,m)
      normal=ln(f.normal,f.goal,m)
      camera.fov=angle(normal,camera.aspect);camera.updateProjectionMatrix()
      camera.lookAt(orbit.target)
      if(f.u===1)flight=null
    }else if(!custom){
      if(name==='cast'&&s.shore){
        orbit.target.x=(.5-s.shore)*3.327
        orbit.target.y=2.558+.146*Math.cos(4*s.shore)
      }
      orbit.update(d)
    }
    const distance=orbit.target.distanceTo(camera.position)
    focus.value=distance+(name==='room'?-.418:name==='team'?1.028:0)
    lens.weight.value=name==='room'?.469:name==='inside'?.063:name==='cast'||name==='sky'?.213:1
    const dive=name==='inside'?1:0
    s.dive=T.MathUtils.clamp(s.dive+(dive?1:-1)*d*.948,0,1)
    lens.fade.value=.958*(1-rise(Math.abs(s.dive-.62),0,.211))
    camera.updateMatrixWorld()
  }
  function aim(next,duration){
    if(s.phase==='idle')alt=false
    if(!alt)frame(next,duration)
  }
  function wide(){
    alt=!alt
    frame(alt?'room':s.shot,.953)
  }
  const manual=()=>{
    if(s.paused)return
    flight=null
    custom=true
    s.explored=true
  }
  let down=null
  canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]},true)
  canvas.addEventListener('pointermove',e=>{
    if(down&&e.buttons&&Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)manual()
  },true)
  canvas.addEventListener('wheel',manual,{passive:true,capture:true})
  const clear=()=>{down=null}
  window.addEventListener('pointerup',clear)
  window.addEventListener('pointercancel',clear)
  function tick(d){
    orbit.enabled=!s.paused&&!s.hold
    if(custom&&!flight&&!s.paused)orbit.update(d)
    update(d)
  }
  function resize(){
    stage.resize(innerWidth,innerHeight,s.pixel)
    camera.fov=angle(normal,camera.aspect)
    camera.updateProjectionMatrix()
  }
  function cam(x,y,z,a,b,c,fov=33,pixel=s.pixel){
    custom=true;flight=null
    orbit.target.set(a,b,c)
    camera.position.set(x,y,z)
    normal=fov
    s.pixel=pixel
    resize()
    camera.lookAt(orbit.target);camera.updateMatrixWorld()
    focus.value=camera.position.distanceTo(orbit.target)
  }
  resize()
  frame('home',0)
  return {orbit,resize,cam,tick,aim,wide,get name(){return name},get wideView(){return alt},get settled(){return !flight}}
}
