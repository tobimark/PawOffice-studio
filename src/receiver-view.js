import * as T from 'three'

// Tune the actual left-wall CRT to the document channel. Borrow only the
// rendering camera. OrbitControls, the original shot and the forms below it
// keep their pose. Restore before the next simulation or lab sample.
export function receiverView(stage,sound){
  const {camera,focus,lens}=stage
  const screen=stage.obj('CRT aperture')
  const target=screen.position.clone().add(new T.Vector3(0,0,3.10).applyQuaternion(screen.quaternion))
  const pos=new T.Vector3(),rot=new T.Quaternion(),offset=new T.Vector3()
  let at=0,request=false,onArrival,fov,depth,weight,leaving=false
  function move(open,done){
    request=open;onArrival=done;leaving=!open
    sound.event('switch')
  }
  function before(dt){
    if(!request&&!leaving)return
    at=T.MathUtils.clamp(at+(request?1:-1)*dt/.64,0,1)
    if(request&&at===1||!request&&at===0){
      const fn=onArrival
      onArrival=null;leaving=false
      fn?.()
    }
    if(!at)return
    pos.copy(camera.position);rot.copy(camera.quaternion);fov=camera.fov
    depth=focus.value;weight=lens.weight.value
    const u=at*at*(3-2*at)
    const field=2*Math.atan(Math.max(1.73,2.80/camera.aspect)/6.20)*180/Math.PI
    camera.position.lerp(target,u)
    offset.set(0,.52,.52).multiplyScalar(Math.sin(Math.PI*u))
    camera.position.add(offset)
    camera.quaternion.slerp(screen.quaternion,u)
    camera.fov=T.MathUtils.lerp(fov,field,u)
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    focus.value=T.MathUtils.lerp(depth,3.10,u)
    lens.weight.value=T.MathUtils.lerp(weight,.52,u)
  }
  function after(){
    if(!at)return
    camera.position.copy(pos);camera.quaternion.copy(rot);camera.fov=fov
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    focus.value=depth;lens.weight.value=weight
  }
  return {move,before,after,get active(){return request||leaving}}
}
