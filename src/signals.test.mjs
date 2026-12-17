import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Box3,Scene,Vector3,Raycaster} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {changes,currentChild,instrumentsState,seatState} from './signals.js'
import {line} from './freight.js'
import {cartridge} from './freight-cases.js'
import {down,up,L,R,Z,bench} from './engine/transport.js'
import {extensions} from './staff.js'
import {quietRoom} from './sound.js'

const job=(seq,calls=[],status='working',children=[])=>({
  kind:'code',source:'fixture',id:'test',turn:1,seq,calls,children,status
})
const call=(id,kind,status='done',actor='Mica')=>({id,kind,status,actor})
const tick=(belt,n)=>{
  let speed
  for(let i=0;i<n;i++)speed=belt.tick(1/60)
  return speed
}

test('A reused station follows its latest assignment. Approval holds only its owner',()=>{
  const children=[
    {id:'old',role:'Kite',status:'done'},
    {id:'new',role:'Kite',status:'running'},
    {id:'search',role:'Wisp',status:'running'},
    {id:'overflow',role:null,status:'running'}
  ]
  const s=job(1,[call('edit','Edit','pending','Kite')],'approval',children)
  assert.equal(currentChild(s,'Kite').id,'new')
  assert.equal(currentChild(s,null),undefined)
  assert.equal(seatState(s,'Kite'),'waiting')
  assert.equal(seatState(s,'Wisp'),'running')
  assert.equal(seatState(s,'Relay'),undefined)
  const belt=line()
  belt.update(s)
  assert.equal(belt.held,false)
  belt.update({...s,seq:2,children:children.slice(0,2)})
  assert.equal(belt.held,true)
  const panels=instrumentsState()
  panels.update(s)
  assert.equal(panels.tick(30).Relay.call.status,'pending')
  assert.equal(panels.tick(30).Relay.power,0)
  assert.equal(s.calls[0].status,'pending')
  assert.equal(s.children.length,4)
  const previous={...s,calls:[{...s.calls[0],parent:'old'}]}
  assert.equal(seatState(previous,'Kite'),'running')
  assert.equal(seatState({...s,status:'working'},'Kite'),'running')
  assert.equal(seatState({...s,status:'question'},'Kite'),'waiting')
})

test('Direct measurements can fail instantly. Reconnect, duplicate and stale states never replay the fault',()=>{
  const panels=instrumentsState(),failed=job(5,[call('t','Test','failed')])
  assert.equal(panels.update(failed).cue,'fault')
  assert.equal(panels.tick(.1).Skiff.call.status,'failed')
  assert.ok(panels.tick(.1).Skiff.power>0)
  assert.equal(panels.update(failed),undefined)
  assert.equal(panels.update(job(2,[call('t','Test')])),undefined)
  assert.equal(panels.tick(4).Skiff.call,null)
  assert.equal(panels.update(failed,true).cue,undefined)
  assert.equal(panels.tick(.1).Skiff.power,0)
  assert.equal(panels.update(job(6,[...failed.calls,call('again','Test')])).cue,'verify')
  assert.equal(panels.tick(.016).Skiff.call.status,'done')
  panels.update(job(7,[],'cancelled'))
  assert.equal(panels.tick(.016).Skiff.call,null)
})

test('No power from a prompt or refusal. Restored pending tools can still start exactly once',()=>{
  const belt=line()
  const first=[call('q','AskUserQuestion'),call('blocked','Bash','denied'),call('e','Edit','requested')]
  belt.update(job(1,first))
  assert.equal(tick(belt,120),0)
  belt.update(job(2,[call('e','Edit','pending')],'approval'),true)
  assert.equal(tick(belt,120),0)
  belt.update(job(3,[call('e','Edit','running')]))
  assert.ok(tick(belt,60)>0)
  belt.update(job(4,[call('e','Edit')]))
  assert.equal(belt.waiting,0)
  assert.equal(belt.cars.length,1)
  belt.update(job(4,[call('e','Edit')]),true)
  assert.equal(tick(belt,60),0)
  belt.update(job(5,[call('e','Edit')]))
  assert.equal(tick(belt,60),0)
  belt.update(job(6,[call('t','Test','failed')]))
  assert.ok(tick(belt,30)>0)
  assert.equal(belt.cars[0].kind,'Test')
})

