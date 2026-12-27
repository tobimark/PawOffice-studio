import * as T from 'three'
import {span} from './engine/projection.js'

// A single surface in linear light. The face is evaluated in the curved
// glass's own coordinates, including the raster and the lifted sticker flap.
const fragmentShader=`
  varying vec2 glass;
  varying vec3 eye;
  uniform float phase,ponder,wink,notice,blink;
  uniform int style;
  float smoothMin(float a,float b,float k){
    float h=max(0.,1.-abs(a-b)/k);
    return min(a,b)-h*h*.25*k;
  }
  float fill(float d){return 1.-smoothstep(-.004,.004,d);}
  float disc(vec2 p,float r){return length(p)-r;}
  float spot(vec2 p,vec2 r){return (length(p/r)-1.)*min(r.x,r.y);}
  mat2 turn(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
  // An umbrella with a scalloped foot, two little fins and a wave crest.
  float outline(vec2 p,float flap){
    vec2 q=vec2(abs(p.x),p.y);
    float hood=length(vec2(q.x,max(0.,q.y-.01)))-.42;
    float d=max(hood,-q.y-.215);
    d=smoothMin(d,disc(q+vec2(0.,.259),.155),.056);
    d=smoothMin(d,disc(q-vec2(.267,-.218),.153),.063);
    vec2 fin=turn(-.47+flap)*(q-vec2(.438,-.128));
    d=smoothMin(d,spot(fin,vec2(.161,.08)),.05);
    vec2 curl=turn(.62)*(p-vec2(.052,.436));
    return smoothMin(d,spot(curl,vec2(.11,.048)),.075);
  }
  // Each point of the face is a whole phosphor cell, even in the atlas's
  // native resolution. Keep eyes and mouth on the grid as the fins bob.
  const float resolution=35.;
  vec2 snap(vec2 p){return floor(p+.5);}
  float pupil(vec2 q,float shut,bool small){
    vec2 a=abs(q);
    if(shut>.65)return float(a.x<=3. && a.y==0.);
    if(small)return float(a.x<=1. && a.x+a.y<=2.);
    float w=notice>.6?2.5:1.5;
    float h=floor(mix(3.,1.,shut));
    return float(a.x<=w && a.y<=h && a.x+a.y<=w+h-1.);
  }
  vec3 resin(vec2 p,float d,float pattern){
    float h=p.y-.19*p.x+.022*pattern;
    vec3 c=vec3(.108,.055,.51);
    if(h>-.28)c=vec3(.036,.141,.76);
    if(h>-.16)c=vec3(.0,.282,.62);
    if(h>-.09)c=vec3(.0,.48,.63);
    if(h>.13)c=vec3(.015,.67,.54);
    if(h>.275)c=vec3(.071,.87,.61);
    if(d>-.072)c=mix(c,vec3(.17,.77,1.22),.42);
    if(d>-.032)c=vec3(.34,1.26,1.34);
    if(d>0.)c=vec3(.01,.068,.164);
    float spec=spot(turn(.58)*(p-vec2(-.209,.26)),vec2(.1,.039));
    spec=min(spec,disc(p-vec2(-.09,.318),.023));
    spec=min(spec,spot(turn(-.72)*(p-vec2(.342,.156)),vec2(.046,.022)));
    if(spec<0.)c=vec3(1.6,2.1,2.);
    vec2 bubble=vec2(abs(p.x)-.256,p.y+.259+.017*sin(phase*2.));
    if(abs(disc(bubble,.035))<.012||disc(bubble+vec2(.055,-.056),.015)<0.)
      c=vec3(.33,.66,1.47);
    return c;
  }
  float diamond(vec2 p){return abs(p.x)+abs(p.y);}
  vec3 foil(vec2 p,vec2 pos,float d,float pattern){
    float hue=floor((p.x*4.2-p.y*3.3+1.6*sin(phase)) * 2. + pattern*.51)*.5;
    vec3 c=vec3(.64,.52,.62)+.39*cos(hue+vec3(.4,2.64,4.));
    float shine=fract(p.x-.37*p.y+.245*sin(phase)+.23);
    if(abs(shine-.5)<.043||abs(shine-.586)<.014)c+=.44;
    if(p.y<-.15)c*=1.-.27*pattern;
    float spark=min(diamond(pos-vec2(-5.,10.)),diamond(pos-vec2(-6.,-8.)));
    if(spark==2.)c=vec3(.06,.036,.12);
    if(spark<=1.||diamond(pos-vec2(-2.,12.))<1.)c=vec3(1.4,1.14,.82);
    if(d>-.018)c=vec3(.017,.01,.049);
    if(d>.013)c=vec3(1.34,1.3,1.08);
    return c;
  }
  void main(){
    bool led=style==1, paper=style==2;
    vec2 xy=snap(glass*resolution),g=xy/resolution;
    float pattern=mod(xy.x+xy.y,2.);
    vec3 bg=vec3(.003,.009,.024)+vec3(.005,.045,.072)*exp(-2.*dot(g,g));
    float back=sin(phase*2.);
    for(int i=0;i<7;++i){
      float k=float(i);
      vec2 pos=vec2((.65+.121*sin(k*12.15))*(mod(k,2.)*2.-1.),.54*sin(2.28*k+.46));
      vec2 v=abs(xy-snap(pos*resolution+vec2(0.,sin(phase+k))));
      float shine=.55+.45*cos(k+phase*2.);
      if(v.x+v.y<=shine*1.63)bg+=vec3(.123,.38,.47)*shine;
    }
    float bob=back*.042;
    if(spot(g+vec2(0.,.557),vec2(.31-bob,.022))<0.)bg+=vec3(.002,.051,.064);

    float squeeze=style==0?ponder:0.;
    float size=1.-.35*squeeze+.039*notice;
    float tilt=.068*sin(phase)+wink*.143-notice*.137-(paper?.071:0.);
    vec2 pos=xy-snap(resolution*vec2(.045*sin(phase),bob-.031+.025*notice));
    vec2 p=turn(tilt)*pos/(resolution*size);
    p*=vec2(1.+.022*back,1.-.032*back);
    float flap=.17*sin(phase*4.)+.63*notice;
    float d=outline(p,flap);
    float side=p.x-p.y-(.651-.137*ponder+.01*back);
    float edgeDistance=paper?max(d,side*.707):d;
    vec3 glow=led?vec3(.158,.044,.01):vec3(.006,.083,.116);
    vec3 c=bg+glow*exp(-max(edgeDistance,0.)*11.)*.46;
    if(paper?(d<.057 && side<=0.):d<.03){
      vec2 offset=vec2(1.48*sin(phase*2.)+.94*notice,.75*cos(phase*2.)+.83*notice);
      if(paper)offset+=vec2(-1.-2.*ponder,1.+ponder);
      vec2 cell=pos-snap(offset);
      bool small=squeeze>.4;
      float width=small?4.:notice>.6?6.:5.;
      vec2 l=cell+vec2(width,floor(tilt*width+.5)),r=cell-vec2(width,floor(tilt*width+.5));
      float shut=max(wink,blink);
      float eyes=max(pupil(l,blink,small),pupil(r,shut,small));
      float cheek=width+(notice>.5?5.:4.);
      vec2 u=cell-vec2(0.,floor(tilt*cell.x+.5));
      bool blush=abs(abs(u.x)-cheek)<2. && abs(u.y+3.5)<1. && squeeze<.5;
      bool smile=(cell.y==-3. && (cell.x==0.||abs(cell.x)==2.))||(cell.y==-4.&&abs(cell.x)==1.);
      if(led){
        vec2 v=abs(glass*resolution-xy);
        float lamp=1.-smoothstep(.365,.45,max(v.x,v.y));
        float on=smile?1.:eyes;
        if(ponder>.44){
          float column=clamp(floor(cell.x/7.+.5),-1.,1.);
          float distance=length(cell-vec2(column*7.,0.));
          on=step(distance,1.5)*(.11+.94*pow(.5+.5*cos(phase*6.-2.09*column),3.));
          blush=false;
        }
        c=vec3(.005,.006,.013)+lamp*vec3(.031,.025,.022);
        c+=vec3(2.5,.84,.052)*(.087+.93*lamp)*on;
        if(blush)c+=vec3(.91,.054,.008)*lamp;
        if(d>-.012)c=vec3(.21,.092,.031)+.061*lamp;
      }else{
        c=paper?foil(p,pos,d,pattern):resin(p,d,pattern);
        if(eyes>.5||smile)c=vec3(.003,.004,.025);
        if(blush)c=vec3(1.21,.113,.097);
        if(!paper&&eyes>.5&&(length(l-vec2(0.,1.))<.5||length(r-vec2(0.,1.))<.5))c=vec3(1.16,1.56,1.9);
        if(paper){
          // Reflect only the lifted corner across the diagonal crease.
          float flapEdge=outline(p-vec2(side,-side),flap)-.057;
          if(flapEdge<0.){
            c=side>-.056?vec3(.29,.24,.485):side>-.117?vec3(.67,.66,.91):vec3(1.22,1.11,.86);
            if(ponder>.51){
              vec2 dotPos=pos-snap(turn(-tilt)*vec2(7.,-7.));
              if(min(diamond(dotPos),min(diamond(dotPos+2.),diamond(dotPos-2.)))<1.)c=vec3(.018,.009,.059);
            }
          }else if(flapEdge<.04)c*=.48;
        }
      }
    }
    if(ponder>.01&&style==0&&d>=.03){
      vec2 b=g-vec2(sign(g.x)*.589*ponder,.078*sin(phase*4.+sign(g.x)));
      vec2 v=b/((.126+.012*sin(phase*6.+sign(g.x)))*ponder);
      if(length(v)<1.){
        c=v.y>-.12?vec3(.013,.62,.74):vec3(.052,.2,.78);
        if(length(v)>.78)c=vec3(.281,.85,1.18);
        if(length(v-vec2(-.32,.4))<.26)c=vec3(1.75);
      }
    }
    if(notice>.01){
      vec2 badge=(pos-snap(turn(-tilt)*vec2(13.,12.)))/notice;
      float ring=length(badge);
      if(ring<5.4)c=vec3(.098,.013,.012);
      if(ring<4.3)c=vec3(1.73,.385,.021);
      if(diamond(badge)<=2.||(badge.x*badge.y==0. && ring<=3.))c=vec3(2.4,2.,1.46);
    }
    g=glass;
    // Preserve a quiet raster when the tube occupies only a few pixels.
    float scan=g.y*92.;
    c*=1.-.075*(1.+sin(scan*6.283))*(1.-smoothstep(.3,.58,fwidth(scan)));
    vec2 n=g/vec2(.923,.735);
    float edge=length(pow(abs(n),vec2(4.)));
    c*=1.-.54*smoothstep(.45,1.06,edge);
    float reflectX=g.x-.245*g.y+.19*eye.x;
    float streak=fill(abs(reflectX+.65)-.063)+.62*fill(abs(reflectX+.546)-.009);
    c+=vec3(.087,.142,.173)*streak*smoothstep(-.27,.72,g.y);
    c+=vec3(.07,.19,.21)*smoothstep(.76,1.15,edge)*max(.0,g.y);
    gl_FragColor=vec4(c,1.);
  }
`

