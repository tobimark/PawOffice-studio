import * as THREE from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {createBadges} from './intro-badges.js'
import {createIntroPip} from './intro-pip.js'
import {pixelDisplay} from './intro-pixels.js'
import {createSignature} from './intro-signature.js'

const {lerp,clamp,smoothstep} = THREE.MathUtils
const {PI,sin,cos} = Math
const v = (x,y,z=0) => new THREE.Vector3(x,y,z)
const progress = (t,start,end) => clamp((t-start)/(end-start),0,1)
const ease = (t,start,end) => smoothstep(t,start,end)
const bounce = u => sin(u*PI)
const settle = u => 1-(1-u)**3 * cos(u*PI*2)
const hover = v(4.72,2.21,1.35)

// Each badge follows its own throw, with an independent tumble and a small rebound.
function scatter(badges,t) {
  badges.forEach((badge,i)=>{
    const center = i===6
    const angle = i * PI/3
    const u = progress(t, .04+.032*i, .86+.035*i)
    const exit = ease(t,1.24+i*.037,1.65+i*.037)
    const radius = center ? 0 : settle(u)*(1-exit)
    const lift = bounce(u) + .12*bounce(progress(u,.76,1))
    const flip = ease(t,1.54,1.91)
    badge.visible = u>0 && (center ? flip<.5 : exit<1)
    badge.position.set(3.44*cos(angle)*radius,2.24*sin(angle)*radius+1.14*lift+.2,
      .15+2.5*lift+.7*exit)
    badge.scale.setScalar((center ? 1.18+.16*bounce(flip) : 1-exit)*ease(u,0,.26))
    if (center) {
      badge.position.y += .43*bounce(flip)
      badge.position.z += 1.15*flip
      badge.scale.x *= 1-2*flip
    }
    const spin = i%2 ? -1 : 1
    const turn = [1.05,2.18,.34,2.64,1.42,.55,2.15][i]
    badge.rotation.set(
      (1-u)**2*spin*(1.4+i*.23)+.12*sin(angle)*radius,
      spin*(1-ease(u,0,1))*PI*turn + (center ? PI*flip : spin*exit*2),
      (1-u)*spin*(1.6+.38*i) + radius*.22*sin(i*2))
  })
}

// The pen scans the title from left to right, then returns to stamp the i.
function write(signature,t) {
  const {dot,letters} = signature
  const u = progress(t,2.23,5.24)
  const tip = signature.draw(u-.075*sin(2*PI*u),1-ease(t,5.24,5.48))
  const stamp = progress(t,5.83,6.23)
  dot.visible = stamp>0
  dot.scale.setScalar(settle(stamp))
  dot.position.z = .15+.24*bounce(stamp)
  dot.rotation.z = -.18*bounce(stamp)
  letters.forEach((letter,i)=>{
    const u = progress(t,5.91+i*.075,6.32+i*.075)
    letter.visible = u>0
    letter.position.z = .05+1.18*(1-u)
    letter.position.y = -1.68 + .54*(1-u) + .14*bounce(u)
    letter.rotation.x = -PI*(1-u)
    letter.scale.setScalar(settle(u)*letter.userData.size)
  })
  return tip
}

function fly(pip,signature,tip,t,pointer) {
  const {body,nib,look} = pip
  const flip = ease(t,1.54,1.91)
  body.visible = flip>.5
  if (!body.visible) return
  const launch = ease(t,1.92,2.23)
  const overshoot = progress(t,5.24,5.83)
  const retreat = ease(t,5.83,6.48)
  const idle = Math.max(0,t-6.48)
  const tilt = .09*sin(t*12)*ease(t,2.23,2.44)*(1-ease(t,5.1,5.24))
  const glance = bounce(progress(t,1.74,2.06))
  const bank = tilt-.28*bounce(launch)-.24*bounce(overshoot)+.2*bounce(retreat)
  const pitch = .05+.41*launch*(1-retreat)
  body.rotation.set(pitch, (1-flip)*-PI+.42*glance, bank)
  body.scale.setScalar(lerp(.89,1.27,retreat))
  body.scale.x *= ease(flip,.5,.84)
  body.position.set(0,0,0)
  const offset = nib.getWorldPosition(v())
  const start = v(0,.2+.43*bounce(flip),1.3)
  const target = tip
  target.z += .03
  if (overshoot>0) {
    target.lerp(signature.dot.position,ease(t,5.41,5.83))
    target.x += .56*bounce(progress(t,5.24,5.55))
    target.y += .95*bounce(overshoot)
    target.z += .82*bounce(overshoot)
  }
  const rest = hover.clone()
  rest.y += .09*sin(idle*2.6)
  body.position.copy(start).lerp(target.sub(offset),launch)
  body.position.y += .6*bounce(launch)
  body.position.lerp(rest,retreat)
  body.position.y += .29*bounce(retreat)
  body.rotation.z += .065*sin(idle*2.6)
  const watch = ease(t,6,6.48)
  const x = clamp((pointer.x-body.position.x)/5,-1,1)
  const y = clamp((pointer.y-body.position.y)/4,-1,1)
  look(lerp(-.75,x,watch),lerp(-.7,y,watch))
}

