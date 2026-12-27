import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Box3,Matrix4} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {pearl} from './pearl.js'

test('Pearl stays still through a complete signal cycle, with air confined to the tank',async()=>{
  const bytes=readFileSync(new URL('assets/Pearl.glb',import.meta.url))
  const {scene,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')
  assert.equal(animations.length,0)
  const body=scene.getObjectByName('PearlBody')
  const limits=new Box3().setFromObject(body)
  assert(limits.min.y>.65&&limits.max.y<3.785)
  const cable=scene.getObjectByName('PearlCrown').children.find(o=>o.material.name==='Glaze')
  const path=cable.geometry.attributes.uv
  const u=Array.from({length:path.count},(_,i)=>path.getX(i))
  assert.equal(Math.min(...u),0)
  assert.equal(Math.max(...u),1)
  const tick=pearl(scene)
  const air=scene.children.find(o=>o.isInstancedMesh)
  const matrix=new Matrix4()
  const fixed=[]
  for(const part of ['Body','Features','Hair','Ports','Heart','Spine','Crown']){
    scene.getObjectByName('Pearl'+part).traverse(o=>{
      if(o.isMesh)fixed.push([o,o.matrixWorld.clone(),o.geometry.attributes.position.version])
    })
  }
  tick(0)
  const initial=air.instanceMatrix.array.slice()
  for(let frame=1;frame<=240;frame++){
    tick(frame/240)
    scene.updateMatrixWorld()
    for(const [o,pose,version] of fixed){
      assert(o.matrixWorld.equals(pose),o.name)
      assert.equal(o.geometry.attributes.position.version,version,o.name)
    }
    for(let i=0;i<air.count;i++){
      air.getMatrixAt(i,matrix)
      const a=matrix.elements
      assert(Math.hypot(a[12],a[14])+a[0]<1.093)
      assert(a[13]-a[5]>.62&&a[13]+a[5]<3.785)
    }
    if(frame===15)assert(air.instanceMatrix.array[13]>initial[13])
  }
  assert(air.instanceMatrix.array.every((v,i)=>Math.abs(v-initial[i])<1e-5))
})
