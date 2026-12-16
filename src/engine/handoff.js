import * as T from 'three'
import {contact,pickup,sample} from './transport.js'
import {rise,span} from './projection.js'

// Flight routes carry a physical medium. A call, an acknowledgement or a
// progress event never spawns another drone or another copy of this prop.
const V=(...a)=>new T.Vector3(...a)
const pick=[-8.006,1.897,.481],paint=[-6.089,1.293,4.545],art=[-4.057,1.181,4.662]
const {drop,lift,dock}=contact
const test=[5.855,1.863,5.369],bay=[4.174,1.116,5.579]
const track=(...keys)=>new T.CatmullRomCurve3(keys.map(k=>V(...k)),false,'centripetal')
const stop=[7.541,1.485,2.283]
const paths={
  signal:track(art,[-2.763,2.392,3.892],[-.012,2.413,3.164],[3.62,2.252,3.09],[6.533,2.235,2.556],stop),
  read:track([2.269,1,5.645],[1.94,1.793,3.985],[.038,2.597,2.742],[-3.423,2.856,1.573],[-6.332,3.002,1.864],[-8.23,2.675,1.48],pick),
  ref:track(pick,[-8.024,2.61,1.438],[-6.782,2.854,2.209],[-5.7,1.819,3.371],paint),
  lift:track(paint,[-5.954,1.984,4.175],art),
  lower:track(art,[-4.763,2.456,4.111],[-5.811,2.296,4.089],paint),
  output:track(paint,[-5.73,2.233,4.009],[-3.775,2.493,3.541],[-.655,2.089,3.396],[2.034,1.747,2.56],[4.452,2.284,2.244],[7.299,2.12,1.641],pickup(drop)),
  apply:track(pickup(lift),[5.499,1.75,1.34],[5.304,2.377,2.713],[5.704,2.012,4.203],test),
  check:track(test,[5.192,2.231,5.171],bay),
  retrieve:track(bay,[4.854,2.204,5.461],test),
  back:track(test,[4.524,2.542,4.916],[1.384,2.301,4.096],[-.552,2.66,4.026],[-3.184,2.178,3.841],[-5.88,2.413,4.034],paint),
  resubmit:track(paint,[-5.89,2.211,3.939],[-3.84,2.526,3.728],[-.181,2.347,3.523],[2.682,2.055,3.912],[4.519,2.496,5.105],test),
  collect:track(test,[4.846,2.297,5.513],[3.102,1.872,6.351],[1.644,1.535,6.325],[.157,1.153,6.475]),
  retreat:track([.157,1.153,6.475],[.282,1.841,6.641],[1.548,1.746,6.069],[2.298,1.068,5.674])
}

