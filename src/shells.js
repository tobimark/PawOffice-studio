import {Box3,Vector3} from 'three'
import {kite} from './kite.js'
import {active} from './roles.js'

// These names denote inventory items only. Seat ids belong to the session.
// A single invisible motion root supplies the same path for all five bodies.
export const shells=['Mica','Relay','Forge','Rover','Kite']
export const shellNames=['原装','巡线','机务','远行','弧光']
const size=[1,.94,.9,.796,1.08]
const preference='pawoffice.tide.shell'
export function wardrobe(stage){
  const roots=shells.map(id=>stage.resources[id].scene)
  const driver=roots[0].getObjectByName('Mica')
  const arc=kite(stage.resources.Kite)
  const marks=[]
  const origin=new Vector3()
  let selected=0,steps=0,check=false
  const equipment=roots.map((root,i)=>{
    const get=n=>root.getObjectByName(n)
    const bone=i===4,face=bone?[arc.face]:[get('MicaEye0'),get('MicaEye2')]
    const feet=bone?[get('LAnkle'),get('RAnkle')]:[get('MicaBoot0'),get('MicaBoot2')]
    const focus=bone?get('KiteHips'):get('MicaSpine')
    const links=[]
    if(i>0){
      root.scale.setScalar(size[i])
      if(!bone)driver.traverse(src=>{
        if(!/^(Mica(Spine|Helm|Upper|Fore|Thigh|Shin|Boot|Eye)|Ear)/.test(src.name)||src.isMesh&&src.name.includes('_'))return
        const part=get(src.name)
        if(part)links.push([src,part])
      })
    }
    const heel=i&&!bone?feet.map(boot=>{
      const b=new Box3()
      boot.traverse(m=>{if(m.isMesh){m.geometry.computeBoundingBox();b.union(m.geometry.boundingBox)}})
      return -b.min.y*size[i]
    }):null
    return {root,focus,feet,face,links,heel}
  })
  function choose(i,save=true){
    if(!equipment[i])return
    selected=i
    check=false
    roots.forEach((root,j)=>{root.visible=i===j})
    marks.splice(0,marks.length,...equipment[i].face)
    if(save)try{localStorage.setItem(preference,shells[i])}catch{}
  }
  let saved
  try{saved=localStorage.getItem(preference)}catch{}
  choose(Math.max(0,shells.indexOf(saved)),false)
  const pos=new Vector3()
  function tick(dt,job,s){
    const moving=origin.distanceToSquared(driver.position)>.000001
    origin.copy(driver.position)
    steps=moving?.176:Math.max(0,steps-dt)
    const {root,feet,focus,links,heel}=equipment[selected]
    if(!selected)return
    root.position.set(driver.position.x,-.64,driver.position.z)
    root.quaternion.copy(driver.quaternion)
    if(heel){
      for(const [src,part] of links){
        part.quaternion.copy(src.quaternion)
        if(src.name.startsWith('MicaEye'))part.scale.y=src.scale.y
      }
      const floor=Math.min(...feet.map((boot,i)=>boot.getWorldPosition(pos).y-heel[i]))
      root.position.y+=-.619-floor
    }else{
      arc.set(steps?'walk':active(job)||s.q>4&&s.q<14||s.shot==='body'&&check?'work':'idle')
      arc.tick(dt)
    }
    stage.ground({feet,focus})
  }
  return {marks,choose,tick,get index(){return selected},emote(name){if(selected===4)arc.emote(name)},
    inspect(on){check=on},
    attach(hot){
      for(const root of roots.slice(1)){hot.targets.push(root);hot.roots.set(root,'Mica')}
    }}
}
