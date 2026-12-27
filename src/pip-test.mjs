import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Color,Group,PerspectiveCamera,Raycaster,Scene,Texture,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {makeWalker} from './engine/walkers.js'
import {station} from './engine/game.js'
import {projection} from './engine/projection.js'
import {walkway} from './walkway.js'
import {assistant,stops} from './pip.js'
import {courier} from './post.js'
import {rounds} from './rounds.js'
import {views} from './views.js'

const loader=new GLTFLoader()
const load=async path=>(await loader.parseAsync(Uint8Array.from(readFileSync(new URL(path,import.meta.url))).buffer,'')).scene
const idle={status:'idle'},busy={status:'permission'}
async function setup(job=idle){
  const scene=new Scene()
  const [pilot,buddy]=await Promise.all([load('./assets/Mica.glb'),load('./assets/Pip.glb')])
  scene.add(pilot,buddy)
  pilot.position.y=-.64
  const pip=buddy.getObjectByName('Pip'),driver=pilot.getObjectByName('Mica')
  // Use the real joint animation, substituting only the unrelated scenery.
  const stage={scene,pip,ground(){},obj:n=>scene.getObjectByName(n)??new Group(),glow:()=>({scale:new Vector3(),material:{color:new Color()}})}
  const project=projection(stage,{hue:new Color()})
  const s={},game=station(s,()=>{},()=>{})
  const pose=makeWalker(pilot,null,'Mica'),walk=walkway(stage,pilot)
  walk.restore(job)
  const partner=assistant(stage,driver)
  function step(next=job,dt=1/60){
    s.t+=dt
    game.tick(dt)
    project(s)
    if(dt)partner.tick(s,dt)
    pose({t:s.t,q:-1})
    walk.tick(dt,next,false)
    if(!dt)partner.tick(s,0)
  }
  step(job,0)
  return {s,pip,driver,step,greet:()=>partner.greet(s),flight:partner.flight}
}

test('皮普连续转向跨过整圈后，投影台改动签和交付信仍正面朝外，能点中纸面',async()=>{
  const [x,y,z,tx,ty,tz,fov]=views.room
  const camera=new PerspectiveCamera(fov,1366/768,.01,100)
  camera.position.set(x,y,z)
  camera.lookAt(tx,ty,tz)
  camera.updateMatrixWorld()
  for(const [target,status,job] of [['halo','approval',busy],['report','complete',idle]]){
    const {s,pip,step}=await setup(job)
    const post=courier(pip,()=>new Texture())
    const roots=new Map()
    post.attach({roots})
    const [clip]=roots.keys()
    const card=clip.children.find(part=>part.material.map)
    const ray=new Raycaster()
    // Use the same fixed tap on the physical slip as the Chrome tour.
    const point=new Vector3().fromArray(stops[target])
    point.y-=.72
    point.z+=.23
    ray.setFromCamera(point.project(camera),camera)
    s.guide={target,waiting:target==='halo'}
    s.shot='room'
    for(let i=0;i<540;i++){
      step(job)
      const turns=i%5-2
      pip.rotation.y+=turns*Math.PI*2
      post.tick(s,1/60,status,target)
      if(i<180)continue
      pip.updateWorldMatrix(true,true)
      const hit=ray.intersectObject(pip,true).find(h=>h.object.isMesh&&h.object.visible)
      assert(clip.visible&&hit?.object===card,target+' '+turns+' 圈，第 '+i+' 帧点不到正面')
    }
  }
})

