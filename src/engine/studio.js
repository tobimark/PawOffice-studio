import * as T from 'three'
import {bench} from './transport.js'
import {makePatina} from './patina.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {optics} from './optics.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const {sin,cos,PI}=Math
const TAU=2*PI
export const loader=new GLTFLoader()
export async function unpack(base64){
  let packed
  if(Uint8Array.fromBase64)packed=Uint8Array.fromBase64(base64)
  else{
    const raw=atob(base64)
    packed=new Uint8Array(raw.length)
    for(let i=0;i<raw.length;i++)packed[i]=raw.charCodeAt(i)
  }
  const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))
  return loader.parseAsync(await new Response(stream).arrayBuffer(),'')
}
function random(seed){
  return ()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
}
function surface(n){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=n
  return canvas.getContext('2d')
}
// The original ad-hoc wear projection is shared by the A1 set and cast.
function paint(){
  const n=512,ctx=surface(n),rng=random(529),img=ctx.createImageData(n,n)
  for(let i=0;i<img.data.length;i+=4){
    const value=241-17*rng()+7*rng()
    img.data.set([value,value,value,255],i)
  }
  ctx.putImageData(img,0,0)
  for(let i=0;i<1100;i++){
    const x=rng()*n,y=rng()*n,l=3+29*rng(),angle=rng()*PI
    ctx.save();ctx.translate(x,y);ctx.rotate(angle)
    if(i%5===0){
      ctx.strokeStyle=i%3?'#10121765':'#f9ffffee'
      ctx.lineWidth=.2+rng()*.8;ctx.beginPath()
      ctx.moveTo(-l*.5,0);ctx.lineTo(l*.5,rng()*1.7);ctx.stroke()
    }else{
      ctx.fillStyle='rgba(20,27,34,'+rng()*.28+')'
      for(let j=0;j<13;j++)ctx.fillRect((rng()-.5)*8,(rng()-.5)*3,.2+rng()*2,.45+rng()*1.8)
    }
    ctx.restore()
  }
  const map=new T.CanvasTexture(ctx.canvas)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  return map
}
function radial(){
  const c=surface(128)
  const g=c.createRadialGradient(64,64,0,64,64,64)
  ;[1,.75,.32,.11,0].forEach((a,i)=>g.addColorStop(i/4,'rgba(255,255,255,'+a+')'))
  c.fillStyle=g;c.fillRect(0,0,128,128)
  return new T.CanvasTexture(c.canvas)
}

// A depth prepass for the large, opaque room shell. Keep the original
// colour pass and its ordering, including materials sharing an edge. Share
// the same geometry and parent transform. Do not copy textures or geometry,
// participate in the shadow map, pick a target or touch transparent objects.
function depthShell(shell){
  const plates=[]
  const mask=new T.MeshBasicMaterial({colorWrite:false})
  for(const name of ['Deck','Industry']){
    const group=shell.getObjectByName(name)
    for(const n of group?.children??[]){
      const m=n.material
      if(!n.isMesh||n.isSkinnedMesh||n.isInstancedMesh||n.morphTargetInfluences||
        !m?.isMeshStandardMaterial||m.transparent||m.opacity!==1||m.side!==T.FrontSide||
        m.alphaTest||m.displacementMap||m.polygonOffset||!m.depthWrite||!m.depthTest||
        m.depthFunc!==T.LessEqualDepth||!['Enamel','Gunmetal','Bakelite'].includes(m.name))continue
      const layer=new T.Mesh(n.geometry,mask)
      layer.name='Room depth · '+n.name
      layer.matrixAutoUpdate=false
      layer.raycast=()=>{}
      layer.renderOrder=-10
      layer.visible=false
      n.add(layer)
      plates.push(layer)
    }
  }
  return plates
}

