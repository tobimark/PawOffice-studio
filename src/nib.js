import {MathUtils,Vector3} from 'three'
import {pen} from './engine/instruments.js'

// Local drawing surface, in metres relative to the glass centre.
export const nibPoint=t=>[.171*Math.sin(t*5.2),.045+.102*Math.sin(t*2.6)]

// Contact geometry comes from the same public transform as the glass tablet.
// The body can pitch independently of the level drafting head and spool motor.
export function nib(gltf){
  const root=gltf.scene
  const get=id=>root.getObjectByName('Nib'+id)
  const body=get('Body'),mount=get('Mount'),optic=get('Optic'),face=get('Iris')
  const reel=get('Reel'),boom=get('Boom'),fore=get('Crosshead'),stylus=get('Stylus')
  const ax=new Vector3(0,0,1),arm=new Vector3(),pole=new Vector3(),u=new Vector3(),tip=new Vector3()
  const a=.566,b=.875,{sin,cos,PI}=Math
  const ease=(v,start,end)=>MathUtils.smoothstep(v,start,end)
  let mode='idle',motion='',clock=10,deploy=0
  function tick(dt,t){
    clock+=dt
    const age=clock/1.53,beat=age<1?sin(PI*age)**2:0
    const wave=motion==='wave'?beat:0
    const nod=motion==='yes'?beat*sin(4*PI*age):0
    const shake=motion==='no'?beat*sin(5*PI*age):0
    const point=motion==='point'?beat:0
    const sketch=motion==='sketch'?beat:0
    const rewind=motion==='rewind'?beat:0
    deploy=MathUtils.clamp(deploy+(mode==='work'?1:-1)*dt/.77,0,1)
    const lean=ease(deploy,0,.8),reach=ease(deploy,.32,.94)
    const drift=.05*sin(t*2.83)+.013*sin(t*5.79)
    body.position.set(.028*sin(t*1.72),1.47+.267*lean+drift*(1-.83*lean)+.097*wave,.173*lean)
    body.rotation.set(.04*sin(t*2.5)+.277*lean+.28*nod,.042*sin(t*1.1)+.41*shake,.034*cos(t*2.56)+wave*.229*sin(4*PI*age))
    reel.rotation.x+=dt*(.132+lean*(1.73+.8*cos(t*5.3))+beat*4.9-rewind*18)
    body.rotation.z+=.413*rewind*sin(4*PI*age)+.17*point
    body.position.y+=.21*rewind
    optic.rotation.set(.039*sin(t*2.2)+.113*lean,.14*sin(t*.99)+.11*shake,0)
    face.scale.y=1-.91*Math.pow(Math.max(0,cos(t*1.54)),218)
    face.scale.x=1+.088*beat
    mount.getWorldPosition(arm)
    root.worldToLocal(arm)
    // Lift above the keys first. The small final stroke is a Lissajous loop.
    const slide=ease(deploy,0,.46)
    const [dx,dz]=nibPoint(t)
    const stroke=pen(.775+dx,1.240,-.021+dz)
    tip.fromArray(stroke)
    root.worldToLocal(tip)
    tip.y+=.435+.127*(1-ease(deploy,.75,1))
    stylus.position.set(-.196+.046*sin(t*2.5)+wave*.247*sin(6*PI*age),
      .846+drift+.851*slide+.31*wave,.64+.133*wave+.143*slide).lerp(tip,reach)
    stylus.rotation.z=(.154+.061*sin(t*2.21)+wave*.67*sin(6*PI*age))*(1-reach)
    stylus.rotation.y=-.19*(1-reach)
    stylus.position.x+=(.55*point+.56*sketch*cos(4*PI*age))*(1-reach)
    stylus.position.y+=(.45*point+.24*sketch*(1+sin(8*PI*age))+.62*rewind)*(1-reach)
    stylus.position.z+=.47*point*(1-reach)
    stylus.rotation.z+=(1-reach)*(.68*point+.33*sketch*sin(4*PI*age)-.51*rewind)
    // Solve the hinge between two fixed barrel lengths. The downward fold
    // opens sideways on approach to clear the back-lit colour keys.
    u.subVectors(stylus.position,arm)
    const d=MathUtils.clamp(u.length(),b-a+.0001,a+b-.0001)
    u.normalize()
    stylus.position.copy(arm).addScaledVector(u,d)
    pole.set(.79,-.67+.78*slide,-.08)
    pole.addScaledVector(u,-pole.dot(u)).normalize()
    const offset=(a*a-b*b+d*d)/(2*d)
    fore.position.copy(arm).addScaledVector(u,offset).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-offset*offset)))
    boom.position.copy(arm)
    boom.quaternion.setFromUnitVectors(ax,u.subVectors(fore.position,arm).normalize())
    fore.quaternion.setFromUnitVectors(ax,u.subVectors(stylus.position,fore.position).normalize())
  }
  return {face,tick,set(state){mode=state},emote(action){motion=action;clock=0}}
}
