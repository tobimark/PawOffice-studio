import * as T from 'three'
import {ParametricGeometry} from 'three/addons/geometries/ParametricGeometry.js'
import {seats,busy,needsDecision} from './roles.js'
import {seatState} from './signals.js'
const {cos,sin,PI}=Math,turn=2*PI
const cold=new T.Color(0x54f7ef),warm=new T.Color(0xffbb60)
const vertex=`
  varying vec2 U;varying vec3 N,V;varying float h;
  uniform float t;
  void main(){
    U=uv;
    vec3 p=position;
    float f=sin(t*1.83);
    float edge=pow(uv.y,3.);
    p.xz*=1.+.037*f+.05*edge*sin(t*1.83-.74);
    p.y+=.072*f+.026*edge*sin(t*2.7+uv.x*37.699);
    h=p.y;
    vec4 view=modelViewMatrix*vec4(p,1.);
    N=normalMatrix*normal;V=-view.xyz;
    gl_Position=projectionMatrix*view;
  }`
const fragment=`
  varying vec2 U; varying vec3 N,V; varying float h;
  uniform float t; uniform vec3 tone;
  void main(){
    float rim=pow(1.-abs(dot(normalize(N),normalize(V))),2.1);
    float scallop=pow(max(0.,cos(U.x*75.3982)),22.)*smoothstep(.10,.51,U.y);
    float stripe=.8+.2*sin(h*135.+t*3.);
    float ring=1.-smoothstep(.008,.035,abs(.88-U.y));
    float sweep=pow(max(0.,cos(h*6.+t*1.32)),32.);
    float lip=smoothstep(.94,.987,U.y);
    float a=.125+rim*.98+scallop*.47+ring*.52+lip*.62+sweep*.14;
    vec3 col=mix(tone*.84,vec3(.62,1.,1.),min(1.,rim+.35*scallop+.28*ring));
    gl_FragColor=vec4(col*1.24,clamp(a*stripe,0.,1.));
  }`