export function relayFlight({pip,scene,obj,glow},hue){
  const media=obj('BeltWafer1').clone(true)
  media.name='Working copy'
  media.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true}})
  scene.add(media)
  const flare=glow(media,0,.226,0,0x66e8f4,1.257,.65)
  const pool=glow(media,0,-.013,0,0x66e8f4,1,.28)
  const cursor=V(),park=V()
  function fly(s){
    const t=s.t,e=s.elapsed,p=s.phase
    const flip=Math.sin(Math.PI*s.spin)
    const hover=s.hover==='pip'?.35:0
    const yaw=-.741+.197*Math.sin(t*1.064)+hover
    park.set(2.228+.084*Math.sin(t*.834),.923+.096*Math.sin(t*2.166),5.606+.178*Math.cos(t*.721))
    let heading=yaw,lift=0,chip=0,travel=0,lean=0
    cursor.copy(park)
    function route(path,a,b,from,to){
      const u=b>a?rise(e,a,b):1-rise(e,b,a)
      paths[path].getPoint(u,cursor)
      travel=Math.sin(Math.PI*u)
      heading=T.MathUtils.lerp(from,to,rise(u,.173,.917))
      lean=(to<from?.176:-.181)*travel
      lift=.046*Math.sin(t*3.13)*(1-travel)
    }
    function hold(at,turn){
      cursor.fromArray(at)
      heading=turn
      lift=.079*Math.sin(t*2.976)
    }
    if(p==='parallel'){
      if(e<4.131){
        route('read',0,3.858,yaw,.278)
        cursor.lerp(park,1-rise(e,0,.553))
      }else route('ref',4.377,7.043,.278,-.258)
      chip=span(e,3.775,4.189,6.681,7.097)
    }else if(p==='edit'){
      route('lift',0,1.209,-.258,-.846)
    }else if(p==='blocked'||p==='recover'){
      if(p==='blocked'){
        route('signal',0,2.019,-.846,-.344)
        if(e>2.019){
          cursor.y+=.047*Math.sin(t*4.68)
          heading+=.283*Math.sin(t*1.534)
        }
      }else route('signal',2.194,0,-.846,-.344)
    }else if(p==='write'||p==='return'){
      const pass=p==='return'
      const receive=pass?3.952:dock
      if(e<1.135)route('lower',0,1.131,-.846,-.258)
      else if(pass)route('resubmit',1.248,3.952,-.258,-.585)
      else if(e<drop){
        route('output',1.248,drop,-.258,-.56)
        lift*=1-rise(e,drop-.247,drop)
      }else if(e<=contact.lift){
        const u=(e-drop)/(contact.lift-drop)
        cursor.fromArray(pickup(e))
        const arc=span(u,.0,.338,.672,1.)
        cursor.y+=arc*1.027
        cursor.z+=.251*arc
        heading=-.56+.268*Math.sin(Math.PI*u)
        lean=-.102*Math.sin(2*Math.PI*u)
        travel=arc
      }else{
        route('apply',contact.lift,dock,-.56,-.585)
        lift*=rise(e,contact.lift,contact.lift+.237)
      }
      if(e>receive)route('check',receive,receive+1.343,-.585,.646)
      chip=span(e,.912,1.365,receive-.174,receive+.37)
    }else if(p==='proof')hold(bay,.646)
    else if(p==='revise'||p==='collect'){
      const fix=p==='revise'
      if(e<.699)route('retrieve',0,.699,.646,-.585)
      else if(fix){
        if(e<3.49)route('back',.703,3.362,-.585,-.258)
        else route('lift',3.49,4.269,-.258,-.846)
      }
      else if(e<2.432)route('collect',.723,2.368,-.585,-.577)
      else route('retreat',2.45,3.712,-.577,yaw)
      chip=span(e,.484,.886,fix?3.129:2.144,fix?3.435:2.471)
    }else if(s.received!==undefined&&t-s.received<.736){
      // A reopened approval need not replay the delivery.
      const a=t-s.received
      route('retreat',e-a-.656,e-a+.606,-.577,yaw)
      cursor.lerp(park,rise(a,.344,.728))
      lift*=1-rise(a,.344,.728)
    }
    if(s.flyReset){
      cursor.lerp(s.flyReset,1-rise(t-s.flyResetAt,0,1.205))
      if(t-s.flyResetAt>=1.205)s.flyReset=null
    }
    s.travel=travel
    s.pipPosition=pip.position
    pip.position.copy(cursor)
    pip.position.y+=lift+.283*flip
    pip.rotation.set(.016+.065*Math.sin(t*1.254)-.176*Math.sin(t*.874)+.305*travel,heading,
      -.08+.073*Math.sin(t*1.647)+lean+2*Math.PI*s.spin,'YXZ')
    media.visible=chip>.001
    if(media.visible){
      media.position.copy(pip.position)
      media.position.y-=.53
      const flat=p==='write'?span(e,drop-.54,drop,contact.lift,contact.lift+.48):0
      if(flat===1)media.position.fromArray(sample(e))
      media.scale.setScalar(.702*chip)
      media.rotation.set(0,heading*(1-flat),lean*(1-flat),'YXZ')
      flare.material.color.copy(hue)
      if(p==='revise')flare.material.color.setHex(0xf23419)
      pool.material.color.copy(flare.material.color)
      pool.material.opacity=.241+.103*Math.sin(t*16.1)
    }
    s.carry=chip
    s.onBelt=p==='write'&&e>=drop&&e<=contact.lift
    s.samplePosition=media.visible?media.position:null
  }
  return fly
}
