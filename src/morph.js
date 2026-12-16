import {AnimationMixer,LoopOnce,MathUtils} from 'three'

// One industrial skeleton shares seven full-body clips. The optical face
// can change independently while both hands position the blueprint.
const gestures=['wave','yes','no','walk','plan']
const keys=['Blink','Smile','Focus','Wink']
export function morph({scene,animations}){
  const face=scene.getObjectByName('MorphHead')
  const leds=scene.getObjectByName('MorphLED')
  const dictionary=leds?.morphTargetDictionary
  if(!face?.isBone||!leds?.isSkinnedMesh||!keys.every(k=>dictionary?.[k]!=null))
    throw Error('墨菲的头部骨架或表情不完整')
  const weights=leds.morphTargetInfluences
  weights.fill(0)
  const mixer=new AnimationMixer(scene)
  const actions={}
  for(const name of ['idle','work',...gestures]){
    const clip=animations.find(c=>c.name.toLowerCase()===name)
    if(!clip)throw Error('墨菲缺少动作 '+name)
    const action=mixer.clipAction(clip)
    if(gestures.includes(name)){
      action.setLoop(LoopOnce,1)
      action.clampWhenFinished=true
    }
    actions[name]=action
  }
  let state='idle',gesture='',override=null,blinkAt=2.61
  let current=actions.idle.play(),ready=0,plot=0
  function set(name){
    if(name!=='idle'&&name!=='work')return
    state=name
    // A real assignment or cancellation supersedes the demonstration.
    gesture=''
  }
  function emote(name){
    if(state==='work'&&(name==='plan'||name==='walk'))return
    if(gestures.includes(name))gesture=name
  }
  function restore({action}){
    if(action===current&&action===actions[gesture])gesture=''
  }
  mixer.addEventListener('finished',restore)
  function transition(){
    // Crossfades assume full source weight. Coalesce rapid commands during
    // the ramp instead of snapping a half-faded clip back to full weight.
    const next=actions[gesture||state]
    if(current===next||mixer.time<ready)return
    const duration=gesture?.19:.29
    current=next.reset().play().crossFadeFrom(current,duration)
    ready=mixer.time+duration
  }
  function expression(key=null){
    if(key===null||keys.includes(key))override=key
  }
  // An unplayed AnimationAction reports weight 1. Sample only scheduled
  // clips after mixer.update, including the outgoing half of a crossfade.
  const weight=a=>a.isScheduled()?a.getEffectiveWeight():0
  function tick(dt){
    transition()
    mixer.update(dt)
    plot=Math.min(1,weight(actions.work)+weight(actions.plan))
    // A finished one-shot may have changed the target during mixer.update.
    transition()
    const clip=current.getClip(),u=current.time/clip.duration,t=mixer.time
    if(t>blinkAt+.11)blinkAt=t+3.1+.77*Math.sin(2.1*t)
    let blink=Math.max(0,1-Math.abs(t-blinkAt)*10)
    let smile=0,focus=0,wink=0
    switch(clip.name.toLowerCase()){
      case 'wave':
        blink=0
        wink=MathUtils.smoothstep(u,0,.12)-MathUtils.smoothstep(u,.31,.48)
        smile=(1-wink)*MathUtils.smoothstep(u,.25,.48)
        break
      case 'yes':smile=1;break
      case 'no':blink=.32;focus=1;break
      case 'work':case 'plan':focus=.91;break
    }
    const strength=1-Math.exp(-dt*(blink>0?39:19))
    // Blink replaces part of the current expression. The convex blend
    // leaves any unused weight on the original round LED contour.
    function blend(key,value){
      const i=dictionary[key]
      weights[i]=MathUtils.lerp(weights[i],override===null?value:Number(key===override),strength)
    }
    blend('Blink',blink)
    blend('Smile',smile*(1-blink))
    blend('Focus',focus*(1-blink))
    blend('Wink',wink)
  }
  function dispose(){
    mixer.removeEventListener('finished',restore)
    plot=0
    mixer.stopAllAction()
    mixer.uncacheRoot(scene)
    weights.fill(0)
  }
  return {face,leds,tick,set,emote,expression,dispose,
    get state(){return state}, get gesture(){return gesture}, get plot(){return plot}}
}
