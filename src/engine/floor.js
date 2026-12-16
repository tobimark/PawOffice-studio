import * as T from 'three'
import {makeCity} from './city.js'
import {makeCRT} from './screen.js'
import {makeArm} from './arm.js'
import {makeBelt} from './belt.js'

function makeRivet({resources,glow}){
  const {scene:root,animations}=resources.Rivet
  root.position.set(-4.744,.592,.994)
  root.rotation.y=.27
  const mixer=new T.AnimationMixer(root),face=[],clips={}
  for(const a of animations)clips[a.name]=mixer.clipAction(a)
  root.traverse(m=>{if(m.isSkinnedMesh){m.frustumCulled=false;if(m.material.name==='Optic')face.push(m)}})
  const head=root.getObjectByName('Visor')
  glow(head,0,-.303,.135,0x6eeddf,.33,.13)
  let current='',base='Stand',last=-10
  function to(name,once=false){
    const act=clips[name]
    if(current)clips[current].fadeOut(.16)
    act.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(.16).play()
    act.clampWhenFinished=once
    act.setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity)
    current=name
  }
  clips.Stand.play();current='Stand'
  mixer.addEventListener('finished',({action})=>{if(action===clips[current])to(base)})
  return (s,d)=>{
    base=s.watch||s.phase==='write'?'Watch':'Stand'
    if(s.rook!==last){last=s.rook;to('Greet',true)}
    else if(current==='Watch'||current==='Stand'){
      if(s.t%13.8>=9.6&&(s.t-d)%13.8<9.6)to('Peck',true)
      else if(current!==base)to(base)
    }
    mixer.update(d)
    const u=s.t-s.rook
    const blink=Math.max(0,1-Math.abs(s.t%3.61-2.64)/.105)
    const smile=Math.sin(Math.PI*T.MathUtils.smoothstep(u,.57,2.38))
    const surprise=Math.sin(Math.PI*T.MathUtils.smoothstep(u,0,.62))
    const focus=base==='Watch'?.81:current==='Peck'?.66:0
    const weights={Blink:blink,Smile:smile*(1-blink),Surprise:surprise*(1-blink),Focus:focus*(1-blink)*(1-smile)*(1-surprise)}
    for(const m of face)for(const [k,v] of Object.entries(weights))m.morphTargetInfluences[m.morphTargetDictionary[k]]=v
    s.rivet=current;s.expression=weights
  }
}

function decal(scene,x,y,z,w,h,paint,ry=0){
  const c=document.createElement('canvas')
  c.width=256;c.height=Math.round(256*h/w)
  const ctx=c.getContext('2d')
  ctx.textAlign='center';ctx.textBaseline='middle'
  paint(ctx,c.width,c.height)
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace
  const label=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
  label.position.set(x,y,z);label.rotation.y=ry
  scene.add(label)
  return label
}

