import * as T from 'three'

// One low-resolution housing shared across approvals. Only redraw on key travel.
let housing
export function mountChassis(root){
  if(root.querySelector('#chassis'))return
  housing??=createHousing()
  root.prepend(housing.canvas)
  for(const [selector,push] of housing.keys)root.querySelector(selector).onpointerdown=push
}

function createHousing(){
  const canvas=document.createElement('canvas'),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:false,preserveDrawingBuffer:true})
  canvas.id="chassis"
  const keys=new Map()
  renderer.setSize(284,222,false)
  const scene=new T.Scene(),camera=new T.OrthographicCamera(0,568,0,-444,1,600)
  camera.position.z=400
  const vertexShader=`
  varying vec3 pos,n;
  void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    pos=p.xyz;
    n=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*viewMatrix*p;
  }`
  const fragmentShader=`
  varying vec3 pos,n;
  uniform vec3 ink;
  uniform float wear,shine;
  float noise(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){
    vec3 N=normalize(n);vec2 uv=pos.xy/vec2(568.,-444.);
    vec3 L=normalize(vec3(.64,.75,.61));
    float sun=max(dot(N,L),0.);
    float sky=max(dot(N,normalize(vec3(-.58,-.9,.22))),0.);
    float spec=pow(max(dot(N,normalize(L+vec3(0.,0.,1.))),0.),15.);
    float grit=noise(floor(pos.xy/2.));
    float blot=noise(floor(pos.xy/vec2(10.,6.)));
    float edge=1.-abs(N.z);
    vec3 base=ink;
    float w=(grit*.42+blot*.58)+edge*.15;
    if(wear>0.&&w>.897)base=mix(ink,vec3(.21,.125,.082),.77);
    if(wear>0.&&w>.953)base=vec3(.43,.43,.36);
    float spot=1.-smoothstep(.18,.93,distance(uv,vec2(.87,.28)));
    vec3 light=vec3(.125,.155,.19)+sun*vec3(1.2,.91,.62)*(.51+.94*spot)+sky*vec3(.085,.26,.35);
    vec3 c=base*light*(.94+.13*grit)+shine*spec*vec3(1.,.82,.55)*(.24+.86*spot);
    c+=shine*vec3(.04,.13,.18)*max(0.,-N.y)*(.65+.35*grit);
    if(ink.r<.07)c*=.55;
    if(ink.r<.07&&shine>0.)c+=vec3(.025,.089,.102)*edge*sky;
    if(shine<0.)c=ink;
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`
  const black=0x09131a,steel=0x334653,white=0xe5d6b7,blue=0x278b90,brass=0xcc803e
  function plate(x,y,w,h,z,col,r=4,b=2,wear=1,shine=.52){
    const pts=[[r,0],[w-r,0],[w,r],[w,h-r],[w-r,h],[r,h],[0,h-r],[0,r]]
    const shape=new T.Shape(pts.map(([a,d])=>new T.Vector2(a,-d)))
    const geo=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:b>0,bevelThickness:b*.77,bevelSize:b,bevelSegments:1,curveSegments:1})
    const m=new T.Mesh(geo,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{ink:{value:new T.Color(col)},wear:{value:wear},shine:{value:shine}}}))
    m.position.set(x,-y,z);scene.add(m);return m
  }
  const lit=(x,y,w,h,z,col)=>plate(x,y,w,h,z,col,0,0,0,-1)
  function screw(x,y,z){
    plate(x-6,y-6,12,12,z,0x503e31,3,1,0)
    plate(x-4,y-4,8,8,z+3,0x8e8e7d,2,1,0)
    lit(x-3,y-1,6,2,z+6,black)
  }
  function hinge(x,y){
    plate(x,y,90,20,41,black,5,4)
    plate(x+6,y+1,76,14,46,blue,2,3)
    for(const d of [14,62])plate(x+d,y-1,10,18,53,brass,1,2)
    lit(x+28,y+2,20,2,55,0x93c9c3)
  }
  // Rear castings and the feed throat
  plate(25,96,516,231,1,black,16,7)
  plate(14,84,538,232,10,steel,18,6)
  plate(20,78,526,228,18,white,14,6)
  plate(36,98,492,62,27,0x142634,8,5)
  plate(38,105,488,42,34,0x101519,4,4)
  for(const x of [10,536]){
  plate(x,122,20,130,26,0x1b323d,6,4)
  plate(x+2,132,16,88,31,blue,3,3)
  for(let i=0;i<5;i++)plate(x+4,148+i*12,12,4,37,0x14252e,1,1,0)
  plate(x+3,231,14,11,34,brass,2,2)
  }
  for(const x of [33,533])for(const y of [100,288])screw(x,y,28)
  // inset phosphor screen
  plate(44,146,478,155,42,blue,8,4)
  plate(45,150,476,147,49,0x18252a,9,4)
  plate(52,158,462,132,57,black,6,3,0,.08)
  plate(56,164,454,122,61,0x0c2627,6,1,0,-1)
  for(const x of [48,466]){
  plate(x,121,50,32,66,steel,4,4)
  plate(x+5,125,40,21,71,blue,3,3)
  plate(x+16,127,17,16,77,brass,2,2)
  }
  // Lower keyboard is a separate hinged casting.
  plate(22,348,526,80,2,black,14,8)
  plate(22,340,526,78,11,blue,12,6)
  plate(26,335,518,76,20,white,9,6)
  plate(38,341,490,62,28,0x14202b,5,4)
  plate(44,347,478,52,35,black,4,3)
  plate(80,314,400,17,26,steel,3,4)
  hinge(58,308);hinge(416,308)
  for(let x=162;x<400;x+=24)lit(x,316,12,2,35,0x658a91)
  function key(x,w,color,side,selector){
    const pieces=[plate(x,356,w,38,43,side,4,4),plate(x,349,w,35,52,color,3,4,0,.24)]
    function push(d){for(const piece of pieces)piece.position.y+=d;renderer.render(scene,camera)}
    keys.set(selector,()=>{push(-5);setTimeout(()=>push(5),130)})
  }
  key(51,62,0xbdd0c6,steel,'.close')
  key(232,122,0x465c68,0x22343d,'.no')
  key(370,144,0xffb933,0x9c4820,'.ok')
  for(let i=0;i<3;i++)lit(130+i*12,359,7,14,49,i===0?0x6ef1eb:0x286066)
  for(let i=0;i<5;i++)plate(176+i*8,356,3,22,48,0x263941,1,1,0)
  for(const x of [38,534])screw(x,399,27)
  renderer.render(scene,camera)
  return {canvas,keys}
}
