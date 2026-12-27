import * as T from 'three'
import {span} from './engine/projection.js'

const {sin,cos,PI}=Math,tau=PI*2
// Each solo plays a whole, eased beat from the longer performance.
function cue(key,u,name,t,start,end){
  if(key===name)return u
  if(key!=='demo')return 0
  return T.MathUtils.clamp((t-start)/(end-start),0,1)
}
function budRig(root){
  const get=name=>root.getObjectByName(name)
  const body=get('Apron'),head=get('Pot'),shoot=get('Shoot'),fruit=get('Berry')
  const wave=get('Wave'),pour=get('Pour'),eyes=[get('BeanL'),get('BeanR')]
  const glass=get('Cloche'),seed=get('Seedling')
  const droplets=Array.from({length:11},(_,i)=>get('Drop'+i))
  glass.castShadow=false
  glass.material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec3 n,v;
      void main(){
        vec4 q=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;
        v=-q.xyz;
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:`varying vec3 n,v;
      void main(){
        vec3 N=normalize(n),V=normalize(v),r=reflect(-V,N);
        float rim=pow(1.-clamp(dot(N,V),0.,1.),2.7);
        float left=length((r.xy-vec2(-.56,.53))*vec2(.61,1.));
        float right=length((r.xy-vec2(.73,.13))*vec2(1.,.34));
        float window=(1.-smoothstep(.09,.105,left)+.76*(1.-smoothstep(.065,.082,right)))*step(.0,r.z);
        float glow=smoothstep(.34,.9,r.y);
        gl_FragColor=vec4(.18+.26*rim+.67*window,.74+.36*window,.81+.25*window,.066+rim*.76+window*.84+.16*glow);
      }`
  })
  const nozzle=new T.Vector3(),axis=new T.Vector3(0,0,1),rotation=new T.Euler()
  function nozzleAngle(target,lean,beat){
    target.x=-.72*lean
    target.z=.167*lean+.058*sin(beat+.4)
  }
  return (key,u)=>{
    const p=tau*u,t=u*9,b=p*(key==='demo'?3:1)
    const greet=cue(key,u,'hello',t,.22,2.62)
    const water=cue(key,u,'water',t,2.59,6.16)
    const berry=cue(key,u,'fruit',t,5.68,8.94)
    const hi=span(greet,.02,.26,.75,.99),lean=span(water,.04,.26,.73,.96)
    const surprise=span(berry,.22,.39,.74,.94)
    const squash=sin(berry*5*PI)*sin(PI*berry)**2
    const breath=sin(b)
    body.position.y=.797+.025*breath-.039*lean+.057*squash
    body.rotation.z=.027*sin(p)-.055*hi+.087*lean
    head.rotation.set(.022*sin(b-.3)+.209*lean-.116*surprise,
      -.63*span(water,0,.19,.85,1)+.245*hi+.105*sin(p),
      .051*sin(p+.3)-.122*hi+.16*surprise,'YXZ')
    shoot.rotation.z=.075*sin(b-.75)+.17*lean-.31*squash
    fruit.scale.setScalar(.73+.41*surprise-.092*squash)
    for(const eye of eyes){
      eye.position.x=(eye===eyes[0]?-.189:.189)-.032*lean+.03*hi
      eye.position.y=.004+.055*surprise-.022*lean
      eye.scale.y=1-.91*Math.max(span(u,.169,.181,.188,.202),span(u,.818,.833,.84,.861))+.22*surprise
    }
    wave.rotation.z=hi*(1.99+.38*sin(greet*6*PI))+.104*breath+.39*surprise
    wave.rotation.x=-.54*hi-.29*surprise
    nozzleAngle(pour.rotation,lean,b)
    pour.rotation.z-=.245*surprise
    seed.scale.setScalar(.58+.38*span(water,.32,.74,.83,1))
    // Sample the spout at emission. Each drop travels in gravity to the pot
    // in a fraction of a second, independent of scrubbing direction.
    for(const [j,drop] of droplets.entries()){
      const emitted=.282+j*.037,age=(water-emitted)/.185
      drop.visible=age>=0&&age<=1
      if(!drop.visible)continue
      const at=key==='demo'?(2.59+emitted*3.57)/9:emitted
      const phase=tau*at,beat=phase*(key==='demo'?3:1)
      nozzleAngle(rotation,1,beat)
      nozzle.set(-.673,-.224,.378).applyEuler(rotation).add(pour.position)
        .applyAxisAngle(axis,.027*sin(phase)+.087)
      nozzle.y+=.758+.025*sin(beat)
      drop.position.copy(nozzle)
      drop.position.x+=(-1.063+.085*sin(j*5.27)-nozzle.x)*age
      drop.position.z+=(.431+.091*cos(j*4.21)-nozzle.z)*age
      drop.position.y+=.04*age-(nozzle.y-.23)*age*age
      drop.scale.setScalar(.82+.22*sin(j*4))
    }
  }
}

