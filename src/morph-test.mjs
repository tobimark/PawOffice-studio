import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {morph} from './morph.js'

const bytes=Uint8Array.from(readFileSync(new URL('assets/Morph.glb',import.meta.url)))
const fps=60
async function setup(t){
  const gltf=await new GLTFLoader().parseAsync(bytes.buffer,'')
  const actor=morph(gltf)
  t.after(()=>actor.dispose())
  const {scene,animations}=gltf
  const bone=key=>scene.getObjectByName('Morph'+key)
  const pose=key=>bone(key).getWorldPosition(new Vector3())
  const hand=s=>bone('Wrist'+s).localToWorld(new Vector3(0,-.21,0))
  const clips=Object.fromEntries(animations.map(a=>[a.name,a.duration]))
  const emotion=key=>actor.leds.morphTargetInfluences[actor.leds.morphTargetDictionary[key]]
  function frames(n){
    for(let i=0;i<n;i++){
      actor.tick(1/fps)
      assert.ok(actor.plot>=0&&actor.plot<=1)
      const weights=actor.leds.morphTargetInfluences
      assert.ok(weights.every(w=>w>=0&&w<=1)&&weights.reduce((a,b)=>a+b,0)<=1.00001)
      assert.ok(scene.visible&&bone('Rig').visible)
    }
  }
  return {scene,actor,clips,bone,pose,hand,emotion,frames}
}

test('Morph GLB carries a normalized skin, four distinct expressions and seven full-body clips',async t=>{
  const {scene,actor,clips}=await setup(t)
  assert.deepEqual(Object.keys(clips).sort(),['Idle','No','Plan','Walk','Wave','Work','Yes'])
  assert.ok(Object.values(clips).every(d=>d>0))
  const used=new Set()
  let blended=0
  scene.traverse(m=>{
    if(!m.isSkinnedMesh)return
    const {skinWeight:w,skinIndex:index}=m.geometry.attributes
    for(let i=0;i<w.count;i++){
      let total=0,influences=0
      for(let j=0;j<w.itemSize;j++){
        const weight=w.getComponent(i,j)
        total+=weight
        if(weight>0){
          used.add(m.skeleton.bones[index.getComponent(i,j)].name)
          influences++
        }
      }
      if(influences>1)blended++
      assert.ok(Math.abs(total-1)<.001)
    }
  })
  assert.ok(blended>0)
  for(const name of ['Base','Spine','Head','Visor'])assert.ok(used.has('Morph'+name),name)
  for(const side of ['L','R'])for(const joint of ['Thigh','Shin','Foot','Arm','Elbow','Wrist','GripA','GripB'])
    assert.ok(used.has('Morph'+joint+side),joint+side)
  const mesh=actor.leds,keys=mesh.morphTargetDictionary
  assert.deepEqual(Object.keys(keys).sort(),['Blink','Focus','Smile','Wink'])
  assert.ok(mesh.geometry.morphTargetsRelative)
  const contours=[]
  for(const index of Object.values(keys)){
    const delta=mesh.geometry.morphAttributes.position[index]
    const v=new Vector3()
    let moved=0
    for(let i=0;i<delta.count;i++)if(v.fromBufferAttribute(delta,i).length()>.005){
      assert.equal(mesh.skeleton.bones[mesh.geometry.attributes.skinIndex.getX(i)],actor.face)
      moved++
    }
    assert.ok(moved>0)
    for(const previous of contours)assert.ok(delta.array.some((v,i)=>Math.abs(v-previous[i])>.005))
    contours.push(delta.array)
  }
})

test('Plan raises both optical anchors and returns them after one demonstration',async t=>{
  const {actor,hand,frames,clips,emotion}=await setup(t)
  frames(1)
  const sides=['L','R'],rest=sides.map(hand)
  assert.equal(actor.plot,0)
  actor.emote('plan')
  const half=Math.floor(fps*clips.Plan/2)
  frames(half)
  assert.equal(actor.plot,1)
  assert.ok(emotion('Focus')>.75)
  const raised=sides.map(hand)
  for(const i of [0,1]){
    assert.ok(raised[i].y>rest[i].y+.2)
    assert.ok(Math.abs(raised[i].z-rest[i].z)>.15)
  }
  assert.ok(raised[0].distanceTo(raised[1])>.34)
  frames(half+23)
  assert.equal(actor.gesture,'')
  assert.equal(actor.state,'idle')
  assert.equal(actor.plot,0)
  for(const i of [0,1])assert.ok(hand(sides[i]).distanceTo(rest[i])<.15)
})

