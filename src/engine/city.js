// The harbor is built in world space with a single vertex-colour light model.
// The city, rail bed, catenary, type and navigation lights are static batches.
// Vehicles each own one rigid batch and follow independent tracks.
import * as T from 'three'
import {weather} from './weather.js'

const V=(x,y,z)=>new T.Vector3(x,y,z)
const {sin,PI}=Math
const black=0x101827, blue=0x233349, metal=0x465b72, cyan=0x4bdddb, gold=0xffaf52, red=0xff5362
const colors=new Map()
function color(value){
  if(typeof value==='object')return value
  if(!colors.has(value))colors.set(value,new T.Color(value))
  return colors.get(value)
}

const vertex=`
attribute vec3 ink;
varying vec3 vInk;
varying vec3 world;
varying vec2 coords;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  coords=uv;
  vInk=ink;
  world=p.yzx;
  gl_Position=projectionMatrix*viewMatrix*p;
}`
const fragment=`
varying vec3 vInk;
varying vec3 world;
varying vec2 coords;
uniform sampler2D signs;
uniform vec4 portLight;
uniform float seaFog,clock;
void main(){
  vec3 c=vInk;
  if(coords.x>0.)c*=texture2D(signs,coords).rgb;
  float dist=smoothstep(8.,42.,-world.y);
  float lower=1.-smoothstep(-7.,1.4,world.x);
  float mid=smoothstep(5.,26.,-world.y)*(1.-smoothstep(0.,6.,world.x));
  vec3 mist=mix(vec3(.026,.057,.092),vec3(.17,.254,.326),dist);
  c=mix(c,mist,dist*.92)+mid*vec3(.006,.013,.024);
  c=mix(c,vec3(.059,.070,.116),lower*.82)+vec3(.033,.007,.002)*lower*mid;
  // Colour spill from the two signs runs down the facades. On the train
  // this reads as sliding reflections without any screen-space post effects.
  vec3 left=(world-vec3(2.23,-12.15,-5.22))*vec3(.39,.66,.85);
  vec3 right=(world-vec3(2.84,-11.78,2.52))*vec3(.39,.66,.85);
  float nearRail=1.-smoothstep(4.5,9.,-world.y);
  vec3 spill=vec3(.002,.059,.067)*max(0.,1.22-dot(left,left)*.31)+vec3(.088,.012,.02)*max(0.,1.22-dot(right,right)*.31);
  c+=spill*clamp(1.-c.r-c.g,.12,.87);
  float pane=abs(world.x-1.6);
  float windowBand=1.-smoothstep(.0,.21,pane);
  c+=nearRail*windowBand*(vec3(.004,.116,.147)*max(0.,1.-abs(world.z+1.97)*1.41)+vec3(.113,.012,.031)*max(0.,1.-abs(world.z-1.04)*1.73));
  float port=smoothstep(6.11,14.4,-world.y);
  float silver=smoothstep(1.2,6.,world.x)*port;
  float misty=.109*port+.139*silver;
  float ice=exp(-abs(world.z+1.6)*.389);
  c=mix(c,vec3(.088,.185,.282),misty);
  c+=mix(vec3(.014,.019,.053),vec3(.031,.086,.117),ice)*port;
  c+=vec3(.106,.021,.036)*max(0.,1.28-dot(right,right)*.149);
  c+=vec3(.014,.095,.123)*max(0.,1.02-dot(left,left)*.222);
  c+=vec3(.133,.078,.061)*smoothstep(1.3,4.6,-world.x)*port;
  // Light scatters at distance. Keep the near train and neon distinct
  // from the skyline, even when the lower harbour fills up with fog.
  float bank=smoothstep(3.,32.,-world.y);
  float veil=bank*portLight.a;
  c=mix(c,portLight.rgb,veil*.84);
  c+=portLight.rgb*portLight.a*(.035+.053*silver);
  if(seaFog>.0){
    float height=1.6+.64*sin(world.z*.31-clock*.21)+.52*sin(world.y*.49+clock*.12);
    float basin=1.-smoothstep(height-2.8,height+3.1,world.x);
    float vapour=(.2+.67*basin)*smoothstep(2.4,14.,-world.y);
    c=mix(c,portLight.rgb,seaFog*vapour);
  }
  gl_FragColor=vec4(c,1.);
}`

