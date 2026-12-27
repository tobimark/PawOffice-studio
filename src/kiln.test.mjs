import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Box3,Matrix4,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {kiln} from './kiln.js'
import {acts,travel} from './rounds.js'

async function fixture(){
  const bytes=readFileSync(new URL('./assets/Kiln.glb',import.meta.url))
  const gltf=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')
  return {rig:kiln(gltf),node:key=>gltf.scene.getObjectByName('Kiln'+key),scene:gltf.scene}
}

// Measure the exported surfaces in the joint's frame. World-space boxes
// overlap when the whole gripper rolls, even with its fingers wide open.
function bounds(root,frame){
  const box=new Box3(),v=new Vector3(),matrix=new Matrix4()
  const inverse=frame.matrixWorld.clone().invert()
  root.traverse(mesh=>{
    if(!mesh.isMesh)return
    matrix.multiplyMatrices(inverse,mesh.matrixWorld)
    const p=mesh.geometry.attributes.position
    for(let i=0;i<p.count;i++)box.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(matrix))
  })
  return box
}

test('Kiln grips without either pad passing through the other under full load',async()=>{
  const {rig,node,scene}=await fixture()
  const pad=key=>node(key).children.find(m=>m.material.name==='Bakelite')
  const a=pad('JawA'),b=pad('JawB'),wrist=node('Wrist')
  rig.set('work')
  rig.load(1)
  let closest=Infinity,widest=0
  for(let i=0;i<600;i++){
    rig.tick(1/60,i/60)
    scene.updateMatrixWorld()
    const gap=bounds(b,wrist).min.x-bounds(a,wrist).max.x
    closest=Math.min(closest,gap)
    widest=Math.max(widest,gap)
  }
  assert.ok(closest>.004&&closest<.02&&widest>.12,`pad gap ${closest} to ${widest}`)
})

test('Kiln shoulder, piston and wrist stay seated throughout the atlas and under load',async()=>{
  const {rig,node,scene}=await fixture()
  const arm=node('Arm'),elbow=node('Elbow'),wrist=node('Wrist'),ram=node('Ram')
  const shaft=node('Piston'),pitch=node('Pitch')
  assert.ok(shaft.parent===elbow&&pitch.parent===shaft&&wrist.parent===pitch)
  assert.ok(Math.hypot(arm.position.y-.356,arm.position.z+.024)<1e-6,'shoulder centre')
  const steel=shaft.children.find(m=>m.material?.name==='Gunmetal')
  const axis=new Vector3(1,0,0),point=new Vector3()
  // Any part of the fork inboard of the fixed gearbox face must swing
  // outside its rim. Rotation about X preserves this radial clearance.
  for(const mesh of arm.children.filter(m=>m.isMesh)){
    const p=mesh.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrix)
      if(arm.position.x+point.x<.661)assert.ok(Math.hypot(point.y,point.z)>.177,'gearbox rim')
    }
  }
  let stroke=0
  for(const key of ['idle',...acts.Forge,'work','path-lathe']){
    rig.rewind()
    rig.set(key==='work'?'work':'idle')
    rig.load(key==='work'?1:0)
    rig.aim(null)
    for(let i=1;i<=36;i++)rig.tick(1/30,i/30)
    if(acts.Forge.includes(key))rig.emote(key)
    for(let i=0;i<=180;i++){
      if(key==='path-lathe')rig.aim(travel('lathe',Math.min(i/139,1)).turn)
      rig.tick(i?1/30:0,(36+i)/30)
      scene.updateMatrixWorld()
      const label=key+' frame '+i
      assert.ok(point.copy(axis).applyQuaternion(arm.quaternion).distanceTo(axis)<1e-6,label+' axle')
      // A steel piston must slide along the cylinder axis. Even at full
      // stroke the back of the rod must remain inside the .4335 m gland.
      const rod=bounds(steel,elbow)
      stroke=Math.max(stroke,rod.min.z)
      assert.ok(rod.min.z>.11&&rod.min.z<.414,label+' insertion')
      assert.ok(Math.hypot(rod.min.x+rod.max.x,rod.min.y+rod.max.y)<1e-6,label+' rod centre')
      assert.ok(pitch.position.length()<1e-6&&Math.hypot(wrist.position.x,wrist.position.y)<1e-6,label+' wrist pin')
      assert.ok(Math.abs(arm.rotation.x+elbow.rotation.x+pitch.rotation.x+.121)<1e-6,label+' pitch')
      const head=bounds(node('Cab'),ram),link=bounds(arm,ram)
      assert.ok(link.min.x-head.max.x>.01,label+' cab clearance')
    }
  }
  assert.ok(stroke>.37,'never reached full extension')
})
