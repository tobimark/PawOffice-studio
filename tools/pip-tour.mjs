// An offline playthrough using only the conformance build, player input,
// visible surfaces and public camera/status marks. No lab, host or provider.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {fileURLToPath} from 'node:url'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {file,hash} from '../src/page.mjs'
import {recorder} from './capture.mjs'
import {PerspectiveCamera,Vector3} from 'three'
import {stops} from '../src/pip.js'
import {views} from '../src/views.js'

const filming=process.argv.includes('--film')
const wide=filming||process.argv.includes('--full')
const viewport=wide?{width:1920,height:1080}:{width:1366,height:768}
const root=file('evidence/p2/'+(wide?'pip':'pip-walk')+'/')
mkdirSync(root,{recursive:true})
const dest=name=>fileURLToPath(new URL(name,root))
const browser=await chromium.launch({channel:'chrome',headless:true})
const p=await browser.newPage({offline:true,viewport})
const film=filming?await recorder(p,dest('PawOffice-Pip.mp4')):null
const log={source:'Offline rehearsal, no model',sha256:hash(readFileSync(file('../Workshop.html'))),viewport,images:[],errors:[],requests:[]}
const wait=ms=>p.waitForTimeout(ms)
const linger=ms=>filming?wait(ms):null
const key=name=>p.keyboard.press(name)
const see=sel=>p.locator(sel).first().waitFor({state:'visible'})
const hit=action=>p.locator('.near [data-op='+action+']').first().click()
const guide=action=>p.locator('#pip-guide [data-guide='+action+']').click()
const place=name=>see('body[data-shot='+name+']')
const ready=name=>see('#'+name+'.near')
const status=name=>see('body[data-status='+name+']')
const tip=()=>p.locator('#pip-guide p').innerText()
const hide=()=>p.locator('#pip-guide').waitFor({state:'hidden'})
const land=target=>see('body[data-pip='+target+'][data-pip-flight=false]')
const card=kind=>see('#pip-guide[data-kind='+kind+']')
const anchored=async target=>{
  await see('#voice b:text-is("皮普")')
  assert(await p.locator('#pip-guide').isHidden())
  const [x,y,z,tx,ty,tz,fov]=views.room
  const camera=new PerspectiveCamera(fov,viewport.width/viewport.height,.01,100)
  camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);camera.updateMatrixWorld()
  const mark=new Vector3().fromArray(stops[target])
  mark.y+=.74
  mark.project(camera)
  const tip=await p.locator('#voice').evaluate(e=>{
    const box=e.getBoundingClientRect()
    return [box.x+parseFloat(e.style.getPropertyValue('--tip')),box.bottom+14]
  })
  const error=Math.hypot((1+mark.x)*viewport.width/2-tip[0],(1-mark.y)*viewport.height/2-tip[1])
  assert(error<32,'Speech tail no longer points at '+target+': '+error.toFixed(1)+'px')
}
const dock=async()=>{
  const box=await p.locator('#pip-guide').boundingBox()
  assert(box&&box.x<24&&box.x+box.width<viewport.width*.25&&box.y<30,JSON.stringify(box))
}
const work=()=>p.locator('[data-go=work]').click()
const mica=async()=>{
  await see('#voice b:text-is("米卡")')
  assert(await p.locator('#pip-guide').isHidden())
  assert.equal(await p.locator('#voice :is(button,svg)').count(),0)
}
// Project the paper below the skids. A click on the physical slip can
// only open the glass, never accept or answer the current request.
async function slip(target){
  const [x,y,z,tx,ty,tz,fov]=views.room
  const camera=new PerspectiveCamera(fov,viewport.width/viewport.height,.01,100)
  camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);camera.updateMatrixWorld()
  const mark=new Vector3().fromArray(stops[target])
  mark.y-=.72;mark.z+=.23;mark.project(camera)
  await p.mouse.click((1+mark.x)*viewport.width/2,(1-mark.y)*viewport.height/2)
}
let clock,success=false
const shot=async(name,ms=0)=>{
  if(ms)await wait(ms)
  const atMs=Math.round(performance.now()-clock)
  const state=await p.evaluate(()=>({...document.body.dataset}))
  const words=await p.locator('#pip-guide').isVisible()?await tip():await p.locator('#voice:visible').count()?await p.locator('#voice').innerText():''
  log.images.push({name,atMs,state,words})
  await p.screenshot({path:dest(name+'.png')})
  console.log(name,state.status,state.shot,state.pip,words)
}
const help=async kind=>{await key('h');await card(kind)}
const read=tab=>see('#reader [data-read='+tab+'][aria-pressed=true]')
const choose=async()=>{
  await ready('halo')
  await see('#halo [data-ready]')
  await hit('approve')
}
p.on('pageerror',e=>log.errors.push(e.message))
p.on('request',req=>{if(/^https?:/.test(req.url()))log.requests.push(req.url())})
p.setDefaultTimeout(20000)
try{
  await p.goto(file('../Workshop.html').href)
  await p.waitForSelector('body[data-status=idle]',{timeout:45000})
  assert.equal(await p.locator('body').getAttribute('data-source'),'rehearsal')
  assert.equal(await p.locator('#lab').count(),0)
  await film?.start()
  clock=performance.now()
  await land('desk')
  await anchored('desk')
  await shot('01-hello',300)
  await linger(1550)
  await help('hello');await linger(1200)
  await guide('more');await card('help')
  await shot('02-places',320)
  await linger(1300)
  await guide('crew');await card('crew')
  assert.equal(await p.locator('#pip-guide footer button').count(),7)
  await shot('03-team',240)
  await linger(1500)
  await guide('forge')
  await see('body[data-pip=forge][data-pip-flight=true]')
  await shot('04-flight',680)
  await place('forge');await wait(1280);await help('place')
  assert.match(await tip(),/托盘/)
  await dock()
  await shot('05-forge',320)
  await linger(2200)
  await guide('crew');await guide('archive')
  await place('archive');await wait(1280);await help('place')
  await shot('06-library',480)
  await linger(1800)
  await guide('room');await wait(1450)
  await help('hello');await guide('more')
  await guide('rack');await ready('rack')
  await shot('07-rack',450)
  await linger(1450)
  await hit('cal');await hit('mute')
  if(!filming){
    await hit('quiet')
    assert.match(await p.locator('#rack [data-op=quiet]').innerText(),/只提醒要事/)
    await hit('quiet')
    assert.match(await p.locator('#rack [data-op=quiet]').innerText(),/常规/)
  }
  await help('place')
  assert.match(await tip(),/声场/)
  await shot('08-air',360)
  await linger(1850)
  await guide('desk');await ready('desk')
  await shot('09-desk',330)
  await linger(1700)
  await hit('example');await hit('example')
  assert.match(await p.locator('#desk [data-op=example]').innerText(),/试机失败/)
  await linger(1500)
  // The preset switch already held keyboard focus. No extra click needed.
  await key('Control+Enter');await status('permission')
  await shot('10-handoff',1100)
  await ready('halo');await shot('10-letter',460);await linger(1650);await help('ask')
  assert.match(await tip(),/只在内存/)
  assert.equal(await p.locator('#pip-guide [data-guide=halo]').count(),0)
  await dock()
  await shot('11-here',470)
  await linger(1750)
  await guide('hide');await choose()
  await status('working')
  await wait(2230)
  await shot('12-two',390)
  await key('6');await wait(1320)
  await hide();await shot('13-load',400)
  await status('approval');await hide()
  await land('halo')
  assert.equal(await p.locator('body').getAttribute('data-shot'),'forge')
  await shot('14-signal',380)
  await linger(1180)
  await work();await ready('halo')
  // Leave the pointer on the previous button. A newly opened hint must
  // never inherit the old camera's coordinates.
  await hide()
  await shot('15-choice',360)
  await hit('diff');await read('diff')
  assert.match(await p.locator('#reader article').innerText(),/tick % 6/)
  await shot('16-proposal',280)
  await linger(1800)
  await key('Escape');await linger(700)
  await choose()
  await key('1')
  await status('failed');await land('run')
  await mica()
  await shot('17-fault',320)
  await linger(1500)
  await work();await place('run');await wait(1450);await help('place');await dock()
  assert.match(await tip(),/第 7 拍/)
  await shot('18-tester',500)
  await linger(1900)
  await guide('tests');await read('tests')
  assert.match(await p.locator('#reader article').innerText(),/第 7 拍/)
  await shot('19-diagnosis',330)
  await linger(2600)
  await p.locator('#reader [data-read=desk]').click();await ready('desk')
  assert.match(await p.locator('#desk [data-op=example]').innerText(),/修复信标/)
  await shot('20-retry',490)
  await linger(1300)
  await hit('start');await ready('halo')
  assert.match(await p.locator('#halo .top').innerText(),/第 2 轮/)
  await choose();await status('working')
  await shot('21-workers',2900)
  assert.equal(await p.locator('body').getAttribute('data-shot'),'room')
  await status('approval');await land('halo')
  await mica()
  await shot('22-second',440)
  await slip('halo');await ready('halo')
  await status('approval')
  assert.match(await p.locator('#halo .snippet').innerText(),/tick % cycle.length/)
  await shot('23-correct',740)
  await linger(1480)
  await choose()
  await key('1')
  await status('complete');await land('report')
  await mica()
  await shot('24-result',290)
  await linger(1750)
  await slip('report');await ready('desk')
  await shot('24-mail',400);await linger(2400)
  await hit('results');await read('results')
  await p.locator('#reader [data-read=tests]').click()
  assert.match(await p.locator('#reader article').innerText(),/4 \/ 4/)
  await shot('25-proof',410)
  await linger(1640)
  await key('Escape')
  await hit('screen');await place('screen');await wait(1510)
  await help('place');await dock()
  await see('#kinescope[data-mode=beacon]')
  await shot('26-screen',320)
  await linger(1380)
  await guide('hide')
  await p.waitForFunction(()=>['0','2','4'].includes(document.querySelector('#kinescope')?.dataset.tick))
  await shot('27-light')
  await linger(2600)
  await key('1')
  await shot('28-home',2200)
  if(!filming){
    // Persist the preference across reloads. Quiet suppresses onboarding
    // and device commentary, but no decision can silently go away.
    await key('2');await ready('desk')
    await help('place');await guide('more');await guide('quiet')
    await see('#pip-guide [data-guide=quiet]')
    assert.match(await p.locator('[data-guide=quiet]').innerText(),/恢复/)
    await p.reload();await status('idle');await wait(2500)
    assert(await p.locator('#pip-guide').isHidden())
    await help('hello');await guide('more')
    assert.match(await p.locator('[data-guide=quiet]').innerText(),/恢复/)
    await guide('desk');await ready('desk')
    await hit('start');await ready('halo');await key('1')
    await land('halo');await hide()
    assert(await p.locator('#voice').isHidden())
    await shot('29-quiet')
    await work();await ready('halo');await hit('discard')
    await status('cancelled')
  }
  assert.deepEqual(log.requests,[])
  assert.deepEqual(log.errors,[])
  success=true
}catch(e){
  await shot('error')
  throw e
}finally{
  writeFileSync(dest('run.json'),JSON.stringify(log,null,2))
  try{await film?.close(success)}finally{await browser.close()}
}
