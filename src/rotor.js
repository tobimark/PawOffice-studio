import * as T from 'three'
import {rise,span} from './engine/projection.js'

const tau=Math.PI*2,{sin,cos}=Math
const mix=T.MathUtils.lerp
export const rotorClips=[
  ['demo','连播',9,'小旋在半空接住一颗螺栓，转腕看一眼，再把它抛回去。'],
  ['idle','悬停',4,'铜桨带动机身起伏，两只脚随惯性轻摆。'],
  ['look','张望',4,'先往左，再往右。眼灯先动，头盔和尾翼跟着转。'],
  ['smile','眯眼笑',3,'点阵眼弯成月牙，爪子跟着抬起。'],
  ['catch','接螺栓',4,'从侧面看夹爪闭合，慢放观察转腕和抛出。'],
  ['spin','转身',2,'尾翼绕行一周，双臂随转身向外展开。']
]

// The static Blender preview has individual diodes. In the atlas the same
// staggered grid sits just underneath the smoked glass, in helmet space.
function visor(mesh){
  const gaze={value:new T.Vector2()},lid={value:0},joy={value:0}
  mesh.castShadow=mesh.receiveShadow=false
  mesh.material=new T.ShaderMaterial({
    uniforms:{gaze,lid,joy},
    vertexShader:`
      varying vec3 p,n,v;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        p=position;
        n=normalMatrix*normal;
        v=-eye.xyz;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec3 p,n,v;
      uniform vec2 gaze;
      uniform float lid,joy;
      float mask(float x,float r,float w){return 1.-smoothstep(r-w,r+w,x);}
      float profile(vec2 uv){
        vec2 q=uv-gaze;
        q.x=abs(q.x)-.205;
        float slit=length(vec2(q.x,q.y/max(.095,1.-lid)))-.121;
        vec2 d=q+vec2(0.,.035);
        float arc=d.y>0.?abs(length(d)-.106):length(vec2(abs(d.x)-.106,d.y));
        return mix(slit,arc-.028,joy);
      }
      void main(){
        vec3 N=normalize(n),V=normalize(v);
        vec3 r=reflect(-V,N);
        float rim=pow(1.-max(.0,dot(N,V)),2.);
        vec3 c=mix(vec3(.016,.008,.007),vec3(.005,.011,.017),smoothstep(-.34,.17,p.y));
        c+=vec3(.014,.019,.024)*smoothstep(.0,.33,r.y);
        c+=rim*vec3(.035,.073,.094);
        float sky=mask(abs(r.y+.21),.083,.031)*mask(abs(r.x),.86,.03);
        c+=sky*vec3(.015,.009,.004);
        vec2 uv=p.xy/vec2(.022,.019);
        float row=floor(uv.y+.5);
        float x=floor(uv.x+.5-.5*mod(row,2.))+.5*mod(row,2.);
        vec2 pixel=vec2(x*.022,row*.019);
        float led=mask(length(p.xy-pixel),.0086,.0016);
        float eye=mask(profile(pixel),.0,.007);
        vec3 honey=vec3(3.1,.906,.094);
        c+=vec3(.0015,.001,.001)*led;
        c+=honey*(led*.94+.037)*eye;
        c+=vec3(.38,.066,.007)*exp(-max(.0,profile(p.xy))*34.);
        // Broad, split skylights and small hot spots slide over the LEDs.
        float glint=mask(length((r.xy-vec2(-.49,.66))*vec2(.57,1.)),.083,.024)
                 +.54*mask(length((r.xy-vec2(.69,.425))*vec2(1.,.55)),.077,.019);
        c+=glint*mask(-r.z,.0,.07)*vec3(.8,1.,1.09);
        c+=vec3(.09,.16,.22)*mask(abs(r.x+.94),.022,.019)*smoothstep(.08,.42,r.y);
        c+=vec3(.06,.088,.093)*mask(length(r.xy-vec2(-.51,.6)),.216,.17)*max(.0,r.z);
        gl_FragColor=vec4(c,1.);
      }`
  })
  return {gaze,lid,joy}
}

