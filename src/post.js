import {BoxGeometry,CanvasTexture,Group,MathUtils,Mesh,MeshBasicMaterial,NearestFilter,SRGBColorSpace} from 'three'

// A detachable clip under Pip's skids. One tiny atlas per item, drawn
// locally, with no request contents, model output or state-changing verbs.
function stationery(type){
  const c=document.createElement('canvas')
  c.width=64;c.height=40
  const p=c.getContext('2d')
  function ink(color,...boxes){
    p.fillStyle=color
    for(const box of boxes)p.fillRect(...box)
  }
  const dark='#452f2c',tan='#bc8451',cream='#ffedbd',teal='#166261'
  ink(dark,[0,0,64,40])
  ink(tan,[2,2,60,36])
  ink('#edc482',[2,2,60,34])
  ink(cream,[3,3,58,30])
  if(type==='approval'){
    // A real two-sided edit slip, no tick mark that could imply approval.
    ink('#af4334',[9,11,9,3],[23,11,26,3],[52,11,5,3])
    ink(teal,[9,23,9,3],[12,20,3,9],[23,23,14,3],[41,23,16,3])
    ink(tan,[25,0,14,7])
  }else if(type==='question'){
    ink('#945734',[5,8,14,2],[5,13,9,2],[45,22,12,2],[50,27,7,2])
    ink(teal,[26,8,12,4],[23,11,5,5],[36,11,5,7],[32,17,7,4],[29,20,6,5],[29,28,6,5])
  }else{
    for(let i=0;i<14;i++){
      const x=3+2*i
      ink(tan,[x,6+i,3,2],[59-2*i,6+i,3,2],[x,31-i,3,2],[59-2*i,31-i,3,2])
    }
    const wax=type==='complete'?teal:'#be4731'
    ink(dark,[25,18,14,10],[28,15,8,15])
    ink(wax,[25,16,14,10],[28,14,8,14])
    ink('#ffdf9a',[29,17,5,2],[28,19,2,3])
    for(let i=0;i<8;i++)ink(i%2?teal:'#d5593a',[2+i*8,2,5,3])
  }
  const map=new CanvasTexture(c)
  map.colorSpace=SRGBColorSpace
  map.magFilter=NearestFilter
  return map
}
export function courier(pip,paint=stationery){
  const carrier=new Group()
  carrier.name='Pip · letter clip'
  pip.add(carrier)
  carrier.position.set(0,-.415,.14)
  const textures=new Map(['permission','question','approval','complete'].map(k=>[k,paint(k)]))
  const card=new MeshBasicMaterial({map:textures.get('permission')})
  const brass=new MeshBasicMaterial({color:0xb5834e})
  const joint=new MeshBasicMaterial({color:0x263344})
  function put(w,h,d,x,y,z,mat){
    const part=new Mesh(new BoxGeometry(w,h,d),mat)
    part.position.set(x,y,z)
    carrier.add(part)
    return part
  }
  put(.115,.23,.104,0,-.088,0,joint)
  put(.912,.581,.05,0,-.445,0,brass)
  put(.908,.571,.008,0,-.44,.028,card)
  put(.255,.112,.128,0,-.166,.014,joint)
  put(.177,.051,.035,0,-.166,.084,brass)
  carrier.visible=false
  let size=0,delta=0,old=0,kind=''
  function tick(s,dt,status,target){
    const mail=target==='report'&&status==='complete'&&s.shot!=='desk'
    const wanted=mail||target==='halo'&&textures.has(status)&&status!=='complete'
    if(wanted&&kind!==status){kind=status;card.map=textures.get(kind)}
    // The idle roll can finish at 2π. Never multiply an unwrapped turn
    // by the damping factor or the letter will hang on its side.
    const angle=Math.atan2(Math.sin(pip.rotation.z),Math.cos(pip.rotation.z))
    if(!wanted&&!carrier.visible){old=angle;return}
    const open=wanted?1:0
    size=(!dt||s.guide.snap)?open:MathUtils.damp(size,open,12,dt)
    carrier.visible=size>.018
    carrier.scale.setScalar(Math.max(.01,size*.86))
    // Lag the bank and counter-roll while swinging from a single joint.
    delta=MathUtils.damp(delta,MathUtils.clamp((old-angle)*6,-.36,.36),5,dt)
    old=angle
    carrier.rotation.z=-angle*.76+delta+.033*Math.sin(3*s.t)
    carrier.rotation.x=-.19-pip.rotation.x*.77+.051*Math.sin(s.t*3.1)
    // Flight keeps a continuous yaw across turns. Cancel every full turn,
    // then let the paper follow a small part of the glance without snapping
    // at ±π or turning its printed face away from the room.
    const yaw=pip.rotation.y
    carrier.rotation.y=-yaw+.35*Math.sin(yaw)
  }
  return {tick,attach(hot){
    // Clicking the paper is a visit, never a signature.
    hot.roots.set(carrier,'letter')
  }}
}
