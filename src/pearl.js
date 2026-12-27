import * as T from 'three'

// The atlas renders into a linear HDR target. Draw distant water first, then
// air, the near liquid surface and finally the highlights on the outer glass.
const vertexShader=`
  varying vec3 p,n,eye;
  void main(){
    p=position;
    vec4 v=vec4(p,1.);
    #ifdef USE_INSTANCING
      v=instanceMatrix*v;
    #endif
    vec4 mv=modelViewMatrix*v;
    n=normalMatrix*normal;
    eye=-mv.xyz;
    gl_Position=projectionMatrix*mv;
  }`
function layer(mesh,clock,order,side,fragment){
  mesh.castShadow=mesh.receiveShadow=false
  mesh.renderOrder=order
  mesh.material=new T.ShaderMaterial({
    vertexShader,transparent:true,depthWrite:false,side,uniforms:{phase:clock},
    fragmentShader:`
      varying vec3 p,n,eye;
      uniform float phase;
      void main(){
        vec3 N=normalize(n);
        float facing=abs(dot(N,normalize(eye)));
        float rim=1.-facing;
        ${fragment}
      }`
  })
}
const liquid=`
  float wave=sin(11.*p.x+phase*3.)*.01+sin(7.*p.z+phase*2.)*.008;
  float h=3.785-p.y;
  float meniscus=1.-smoothstep(.003,.022,abs(h-.022-wave));
  float caustic=pow(.5+.5*sin(21.*p.y+phase*2.+3.*sin(5.*p.x+6.*p.z+phase)),10.);
  vec3 teal=mix(vec3(.003,.162,.156),vec3(.002,.022,.038),smoothstep(.0,3.,h));
  teal+=vec3(.01,.31,.34)*(meniscus+caustic*.16+exp(-h*6.)*.53+exp((h-3.23)*4.));
  float mist=.5+.5*sin(7.*p.y+sin(6.*p.x+phase)+4.*p.z+phase);
  float band=exp(-pow(abs(h-1.68)*2.93,2.));
  float alpha=.088+.35*rim*rim+.22*smoothstep(.67,2.7,h)+meniscus*.41;
  alpha+=band*(.28+.15*mist);
  if(h<.001)alpha=.20;
  gl_FragColor=vec4(teal,min(.91,alpha));
`
const glass=`
  float x=N.x;
  float s=x+.015*p.y;
  float glint=smoothstep(.68,.71,-s)*(1.-smoothstep(.78,.79,-s));
  glint*=smoothstep(1.2,3.6,p.y)*.42;
  glint+=.39*(1.-smoothstep(.002,.012,abs(s+.655)))*smoothstep(1.9,3.4,p.y);
  glint+=.27*(1.-smoothstep(.01,.029,abs(s-.85)))*(1.-smoothstep(1.,2.9,p.y));
  float edge=pow(rim,2.);
  gl_FragColor=vec4(vec3(.27,.73,.87)+glint,.018+edge*.55+glint);
`
const air=`
  float spark=smoothstep(.87,.98,dot(N,normalize(vec3(-.49,.63,.62))));
  float edge=smoothstep(.14,.67,rim);
  gl_FragColor=vec4(vec3(.16,.89,.98)*(.37+edge)+spark*2.1,.19+edge*.78+spark);
`

