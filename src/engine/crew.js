import * as T from 'three'
import {makeWalker} from './walkers.js'
import {makeSkiff} from './skiff.js'
import {makeWisp} from './wisp.js'
import {pen,bank,strokePoint} from './instruments.js'
import {rise,span} from './projection.js'

const {sin,cos,PI}=Math

// Keep the cast legible against machined steel of the same colour. A blue
// kicker from the port and warm reflected key light, confined to curved edges.
function separate(root,amount,actor){
  const done=new Set()
  root.traverse(o=>{
    if(!o.isMesh||!o.material.isMeshStandardMaterial||done.has(o.material))return
    const m=o.material
    done.add(m)
    const prepare=m.onBeforeCompile
    const key=m.customProgramCacheKey()
    m.onBeforeCompile=(program,renderer)=>{
      prepare.call(m,program,renderer)
      program.uniforms.bounce={value:amount}
      program.fragmentShader='uniform float bounce;\n'+program.fragmentShader.replace('#include <opaque_fragment>',`
        float edgeLight=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.816);
        float mask=clamp(normal.y+.47,.0,1.);
        vec3 gel=mix(vec3(.12,.58,.73),vec3(.978,.396,.095),smoothstep(.15,.43,-normal.x));
        outgoingLight+=gel*bounce*edgeLight*(.06+.94*mask);
        outgoingLight+=gel*bounce*.118*pow(max(0.,normal.y),2.);
        #include <opaque_fragment>
        // The intermediate buffer is half float. Carry a tag in its spare
        // range for the lens pass. A real transparent cutout stays at zero.
        gl_FragColor.a=${actor?'12.':'1.'};
      `)
    }
    m.customProgramCacheKey=()=>key+'-backlight-'+actor
  })
}

