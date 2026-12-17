import * as T from 'three'

// Orthographic masks in the plating's XZ plane. Dark mouths of machines, cast
// shadows under the benches, trolley abrasion between the three working lanes.
export function footTraffic(){
  const c=document.createElement('canvas')
  c.width=1280;c.height=768
  const p=c.getContext('2d',{willReadFrequently:true})
  p.fillStyle='#fff';p.fillRect(0,0,c.width,c.height)
  p.translate(640,160);p.scale(64,64)
  function shade(x,z,w,d,a,blur=20,rot=0,q=false){
    p.save()
    p.filter='blur('+blur+'px)'
    p.fillStyle='rgba(0,0,0,'+a+')'
    p.translate(x,z);p.rotate(rot)
    p.beginPath()
    if(q)p.ellipse(0,0,w/2,d/2,0,0,Math.PI*2)
    else p.roundRect(-w/2,-d/2,w,d,.065)
    p.fill()
    p.restore()
  }
  for(const s of [-1,1]){
    shade(s*9.34,2,2.4,16,.91,38)
    shade(s*7.289,-.694,3.456,2.511,.96,21)
    shade(s*8.46,4.496,1.58,3.428,.97,12)
    shade(s*5.13,1.972,3.512,.73,.75,12)
    shade(s*4.288,-.27,.833,2.52,.83,19)
    shade(s*6.278,7.752,5.951,.713,.71,16)
    shade(s*3.267,9.44,12.41,2.017,.79,27)
  }
  const exact=(x,z,w,d,yaw=0,circ=false)=>{
    shade(x,z,w+.716,d+.464,.816,27,-yaw,circ)
    shade(x,z,w,d,.913,6,-yaw,circ)
  }
  exact(.059,5.201,2.7,2.7,0,true)
  exact(-4.77,-.155,2.25,1.19)
  exact(-4.75,.997,.753,.753)
  exact(6.717,1.194,5.433,.934)
  exact(5.28,-.339,1.971,1.602)
  exact(-6.685,4.812,2.459,1.25,.927)
  exact(6.937,6.042,2.019,1.335,-.811)
  shade(-.13,-2.085,20.43,1.414,.81,32)
  shade(-.44,2.121,18.64,.511,.917,16)
  shade(.056,3.052,2.306,.242,.55,13)
  shade(-3.1,2.048,3.229,.171,.899,5)
  shade(3.073,2.042,3.076,.233,.94,7)
  const out=p.getImageData(0,0,1280,768)
  p.save()
  p.fillStyle='#000';p.fillRect(-10,-2.5,20,12)
  p.strokeStyle='#fff';p.lineWidth=.39;p.filter='blur(19px)'
  for(const path of [[[0,1.17],[.17,3.22],[-1.818,4.677],[-1.719,5.85],[.004,6.959]],[[-5.55,1.426],[-3.059,2.19],[-2.253,3.336],[-2.296,4.795],[-1.791,5.708]],[[1.546,6.612],[2.671,5.432],[2.06,4.232],[4.54,2.932],[6.033,1.122]],[[-3.683,5.641],[-2.987,5.792],[.012,7.14],[2.142,6.007],[4.06,5.779]]]){
    p.beginPath()
    for(const a of path)p.lineTo(...a)
    p.stroke()
  }
  p.restore()
  const tracks=p.getImageData(0,0,1280,768)
  for(let i=0;i<out.data.length;i+=4)out.data[i+1]=tracks.data[i]
  p.putImageData(out,0,0)
  const map=new T.CanvasTexture(c)
  map.flipY=false
  return map
}