export function pictureTube(){
  const geo=new T.PlaneGeometry(1.846,1.47,56,48)
  const v=geo.attributes.position
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i)
    const dx=Math.max(0,Math.abs(x)-.682),dy=Math.max(0,Math.abs(y)-.494)
    const k=1-Math.min(1,.241/Math.hypot(dx,dy))
    v.setXYZ(i,x-Math.sign(x)*dx*k,y-Math.sign(y)*dy*k,.069*(1-(x/.923)**2)*(1-(y/.735)**2))
  }
  const uniforms={phase:{value:0},style:{value:0},ponder:{value:0},wink:{value:0},notice:{value:0},blink:{value:0}}
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({uniforms,fragmentShader,
    vertexShader:`
      varying vec2 glass;
      varying vec3 eye;
      void main(){
        glass=position.xy;
        vec4 p=modelViewMatrix*vec4(position,1.);
        eye=normalize(-p.xyz)*mat3(modelViewMatrix);
        gl_Position=projectionMatrix*p;
      }`
  }))
  // Use the atlas clock exclusively. Scrubbing backwards and switching ink
  // while paused must not advance the face or start an independent timer.
  function show(key,u){
    const demo=key==='demo',t=u*8
    uniforms.phase.value=2*Math.PI*u*(demo?2:1)
    uniforms.ponder.value=demo?span(t,1.2,1.76,3.45,4.04):key==='ponder'?span(u,0,.16,.83,1):0
    uniforms.wink.value=demo?span(t,4.42,4.64,5.14,5.39):key==='wink'?span(u,.24,.37,.63,.75):0
    uniforms.notice.value=demo?span(t,5.92,6.24,7.31,7.66):key==='notify'?span(u,.14,.31,.73,.92):0
    uniforms.blink.value=demo?span(t,.76,.85,.91,1.03)+span(t,5.83,5.94,5.99,6.12):span(u,.056,.094,.11,.163)
  }
  return {mesh,style:uniforms.style,show}
}
