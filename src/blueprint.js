import * as T from 'three'

// The two jaw centres are the pivots of a translucent drafting film.
// All measurements are taken in Morph's own frame, before station placement.
export function blueprint(root){
  const hand=s=>root.getObjectByName('MorphWrist'+s)
  const left=hand('L'),right=hand('R')
  const film=new T.PlaneGeometry(1,1)
  const shade=new T.ShaderMaterial({
    uniforms:{power:{value:0},clock:{value:0}},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      varying vec2 uv0;
      void main(){
        uv0=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 uv0;
      uniform float power,clock;
      float segment(vec2 p,vec2 a,vec2 b){
        vec2 q=b-a;
        float w=clamp(dot(p-a,q)/dot(q,q),0.,1.);
        return 1.-smoothstep(.85,1.88,length(p-a-q*w));
      }
      void main(){
        vec2 p=(uv0-.5)*vec2(176.,96.);
        vec2 edge=vec2(88.,48.)-abs(p);
        vec2 lattice=abs(mod(p+4.,8.)-4.);
        float sweep=exp(-abs(p.x+88.-mod(clock*71.,192.))*.1);
        float ruled=.24*(1.-smoothstep(.17,.92,min(lattice.x,lattice.y)));
        float stroke=1.-smoothstep(1.3,2.1,min(edge.x,edge.y));
        if(min(edge.x,edge.y)<5.&&max(edge.x,edge.y)<16.)stroke=1.;
        vec2 q=vec2(abs(p.x),p.y);
        float route=segment(q,vec2(0,34),vec2(38,16))+
          segment(q,vec2(0,-2),vec2(38,16))+
          segment(q,vec2(0,-32),vec2(38,-14))+
          segment(q,vec2(38,16),vec2(38,-14))+
          segment(q,vec2(0,-2),vec2(0,-32));
        route+=.52*segment(q,vec2(0,17),vec2(19,8))+.52*segment(q,vec2(19,25),vec2(0,16));
        route+=.48*segment(q,vec2(19,7),vec2(19,-23))+.48*segment(q,vec2(38,1),vec2(0,-17));
        if(q.x>50.&&q.x<74.&&abs(q.y)<25.&&mod(q.y+27.,9.)<2.8)
          route=step(q.x,56.+mod(floor((q.y+27.)/9.)*7.,18.));
        float hot=step(length(q-vec2(38.,16.)),3.6)+step(length(q-vec2(0.,-32.)),3.6);
        float ink=clamp(route+stroke+ruled+.48*sweep,0.,1.);
        vec3 col=mix(vec3(.006,.044,.069),vec3(.132,1.23,1.28),ink);
        gl_FragColor=vec4(mix(col,vec3(2.4,1.23,.27),hot),power*(.81+.16*ink));
      }`
  })
  const paper=new T.Mesh(film,shade)
  paper.name='Survey film'
  paper.visible=false
  root.add(paper)
  const a=new T.Vector3(),b=new T.Vector3(),x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3()
  const basis=new T.Matrix4()
  return function tick(t,weight){
    paper.visible=false
    if(weight<.02)return
    root.worldToLocal(left.localToWorld(a.set(0,-.21,0)))
    root.worldToLocal(right.localToWorld(b.set(0,-.21,0)))
    const width=a.distanceTo(b)
    const power=weight*T.MathUtils.smoothstep(Math.min(a.y,b.y),1.16,1.36)*
      T.MathUtils.smoothstep(Math.min(a.z,b.z),.43,.625)
    if(power<.01||width<.1)return
    x.subVectors(b,a).normalize()
    z.crossVectors(x,y.set(0,.66,-.75)).normalize()
    y.crossVectors(z,x)
    paper.position.lerpVectors(a,b,.5)
    paper.scale.set(width,.53*power,1)
    paper.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z))
    shade.uniforms.power.value=power
    shade.uniforms.clock.value=t
    paper.visible=true
  }
}
