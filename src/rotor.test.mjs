import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Box3,Matrix4,Vector3} from 'three'
import {ConvexHull} from 'three/addons/math/ConvexHull.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {rotor,rotorClips} from './rotor.js'

async function fixture(){
  const bytes=readFileSync(new URL('assets/Rotor.glb',import.meta.url))
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')
  const play=rotor(scene)
  return {
    node:key=>scene.getObjectByName('Rotor'+key),
    seek(key,frame,seconds){
      play(key,frame/(30*seconds),seconds)
      scene.updateMatrixWorld()
    }
  }
}

function vertices(root,frame,visit){
  const inverse=frame.matrixWorld.clone().invert(),matrix=new Matrix4(),point=new Vector3()
  root.traverse(mesh=>{
    if(!mesh.isMesh)return
    matrix.multiplyMatrices(inverse,mesh.matrixWorld)
    const p=mesh.geometry.attributes.position
    for(let i=0;i<p.count;i++)visit(point.fromBufferAttribute(p,i).applyMatrix4(matrix))
  })
}

test('Rotor loops return to the same pose and expression',async()=>{
  const {node,seek}=await fixture()
  const {gaze,lid,joy}=node('Visor').material.uniforms
  for(const [key,,seconds] of rotorClips){
    function snapshot(frame){
      seek(key,frame,seconds)
      const values=[...gaze.value,lid.value,joy.value]
      node('Body').traverseVisible(o=>values.push(...o.matrixWorld.elements))
      assert.equal(node('Bolt').visible,false)
      return values
    }
    const start=snapshot(0),end=snapshot(30*seconds)
    assert.ok(end.every((v,i)=>Math.abs(v-start[i])<1e-8),key+' loop discontinuity')
  }
})

test('Rotor sweeps each gripper around its boot, including on recovery',async()=>{
  const {node,seek}=await fixture()
  const legs=['L','R'].map(side=>{
    // A box would also block the free space around the round toes.
    const boot=node('Boot'+side),points=[]
    vertices(boot,boot,p=>points.push(p.clone()))
    return {boot,grip:node('Grip'+side),hull:new ConvexHull().setFromPoints(points)}
  })
  for(const [key,,seconds] of rotorClips){
    for(let i=0;i<=30*seconds;i++){
      seek(key,i,seconds)
      for(const {boot,grip,hull} of legs){
        vertices(grip,boot,p=>{
          if(hull.containsPoint(p))assert.fail(`${key} frame ${i} hit ${boot.name}`)
        })
      }
    }
  }
})

test('Rotor holds the bolt between both pads and releases it into free flight',async()=>{
  const {node,seek}=await fixture()
  const bolt=node('Bolt'),grip=node('GripL')
  const jaws=[node('JawLA'),node('JawLB')]
  const pads=jaws.map(j=>j.children.find(m=>m.material.name==='Bakelite'))
  for(const [key,,seconds] of rotorClips.filter(([id])=>id==='demo'||id==='catch')){
    const path=[]
    let held=0
    // The outgoing thread previously clipped the lower jaw between frames.
    for(let i=0;i<=30*seconds;i+=.25){
      seek(key,i,seconds)
      if(!bolt.visible)continue
      const label=key+' frame '+i
      if(Number.isInteger(i))path.push(bolt.position.clone())
      // The unthreaded shank is 92 mm across, along local X in Rotor.glb.
      vertices(grip,bolt,({x,y,z})=>{
        if(x>-.162&&x<.134&&Math.hypot(y,z)<.0459)assert.fail(label+' pierced shank')
      })
      if(jaws.some(j=>Math.abs(j.rotation.x)>1e-6))continue
      held++
      for(const [j,pad] of pads.entries()){
        const bounds=new Box3()
        vertices(pad,bolt,p=>bounds.expandByPoint(p))
        const inner=j===0?bounds.min.y:-bounds.max.y
        assert.ok(Math.abs(inner-.046)<1e-5&&bounds.min.z<0&&bounds.max.z>0,label+' pad contact')
      }
    }
    assert.ok(held>=90,key+' never held the bolt for 0.75 seconds')
    const flight=path.slice(-9)
    assert.ok(flight.at(-1).x-flight[0].x>.4,key+' did not throw the bolt')
    for(let i=2;i<flight.length;i++){
      const second=flight[i].clone().addScaledVector(flight[i-1],-2).add(flight[i-2])
      assert.ok(second.y<0&&Math.hypot(second.x,second.z)<1e-6,key+' non-ballistic flight')
    }
  }
})