async function stage(renderer) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0xfcf7ee)
  const camera = new THREE.OrthographicCamera(-8,8,4.5,-4.5,.1,50)
  camera.position.set(0,.46,16)
  const badges = createBadges()
  const pip = await createIntroPip()
  const room = new RoomEnvironment()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(room,.04,.05,30,{size:64}).texture
  scene.environmentIntensity = .48
  room.dispose()
  pmrem.dispose()
  const signature = createSignature()
  scene.add(...badges,pip.body,signature.group)
  scene.traverse(object=>{
    if (object.isMesh) object.castShadow = true
  })
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(80,80),
    new THREE.ShadowMaterial({color:0x6d4733,opacity:.21}))
  paper.receiveShadow = true
  scene.add(paper)
  const key = new THREE.DirectionalLight(0xfff3db,2.2)
  key.position.set(-4,6,12)
  key.castShadow = true
  Object.assign(key.shadow.camera,{left:-12,right:12,top:9,bottom:-9,near:.1,far:32})
  key.shadow.mapSize.set(1024,1024)
  key.shadow.bias = -.0015
  key.shadow.radius = 4
  const rim = new THREE.DirectionalLight(0xfff7e5,1.35)
  rim.position.set(3,5,-4)
  scene.add(key,rim,new THREE.HemisphereLight(0xfffcf8,0xffdda9,1.8))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.VSMShadowMap
  return {camera,scene,badges,pip,signature}
}

async function play(renderer) {
  const {camera,scene,badges,pip,signature} = await stage(renderer)
  const display = pixelDisplay(renderer,camera)
  const replay = document.querySelector('button')
  const pointer = v(2.3,.5)
  const gaze = pointer.clone()
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let elapsed = reduce.matches ? 6.8 : 0
  let last = 0
  let pixels
  function resize() {
    const {clientWidth:w,clientHeight:h} = renderer.domElement
    pixels = Math.min(w/15.5,h/8.8)
    camera.right = w/(2*pixels)
    camera.top = h/(2*pixels)
    camera.left = -camera.right
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    display.resize(w,h)
    // Keep the fine STUDIO strokes at least one artwork pixel wide.
    for (const letter of signature.letters) {
      letter.userData.size = Math.max(1,2/(letter.userData.unit*pixels))
    }
    // Keep the target steady. Include the wings and the nib below the skid.
    const width = 3.6, height = 3.8
    replay.style.width = width*pixels+'px'
    replay.style.height = height*pixels+'px'
    replay.style.left = (camera.right+hover.x-width/2)*pixels+'px'
    replay.style.top = (camera.top+camera.position.y-hover.y-height/2+.1)*pixels+'px'
  }
  function frame(now) {
    const dt = last ? Math.min((now-last)/1000,.1) : 0
    last = now
    elapsed += dt
    const t = reduce.matches ? Math.min(elapsed,6.8) : elapsed
    gaze.lerp(pointer,1-Math.exp(-dt*12))
    if (t<2 || badges.some(b=>b.visible)) scatter(badges,t)
    const tip = write(signature,t)
    fly(pip,signature,tip,t,gaze)
    replay.hidden = t<6.48
    display.draw(scene)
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
    pointer.set(event.clientX/pixels-camera.right,camera.top+camera.position.y-event.clientY/pixels,0)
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

const canvas = document.querySelector('canvas')
const context = canvas.getContext('webgl2',{antialias:false})
function unavailable() {
  canvas.hidden = true
  document.querySelector('p').hidden = false
}
if (context) play(new THREE.WebGLRenderer({canvas,context,antialias:false})).catch(unavailable)
else unavailable()
