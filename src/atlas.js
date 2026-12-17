import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {createStage} from './engine/studio.js'
import {castList,productionRig} from './atlas-rig.js'
import {shellNames} from './shells.js'
import {sampler} from './timbres.js'

const get=id=>document.getElementById(id)
const format=n=>String(n).padStart(3,'0')
const number=n=>String(n+1).padStart(2,'0')
const button=(parent,text,action)=>{
  const el=document.createElement('button')
  el.textContent=text;el.onclick=action;parent.append(el);return el
}
const mark=(el,value)=>el.setAttribute('aria-pressed',String(value))

function plinth(scene){
  // The grid is a metre reference on the inspection stage, not a second world.
  const metal=new T.MeshStandardMaterial({color:0x263e50,roughness:.58,metalness:.71})
  const rubber=new T.MeshStandardMaterial({color:0x142331,roughness:.86})
  const lamp=hex=>new T.MeshBasicMaterial({color:hex})
  const turquoise=lamp(0x67d3d4),amber=lamp(0xffb560),grey=lamp(0x506879)
  function drum(r,y,h,mat){
    const o=new T.Mesh(new T.CylinderGeometry(r,r,h,64),mat)
    o.position.y=y;o.receiveShadow=true;scene.add(o)
  }
  drum(1.94,-.29,.34,rubber);drum(1.89,-.139,.04,turquoise)
  drum(1.96,-.081,.11,metal);drum(1.865,-.023,.046,rubber)
  for(const [r,width,m] of [[1.82,.017,grey],[1.5,.008,grey],[1.46,.012,turquoise],[1.16,.009,grey]]){
    const o=new T.Mesh(new T.RingGeometry(r-width,r,96),m)
    o.rotation.x=-Math.PI/2;o.position.y=.003;scene.add(o)
  }
  const stamp=new T.Object3D()
  for(let k=0;k<2;k++){
    const ticks=new T.InstancedMesh(new T.BoxGeometry(k?.053:.013,.01,k?.188:.071),k?amber:grey,k?12:60)
    for(let i=0;i<ticks.count;i++){
      const a=i*Math.PI*2/ticks.count
      stamp.position.set(1.655*Math.sin(a),.007,1.655*Math.cos(a));stamp.rotation.y=a
      stamp.updateMatrix();ticks.setMatrixAt(i,stamp.matrix)
    }
    scene.add(ticks)
  }
  const grid=new T.GridHelper(40,40,0x345368,0x203e52)
  grid.position.y=-.403;scene.add(grid)
  const ground=new T.Mesh(new T.PlaneGeometry(90,90),rubber)
  ground.rotation.x=-Math.PI/2;ground.position.y=-.411;ground.receiveShadow=true;scene.add(ground)
}
async function boot(){
  const view=get('turntable'),bay=get('bay'),wait=get('wait')
  const stage=await createStage(view,PACK,false,async(f,txt)=>{wait.textContent=txt+'　'+Math.round(f*100)+'%'})
  const rig=productionRig(stage)
  const {renderer,camera,lens,rt}=stage,scene=new T.Scene(),carrier=new T.Group()
  scene.add(carrier)
  scene.background=new T.Color(0x102033);scene.fog=new T.Fog(0x102033,8,19)
  scene.environment=stage.scene.environment;scene.environmentIntensity=.38
  scene.add(new T.HemisphereLight(0xcce7ff,0xffbd91,.66))
  function key(x,y,z,hex,power,shadow){
    const l=new T.DirectionalLight(hex,power)
    l.position.set(x,y,z)
    if(shadow){
      l.castShadow=true;l.shadow.mapSize.set(1024,1024)
      Object.assign(l.shadow.camera,{top:3,left:-3,right:3,bottom:-3,near:.1,far:22})
      l.shadow.normalBias=.021;l.shadow.bias=-.0002
    }
    scene.add(l)
  }
  key(-4,7,3,0xffdfae,2.77,true);key(4,4,-3,0x7fe6ff,3.8);key(3,2,6,0xc0e7ff,.57)
  plinth(scene)
  const orbit=new OrbitControls(camera,view)
  orbit.minPolarAngle=.13;orbit.maxPolarAngle=Math.PI*.512;orbit.enablePan=false
  orbit.minDistance=2.3;orbit.maxDistance=14
  lens.weight.value=0
  let pixel=1,lastW,lastH
  function resize(){
    const w=bay.clientWidth,h=bay.clientHeight
    if(w===lastW&&h===lastH)return
    lastW=w;lastH=h
    stage.resize(w,h,pixel)
    camera.fov=Math.max(30,2*Math.atan(.31/Math.max(.35,w/h))*180/Math.PI)
    camera.updateProjectionMatrix()
  }
  const frame=(angle=.34)=>{
    orbit.target.set(0,1.21,0)
    camera.position.set(6.89*Math.sin(angle),2.93,6.89*Math.cos(angle))
    orbit.update()
  }
  get('reset').onclick=()=>frame()
  get('front').onclick=()=>frame(0)
  get('side').onclick=()=>frame(Math.PI/2)
  get('rear').onclick=()=>frame(Math.PI)
  get('pixel').onclick=()=>{
    pixel=pixel===1?2:1;lastW=0;get('pixel').textContent=pixel===1?'原画':'像素'
  }
  let who=0,shell=0,motion,index=0,total=1,speed=1,playing=true,loop=true,progress=0,anchor,scale
  const pose=new T.Box3(),temp=new T.Box3(),size=new T.Vector3(),center=new T.Vector3()
  function measure(fresh=false){
    pose.makeEmpty()
    rig.node.updateMatrixWorld(true)
    rig.node.traverseVisible(o=>{
      if(!o.isMesh||o.material.visible===false)return
      if(o.isSkinnedMesh){if(fresh||!o.boundingBox)o.computeBoundingBox();temp.copy(o.boundingBox)}
      else{if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();temp.copy(o.geometry.boundingBox)}
      pose.union(temp.applyMatrix4(o.matrixWorld))
    })
    if(pose.isEmpty()||!Number.isFinite(pose.min.x))throw Error('无法定位模型 '+rig.asset)
    pose.getCenter(center)
    pose.getSize(size)
  }
  const id=()=>castList[who][0]
  let sound,bank,listening=false
  function audition(){
    if(!listening||document.hidden)return
    if(sound.state==='suspended')sound.resume().catch(()=>{})
    bank.stop()
    bank.play(sound.destination,id(),.096,0,motion.key==='no'?.84:motion.key==='yes'?1.09:1)
  }
  get('listen').onclick=()=>{
    if(!sound){
      try{sound=new AudioContext();bank=sampler(sound)}catch{get('listen').textContent='音频不可用';return}
    }
    listening=!listening
    get('listen').textContent=listening?'试听中':'试听'
    mark(get('listen'),listening)
    if(listening)audition()
    else bank.stop()
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)bank?.stop()})
  function rewind(){
    progress=0;index=0
    rig.select(id(),shell,motion)
    measure(true)
    scale=(motion.flight?1.98:2.44)/Math.max(size.y,size.x*.81,size.z*.71,.16)
    anchor=center.clone()
    anchor.y=pose.min.y-(['pip','Wisp','Swell','Bell'].includes(id())?.36:.018)/scale
    carrier.scale.setScalar(scale)
  }
  function play(on){
    playing=on;get('play').textContent=on?'Ⅱ':'▶';get('play').title=on?'暂停':'播放'
    document.body.dataset.playing=String(on)
  }
  function choose(entry){
    motion=entry;total=Math.max(1,Math.ceil(entry.duration*30))
    get('position').max=total
    for(const el of get('clips').querySelectorAll('button'))mark(el,el.dataset.clip===entry.key)
    rewind()
    get('hint').textContent=entry.shape?'表情　/　'+rig.asset+' · '+entry.shape+'　独立查看这组表情权重。':entry.take?'资产原片　/　'+rig.asset+'.glb · '+entry.take.name+'　独立播放模型内的动画轨道。':
      (entry.category==='场景'||entry.path||entry.flight?'工作室动作　/　跟随角色展示，工位和路径环境已隐藏。':'角色动作　/　使用工作室的骨骼与关节控制。')+'　'+entry.duration.toFixed(2)+' 秒'
    document.body.dataset.clip=entry.key
    audition()
    play(true)
  }
  function select(n){
    who=n
    const [key,name,duty]=castList[n]
    const rows=rig.list(key,shell)
    document.body.dataset.name=key
    get('slate').querySelector('h1').textContent=name
    get('code').textContent='NO. '+number(n)+'　/　'+key.toUpperCase()
    get('duty').textContent=duty+'　·　'+rows.length+' 段'
    for(const [i,el] of [...get('roster').children].entries())mark(el,n===i)
    get('bodies').hidden=key!=='Mica'
    for(const [i,el] of [...get('bodies').querySelectorAll('button')].entries())mark(el,i===shell)
    get('clips').replaceChildren()
    const categories=new Map()
    for(const row of rows){
      const k=row.category
      if(!categories.has(k)){
        const box=document.createElement('div')
        box.innerHTML='<span>'+k+'</span>'
        get('clips').append(box);categories.set(k,box)
      }
      const el=button(categories.get(k),row.label,()=>choose(row))
      el.dataset.clip=row.key
    }
    choose(rows[0]);frame()
  }
  castList.forEach(([,name,note],i)=>{
    const el=button(get('roster'),'',()=>select(i))
    el.innerHTML='<span>'+number(i)+'</span>'+name+'<small>'+note+'</small>'
  })
  get('bodies').innerHTML='<span>机体</span>'
  shellNames.forEach((name,i)=>button(get('bodies'),name,()=>{shell=i;select(0)}))
  function seek(target){
    const goal=T.MathUtils.clamp(target,0,total)
    if(goal<index)rewind()
    while(index<goal){rig.tick(1/30);index++}
    get('position').value=index;get('time').textContent=format(index)+' / '+format(total)
  }
  get('position').oninput=e=>{play(false);seek(+e.target.value)}
  get('play').onclick=()=>{if(!playing&&index===total)rewind();play(!playing)}
  get('again').onclick=()=>{rewind();play(true);audition()}
  get('prev').onclick=()=>{play(false);seek(index-1)}
  get('next').onclick=()=>{play(false);seek(index+1)}
  get('loop').onclick=()=>{loop=!loop;mark(get('loop'),loop)}
  get('speed').onclick=()=>{
    const rates=[1,1.5,2,.25,.5]
    speed=rates[(rates.indexOf(speed)+1)%rates.length]
    get('speed').textContent=speed+'×'
  }
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return
    const key={Space:'play',ArrowLeft:'prev',ArrowRight:'next',Home:'again'}[e.code]
    if(key){e.preventDefault();get(key).click()}
  })
  let last
  function draw(t){
    resize()
    if(playing){
      progress+=last===undefined?0:Math.min(.1,(t-last)/1000)*30*speed
      if(progress>=total+1){
        if(loop)rewind()
        else{progress=total;play(false)}
      }
      seek(Math.floor(progress))
    }else progress=index
    last=t
    const node=rig.node,parent=node.parent
    if(motion.flight||motion.path||motion.take&&!motion.shape||['approach','home','lever','work'].includes(motion.key)){
      measure();anchor.x=center.x;anchor.z=center.z
      if(motion.flight)anchor.y=center.y-1.6/scale
    }
    carrier.position.copy(anchor).multiplyScalar(-scale)
    carrier.add(node)
    orbit.update();stage.focus.value=orbit.getDistance()
    renderer.setRenderTarget(rt);renderer.render(scene,camera);lens.draw()
    if(parent)parent.add(node)
    else node.removeFromParent()
  }
  select(0);draw(performance.now())
  wait.hidden=true
  renderer.setAnimationLoop(draw)
}
boot().catch(err=>{get('wait').textContent=err.message;console.error(err.stack)})