test('Loaded line brakes without creep, resumes approved work, then parks on abort',()=>{
  const belt=line()
  const calls=['Glob','Read','Agent','Test','Grep'].map((k,i)=>call('c'+i,k))
  belt.update(job(1,calls))
  assert.ok(tick(belt,123)>.9)
  const before=belt.distance
  belt.update(job(2,[...calls,call('new','Edit','pending')],'approval'))
  assert.ok(tick(belt,1)>.8)
  assert.equal(tick(belt,26),0)
  const stopped=belt.distance
  assert.ok(stopped>before&&stopped-before<.23)
  assert.equal(tick(belt,120),0)
  assert.equal(belt.distance,stopped)
  belt.update(job(3,[...calls,call('new','Edit','running')]))
  assert.ok(tick(belt,100)>.85)
  for(const [seq,status] of [[4,'stopping'],[5,'cancelled']]){
    belt.update(job(seq,calls,status))
    assert.equal(belt.waiting,0)
    assert.equal(tick(belt,26),0)
    assert.ok(belt.cars.length>0)
  }
  belt.update(job(6,[],'idle'))
  assert.equal(belt.cars.length,0)
  assert.ok(belt.distance>stopped)
})

test('Bursts use at most four waiting trays, preserve demand and never change a moving load',()=>{
  const kinds=['Read','Write','Edit','Grep','Glob','Test','Agent']
  for(let seed=1;seed<=24;seed++){
    const belt=line(),calls=[],seen=new Map()
    let rng=seed
    const pick=n=>Math.floor(n*((rng=(1664525*rng+1013904223)>>>0)/4294967296))
    let speed=0
    for(let i=0;i<1200;i++){
      if(i<120){
        const n=Math.min(256-calls.length,1+pick(5))
        for(let j=0;j<n;j++)calls.push(call('b'+calls.length,kinds[pick(kinds.length)]))
        belt.update(job(i,calls))
        assert.ok(belt.waiting<=4)
      }
      const next=belt.tick(1/60)
      assert.ok(Math.abs(next-speed)<.07)
      speed=next
      let prev=-Infinity
      for(const car of belt.cars){
        assert.ok(car.x-prev>.72)
        prev=car.x
        if(!seen.has(car.id))seen.set(car.id,{kind:car.kind,count:car.count})
        const record=seen.get(car.id)
        assert.equal(record.kind,car.kind)
        assert.equal(record.count,car.count)
      }
    }
    assert.equal(speed,0)
    assert.equal(belt.cars.length,0)
    assert.equal(belt.waiting,0)
    assert.equal([...seen.values()].reduce((sum,c)=>sum+c.count,0),calls.length)
    assert.ok([...seen.values()].some(c=>c.kind==='Batch'))
  }
})

test('Load aggregation never reorders Read / Edit / Read',()=>{
  const belt=line(),calls=['Read','Edit','Read','Read'].map((k,i)=>call('c'+i,k))
  belt.update(job(1,calls))
  tick(belt,237)
  assert.deepEqual(belt.cars.map(c=>[c.kind,c.count]),[['Read',1],['Edit',1],['Read',2]])
  const repeated=line()
  repeated.update(job(1,Array.from({length:128},(_,i)=>call('read'+i,'Read'))))
  assert.ok(tick(repeated,96)>.98) // Compressed queue still represents the full demand.
  assert.equal(repeated.waiting,1)
  assert.equal(repeated.cars.length,1)
})

test('Test and mixed-load cases fit the physical scanner and lift',()=>{
  for(const kind of ['Test','Batch']){
    const body=cartridge(kind),bounds=new Box3().setFromObject(body,true)
    assert.equal(body.name,kind.toUpperCase())
    assert.ok(bounds.min.y>=0&&down+bounds.max.y<.545)
    assert.ok(bounds.min.x>-.36&&bounds.max.x<.36)
    assert.ok(bounds.min.z>-.299&&bounds.max.z<.299)
  }
})

