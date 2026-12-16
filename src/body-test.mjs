import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {makeWalker} from './engine/walkers.js'
import {file,models} from './page.mjs'
import {shells,wardrobe} from './shells.js'
import {walkway} from './walkway.js'

// Read the browser's immutable payload as JSON, never execute page script.
const page=readFileSync(file('../Workshop.html'),'utf8')
const at=page.indexOf('const PACK=')
assert(at>=0,'Workshop.html contains no asset pack')
const pack=JSON.parse(page.slice(at+'const PACK='.length,page.indexOf(';\n',at)))
assert.deepEqual(shells,['Mica','Relay','Forge','Rover','Kite'])
const bytes=shells.map(name=>{
  const data=['Mica','Relay'].includes(name)
    ?gunzipSync(Buffer.from(pack.assets[name],'base64'))
    :readFileSync(file(models[name]+'.glb'))
  return data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)
})
const loader=new GLTFLoader()
const dt=1/60
const memory=new Map()
const store={
  getItem(key){return memory.get(key)??null},
  setItem(key,value){memory.set(key,value)}
}
const finite=(node,root)=>{
  assert(node?.isObject3D,'missing anchor')
  let parent=node
  while(parent!==root){
    assert(parent?.visible,'anchor on hidden or unrelated shell: '+node.name)
    parent=parent.parent
  }
  const pos=node.getWorldPosition(new Vector3())
  assert(pos.toArray().every(Number.isFinite),node.name+' has nonfinite coordinates')
  return pos
}
const base=Object.freeze({status:'idle',children:Object.freeze([]),session:'pinned-session',turn:2})
const pending=Object.freeze({...base,status:'permission'})
const working=Object.freeze({...base,status:'working',children:Object.freeze([{role:'Relay',status:'running'}])})
const desk=[.963,10.32],table=[-2.295,5.336]

