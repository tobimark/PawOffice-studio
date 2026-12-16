import * as T from 'three'
import {trimRate} from './proof.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// One animated surface is instanced on the design bench and in the city.
// Swell's vertebral motion travels aft. The pectoral fins hinge at their roots.
const vertex=`
attribute float mask;
varying vec3 rest, eyeN,eyeV;
varying float ink;
uniform float time,trim;
void main(){
  rest=position;ink=mask;
  vec3 p=position;
  vec3 n=normal;
  float t=time*2.52;
  if(mask>3.5&&mask<7.5){
    float flap=(.19+.23*sin(t*.71+.82+sign(p.z)*.2))*smoothstep(.16,.42,abs(p.z))*sign(p.z);
    mat2 hinge=mat2(cos(flap),sin(flap),-sin(flap),cos(flap));
    vec2 joint=vec2(-.092,.218*sign(p.z));
    p.yz=hinge*(p.yz-joint)+joint;
    n.yz=hinge*n.yz;
  }
  float f=smoothstep(-.42,1.66,p.x);
  float phase=t-p.x*1.345;
  float roll=.163*sin(t*.65+.74)+.296+.39*f;
  float wave=.106*cos(phase)+.118;
  mat2 bank=mat2(cos(roll),sin(roll),-sin(roll),cos(roll));
  p.yz=bank*p.yz;
  n.yz=bank*n.yz;
  p.y+=f*(.213+.246*sin(phase))-.039*p.x;
  p.x-=f*.078*abs(sin(phase));
  p.x-=max(.0,p.x-.441)*${trimRate}*trim;
  p.z+=f*.153*cos(.62*phase);
  n.xy=mat2(cos(wave),sin(wave),-sin(wave),cos(wave))*n.xy;
  eyeN=normalize(normalMatrix*n);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  eyeV=normalize(-mv.xyz);
  gl_Position=projectionMatrix*mv;
}`
const fragment=`
varying vec3 rest,eyeN,eyeV;
varying float ink;
uniform float time,level,trace;
uniform vec3 deep,lit,gleam;
void main(){
  float phase=mod(ink+.2,4.);
  vec3 n=normalize(eyeN);
  float edge=pow(max(0.,1.-abs(dot(n,normalize(eyeV)))),2.8);
  float l=.184+.604*dot(n,normalize(vec3(-.34,.83,.5)));
  vec3 c=mix(deep,lit,l*l);
  float wave=sin(rest.x*5.2+rest.y*5.2+time*.63)+.36*cos(rest.z*8.15+time);
  float night=.5+.5*wave;
  c*=.81+.18*night;
  c+=mix(deep*.61,lit*.239,.42+.4*sin(rest.x*3.42+time*1.92))*.47;
  c+=lit*.126*pow(.5+.5*cos(rest.x*5.2-rest.z*9.39+time*2.15),5.);
  c+=mix(lit,vec3(.75,1.,1.),.43)*edge*1.41;
  c+=lit*.064;
  if(phase>1.&&phase<2.)c=mix(gleam*.47,vec3(.896,1.,1.),.46+.47*edge);
  if(phase>2.&&phase<3.)c=gleam*1.86;
  if(phase>3.)c=deep*.318;
  // A low density volumetric lattice with moving tracer lines.
  float lane=abs(fract(rest.x*7.+.031*sin(time))- .5);
  float rib=abs(fract((rest.y+rest.z*.14)*8.)-.5);
  float sweep=fract((rest.x+.3)*.31-time*.32);
  float band=1.-smoothstep(.0,.046,sweep);
  float grid=1.-smoothstep(.021,.055,min(lane,rib));
  c+=.065*grid*lit+.276*band*gleam;
  c*=.918+.082*cos(rest.y*274.+time*2.5);
  vec3 wire=mix(lit*.082,lit*1.6,clamp(edge*1.8+grid+band,0.,1.));
  c=mix(c,wire,trace);
  gl_FragColor=vec4(c,level);
}`
const palettes=[
  [0x081b68,0x36eff8,0xffb846],
  [0x612148,0xff983d,0xffef86],
  [0x321e63,0xff6fa0,0x74e9ff]
]
export function makeSwell(stage){
  const source=stage.resources.Swell.scene
  const parts=[]
  source.updateMatrixWorld(true)
  source.traverse(m=>{
    if(!m.isMesh)return
    const g=m.geometry.clone()
    g.applyMatrix4(m.matrixWorld)
    const type=['Midwater','Porpoise','Flash','Slate'].indexOf(m.material.name)
    const mask=type+(/Flipper/.test(m.name)||/Flipper/.test(m.parent.name)?4:0)
    const data=new Float32Array(g.attributes.position.count).fill(mask)
    g.setAttribute('mask',new T.BufferAttribute(data,1))
    g.deleteAttribute('uv')
    parts.push(g)
  })
  const geometry=mergeGeometries(parts)
  geometry.computeBoundingSphere()
  geometry.boundingSphere.radius+=.7
  parts.forEach(p=>p.dispose())
  stage.scene.remove(source)
  const time={value:0},trim={value:0},colors=[0,1,2].map(i=>({value:new T.Color(palettes[0][i])}))
  const local=new T.Group(),outside=new T.Group()
  local.name='Swell study';outside.name='Swell projection'
  stage.scene.add(local,outside)
  function fish(parent,k){
    const uniforms={time,trim,level:{value:1},trace:{value:0},deep:colors[0],lit:colors[1],gleam:colors[2]}
    const whale=new T.Mesh(geometry,new T.ShaderMaterial({
      vertexShader:vertex,fragmentShader:fragment,uniforms,side:T.DoubleSide,
      transparent:true,depthWrite:true,forceSinglePass:true
    }))
    whale.renderOrder=2
    whale.name='Swell live mesh'
    whale.scale.setScalar(k);parent.add(whale)
    const bloom=stage.glow(parent,-.23*k,.05*k,0,palettes[0][1],1,.18)
    bloom.scale.set(3.21*k,1.61*k,1)
    bloom.renderOrder=3
    return {whale,uniforms,bloom}
  }
  const study=fish(local,.781),cast=fish(outside,1.429)
  const hue=new T.Color()
  function update(s){
    const t=s.t
    time.value=t
    trim.value=s.tail||0
    const n=s.tint||0
    for(let i=0;i<3;i++)colors[i].value.set(palettes[n][i])
    const publish=s.shore||0
    const focus=s.dive||0
    const scan=s.wire||0
    local.position.set(.058+.071*Math.sin(t*.548),1.34+.076*Math.sin(t*1.24)+.248*focus,5.201-.079*Math.cos(t*.72))
    local.rotation.set(.094+.13*Math.sin(t*.662),-.336+.226*Math.sin(t*.639),-.083+.052*Math.cos(t*1.022),'YXZ')
    local.position.y+=.154*Math.sin((s.kick||0)*Math.PI)
    local.scale.setScalar(.985+.08*Math.sin((s.kick||0)*Math.PI)+focus*.13)
    study.uniforms.level.value=1
    study.uniforms.trace.value=scan
    study.bloom.material.color.copy(colors[1].value)
    study.bloom.material.opacity=.194+.033*Math.sin(t*.773)
    cast.bloom.material.color.copy(colors[1].value)
    outside.visible=publish>0
    if(outside.visible){
      outside.position.set(6.417-13.365*publish,2.689+.235*Math.sin(5.247*publish),-4.18+.36*Math.sin(3.1416*publish))
      outside.rotation.set(-.317+.12*Math.cos(4.5*publish),.098-.36*Math.cos(6*publish),-.095+.146*Math.cos(5*publish))
      cast.uniforms.level.value=T.MathUtils.smoothstep(publish,0,.088)*(1-T.MathUtils.smoothstep(publish,.894,1))
      cast.bloom.material.opacity=cast.uniforms.level.value*.24
    }
    hue.copy(colors[1].value)
  }
  return {update,local,outside,hue,colors}
}
