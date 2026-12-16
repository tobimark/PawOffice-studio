import {MathUtils} from 'three'
import {L,R,Z,gate,up,down,velocity} from './engine/transport.js'
import {cartridge,family} from './freight-cases.js'
import {turnKey,waitingOn} from './signals.js'

const {smoothstep,clamp}=MathUtils
// Track in conveyor coordinates, including the two vertical lifts. A full
// cartridge must clear the lift before the next one may rise into the slot.
const lift=.27,round=.115,run=R-L+round,pitch=1.255,span=run+2*lift
const slow=.45,fast=1.024
function travel(path){
  const u=clamp(path-lift,0,run)
  return u<round?u*u/(2*round):u>run-round?R-L-(run-u)**2/(2*round):u-round/2
}

export function line(){
  let batch=null,progress=0,speed=0,seq=-1,code=false,held=false,emergency=false
  const queue=[],cars=[],seen=new Set()
  function clear(rewind){
    cars.length=queue.length=0
    speed=0
    if(rewind)progress=0
    seen.clear()
  }
  function load(id,kind){
    // Keep individual sparse requests legible. At peak throughput two
    // repeated tools can still be seen; further work shares waiting trays.
    // Merge only at the tail: a later Read cannot overtake an earlier Edit.
    if(code&&queue.length>=2){
      const tail=queue.at(-1)
      if(tail.kind===kind){tail.count++;return}
      if(queue.length>=4){
        tail.kind='Batch';tail.count++
        return
      }
    }
    queue.push({id,kind,count:1})
  }
  function update(snapshot,restore=false){
    const key=turnKey(snapshot)
    if(!restore&&snapshot.seq!=null&&seq>=snapshot.seq)return
    seq=snapshot.seq??-1
    code=snapshot.kind==='code'
    emergency=code&&['stopping','failed','cancelled'].includes(snapshot.status)
    const reset=!emergency&&['cancelled','failed','idle','permission'].includes(snapshot.status)
    // Replacing a job clears its cargo, never winds the rollers backwards.
    if(restore||reset||batch!==key)clear(restore||!code)
    batch=key
    held=emergency||code&&['approval','question'].includes(snapshot.status)&&
      !snapshot.calls?.some(c=>c.status==='running'&&!['Agent','AskUserQuestion'].includes(c.kind))&&
      !snapshot.children?.some(c=>c.status==='running'&&!waitingOn(snapshot,c))
    // On abort the feeder shuts immediately. Leave the existing carriers
    // where the mechanical brake catches them, until a fresh turn or restore.
    if(emergency)queue.length=0
    for(const {id,kind,status} of snapshot.calls??[]){
      if(!id||seen.has(id))continue
      // Only dispatch or an observed result is evidence of activity. A
      // permission prompt, denial or follow-up cannot energize the belt.
      if(code&&(kind==='AskUserQuestion'||!['running','done'].includes(status)&&!(kind==='Test'&&status==='failed')))continue
      seen.add(id)
      if(!restore&&!reset&&!emergency)load(id,family(kind))
    }
    // Retain at least a full turn of IDs, even with windowed replay data.
    if(code)while(seen.size>Math.max(512,(snapshot.calls?.length??0)*2))seen.delete(seen.values().next().value)
  }
  function step(dt){
    if(!held&&queue.length&&(!cars.length||cars.at(-1).path>=pitch)){
      cars.push({...queue.shift(),path:0})
    }
    if(!cars.length||held&&!speed)return
    let n=0
    for(const item of queue)n+=item.count
    for(const car of cars)n+=car.count
    const low=code?.64:slow
    const demand=low+(fast-low)*smoothstep(n,1,5)
    // v² = 2 a d. A final batch can still request full speed. Give the
    // stopping curve enough authority even while it exceeds the idle pace.
    const coast=queue.length?Infinity:Math.sqrt(Math.max(0,1.6*(span-cars.at(-1).path)))
    const target=held?0:Math.min(demand,coast)
    speed+=clamp(target-speed,-dt*(held?2.45:coast<=Math.max(demand,speed)?1.05:.31),dt*.68)
    // Keep a finite finishing step to avoid a tail of sub-pixel motion.
    const ds=(held?speed:Math.max(.018,speed))*dt
    progress+=ds
    for(const item of cars){
      item.path+=ds
      item.x=R-travel(item.path)
      item.y=down+(up-down)*smoothstep(Math.min(item.path,span-item.path),0,lift)
    }
    if(cars[0]?.path>=span)cars.shift()
    if(!cars.length)speed=0
  }
  function tick(dt){
    for(let d=Math.min(dt,.25);d>0;d-=1/90)step(Math.min(d,1/90))
    return speed/fast
  }
  return {update,tick,cars,get distance(){return progress},get waiting(){return queue.length},
    get held(){return held},get emergency(){return emergency}}
}