async function setup(storage=store,restored=base){
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage})
  const gltfs=await Promise.all(bytes.map(b=>loader.parseAsync(b,'')))
  const roots=gltfs.map(g=>g.scene)
  const resources=Object.fromEntries(shells.map((key,i)=>[key,gltfs[i]]))
  const pilot=roots[0]
  pilot.position.y=-.64
  const driver=pilot.getObjectByName('Mica')
  const animate=makeWalker(pilot,null,'Mica')
  const pads=[0,2].map(n=>pilot.getObjectByName('MicaBoot'+n))
  const spine=pilot.getObjectByName('MicaSpine')
  let lastShadow
  const stage={resources,ground({feet,focus}){lastShadow={feet,focus}}}
  const walk=walkway(stage,pilot)
  walk.restore(restored)
  const body=wardrobe(stage)
  const marks=body.marks // the bubble tracker retains this reference
  const hot={targets:[pilot],roots:new Map([[pilot,'Mica']])}
  body.attach(hot)
  for(const root of roots){
    assert.equal(hot.roots.get(root),'Mica','costume changed click identity')
    assert(hot.targets.includes(root))
  }
  function visible(index){
    assert.equal(body.index,index)
    assert.deepEqual(roots.flatMap((r,i)=>r.visible?[i]:[]),[index])
    assert.equal(body.marks,marks)
    const root=roots[index]
    const anchors=index===4?['KiteHead']:['MicaEye0','MicaEye2']
    assert.deepEqual(marks.map(m=>m?.name),anchors)
    for(const mark of marks)finite(mark,root)
  }
  let t=0
  function frame(job,index,shot='room'){
    lastShadow=null
    t+=dt
    // Same sequence as cast.js and room.js. At the table makeWalker supplies
    // the stationary pose. The walkway owns the feet only during travel.
    animate({t,q:-1})
    stage.ground({feet:pads,focus:spine})
    walk.tick(dt,job,false)
    body.tick(dt,job,{q:-1,shot})
    visible(index)
    const root=roots[index]
    const {feet,focus}=lastShadow
    assert.deepEqual(feet.map(f=>f?.name),index===4?['LAnkle','RAnkle']:['MicaBoot0','MicaBoot2'])
    const center=finite(focus,root)
    const ankles=feet.map(f=>finite(f,root))
    const face=finite(marks[0],root)
    const driverAt=driver.getWorldPosition(new Vector3())
    const planar=p=>Math.hypot(p.x-driverAt.x,p.z-driverAt.z)
    assert(planar(center)<.6,shells[index]+' shadow left driver')
    assert(planar(face)<1.1,shells[index]+' bubble left driver')
    assert(ankles.every(p=>planar(p)<1&&p.y>-.9&&p.y<.45),shells[index]+' feet left floor '+ankles.map(p=>p.y))
    assert(face.y>Math.max(...ankles.map(p=>p.y))+.75,'head anchor below body')
    return {driverAt,ankles}
  }
  function choose(i){
    const was=driver.position.clone()
    body.choose(i)
    visible(i)
    assert(driver.position.equals(was),'switching costumes reset the path')
  }
  return {body,frame,choose,visible,leds:roots[4].getObjectByName('KiteLED')}
}
function near(frame,[x,z]){
  const p=frame.driverAt
  assert(Math.hypot(p.x-x,p.z-z)<.015,'unexpected driver position '+p.toArray())
}
function travel(rig,job,index,destination){
  let min=Infinity,max=-Infinity,previous
  for(let f=0;f<465;f++){
    const current=rig.frame(job,index)
    const y=current.ankles[0].y
    min=Math.min(min,y);max=Math.max(max,y)
    if(previous)assert(current.driverAt.distanceTo(previous.driverAt)<.35,'teleport during walk')
    previous=current
  }
  near(previous,destination)
  assert(max-min>.033,shells[index]+' feet never animated')
}
const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
test.after(()=>{
  if(previous)Object.defineProperty(globalThis,'localStorage',previous)
  else delete globalThis.localStorage
})
test('米卡五套机体互斥。逐帧验证往返、气泡锚点和足底阴影',async()=>{
  memory.clear()
  const rig=await setup()
  for(let i=0;i<shells.length;i++){
    rig.choose(i)
    near(rig.frame(base,i),desk)
    travel(rig,pending,i,table)
    for(let k=0;k<50;k++)near(rig.frame(working,i),table)
    if(i===4){
      const lights=rig.leds.morphTargetInfluences
      assert(lights[rig.leds.morphTargetDictionary.Focus]>.5,'Kite did not resume work after walking')
      rig.body.emote('wave')
      for(let f=0;f<186;f++)near(rig.frame(working,i),table)
      assert(lights[rig.leds.morphTargetDictionary.Focus]>.5,'one-shot emote did not return to work')
    }
    travel(rig,base,i,desk)
  }
})
test('行走中更换机体不重置路径。刷新沿用已保存机体和主会话位置',async()=>{
  memory.clear()
  const rig=await setup()
  let index=0,prev
  for(let f=0;f<460;f++){
    if(f<400&&f%20===0)rig.choose(index=(f/20)%5)
    const next=rig.frame(working,index)
    if(prev)assert(next.driverAt.distanceTo(prev)<.35)
    prev=next.driverAt
  }
  assert.equal(index,4)
  assert.deepEqual([...memory.values()],['Kite'])
  const restored=await setup(store,working)
  restored.visible(index)
  near(restored.frame(working,index),table)
  assert.equal(working.children[0].role,'Relay')
  travel(restored,base,index,desk)
})
test('禁用或损坏的本地存储不影响换装',async()=>{
  const denied=()=>{throw Error('Storage disabled')}
  for(const storage of [{getItem:denied,setItem:denied},{getItem:()=> 'unknown',setItem:denied},undefined]){
    const rig=await setup(storage??null)
    rig.visible(0)
    for(let i=4;i>=0;i--){
      rig.choose(i)
      near(rig.frame(base,i),desk)
    }
  }
})
