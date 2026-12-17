// Check the real two launch routes, with the installed model list, without
// starting a model. Only "start" (preflight) and "discard" can leave Chrome.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {file} from '../src/page.mjs'
import {listen} from '../src/server.mjs'
import {seed} from '../src/beacon.js'

const evidence=file('evidence/p2/entry/')
mkdirSync(evidence,{recursive:true})
const states=[],errors=[],posts=[]
const app=await listen({dir:file('../.cache/entry/'),observe:state=>states.push(state)})
const browser=await chromium.launch({channel:'chrome',headless:true})
const p=await browser.newPage({viewport:{width:1920,height:1080}})
const status=name=>p.locator('body[data-status='+name+']').waitFor({timeout:30000})
const near=target=>p.locator('#'+target+'.near').waitFor()
const pick=action=>p.locator('.near [data-op="'+action+'"]').first().click()
const shot=async label=>{await p.waitForTimeout(500);await p.screenshot({path:fileURLToPath(new URL(label+'.png',evidence))})}
p.on('pageerror',err=>errors.push(err.message))
await p.route('**/command',route=>{
  const action=route.request().postDataJSON().action
  posts.push(action)
  if(!['start','discard'].includes(action))return route.abort()
  return route.continue()
})
try{
  await p.goto(app.origin)
  await status('idle')
  assert.equal(await p.locator('body').getAttribute('data-source'),'claude')
  assert.match(await p.title(),/^Claude Code/)
  await p.locator('#voice b:text-is("皮普")').waitFor()
  assert(await p.locator('#pip-guide').isHidden())
  await p.keyboard.press('2')
  await near('desk')
  await shot('01-desk')
  assert(await p.locator('#desk .top').evaluate(e=>{
    const title=e.querySelector('.byline'),source=e.querySelector('small')
    return title.textContent.includes('米卡')&&source.textContent.includes('Claude Code')&&
      e.scrollWidth<=e.clientWidth+1&&title.offsetHeight<35&&source.offsetHeight<35
  }),'Clipped header')
  const pen=await p.locator('#desk .top .mark path').getAttribute('d')
  assert(pen)
  await pick('start')
  await status('permission')
  assert.match(await p.title(),/^等你确认发送 · Claude Code/)
  await p.locator('body[data-shot=escort]').waitFor()
  await p.locator('#halo.near [data-ready]').waitFor()
  await shot('02-send')
  const table=await p.locator('#halo .top .mark path').getAttribute('d')
  assert(table&&table!==pen,'Desk and projection need distinct markings')
  const panel=await p.locator('#halo').innerText()
  assert.match(panel,/允许本轮/)
  assert.match(panel,/6 分钟/)
  assert.match(panel,/可能计费/)
  assert.match(panel,/\$0\.60/)
  const before=states.at(-1)
  assert.equal(before.gate.kind,'send')
  assert.equal(before.project.files.find(f=>f.name==='signal.js').after,seed)
  // Reopen the real gate without authorizing. Pip returns to the table.
  await p.reload()
  await status('permission')
  await p.locator('body[data-pip="halo"]').waitFor()
  // Taking focus on pointerdown must not expose shortcut keys that shift
  // this projected control away from the original point of release.
  const work=p.locator('#pip-keys [data-go="work"]')
  await work.waitFor()
  const sent=await p.locator('#desk [data-tray=sent] .mark path').getAttribute('d')
  assert(sent&&sent!==pen&&sent!==table)
  assert.doesNotMatch(await p.locator('#desk [data-tray=sent] b').innerText(),/确认|授权/)
  const r=await work.boundingBox()
  const point={x:r.x+r.width/2,y:r.y+r.height/2}
  await p.mouse.move(point.x,point.y)
  await p.mouse.down()
  await shot('03-resume')
  const held=await work.evaluate((e,{x,y})=>e.contains(document.elementFromPoint(x,y)),point)
  await p.mouse.up()
  assert(held,'Focusing the marker moved it away from the pointer')
  await p.locator('#halo.near [data-ready]').waitFor()
  assert(await p.locator('#pip-guide').isHidden())
  await pick('discard')
  await status('cancelled')
  assert.equal(states.at(-1).started,false)
  assert(states.every(s=>s.calls.length===0&&s.turn===0))
  const count=states.length
  await p.goto(app.origin+'/rehearsal')
  await status('idle')
  assert.equal(await p.locator('body').getAttribute('data-source'),'rehearsal')
  assert.match(await p.title(),/^本地演练/)
  await p.keyboard.press('2')
  await near('desk')
  await pick('start')
  await status('permission')
  await p.locator('#halo.near [data-ready]').waitFor()
  assert.match(await p.locator('#halo').innerText(),/开始演练/)
  await pick('discard')
  await status('cancelled')
  assert.equal(states.length,count)
  assert.deepEqual(posts,['start','discard'])
  assert.deepEqual(errors,[])
  console.log('Both entry points OK. Unsent request restored and dismissed. No CLI turn.')
}finally{
  await browser.close()
  app.close()
}
