import {test} from 'node:test'
import assert from 'node:assert/strict'
import {forecast,readWeather,climates,interval} from './climate.js'
import {channels} from './switchboard.js'

test('window preferences tolerate missing storage and reject unknown presets',()=>{
  for(const raw of ['{','null','{"id":"radar","auto":true}',undefined]){
    assert.deepEqual(readWeather(raw?{getItem:()=>raw}:undefined),{id:'rain',auto:false})
  }
  assert.deepEqual(readWeather({getItem:()=>'{"id":"snow","auto":true}'}),{id:'snow',auto:true})
})
test('turning mid-fade continues from current light and returns to manual',()=>{
  let mix,selection
  const sky=forecast({id:'snow',auto:true},weights=>mix=[...weights],(c,a)=>selection=[c.id,a])
  sky.tick(interval-.01)
  assert.deepEqual(selection,['snow',true])
  sky.tick(.02)
  assert.deepEqual(selection,['rain',true])
  sky.tick(6)
  assert(Math.abs(mix[0]-.5)<.004)
  const before=mix
  sky.select(1);sky.tick(0)
  assert.deepEqual(before,mix)
  assert.deepEqual(selection,['mist',false])
  sky.tick(.42)
  assert.equal(mix.filter(x=>x>0).length,3)
  assert(Math.abs(mix.reduce((a,b)=>a+b)-1)<1e-8)
  sky.tick(interval*2)
  assert.equal(mix[1],1)
  assert(!sky.moving)
  sky.select(-1);sky.select(-1);sky.tick(2)
  assert.equal(mix[climates.length-1],1)
})
test('channels follow seat id, wait, return, restore and stop without replaying reports',()=>{
  const b=channels(),job={kind:'code',status:'working',id:10,turn:1,children:[]}
  const directions=()=>b.rows.map(r=>r.direction)
  const off=[0,0,0,0,0,0]
  b.update(job);assert.deepEqual(directions(),off)
  job.children=b.rows.map(({id})=>({id:'job-'+id,role:id,status:'running'}))
  b.update(job);assert.deepEqual(directions(),[1,1,1,1,1,1])
  job.status='approval'
  job.calls=[{status:'pending',parent:job.children[1].id}]
  job.children[0].status='done';job.children[5].status='failed'
  b.update(job);assert.deepEqual(directions(),[-1,0,1,1,1,-1])
  b.update(job,true);assert.deepEqual(directions(),[0,0,1,1,1,0])
  assert(b.rows[2].age>=1.6)
  job.status='stopping'
  b.update(job);assert.deepEqual(directions(),off)
  job.status='cancelled';b.update(job);assert.deepEqual(directions(),off)
})
