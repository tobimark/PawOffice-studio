import * as THREE from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'

// Match the workshop's nearest blit and ordered dithering. This camera is
// orthographic, so its depth samples are linear in world units.
export function pixelDisplay(renderer, camera) {
  const target = new THREE.WebGLRenderTarget(1,1,{
    type:THREE.HalfFloatType,
    minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,
    depthTexture:new THREE.DepthTexture(1,1)
  })
  const texel = new THREE.Vector2()
  const quad = new FullScreenQuad(new THREE.ShaderMaterial({
    depthTest:false, depthWrite:false,
    uniforms:{
      colorMap:{value:target.texture}, depthMap:{value:target.depthTexture},
      texel:{value:texel}, depthRange:{value:camera.far-camera.near},
      paperDepth:{value:camera.position.z-camera.near}
    },
    vertexShader:`
      varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 v;
      uniform sampler2D colorMap,depthMap;
      uniform vec2 texel;
      uniform float depthRange,paperDepth;
      float b2(vec2 a){
        a=mod(floor(a),2.);
        return a.x*2.+3.*a.y-4.*a.x*a.y;
      }
      void main(){
        vec2 p=floor(v/texel);
        vec2 uv=(p+.5)*texel;
        vec3 c=texture2D(colorMap,uv).rgb;
        float z=texture2D(depthMap,uv).r;
        if(z<1.){
          vec2 x=vec2(texel.x,0.),y=vec2(0.,texel.y);
          float edge=max(max(texture2D(depthMap,uv+x).r,texture2D(depthMap,uv-x).r),
                         max(texture2D(depthMap,uv+y).r,texture2D(depthMap,uv-y).r))-z;
          float outline=smoothstep(.12,.34,edge*depthRange);
          c=mix(c,vec3(.012,.028,.046),outline*.65);
          float b=(b2(p)*4.+b2(p*.5)+.5)/16.;
          c=pow(clamp(c,0.,1.),vec3(.465));
          float strength=smoothstep(.012,.38,paperDepth-z*depthRange);
          c=mix(c,floor(c*32.+b)/32.,strength);
        }else{
          c=pow(clamp(c,0.,1.),vec3(.4545));
        }
        gl_FragColor=vec4(c,1.);
      }
    `
  }))
  function resize(width,height) {
    const pixel = width>=1440 && height>=800 ? 3 : 2
    target.setSize(Math.ceil(width/pixel),Math.ceil(height/pixel))
    texel.set(1/target.width,1/target.height)
    renderer.setPixelRatio(Math.min(devicePixelRatio,2))
    renderer.setSize(width,height,false)
  }
  function draw(scene) {
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    quad.render(renderer)
  }
  return {resize,draw}
}
