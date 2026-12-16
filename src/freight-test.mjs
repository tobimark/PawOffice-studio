import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Box3,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {line,freight} from './freight.js'
import {cartridge} from './freight-cases.js'
import {kiln} from './kiln.js'
import {L,R,gate,up,down,bench} from './engine/transport.js'

const load=name=>new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(new URL(name,import.meta.url))).buffer,'')
const tools=['Read','Glob','Grep','Edit','Write','Bash','Agent','Other']
const calls=tools.map((kind,i)=>({kind,id:'t'+i}))
const packet={id:'a',session:'c',turn:1,status:'working',calls}

test('No calls during a job, reconnects and repeated histories cannot generate cargo',()=>{
  const belt=line()
  belt.update({...packet,calls:[]})
  for(let i=0;i<300;i++)assert.equal(belt.tick(1/60),0)
  belt.update(packet,true)
  belt.update(packet)
  assert.equal(belt.tick(.1),0)
  assert.equal(belt.waiting,0)
  assert.equal(belt.cars.length,0)
  belt.update({...packet,seq:41,calls:[...calls,{id:'t8',kind:'custom'}]})
  belt.update({...packet,seq:40,calls:[{id:'stale',kind:'Bash'}]})
  assert.ok(belt.tick(.1)>0)
  assert.equal(belt.cars[0].kind,'Other')
  assert.equal(belt.waiting,0)
  let turn=1
  for(const status of ['cancelled','failed','idle','permission']){
    belt.update({...packet,turn:++turn})
    assert.ok(belt.tick(.1)>0)
    belt.update({...packet,turn,status})
    assert.equal(belt.tick(.1),0)
    assert.equal(belt.waiting,0)
    assert.equal(belt.cars.length,0)
  }
})

test('All eight cases have distinct geometries, matching edge labels and scanner clearance',()=>{
  const bodies=new Set()
  for(const kind of tools){
    const c=cartridge(kind)
    assert.equal(c.name,kind==='Other'?'TOOL':kind.toUpperCase())
    assert.equal(c.children.length,2)
    const b=new Box3().setFromObject(c,true)
    assert.ok(b.min.y>=0&&b.max.y<.401&&down+b.max.y<.515+0.03)
    assert.ok(b.min.z>-.299&&b.max.z<.299)
    assert.ok(b.min.x>-.36&&b.max.x<.36)
    bodies.add(c.children[0].geometry.attributes.position.array.toString())
  }
  assert.equal(bodies.size,8)
})

test('An uneven eight-request burst leaves in order, never overlaps and coasts to a full stop',()=>{
  const belt=line(),times=[1,4,5,5.5,6.2,7.2,7.9,8.3],scanned=[]
  let low=0,peak=0,previous=0
  for(let i=0;i<1500;i++){
    const t=i/60
    const n=times.filter(a=>t>=a).length
    belt.update({...packet,calls:calls.slice(0,n),status:t<14?'working':'review'})
    const speed=belt.tick(1/60)
    if(i===210)low=speed
    peak=Math.max(peak,speed)
    assert.ok(speed>=0&&speed*1.024*bench.scale<.89)
    assert.ok(Math.abs(speed-previous)<.07)
    previous=speed
    for(const [j,item] of belt.cars.entries()){
      assert.ok(item.x>=L-.00001&&item.x<=R+.00001)
      assert.ok(item.y>=down&&item.y<=up)
      if(j)assert.ok(item.x-belt.cars[j-1].x>.72)
      if(Math.abs(item.x-gate)<.1&&!scanned.includes(item.id))scanned.push(item.id)
    }
  }
  assert.ok(low>.3&&low<.5&&peak>.95)
  assert.deepEqual(scanned,calls.map(c=>c.id))
  assert.equal(previous,0)
  assert.equal(belt.waiting,0)
  assert.equal(belt.cars.length,0)
})

test('Sealed belt GLB loses old carriers, moves only with calls and parks after draining',async()=>{
  const Belt=await load('./assets/Belt.glb')
  const root=Belt.scene,belt=freight({resources:{Belt}})
  const treads=root.getObjectByName('BeltTreads'),hub=root.getObjectByName('BeltHub0')
  const x=treads.position.x,turn=hub.rotation.z
  for(let i=0;i<4;i++)assert.equal(root.getObjectByName('BeltWafer'+i),undefined)
  const s={}
  for(let i=0;i<100;i++)belt.tick(.05,i/20,s)
  assert.equal(s.motor,false)
  assert.equal(treads.position.x,x)
  assert.equal(hub.rotation.z,turn)
  belt.update({...packet,calls:calls.slice(0,1)})
  let scan=false
  for(let i=0;i<320;i++){
    belt.tick(.05,i/20,s)
    if(belt.kind==='Read'&&s.scan>.95)scan=true
  }
  assert.ok(scan)
  assert.notEqual(hub.rotation.z,turn)
  const stopped=hub.rotation.z
  assert.equal(s.motor,false)
  assert.equal(root.getObjectByName('READ').visible,false)
  belt.tick(.1,17,s)
  assert.equal(hub.rotation.z,stopped)
})

test('Kiln keeps its flanged base fixed across six poses. Slatted eyes react to speed',async()=>{
  const gltf=await load('assets/Kiln.glb')
  const rig=kiln(gltf),node=name=>gltf.scene.getObjectByName('Kiln'+name)
  const poses=new Set(),base=node('Base'),anchor=base.getWorldPosition(new Vector3())
  for(const name of ['wave','yes','no','inspect','stretch','work']){
    if(name==='work')rig.set(name)
    else rig.emote(name)
    for(let i=0;i<60;i++)rig.tick(1/60,i/60)
    assert.ok(base.getWorldPosition(new Vector3()).distanceTo(anchor)<1e-8)
    poses.add([node('Cab').rotation.x,node('Cab').rotation.z,node('Wrist').rotation.z,node('Ram').position.y].join('/'))
  }
  assert.equal(poses.size,6)
  const eyes=[]
  for(const power of [0,.45,1]){
    rig.load(power)
    rig.tick(.01,2)
    eyes.push(node('Iris').material.color.g)
  }
  assert.ok(eyes[1]>eyes[0]&&eyes[2]<eyes[0]*.5)
})