function batch(name,parent,material){
  const pos=[],rgb=[],tex=[],ids=[]
  const face=(a,b,c,d,ink,light=1,uv)=>{
    const n=pos.length/3, base=color(ink)
    pos.push(...a,...b,...c,...d)
    for(let i=0;i<4;i++)rgb.push(light*base.r,light*base.g,light*base.b)
    if(uv)tex.push(...uv)
    else tex.push(0,0,0,0,0,0,0,0)
    ids.push(n,n+1,n+2,n+2,n+3,n)
  }
  // Polygon profiles in XY, extruded along Z. Front is counter-clockwise.
  function shell(points,z,d,c,cap=1){
    const front=points.map(([x,y])=>[x,y,z+d/2]),back=points.map(([x,y])=>[x,y,z-d/2])
    for(let i=0;i<points.length;i++){
      const n=(i+1)%points.length
      const dx=points[n][0]-points[i][0],dy=points[n][1]-points[i][1]
      const len=Math.max(.001,Math.hypot(dx,dy))
      const fresnel=Math.max(0,-dx/len)*.76+Math.max(0,dy/len)*.45
      face(front[i],back[i],back[n],front[n],c,.32+fresnel)
    }
    const ink=color(c),k=pos.length/3
    for(const v of front){pos.push(...v);rgb.push(ink.r*cap,ink.g*cap,ink.b*cap);tex.push(0,0)}
    for(let i=1;i<points.length-1;i++)ids.push(k,k+i,k+i+1)
  }
  const box=(x,y,z,w,h,d,c,scale=1)=>{
    const l=x-w*.5,r=x+w*.5,b=y-h*.5,u=y+h*.5,f=z+d*.5,k=z-d*.5
    const a=[l,b,f],v=[r,b,f],p=[r,u,f],q=[l,u,f],a0=[l,b,k],v0=[r,b,k],p0=[r,u,k],q0=[l,u,k]
    face(a,v,p,q,c,scale)
    face(a0,a,q,q0,c,.39*scale)
    face(v,v0,p0,p,c,.65*scale)
    face(q,p,p0,q0,c,1.52*scale)
    face(a0,v0,v,a,c,.24*scale)
    face(v0,a0,q0,p0,c,.48*scale)
  }
  const strip=(x,y,z,w,h,c,light=1,uv)=>{
    face([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],c,light,uv)
  }
  const beam=(a,b,r,c,light=1)=>{
    const dir=V(...b).sub(V(...a)).normalize()
    const l=dir.clone().cross(Math.abs(dir.y)>.94?V(0,0,-1):V(0,1,0)).normalize().multiplyScalar(r)
    const u=l.clone().cross(dir)
    const cap=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>V(...p).addScaledVector(l,i).addScaledVector(u,j).toArray())
    const p=cap(a),q=cap(b)
    for(let i=0;i<4;i++){const k=(i+1)%4;face(p[i],q[i],q[k],p[k],c,light*[.36,.63,1.15,.85][i])}
  }
  const mesh=()=>{
    const geo=new T.BufferGeometry()
    geo.setIndex(ids)
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('ink',new T.Float32BufferAttribute(rgb,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
    const result=new T.Mesh(geo,material)
    result.name=name;parent.add(result)
    return result
  }
  return {face,strip,box,shell,mesh,beam}
}

// One high-contrast type atlas for illuminated enamel and channel lettering.
function signs(){
  const cnv=document.createElement('canvas')
  cnv.width=cnv.height=1024
  const p=cnv.getContext('2d')
  const rects={}
  function plate(id,x,y,w,h,body,ink,draw){
    p.save();p.translate(x,y)
    p.beginPath();p.rect(0,0,w,h);p.clip()
    p.fillStyle=body;p.fillRect(0,0,w,h)
    p.strokeStyle=p.fillStyle=ink
    p.textAlign='center';p.textBaseline='middle'
    p.lineWidth=5
    const text=(s,a,b,size,bold=800)=>{p.font=bold+' '+size+'px "Microsoft YaHei",sans-serif';p.fillText(s,a,b)}
    const ring=(x0,y0,r)=>{p.beginPath();p.arc(x0,y0,r,0,PI*2);p.stroke()}
    p.shadowColor=ink;p.shadowBlur=8
    draw(text,ring)
    p.restore()
    const l=(x+1)/1024,r=(x+w-1)/1024,b=1-(y+h-1)/1024,t=1-(y+1)/1024
    rects[id]=[l,b,r,b,r,t,l,t]
  }
  plate('dock',0,0,224,768,'#103245','#8cf9f6',(text,ring)=>{
    p.strokeRect(12,12,200,744)
    ring(112,117,68)
    p.fillRect(69,107,86,20);p.fillRect(102,74,20,86)
    for(let i=0;i<4;i++)text('义体修理'[i],112,263+i*122,115)
    text('N E R V E',112,709,23)
  })
  plate('inn',240,0,208,640,'#4e1932','#ff8294',(text,ring)=>{
    p.lineWidth=8
    p.strokeRect(10,10,188,620)
    for(let i=0;i<2;i++)text('眠舱'[i],104,151+i*174,147)
    text('SLEEP',104,449,46)
    for(let i=0;i<3;i++){p.beginPath();p.moveTo(52,505+34*i);p.lineTo(104,530+34*i);p.lineTo(156,505+34*i);p.stroke()}
  })
  plate('line',464,0,544,144,'#162237','#ffb96a',(text)=>{
    text('环  线    /    0 7',272,76,82)
  })
  plate('rail',464,160,544,148,'#202940','#90fbff',(text)=>{
    p.lineWidth=8
    for(let i=0;i<4;i++){p.beginPath();p.moveTo(30+30*i,102);p.lineTo(66+30*i,48);p.stroke()}
    text('SKYRAIL',347,80,74)
  })
  plate('station',464,324,544,208,'#15434f','#9ffaff',(text,ring)=>{
    p.strokeRect(7,7,530,194)
    ring(106,107,63);text('7',106,113,102)
    text('雾 港 站',353,87,87);text('M I S T   P I E R',350,158,30)
  })
  plate('brass',464,552,256,256,'#331d24','#ffac54',(text,ring)=>{
    ring(128,128,112);ring(128,128,104);text('湯',128,132,147)
  })
  plate('tide',0,820,672,178,'#152438','#5cdeda',(text)=>{
    text('T I D E   /   沿 海 線',336,96,63)
  })
  const atlas=new T.CanvasTexture(cnv)
  atlas.colorSpace=T.SRGBColorSpace
  atlas.magFilter=T.NearestFilter
  return {atlas,rects}
}

function district(root,ink,sign){
  const clock={value:0}
  const b=batch('Harbour • lower wards',root,ink)
  // Signs project light from their own plane. Screen-aligned sprites
  // would otherwise cut diagonally through the face on a lateral pan.
  const halos=batch('Illuminated signs',root,new T.ShaderMaterial({
    vertexShader:vertex,uniforms:{clock},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    fragmentShader:`
      varying vec3 vInk;
      varying vec2 coords;
      varying vec3 world;
      uniform float clock;
      void main(){
        vec2 p=coords*2.-1.;
        float f=max(0.,1.-dot(p,p));
        float a=1.;
        if(vInk.x>.45){
          float phase=fract(clock*.36+world.y*.08);
          a=.014+.85*smoothstep(.78,.97,phase)*(1.-smoothstep(.97,1.,phase));
        }
        gl_FragColor=vec4(vInk*f*f*f*a,1.);
      }
    `
  }))
  const halo=(x,y,z,w,h,hue,power)=>halos.strip(x,y,z,w,h,hue,power,[0,0,1,0,1,1,0,1])
  const {box,strip,beam}=b
  let seed=12719
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const pick=list=>list[Math.floor(rnd()*list.length)]
  const offices=[0x22334b,0x1b2b42,0x1d2c49,0x20344a,0x283b53,0x182338]
  const lit=[0x7ab8cd,0x5095b1,0x759cb2,0xf5aa68,0x95b897]
  // More than half the lights remain off. Warm and cold floors read as
  // neighbourhoods rather than a facade covered in evenly spaced noise.
  function block(x,y,z,w,d,base,detail=1){
    const l=x-w/2,r=x+w/2
    box(x,(y-8)/2,z-d/2,w,y+8,d,base)
    const gap=detail===0?.34:.237,cols=Math.max(2,Math.floor(w/gap))
    const dx=(w-.13)/cols,striped=rnd()<.42,light=pick(lit)
    for(let i=0,u=y-.23;u>-4.2;u-=gap*.94,i++){
      const power=rnd()
      if(power<.25)continue
      const sun=power>.95?gold:light
      if(striped&&power>.6){
        strip(x,u,z+.01,w-.18,gap*.19,sun,.18+.39*rnd())
        continue
      }
      for(let j=0;j<cols;j++){
        if(rnd()<.5)continue
        const hue=rnd()<.19?pick(lit):sun
        strip(l+.064+dx*(j+.5),u,z+.012,dx*(.38+.34*rnd()),gap*(striped?.22:.41),hue,(.18+rnd()*.68)*power)
      }
    }
    const a=pick([-.21,.04,.16]),h=rnd()*.71
    box(x+a*w,y+h*.5,z-.23*d,w*.43,h,.31*d,base)
    if(!detail)return
    box(x,y,z-d*.5,w+.08,.093,d+.09,metal,.65)
    const rib=pick([.025,.053,.08])
    for(const i of [l,r])box(i,y*.5-2,z+.02,rib,y+4,.059,base,1.58)
    if(rnd()<.65){
      const bright=pick([cyan,red,gold])
      strip(x,y-.07,z+.042,w,.05,bright,.65)
    }
    const side=rnd()>.5?l:r
    const uplink=.36+rnd()*1.34
    beam([side,y,z-.19],[side,y+uplink,z-.19],.027,blue)
    box(side,y+uplink,z-.19,.065,.08,.065,red,2.1)
    if(detail>1){
      // Service spines, recessed cornices and ducts interrupt each large slab.
      const offset=x>0?-.27:.33
      const edgeX=x+w*offset
      for(const u of [edgeX-.062,edgeX+.062])box(u,y*.5-1.5,z+.091,.055,y+3,.153,0x142232)
      for(let u=y-.87;u>-3;u-=1.1){
        box(x,u-.083,z+.021,w,.081,.038,black)
        box(edgeX,u+.27,z+.083,.22,.46,.217,0x33465a,.8)
        for(let i=0;i<5;i++)strip(edgeX,u+.16+i*.056,z+.194,.149,.032,black)
        box(edgeX,u+.47,z+.197,.112,.025,.014,x>0?0xab5f67:0x55aaa4,.91)
        box(x,u,z-d*.5,w+.045,.075,d+.19,base,.55)
        const n=Math.floor(rnd()*4)
        for(let i=0;i<n;i++)box(x+(i*.19-.21),u+.11,z+.11,.167,.16,.15,metal,.64)
      }
      for(let i=0;i<2;i++)box(l+.05+i*.055,(y-3.5)/2,z+.137,.029,y+3.4,.046,blue,1.5)
      for(const i of [-1,1]) {
        const u=x+i*w*.48
        box(u,.5*y-1.5,z+.085,.046,y+3,.073,0x151f35)
        strip(u+i*.019,.5*y-1.5,z+.125,.018,y+3,0x44647a,.83)
      }
      const off=x<0?r+.006:l-.006
      for(let u=y-.4;u>-3;u-=.33){
        if(rnd()<.34)continue
        for(let i=0;i<Math.floor(d/.29);i++)if(rnd()>.54)
          box(off,u,z-.17-i*.29,.013,.087,.17,light,.12+.53*rnd())
      }
    }
  }
  for(const [z,d] of [[-36,4],[-28,3.8],[-21,3]]){
    const span=-z*1.15
    for(let x=-span;x<span;){
      const w=.85+rnd()*2.75
      const edge=Math.min(1,Math.abs((x+1.6)/span)*3.1)
      const h=1.8+(edge*edge*5.7+1.18)*rnd()+(z===-36?1:0)
      block(x,h,z-rnd()*1.9,w,d,pick(offices),z===-36?0:1)
      x+=w+.16
    }
  }
  // Three sealed, smooth corporate towers rise above the self-built wards.
  // Continuous windows cast bright horizontal bands through the vapour.
  for(const [x,y,z,w] of [[-11.97,13.4,-24.12,3.88],[7.6,11.86,-20.4,3.43],[12.52,10.03,-25.83,5.75]]){
    box(x,.5*y-1,z,w,y+2,3.01,0x1a273d)
    const f=z+1.55
    box(x+.22*w,y+.257,z-.073,w*.428,.52,1.603,0x192132)
    strip(x,y-.18,f,w-.071,.142,0x729ed1,1.74)
    for(let j=0;j<21;j++)strip(x,y-.61-j*.392,f,w*.973,.056,0x3f6594,j%5===1?1.187:.483)
    for(const j of [-1,1]){
      box(x+j*w*.422,y*.5,f+.069,.11,y,.24,black)
      strip(x+j*w*.422,y*.62,f+.197,.028,y*.65,0xacd9ed,1.312)
    }
    strip(x,y-1.11,f+.132,w*.204,.311,0xbdeafb,2.)
    for(let k=0;k<4;k++)strip(x-.201*w+k*.134*w,y-.731,f+.133,.059,.414,0xc3eeff,1.7)
  }
  for(let i=0;i<2;i++)for(let j=0;j<12;j++){
    const x=(j+5.52)*(i?1:-1)*1.98
    block(x,-.1+rnd()*8.61,-12.1-rnd()*3,1.65+rnd()*.32,2.1,pick(offices))
  }
  // Two gate towers, a transport hub and a paged-in district of tenements.
  block(-8.81,6.32,-12.46,2.15,2.33,0x273b57,2)
  block(-6.62,3.87,-12.57,1.83,1.97,0x21384d,2)
  block(-4.57,2.73,-14.19,1.78,1.84,0x31475a,2)
  block(-2.87,.67,-14.86,1.82,1.7,blue,2)
  block(-.77,2.28,-15.27,2.19,1.37,0x213045,2)
  block(1.63,3.56,-12.34,1.62,2.37,0x2d3c59,2)
  block(3.43,5.75,-12.08,1.69,1.72,0x29354a,2)
  block(5.5,4.2,-12.34,1.91,2.04,0x253548,2)
  for(const [x,y,z] of [[1.95,4.3,-12.1],[.12,3.04,-15.1],[-3.97,3.25,-14],[-6.02,4.37,-12.4]]){
    box(x,y-.61,z-.13,.15,.46,.39,blue)
    box(x,y-.27,z,.042,.53,.042,metal)
    box(x,y-.215,z,.18,.048,.075,metal)
    box(x,y-.018,z,.091,.064,.088,red)
    halo(x,y-.018,z+.05,.66,.66,red,.9)
    halo(x,y-.018,z+.052,1.63,.042,red,.7)
  }
  function board(id,x,y,z,w,h,hue){
    box(x,y,z-.065,w+.1,h+.09,.12,black)
    strip(x,y,z,w,h,0xffffff,1.12,sign[id])
    box(x,y+h/2+.055,z-.058,w+.14,.042,.21,metal)
    for(let i of [-1,1])box(x+i*w*.51,y,z-.019,.026,h+.043,.067,metal,.67)
    halo(x,y,z+.023,w*2.35,h*2.15,hue,.157)
    halo(x,y,z+.017,w*3.26,h*3.35,hue,.065)
  }
  box(-5.65,2.14,-12.81,1.25,3.73,.14,blue)
  for(const y of [.42,3.72])box(-5.51,y,-12.52,1.48,.055,.69,metal)
  board('dock',-5.22,2.33,-12.18,.974,3.24,cyan)
  board('inn',2.56,2.94,-11.78,.989,3.11,red)
  board('station',-1.09,2.07,-15.06,2.08,.78,cyan)
  board('brass',-7.52,4.6,-12.13,1.25,1.25,gold)
  board('rail',3.38,4.96,-11.82,2.28,.6,cyan)
  board('tide',-3.49,.18,-13.68,2.38,.68,cyan)
  // The throat of the city is open to the packet lanes above. Roof stacks
  // and a second viaduct sit below the main railway.
  for(let j=-9;j<=10;j++){
    const x=j*1.45-.53
    block(x,(j===0||j===-1)?-.89:-1.64+rnd()*2.41,-8.9-rnd()*.54,1.3,1.89,pick(offices),2)
  }
  board('line',-.86,-1.73,-8.43,2.01,.54,gold)
  for(const y of [-2.46,-2.16]){
    beam([-18,y,-9.6],[18,y+.8,-6.8],.094,black)
    beam([-18,y+.12,-9.6],[18,y+.92,-6.8],.016,gold)
  }
  // Service towers frame the approaches. The rail clearance tapers to
  // the right so their foundations are shallower than the rear towers.
  for(const i of [-1,1]){
    const x=i<0?-5.62:6.25
    block(x,5.65,-7.07,1.46,i<0?.39:.49,0x182339,2)
    if(i===1)board('brass',x-.75,2.83,-6.76,.81,.81,gold)
    else board('line',x,3.14,-6.84,1.79,.49,gold)
    for(let j=0;j<5;j++)box(x-.49+.245*j,4.89,-7,.128,.85,.19,blue)
    strip(x,4.24,-6.96,1.46,.04,i===1?red:cyan)
  }
  halos.mesh()
  b.mesh()
  return s=>{clock.value=s.t}
}

function line(root,ink,sign,bloom){
  const axis=new T.Group()
  axis.name='07 • viaduct'
  axis.position.set(-.6,1.38,-5.95)
  axis.rotation.y=.333
  root.add(axis)
  const rail=batch('Gauge, running lights and catenary',axis,ink)
  const {box,beam,strip}=rail
  // The lower flange and beam ribs are lit from the underside by the city.
  box(0,-.214,0,39,.32,.49,0x192939)
  box(0,-.384,0,39,.064,.59,0x314358)
  box(0,-.046,0,39,.090,.61,0x304451)
  for(const z of [-.117,.117])box(0,.01,z,39,.029,.035,0x658893)
  for(const x of [-14,-10,-6,-2,2,6,10,14]){
    box(x,-3,.02,.40,5.22,.39,0x182439)
    box(x-.104,-2.8,.24,.086,4.96,.078,0x33465a)
    box(x+.132,-2.8,.24,.026,5,.06,0x345869)
    box(x,-.58,.04,.57,.29,.51,0x253448)
    box(x,-.432,.04,1.07,.088,.53,black)
    for(const dir of [-1,1])beam([x,-1.2,.07],[x+dir*.82,-.4,.07],.086,blue)
    box(x,-.922,.26,.33,.23,.08,metal,.56)
    box(x,-.91,.307,.19,.04,.035,x===-2?gold:cyan)
    // Riveted expansion shoes, maintenance conduit, and an illuminated fleet plate.
    box(x,-.217,.276,.296,.243,.071,0x243b51)
    for(const dir of [-1,1]){
      box(x+dir*.168,-.217,.278,.043,.253,.099,0x466173)
      for(const h of [-.157,-.269])strip(x+dir*.168,h,.329,.024,.024,0x79918d)
    }
    for(let j=0;j<3;j++)beam([x-.083+.068*j,-.258,.319],[x-.054+.068*j,-.168,.319],.012,0xc58245)
    box(x+2,-.214,.272,.713,.207,.086,black)
    strip(x+2,-.215,.319,.657,.166,0xffffff,.78,sign.line)
    box(x+2,-.112,.31,.771,.029,.096,metal)
    for(const h of [-.123,-.268])box(x+1.991,h,.215,3.98,.023,.082,0x132235)
    for(let i=0;i<11;i++){
      const u=x+i*.37
      beam([u,-.35,.245],[u+.18,-.086,.245],.015,0x3a485a)
      beam([u+.18,-.086,.245],[u+.37,-.35,.245],.015,0x25354b)
      box(u,-.055,.33,.19,.024,.021,0x243141)
      strip(u+.175,-.051,.34,.041,.016,0x496076)
    }
    strip(x+1.94,-.327,.267,3.98,.024,0x73c2ce,.62)
    for(const j of [0,.17,.34])strip(x+j-.17,-.059,.341,.11,.041,gold,2.1)
    // Keep poles on the far edge. The window stays clear of thick verticals.
    box(x,.34,-.24,.041,1.26,.051,0x142331)
    box(x,.872,-.044,.047,.034,.49,0x34445a)
    beam([x,.931,-.24],[x,.724,.045],.016,0x172b38)
    box(x,.95,-.23,.063,.078,.073,red,1.5)
    let p=[x,.872,.073]
    for(let i=1;i<=16;i++){
      const f=i/16,n=[x+4*f,.872-.101*4*f*(1-f),.073]
      beam(p,n,.006,0x17253b);p=n
      if(i%4===0)box(n[0],.744+(n[1]-.744)*.5,.073,.009,n[1]-.744,.009,black)
    }
  }
  box(0,.737,.073,39,.01,.012,black)
  rail.mesh()
  const b=batch('Last train • seven',axis,ink)
  const ivory=0xb8bcad,ox=0xcb4734,glass=0x203b4f
  const car=1.48
  for(let i=-1;i<=1;i++){
    const x=i*car
    const l=x-.718,r=x+.718
    // Roof with chamfered shoulders and independent couplers under each nose.
    b.shell([[l,.112],[r,.112],[r,.404],[r-.057,.454],[l+.054,.454],[l,.404]],0,.345,ivory,.74)
    b.box(x,.353,.176,1.37,.012,.022,0xd4cdb0)
    b.box(x,.449,.162,1.326,.009,.019,0x73949e)
    b.box(x,.099,.149,1.429,.019,.058,0x202c3d)
    b.box(x,.13,.0,1.445,.061,.356,0x793731)
    b.box(x,.161,.006,1.444,.059,.361,ox)
    b.box(x,.19,.182,1.439,.013,.012,gold)
    b.box(x,.414,.01,1.33,.038,.345,0x963c37)
    b.box(x,.087,.0,1.423,.059,.245,0x172437)
    b.box(x,.273,.172,1.436,.132,.029,glass)
    b.box(x,.464,-.024,.601,.057,.206,metal)
    b.box(x,.49,-.021,.535,.035,.157,blue)
    for(let j=0;j<8;j++){
      const u=l+.09+j*.179
      b.box(u,.51,-.015,.043,.018,.158,0x47576a)
      if(j===1||j===6){
        b.box(u,.247,.184,.174,.282,.024,0x324250)
        for(let side of [-1,1]){
          b.box(u+side*.041,.248,.199,.076,.258,.009,0x858f8b)
          b.strip(u+side*.041,.278,.206,.055,.103,cyan,.43)
          b.strip(u+side*.041,.317,.209,.051,.014,0x87d6d5,.88)
          b.strip(u+side*.019,.209,.207,.013,.023,0x3c545d)
          b.strip(u+side*.041,.147,.207,.057,.017,0x485561)
        }
        b.strip(u,.399,.193,.085,.016,j===1?red:cyan,1.5)
      }else{
        const tint=j===0||j===4?0xf9aa63:0xffcb77
        b.strip(u,.28,.189,.147,.097,tint,1.13)
        b.strip(u,.31,.190,.141,.02,0xffdb91,1.63)
        b.strip(u+.054,.27,.191,.007,.08,0xbb7650)
        if((j+2*i+6)%3===0){
          b.strip(u+.034,.249,.191,.056,.037,0x735243)
          b.strip(u+.034,.274,.191,.031,.023,0x63433a)
        }
        b.strip(u,.231,.19,.145,.012,0xd97540)
      }
    }
    for(const side of [-1,1]){
      const u=x+side*.499
      b.box(u,.067,.013,.275,.08,.314,black)
      for(const d of [-1,1]){
        const hub=u+d*.091
        b.box(hub,.046,.069,.061,.048,.22,0x243b51)
        b.box(hub,.062,.183,.035,.038,.024,0x485460)
        b.strip(hub,.062,.197,.016,.018,0xa59981)
      }
      b.box(u,.066,.173,.238,.038,.014,0x53626c)
    }
    if(i<1)b.box(r+.023,.239,0,.045,.276,.239,black)
  }
  for(const dir of [-1,1]){
    const x=dir*2.18
    const nose=(p,c,d,z,light=1)=>{
      const points=p.map(([j,k])=>[x+j*dir,k])
      b.shell(dir<0?points.reverse():points,z,d,c,light)
    }
    nose([[0,.13],[.294,.126],[.406,.185],[.367,.253],[.16,.428],[.015,.45],[0,.43]],ivory,.35,0,.76)
    nose([[.01,.26],[.349,.26],[.166,.404],[.024,.404]],0x28455d,.36,0)
    nose([[0,.143],[.326,.149],[.401,.193],[.368,.236],[0,.195]],ox,.366,0)
    nose([[.045,.285],[.182,.285],[.135,.382],[.045,.382]],0x78cad3,.375,0,.64)
    nose([[.145,.289],[.194,.289],[.138,.381],[.096,.381]],0xc8eeee,.376,0,.78)
    nose([[.212,.282],[.316,.282],[.161,.393],[.146,.393]],0x557285,.377,0,.83)
    b.box(x+dir*.207,.13,.094,.193,.032,.139,0x4c3a41)
    nose([[.247,.184],[.404,.184],[.377,.232],[.306,.232]],dir>0?0xcffcff:red,.376,0,2.1)
    b.box(x+dir*.385,.164,.013,.058,.081,.224,black)
  }
  for(let x of [-1.4,1.4]){
    b.beam([x,.485,.0],[x-.155,.624,.0],.014,black)
    b.beam([x-.155,.624,.0],[x+.026,.715,.0],.011,black)
    b.box(x,.722,0,.167,.017,.23,metal)
  }
  b.strip(0,.146,.204,.31,.075,0xffffff,.84,sign.rail)
  // A soft contact follows the bogies on the actual upper surface.
  const train=b.mesh()
  const shadow=new T.Mesh(new T.PlaneGeometry(5.1,.42),
    new T.MeshBasicMaterial({color:0x0d1523,transparent:true,opacity:.74,depthWrite:false}))
  shadow.name='Running shadow'
  shadow.rotation.x=-PI/2
  shadow.position.y=.006
  train.add(shadow)
  const head=bloom(2.567,.215,.209,.857,.238,0xa7fbff,.71,train)
  bloom(-2.542,.21,.206,.493,.219,red,.39,train)
  const wake=bloom(2.669,.017,.23,1.48,.085,0x7ad8fd,.28,train)
  return s=>{
    const f=(s.t+6.2)%18-9
    train.position.x=f*2.18
    train.position.y=.002*sin(24*s.t)
    train.visible=Math.abs(train.position.x)<16
    s.train=1-T.MathUtils.smoothstep(Math.abs(f),.56,3.64)
    s.trainPan=T.MathUtils.clamp(f*.504,-1,1)
    head.material.opacity=.61+.07*sin(8.7*s.t)
    wake.material.opacity=.28+.035*sin(s.t*17)
  }
}

function airTraffic(root,ink,bloom){
  function aircab(livery){
    const c=batch('Canal taxi',root,ink)
    c.shell([[-.411,-.021],[-.335,-.106],[.222,-.11],[.453,-.018],[.37,.057],[.08,.109],[-.266,.098]],0,.279,livery)
    c.shell([[-.275,.077],[.238,.066],[.036,.199],[-.182,.203]],0,.24,0x1d3448)
    c.shell([[-.203,.107],[.148,.105],[.032,.174],[-.151,.179]],.124,.016,0x6bb2bf,.71)
    c.box(-.033,.125,.141,.024,.104,.019,blue)
    c.box(-.084,.205,0,.2,.026,.186,metal)
    c.box(-.064,.231,0,.121,.043,.086,gold,2)
    c.box(-.288,-.047,.131,.218,.088,.14,0x233d55)
    c.box(-.409,-.048,.15,.033,.066,.108,cyan,2)
    c.box(-.371,.053,.155,.069,.049,.037,red)
    c.strip(.337,.023,.146,.119,.029,0xe5faff,2)
    c.strip(.023,.037,.145,.116,.044,0x193240)
    for(const i of [0,.028,.056])c.strip(i,.037,.149,.013,.036,0xe0b432)
    c.box(-.008,-.083,.113,.246,.035,.061,0x314254)
    c.box(.186,-.074,.095,.102,.049,.097,0x283349)
    c.strip(.184,-.065,.149,.073,.021,cyan,1.5)
    c.strip(-.591,-.047,.158,.29,.024,cyan,.67)
    const car=c.mesh()
    bloom(.355,.014,.19,.54,.127,0xf6ece6,.56,car)
    bloom(-.421,-.044,.194,.678,.186,0x4eedff,.79,car)
    return car
  }
  function tug(){
    const b=batch('Lifting body • harbour pilot',root,ink)
    b.shell([[-.71,.003],[-.54,-.093],[.477,-.134],[.565,.046],[.049,.132],[-.41,.107]],0,.32,0xc17a40)
    b.shell([[-.61,.043],[-.19,.049],[-.061,.193],[-.336,.193]],0,.35,0x314861)
    b.strip(-.301,.116,.18,.194,.068,0x85e2ef)
    b.strip(-.301,.149,.183,.192,.019,0xb7e6ed)
    b.strip(-.301,.116,.187,.021,.081,0x1c3043)
    b.shell([[-.59,.004],[-.44,-.084],[.121,-.109],[.02,-.04]],0,.331,0x404453)
    b.box(-.236,-.092,.131,.239,.052,.101,0x233349)
    b.strip(-.184,-.095,.185,.084,.013,0x78dda9)
    b.strip(-.207,.034,.166,.133,.026,black)
    for(let i=0;i<3;i++)b.strip(-.252+i*.043,.036,.168,.026,.023,0xf6c161)
    b.shell([[.282,.097],[.526,.004],[.695,.306],[.588,.306]],0,.093,0xd1794d)
    b.box(.589,.314,0,.062,.025,.052,red,2)
    b.beam([.459,.099,.056],[.609,.268,.056],.012,0x703a36)
    for(const z of [.32,-.32]){
      b.box(.204,.009,z*.5,.249,.05,.472,0x273c51)
      b.shell([[-.055,.046],[.068,-.077],[.543,-.051],[.576,.051],[.211,.117]],z,.123,0x27394c)
      b.strip(.236,.043,z+.066,.366,.025,gold,1.9)
      for(let j=0;j<3;j++)b.strip(.397+.046*j,.005,z+.066,.014,.069,0x586673)
      b.strip(.263,-.029,z+.066,.168,.018,0x4c5664)
      b.box(.578,.001,z,.053,.076,.093,red,1.8)
      b.strip(.759,.006,z,.368,.029,red,.54)
    }
    const boat=b.mesh()
    bloom(.597,.019,.41,.81,.21,0xff653b,.67,boat)
    bloom(-.64,.006,.173,.643,.18,0x84e7ee,.55,boat)
    return boat
  }
  const craft=[
    [tug(),-8.29,2.91,-1.37,11.18,.79],
    [aircab(0xda6838),-7.94,.22,1.91,7.48,.78],
    [aircab(0xdac997),-11.05,4.87,1.29,11.6,.7],
    [tug(),-4.34,.83,-1.95,2.2,.53]
  ]
  for(const [mesh,,,,,k] of craft)mesh.scale.setScalar(k)
  return s=>{
    for(const [mesh,z,y,speed,p] of craft){
      const x=Math.sign(speed)*(((p+s.t)*Math.abs(speed))%36-18)
      const yaw=z===-8.29?.006:z< -6?.027:-.015
      mesh.position.set(x,y+.079*sin(s.t*1.53+p)-x*.018,z-yaw*x)
      mesh.rotation.set(.089*sin(s.t+p),yaw,-.022+.068*sin(s.t*.729+p))
    }
  }
}

export function makeCity(stage){
  const precipitation=weather(stage)
  const root=new T.Group()
  root.name='Mist Harbour'
  root.position.y=.36
  stage.scene.add(root)
  for(const n of stage.aerial.children)if(n.name==='Aerial_1'||n.name==='Aerial_2')n.visible=false
  const bloom=(x,y,z,w,h,hue,alpha,parent=root)=>{
    const g=stage.glow(parent,x,y,z,hue,w,alpha)
    g.scale.set(w,h,1)
    g.material.fog=false
    return g
  }
  const {atlas,rects}=signs()
  const ink=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{signs:{value:atlas},portLight:stage.climate.port,seaFog:stage.climate.fog,clock:stage.climate.clock}})
  const lights=district(root,ink,rects)
  const train=line(root,ink,rects,bloom)
  const fly=airTraffic(root,ink,bloom)
  return s=>{train(s);fly(s);lights(s);precipitation()}
}
