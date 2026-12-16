import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Color,Group,PerspectiveCamera,Scene,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {makeWalker} from './engine/walkers.js'
import {station} from './engine/game.js'
import {projection} from './engine/projection.js'
import {walkway} from './walkway.js'
import {assistant} from './pip.js'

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
  return {s,pip,driver,step,greet:()=>partner.greet(s)}
}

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