test('眼灯在等候、故障和跟随间渐变，熄掉提醒时还原镜圈，不能改变推进器',async()=>{
  const {s,pip,step}=await setup()
  const iris=pip.getObjectByName('PipOptics').children.find(m=>m.material?.name==='Aqua').material
  const motor=pip.children.find(m=>m.material?.name==='Aqua').material
  assert.notEqual(iris,motor)
  const initial=iris.emissive.clone()
  assert(motor.emissive.equals(initial))
  const amber=new Color(0xffaf3e)
  for(const hz of [30,60,120]){
    s.guide={target:'halo',waiting:true}
    let red=initial.r
    for(let i=0;i<hz;i++){
      step(busy,1/hz)
      assert(iris.emissive.r>=red&&iris.emissive.r<=amber.r)
      if(i===0)assert(iris.emissive.r>red&&iris.emissive.r<amber.r)
      red=iris.emissive.r
    }
    assert(iris.emissive.equals(amber))
    s.guide={target:'run',fault:true}
    for(let i=0;i<hz;i++)step(idle,1/hz)
    assert.equal(iris.emissive.getHex(),0xfa5b3b)
    s.guide={target:'home'}
    for(let i=0;i<hz;i++)step(idle,1/hz)
    assert(iris.emissive.equals(initial))
    assert(motor.emissive.equals(initial))
  }
})

test('串门间歇自发鞠躬的首帧有效，呼叫和改道后始终能看到单眼助手',()=>{
  const pip=new Group(),helper=assistant({pip},{position:{x:.963,z:10.32}})
  for(const sample of [.99,.67,.33,.13]){
    const r=rounds({random:()=>sample,say(){},emote(){},quiet(){}})
    let bow=false
    for(let i=0;i<60*90;i++){
      const target=i<2400?'home':i<2560?'report':i<2780?'halo':i<3100?'run':'home'
      const breaks=r.tick(1/60,target==='home')
      if(breaks.actions.pip?.name==='bow'&&!breaks.actions.pip.t)bow=true
      for(const a of Object.values(breaks.actions)){
        assert(Number.isFinite(a.u)&&Number.isFinite(a.amount),a.name+' @'+i)
      }
      helper.tick({t:i/60,lastSpin:-10,guide:{target},breaks},1/60)
      assert([...pip.position,...pip.quaternion].every(Number.isFinite),'飞行与姿态 @'+i)
      if(i===2779)assert(pip.position.distanceTo(new Vector3(...stops.halo))<.2)
    }
    if(sample===.99)assert(bow)
  }
})

test('皮普保留 A1 的镜筒、小翼和翻滚，重复点击不会打断空中的动作',async()=>{
  const {s,pip,step,greet}=await setup()
  const lens=pip.getObjectByName('PipOptics'),fin=pip.getObjectByName('PipFin0')
  const rest=pip.position.clone(),start=fin.rotation.z
  s.hover='pip'
  for(let i=0;i<32;i++)step()
  assert(pip.rotation.x<-.23&&pip.position.z>rest.z+.06)
  const y=pip.position.y
  greet()
  const first=s.lastSpin
  for(let i=0;i<10;i++)step()
  assert(pip.position.y<y-.08&&lens.position.z>.30)
  greet()
  assert.equal(first,s.lastSpin)
  for(let i=0;i<32;i++)step()
  assert(Math.cos(pip.rotation.z)<-.95&&pip.position.y>y+.16)
  assert(Math.abs(fin.rotation.z-start)>.03)
  for(let i=0;i<62;i++)step()
  assert(Math.cos(pip.rotation.z)>.94&&lens.position.z<.28)
})

test('往返、撤回和恢复时保持跟随，越过米卡和授权屏的视线',async()=>{
  const {pip,driver,step,greet}=await setup()
  const view=new PerspectiveCamera(32.6,16/9,.01,100)
  view.position.set(.059,2.935,10.658)
  view.lookAt(.059,1.60,5.20)
  view.updateMatrixWorld()
  const prev=pip.position.clone(),point=new Vector3()
  function travel(job,count){
    for(let i=0;i<count;i++){
      if(i===90)greet()
      step(job)
      const {x,y,z}=pip.position
      assert(prev.distanceTo(pip.position)<.18,'flight discontinuity')
      prev.copy(pip.position)
      const r=driver.position
      if(Math.hypot(x-r.x,z-r.z)<1.17)assert(y>2.65,'too low over Mica '+i+' '+[x,y,z,r.x,r.z])
      point.copy(pip.position).applyMatrix4(view.matrixWorldInverse)
      // The glass is 3.61 m wide at 5.4 m. Include a margin for the wings.
      assert(Math.abs(point.x)>.79-.35*point.z||point.y>.79-.29*point.z,'inside approval sightline')
    }
  }
  const atDesk=()=>assert(pip.position.distanceTo(new Vector3(2.52,1.25,10))<.2)
  atDesk()
  travel(busy,192)
  travel(idle,460)
  atDesk()
  travel(busy,460)
  const restored=await setup(busy)
  assert(pip.position.x< -3.4&&restored.pip.position.distanceTo(pip.position)<.28)
  travel(idle,460)
  atDesk()
})

