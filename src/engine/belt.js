import * as T from 'three'

// All times are in accumulated seconds of motor travel. The lamp clock is independent.
// Four carriers / 16.8 s. The receiver and feeder each complete one cycle every 4.2 s.
import {L,R,Z,gate,interval,down,up,velocity,clockBias,contact,gateX} from './transport.js'
const ramp=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const cycle=(t,p)=>T.MathUtils.euclideanModulo(t,p)

function travel(t){
  const u=T.MathUtils.clamp(t-1.35,0,12)
  // Integral of a trapezoidal speed profile. Match belt speed except on the end rollers.
  return velocity*(u<.5?u*u:u>11.5?11.5-(12-u)**2:u-.25)
}

function feed(t){
  return ramp(t,.31,1.26)-ramp(t,3.16,4.0)
}
function receive(t){
  return 1-ramp(t,0,.75)+ramp(t,1.37,2.1)
}

// The optical curtain has a bright lower edge without a real-time shadow light.
function reader(root,wafers){
  // Two opposed line projectors lay down matching light strips on every face.
  // Compute the intersections in the belt's frame so this also tracks labels,
  // exposed contacts and the machined grooves of the cartridges.
  const brightness={value:0}
  const stamps=new Map()
  for(const entry of wafers){
    entry.part.traverse(mesh=>{
      if(!mesh.isMesh)return
      const old=mesh.material
      if(!stamps.has(old)){
        const lit=old.clone()
        const chain=old.onBeforeCompile
        lit.onBeforeCompile=(program,renderer)=>{
          chain.call(lit,program,renderer)
          program.uniforms.beltFlux=brightness
          program.vertexShader='varying vec3 beltSurface;\n'+program.vertexShader.replace(
            '#include <project_vertex>',`#include <project_vertex>
            beltSurface=((modelMatrix*vec4(transformed,1.)).xyz-vec3(4.128,0.,-.475))/.866;`)
          program.fragmentShader='varying vec3 beltSurface; uniform float beltFlux;\n'+program.fragmentShader.replace(
            '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
            float delta=abs(abs(beltSurface.x-2.62)-(.164+.32*(1.076-beltSurface.y)));
            float core=1.-smoothstep(.007,.018,delta);
            float aura=1.-smoothstep(.0,.13,delta);
            totalEmissiveRadiance+=vec3(.055,.9,1.)*beltFlux*(1.93*core+.28*aura*aura);`)
        }
        lit.customProgramCacheKey=()=> 'scanner-'+old.name
        stamps.set(old,lit)
      }
      mesh.material=stamps.get(old)
    })
  }
  const optical=new T.Mesh(new T.PlaneGeometry(.587,.512),new T.ShaderMaterial({
    uniforms:{amount:{value:0},clock:{value:0}},
    side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 v;
      void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec2 v;
      uniform float amount,clock;
      void main(){
        float line=step(.73,fract(v.x*31.-clock*.6));
        float bar=1.-smoothstep(.0,.062,abs(v.y-fract(clock*1.71)));
        gl_FragColor=vec4(.04,.91,1., amount*(.11+.095*line+.23*bar));
      }`
  }))
  for(const s of [-1,1]){
    const curtain=optical.clone()
    curtain.rotation.set(0,Math.PI/2,s*Math.atan(.32),'ZXY')
    curtain.position.set(gate+s*.242,.832,Z)
    root.add(curtain)
  }
  const fan=new T.Mesh(new T.PlaneGeometry(.037,.575),new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0x47f8ff
  }))
  fan.rotation.x=-Math.PI/2
  for(const s of [-1,1]){
    const ray=fan.clone()
    ray.position.set(gate+s*.321,.585,Z)
    root.add(ray)
  }
  return s=>{
    brightness.value=s.power
    optical.material.uniforms.amount.value=s.power*(.24+.76*s.scan)
    optical.material.uniforms.clock.value=s.belt
    fan.material.opacity=s.power*(.24+.56*s.scan)
  }
}

function pads(root){
  const c=document.createElement('canvas')
  c.width=96;c.height=64
  const p=c.getContext('2d')
  p.filter='blur(5px)';p.fillStyle='#fff';p.fillRect(10,9,76,46)
  const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),color:0x040913,transparent:true,depthWrite:false,opacity:.83})
  const pad=new T.Mesh(new T.PlaneGeometry(1,1),m)
  pad.rotation.x=-Math.PI/2
  pad.scale.set(6.76,1.34,1);pad.position.set(2.915,.026,Z)
  root.add(pad)
  return ()=>{
    const sh=pad.clone()
    sh.scale.set(.806,.571,1)
    root.add(sh)
    return sh
  }
}

