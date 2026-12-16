// Read-only kinematics test. The stage initializer is the one used by the
// live scene, including the 06 pose and the actual proof desk transforms.
import {strict as assert} from 'node:assert'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {Box3,Scene,Vector3,Raycaster,Quaternion,Triangle} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {extensions} from './staff.js'
import {octo} from './octo.js'
import {file,models,hash} from './page.mjs'
const v=(...p)=>new Vector3(...p)
const read=n=>readFileSync(file(n))
const loader=new GLTFLoader()
const asset=async name=>loader.parseAsync(Uint8Array.from(read(models[name]+'.glb')).buffer,'')
const resources={}
for(const id of ['Nib','Kiln','Morph','Octo','Bays','Deck'])resources[id]=await asset(id)
const scene=new Scene()
scene.add(resources.Bays.scene,resources.Deck.scene)
const dummy=()=>({position:v(),rotation:v(),scale:v(1,1,1),material:{opacity:1}})
const stage={resources,scene,obj:n=>scene.getObjectByName(n),shadow:dummy,glow:dummy}
const crew=extensions(stage),actor=resources.Octo.scene
const ref=(await asset('Octo')).scene
// Before mounting the second copy, measure the unposed GLB along its own
// axes. The precise option evaluates actual vertices, including skinning.
ref.updateMatrixWorld(true)
const bind=s=>ref.getObjectByName('Octo'+s)
const shell=new Box3(),torso=new Box3().setFromObject(bind('Chassis'),true)
for(const mesh of bind('Mantle').children)if(mesh.isMesh)shell.expandByObject(mesh,true)
const body=torso.clone().expandByObject(bind('Mantle'),true).expandByObject(bind('Flex'),true)
function size(box){
  const {x:width,y:height,z:depth}=box.getSize(v())
  return {width,height,depth}
}
const headShell=size(shell),fullBody=size(body),chassis=size(torso)
const proportions={
  method:'GLB rest pose in metres, vertex bounds along model axes. The head shell includes its fittings, excluding movable optics. The full body includes optics and eight arms, excluding loose slides and light effects.',
  headShell,fullBody,chassis,
  headHeightFraction:headShell.height/fullBody.height,
  headWidthFraction:headShell.width/fullBody.width,
  headToChassisWidth:headShell.width/chassis.width,
  headsTall:fullBody.height/headShell.height
}
// Recover the neck post's top rim and the underside of the head socket
// from their actual extreme vertices, in the coordinates of each part.
function rim(part,y){
  const points=[]
  for(const mesh of part.children){
    if(!mesh.isMesh)continue
    for(let i=0;i<mesh.geometry.attributes.position.count;i++){
      const p=mesh.getVertexPosition(i,v()).applyMatrix4(mesh.matrixWorld)
      if(Math.abs(p.y-y)<1e-5)points.push(part.worldToLocal(p))
    }
  }
  const centre=new Box3().setFromPoints(points).getCenter(v())
  const radii=points.map(p=>p.distanceTo(centre))
  const radius=Math.max(...radii)
  assert(points.length>=20&&radius>0&&radii.filter(r=>Math.abs(radius-r)<1e-5).length>=20,'missing neck rim')
  return {centre,radius}
}
const socket=rim(bind('Mantle'),shell.min.y),post=rim(bind('Chassis'),torso.max.y)
actor.parent.add(ref)
const idle=octo({scene:ref},stage)
const rack=stage.obj('ProofDesk')
const get=s=>actor.getObjectByName('Octo'+s)
const arms=Array.from({length:8},(_,i)=>Array.from({length:i<6?17:25},(_,j)=>get('Arm'+i+'_'+String(j).padStart(2,'0'))))
assert(arms.flat().every(b=>b?.isBone))
const slides=[get('SlideL'),get('SlideR')]
scene.updateMatrixWorld(true)
const floor=new Raycaster(actor.parent.position.clone().setY(-.45),v(0,-1,0)).intersectObject(stage.obj('Deck'),true)[0].point.y
assert(Math.abs(floor+.64)<.02)
const rollerY=new Raycaster(rack.localToWorld(v(-.254,.95,.561)),v(0,-1,0)).intersectObject(rack,true)[0].point.y
const samples=slides.map(slide=>{
  const box=new Box3(),triangles=[]
  slide.traverse(m=>{
    if(!m.isMesh)return
    const {index,attributes:{position}}=m.geometry
    const verts=Array.from({length:position.count},(_,i)=>slide.worldToLocal(m.localToWorld(v().fromBufferAttribute(position,i))))
    for(let i=0;i<(index?.count??position.count);i+=3){
      const triangle=new Triangle(...[i,i+1,i+2].map(j=>verts[index?index.getX(j):j]))
      const aabb=new Box3().setFromPoints([triangle.a,triangle.b,triangle.c])
      box.union(aabb)
      triangles.push({triangle,aabb})
    }
  })
  const closest=v()
  return (point,dist)=>{
    if(box.distanceToPoint(point)>=dist)return dist
    for(const {triangle,aabb} of triangles){
      if(aabb.distanceToPoint(point)>=dist)continue
      dist=Math.min(dist,triangle.closestPointToPoint(point,closest).distanceTo(point))
    }
    return dist
  }
})
// All rigid skin islands in this asset currently have one normalized weight.
// Pre-collapse inverse bind matrices, but measure actual skin vertices on
// every frame, including enamel, suckers and tips. No authored radii assumed.
const groups=new Map(arms.flat().map(j=>[j,[]]))
const spot=[]
actor.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const {position,skinWeight,skinIndex}=m.geometry.attributes
  for(let i=0;i<position.count;i++){
    assert.equal(skinWeight.getX(i),1,'multi-weight mesh requires full skin evaluation')
    const index=skinIndex.getX(i),joint=m.skeleton.bones[index]
    const point=v().fromBufferAttribute(position,i).applyMatrix4(m.bindMatrix).applyMatrix4(m.skeleton.boneInverses[index])
    groups.get(joint).push(point.x,point.y,point.z)
    if(i%1024===0)spot.push({m,i,joint,point})
  }
})
const verts=arms.map(chain=>chain.map(b=>Float64Array.from(groups.get(b))))
const ground=arms.slice(0,6).map(()=>({low:Infinity,high:-Infinity,stationary:0}))
const grips=slides.map(()=>({frames:0,centerMax:0,skinGapMax:0,comparisonGapMax:0,centerAtGap:0,timeAtGap:0}))
const q=new Quaternion(),tmp=v(),point=v()
const head=get('Mantle'),hub=get('Chassis')
const restPairs=[...arms.flat(),head,hub,get('LensL'),get('LensR'),get('EyeL'),get('EyeR'),...slides].map(n=>[n,ref.getObjectByName(n.name)])
const neck={
  method:'Each frame, intersect the moving chassis post axis with the tilted head socket plane. The post must extend through the plane, with its axis inside the rim. Distances are in metres, tilt in radians.',
  socketRadius:socket.radius*head.getWorldScale(v()).x,
  postRadius:post.radius*hub.getWorldScale(v()).x,
  frames:0,minInsertion:Infinity,maxInsertion:0,minRadialMargin:Infinity,maxTilt:0
}
function measureNeck(){
  const origin=socket.centre.clone().applyMatrix4(head.matrixWorld)
  const top=post.centre.clone().applyMatrix4(hub.matrixWorld)
  const axis=v(0,1,0).transformDirection(hub.matrixWorld)
  const normal=v(0,1,0).transformDirection(head.matrixWorld)
  const tilt=normal.angleTo(axis)
  const insertion=top.sub(origin).dot(normal)/axis.dot(normal)
  const margin=neck.socketRadius-top.addScaledVector(axis,-insertion).length()
  neck.frames++
  neck.minInsertion=Math.min(neck.minInsertion,insertion)
  neck.maxInsertion=Math.max(neck.maxInsertion,insertion)
  neck.minRadialMargin=Math.min(neck.minRadialMargin,margin)
  neck.maxTilt=Math.max(neck.maxTilt,tilt)
}
const dt=1/60
let t=0,frames=0,error=0,skinError=0,minSupport=6,minSpacing=Infinity,maxSpacing=0
let maxHeartMotion=0,maxLift=0,maxTravel=0,parked,parkedYaw,parkedDelta=0,parkedBottom
const idleTip=ref.getObjectByName(arms[7].at(-1).name)
const phases=[]
const stagePose=n=>({position:n.position.toArray(),quaternion:n.quaternion.toArray(),scale:n.scale.toArray()})
for(const [name,n] of [['idle',90],['wave',180],['yes',180],['no',180],['work',270],['return',216]]){
  if(name==='work')crew.update({children:[{role:'Kite',status:'running'}]})
  else if(name==='return')crew.update({children:[]}) // Interrupt during the second comparison.
  else if(name!=='idle')crew.emote('Kite',name)
  let delta=0,mantleAngle=0
  for(let frame=0;frame<n;frame++){
    t+=dt;frames++
    crew.tick({t},dt);idle.tick(dt,t)
    actor.parent.updateMatrixWorld(true)
    measureNeck()
    mantleAngle=Math.max(mantleAngle,head.quaternion.angleTo(idle.face.quaternion))
    if(frames%60===0){
      for(const {m,i,joint,point:p} of spot){
        m.getVertexPosition(i,tmp).applyMatrix4(m.matrixWorld)
        skinError=Math.max(skinError,tmp.distanceTo(point.copy(p).applyMatrix4(joint.matrixWorld)))
      }
    }
    let support=0
    for(let a=0;a<8;a++){
      let bottom=Infinity
      const chain=arms[a]
      for(let j=0;j<chain.length;j++){
        const joint=chain[j],m=joint.matrixWorld.elements
        assert(m.every(Number.isFinite))
        if(j>0){
          const d=joint.position.distanceTo(chain[j-1].position)
          minSpacing=Math.min(minSpacing,d);maxSpacing=Math.max(maxSpacing,d)
        }
        if(a>=6)continue
        const data=verts[a][j]
        for(let i=0;i<data.length;i+=3)bottom=Math.min(bottom,m[1]*data[i]+m[5]*data[i+1]+m[9]*data[i+2]+m[13]-floor)
      }
      if(a>=6)continue
      const foot=ground[a]
      foot.low=Math.min(foot.low,bottom)
      foot.high=Math.max(foot.high,bottom)
      if(!['work','return'].includes(name))foot.stationary=Math.max(foot.stationary,bottom)
      if(bottom<.01)support++
    }
    minSupport=Math.min(minSupport,support)
    if(!parked){
      parked=slides[1].getWorldPosition(v())
      const relative=rack.getWorldQuaternion(q).invert().multiply(slides[1].getWorldQuaternion(new Quaternion()))
      parkedYaw=relative.angleTo(new Quaternion().setFromAxisAngle(v(1,0,0),-Math.PI/2))
      parkedBottom=new Box3().setFromObject(slides[1],true).min.y
    }
    const lift=slides[1].getWorldPosition(tmp).y-parked.y,travel=tmp.distanceTo(parked)
    maxLift=Math.max(maxLift,lift)
    maxTravel=Math.max(maxTravel,travel)
    if(!['work','return'].includes(name)||name==='return'&&frame===n-1)parkedDelta=Math.max(parkedDelta,travel)
    if(name==='wave')maxHeartMotion=Math.max(maxHeartMotion,arms[7].at(-1).position.distanceTo(idleTip.position))
    for(let k=0;k<2;k++){
      const slide=slides[k]
      if(!slide.visible||k===1&&travel<.002)continue
      const grip=grips[k],tip=arms[k+6].at(-1)
      const center=tip.getWorldPosition(point).distanceTo(slide.getWorldPosition(tmp))
      let gap=Infinity
      for(const joint of arms[k+6].slice(-2)){
        const data=groups.get(joint)
        for(let i=0;i<data.length;i+=3){
          point.fromArray(data,i).applyMatrix4(joint.matrixWorld)
          slide.worldToLocal(point)
          gap=samples[k](point,gap)
        }
      }
      grip.frames++
      grip.centerMax=Math.max(grip.centerMax,center)
      if(gap>grip.skinGapMax){
        grip.skinGapMax=gap
        grip.centerAtGap=center
        grip.timeAtGap=t
      }
      if(slide.rotation.x>-.14)grip.comparisonGapMax=Math.max(grip.comparisonGapMax,gap)
    }
    if(frame===n-1){
      for(const [a,b] of restPairs){
        delta=Math.max(delta,a.position.distanceTo(b.position),a.quaternion.angleTo(b.quaternion),a.scale.distanceTo(b.scale),Number(a.visible!==b.visible))
      }
    }
  }
  phases.push({name,frames:n,mantleAngle,idlePoseDelta:delta})
  if(name!=='work')error=Math.max(error,delta)
}
// Keep the new silhouette within 5% of the authored dimensions. Test its
// ratios separately so a narrower torso cannot disguise a larger head.
const nearSize=({width,height,depth},x,y,z)=>Math.max(Math.abs(width/x-1),Math.abs(height/y-1),Math.abs(depth/z-1))<.05
const checks={
  dimensions:nearSize(headShell,.924,.804,.914)&&nearSize(fullBody,2.467,1.823,1.946)&&nearSize(chassis,1.034,.560,.887),
  proportions:proportions.headHeightFraction>.42&&proportions.headHeightFraction<.46&&proportions.headWidthFraction>.35&&proportions.headWidthFraction<.4&&proportions.headToChassisWidth<.95,
  neck:neck.frames===frames&&neck.minInsertion>.02&&neck.maxInsertion<.19&&neck.minRadialMargin>.02&&neck.maxTilt<.65,
  skeleton:skinError<1e-5&&minSpacing>1e-4&&maxSpacing<.25&&verts.flat().every(a=>a.length>0),
  sixSupportArms:minSupport>=3&&ground.every(g=>g.low>=-.002&&g.stationary<=.01&&g.high>.08),
  gestures:maxHeartMotion>.1&&phases.filter(p=>['yes','no'].includes(p.name)).every(p=>p.mantleAngle>.15),
  pickup:maxLift>.045&&maxTravel>.8,
  grip:grips.every(g=>g.frames>60&&g.skinGapMax<.005&&g.centerMax<.10),
  alignment:parkedYaw<.01&&Math.abs(parkedBottom-rollerY)<.005,
  reset:error<1e-5&&parkedDelta<.003
}
const data={
  hashes:Object.fromEntries(['assets/Octo.glb','assets/Bays.glb',models.Deck+'.glb','octo.js','staff.js'].map(n=>[n,hash(read(n))])),
  method:'60 Hz. Metres, radians and seconds. Loaded scene transforms from extensions(). Min skin height over raycast deck slab. Tip gap is the minimum distance from the last two skinned rings’ vertices to slide triangles, while the reference is visible or the subject has moved over 2 mm. This bounds separation and does not exclude interpenetration. Return interrupts work at 4.5s, then compares every joint, head, optics and slides to a synchronized idle rig.',
  passed:Object.values(checks).every(Boolean),checks,
  proportions,neck,
  frames,phases,armJoints:arms.map(a=>a.length),skinVertices:[...groups.values()].reduce((s,a)=>s+a.length/3,0),
  pose:stagePose(actor.parent),rack:stagePose(rack),slot:rack.worldToLocal(parked.clone()).toArray(),floor,skinError,
  minSpacing,maxSpacing,minSupport,ground,grips,maxLift,maxTravel,maxHeartMotion,parked:parked.toArray(),parkedYaw,parkedDelta,parkedBottom,rollerY,rollerGap:parkedBottom-rollerY,error
}
const json=JSON.stringify(data,(_,v)=>typeof v==='number'?+v.toFixed(7):v,2)
mkdirSync(file('evidence/'),{recursive:true})
writeFileSync(file('evidence/octo.json'),json+'\n')
console.log(json)
for(const [name,passed] of Object.entries(checks))assert(passed,name)