export function freight(stage){
  const root=stage.resources.Belt.scene
  const node=name=>root.getObjectByName('Belt'+name)
  const flow=line()
  // Retire the sealed studio's four fixed GPU cassettes and their contact
  // shadows. Its mechanics, levers, scanner optics and lit switch stay intact.
  for(let i=0;i<4;i++)node('Wafer'+i).removeFromParent()
  const pads=root.children.filter(m=>m.isMesh&&m.scale.x===.806&&m.scale.y===.571)
  const icons=root.children.filter(m=>m.isInstancedMesh)
  const glows=root.children.filter(m=>m.isSprite)
  const curtain=root.children.find(m=>m.material?.uniforms?.amount&&m.material?.uniforms?.clock)?.material
  const beam=root.children.find(m=>m.geometry?.parameters?.width===.037&&m.geometry?.parameters?.height===.575)?.material
  const lights={}
  root.traverse(m=>{if(m.material?.name)lights[m.material.name]=m.material})
  const treads=node('Treads'),origin=treads.position.x,lever=node('Toggle')
  const wheels=Array.from({length:5},(_,i)=>node('Hub'+i))
  const decks=[node('Deck0'),node('Deck1')]
  const wings=decks.map((_,i)=>[node('Iris'+i+'0'),node('Iris'+i+'1')])
  const prototypes=new Map(['Read','Write','Edit','Bash','Grep','Glob','Agent','Test','Batch','Other'].map(kind=>[kind,cartridge(kind)]))
  const slots=Array.from({length:Math.ceil(span/pitch)},(_,i)=>{
    const pad=pads[i]||pads[0]?.clone()
    if(pad&&!pad.parent)root.add(pad)
    const displays=new Map()
    // All ten payloads share the same two materials. Prepare one real slot
    // for the scene's compileAsync pass. It stays empty until flow issues a
    // matching item, including while the first permission request is open.
    if(i===0){
      const read=prototypes.get('Read').clone()
      read.visible=false
      root.add(read)
      displays.set('Read',read)
    }
    return {pad,displays}
  })
  let kind=null
  function tick(dt,t,s){
    const speed=flow.tick(dt),cars=flow.cars,d=flow.distance
    treads.position.x=origin-d%.124
    wheels.forEach((v,i)=>{v.rotation.z=d/.055+i*1.7})
    const power=smoothstep(speed,0,.4)
    lever.rotation.z=1.043-2.139*power
    if(icons.length===2){
      icons[0].visible=!speed
      icons[1].visible=!!speed
    }
    const lead=cars[0],tail=cars.at(-1)
    // The outlet drops after the leading pack has stopped, then rises
    // under the next pack. The opposite lift cycles only when needed.
    const outlet=lead?smoothstep(span-lead.path,0,lift)*smoothstep(lead.path,span-pitch,span-pitch+.162):0
    const inlet=tail?smoothstep(tail.path,0,lift)*(1-smoothstep(tail.path,pitch-.15,pitch)):0
    for(const [i,h] of [outlet,inlet].entries()){
      decks[i].position.y=down+(up-down)*h-.006
      for(const wing of wings[i]){
        wing.visible=!cars.length
        wing.scale.z=1
      }
    }
    kind=null
    let scan=0
    for(let i=0;i<slots.length;i++){
      const slot=slots[i],item=cars[i]
      if(slot.current)slot.current.visible=false
      if(slot.pad)slot.pad.visible=false
      if(!item)continue
      if(!slot.displays.has(item.kind)){
        const display=prototypes.get(item.kind).clone()
        slot.displays.set(item.kind,display)
        root.add(display)
      }
      const display=slot.current=slot.displays.get(item.kind)
      display.visible=true
      display.position.set(item.x,item.y,Z)
      if(slot.pad&&item.y>=up-.001){
        slot.pad.visible=true
        slot.pad.position.set(item.x,up-.001,Z)
      }
      const distance=Math.abs(item.x-gate)
      if(speed&&distance<.53){
        scan=1-smoothstep(distance,.173,.53)
        kind=item.kind
      }
    }
    if(s){
      s.belt=d/velocity;s.carriers=cars.length
      s.power=power;s.motor=!!speed;s.scan=scan
    }
    if(curtain){
      curtain.uniforms.amount.value=power*(.16+.84*scan)
      curtain.uniforms.clock.value=t
    }
    if(beam)beam.opacity=power*(.19+.57*scan)
    if(glows.length===3){
      glows[0].material.opacity=power*(.08+.52*scan)
      glows[1].material.opacity=power*(.17+.31*scan)
      glows[2].material.opacity=flow.emergency?.53:flow.held?.47+.18*Math.sin(t*4.3):speed?.15:.37
      glows[2].material.color.setHex(flow.emergency?0xff5124:flow.held?0xffbe47:speed?0x4effdf:0xff7c19)
    }
    lights.Belt_Scanner.emissiveIntensity=power*(.72+3.75*scan)
    lights.Belt_Nav.emissiveIntensity=power*(1.07+.8*scan)
    return speed
  }
  return {tick,update:flow.update,get kind(){return kind}}
}