const forward=new T.Vector3(0,0,1)
const lookLeft=t=>span(t,1.39,2.13,2.53,3.04)
const lookRight=t=>span(t,2.64,3.14,3.55,4.58)
export function rotor(root){
  const node=name=>root.getObjectByName('Rotor'+name)
  const body=node('Body'),head=node('Head'),prop=node('Prop'),bolt=node('Bolt')
  node('Leds').visible=false
  const {gaze,lid,joy}=visor(node('Visor'))
  const arms=['L','R'].map(key=>({
    strut:node('Strut'+key),ram:node('Ram'+key),grip:node('Grip'+key),foot:node('Boot'+key),
    jaws:[node('Jaw'+key+'A'),node('Jaw'+key+'B')]
  }))
  const delta=new T.Vector3(),elbow=new T.Vector3()
  const pivot=new T.Vector3(0,.818,0)
  // All poses are absolute. The grip and the sliding ram share an elbow;
  // the grip's local X is the axis of the bolt between its two jaws.
  function pose(key,t,u){
    const demo=key==='demo',phase=tau*u
    const beat=phase*(demo?3:1)
    const turn=demo||key==='spin'?rise(t,7.55,8.58):0
    const twirl=sin(Math.PI*turn)
    const left=lookLeft(t)
    const right=demo||key==='look'?lookRight(t):0
    const smile=demo||key==='smile'?span(t,3.55,3.83,4.26,4.54):0
    const handle=demo||key==='catch'
    const attend=handle?span(t,4.46,4.95,7.49,7.89):0
    const grab=span(t,5.36,5.89,6.04,6.51)
    const study=span(t,6.04,6.53,6.96,7.35)
    const reach=handle?span(t,5.31,5.94,7.4,7.89):0
    const wind=span(t,6.85,7.1,7.12,7.26)
    const throwUp=handle?span(t,7.09,7.34,7.46,7.81):0
    const lift=sin(beat),lag=sin(beat-.87)
    const look=right-left
    joy.value=smile
    lid.value=key==='idle'?span(u,.63,.65,.66,.69):
      span(t,.96,1.03,1.08,1.18)+span(t,2.61,2.68,2.72,2.8)+span(t,6.78,6.84,6.87,6.96)
    const glance=demo||key==='look'?lookRight(t+.1)-lookLeft(t+.1):0
    const down=demo?span(t,0,.1,.68,1.46):0
    gaze.value.set(.014*sin(phase*2)+.043*glance+.061*attend-.072*study,
      -.042+.018*lag-.056*down+.051*left-.049*attend-.014*study+.112*throwUp)
    body.rotation.set(.031*lag+.076*study-.086*throwUp+.078*twirl,
      .073*sin(phase)+.243*look+.221*attend+.585*grab-.18*study+turn*tau,
      -.041*lift+.063*left-.064*right-.088*grab+.067*wind-.152*twirl,'YXZ')
    body.position.copy(pivot).applyQuaternion(body.quaternion).negate().add(pivot)
    body.position.x+=.045*sin(phase*2.)+.073*look+.105*grab+.19*throwUp
    body.position.z+=.15*throwUp
    body.position.y+=.055*lift+.07*smile-.051*wind+.097*throwUp+.083*twirl
    head.rotation.set(.021*lag+.069*study-.083*throwUp-.041*left,
      .245*look+.165*attend-.145*grab-.105*study+.168*twirl,
      .034*sin(phase*2.)-.104*smile-.069*study,'YXZ')
    for(const [i,{strut,ram,grip,foot,jaws}] of arms.entries()){
      const s=i?1:-1,k=i?0:reach
      const swing=sin(beat-s*.67)
      foot.rotation.set(.325+.13*swing+.186*twirl,
        .178*s+.067*lift,.385*s+.117*lag-.155*twirl)
      elbow.set(s*(.656+.03*swing+.106*twirl+.105*smile),.413+.039*lag+.036*s*look,.157+.052*lift)
      if(!i){
        // Sweep around the hanging boot during extension and recovery.
        elbow.x=mix(elbow.x,-.487+.04*study+.188*throwUp,k)-.72*k*(1-k)
        elbow.y=mix(elbow.y,.514+.055*grab-.041*wind+.051*throwUp,k)
        elbow.z=mix(elbow.z,.562+.033*grab+.151*throwUp,k)
      }
      delta.subVectors(elbow,strut.position)
      ram.scale.z=delta.length()
      ram.quaternion.setFromUnitVectors(forward,delta.normalize())
      strut.quaternion.copy(ram.quaternion)
      grip.position.copy(elbow)
      const pitch=mix(1.19+.146*swing-.47*smile-.23*twirl,-.12+.144*wind-.497*throwUp,k)
      const yaw=mix(-.29*s+.13*lag,1.07-.708*grab-.29*wind+.155*throwUp,k)
      const roll=mix(-s*1.24+.12*lift,(1.-grab)*1.48-.48*wind-.35*throwUp,k)
      grip.rotation.set(pitch,yaw,roll,'YXZ')
      const closed=span(t,5.86,5.99,7.16,7.26)
      const opening=mix(.248+.092*lag+.154*smile,.55*(1.-closed),k)
      jaws[0].rotation.x=-opening
      jaws[1].rotation.x=opening
    }
  }
  function held(){
    const grip=arms[0].grip
    bolt.position.set(0,0,.468).applyQuaternion(grip.quaternion).add(grip.position)
      .applyQuaternion(body.quaternion).add(body.position)
    bolt.quaternion.multiplyQuaternions(body.quaternion,grip.quaternion)
  }
  // Sample the actual jaw transform at both boundaries. Even a jump directly
  // into the flight arc must have the same release point as continuous play.
  const arrival=5.95,release=7.23
  const ranges={demo:[0,9],idle:[-1,-1],look:[1.25,4.62],smile:[3.3,4.68],catch:[4.18,8.02],spin:[7.45,8.83]}
  function sample(key,t){
    const [start,end]=ranges[key]
    pose(key,t,(t-start)/(end-start))
    held()
    return {position:bolt.position.clone(),rotation:bolt.quaternion.clone()}
  }
  function trajectory(key){
    const pickup=sample(key,arrival),launch=sample(key,release)
    const before=sample(key,release-.005)
    const velocity=launch.position.clone().sub(before.position).multiplyScalar(200)
    return {pickup,launch,velocity}
  }
  const paths={demo:trajectory('demo'),catch:trajectory('catch')}
  return (key,u,duration)=>{
    const [start,end]=ranges[key]
    const t=mix(start,end,u)
    pose(key,t,u)
    prop.rotation.y=u*duration*tau*2+.27*sin(tau*u)
    const path=paths[key]
    bolt.visible=!!path&&t>4.49&&t<7.69
    if(!bolt.visible)return
    const {pickup,launch,velocity}=path
    bolt.scale.setScalar(span(t,4.49,4.62,7.55,7.69))
    if(t<arrival){
      const slide=rise(t,5.39,arrival)
      bolt.position.set(1.12+.54*(1-rise(t,4.49,4.98)),.612+.031*cos(5*t),.612).lerp(pickup.position,slide)
      bolt.quaternion.identity().slerp(pickup.rotation,slide)
    }else if(t<=release)held()
    else{
      const dt=t-release
      bolt.position.copy(launch.position).addScaledVector(velocity,dt)
      bolt.position.y-=4.9*dt*dt
      bolt.quaternion.copy(launch.rotation)
      bolt.rotateZ(-6*dt)
    }
  }
}
