import {introScene} from './intro-scene.js'

// Hold the seven medals still while the room compiles on the same GPU.
// Resume at the flip once both the scene and the latest job are ready.
let scene,viewport,last,elapsed=0,visible=false,signing=false
const landing=1.18
function frame(now){
  const dt=last===undefined?0:Math.min(.1,(now-last)/1000)
  last=now
  elapsed=signing?elapsed+dt:Math.min(landing,elapsed+dt)
  scene.draw(elapsed,dt)
  if(!visible&&elapsed>.14){postMessage('ink');visible=true}
  if(!signing&&elapsed>=landing)postMessage('landed')
  else if(elapsed<7.05)requestAnimationFrame(frame)
  else postMessage('signed')
}
self.onmessage=async ({data})=>{
  if(data.size)viewport=data.size
  if(data.canvas){
    try{
      scene=await introScene(data.canvas,data.asset)
      scene.resize(...viewport)
      // Warm both sets of materials behind the small enamel stamp. The
      // first view of the lens and pen must not compile a new shader.
      scene.draw(6.8,0)
      scene.draw(landing,0)
      requestAnimationFrame(frame)
    }catch{postMessage('unavailable')}
  }else if(data.sign){
    signing=true
    last=undefined
    requestAnimationFrame(frame)
  }else if(data.size&&scene){
    scene.resize(...viewport)
    if(elapsed===landing||elapsed>=7.05)scene.draw(elapsed,0)
  }else if(data.look)scene?.look(...data.look)
}