export function makeBelt(stage){
  const root=stage.resources.Belt.scene
  const obj=name=>root.getObjectByName('Belt'+name)
  let scanner,lamps
  root.traverse(m=>{
    if(!m.isMesh)return
    const name=m.material.name
    m.castShadow=/Belt_(Enamel|Nitrile)/.test(name)
    m.receiveShadow=true
    if(name==='Belt_Scanner')scanner=m.material
    if(name==='Belt_Nav')lamps=m.material
  })
  const glint=stage.glow(root,gate,1.075,Z+.014,0x33eef3,.91,.2)
  const diode=stage.glow(root,gate,1.345,2.301,0x69fcf0,.55,.16)
  const shadow=pads(root)
  const deck=[obj('Deck0'),obj('Deck1')]
  const hatches=deck.map((_,i)=>[obj('Iris'+i+'0'),obj('Iris'+i+'1')])
  const treads=obj('Treads')
  const treadOrigin=treads.position.x
  const wheels=Array.from({length:5},(_,i)=>obj('Hub'+i))
  const wafers=Array.from({length:4},(_,i)=>({part:obj('Wafer'+i),floor:shadow()}))
  const draw=reader(root,wafers)
  const lever=obj('Toggle')
  const lamp=stage.glow(root,3.75,.489,2.721,0xff9834,.98,.12)
  const bars=new T.Group(),arrow=new T.Group()
  const dot=(x,y,target,color)=>{
    const light=new T.Mesh(new T.PlaneGeometry(.037,.037),new T.MeshBasicMaterial({color}))
    light.position.set(3.75+(x-2)*.036,.488+(2-y)*.036,2.721)
    target.add(light)
  }
  for(let i=0;i<5;i++){
    for(let x of [1,3])dot(x,i,bars,0xff972d)
    for(let x=0;x<=3-Math.abs(2-i);x++)dot(x,i,arrow,0x65feeb)
  }
  // Each sign is one static icon.
  const icon=state=>{
    const mesh=state.children[0]
    const g=mesh.geometry.clone()
    const field=new T.InstancedMesh(g,mesh.material,state.children.length)
    state.children.forEach((v,i)=>{v.updateMatrix();field.setMatrixAt(i,v.matrix);v.geometry.dispose();if(i)v.material.dispose()})
    root.add(field)
    return field
  }
  const stopped=icon(bars),moving=icon(arrow)

  return s=>{
    const power=s.power
    lever.rotation.z=1.043-2.139*power
    lamp.material.color.setHex(s.motor?0x4effdf:0xff7c19)
    lamp.material.opacity=s.motor?.147:(s.stalled?.52+.214*Math.sin(6.747*s.t):.37)
    moving.visible=s.motor;stopped.visible=!s.motor
    const t=s.belt+clockBias
    const right=cycle(t,interval),left=cycle(t-13.35,interval)
    const heights=[receive(left),feed(right)]
    const shut=[ramp(left,.75,.98)-ramp(left,1.1,1.35),1-ramp(right,.02,.28)+ramp(right,3.91,4.17)]
    for(let i=0;i<2;i++){
      deck[i].position.y=down+(up-down)*heights[i]-.006
      for(const wing of hatches[i]){
        wing.visible=shut[i]>.001
        wing.scale.z=Math.max(.001,shut[i])
      }
    }
    treads.position.x=treadOrigin-cycle(t*velocity,.124)
    for(let i=0;i<wheels.length;i++)wheels[i].rotation.z=t*velocity/.055+i*1.7

    s.scan=0
    for(let i=0;i<wafers.length;i++){
      const box=wafers[i]
      const a=cycle(t+i*interval,interval*4)
      const x=R-travel(a)
      const y=down+(up-down)*(a<1.35?heights[1]:a>13.35?heights[0]:1)
      box.part.visible=a<14.38
      box.part.position.set(x,y,Z)
      box.floor.visible=box.part.visible&&y>=.5878
      box.floor.position.set(x,.587,Z)
      const d=Math.abs(x-gate)
      if(d<.31){
        s.scan=s.power*(1-ramp(d,.157,.31))
      }
    }
    if(s.phase==='write'&&s.elapsed>=contact.drop&&s.elapsed<=contact.lift){
      s.scan=Math.max(s.scan,1-ramp(Math.abs(gateX(s.elapsed)-gate),.117,.344))
    }
    glint.material.opacity=power*(.09+.59*s.scan)
    diode.material.opacity=power*(.18+.32*s.scan)
    scanner.emissiveIntensity=power*(.72+3.75*s.scan)
    lamps.emissiveIntensity=power*(1.07+.8*s.scan)
    draw(s)
  }
}