// A pair of impulses crosses the crown cable, then reaches the phosphor
// display. Both use the same 8 s clock and repeat without wall time.
const pulse=`
  uniform float phase;
  float discharge(float path){
    float x=fract(3.*phase/6.2831853-.47*path+.052*sin(phase*4.));
    return exp(-340.*(x-.14)*(x-.14))+.51*exp(-530.*(x-.31)*(x-.31));
  }
`
function monitor(root,phase){
  const trace=root.getObjectByName('PearlVessel').children.find(o=>o.material.name==='PearlTrace')
  trace.visible=false
  const screen=new T.Mesh(new T.PlaneGeometry(.645,.157),new T.ShaderMaterial({
    uniforms:{phase},
    vertexShader,
    fragmentShader:pulse+`
      varying vec3 p;
      void main(){
        float t=17.*p.x+phase;
        float amplitude=.012+.032*discharge(.765+(.319-p.x)*1.5);
        float y=amplitude*(sin(3.*t)+.37*sin(8.*t+phase*3.)+.27*cos(13.*t))+.006*sin(t*6.);
        float grid=step(.94,fract(p.x*14.))*0.035+step(.91,fract(p.y*25.))*0.028;
        float beam=1.-smoothstep(.004,.013,abs(p.y-y));
        gl_FragColor=vec4(vec3(.002,.014,.019)+grid+beam*vec3(3.8,1.46,.22),1.);
      }`
  }))
  screen.position.set(0,4.212,1.36)
  root.add(screen)
  const fibre=root.getObjectByName('PearlCrown').children.find(o=>o.material.name==='Glaze')
  fibre.material=fibre.material.clone()
  fibre.material.onBeforeCompile=shader=>{
    shader.uniforms.phase=phase
    shader.vertexShader='varying float path;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n path=.72*uv.x;')
    shader.fragmentShader=pulse+'varying float path;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      totalEmissiveRadiance+=vec3(4.6,1.64,.17)*(.022+discharge(path));
    `)
  }
}
export function pearl(root){
  const phase={value:0}
  monitor(root,phase)
  // Broad stepped values like a painted miniature. No motion is applied to
  // the sleeper, even when a discharge travels through the cranial lead.
  const body=root.getObjectByName('PearlBody')
  body.material=new T.ShaderMaterial({
    vertexColors:true,uniforms:{phase},
    vertexShader:vertexShader.replace('void main(){','varying vec3 pigment; void main(){pigment=color.rgb;'),
    fragmentShader:pulse+`
      varying vec3 p,n,eye,pigment;
      void main(){
        vec3 N=normalize(n);
        float key=dot(N,normalize(vec3(-.71,.57,.39)));
        float shade=clamp(.33+key*.68,.0,1.);
        float face=smoothstep(3.06,3.16,p.y);
        float ink=mix(shade,floor(5.*shade)/5.,.65);
        ink=mix(ink,.53+.285*key,face);
        float edge=pow(1.-max(0.,dot(normalize(eye),N)),3.);
        vec3 light=mix(vec3(.105,.166,.29),vec3(1.26,1.31,1.27),ink);
        vec3 skin=pigment*light;
        skin*=mix(vec3(1.),vec3(1.05,.96,.94),face);
        float line=sin(p.y*26.+sin(10.*p.x+phase)+phase*2.+sin(12.*p.z-phase));
        skin+=vec3(.21,.87,.85)*((.34-.27*face)*smoothstep(.9,1.,line)*max(.0,N.y)+
             step(.3,edge)*.36+smoothstep(.53,.89,N.x)*.34);
        skin*=vec3(.75,.87,.88)*(.18+.82*smoothstep(1.31,3.41,p.y));
        skin+=vec3(.86,.26,.021)*discharge(.0)*smoothstep(3.39,3.58,p.y);
        gl_FragColor=vec4(skin,1.);
      }`
  })
  const vessel=root.getObjectByName('PearlWindow')
  const water=vessel.children.find(o=>o.material.name==='PearlBrine')
  const pane=vessel.children.find(o=>o.material.name==='PearlGlass')
  const back=water.clone()
  vessel.add(back)
  layer(back,phase,1,T.BackSide,liquid)
  layer(water,phase,3,T.FrontSide,liquid)
  layer(pane,phase,4,T.FrontSide,glass)

  // Replace the static GLB preview bubbles with a single instanced draw.
  root.getObjectByName('PearlFoam').visible=false
  const vents=[[-.742,.379],[.775,-.362],[-.32,.74],[.32,-.74]]
  const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,14,10),null,76)
  layer(bubbles,phase,2,T.FrontSide,air)
  bubbles.frustumCulled=false
  root.add(bubbles)
  const stamp=new T.Matrix4()
  return t=>{
    const a=phase.value=t*Math.PI*2
    for(let i=0;i<bubbles.count;i++){
      const [x,z]=vents[i%4],large=i%5===0
      const u=(t*(large?2:1)+i*.618034)%1
      const r=(large?.046:.019)*(.84+.32*Math.sin(i*42))*
        Math.min(1,u*32,(1-u)*33)
      const spread=.04+.115*u
      stamp.makeScale(r,r*(.93+.08*Math.sin(i+7*a)),r)
      stamp.setPosition(x+spread*Math.sin(i*19+3*a),.628+3.135*u,z+spread*Math.cos(i*27+4*a))
      bubbles.setMatrixAt(i,stamp)
    }
    bubbles.instanceMatrix.needsUpdate=true
  }
}
