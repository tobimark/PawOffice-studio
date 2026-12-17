import * as T from 'three'
import {footTraffic,plating} from './deck.js'

// Tile in tool space, so rotating a handwheel also rotates its scars. The four fields
// are chipped enamel, stains, fine surface roughness and dragged/scratched metal.
function sheet(){
  const n=512,pixels=n*n
  let seed=10515
  const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
  const data=new Uint8Array(4*pixels)
  function octave(w,h=w){
    const cells=Float32Array.from({length:w*h},rand)
    const result=new Float32Array(pixels)
    for(let i=0;i<n;++i){
      const y=i*h/n,yi=y|0,a=(y-yi),v=a*a*(3-2*a)
      const off=yi*w,next=((yi+1)%h)*w
      for(let j=0;j<n;++j){
        const x=j*w/n,xi=x|0,xn=(xi+1)%w,b=x-xi,u=b*b*(3-2*b)
        result[i*n+j]=(1-v)*(cells[off+xi]*(1-u)+cells[off+xn]*u)+v*(cells[next+xi]*(1-u)+cells[next+xn]*u)
      }
    }
    return result
  }
  const f=octave(6),g=octave(19),h=octave(57),j=octave(135),k=octave(43,5),l=octave(5,3),v=octave(129,13)
  const sat=x=>Math.max(0,Math.min(255,x*255))
  for(let i=0;i<pixels;i++){
    const ss=rand()
    data[i*4]=sat(.23*f[i]+.26*g[i]+.29*h[i]+.137*j[i]+.083*ss)
    data[i*4+1]=sat(.24*f[i]+.15*g[i]+.29*k[i]+.215*l[i]+.105*v[i])
    data[i*4+2]=sat(.43*l[i]+.16*g[i]+.19*h[i]+.12*j[i]+.10*ss)
  }
  // Concentrate scratches into small parallel clusters. Individual pinholes are
  // deliberately less frequent than the gouges, so the distance mip stays quiet.
  function score(x,y,len,theta,strength,width){
    for(let d=0;d<len;d+=.67){
      const a=x+d*Math.cos(theta),b=y+d*Math.sin(theta)+rand()*.78
      const u=Math.floor(a)&511
      for(let t=0;t<width;t++){
        const s=((Math.floor(b+t)&511)*n+u)*4
        data[s+3]=Math.max(data[s+3],sat((.7+rand()*.3)*Math.sin(Math.PI*d/len)**.38*strength))
        if(rand()<.4)data[s]=Math.max(186,data[s])
      }
    }
  }
  for(let i=0;i<196;i++){
    const x=rand()*n,y=rand()*n,a=(rand()-.5)*(i%3?1.26:4)
    for(let c=0;c<1+rand()*7;c++)score(x+rand()*14,y+rand()*11,3+rand()**3*56,a+rand()*.13,.5+rand(),1+Math.floor(rand()*1.23))
  }
  const tex=new T.DataTexture(data,n,n,T.RGBAFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=true
  tex.anisotropy=4;tex.needsUpdate=true
  return tex
}

function project(geometry){
  if(geometry.attributes.plateSpan)return
  const p=geometry.attributes.position,n=geometry.attributes.normal,ix=geometry.index?.array
  const uv=new Float32Array(2*p.count),span=new Float32Array(4*p.count)
  const groups=new Int32Array(p.count)
  for(let i=0;i<p.count;i++){
    groups[i]=i
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i))
    const side=nx>nz&&nx>ny,up=ny>nz&&ny>=nx
    uv[i*2]=side?z:x
    uv[i*2+1]=up?-z:y
  }
  // Split normals in the glTF mark the edges of the hard panels. Use the connected
  // islands of indices to recover the distance to each rim, including small drawers.
  const find=i=>{
    while(groups[i]!==i){groups[i]=groups[groups[i]];i=groups[i]}
    return i
  }
  if(ix)for(let k=0;k<ix.length;k+=3){
    const a=find(ix[k])
    groups[find(ix[k+1])]=a;groups[find(ix[k+2])]=a
  }
  for(let i=0;i<p.count;i++){
    const u=uv[2*i],v=uv[2*i+1]
    const s=i*4
    span[s]=span[s+2]=u;span[s+1]=span[s+3]=v
  }
  for(let i=0;i<p.count;i++){
    const k=4*find(i),u=uv[i*2],v=uv[i*2+1]
    span[k]=Math.min(span[k],u);span[k+1]=Math.min(span[k+1],v)
    span[k+2]=Math.max(span[k+2],u);span[k+3]=Math.max(span[k+3],v)
  }
  const packed=new Uint16Array(4*p.count)
  for(let i=0;i<p.count;i++){
    const k=4*find(i),u=uv[i*2],v=uv[i*2+1]
    const du=span[k+2]-span[k],dv=span[k+3]-span[k+1]
    for(let a=0;a<4;a++){
      const d=a<2?(a?v:u)-span[k+a]:span[k+a]-(a===2?u:v)
      packed[i*4+a]=T.DataUtils.toHalfFloat(Math.min(4,Math.max(0,d)+Math.max(.115-Math.min(du,dv),0)*.46))
    }
    const x=p.getX(i),z=p.getZ(i)
    // A fixed offset per flat sheet keeps neighboring floor panels distinct.
    const delta=du>.53&&dv>.33?Math.sin(313*span[k]+811*span[k+1]):0
    uv[i*2]=(u+.069*v+.217*z+.139)*.473+.42*delta
    uv[i*2+1]=(v-.074*u+.06*x-.16*z)*.473+.31*delta
  }
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  geometry.setAttribute('plateSpan',new T.Float16BufferAttribute(packed,4))
}
function age(program){
  program.vertexShader='attribute vec4 plateSpan; varying vec4 vBorder;\n'+program.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vBorder=plateSpan;')
  const glsl=`
    vec4 printInk=texture2D(map,vMapUv);
    float d=min(min(vBorder.x,vBorder.y),min(vBorder.z,vBorder.w));
    float edge=1.-smoothstep(.0,.049,d);
    float large=texture2D(map,vMapUv*.413+vec2(.73,.41)).g;
    float rust=printInk.x+(large-.44)*.14+edge*.165;
    float strip=smoothstep(.72,.765,rust);
    float primer=smoothstep(.672,.71,rust);
    float nick=smoothstep(.154,.61,printInk.a);
    float stains=smoothstep(.484,.74,printInk.g*.8+.2*large);
    float dust=smoothstep(.55,.78,printInk.z);
    float alloy=max(strip,nick);
    float base=1.03-.32*stains+.34*(printInk.z-.52)-.17*dust;
    vec3 tint=diffuseColor.rgb;
    vec3 faded=mix(tint,tint*vec3(1.03,.916,.767),stains)*base;
    vec3 oldLayer=mix(.22*tint+vec3(.039,.015,.006),vec3(.088,.04,.019),stains);
    vec3 nickle=mix(vec3(.067,.080,.086),vec3(.401,.431,.41),min(1.,printInk.b*1.05+nick*.54));
    vec3 scar=mix(mix(faded,oldLayer,primer),nickle,alloy);
    diffuseColor.rgb=mix(tint,scar,wearLevel);
    diffuseColor.rgb*=1.-wearLevel*.11*(1.-edge)*smoothstep(.44,.67,large);
  `
  program.fragmentShader='varying vec4 vBorder; uniform float wearLevel;\n'+program.fragmentShader
    .replace('#include <map_fragment>','')
    .replace('#include <color_fragment>','#include <color_fragment>\n'+glsl)
    .replace('#include <roughnessmap_fragment>',`float roughnessFactor=clamp(roughness + wearLevel*(.187*stains+.142*primer-.34*alloy+.16*(printInk.g-.47)),.225,.94);`)
    .replace('#include <metalnessmap_fragment>',`float metalnessFactor=mix(metalness,.69,wearLevel*alloy);`)
}
export function makePatina(spill){
  const pattern=sheet(),traffic=footTraffic()
  const classes={Hull:.84,Alloy:.69,Enamel:.93,Gunmetal:.8,Belt_Enamel:.91,Belt_Forged:.84,Brass:.79,Armour:.85}
  return (mesh,hero=false)=>{
    const floor=mesh.parent?.name==='Deck'&&mesh.material.name==='Enamel'
    if(floor)mesh.material=mesh.material.clone()
    const m=mesh.material
    const strength=classes[m.name]
    if(!strength)return
    project(mesh.geometry)
    if(m.map===pattern)return
    m.map=pattern;m.roughnessMap=null
    m.onBeforeCompile=program=>{
      program.uniforms.wearLevel={value:strength*(hero?.44:1)}
      age(program)
      if(floor)plating(program,traffic,spill)
    }
    m.customProgramCacheKey=()=>floor?'deck-paint':'flaked-paint'
    m.needsUpdate=true
  }
}