export const crewIds=['Mica','Relay','Wisp','Skiff']
export function crew(stage){
  const {resources,shadow}=stage
  const roots=crewIds.map(n=>resources[n].scene)
  for(const [i,n] of [...roots,resources.Pip.scene,resources.Rivet.scene].entries())separate(n,[.137,.227,.514,.89,.204,.186][i],i<5)
  const [pilot,artist,archive,tech]=roots
  pilot.position.y=artist.position.y=tech.position.y=-.64
  // Open the left shoulder to the camera. Pivot around the working wrist,
  // leaving the three keys readable while retaining the arm's reach.
  const angle=-1.118
  artist.rotation.y=angle
  artist.position.x=-5.222+1.073*cos(angle)-.603*sin(angle)
  artist.position.z=4.635-.603*cos(angle)-1.073*sin(angle)
  const mica=makeWalker(pilot,null,'Mica'),relay=makeWalker(artist,null,'Relay')
  const wisp=makeWisp(archive),skiff=makeSkiff(tech)
  for(const root of [pilot,artist])for(const k of [0,2])stage.glow(root.getObjectByName('MicaEye'+k),0,0,.022,0x63ffe5,.206,.083)
  const pads=[0,2].map(n=>pilot.getObjectByName('MicaBoot'+n)),spine=pilot.getObjectByName('MicaSpine')
  const follow=[]
  function under(root,id,width,depth,opacity,y){
    const sh=shadow(width,depth,opacity),part=root.getObjectByName(id)
    follow.push({sh,part,y})
  }
  under(archive,'Wisp',2.45,1.238,.61,.013)
  under(tech,'SkiffBody',2.427,1.868,.812,-.622)
  under(artist,'MicaSpine',1.68,1.154,.871,-.618)
  for(const i of [0,2])under(artist,'MicaBoot'+i,.698,.687,.83,-.619)
  for(let i=0;i<4;i++)under(tech,'SkiffFoot'+i,.38,.4,.85,-.618)
  const tip=new T.Vector3(),wheel=stage.obj('Handwheel')
  const surface=new T.Vector3(),enter=stage.obj('WriteKey')
  const pointer=[0,0,0,0],gaps=[null,null,null,null]
  let draw=0,ask=0,face=0
  return {roots,gaps,tick(s,d){
    const t=s.t
    for(let i=0;i<4;i++)pointer[i]=T.MathUtils.damp(pointer[i],s.hover===crewIds[i]?1:0,6,d)
    function state(i){
      return {t:t+2.145*i,q:-1,look:pointer[i],trick:rise(t-(s.wave?.[i]??-82),0,i===3?3.777:2.483)}
    }
    const p=s.phase,e=s.elapsed
    const study=span((t+2.327)%9.647,.7,1.7,5.75,7.99)
    // Both recipients sit on the left. First point high at the archive,
    // then sweep down to the desk. A separate response looks at the caller.
    const high=p==='brief'?span(e,.081,.513,.973,1.392):0
    const point=-high-(p==='brief'?span(e,.892,1.472,1.852,2.183):0)
    const focusLeft=p==='brief'?rise(e,1.561,2.218):p==='parallel'?1-rise(e,.591,1.543):0
    const accept=p==='brief'?rise(e,1.392,2.132):p==='parallel'?1-rise(e,.338,1.022):0
    ask=T.MathUtils.damp(ask,p==='review'?1:0,6.37,d)
    face=T.MathUtils.damp(face,p==='edit'?1:0,5.142,d)
    const inspect=p==='idle'?study:p==='brief'||p==='review'?0:.86
    gaps[0]=mica({...state(0),q:s.q,grip:s.grip,press:s.press,point,high,ask,focusLeft,study:s.q<0?inspect*(1-pointer[0]):0}).gap
    const profile=state(1),drawT=t-s.lastEdit
    const working=p==='idle'?1-profile.look:1
    if(p!=='idle'&&p!=='edit')profile.look=0
    const choose=span(drawT,0,.285,.412,.81)
    const sketch=p==='idle'?.453+.547*span(t%7.91,.413,1.145,5.439,6.418):p==='parallel'?rise(e,.741,1.404):p==='revise'&&e>3.113?1:p==='return'?1-rise(e,.051,.365):0
    draw=T.MathUtils.damp(draw,sketch,7.62,d)
    const salute=span(profile.trick,.023,.163,.761,1)
    // A concrete key press can interrupt a greeting. The wrist still has
    // to land, even if the player taps as the camera is approaching.
    const drawing=Math.max(s.handToKey,choose,(draw>.992?1:draw)*working*(1-salute))
    profile.ask=face*(1-choose)*(1-s.handToKey)*working
    profile.blocked=p==='blocked'?rise(e,.731,1.418):p==='recover'?1-rise(e,0,.74):0
    profile.anticipate=p==='parallel'?span(e,1.123,2.741,4.27,5.094):0
    profile.accept=accept
    profile.nod=p==='parallel'?span(e,0,.148,.207,.406):0
    const path=strokePoint(s)
    tip.fromArray(pen(...path))
    if(choose)tip.lerp(surface.fromArray(pen(.524+.245*s.tint,1.279,.352)),choose)
    if(s.handToKey)tip.lerp(enter.localToWorld(surface.set(0,.036,0)),s.handToKey)
    gaps[1]=relay({...profile,grip:tip,drawing}).gap
    s.tracing=drawing>.992&&!choose&&!s.handToKey
    tip.fromArray(bank(.374,1.211,1.671))
    gaps[2]=wisp({...state(2),read:s.read||0,grip:tip}).gap
    wheel.localToWorld(tip.set(0,.122,.26))
    gaps[3]=skiff({...state(3),q:s.engineQ??-1,grip:tip,verdict:s.verdict,proof:p==='proof'?e:-1,waiting:p==='parallel'||p==='edit'?1:0}).gap
    stage.ground({feet:pads,focus:spine})
    for(const {part,sh,y} of follow){
      part.getWorldPosition(sh.position)
      sh.position.y=y
    }
    s.gaps=gaps
  }}
}
