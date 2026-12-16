import test from 'node:test'
import {strict as assert} from 'node:assert'
import {rounds,travel,visits,acts} from './rounds.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Vector3,Group} from 'three'
import {readFileSync} from 'node:fs'
import {morph} from './morph.js'
import {fittingWalk} from './steps.js'
const options=()=>({quiet(){},emote(){},say(){},random:()=>.13})
const fps=60
test('Each seat and the assistant have distinct accessible poses and a partner scene',()=>{
  const keys=['Mica','Rover','Forge','Kite','Wisp','Skiff','Relay','pip']
  for(const id of keys){
    assert.ok(new Set(acts[id]).size>=5)
    assert.ok(visits.some(scene=>scene.beats.some(b=>b[1]===id)))
    const emitted=[]
    const actor=rounds({...options(),emote:(k,v)=>{assert.equal(k,id);emitted.push(v)}})
    for(let i=0;i<acts[id].length+1;i++)actor.manual(id)
    assert.deepEqual(emitted,[...acts[id],acts[id][0]])
  }
})
test('Two laps of the room alternate speakers and lines without overlapping pairs',()=>{
  const seen=[],lines=[],roles=[]
  const director=rounds({...options(),say:(id,s)=>{roles.push(id);lines.push(s)}})
  let current=''
  for(let i=0;i<360*fps&&lines.length<24;i++){
    const {paths,visit}=director.tick(1/fps,true)
    if(visit&&visit!==current)seen.push(visit)
    if(paths.Forge)assert.equal(Math.hypot(paths.Forge.x,paths.Forge.z),0)
    current=visit
  }
  assert.equal(lines.length,24)
  for(const i of [0,6])assert.equal(new Set(seen.slice(i,i+6)).size,6)
  assert.equal(new Set(lines).size,24)
  for(let i=0;i<24;i+=2)assert.notEqual(roles[i],roles[i+1])
})
test('A request can recall each visit in mid-conversation, without starting another line',()=>{
  const lines=[]
  const director=rounds({...options(),say:id=>lines.push(id)})
  for(const visit of visits){
    director.request()
    let last
    for(let i=0;i<fps*(visit.walk+1.3);i++)last=director.tick(1/fps,true)
    assert.equal(last.visit,visit.name)
    const count=lines.length
    for(let i=0;i<fps*3;i++){
      const now=director.tick(1/fps,false)
      for(const [id,p] of Object.entries(last.paths)){
        const q=now.paths[id]||{x:0,z:0}
        assert.ok(Math.hypot(q.x-p.x,q.z-p.z)<.13)
      }
      last=now
    }
    assert.equal(lines.length,count)
    assert.equal(last.visit,'')
    assert.deepEqual(last.paths,{})
  }
})
test('All three ground rigs plant at least one foot group at every travel sample',()=>{
  for(const name of ['front','ink','compare','patrol','listen']){
    for(let i=0;i<=300;i++){
      const step=travel(name,i/300)
      const feet=[0,1].map(side=>step.foot(side,side?.26:-.26,.24))
      assert.ok(feet.every(p=>Number.isFinite(p.x+p.z+p.lift+p.yaw)))
      assert.ok(feet.some(p=>p.lift<1e-6))
      if(i===0||i===300)assert.ok(feet.every(p=>Math.abs(p.z-.24)<1e-6&&p.lift<1e-6))
    }
  }
})
test('A full 5 idle seconds are required after a blocked interval. J bypasses the delay',()=>{
  const director=rounds(options())
  for(let i=0;i<200;i++)assert.equal(director.tick(1/fps,true).visit,'')
  assert.equal(director.tick(1/fps,false).remaining,null)
  for(let i=1;i<300;i++){
    const sample=director.tick(1/fps,true)
    assert.equal(sample.visit,'')
    assert.ok(Math.abs(sample.remaining-(5-i/fps))<1e-6)
  }
  assert.equal(director.tick(1/fps,true).visit,'proof')
  const manual=rounds(options())
  manual.request()
  assert.equal(manual.tick(1/fps,true).visit,'proof')
})

test('Morph GLB turns on its feet, faces its velocity on both legs of each trip and parks facing out',async t=>{
  const gltf=await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(new URL('./assets/Morph.glb',import.meta.url))).buffer,'')
  const root=new Group()
  root.add(gltf.scene)
  const rig=morph(gltf),walk=fittingWalk(root)
  t.after(()=>rig.dispose())
  const feet=['L','R'].map(k=>root.getObjectByName('MorphFoot'+k))
  const director=rounds(options())
  for(const scene of visits){
    director.request()
    let last,previous,homeward=0,poses=new Set()
    for(let i=0;i<fps*24;i++){
      const {paths,returning,visit}=director.tick(1/fps,true)
      if(!visit)break
      assert.equal(visit,scene.name)
      const path=paths.Rover
      if(!path)continue
      if(returning)poses.add(path.phase)
      if(previous){
        const dx=path.x-previous.x,dz=path.z-previous.z
        const speed=Math.hypot(dx,dz)
        const forward=dx*Math.sin(path.yaw)+dz*Math.cos(path.yaw)
        assert.ok(speed<1e-6||forward>.94*speed,'Backing up on '+scene.name+' '+i)
        if(returning)homeward+=speed
        assert.ok(Math.cos(path.yaw-previous.yaw)>.99)
      }
      previous=path
      root.position.set(path.x,0,path.z);root.rotation.y=path.yaw
      rig.tick(1/fps)
      walk(path)
      const points=feet.map(f=>f.getWorldPosition(new Vector3()))
      assert.ok(points.every(p=>p.y>.184&&p.y<.306))
      assert.ok(points.some(p=>Math.abs(p.y-.185)<.001))
      if(last)assert.ok(points.some((p,j)=>p.distanceTo(last[j])<.001),'Foot slide at '+scene.name+' '+i)
      last=points
    }
    if(scene.paths.Rover){
      assert.deepEqual([...poses],['turn','forward','park'])
      assert.ok(homeward>3)
      assert.ok(Math.hypot(previous.x,previous.z)<.001)
      assert.ok(Math.cos(previous.yaw-.265)>.999)
    }
  }
})

test('Interrupted social walks plant, turn, walk forward and park with no extra line',()=>{
  for(const seconds of [.09,.41,1.3,2.52,3.4,4.32,7.8,11.67]){
    const director=rounds(options())
    director.request()
    let previous
    for(let i=0;i<fps*seconds;i++)previous=director.tick(1/fps,true).paths.Rover
    for(let i=0;i<fps*3.1;i++){
      const p=director.tick(1/fps,false).paths.Rover
      if(!p)break
      const dx=p.x-previous.x,dz=p.z-previous.z
      assert.ok(Math.hypot(dx,dz)<.08)
      assert.ok(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw)>-1e-5)
      previous=p
    }
    assert.ok(Math.hypot(previous.x,previous.z)<.001)
    assert.ok(Math.cos(previous.yaw-.265)>.998)
  }
})
