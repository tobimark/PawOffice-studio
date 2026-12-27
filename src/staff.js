import * as T from 'three'
import {octo} from './octo.js'
import {nib} from './nib.js'
import {kiln} from './kiln.js'
import {morph} from './morph.js'
import {blueprint} from './blueprint.js'
import {seats} from './roles.js'
import {fittingWalk} from './steps.js'
import {bank} from './engine/instruments.js'
import {currentChild,instrumentsState,seatState} from './signals.js'

// Keep tool traffic on actual devices. A direct Read from Mica can wind
// the tape but cannot cause Wisp to fly, speak, or claim a task.
function machineFeedback(stage){
  const drawer=stage.obj('LibraryDrawer')
  if(!drawer)return ()=>{}
  const reels=[stage.obj('Spool0'),stage.obj('Spool1')],phase=[0,0]
  const needle=stage.obj('Needle'),key=stage.obj('WriteKey')
  const lights=[-1,1].map(side=>{
    const glow=stage.glow(stage.scene,...bank(side*.574,2.128,.63),0x6eedff,.63,0)
    glow.visible=false
    return glow
  })
  const pen=stage.glow(key,0,.043,0,0x86ffcc,.49,0)
  pen.visible=false
  let slide=0
  return (s,dt,panels)=>{
    const tape=panels?.Wisp,tool=tape?.call
    const read=tool?.kind==='Read',fault=tool?.status==='failed'||tool?.status==='denied'
    const held=tool?.status==='pending',power=tape?.power||0
    // The existing motor resets the flywheels and drawer to their base
    // transforms every step. Integrate extra travel, never reset orientation.
    const advance=dt*power*(read?3.7:6.7)*(1-s.read)
    const target=read&&!fault&&!held?power:0
    slide=T.MathUtils.damp(slide,target,6,dt)
    if(slide>.001)drawer.translateZ(slide*.191*(1-s.read))
    for(let i=0;i<2;i++){
      phase[i]=(phase[i]+advance*(i?1.193:1))%(2*Math.PI)
      reels[i].rotation.z+=phase[i]
      const led=lights[i]
      led.visible=!!tool
      if(!tool)continue
      // The bank has two physical five-lamp indices. Glob scans outward,
      // Grep converges on a match, and Read winds into the open drawer.
      const side=i?1:-1
      const seek=Math.floor(5*((s.t*1.35)%1))
      const channel=read||held||fault?2:tool.kind==='Glob'?seek:4-seek
      led.position.fromArray(bank(side*(.438+.069*channel),2.128,.63))
      led.scale.x=read||held||fault?.69:.37
      led.scale.y=.39
      led.material.color.setHex(fault?0xff4428:held?0xffb636:read?0x62edff:0xffae35)
      led.material.opacity=held||fault?.61+.16*Math.sin(s.t*3.1):.16+.69*power
    }
    const edit=panels?.Relay,call=edit?.call
    pen.visible=!!call
    if(call){
      pen.material.color.setHex(call.status==='pending'?0xffb847:
        ['failed','denied'].includes(call.status)?0xff4728:call.kind==='Edit'?0x71ffd6:0xff923a)
      pen.material.opacity=.41+.22*Math.sin(s.t*5.7)
      if(call.status==='done'){
        const u=Math.min(1,(2.15-edit.time)/.31)
        key.position.y-=.036*Math.sin(Math.PI*u)**2
      }
    }
    const run=panels?.Skiff
    if(run?.power){
      const strain=run.call?.status==='failed'
      needle.rotation.z-=run.power*(1-s.load)*(strain?2.36:1.55+.18*Math.sin(s.t*7))
      if(strain&&run.time>2.65&&s.t-s.lastBurst>1.5)s.lastBurst=s.t
    }
  }
}
// Extend only the new floor UV field. The first 9m retain the traffic
// texture from the sealed room, the new edge gets desk and guardrail shadows.
export function extendFloor(stage){
  const deskPosition=stage.obj('SurveyDesk').position
  stage.scene.fog.near=24
  stage.scene.fog.far=58
  stage.obj('Deck').traverse(m=>{
    if(!m.isMesh||m.material.name!=='Enamel')return
    const mat=m.material,build=mat.onBeforeCompile
    mat.onBeforeCompile=(shader,r)=>{
      build(shader,r)
      const tex=shader.uniforms.dirt.value
      if(tex.image.height!==1040){
        const c=document.createElement('canvas')
        c.width=1280;c.height=1040
        const g=c.getContext('2d')
        g.fillStyle='#ff05ff';g.fillRect(0,0,c.width,c.height)
        g.drawImage(tex.image,0,0,1280,627,0,0,1280,627)
        g.drawImage(tex.image,0,616,1280,12,0,627,1280,267)
        g.drawImage(tex.image,0,625,1280,143,0,894,1280,146)
        g.translate(640,160);g.scale(64,64)
        for(const [x,z,r,w,h] of [[-1.25,10.34,0,2.77,1.63],[deskPosition.x,deskPosition.z,-.51,3.55,1.72],[6.18,9.9,.51,3.55,1.72]]){
          g.save();g.translate(x,z);g.rotate(r)
          for(const [blur,extra] of [[19,.51],[6,0]]){
            g.filter='blur('+blur+'px)';g.fillStyle='#000000ce'
            g.fillRect(-(w+extra)/2,-(h+extra)/2,w+extra,h+extra)
          }
          g.restore()
        }
        tex.image=c;tex.needsUpdate=true
      }
      shader.fragmentShader=shader.fragmentShader.replace('vec2(20.,12.)','vec2(20.,16.25)')
    }
    mat.customProgramCacheKey=()=> 'signal-deck'
  })
}
export function extensions(stage){
  const {resources,scene,shadow,glow}=stage
  const task=new T.SpotLight(0xffcc98,63,7.2,.778,.82,2)
  task.position.set(-2.271,4.24,11.97)
  task.target.position.set(-1.25,0,10.17)
  const bounce=new T.PointLight(0x62ccff,9.8,5.96)
  bounce.position.set(1.63,1.13,9.11)
  const face=new T.SpotLight(0xffdfb8,31,5.25,.693,.82,2)
  face.position.set(.103,3.55,11.622)
  face.target.position.set(.963,.39,10.32)
  scene.add(task,task.target,bounce,face,face.target)
  const cast={}
  // The kiln flange clears the belt frame, including its outboard bolts.
  const layout={Forge:[3.47,0,1.192,1,-.449],Rover:[-4.429,-.635,10.73,1,.265],Kite:[4.284,-.651,10.753,1,-.14],Relay:[-5.14,-.64,5,1,-.20]}
  const machines={Forge:['Kiln',kiln],Rover:['Morph',morph],Kite:['Octo',octo],Relay:['Nib',nib]}
  const marks={}
  for(const [id,[x,y,z,scale,yaw]] of Object.entries(layout)){
    const [name,build]=machines[id]
    const resource=resources[name],base=new T.Group()
    const rig=build(resource,stage)
    base.position.set(x,y,z);base.scale.setScalar(scale)
    base.rotation.y=yaw
    base.add(resource.scene);scene.add(base)
    const pool=id==='Kite'?shadow(3.49,2.617,.98):shadow(1.95,1.36,.91)
    const light=new T.SpotLight(id==='Kite'?0xffdda2:0xffe6c6,id==='Forge'?29:id==='Relay'?25:id==='Rover'?32:49,6.64,.718,.72,2)
    light.position.set(x-Math.sign(x)*1.12,y+3.82,z+1.93)
    light.target.position.set(x,y+.61,z)
    scene.add(light,light.target)
    if(id!=='Forge'){
      const trim=new T.PointLight(0x71dcff,4.87,4)
      trim.position.set(x+Math.sign(x)*1.01,1.61,z-1.42)
      scene.add(trim)
    }
    marks[id]=[rig.face]
    cast[id]={base,rig,pool,x,y,z,yaw,work:false,requested:false,light,nominal:light.intensity}
  }
  const survey=cast.Rover
  const stride=fittingWalk(survey.base)
  const drawing=blueprint(resources.Morph.scene)
  const boots=['L','R'].map(side=>({joint:survey.base.getObjectByName('MorphFoot'+side),pad:shadow(.73,.88,.92)}))
  // Attach the work lamps to the tape head, kiln cab and physical bezels.
  // A glow floating over the phosphor obscures the instrument in close-up.
  const cab=stage.obj('KilnCab')
  // The head beacon shares a material with the permanently live base LED.
  // Isolate only the cab, so belt activity never lights an empty seat.
  const beacon=cab.children.find(m=>m.material?.name==='KilnLamp')
  const original=beacon.material
  beacon.material=original.clone()
  const lamps=[
    [scene,...bank(0,2.127,.729),.81,.48],
    [cab,-.465,.475,-.018,.68,.68],
    [scene,-6.365,1.338,4.81,.69,.62],
    [scene,7.043,.51,6.531,.91,.53],
    [stage.obj('SurveyDesk'),-.554,1.56,.112,1.18,.52],
    [stage.obj('ProofDesk'),.554,1.56,.112,1.18,.52]
  ].map(([parent,x,y,z,w,h])=>{
    const sprite=glow(parent,x,y,z,0xffbc47,w,0)
    sprite.scale.y=h
    return {sprite,age:0,beacon:parent===cab?beacon.material:null}
  })
  const devices=instrumentsState(),motors=machineFeedback(stage)
  const ram=stage.obj('KilnRam')
  let coding=false,clearance=0
  function update(job,restore=false){
    const changes=devices.update(job,restore)
    if(!changes)return
    coding=job.kind==='code'
    for(const seat of seats){
      const state=seatState(job,seat.id)
      const on=state==='running'
      const lamp=lamps[seats.indexOf(seat)]
      const current=currentChild(job,seat.id)
      const report=changes.children.includes(current)?current:null
      if(changes.reset||state!==lamp.state||on||!coding)lamp.age=0
      if(report&&report.status===state&&['done','failed'].includes(state))lamp.age=state==='done'?1.32:2.7
      lamp.state=state
      const tint=state==='failed'?0xff512d:state==='done'?0x73ffbf:state==='waiting'?0xff9137:0xffbc47
      lamp.sprite.material.color?.setHex(tint)
      if(lamp.beacon){
        if(coding)lamp.beacon.emissive.setHex(tint)
        else lamp.beacon.emissive.copy(original.emissive)
      }
      const k=cast[seat.id]
      if(!k)continue
      k.requested=on
      k.state=state
      if(report||changes.reset)k.answer=report&&lamp.age>0?(state==='done'?'yes':'no'):''
    }
  }
  function tick(s,dt){
    s.machines=devices.tick(dt)
    motors(s,dt,s.machines)
    for(const [id,k] of Object.entries(cast)){
      const {x,y,z,pool,base,rig,yaw,light}=k
      const path=s.breaks?.paths[id]
      // Kiln is permanently bolted to the line. It can tend a busy belt
      // even with an empty seat; only an assigned subtask lights the lamp.
      const tending=coding&&id==='Forge'&&k.state!=='waiting'&&s.freight>(k.work?.27:.55)
      const work=(k.requested||tending)&&!path
      if(k.work!==work){
        k.work=work
        rig.set(work?'work':'idle')
        if(!coding&&id==='Rover'&&!work)rig.emote(k.state==='done'?'yes':'no')
      }
      if(k.answer&&!path&&!k.requested)rig.emote(k.answer)
      k.answer=''
      light.intensity=T.MathUtils.damp(light.intensity,k.nominal*(coding&&k.requested?1.35:1),4.6,dt)
      if(id==='Forge'){
        rig.load(s.freight||0)
        rig.aim(path?.turn??null)
      }
      const angle=id==='Relay'&&work?-2.21:yaw
      // A full turn can finish at yaw + 2π. Never interpolate that entire
      // revolution again when the next frame returns to the parked rig.
      if(id==='Rover')base.rotation.y=path?.yaw??yaw
      else base.rotation.y=path&&id!=='Forge'?path.yaw:T.MathUtils.damp(base.rotation.y,angle,9,dt)
      base.position.set(x+(path?.x||0),y+(path?.y||0),z+(path?.z||0))
      light.target.position.set(base.position.x,y+.61,base.position.z)
      light.position.set(base.position.x-Math.sign(x)*1.12,y+3.82,base.position.z+1.93)
      pool.position.set(base.position.x,id==='Kite'?-.617:y+.027,base.position.z)
      rig.tick(dt,s.t,path)
      if(id==='Forge'){
        // Pre-lift as the first tray enters at the far end. Even a parked
        // tray needs clearance when the operator nods or releases the jaws.
        clearance=T.MathUtils.damp(clearance,s.carriers?.094:0,5,dt)
        ram.position.y+=clearance
      }
      if(k===survey){
        stride(path)
        drawing(s.t,rig.plot)
        for(const {joint,pad} of boots){
          joint.localToWorld(pad.position.set(0,-.185,.045))
          pad.material.opacity=T.MathUtils.clamp(.91-(pad.position.y-y)*5,.28,.91)
          pad.position.y=y+.019
        }
      }
    }
    for(const lamp of lamps){
      const {sprite,state}=lamp
      lamp.age=Math.max(0,lamp.age-dt)
      sprite.visible=state==='running'||state==='waiting'||lamp.age>0
      sprite.material.opacity=!sprite.visible?0:lamp.age>0?.77*T.MathUtils.smoothstep(lamp.age,0,.83):
        state==='waiting'?.48+.33*Math.sin(s.t*3.7):.616+.208*Math.sin(s.t*3.1)
      if(lamp.beacon)lamp.beacon.emissiveIntensity=coding?.08+sprite.material.opacity*3.2:original.emissiveIntensity
    }
  }
  function attach(hot){
    for(const [k,o] of [...Object.entries(cast).filter(([id])=>id!=='Relay').map(([id,k])=>[id,k.base]),['desk',stage.obj('CaptainDesk')],['rover',stage.obj('SurveyDesk')],['kite',stage.obj('ProofDesk')]]){
      hot.targets.push(o);hot.roots.set(o,k)
    }
  }
  function emote(id,action){
    const k=cast[id]
    if(!k)return
    if(action==='return'){if(!k.work)k.rig.set('idle')}
    else k.rig.emote(action)
  }
  return {attach,marks,tick,update,emote,rewind(id){cast[id]?.rig.rewind?.()}}
}
