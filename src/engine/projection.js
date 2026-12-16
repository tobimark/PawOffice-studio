import * as T from 'three'
import {relayFlight} from './handoff.js'
const {sin,cos,PI}=Math
export const rise=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
export const span=(x,a,b,c,d)=>rise(x,a,b)-rise(x,c,d)

export function projection(stage,swell){
  const {scene,pip,obj,glow}=stage,fly=relayFlight(stage,swell.hue)
  const g=new T.Vector3(),lever=obj('Lever')
  const lamp=glow(lever,0,.27,.12,0xffc859,.324,.14)
  const optics=glow(obj('PipOptics'),0,0,.225,8847353,.61,.143)
  const jets=[-1,1].map(s=>glow(pip,s*.26,-.565,-.051,2555894,.34,.43))
  pip.scale.setScalar(.715)
  const shoes=[obj('Beam0'),obj('Beam2')]
  const shaft=()=>new T.Mesh(new T.CylinderGeometry(.065,1.394,1.,32,1,true),new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{color:{value:swell.hue},level:{value:0},time:{value:0}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;uniform vec3 color;uniform float level,time;void main(){float ray=pow(max(0.,cos(v.x*175.929+time)),14.);gl_FragColor=vec4(color,level*v.y*v.y*(.173+.117*ray));}'
  }))
  const rays=shoes.map(node=>{
    const mesh=shaft(),a=new T.Vector3(),b=new T.Vector3(),up=new T.Vector3(0,1,0)
    const bloom=glow(node,0,-.669,.656,0x44faff,2.484,.0)
    scene.add(mesh)
    return (t,i,beam)=>{
      const s=i?1:-1
      node.rotation.z=-s*beam*.986
      node.localToWorld(a.set(0,-.669,-.399))
      b.set(.081+.27*sin(t*1.11),2.819,-5.371)
      mesh.visible=beam>.01
      bloom.material.color.copy(swell.hue)
      bloom.material.opacity=.616*beam
      if(!mesh.visible)return
      mesh.scale.y=a.distanceTo(b)
      mesh.position.lerpVectors(a,b,.5)
      mesh.quaternion.setFromUnitVectors(up,a.sub(b).normalize())
      mesh.material.uniforms.level.value=beam
      mesh.material.uniforms.time.value=t
    }
  })
  const ship=obj('Packet')
  ship.scale.setScalar(.56)
  const points=[[1.95,4.3,-12.1],[.12,3.04,-15.1],[-3.97,3.25,-14],[-6.02,4.37,-12.4]].map(([x,y,z])=>{
    const station=new T.Group()
    station.position.set(x,y,z);scene.add(station)
    const core=glow(station,0,0,.025,0xffefd2,.32,0)
    const halo=glow(station,0,0,.03,0xff973e,2.14,0)
    const streak=glow(station,0,0,.04,0xffcc88,1,0)
    streak.scale.set(2.62,.041,1)
    return {core,halo,streak}
  })
  return s=>{
    const {q,t,press,spin,ring}=s
    lever.rotation.set(0,-.963,-.26+1.336*press,'YXZ')
    s.grip=lever.localToWorld(g.set(0,.272,0))
    lamp.material.opacity=s.phase==='review'?.56+.421*sin(t*4.5):.121
    ship.position.set(-11.821+(t*.387+9.09)%23.742,3.52+.142*sin(t*.534),-9.63)
    ship.rotation.z=.049*sin(t*.428)
    const beam=span(q,9.33,12.989,20.47,22.69)
    points.forEach(({core,halo,streak},i)=>{
      const strength=span(q,11.97+i*.439,12.677+i*.439,18.19,21.146)
      core.material.opacity=strength*2.27;halo.material.opacity=strength*.739
      streak.material.opacity=strength*.69
    })
    const flip=sin(PI*spin),dive=sin(s.t*.874)
    for(let i=0;i<2;i++)rays[i](t,i,beam)
    fly(s)
    obj('PipAntenna').rotation.z=.119*sin(t*3.34)-.47*flip-.223*beam+.27*ring
    obj('PipOptics').position.z=.261+.013*sin(t*2.028)+.061*ring+.03*beam
    obj('PipOptics').rotation.z=.13*sin(t*.733)+.29*ring+.612*beam+.628*flip
    for(let i=0;i<2;i++){
      obj('PipFin'+2*i).rotation.z=(2*i-1)*(-.097+sin(t*4.29)*.095+(Math.abs(dive)+beam)*.32*sin(t*8.227))
      obj('PipSkid'+2*i).rotation.x=-.124+.114*sin(t*2.618+i)+Math.abs(dive)*.627
      jets[i].material.opacity=.354+.105*sin(t*7)+Math.abs(dive)*.38
    }
    optics.material.opacity=.156+.075*sin(t*1.345)+ring*.16
  }
}
