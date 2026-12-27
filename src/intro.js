import {introScene} from './intro-scene.js'

const canvas = document.querySelector('canvas')
async function play() {
  const scene = await introScene(canvas,PIP_ASSET)
  const replay = document.querySelector('button')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let elapsed = reduce.matches ? 6.8 : 0
  let last = 0
  function resize() {
    const {pixels,right,top} = scene.resize(canvas.clientWidth,canvas.clientHeight,devicePixelRatio)
    // Keep the target steady. Include the wings and the nib below the skid.
    const width = 3.6, height = 3.8
    replay.style.width = width*pixels+'px'
    replay.style.height = height*pixels+'px'
    replay.style.left = (right-width/2)*pixels+'px'
    replay.style.top = (top-height/2+.1)*pixels+'px'
  }
  function frame(now) {
    const dt = last ? Math.min((now-last)/1000,.1) : 0
    last = now
    elapsed += dt
    const t = reduce.matches ? Math.min(elapsed,6.8) : elapsed
    scene.draw(t,dt)
    replay.hidden = t<6.48
    requestAnimationFrame(frame)
  }
  function restart() {
    elapsed = 0
    last = 0
  }
  reduce.addEventListener('change',()=>{
    if (reduce.matches) elapsed = 6.8
  })
  resize()
  window.addEventListener('resize',resize)
  window.addEventListener('pointermove',event=>{
    scene.look(event.clientX,event.clientY)
  })
  replay.addEventListener('click',restart)
  window.addEventListener('keydown',event=>{
    if (event.code==='Space' && !event.repeat) {
      event.preventDefault()
      restart()
    }
  })
  requestAnimationFrame(frame)
}

play().catch(()=>{
  canvas.hidden = true
  document.querySelector('p').hidden = false
})
