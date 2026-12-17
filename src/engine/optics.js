import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'

// Projected color is sampled once per artwork pixel. The final nearest blit
// keeps the 2x and 3x edges square even on a fractional CSS size.
const vertexShader='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
const shader=(fragmentShader,uniforms)=>new FullScreenQuad(new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,vertexShader,fragmentShader
}))

export function optics(renderer,source){
  const buffer=(hdr=true,smooth=true)=>new T.WebGLRenderTarget(1,1,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,
    minFilter:smooth?T.LinearFilter:T.NearestFilter,magFilter:smooth?T.LinearFilter:T.NearestFilter,depthBuffer:false
  })
  const rt=buffer()
  rt.depthTexture=new T.DepthTexture(1,1)
  rt.depthBuffer=true
  const halo=buffer(),tmp=buffer(),plate=buffer(false,false)
  const focus={value:7.6},weight={value:1},fade={value:0}
  const texel={value:new T.Vector2()},angle={value:new T.Vector2()},lens={value:rt.texture}
  const isolate=shader(`
    uniform sampler2D image;
    uniform vec2 texel;
    varying vec2 v;
    vec3 shine(vec2 offset){
      vec3 rgb=texture2D(image,v+offset*texel).rgb;
      float power=max(rgb.r,max(rgb.g,rgb.b));
      return min(rgb,vec3(3.2))*smoothstep(.31,1.1,power);
    }
    void main(){
      gl_FragColor=vec4((shine(vec2(.87,.87))+shine(vec2(-.87,.87))+shine(vec2(-.87,-.87))+shine(vec2(.87,-.87)))*.25,1.);
    }`,{image:lens,texel})
  const blur=shader(`
    uniform sampler2D bloom;
    uniform vec2 delta;
    varying vec2 v;
    void main(){
      vec3 c=texture2D(bloom,v).rgb*.203;
      c+=.289*(texture2D(bloom,v+delta*1.416).rgb+texture2D(bloom,v-delta*1.416).rgb);
      c+=.097*(texture2D(bloom,v+delta*3.323).rgb+texture2D(bloom,v-delta*3.323).rgb);
      c+=.0125*(texture2D(bloom,v+delta*5.26).rgb+texture2D(bloom,v-delta*5.26).rgb);
      gl_FragColor=vec4(c,1.);
    }`,{bloom:{value:halo.texture},delta:angle})
  const uniforms={focus,weight,fade,image:lens,bloom:{value:halo.texture},zmap:{value:rt.depthTexture},texel,style:{value:1},tone:{value:new T.Vector4(.891,1.419,.414,.249)},lab:{value:1}}
  const post=shader(`uniform float focus,weight,fade;uniform sampler2D bloom;
    `+source.replace('void main()', 'float castPixel(vec2 uv){return step(6.,texture2D(image,uv).a);} void main()').replace('vec4 t=mix',`
      float relative=dz-focus;
      float person=castPixel(uv);
      float treatment=weight*(1.-person);
      float back=smoothstep(.031,3.54,relative)*treatment;
      float coc=smoothstep(.98,6.39,relative)*treatment;
      float fg=smoothstep(1.47,4.,-relative)*treatment;
      float silhouette=0.;
      float farShot=smoothstep(6.,16.,focus);
      if(person<.5){
        vec2 s=texel*mix(1.,1.487,farShot);
        float contact=max(max(castPixel(uv+s.xx*vec2(1.,0.)),castPixel(uv-s.xx*vec2(1.,0.))),
          max(castPixel(uv+s.yy*vec2(0.,1.)),castPixel(uv-s.yy*vec2(0.,1.))));
        silhouette=contact*(.307+.287*farShot);
      }
      c*=1.+person*farShot*.357;
      float aperture=(coc*1.32+fg*1.53)*clamp(.001953/texel.y,.68,2.1);
      if(aperture>.103){
        vec2 s=texel*aperture;
        vec3 defocus=texture2D(image,uv+s*vec2(.416,.986)).rgb+texture2D(image,uv+s*vec2(-.983,.416)).rgb
            +texture2D(image,uv-s*vec2(.416,.986)).rgb+texture2D(image,uv-s*vec2(-.983,.416)).rgb;
        defocus+=texture2D(image,uv+s*vec2(.727,-.838)).rgb+texture2D(image,uv+s*vec2(.838,.727)).rgb
            +texture2D(image,uv-s*vec2(.727,-.838)).rgb+texture2D(image,uv-s*vec2(.838,.727)).rgb;
        c=mix(c,defocus*.125,.85*min(1.,aperture));
      }
      float lum=dot(c,vec3(.2126,.7152,.0722));
      c=mix(c,vec3(lum)*vec3(.46,.79,1.09),.195*back);
      c*=mix(1.,.693,back)/(1.+back*lum*1.694);
      vec3 bloomLight=texture2D(bloom,v).rgb;
      c+=bloomLight*mix(.148,.095,back);
      vec4 t=mix`).replace('(1.-smoothstep(8.7,14.,dz))','(1.-smoothstep(focus+.23,focus+2.736,dz))').replace('float b=(b2(p)',`
      c=mix(c,vec3(.052,.109,.177),.113*back+.066*smoothstep(focus+3.3,focus+11.,dz));
      c*=vec3(1.026,1.016,1.02);
      c+=vec3(.008,.013,.024)*(1.-c)*.81;
      c*=1.-silhouette;
      c*=1.-fade;
      float b=(b2(p)`).replace('gl_FragColor=vec4(c,1.);',`
       float mask=texture2D(image,uv).a;
       if(mask<.49){
         vec3 light=A(texture2D(image,uv).rgb*.84);
         gl_FragColor=vec4(pow(light,vec3(.57))*.49,min(mask,.16));
       }else{gl_FragColor=vec4(c,1.);}`),uniforms)
  const blit=shader('varying vec2 v;uniform sampler2D plate;void main(){gl_FragColor=texture2D(plate,v);}',{plate:{value:plate.texture}})
  function size(w,h,pixel){
    renderer.setSize(w,h,false)
    const x=Math.ceil(w/pixel),y=Math.ceil(h/pixel)
    rt.setSize(x,y);plate.setSize(x,y)
    tmp.setSize(Math.ceil(w/6),Math.ceil(h/6));halo.setSize(tmp.width,tmp.height)
    texel.value.set(1/x,1/y)
    uniforms.style.value=pixel===1?0:1
  }
  function draw(){
    renderer.setRenderTarget(halo)
    isolate.render(renderer)
    const src=blur.material.uniforms.bloom
    src.value=halo.texture
    angle.value.set(1/tmp.width,0)
    renderer.setRenderTarget(tmp)
    blur.render(renderer)
    src.value=tmp.texture
    angle.value.set(0,.808/tmp.height)
    renderer.setRenderTarget(halo)
    blur.render(renderer)
    renderer.setRenderTarget(plate)
    post.render(renderer)
    renderer.setRenderTarget(null)
    blit.render(renderer)
  }
  return {rt,focus,weight,fade,size,draw,tone:uniforms.tone.value}
}