function bell(u,v,out){
  const a=u*turn,b=v*1.79
  const r=.842*sin(b)*(1+Math.pow(v,3)*.035*cos(12*a))
  out.set(r*cos(a),1.179+.693*cos(b)+v**6*(.058*cos(a*12)+.024*sin(a*6)),r*sin(a))
}
function light(color,alpha=1){
  return new T.MeshBasicMaterial({color,transparent:true,opacity:alpha,depthWrite:false,blending:T.AdditiveBlending})
}
// A single draw of square sparks. The three seed coordinates encode the
// emission site on the plate and phase, so the buffer never needs rewriting.
function sparks(uniforms){
  const count=48,sites=new Float32Array(count*3)
  for(let i=0;i<count;i++){
    const r=.93*Math.sqrt((i+.5)/count),angle=i*2.39996
    sites.set([r*cos(angle),(i*.414214)%1,r*sin(angle)],i*3)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(sites,3))
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,.84,0),1.42)
  return new T.Points(geo,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float t, heightPx, strength;
      uniform vec3 tone;
      varying vec4 tint;
      void main(){
        float seed=position.y;
        float speed=fract(seed*29.17);
        float depth=fract(seed*16.43);
        float u=fract(seed+t*(.118+.127*speed));
        float drift=seed*31.4+t*.81;
        vec2 xz=position.xz*(1.-.32*u)+vec2(cos(drift),sin(drift*.7))*(.04+u*.09);
        float h=.06+u*(.68+depth*.98);
        vec4 view=modelViewMatrix*vec4(xz.x,h,xz.y,1.);
        gl_Position=projectionMatrix*view;
        float width=mix(.025,.056,depth*depth);
        gl_PointSize=clamp(floor(.5+heightPx*.5*projectionMatrix[1][1]*width/max(.1,-view.z)),1.,6.);
        float envelope=smoothstep(.0,.17,u)*(1.-smoothstep(.59,1.,u));
        float pulse=.86+.14*sin(t*(1.1+speed)+seed*52.);
        tint=vec4(mix(tone,vec3(.69,.98,1.),.38*depth),
          strength*envelope*pulse*(.24+.69*depth));
      }`,
    fragmentShader:'varying vec4 tint; void main(){gl_FragColor=tint;}'
  }))
}
export function medusa(stage){
  const {scene,glow}=stage,root=new T.Group(),signal=new T.Group(),body=new T.Group()
  root.position.set(.059,.435,5.201)
  scene.add(root);root.add(signal);signal.add(body)
  signal.visible=false
  // Keep the idle click volume outside the sleeping hologram. Disable the
  // material, not the object, so the stage can still resolve ray hits.
  const hit=new T.Mesh(new T.CylinderGeometry(.63,.98,1.43,12),new T.MeshBasicMaterial({visible:false}))
  hit.position.y=.73
  const tone=cold.clone(),uniforms={t:{value:0},tone:{value:tone},heightPx:{value:1},strength:{value:1}}
  root.add(hit,sparks(uniforms))
  const shade=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,
    transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,forceSinglePass:true})
  const hood=new T.Mesh(new ParametricGeometry(bell,120,21),shade)
  body.add(hood)
  const gem=new T.Mesh(new T.IcosahedronGeometry(.188,0),light(0xffbc53,.82))
  gem.position.y=1.179
  body.add(gem)
  const heart=glow(body,0,1.18,0,0xff9836,1.03,.86)
  const atmosphere=glow(body,0,1.05,0,0x47f8ff,3.8,.134)
  // The emitter is a pool of light lying on the circular glass. A sprite
  // would turn to face the lens and intersect it along a straight chord.
  const pool=new T.Mesh(new T.PlaneGeometry(2.36,2.36),new T.MeshBasicMaterial({
    map:heart.material.map,color:0x4decff,transparent:true,opacity:.43,
    depthWrite:false,blending:T.AdditiveBlending
  }))
  pool.rotation.x=-PI/2
  pool.position.y=.045
  signal.add(pool)
  const hoop=new T.Mesh(new T.RingGeometry(1.032,1.052,96),light(0x52dbfd,.66))
  hoop.rotation.x=-PI/2;hoop.position.y=.054
  signal.add(hoop)
  const cone=new T.Mesh(new T.CylinderGeometry(.87,1.04,1.34,48,1,true),new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms,
    vertexShader:'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 u; uniform vec3 tone; uniform float t; void main(){float ray=pow(max(0.,sin(307.876*u.x+t*.19)),22.);gl_FragColor=vec4(tone,(.035+.13*ray)*pow(1.-u.y,2.));}'
  }))
  cone.position.y=.722;signal.add(cone)
  const pinGeo=new T.OctahedronGeometry(.072),fibres=[]
  for(let i=0;i<6;i++){
    const bearing=(i%2?1:-1)*[2.54,1.57,.68][Math.floor(i/2)]
    const tip=new T.Vector3(sin(bearing)*1.043,.093,cos(bearing)*1.043)
    const span=new T.Mesh(new T.RingGeometry(.928,1.082,16,1,bearing-PI/2-.28,.56),light(0x478caa,.53))
    span.position.y=.058;span.rotation.x=-PI/2
    const pin=new T.Mesh(pinGeo,light(0x5ee3fa))
    pin.position.copy(tip)
    const flash=glow(pin,0,0,0,0x62eeff,.43,.48)
    const thread=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(3*38),3)
    thread.setAttribute('position',positions)
    const fibre=new T.Line(thread,new T.LineBasicMaterial({color:0x42ebee,depthWrite:false,transparent:true,opacity:.79,blending:T.AdditiveBlending}))
    fibre.frustumCulled=false
    const bead=new T.Mesh(pinGeo,light(0xc3ffff,.92))
    signal.add(span,pin,fibre,bead)
    fibres.push({bearing,positions,bead,tip,pin,flash,span,fibre})
  }
  let wanted=false,states=[]
  function sync(s){
    signal.visible=busy(s)
    hit.visible=!signal.visible
    wanted=needsDecision(s)
    states=seats.map(seat=>seatState(s,seat.id))
  }
  function tick(t,focus,dt){
    const c=wanted?warm:cold
    tone.lerp(c,Math.min(1,dt*4))
    uniforms.t.value=t
    uniforms.heightPx.value=stage.rt.height
    uniforms.strength.value=T.MathUtils.damp(uniforms.strength.value,focus?.23:signal.visible?.55:1,6,dt)
    pool.material.color.copy(tone)
    pool.material.opacity=.32*(1+.15*sin(t*1.3))
    if(!signal.visible){
      body.scale.setScalar(.014)
      return
    }
    const bob=.423+.085*sin(t*1.83)
    body.position.y=bob
    body.rotation.y=.118*sin(t*.71)
    const size=T.MathUtils.damp(body.scale.x,focus?.014:1,7,dt)
    body.scale.setScalar(size)
    body.visible=size>.04
    gem.rotation.set(t*.45,t*.89,t*.07)
    heart.material.opacity=.83+.096*sin(2*t)
    atmosphere.material.color.copy(tone)
    for(const [i,f] of fibres.entries()){
      const {tip,positions,bead,pin,span,flash,fibre,bearing}=f
      const state=states[i],working=state==='running',done=state==='done'
      const col=state==='failed'?0xff654b:working?0xffbe52:done?0x7ef4ae:wanted?0xffad39:0x5ee3fa
      pin.material.color.set(col);span.material.color.set(col);flash.material.color.set(col)
      span.material.opacity=working||wanted?.82:done?.65:.27
      flash.material.opacity=working||wanted?.8+.194*sin(5*t-i):.22
      fibre.material.color.set(col);fibre.material.opacity=working?.99:.65
      pin.rotation.y=t;pin.scale.setScalar(working||wanted?1.32:.93)
      fibre.visible=bead.visible=!focus
      if(focus)continue
      for(let j=0;j<38;j++){
        const u=j/37,r=.38*size*(1-u)+1.037*u+.095*sin(u*6.28-t*2+i)*sin(u*PI)
        const theta=bearing+.38*sin(u*7.9+t*1.57+i)*sin(PI*u)+.25*(1-u)
        positions.setXYZ(j,sin(theta)*r,(1.26*size+bob)*(1-u)+tip.y*u,cos(theta)*r)
      }
      positions.needsUpdate=true
      bead.position.fromBufferAttribute(positions,Math.floor(((t*(working?1.1:.34)+.379*i)%1)*37))
      bead.scale.setScalar(working?.83:.44)
    }
  }
  return {sync,tick,hood,hit}
}
