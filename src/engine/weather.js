import * as T from 'three'

// Rain lives between the skyline and the window. Fine beads and a small set
// of rolling trails use the pane's own UVs so orbiting doesn't move them.
export function weather(parent){
  const time={value:0}
  const xyz=[],motion=[]
  let seed=90381
  const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
  for(let i=0;i<2326;i++){
    const x=(rand()-.5)*27,y=rand()*11-3,z=-2.726-rand()*12.1
    const speed=.58+rand()*.63
    for(const n of [0,1]){
      xyz.push(x,y,z)
      motion.push(speed,n)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('flight',new T.Float32BufferAttribute(motion,2))
  const shower=new T.LineSegments(geo,new T.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
    varying float a;
    attribute vec2 flight;
    uniform float time;
    void main(){
      vec3 p=position;
      float v=flight.x;
      float wind=sin(position.y*3.1+time*.94+position.z*.91);
      p.y=mod(p.y-time*4.74*v,12.)-3.1+flight.y*.138*v;
      p.x+=.17*p.y+.18*wind;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      a=(.018+.12*flight.y)*v*(1.-smoothstep(3.,16.,-p.z));
    }`,
    fragmentShader:'varying float a;void main(){gl_FragColor=vec4(.343,.671,.863,a);}'
  }))
  const drops=new T.Mesh(new T.PlaneGeometry(7.36,4.52),new T.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,blending:T.NormalBlending,
    vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec2 p;
      uniform float time;
      float hash(vec2 id){
        vec3 p=fract(vec3(id.xyx)*vec3(.1031,.103,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      vec3 beads(vec2 uv,float falling){
        float trail=0.;
        vec2 cell=uv*mix(vec2(1.),vec2(.55,.142),falling);
        float speed=.346+hash(vec2(floor(cell.x),2.71))*.312;
        float fall=time*speed+13.*hash(vec2(3.84,floor(cell.x)));
        cell.y+=falling*(fall+.14*sin(fall*5.7));
        vec2 tile=floor(cell);
        float r=hash(tile);
        vec2 d=fract(cell)-.5;
        d.x-=(hash(tile+5.741)-.5)*.696;
        d.y-=(r-.5)*.763*(1.-falling);
        d.x+=falling*.01*sin(4.348*uv.y);
        float wet=smoothstep(.57,.72,r);
        trail=wet*falling*(1.-smoothstep(.0,.015,abs(d.x)))*step(.0,d.y)*(1.-smoothstep(.0,.48,d.y));
        d.y*=1.+falling*3.26;
        float radius=.029+.073*hash(tile+3.173);
        float shape=length(d);
        float lip=wet*(1.-smoothstep(radius*.567,radius,shape));
        return vec3(lip,lip*smoothstep(-.741,.155,d.y/radius),trail);
      }
      void main(){
        vec3 wet=beads(p*9.,0.)+beads(p*5.557+.4,1.)*.86;
        float edge=smoothstep(2.6,3.8,abs(p.x))+.33*smoothstep(1.69,2.4,abs(p.y));
        vec3 col=mix(vec3(.213,.752,.99),vec3(.944,.229,.291),smoothstep(.54,2.54,p.x));
        col=mix(col,vec3(.003,.018,.036),wet.y);
        float a=clamp(wet.x*.43+.098*wet.z+.032*edge,0.,.59);
        gl_FragColor=vec4(col,a);
      }`
  }))
  drops.position.set(0,2.683,-2.116)
  drops.name='Glazing • rivulets'
  parent.add(shower,drops)
  return s=>{time.value=s.t}
}