// Broad, source-shaped reflections break up in the damp parts of the deck.
// Model both the strip emitters and port in world space with the mirror ray.
const code=`
  varying vec3 vPlate;
  uniform sampler2D dirt;
  uniform vec3 spill;
  vec3 sheen(vec3 emitter,vec3 col,float spread,vec3 ray){
    vec3 dst=emitter-vPlate;
    float at=max(.0,dot(dst,ray));
    vec3 delta=(dst-ray*at)*vec3(.62,2.24,1.);
    float gain=spread/(spread+dot(delta,delta));
    return col*gain*gain;
  }
`
export function plating(shader,map,spill){
  shader.uniforms.spill=spill
  shader.uniforms.dirt={value:map}
  shader.vertexShader='varying vec3 vPlate;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vPlate=(modelMatrix*vec4(transformed,1.)).xyz;
  `)
  shader.fragmentShader=code+shader.fragmentShader
    .replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    vec2 pat=texture2D(dirt,(vPlate.xz+vec2(10.,2.5))/vec2(20.,12.)).rg;
    float isFloor=step(.73,abs(normal.y)*.45+.73*abs((vec4(normal,0.)*viewMatrix).y));
    float track=pat.g;
    float damp=smoothstep(.316,.64,printInk.b*.44+.23*printInk.r+.13*printInk.g+large*.20+track*.113);
    roughnessFactor=mix(roughnessFactor,.21,.6*damp*isFloor);
    `)
    .replace('#include <opaque_fragment>',`
    vec3 ray=normalize(vPlate-cameraPosition);
    ray.y=-ray.y;
    ray.xz+=.031*(printInk.rb-.5);
    vec3 gleam=sheen(vec3(-6.372,1.926,4.929),vec3(.392,.151,.064),.179,ray)
              +sheen(vec3(6.712,1.02,6.295),vec3(.052,.227,.232),.145,ray)
              +sheen(vec3(-7.412,2.394,-.29),vec3(.058,.258,.36),.395,ray)
              +sheen(vec3(7.555,1.72,-.312),vec3(.45,.094,.035),.33,ray)
              +sheen(vec3(.053,.737,5.171),vec3(.041,.47,.624),.42,ray)
              +sheen(vec3(.65,3.44,-1.68),vec3(.052,.098,.161),1.319,ray);
    float under=.13+pat.r*.87;
    outgoingLight*=mix(.694,.467+.33*track, isFloor);
    outgoingLight+=isFloor*(.122+.944*damp)*gleam;
    // Light through the broad rear port. Project its mullions diagonally
    // onto the worn floor so the bright bands break at benches and shadows.
    float z=vPlate.z+1.94;
    float x=vPlate.x-z*.31+printInk.r*.04;
    float beam=(1.-smoothstep(3.14,3.8,abs(x)))*smoothstep(.2,1.8,z)*(1.-smoothstep(4.,11.1,z));
    beam*=.34+.66*smoothstep(.02,.13,abs(fract((x+.08)/1.814)-.5));
    outgoingLight+=isFloor*spill*(.57*gleam.b+beam*(.062+.17*damp+.06*printInk.r));
    outgoingLight*=mix(1.,under,isFloor);
    #include <opaque_fragment>
    `)
}

export function lights(stage){
  const {scene,glow,shadow}=stage
  function bulb(x,y,z,color,energy,range){
    const l=new T.PointLight(color,energy,range,2)
    l.position.set(x,y,z)
    scene.add(l);return l
  }
  const spot=(xyz,target,color,power,range,theta,penumbra)=>{
    const l=new T.SpotLight(color,power,range,theta,penumbra,2)
    l.position.fromArray(xyz);l.target.position.fromArray(target)
    scene.add(l,l.target);return l
  }
  const {key,rim}=stage
  key.position.set(-3.826,4.173,6.918)
  key.target.position.set(-1.559,.737,5.274)
  key.intensity=76
  key.angle=.624;key.penumbra=.83
  key.color.set(0xffcd94)
  rim.position.set(-1.58,3.348,2.947)
  rim.target.position.set(-2.218,.844,5.02)
  rim.intensity=81
  rim.color.set(0x99deff)
  rim.angle=.53
  spot([-6.719,3.152,5.223],[-5.873,.38,4.726],0xffb562,23.91,5,.849,.881)
  spot([-7.445,4.139,1.212],[-7.44,1.384,-.092],0xffc583,22.17,6.139,.674,.832)
  spot([2.343,3.532,-1.36],[-1.022,-.687,5.343],0xb0deff,66,10.432,.437,.93)
  spot([6.241,3.214,6.046],[4.754,.003,5.931],0xffab5a,34.71,6,.86,.873)
  spot([1.888,2.744,3.617],[2.25,.922,5.085],0xffbb60,16.3,4.7,.69,.79)
  bulb(-6.133,.963,5.187,0x68c8ed,1.744,3.5)
  bulb(-7.811,1.351,.057,0x53cafa,1.683,3.61)
  bulb(6.07,.969,6.61,0x5bebf5,3.161,3.57)
  const rotor=bulb(7.071,2.283,-.41,0xff682c,3.138,3.25)
  const table=bulb(.081,1.29,5.332,0x63e9fc,9.279,4.212)
  for(const [x,y,z,c,w,h,o] of [
    [-6.617,1.551,5.565,0xffbc69,1.755,.652,.26],
    [-7.195,3.353,-.338,0xffcb81,2.612,.64,.331],
    [-7.231,4.411,.294,0xffdd9d,2.958,.669,.3],
    [7.221,4.411,.293,0xff8456,2.948,.664,.332],
    [7.442,2.435,-.477,0xff6327,3.34,3.494,.19],
    [6.932,1.123,6.422,0x5fd8ed,1.471,1.272,.24],
    [-6.449,1.028,5.199,0x5dced9,1.182,.924,.24]
  ]){
    const g=glow(scene,x,y,z,c,1,o);g.scale.set(w,h,1)
  }
  return {table,rotor}
}