export async function createStage(canvas,pack,qa,report) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:false,preserveDrawingBuffer:qa,powerPreference:'high-performance'})
  performance.mark('webgl')
  renderer.setClearAlpha(1)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.info.autoReset=false
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(31,1,.08,128)
  const spill={value:new T.Vector3()}
  const lab=pack.lab,wear=paint(),soft=radial(),room=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer)
  scene.environment=pmrem.fromScene(room,.04,.05,30,{size:64}).texture
  scene.environmentIntensity=lab.env*.66
  room.dispose();pmrem.dispose()
  const bay=new T.Group()
  bay.name='Observation deck'
  scene.add(bay)
  const color=new T.Color(),paintChips=makePatina(spill)
  function materialize(root,actors=true,outdoors=false){
    const touched=new Set()
    root.traverse(mesh=>{
      if(!mesh.isMesh)return
      const m=mesh.material,type=m.name
      mesh.receiveShadow=!outdoors
      mesh.castShadow=!outdoors&&m.emissiveIntensity<1.5
      m.side=T.FrontSide
      if(!outdoors&&['Hull','Alloy','Rubber','Flag','Enamel','Gunmetal','Belt_Enamel','Belt_Forged','Belt_Nitrile'].includes(type)){
        const pos=mesh.geometry.attributes.position
        const data=new Float32Array(pos.count*2)
        for(let i=0;i<pos.count;i++){
          const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
          data[i*2]=.83*x+.61*z+.21*y
          data[i*2+1]=1.06*y-.51*z+.16*x
        }
        mesh.geometry.setAttribute('uv',new T.BufferAttribute(data,2))
        m.map=m.roughnessMap=wear
      }
      if(!outdoors)paintChips(mesh,actors)
      if(touched.has(m))return
      touched.add(m)
      const set={Hull:lab.paint,Alloy:lab.metal,Rubber:lab.rubber,Lens:lab.lens}[type]
      if(set){
        const settings=actors?pack.a1[type]:null
        m.color.multiply(color.set(set[0]))
        m.roughness=settings?.roughness??set[1]
        m.metalness=set[2]
        m.envMap=scene.environment
        m.envMapIntensity=set[3]*lab.env/.7*(settings?.reflection??1)
      }else if(type==='Cloud'){
        m.color.multiply(color.set(lab.cloud));m.roughness=.94
        m.envMap=scene.environment;m.envMapIntensity=.19*lab.env/.7
      }
    })
  }
  const fog=new T.Fog(0x1d324b,20.5,53)
  scene.fog=fog
  const spot=([tint,power,position,aim,cone,penumbra],distance,shadow)=>{
    const l=new T.SpotLight(tint,power,distance,cone,penumbra,2)
    l.target.position.fromArray(aim);l.position.fromArray(position)
    l.castShadow=shadow;l.shadow.mapSize.set(1536,1536)
    Object.assign(l.shadow.camera,{near:.4,far:11})
    l.shadow.normalBias=.018;l.shadow.bias=-.00015
    scene.add(l,l.target)
    return l
  }
  lab.key[4]=.628
  const key=spot(lab.key,10,true),rim=spot(lab.rim,8,false)
  const daylight=[key,rim]
  for(const [tint,strength,pos] of [lab.moon,lab.fill]){
    const light=new T.DirectionalLight(tint,strength*.76)
    light.position.fromArray(pos);scene.add(light);daylight.push(light)
  }
  const dome=new T.HemisphereLight(0x7192cb,0x765034,.28)
  scene.add(dome);daylight.push(dome)
  const times={value:0}
  const atmosphere=new T.Mesh(new T.SphereGeometry(86,44,28),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{
      time:times,moonDisc:{value:0},embers:{value:0},night:{value:0},lab:{value:1},low:{value:new T.Vector3(...lab.sky[0])},high:{value:new T.Vector3(...lab.sky[1])},
      cloud:{value:new T.Vector3(...lab.sky[2])},cloudMix:{value:lab.sky[3]},skyKind:{value:lab.sky[4]}},
    vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:pack.sky
  }))
  // The sky writes no depth. Render it last among opaque surfaces so the
  // existing depth test rejects covered sky pixels before shading the clouds.
  atmosphere.name='Atmosphere'
  atmosphere.renderOrder=999;bay.add(atmosphere)
  const glow=(parent,x,y,z,tint,size,opacity)=>{
    const item=new T.Sprite(new T.SpriteMaterial({map:soft,color:tint,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    item.scale.setScalar(size);item.position.set(x,y,z);parent.add(item)
    return item
  }
  const lens=optics(renderer,pack.post),{focus,rt}=lens
  function resize(w,h,pixel){
    camera.aspect=w/h;camera.updateProjectionMatrix()
    lens.size(w,h,pixel)
    // At small target sizes, the extra vertices can cost more than the
    // saved shading. The smallest measured win was at 960 x 540.
    for(const n of roomDepth)n.visible=rt.width*rt.height>=960*540
  }
  performance.mark('environment')
  await report(.32,'唤醒成员')
  const resources=Object.fromEntries(await Promise.all(Object.entries(pack.assets).map(async ([name,data])=>{
    const gltf=await unpack(data)
    if(name==='Workshop'){
      for(const id of ['PowerWall','RookStand'])gltf.scene.getObjectByName(id).removeFromParent()
      gltf.scene.position.set(-1.67,0,-.69)
    }
    if(name==='Belt'){
      gltf.scene.position.set(bench.x,0,bench.z)
      gltf.scene.scale.setScalar(bench.scale)
    }
    materialize(gltf.scene,['Pip','Rivet','Wisp','Mica','Relay','Skiff','Rotor'].includes(name),name==='Aerial')
    scene.add(gltf.scene)
    return [name,gltf]
  })))
  performance.mark('models')
  const roomDepth=depthShell(resources.Deck.scene)
  const obj=name=>scene.getObjectByName(name)
  const aerial=obj('Aerial'),pip=obj('Pip')
  function shadow(w,h,opacity){
    const plane=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:soft,color:1051419,opacity,transparent:true,depthWrite:false}))
    plane.rotation.x=-PI/2
    plane.position.y=.023
    scene.add(plane)
    return plane
  }
  for(const [x,y,z,w,h,opacity] of [[.06,-.614,5.201,4.231,4.231,.91],[-4.718,.012,.98,.994,.836,.71],[5.3,.014,-.342,2.4,1.779,.86],[-4.78,.013,-.27,3.54,1.736,.91],[7.914,.013,1.19,3.7,1.331,.89]]){
    const sh=shadow(w,h,opacity)
    sh.position.set(x,y,z)
  }
  const soles=Array.from({length:4},()=>shadow(.61,.59,.79)),body=shadow(1.69,1.08,.82),pod=shadow(1.12,.635,.48)
  const point=new T.Vector3()
  function ground({feet,focus,flying}){
    focus.getWorldPosition(point)
    body.position.set(point.x,-.611,point.z+.04)
    body.material.opacity=flying?.39:.82
    pod.position.set(pip.position.x,pip.position.z<2?.02:-.613,pip.position.z)
    soles.forEach((plane,i)=>{
      const part=feet[i]
      plane.visible=!!part
      if(!part)return
      part.localToWorld(point.set(0,0,feet.length===2?.06:0))
      plane.position.set(point.x,-.61,point.z)
      plane.material.opacity=T.MathUtils.clamp(.91-(point.y+.64)*1.35,.17,.82)
    })
  }
  // Floating lint seeded once, entirely driven by the scene clock.
  const rng=random(7744),dust=new T.BufferGeometry(),items=Array.from({length:74},()=>[rng()*7-3.5,rng()*3.6,rng()*2.9-1.6,rng()])
  const dustPos=new T.BufferAttribute(new Float32Array(items.length*3),3)
  dust.setAttribute('position',dustPos)
  const motes=new T.Points(dust,new T.PointsMaterial({color:16770721,map:soft,size:.038,transparent:true,depthWrite:false,opacity:lab.motes,blending:T.AdditiveBlending}))
  motes.frustumCulled=false;bay.add(motes)
  function draw(t){
    times.value=t
    for(let i=0;i<items.length;i++){
      const [x,y,z,rate]=items[i]
      dustPos.setXYZ(i,x+sin(t*.528+7*y)*.231,(y+t*(.043+.045*rate))%3.61,z+.122*sin(t*.81+i))
    }
    dustPos.needsUpdate=true
    renderer.info.reset()
    renderer.setRenderTarget(rt)
    renderer.render(scene,camera)
    lens.draw()
  }
  const climate={daylight,spill,sky:atmosphere.material.uniforms,port:{value:new T.Vector4()},fog:{value:0},wet:{value:1},snow:{value:0},clock:times}
  return {climate,focus,lens,renderer,camera,scene,pip,aerial,resources,obj,glow,ground,resize,draw,rt,bay,shadow,key,rim,materialize,paintChips,roomDepth}
}

// Three r187 sets IncidentLight.visible to false only for zero RGB from
// point/spot lights. Skip their BRDF, retaining the exact attenuation, shadow
// tests, environment and contribution of every lamp that reaches this pixel.
// Patch this scene's PBR materials after the wear, scanner and cast hooks.
export function skipDarkLights(scene){
  const chunk=T.ShaderChunk.lights_fragment_begin
  const lit=chunk.replaceAll('RE_Direct( directLight,','if ( directLight.visible ) RE_Direct( directLight,')
  if(lit===chunk)return
  const materials=new Set()
  scene.traverse(node=>{
    const m=node.material
    if(Array.isArray(m)){for(const part of m)materials.add(part)}
    else if(m)materials.add(m)
  })
  for(const m of materials){
    if(!m.isMeshStandardMaterial)continue
    const prepare=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.onBeforeCompile=function(program,renderer){
      prepare.call(this,program,renderer)
      program.fragmentShader=program.fragmentShader.replace('#include <lights_fragment_begin>',()=>lit)
    }
    m.customProgramCacheKey=()=>key+'-lit-only'
    m.needsUpdate=true
  }
}
