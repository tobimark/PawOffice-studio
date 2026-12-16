import {MathUtils} from 'three'
import {L,R,Z,gate,up,down,velocity} from './engine/transport.js'
import {cartridge,family} from './freight-cases.js'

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
  let batch=null,progress=0,speed=0,seq=-1
  const queue=[],cars=[],seen=new Set()
  function clear(){
    cars.length=queue.length=0
    progress=speed=0
    seen.clear()
  }
  function update(snapshot,restore=false){
    const key=[snapshot.id,snapshot.turn,snapshot.session].join('/')
    if(!restore&&snapshot.seq!=null&&seq>=snapshot.seq)return
    seq=snapshot.seq??-1
    const reset=['cancelled','failed','idle','permission'].includes(snapshot.status)
    if(restore||reset||batch!==key)clear()
    batch=key
    for(const {id,kind} of snapshot.calls??[]){
      if(!id||seen.has(id))continue
      seen.add(id)
      if(!restore&&!reset)queue.push({id,kind:family(kind)})
    }
  }
  function step(dt){
    if(queue.length&&(!cars.length||cars.at(-1).path>=pitch)){
      cars.push({...queue.shift(),path:0})
    }
    const n=cars.length+queue.length
    if(!n)return
    const demand=slow+(fast-slow)*smoothstep(n,1,5)
    const target=Math.min(demand,queue.length===0?Math.sqrt(Math.max(0,1.6*(span-cars.at(-1).path))):fast)
    speed+=clamp(target-speed,-dt*(target<slow?1.05:.31),dt*.68)
    // Keep a finite finishing step to avoid a tail of sub-pixel motion.
    const ds=Math.max(.018,speed)*dt
    progress+=ds
    for(const item of cars){
      item.path+=ds
      item.x=R-travel(item.path)
      item.y=down+(up-down)*smoothstep(Math.min(item.path,span-item.path),0,lift)
    }
    if(cars[0]?.path>=span)cars.shift()
    if(!cars.length&&!queue.length)speed=0
  }
  function tick(dt){
    for(let d=Math.min(dt,.25);d>0;d-=1/90)step(Math.min(d,1/90))
    return speed/fast
  }
  return {update,tick,cars,get distance(){return progress},get waiting(){return queue.length}}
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
  const prototypes=new Map(['Read','Write','Edit','Bash','Grep','Glob','Agent','Other'].map(kind=>[kind,cartridge(kind)]))
  const slots=Array.from({length:Math.ceil(span/pitch)},(_,i)=>{
    const pad=pads[i]||pads[0]?.clone()
    if(pad&&!pad.parent)root.add(pad)
    const displays=new Map()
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
        wing.visible=!speed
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
      if(distance<.53){
        scan=1-smoothstep(distance,.173,.53)
        kind=item.kind
      }
    }
    if(s){
      s.belt=d/velocity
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
      glows[2].material.opacity=speed?.15:.37
      glows[2].material.color.setHex(speed?0x4effdf:0xff7c19)
    }
    lights.Belt_Scanner.emissiveIntensity=power*(.72+3.75*scan)
    lights.Belt_Nav.emissiveIntensity=power*(1.07+.8*scan)
    return speed
  }
  return {tick,update:flow.update,get kind(){return kind}}
}
