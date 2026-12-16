import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {makeWalker} from './engine/walkers.js'
import {walkway} from './walkway.js'

const desk={status:'idle'},table={status:'permission'},show={status:'approved'}
const dt=1/60
async function setup(job=desk){
  const bytes=readFileSync(new URL('./assets/Mica.glb',import.meta.url))
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')
  scene.position.y=-.64
  const pose=makeWalker(scene,null,'Mica')
  const route=walkway({ground(){}},scene)
  const root=scene.getObjectByName('Mica')
  const feet=[0,2].map(n=>scene.getObjectByName('MicaBoot'+n))
  const grip=new Vector3(-1,.8,5.4)
  let t=0,last
  route.restore(job)
  function run(state,frames){
    let distance=0
    for(let i=0;i<frames;i++){
      const lever=state===show,q=lever?i*2.35*dt:-1
      t+=dt
      pose({t,q,grip})
      route.tick(dt,state,lever,q)
      const {x,z}=root.position,yaw=root.rotation.y
      const pads=feet.map(f=>f.getWorldPosition(new Vector3()))
      if(last){
        const dx=x-last.x,dz=z-last.z
        const length=Math.hypot(dx,dz)
        const angle=yaw-last.yaw
        assert.ok(length<.05,'jump at touchdown')
        assert.ok(Math.cos(angle)>.99,'sudden change of heading')
        assert.ok(pads.some((p,j)=>p.distanceTo(last.pads[j])<.001),'both boots moved')
        // The unmodified reach shifts weight sideways. After release,
        // including a cancelled cue, every translating step faces forward.
        if(!lever||q>=18.65){
          assert.ok(dx*Math.sin(yaw)+dz*Math.cos(yaw)>=.65*length-1e-6,'reverse stride')
          distance+=length
        }
      }
      if(route.home){
        assert.ok(Math.hypot(x-.963,z-10.32)<.001)
        assert.ok(Math.cos(yaw+.139)>.99999)
      }
      last={x,z,yaw,pads}
    }
    return distance
  }
  return {route,run,root}
}

test('米卡先转向再行走，投影台交接和中途撤回都不跳帧',async()=>{
  const {route,run,root}=await setup()
  assert.ok(route.home)
  run(desk,1)
  assert.ok(run(table,465)>6.5)
  assert.equal(route.home,false)
  assert.ok(Math.hypot(root.position.x+2.295,root.position.z-5.336)<.001)
  assert.ok(run(desk,465)>6.5)
  assert.ok(route.home)
  for(const frame of [57,190,317]){
    run(table,frame)
    assert.equal(route.home,false)
    run(desk,465)
    assert.ok(route.home)
  }
})

test('拉杆后转身走回投影台，打断靠近和回程也保持支撑脚',async()=>{
  for(const frames of [77,292,497,664]){
    const {route,run,root}=await setup(table)
    assert.equal(route.home,false)
    const length=run(show,frames)
    if(frames===664){
      assert.ok(length>.68&&length<.69)
      assert.ok(Math.hypot(root.position.x+2.295,root.position.z-5.336)<.001)
    }
    run(desk,610)
    assert.ok(route.home)
  }
})