function owlRig(root){
  const get=name=>root.getObjectByName(name)
  const head=get('Mask'),clock=get('Hour'),arc=get('Arc'),planet=get('Planet')
  const sides=['L','R'].map(tag=>({
    wing:get('Mantle'+tag),eye:get('Eye'+tag),tuft:get('Tuft'+tag),
    feathers:Array.from({length:6},(_,j)=>get('Pinion'+tag+j))
  }))
  return (key,u)=>{
    const p=tau*u,t=9*u
    const scan=cue(key,u,'scan',t,0,3.2)
    const flight=cue(key,u,'flight',t,2.91,6.39)
    const dusk=cue(key,u,'orbit',t,5.66,9)
    const gaze=span(scan,.015,.205,.32,.57)-span(scan,.407,.633,.789,.993)
    const sweep=span(flight,.03,.313,.666,.965)
    const tilt=span(dusk,.01,.253,.772,.98)
    const blink=Math.max(span(u,.158,.176,.19,.217),span(u,.749,.763,.77,.8))
    const turn=span(dusk,0,.15,.81,1)*sin(tau*dusk)
    const hours=u*(key==='demo'?3:1)
    head.rotation.set(.053*sin(tau*hours)-.176*tilt+.078*sweep,
      1.17*gaze+.43*turn+.097*sin(p),-.218*gaze-.116*turn+.052*cos(p),'YXZ')
    clock.rotation.z=-tau*hours-PI*.17-tau*dusk
    arc.rotation.z=.12*sin(p)+tau*dusk
    planet.rotation.z=.54-p-tau*dusk
    for(const [i,{wing,eye,tuft,feathers}] of sides.entries()){
      const s=i?1:-1
      tuft.rotation.z=-s*(.12*sweep+.26*tilt-.062*sin(2*p))
      eye.position.x=.277*s+.033*gaze+.047*turn
      eye.position.y=.046*tilt+.009*sin(2*p)
      eye.scale.y=1-.938*blink
      wing.rotation.z=s*(.083+.037*sin(tau*hours)+sweep*(.963-.172*cos(flight*4*PI)))
      wing.rotation.y=s*(.077+.15*sweep)
      for(const [j,quill] of feathers.entries()){
        const spread=span(flight,.074+.017*j,.313+.017*j,.59+.017*j,.874+.012*j)
        quill.rotation.z=s*((.16-.051*j)+spread*(.83-.296*j))
        quill.rotation.y=s*.18*spread
      }
    }
  }
}

export const garden=[
  {id:'Bud',name:'苔豆',role:'育苗师',angle:.27,center:1.32,focus:1.78,distance:6.23,
   clips:[
    ['demo','连播',9,'苔豆跟你打完招呼，低头照顾幼苗，头顶的草莓也悄悄长大了。'],
    ['idle','待机',4,'头盔里的叶片随着呼吸摇摆。'],
    ['hello','挥手',3,'晃晃园艺手套，歪着脑袋看你。'],
    ['water','浇水',4,'转动壶嘴，水珠落进盆中，幼苗伸展叶片。'],
    ['fruit','结果',3,'头顶沉了一下，原来草莓长大了。']
   ],rig:budRig},
  {id:'Orrery',name:'星晷',role:'观星鸮',angle:.236,center:1.31,focus:1.8,distance:6.24,
   clips:[
    ['demo','连播',9,'星晷转头确认方位，展开六对飞羽，抬头追着黄铜环上的星星看。'],
    ['idle','守时',4,'胸前的指针走一圈，背后的行星慢慢绕行。'],
    ['scan','听风',4,'偏过脑袋，向左右两侧寻找动静。'],
    ['flight','展翅',4,'从外向内依次张开飞羽，再一片片收拢。'],
    ['orbit','观星',4,'星盘转动，行星越过头顶，耳羽随视线向外张开。']
   ],rig:owlRig}
]