test('Kiln rests on the deck and clears the whole carrier lane, even when acknowledging a result',async()=>{
  const scene=new Scene(),resources={}
  for(const name of ['Belt','Bays','Kiln','Nib','Octo','Morph','Gallery']){
    const bytes=readFileSync(new URL('./assets/'+name+'.glb',import.meta.url))
    resources[name]=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')
  }
  const belt=resources.Belt.scene
  belt.position.set(bench.x,0,bench.z);belt.scale.setScalar(bench.scale)
  scene.add(belt,resources.Bays.scene,resources.Gallery.scene)
  const dummy=()=>({position:new Vector3(),scale:new Vector3(),material:{}})
  const obj=name=>scene.getObjectByName(name)
  const crew=extensions({scene,resources,obj,shadow:dummy,glow:dummy})
  const base=resources.Kiln.scene.parent
  scene.updateMatrixWorld(true)
  const flange=new Box3().setFromObject(obj('KilnBase'),true)
  const frame=new Box3().setFromObject(obj('BeltFrame'),true)
  assert.ok(frame.min.x-flange.max.x>.02)
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16,centre=base.position
    const ray=new Raycaster(new Vector3(centre.x+.7*Math.cos(a),1,centre.z+.7*Math.sin(a)),new Vector3(0,-1,0))
    const hit=ray.intersectObject(obj('Deck'),true)[0]
    assert.ok(Math.abs(hit.point.y-flange.min.y)<.01)
  }
  const point=(x,y,z)=>new Vector3(x,y,z).multiplyScalar(bench.scale).add(belt.position)
  const lane=new Box3(point(L-.36,down,Z-.299),point(R+.36,up+.401,Z+.299)).expandByScalar(.018)
  const box=new Box3(),s={t:0,carriers:3,freight:1}
  crew.update(job(1))
  for(let i=0;i<570;i++){
    s.t=i/60+4.57
    if(i===57||i===339)crew.emote('Forge',i===57?'yes':'no')
    if(i===462)s.freight=0
    crew.tick(s,1/60)
    if(i<45)continue // Lift starts over five seconds before the first arrival.
    base.updateMatrixWorld(true)
    base.traverse(mesh=>{
      if(!mesh.isMesh)return
      if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox()
      box.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld)
      if(box.intersectsBox(lane))assert.ok(!box.setFromObject(mesh,true).intersectsBox(lane),mesh.name+' frame '+i)
    })
  }
  const lamp=obj('KilnCab_5').material
  assert.ok(lamp.emissiveIntensity<.1) // Unassigned operator on a loaded line.
  const live={role:'Forge',id:'mount',status:'running'}
  crew.update(job(2,[],'working',[live]))
  crew.tick(s,1/60)
  assert.ok(lamp.emissiveIntensity>1)
  crew.update(job(3,[],'working',[{...live,status:'failed'}]))
  crew.tick(s,1/60)
  assert.ok(lamp.emissive.r>lamp.emissive.g*4)
  crew.update(job(4,[],'working',[{...live,status:'failed'}]),true)
  crew.tick(s,1/60)
  assert.ok(lamp.emissiveIntensity<.1)
})

test('Dispatch, reply and fault have separate cues. Audio is bounded and approval preempts guides',t=>{
  const diff=changes()
  assert.equal(diff(job(1,[call('a','Agent','running')])).cue,'send')
  assert.equal(diff(job(2,[call('a','Agent')],'working',[{id:'a',status:'done'}])).cue,'report')
  const notes=[],duck=[]
  const node=()=>({connect:n=>n,disconnect(){},start(){},stop(){}})
  let engine
  const previous=globalThis.AudioContext
  t.after(()=>{if(previous)globalThis.AudioContext=previous;else delete globalThis.AudioContext})
  globalThis.AudioContext=class {
    constructor(){engine=this;this.currentTime=0;this.sampleRate=1000}
    createBuffer(){return {getChannelData:()=>new Float32Array(6000)}}
    createBufferSource(){return node()}
    createBiquadFilter(){return {...node(),frequency:{setTargetAtTime(){}},Q:{}}}
    createGain(){return {...node(),gain:{
      setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},
      setTargetAtTime(v){duck.push(v)},cancelScheduledValues(){}
    }}}
    createOscillator(){return {...node(),frequency:{setValueAtTime(f){notes.push(f)},exponentialRampToValueAtTime(){}}}}
  }
  const sound=quietRoom()
  sound.unlock()
  sound.weather(620,0)
  assert(duck.at(-1)>0)
  sound.event('guide')
  engine.currentTime=.03
  sound.event('ask')
  assert.deepEqual(notes,[493,736,392,587])
  assert.deepEqual(duck.slice(-2),[.05,1])
  engine.currentTime=.94
  sound.event('guide')
  assert.equal(notes.length,4)
  engine.currentTime=1.14
  for(let seq=1;seq<=100;seq++)sound.update(job(seq,[call('r'+seq,'Read')]))
  assert.equal(notes.length,6)
  engine.currentTime=1.15
  sound.update(job(101,[call('urgent','Test','failed')]))
  sound.update(job(102,[call('second','Test','failed')]))
  assert.equal(notes.length,8)
  engine.currentTime=2
  sound.pause(true)
  sound.update(job(103,[call('silent','Edit')]))
  sound.pause(false)
  sound.update(job(104,[call('silent','Edit')]),true)
  assert.equal(notes.length,8)
})
