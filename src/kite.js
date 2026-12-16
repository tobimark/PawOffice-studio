import {AnimationMixer, LoopOnce, MathUtils} from 'three'

// Inspired by Three.js webgl_animation_skinning_morph. The operator owns its
// mixer, while the seat controls world position, orientation and travel.
export function kite(gltf){
  const root=gltf.scene
  const face=root.getObjectByName('KiteHead')
  const leds=root.getObjectByName('KiteLED')
  if(!face?.isBone||!leds?.isSkinnedMesh||!leds.morphTargetDictionary)throw Error('Kite 表情骨架不完整')
  const mixer=new AnimationMixer(root)
  const actions=Object.fromEntries(gltf.animations.map(clip=>[clip.name.toLowerCase(),mixer.clipAction(clip)]))
  const loops=['idle','work','walk']
  const gestures=['wave','yes','no']
  for(const name of gestures){
    const action=actions[name]
    action.setLoop(LoopOnce,1)
    action.clampWhenFinished=true
  }
  let state='idle',gesture='',current=actions.idle.play(),age=0
  let blinkAt=2.14
  let affect=null
  function enter(next,seconds){
    if(current===next)return
    const old=current
    current=next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play()
    current.crossFadeFrom(old,seconds,false)
  }
  function set(name){
    if(name===state||!loops.includes(name))return
    state=name
    if(!gesture)enter(actions[state],.3)
  }
  function emote(name){
    if(!gestures.includes(name)||name===gesture)return
    gesture=name
    enter(actions[name],.18)
  }
  function restore(e){
    if(e.action!==current||!gesture)return
    gesture=''
    enter(actions[state],.23)
  }
  mixer.addEventListener('finished',restore)
  function expression(name=null){
    if(name===null||Object.hasOwn(leds.morphTargetDictionary,name))affect=name
  }
  function tick(dt){
    mixer.update(dt)
    age+=dt
    if(age>blinkAt+.11)blinkAt=age+2.36+1.07*(1+Math.sin(age*3.1))
    const blink=Math.max(0,1-Math.abs(age-blinkAt)*10)
    const mood=affect??(gesture==='no'?'Concern':gesture?'Smile':state==='work'?'Focus':'')
    const weights=leds.morphTargetInfluences
    for(const [key,i] of Object.entries(leds.morphTargetDictionary)){
      if(key==='Blink')weights[i]=affect==='Blink'?1:blink
      else weights[i]=MathUtils.damp(weights[i],mood===key?.96:0,10,dt)
    }
    const energy=weights.reduce((sum,n)=>sum+n,0)
    if(energy>1)for(let i=0;i<weights.length;i++)weights[i]/=energy
  }
  function dispose(){
    mixer.removeEventListener('finished',restore)
    mixer.stopAllAction()
    mixer.uncacheRoot(root)
  }
  return {face,leds,tick,set,emote,expression,dispose,get state(){return state},get gesture(){return gesture}}
}
