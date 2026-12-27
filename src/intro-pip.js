import * as THREE from 'three'
import {unpack} from './engine/studio.js'

function mesh(parent,geometry,material,x=0,y=0,z=0){
  const part=new THREE.Mesh(geometry,material)
  part.position.set(x,y,z)
  parent.add(part)
  return part
}
function pen(body,socket,graphite){
  const nib=new THREE.Group()
  body.add(nib)
  nib.position.set(-.64,-1.4,.53)
  // Local Y runs from the contact point up the shaft. The slit faces the viewer.
  const axis=socket.sub(nib.position)
  const length=axis.length()
  axis.normalize()
  const across=new THREE.Vector3(axis.y,-axis.x,0).normalize()
  const face=new THREE.Vector3().crossVectors(across,axis)
  nib.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(across,axis,face))
  const blade=new THREE.Shape()
  blade.moveTo(0,0)
  blade.lineTo(.09,.19)
  blade.quadraticCurveTo(.104,.218,.069,.256)
  blade.lineTo(.063,.345)
  blade.lineTo(-.063,.345)
  blade.lineTo(-.069,.256)
  blade.quadraticCurveTo(-.104,.218,-.09,.19)
  blade.closePath()
  const gold=new THREE.MeshStandardMaterial({color:0xffb127,roughness:.27,metalness:.2})
  const metal=new THREE.ExtrudeGeometry(blade,{
    depth:.036,bevelThickness:.009,bevelSize:.006,bevelSegments:3,curveSegments:5
  })
  metal.translate(0,.014,-.018)
  mesh(nib,metal,gold)
  const bevel=new THREE.MeshStandardMaterial({color:0xffd969,roughness:.31,metalness:.1})
  for(const side of [-1,1]){
    const edge=new THREE.CatmullRomCurve3([
      [0,.015],[.074,.2],[.077,.232],[.057,.267],[.053,.34]
    ].map(([x,y])=>new THREE.Vector3(side*x,y,.02)))
    mesh(nib,new THREE.TubeGeometry(edge,16,.007,6),bevel)
  }
  mesh(nib,new THREE.BoxGeometry(.007,.162,.002),graphite,0,.096,.027)
  mesh(nib,new THREE.SphereGeometry(.019,12,8),graphite,0,.176,.027)
  const collarLength=length-.29
  mesh(nib,new THREE.CylinderGeometry(.11,.101,collarLength,24),graphite,0,.34+collarLength/2,0)
  mesh(nib,new THREE.TorusGeometry(.089,.012,8,24),gold,0,.342,0).rotation.x=Math.PI/2
  mesh(nib,new THREE.TorusGeometry(.106,.013,8,24),graphite,0,.443,0).rotation.x=Math.PI/2
  return nib
}

export async function createIntroPip(asset){
  const {scene} = await unpack(asset)
  const body = new THREE.Group()
  const model = scene.getObjectByName('Pip')
  model.scale.setScalar(1.55)
  model.rotation.set(.045,-.35,0,'YXZ')
  body.add(model)
  const optics = model.getObjectByName('PipOptics')
  const look = (x,y) => optics.rotation.set(-y*.14,x*.16,0,'YXZ')
  const skid = model.getObjectByName('PipSkid0')
  const socket = skid.localToWorld(new THREE.Vector3(-.08,-.22,.1))
  const graphite = new THREE.MeshStandardMaterial({color:0x393331,roughness:.37,metalness:.13})
  return {body,nib:pen(body,socket,graphite),look}
}
