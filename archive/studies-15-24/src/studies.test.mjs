import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Box3,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {studies} from './studies.js'

const loader=new GLTFLoader()
const floor=-.018 // The atlas raises each study 18 mm above the plinth.
function pose(scene){
  const values=[]
  scene.traverseVisible(o=>{
    if(o.isMesh)values.push(o.id,...o.matrixWorld.elements,o.material.emissiveIntensity??0)
    if(o.isLight)values.push(o.id,...o.matrixWorld.elements,o.intensity)
  })
  return values
}

function equalPose(a,b){
  return a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-7)
}

// Reject a detached inner tripod rod even if it still looks aligned head-on.
function checkTripod(root){
  const legs=Array.from({length:3},(_,i)=>[root.getObjectByName('Stalk'+i),root.getObjectByName('Sleeve'+i)])
  const axis=new Vector3(),sleeve=new Vector3(),delta=new Vector3()
  return ()=>{
    for(const [lower,upper] of legs){
      axis.setFromMatrixColumn(lower.matrixWorld,1).normalize()
      sleeve.setFromMatrixColumn(upper.matrixWorld,1).normalize()
      delta.subVectors(upper.position,lower.position)
      assert.ok(delta.length()<1.12&&axis.distanceTo(sleeve)<1e-6&&axis.distanceTo(delta.normalize())<1e-6,'Iris tripod joint')
    }
  }
}

test('The inspection bench has ten independently selectable studies',()=>{
  assert.equal(studies.length,10)
  assert.equal(new Set(studies.map(s=>s.id)).size,10)
  assert.equal(new Set(studies.map(s=>s.name)).size,10)
})

for(const {id,clips,rig,scale=1} of studies){
  test(id+' has five moving, looping and rewindable performances',async()=>{
    const file=readFileSync(new URL('./assets/'+id+'.glb',import.meta.url))
    const {scene}=await loader.parseAsync(Uint8Array.from(file).buffer,'')
    const play=rig(scene),contacts=id==='Iris'?checkTripod(scene):null
    assert.equal(clips.length,5)
    assert.equal(new Set(clips.map(([key])=>key)).size,5)
    assert.equal(clips[0][0],'demo')
    assert.equal(clips[0][2],9)
    const bounds=new Box3(),p=new Vector3()
    for(const [key,,seconds] of clips){
      const frames=seconds*30,marker=Math.round(frames*.37)
      const seek=i=>{play(key,i/frames);scene.updateMatrixWorld(true)}
      const label=id+' '+key
      seek(0)
      const start=pose(scene)
      let moved=false,middle,lowest=0,culprit
      for(let frame=0;frame<=frames;frame++){
        seek(frame)
        contacts?.()
        if(frame===marker)middle=pose(scene)
        if(!moved&&frame%6===0)moved=!equalPose(start,pose(scene))
        scene.traverseVisible(o=>{
          if(!o.matrixWorld.elements.every(Number.isFinite))assert.fail(label+' invalid transform '+o.name+' at '+frame)
          if(!o.isMesh)return
          const geometry=o.geometry
          if(!geometry.boundingBox)geometry.computeBoundingBox()
          // A rotated bounding box can cross the floor even when the boot
          // itself clears it. Resolve only candidates against actual vertices.
          if(bounds.copy(geometry.boundingBox).applyMatrix4(o.matrixWorld).min.y*scale>=floor)return
          const vertices=geometry.attributes.position
          for(let j=0;j<vertices.count;j++){
            const y=p.fromBufferAttribute(vertices,j).applyMatrix4(o.matrixWorld).y*scale
            if(y<lowest){lowest=y;culprit=o.name+' at '+frame}
          }
        })
      }
      assert.ok(lowest>=floor-.001,label+' below plinth '+lowest+' '+culprit)
      assert.ok(moved,label+' did not move')
      assert.ok(equalPose(start,pose(scene)),label+' did not loop')
      seek(marker)
      assert.ok(equalPose(middle,pose(scene)),label+' differed after rewind')
    }
  })
}
