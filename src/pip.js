import {MathUtils} from 'three'

const {damp,lerp,clamp,smoothstep:ease}=MathUtils
const {sin,cos,PI}=Math

// Keep the original A1 mesh and joint animation from projection(). Only the
// flight path changes. The invisible operator root drives all five costumes.
export function assistant({pip},driver){
  let lead,progress,attention=0,bank=0
  function greet(s){
    // Let a roll finish before arming another one.
    if(s.t-s.lastSpin<1.42)return
    s.lastSpin=s.t
  }
  function tick(s,dt){
    const {t,spin=1}=s
    const {x,z}=driver.position
    // Project the curved walk onto the line joining the two stops. This
    // also works when a request is withdrawn and the operator turns back.
    const target=clamp(((.963-x)*3.258+(10.32-z)*4.984)/35.452,0,1)
    if(lead===undefined)lead=progress=target
    lead=damp(lead,target,12,dt)
    const before=progress
    progress=damp(progress,lead,12,dt)
    const p=progress
    const cross=ease(p,.15,.76)
    const depth=ease(p,.17,.94)
    // Climb before crossing the operator's shoulder. Pass above the sight
    // line from the approval camera, then descend on the left of the dais.
    const up=ease(p,.045,.30)-ease(p,.625,.904)
    const speed=dt>0?clamp((p-before)*4/dt,-1,1):0
    bank=damp(bank,speed,5,dt)
    attention=damp(attention,s.hover==='pip'?1:0,7,dt)
    const side=2*cross-1
    const glance=(1-attention)*(1-up)*(ease(t%9.53,4.52,5.27)-ease(t%9.53,5.95,6.83))
    const flip=sin(PI*spin),age=t-s.lastSpin
    const dip=age>=0&&age<.34?sin(PI*age/.34)**2:0
    pip.scale.setScalar(.92)
    pip.position.set(
      lerp(2.52,-3.49,cross)+.055*sin(t*.915),
      1.25+.079*sin(t*2.166)+2.92*up+.307*flip-.174*dip,
      lerp(10,4.51,depth)+.081*cos(t*.721)+.128*attention-.11*flip
    )
    pip.rotation.set(
      -.155+.063*sin(t*1.254)-.165*attention+.155*glance-.156*flip-.119*bank,
      side*(.195+.617*glance)+.09*sin(t*1.064)-.395*bank,
      -.054+.072*sin(t*1.647)+.179*bank+.12*attention+2*PI*spin,'YXZ'
    )
    const move=s.breaks?.paths.pip,a=s.breaks?.actions.pip
    if(move){
      pip.position.x+=move.x;pip.position.y+=move.y;pip.position.z+=move.z
      pip.rotation.y+=move.turn
    }
    if(a){
      const f=a.amount,beat=f*sin(a.u*PI*4)
      if(a.name==='yes')pip.rotation.x+=.42*beat
      if(a.name==='no')pip.rotation.y+=.76*beat
      if(a.name==='peek'){pip.position.z+=.43*f;pip.rotation.z-=.64*f}
      if(a.name==='bow'){pip.position.y-=.53*f;pip.rotation.x+=.84*f}
      if(a.name==='orbit'){
        pip.position.x-=.81*f;pip.position.z+=.58*beat
        pip.position.y+=.39*f;pip.rotation.z+=.38*beat
      }
    }
  }
  return {tick,greet}
}
