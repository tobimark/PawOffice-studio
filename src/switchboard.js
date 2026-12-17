import * as T from 'three'
import {seats} from './roles.js'
import {currentChild,seatState,turnKey} from './signals.js'

// Run six optical channels from the six sockets in the projector skirt.
// The front pair skirts the raised floor, the rear pair goes to the wall.
// No path is driven by uptime, tool throughput or the number of open desks.
const landings=[
  [[-1.6,.24,2.4],[-3.4,.15,1.35],[-5.66,.25,1.05]],
  [[1.63,.24,2.45],[2.25,.18,1.61],[3.1,.29,1.19]],
  [[-2.36,.1,5.25],[-3.58,.08,5.26],[-4.83,.24,5.17]],
  [[2.3,.1,5.25],[3.45,.09,5.72],[5.34,.24,6.14]],
  [[-1.76,.11,7.36],[-3.34,-.42,8.94],[-4.2,-.37,10.15]],
  [[1.71,.11,7.31],[3.17,-.41,8.91],[4.18,-.34,10.12]]
]

export function channels(){
  const rows=seats.map(({id})=>({id,state:null,direction:0,age:0}))
  let turn
  return {rows,update(job,restore=false){
    const reset=restore||turn!==turnKey(job)
    turn=turnKey(job)
    for(const row of rows){
      const child=job.kind==='code'&&currentChild(job,row.id)
      const state=child&&seatState(job,row.id)
      const changed=reset||row.task!==child?.id
      if(!changed&&row.state===state)continue
      const ended=state==='done'||state==='failed'
      const reporting=ended&&!changed&&['running','waiting','requested'].includes(row.state)
      row.task=child?.id
      row.state=state
      row.age=reset&&restore?1.6:0
      row.direction=['stopping','failed','cancelled','idle','permission'].includes(job.status)?0:
        reporting?-1:state==='running'||state==='requested'?1:0
    }
  }}
}

export function switchboard(stage){
  const bus=channels()
  const group=new T.Group()
  group.name='Projector • dispatch channels'
  stage.scene.add(group)
  const lanes=bus.rows.map((row,i)=>{
    const a=(i%2?1:-1)*[2.54,1.57,.68][Math.floor(i/2)]
    const path=new T.CatmullRomCurve3([
      new T.Vector3(.059+Math.sin(a)*1.043,.53,5.201+Math.cos(a)*1.043),
      ...landings[i].map(p=>new T.Vector3(...p))
    ])
    const tint=new T.Color(),time={value:0},level={value:0},head={value:0}
    const track=new T.Mesh(new T.TubeGeometry(path,42,.038,5,false),new T.ShaderMaterial({
      depthWrite:false,transparent:true,blending:T.AdditiveBlending,
      uniforms:{time,head,level,ink:{value:tint}},
      vertexShader:`
        varying float along;
        void main(){along=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`
        varying float along;
        uniform vec3 ink;
        uniform float time,head,level;
        void main(){
          float dash=step(.49,fract(along*19.-time*2.7));
          float glow=1.-smoothstep(.0,.086,abs(along-head));
          gl_FragColor=vec4(ink,(.098+dash*.42+glow*1.08)*level);
        }`
    }))
    // A small travelling packet and two reflected pools. Finished channels
    // drain back towards the table, never continue working on a vacant seat.
    const packet=new T.Mesh(new T.OctahedronGeometry(.098),new T.MeshBasicMaterial({color:0xffffff}))
    const trail=stage.glow(packet,0,0,0,0xffffff,.72,.77)
    const lamp=stage.glow(track,...landings[i][2],0xffffff,1.64,.52)
    track.add(packet);group.add(track)
    return {row,path,tint,time,level,head,track,packet,trail,lamp}
  })
  let gain=0
  function update(job,restore){
    bus.update(job,restore)
    document.body.dataset.crew=bus.rows.filter(r=>r.state==='running').map(r=>r.id).join(' ')
  }
  function tick(dt,wide,settled){
    gain=T.MathUtils.damp(gain,wide?1:0,settled?9:5,dt)
    group.visible=gain>.01
    for(const {row,path,tint,time,level,head,track,packet,trail,lamp} of lanes){
      row.age+=dt
      const inbound=row.direction===-1
      if(inbound&&row.age>1.43)row.direction=0
      track.visible=group.visible&&!!row.direction
      if(!track.visible)continue
      const pending=row.state==='requested'
      const f=1-Math.min(1,row.age/.94)
      const outbound=row.age<1?row.age:(row.age-1)%2.88/2.88
      head.value=inbound?f:outbound
      level.value=gain*(inbound?1-T.MathUtils.smoothstep(row.age,.77,1.43):
        pending?.31:row.age<1.6?.9:.57)
      time.value=row.age*row.direction
      tint.setHex(inbound?row.state==='failed'?0xff6945:0x78ffaf:pending?0xffbd66:0x48e7ff)
      packet.material.color.copy(tint).multiplyScalar(2.1)
      lamp.material.color.copy(tint);trail.material.color.copy(tint)
      lamp.material.opacity=level.value*(.49+.21*Math.sin(5.2*row.age))
      trail.material.opacity=.88*level.value
      packet.scale.setScalar(Math.min(1,level.value*1.48))
      path.getPointAt(head.value,packet.position)
      packet.rotation.set(3*row.age,row.age*4.2,.35)
    }
  }
  return {tick,update}
}