test('皮普在真实米卡步行期间带路、转去工位、临时折返和重新跟随，不会穿过驾驶员',async()=>{
  const {s,pip,driver,step,flight}=await setup()
  const before=new Vector3().copy(pip.position)
  const velocity=new Vector3()
  const matrix=[['desk',idle,170],['halo',busy,240],['home',busy,245],['archive',busy,145],
    ['halo',busy,50],['run',busy,26],['halo',busy,190],['report',idle,330],['home',idle,310]]
  for(const [target,job,count] of matrix){
    for(let i=0;i<count;i++){
      s.guide={target,waiting:job===busy}
      step(job)
      const {x,y,z}=pip.position,d=driver.position
      velocity.copy(pip.position).sub(before)
      assert(velocity.length()<.23,'飞行跳变 '+target+' '+i+' '+velocity.length())
      assert(y>.72&&y<5.4)
      if(Math.hypot(x-d.x,z-d.z)<1.17)assert(y>2.65,'飞过米卡过低 '+target+' '+i+' '+[x,y,z,d.x,d.z])
      before.copy(pip.position)
    }
    assert.equal(flight.target,target)
    if(count>=170)assert(flight.settled,target)
  }
})
test('11 处设备与回报位置中途改道仍连续，三档帧率均能准确降速停靠',async()=>{
  const {s,pip,step,flight}=await setup()
  const prev=pip.position.clone()
  for(const hz of [30,60,120]){
    for(const [index,[target,spot]] of Object.entries(stops).entries()){
      s.guide={target,waiting:target==='halo'}
      for(let i=0;i<3*hz;i++){
        if(i===13&&index%2)s.guide.target='halo'
        if(i===24)s.guide.target=target
        step(idle,1/hz)
        const speed=pip.position.distanceTo(prev)*hz
        assert(speed<13.2,target+' 速度 '+speed)
        if(i>2.95*hz&&flight.settled)assert(speed<.52,'悬停抖动')
        prev.copy(pip.position)
      }
      while(!flight.settled){step(idle,1/hz);prev.copy(pip.position)}
      assert.equal(flight.target,target)
      assert(pip.position.distanceTo(new Vector3(...spot))<.17)
    }
  }
})
test('投影台支援位置不挡住授权文字，两翼和脚在双人镜头范围内',async()=>{
  const {s,pip,step}=await setup(busy)
  const a=views.halo
  const camera=new PerspectiveCamera(a[6],16/9,.01,100)
  camera.position.fromArray(a)
  camera.lookAt(...a.slice(3,6))
  camera.updateMatrixWorld()
  const p=new Vector3()
  const part=[]
  pip.traverse(node=>{if(node.isMesh)part.push(node)})
  assert(part.length>0)
  s.guide={target:'halo',waiting:true,snap:true}
  for(let i=0;i<700;i++){
    step(busy)
    s.guide.snap=false
    if(i%4)continue
    pip.updateWorldMatrix(true,true)
    for(const mesh of part){
      const position=mesh.geometry.attributes.position
      for(let v=0;v<position.count;v+=13){
        p.fromBufferAttribute(position,v).applyMatrix4(mesh.matrixWorld).project(camera)
        assert(p.x>.492&&p.x<.998&&Math.abs(p.y)<.99,mesh.name+' '+p.toArray())
      }
    }
  }
})