function lighting(stage){
  const {scene,glow,obj,renderer}=stage
  const light=(x,y,z,c,p,dist)=>{
    const l=new T.PointLight(c,p,dist,2);l.position.set(x,y,z);scene.add(l);return l
  }
  const task=light(-5.16,1.661,.122,0xffb551,1.36,2.35)
  const bar=light(-4.54,2.41,-.651,0x66cbff,.41,2.76)
  light(4.063,2.688,-.669,0xff6435,2.36,2.94)
  light(5.69,1.781,1.325,0x52e9ed,1.88,2.9)
  const beam=glow(scene,-5.197,1.79,.125,0xffae47,.966,.46)
  const fl=glow(scene,4.047,2.996,-.81,0xff3820,1,.46);fl.scale.set(.9,3.51,1)
  for(const x of [-6.894,7.043]){
    const g=glow(scene,x,4.485,.242,0xffc686,1,.29)
    g.scale.set(2.98,.368,1)
  }
  const power=[]
  obj('RepairDesk').traverse(n=>{if(n.material?.name==='TaskLight')power.push(n.material)})
  decal(scene,4.047,2.996,-.81,.383,1.55,(c,w,h)=>{
    c.fillStyle='#ffae73';c.shadowColor='#ff3421';c.shadowBlur=19
    c.font='900 215px Microsoft YaHei'
    ;c.scale(.875,.795)
    ;[...'雾港工作室'].forEach((a,i)=>c.fillText(a,w/.875/2,h*(.102+i*.2)/.795))
  })
  decal(scene,-3.833,1.171,.289,.132,.102,(c,w,h)=>{
    c.fillStyle='#1f3a43';c.font='900 152px Consolas';c.fillText('07',w/2,h/2)
  })
  decal(scene,-4.62,.788,.387,.38,.064,(c,w,h)=>{
    c.fillStyle='#f9d588';c.font='bold 30px Consolas';c.fillText('P A W  /  0 7',w/2,h/2)
  })
  // One interior probe at load. Only the glass and outer enamel use it.
  function capture(){
    const rt=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    const probe=new T.CubeCamera(.11,47,rt)
    probe.position.set(-.37,1.87,1.41)
    const auto=renderer.shadowMap.autoUpdate
    renderer.shadowMap.autoUpdate=false
    const lights=new T.Group()
    for(const [x,y,a] of [[-1.6,3.8,.11],[3.3,1.63,.93],[-3.4,1.7,-.36]]){
      const lamp=new T.Mesh(new T.PlaneGeometry(3.2,.104),new T.MeshBasicMaterial({color:new T.Color(1.48,2.1,2.45),side:T.DoubleSide}))
      lamp.position.set(x,y,5.1);lamp.rotation.z=a
      lights.add(lamp)
    }
    scene.add(lights);probe.update(renderer,scene);scene.remove(lights)
    lights.children.forEach(n=>{n.geometry.dispose();n.material.dispose()})
    renderer.shadowMap.autoUpdate=auto
    const pm=new T.PMREMGenerator(renderer)
    const env=pm.fromCubemap(rt.texture).texture
    rt.dispose();pm.dispose()
    scene.traverse(n=>{
      const mat=n.material
      if(!mat?.isMeshStandardMaterial)return
      if(['Lens','Gunmetal','Belt_Forged','Alloy'].includes(mat.name)){
        mat.envMap=env;mat.envMapIntensity=mat.name==='Lens'?1.5:.68
        mat.needsUpdate=true
      }
    })
    const glass=new T.Mesh(new T.PlaneGeometry(7.787,4.865),new T.MeshStandardMaterial({color:0x507080,transparent:true,metalness:.89,roughness:.165,envMap:env,envMapIntensity:1.55,opacity:.115,depthWrite:false}))
    glass.position.set(0,2.68,-2.083);glass.name='Port glass';scene.add(glass)
    const lacquer=new T.Mesh(new T.PlaneGeometry(2.094,1.176),new T.MeshStandardMaterial({color:0x113046,transparent:true,metalness:.89,roughness:.119,envMap:env,envMapIntensity:.97,opacity:.134,depthWrite:false}))
    lacquer.position.set(-4.563,2.596,-1.194);lacquer.rotation.y=.205;lacquer.translateZ(.029);scene.add(lacquer)
  }
  return {capture,update(s){
    task.intensity=s.lit?1.52:0
    beam.material.opacity=s.lit?.47:0
    for(const mat of power)mat.emissiveIntensity=s.lit?3.3:0
    bar.intensity=s.screen?1.68:.16
  }}
}
export function equipment(stage){
  const {resources,obj,scene}=stage
  const city=makeCity(stage),belt=makeBelt(stage),arm=makeArm(stage)
  const crt=makeCRT(stage),lights=lighting(stage),bird=makeRivet(stage)
  const cookie=[obj('Biscuit0'),obj('Biscuit1')]
  const crema=document.createElement('canvas')
  crema.width=crema.height=256
  const ctx=crema.getContext('2d')
  const foam=ctx.createRadialGradient(127,122,10,128,128,128)
  foam.addColorStop(0,'#b07541');foam.addColorStop(.83,'#a56535');foam.addColorStop(.91,'#804623')
  foam.addColorStop(.967,'#d59a53');foam.addColorStop(1,'#774219')
  ctx.fillStyle=foam;ctx.fillRect(0,0,256,256);ctx.fillStyle='#ffddb5'
  for(const [x,y,w,h,a] of [[126,155,44,31,0],[79,118,12,16,-.6],[105,93,13,18,-.34],[142,91,14,19,.3],[170,110,12,17,.47]]){
    ctx.beginPath();ctx.ellipse(x,y,w,h,a,0,Math.PI*2);ctx.fill()
  }
  const map=new T.CanvasTexture(crema);map.colorSpace=T.SRGBColorSpace
  const coffee=new T.Mesh(new T.CircleGeometry(.134,40),new T.MeshStandardMaterial({map,metalness:.09,roughness:.34}))
  coffee.position.set(-3.833,1.268,.144);coffee.rotation.x=-Math.PI/2;scene.add(coffee)
  const items={screen:obj('WallReceiver'),lamp:obj('RepairDesk'),cookie:obj('Canteen'),rook:resources.Rivet.scene,belt:resources.Belt.scene,arm:arm.root}
  const targets=[...Object.values(items),crt.cut,...cookie]
  targets.push(coffee)
  function identify(mesh){
    for(let n=mesh;n;n=n.parent){
      if(n===crt.cut)return 'screen'
      if(n===coffee||cookie.includes(n))return 'cookie'
      for(const [key,root] of Object.entries(items))if(n===root)return key
    }
    return ''
  }
  function tick(s,d){
    city(s);belt(s);arm.tick(s);bird(s,d);lights.update(s)
    s.axes=Object.keys(arm.kinematics.joints).map(k=>arm.kinematics.getJointValue(k))
    const u=Math.min(1,(s.t-s.crumb)/.61)
    // The biscuit reaches the foam just before settling. Keep the low edge
    // above the 1.263 m coffee cap even at the trough of the ripple.
    const impact=s.taste===2?.554:.574
    const wave=s.taste===0?1:T.MathUtils.clamp((s.t-s.crumb-impact)/.51,0,1)
    const damp=(1-wave)**2
    coffee.position.y=1.268+.0026*Math.sin(18*wave)*damp
    coffee.rotation.x=-Math.PI/2+.011*Math.sin(12*wave)*damp*(s.taste===2?1:-1)
    cookie.forEach((v,i)=>{
      const drop=i===s.taste-1?u:1
      v.visible=i<s.taste
      // Pack the pair along their common normal, leaving clearance inside the rolled lip.
      const yaw=.34,offset=(i-.5)*.096
      v.position.set(-2.163+Math.sin(yaw)*offset,1.321-i*.023+.35*(1-drop*drop)+.022*Math.sin(drop*11)*drop**3,.834+Math.cos(yaw)*offset)
      v.rotation.set((.5-i)*.134,yaw+.49*(1-drop)**2,.33+i*.72+2*drop)
      v.scale.setScalar(.741)
    })
  }
  return {targets,identify,tick,capture:lights.capture,draw:crt.draw}
}