test('Walk plants each turn, walks home facing the station, then turns back to the visitor',async t=>{
  const {actor,bone,pose,frames,clips}=await setup(t)
  frames(1)
  const origin=pose('Base'),feet=['FootL','FootR'],rest=feet.map(pose)
  const stride=[0,0]
  const base=bone('Base')
  let prev=origin,planted=rest,heading=base.getWorldDirection(new Vector3())
  let out=0,home=0,turn=0
  actor.emote('walk')
  for(let i=0;i<Math.ceil(fps*clips.Walk);i++){
    frames(1)
    const here=pose('Base'),now=feet.map(pose),facing=base.getWorldDirection(new Vector3())
    const shifts=now.map((v,j)=>v.clone().sub(rest[j]))
    const angle=Math.atan2(facing.x*heading.z-facing.z*heading.x,facing.dot(heading))
    assert.ok(Math.abs(angle)<.09,'abrupt rotation')
    turn+=angle
    // At either end a weight shift can move the pelvis a few centimetres.
    // Check forward travel only between the two planted turn centres.
    if(here.z>.04&&here.z<.56){
      const dz=here.z-prev.z
      assert.ok(dz*facing.z>0,'walking backwards')
      if(dz>0)out+=dz
      else home-=dz
    }
    assert.ok(shifts.some(d=>Math.abs(d.y)<.01),'both ankles lifted')
    assert.ok(shifts.every(d=>d.y>-.002),'ankle below stance')
    assert.ok(now.some((p,j)=>p.distanceTo(planted[j])<.001),'sliding support foot')
    assert.ok(now[0].distanceTo(now[1])>.47,'boots crossing')
    for(const j of [0,1])if(shifts[j].y>.05)stride[j]=Math.max(stride[j],shifts[j].z)
    assert.equal(actor.plot,0)
    prev=here;planted=now;heading=facing
  }
  frames(25)
  assert.ok(out>.49&&home>.49)
  assert.ok(Math.abs(turn-2*Math.PI)<.001)
  assert.ok(base.getWorldDirection(new Vector3()).z>.999)
  assert.ok(stride.every(s=>s>.20))
  assert.equal(actor.gesture,'')
  assert.ok(pose('Base').distanceTo(origin)<.06)
  for(const i of [0,1])assert.ok(pose(feet[i]).distanceTo(rest[i])<.06)
})

test('A real assignment takes over the demonstration continuously and can be cancelled',async t=>{
  const {actor,frames,clips}=await setup(t)
  actor.emote('plan')
  frames(6)
  assert.ok(actor.plot>0&&actor.plot<1)
  frames(41)
  actor.set('work')
  for(let i=0;i<fps*(clips.Work+clips.Plan);i++){
    frames(1)
    assert.ok(actor.plot>.999)
  }
  actor.emote('plan')
  actor.emote('walk')
  assert.equal(actor.gesture,'')
  assert.equal(actor.state,'work')
  actor.set('idle')
  frames(7)
  assert.ok(actor.plot>0&&actor.plot<1)
  frames(20)
  assert.equal(actor.plot,0)
  actor.emote('plan')
  frames(55)
  actor.set('idle')
  frames(24)
  assert.equal(actor.gesture,'')
  assert.equal(actor.plot,0)
})

test('Wave interrupts Work, raises a wrist, winks then smiles and restores Work',async t=>{
  const {actor,frames,hand,clips,emotion}=await setup(t)
  const rest=Math.max(hand('L').y,hand('R').y)
  actor.set('work')
  frames(46)
  actor.emote('wave')
  const duration=Math.ceil(fps*clips.Wave)
  let high=rest
  for(let i=0;i<duration;i++){
    frames(1)
    high=Math.max(high,hand('L').y,hand('R').y)
    if(i===Math.floor(duration*.25))assert.ok(emotion('Wink')>.8)
    if(i===Math.floor(duration*.66)){
      assert.ok(emotion('Smile')>.9)
      assert.equal(actor.plot,0)
    }
  }
  frames(28)
  assert.ok(high-rest>.25)
  assert.equal(actor.gesture,'')
  assert.equal(actor.state,'work')
  assert.equal(actor.plot,1)
})

test('Rapid interruptions resolve to the latest assignment and manual expression is independent',async t=>{
  const {actor,frames,emotion}=await setup(t)
  actor.emote('walk')
  frames(5)
  actor.emote('wave')
  frames(14)
  actor.emote('yes')
  frames(31)
  assert.equal(actor.gesture,'yes')
  assert.ok(emotion('Smile')>.8)
  actor.emote('no')
  frames(29)
  assert.ok(emotion('Focus')>.5&&emotion('Blink')>.2)
  actor.set('work')
  frames(94)
  assert.equal(actor.gesture,'')
  assert.equal(actor.state,'work')
  actor.expression('Smile')
  frames(38)
  assert.ok(emotion('Smile')>.95)
  assert.equal(actor.plot,1)
  actor.expression(null)
  frames(44)
  assert.ok(emotion('Focus')>.7)
  actor.set('idle')
  frames(26)
  assert.equal(actor.state,'idle')
  let blink=0
  for(let i=0;i<fps*5;i++){frames(1);blink=Math.max(blink,emotion('Blink'))}
  assert.ok(blink>.68)
})
