import * as T from 'three'
import {makeWalker} from './engine/walkers.js'
import {makeSkiff} from './engine/skiff.js'
import {makeWisp} from './engine/wisp.js'
import {bank} from './engine/instruments.js'
import {rise,span} from './engine/projection.js'
import {crabWalk} from './steps.js'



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
  const roots=['Mica','Nib','Wisp','Skiff'].map(id=>resources[id].scene)
  for(const [id,strength] of Object.entries({Mica:.17,Relay:.22,Forge:.21,Rover:.29,Kite:.24,Nib:.31,Wisp:.514,Skiff:.89,Pip:.204,Morph:.264,Octo:.243,Kiln:.28})){
    separate(resources[id].scene,strength,true)
  }
  const [pilot,,archive,tech]=roots
  pilot.position.y=tech.position.y=-.64
  const mica=makeWalker(pilot,null,'Mica')
  const wisp=makeWisp(archive),skiff=makeSkiff(tech)
  const crab=crabWalk(tech)
  const ship=archive.getObjectByName('Wisp'),scope=archive.getObjectByName('WispScope')
  const radio=archive.getObjectByName('WispHead'),helm=pilot.getObjectByName('MicaHelm')
  const arms=[0,2].map(n=>pilot.getObjectByName('MicaUpper'+n))
  for(const root of [pilot,resources.Relay.scene,resources.Forge.scene,resources.Rover.scene])for(const k of [0,2])stage.glow(root.getObjectByName('MicaEye'+k),0,0,.022,0x63ffe5,.206,.083)
  const pads=[0,2].map(n=>pilot.getObjectByName('MicaBoot'+n)),spine=pilot.getObjectByName('MicaSpine')
  const follow=[]
  function under(root,id,width,depth,opacity,y){
    const sh=shadow(width,depth,opacity),part=root.getObjectByName(id)
    follow.push({sh,part,y})
  }
  under(archive,'Wisp',2.45,1.238,.61,.013)
  under(tech,'SkiffBody',2.427,1.868,.812,-.622)
  for(let i=0;i<4;i++)under(tech,'SkiffFoot'+i,.38,.4,.85,-.618)
  const tip=new T.Vector3(),wheel=stage.obj('Handwheel')
  const pointer=[0,0,0,0],gaps=[null,null,null,null]
  let ask=0
  return {roots,gaps,tick(s,d){
    const t=s.t
    const {paths={},actions={}}=s.breaks||{}
    for(let i=0;i<4;i++)pointer[i]=T.MathUtils.damp(pointer[i],s.hover===crewIds[i]?1:0,6,d)
    function state(i){
      return {t:t+2.145*i,q:-1,look:pointer[i],trick:rise(t-(s.wave?.[i]??-82),0,i===3?3.777:2.483)}
    }
    const p=s.phase,e=s.elapsed
    const study=span((t+2.327)%9.647,.7,1.7,5.75,7.99)
    // Both recipients sit on the left. First point high at the archive,
    // then sweep down to the desk. A separate response looks at the caller.
    const high=s.assignment?(['Wisp','Forge'].includes(s.assignment)?span(e,.04,.47,.86,1.55):0):
      p==='brief'?span(e,.081,.513,.973,1.392):0
    const point=s.assignment?(['Wisp','Relay','Rover'].includes(s.assignment)?-1:1)*span(e,.04,.47,.86,1.55):
      -high-(p==='brief'?span(e,.892,1.472,1.852,2.183):0)
    const focusLeft=p==='brief'?rise(e,1.561,2.218):p==='parallel'?1-rise(e,.591,1.543):0
    ask=T.MathUtils.damp(ask,p==='review'?1:0,6.37,d)
    const inspect=p==='idle'||p==='rest'?study:p==='brief'||p==='review'?0:.86
    const nod=s.heard<1.16?span(s.heard,.065,.37,.45,.86):0
    gaps[0]=mica({...state(0),q:s.q,grip:s.grip,press:s.press,point,high,ask,nod,focusLeft,study:s.q<0?inspect*(1-pointer[0]):0}).gap
    if((actions.Mica||paths.Mica)&&p==='rest'&&s.q<0){
      const {amount:m=0,name,u=0}=actions.Mica||{}
      const turn=paths.Mica?.turn||0,beat=m*Math.sin(13*u)
      const laugh=name==='laugh'?beat:0,stretch=name==='stretch'?m:0
      spine.rotation.y+=turn*.42
      helm.rotation.y+=turn*.73+(name==='no'?.62*beat:0)
      helm.rotation.x+=(name==='yes'?.36*beat:0)+.29*laugh-.27*stretch
      helm.rotation.z+=name==='look'?.24*m:0
      for(const [i,arm] of arms.entries()){
        arm.rotation.z+=(i?1:-1)*(2.18*stretch+.29*laugh)
        arm.rotation.x-=.33*stretch+.24*laugh+(name==='look'&&i===0?m*.88:0)
      }
    }
    tip.fromArray(bank(.374,1.211,1.671))
    const flight=paths.Wisp
    const {name,amount:m=0,u=0}=actions.Wisp||{}
    gaps[2]=wisp({...state(2),read:s.read||0,ring:name==='tune'?m:0,grip:tip}).gap
    if(flight||m&&s.read<.01){
      const loop=name==='loop'?m:0,peek=name==='peek'?m:0,tune=name==='tune'?m:0
      const beat=m*Math.sin(12*u)
      ship.position.x+=(flight?.x||0)+loop*.85*Math.sin(u*6.28)
      ship.position.z+=(flight?.z||0)+loop*.87+.34*peek
      ship.position.y+=(flight?.y||0)+loop*.39-.27*peek
      ship.rotation.y+=(flight?.turn||0)+(name==='no'?.47*beat:0)
      ship.rotation.z+=.34*loop*Math.cos(6.28*u)-.18*tune
      radio.rotation.x+=.32*peek+(name==='yes'?.37*beat:0)
      radio.rotation.y+=.39*tune*Math.sin(u*9)
      scope.position.z+=.08*tune
    }
    wheel.localToWorld(tip.set(0,.122,.26))
    gaps[3]=skiff({...state(3),q:s.engineQ??-1,grip:tip,verdict:s.verdict,proof:p==='proof'?e:-1,waiting:p==='parallel'||p==='edit'?1:0}).gap
    if(s.engineQ<0)crab(paths.Skiff,actions.Skiff)
    stage.ground({feet:pads,focus:spine})
    for(const {part,sh,y} of follow){
      part.getWorldPosition(sh.position)
      sh.position.y=part===ship&&ship.position.z>2.12?-.62:y
    }
    s.gaps=gaps
  }}
}
