import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {medusa} from './medusa.js'

function projector(){
  const scene=new T.Scene()
  const glow=(parent,x,y,z)=>{
    const sprite=new T.Sprite()
    sprite.position.set(x,y,z)
    parent.add(sprite)
    return sprite
  }
  const {sync,tick,hood,hit}=medusa({scene,glow,rt:{height:540}})
  let time=0
  function view(focus=false,frames=90){
    for(let i=0;i<frames;i++)tick(time+=1/60,focus,1/60)
    scene.updateMatrixWorld()
    // As in the room's picker, hidden ancestors also suppress ray hits.
    const visible=new Set()
    scene.traverseVisible(n=>visible.add(n))
    const drawn=[...visible].filter(n=>n.material?.visible)
    return {visible,drawn}
  }
  function quiet(frame){
    const {visible,drawn}=frame
    assert(!visible.has(hood),'standby still exposes the task hologram')
    assert(!drawn.some(n=>n.isMesh||n.isLine),'solid or wire projection in standby')
    const dust=drawn.find(n=>n.isPoints&&n.geometry.getAttribute('position').count)
    assert(dust,'missing standby particles')
    // Aim at the actual particle field, not at the proxy being tested.
    const target=new T.Box3().setFromObject(dust).getCenter(new T.Vector3())
    const origin=target.clone().add(new T.Vector3(0,3,6))
    const ray=new T.Raycaster(origin,target.sub(origin).normalize())
    const first=ray.intersectObjects([hit,hood]).find(r=>visible.has(r.object))
    assert(first?.object===hit,'idle particles cannot open the projector')
  }
  function projecting(frame,focused=false){
    assert(!frame.visible.has(hit),'idle proxy still intercepts task picks')
    assert.equal(frame.drawn.includes(hood),!focused,'unexpected hood visibility')
    assert.equal(frame.drawn.some(n=>n.isLine),!focused,'unexpected fibre visibility')
  }
  return {sync,view,quiet,projecting}
}

test('first draw and restored idle use particles with a pickable invisible volume',()=>{
  const {sync,view,quiet}=projector()
  quiet(view(false,1))
  sync({status:'idle',children:[],published:{title:'旧灯谱'}})
  quiet(view())
  quiet(view(true))
  quiet(view())
})

test('authorization, work and review clear the projection for a close-up and restore it on exit',()=>{
  const {sync,view,projecting}=projector()
  for(const status of ['permission','planning','working','merging','review']){
    const children=status==='working'?[{role:'Relay',status:'running'}]:[]
    sync({status,children})
    projecting(view())
    projecting(view(true),true)
    projecting(view())
  }
})

test('completion, cancellation and failure release the hologram even with retained job history',()=>{
  const {sync,view,quiet,projecting}=projector()
  for(const status of ['approved','cancelled','failed']){
    const children=[{role:'Relay',status:'done'}]
    sync({status:status==='approved'?'review':'working',children})
    projecting(view())
    sync({status,children,published:{title:'已播放'}})
    quiet(view(false,1))
    quiet(view(true))
    quiet(view())
  }
})
