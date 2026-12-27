import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// The medal lies in the XY plane. The relief starts just below its glazed face.
function relief(shape, depth=.035, lip=.02, curveSegments=8){
  return new T.ExtrudeGeometry(shape,{
    depth, bevelThickness:lip, bevelSize:lip, bevelSegments:3, curveSegments
  })
}

function disc(radius, depth=.035, lip=.02){
  const shape=new T.Shape()
  shape.absarc(0,0,radius-lip,0,Math.PI*2)
  return relief(shape,depth,lip,24)
}

function wrench(){
  const shape=new T.Shape()
  shape.moveTo(-.087,-.23)
  shape.lineTo(-.087,.093)
  shape.bezierCurveTo(-.281,.166,-.267,.398,-.1,.47)
  shape.lineTo(-.1,.29)
  shape.lineTo(0,.231)
  shape.lineTo(.1,.29)
  shape.lineTo(.1,.47)
  shape.bezierCurveTo(.267,.398,.281,.166,.087,.093)
  shape.lineTo(.087,-.23)
  shape.bezierCurveTo(.087,-.29,.157,-.319,.157,-.391)
  shape.bezierCurveTo(.157,-.58,-.157,-.58,-.157,-.391)
  shape.bezierCurveTo(-.157,-.319,-.087,-.29,-.087,-.23)
  return relief(shape)
}

function pawPad(){
  const shape=new T.Shape()
  shape.moveTo(0,.055)
  shape.bezierCurveTo(.14,.055,.15,-.05,.255,-.141)
  shape.bezierCurveTo(.415,-.3,.313,-.518,.102,-.438)
  shape.quadraticCurveTo(0,-.4,-.102,-.438)
  shape.bezierCurveTo(-.313,-.518,-.415,-.3,-.255,-.141)
  shape.bezierCurveTo(-.15,-.05,-.14,.055,0,.055)
  return relief(shape,.024,.045)
}

export function createBadges(){
  const enamel=color=>new T.MeshStandardMaterial({color,roughness:.35})
  const ivory=enamel(0xfff7e8), ink=enamel(0x322b29), gold=enamel(0xff9a14)
  const base=disc(.775,.08,.06)
  const rim=new T.TorusGeometry(.682,.013,8,64)
  const bean=new T.SphereGeometry(1,20,14)
  const badges=[]
  let badge

  function part(geometry,material,x=0,y=0,z=.105){
    const mesh=new T.Mesh(geometry,material)
    mesh.position.set(x,y,z)
    mesh.castShadow=mesh.receiveShadow=true
    badge.add(mesh)
    return mesh
  }
  function medal(name,angle=0){
    badge=new T.Group()
    badge.name=name
    badges.push(badge)
    part(base,ivory,0,0,-.04)
    part(rim,gold,0,0,.092)
    const icon=new T.Group()
    icon.rotation.z=angle
    badge.add(icon)
    badge=icon
  }
  function dot(material,x,y,radius,depth=.041){
    const mesh=part(bean,material,x,y,.127)
    mesh.scale.set(radius,radius,depth)
    return mesh
  }
  function bar(material,w,h,x,y,z=.129){
    return part(new RoundedBoxGeometry(w,h,.074,1,.029),material,x,y,z)
  }

  medal('Spool',-.16)
  const tape=new T.CatmullRomCurve3([
    new T.Vector3(.289,-.12,.126),new T.Vector3(.362,-.344,.126),
    new T.Vector3(.22,-.444,.126),new T.Vector3(-.185,-.444,.126)
  ])
  part(new T.TubeGeometry(tape,24,.045,10),ink,0,0,0)
  dot(ink,-.185,-.444,.045)
  part(disc(.39),ink,-.057,.046)
  for(const x of [-.15,.15])for(const y of [-.15,.15]){
    dot(ivory,x-.057,y+.046,.106,.048)
  }
  dot(gold,-.057,.046,.068,.048)

  medal('Wrench',-.69)
  part(wrench(),ink)
  dot(gold,0,-.39,.074,.048)

  medal('Pencil',-.72)
  bar(gold,.28,.65,0,.045)
  bar(ink,.28,.146,0,.408)
  bar(ivory,.286,.063,0,.308,.14)
  const nib=new T.Shape()
  nib.moveTo(-.114,-.26)
  nib.lineTo(.114,-.26)
  nib.lineTo(0,-.49)
  part(relief(nib),ink)
  bar(ink,.055,.38,0,.037,.14)

  medal('Handwheel',.28)
  part(new T.TorusGeometry(.354,.069,12,48),ink,0,0,.126)
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3
    bar(ink,.09,.69,0,0).rotation.z=angle
    dot(gold,-.432*Math.sin(angle),.432*Math.cos(angle),.067)
  }
  dot(gold,0,0,.142,.05)

  medal('Ruler',.59)
  bar(gold,.38,1.02,0,0)
  for(let i=0;i<7;i++){
    const width=i%2 ? .106 : .185
    bar(ink,width,.056,(width-.38)/2,.36-i*.12,.143)
  }
  dot(ink,.089,.372,.052,.053)

  medal('Film',.24)
  bar(ink,.968,.638,0,0)
  for(const x of [-.22,.22])bar(gold,.367,.304,x,0,.147)
  for(const x of [-.33,-.11,.11,.33]){
    for(const y of [-.232,.232])bar(ivory,.109,.084,x,y,.147)
  }

  medal('Paw')
  part(pawPad(),gold,0,0,.122)
  for(const side of [-1,1]){
    const outer=dot(gold,side*.37,.124,.108,.072)
    outer.scale.y=.153
    outer.rotation.z=-side*.47
    const inner=dot(gold,side*.142,.339,.113,.076)
    inner.scale.y=.166
    inner.rotation.z=-side*.17
  }
  return badges
}
