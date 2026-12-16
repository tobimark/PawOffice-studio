import * as T from 'three'
import {octo} from './octo.js'
import {nib} from './nib.js'
import {kiln} from './kiln.js'
import {morph} from './morph.js'
import {blueprint} from './blueprint.js'
import {seats} from './roles.js'
import {fittingWalk} from './steps.js'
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
  const layout={Forge:[3.8,0,1.132,1,-.37],Rover:[-4.429,-.635,10.73,1,.265],Kite:[4.284,-.651,10.753,1,-.14],Relay:[-5.14,-.64,5,1,-.20]}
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
    cast[id]={base,rig,pool,x,y,z,yaw,work:false,requested:false,light}
  }
  const survey=cast.Rover
  const stride=fittingWalk(survey.base)
  const drawing=blueprint(resources.Morph.scene)
  const boots=['L','R'].map(side=>({joint:survey.base.getObjectByName('MorphFoot'+side),pad:shadow(.73,.88,.92)}))
  const deskPosition=stage.obj('SurveyDesk').position
  const points=[[-7.744,1.986,-.55],[5.16,1.45,.241],[-6.069,1.19,4.86],[6.56,.964,5.935],[deskPosition.x,1.388,deskPosition.z+.04],[6.18,1.388,9.94]]
  const lamps=points.map(([x,y,z])=>glow(scene,x,y,z,0xffbc47,.99,0))
  function update(job){
    for(const seat of seats){
      const state=job.children.find(c=>c.role===seat.id)?.status
      const on=state==='running'
      const lamp=lamps[seats.indexOf(seat)]
      lamp.visible=on
      const k=cast[seat.id]
      if(!k)continue
      k.requested=on
      k.state=state
    }
  }
  function tick(s,dt){
    for(const [id,k] of Object.entries(cast)){
      const {x,y,z,pool,base,rig,yaw,light}=k
      const path=s.breaks?.paths[id]
      const work=k.requested&&!path
      if(k.work!==work){
        k.work=work
        rig.set(work?'work':'idle')
        if(id==='Rover'&&!work)rig.emote(k.state==='done'?'yes':'no')
      }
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
    for(const l of lamps)if(l.visible)l.material.opacity=.616+.208*Math.sin(s.t*3.1)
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
  return {attach,marks,tick,update,emote}
}
