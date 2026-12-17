// No provider or raw events. Shots come from the same Three.js page as the
// in-game surfaces, with developer controls collapsed.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {listen} from '../src/server.mjs'
import {file} from '../src/page.mjs'
import {recordedTakes} from './rehearsals.mjs'
const all=process.argv.includes('--all')
const dir=file('evidence/p2/lab/')
mkdirSync(dir,{recursive:true})
const take=recordedTakes()
const app=await listen({backend:'archive',lab:true,take})
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const failures=[],requests=[],samples={}
const read=()=>page.evaluate(()=>PawReview.inspect())
const wait=ms=>page.waitForTimeout(ms)
page.on('pageerror',err=>{console.warn(err.message);failures.push(err.message)})
page.on('request',req=>{if(req.url().startsWith('http'))requests.push(req.url())})
const step=async n=>{
  const before=await page.evaluate(n=>{PawReview.step(n);return PawReview.inspect().t},n)
  await page.waitForFunction(before=>{const s=PawReview.inspect();return s.steps===0&&s.t>before},before)
}
const shot=async label=>{
  samples[label]=await read()
  console.log(label,samples[label].shot,samples[label].target,samples[label].t.toFixed(2))
  await page.screenshot({path:fileURLToPath(new URL(label+'.png',dir))})
}
try{
  await page.goto(app.origin+'/#shot=halo&mark=approval&fixed&pause&fold&seed=75')
  await page.waitForFunction(()=>window.PawReview?.ready&&PawReview.inspect())
  const start=await read()
  assert.equal(start.seed,75)
  assert.equal(start.shot,'halo')
  assert.equal(start.paused,true)
  assert.equal(start.track,'repair')
  assert.match(await page.title(),/^回放 · 演练/)
  const t0=start.t
  await wait(240)
  assert.equal((await read()).t,t0)
  await step(1)
  assert(Math.abs((await read()).t-t0-1/60)<1e-8)
  await page.evaluate(()=>{PawReview.pause(false);PawReview.speed(4)})
  await page.waitForFunction(()=>PawReview.inspect().t>5)
  await page.evaluate(()=>PawReview.pause())
  for(const [name,index,fov] of [['A-tight',0,32.6],['B-pair',1,36.8],['C-wide',2,42]]){
    await page.evaluate(i=>document.querySelectorAll('#lab-angles button')[i].click(),index)
    await step(2)
    assert.equal((await read()).fov.toFixed(1),fov.toFixed(1))
    await shot(name)
    if(index===1){
      for(const [name,color] of [['original','99fff5'],['copper','ff8728'],['amber','ffaf3e']]){
        await page.evaluate(id=>{
          const el=document.querySelector('#lab-iris')
          el.value=id
          el.dispatchEvent(new Event('change'))
        },name)
        await page.waitForFunction(value=>PawReview.iris===value,color,{timeout:3500})
        await shot('eye-'+name)
        assert.equal((await read()).t,samples['B-pair'].t)
      }
    }
  }
  await page.evaluate(()=>PawReview.play('question'))
  await page.evaluate(()=>PawReview.pause(false))
  await page.waitForFunction(()=>document.body.dataset.status==='working')
  await page.waitForFunction(()=>PawReview.inspect()?.playhead>=8300)
  await shot('assigned')
  await page.waitForFunction(()=>document.body.dataset.status==='question')
  await page.evaluate(()=>PawReview.pause())
  assert((await read()).playhead<17000)
  await page.keyboard.press('1')
  await step(1)
  await page.evaluate(()=>PawReview.jump('failed'))
  await step(2)
  assert.equal(await page.locator('body').getAttribute('data-status'),'failed')
  await page.evaluate(()=>PawReview.jump('complete'))
  await step(2)
  assert.equal(await page.locator('body').getAttribute('data-status'),'complete')
  await page.evaluate(()=>{PawReview.camera('screen');PawReview.pause(false);PawReview.speed(2)})
  await page.waitForFunction(()=>document.querySelector('#kinescope')?.dataset.mode==='beacon')
  await wait(900)
  await shot('beacon')
  if(all){
    await page.evaluate(()=>{PawReview.play('repair',0,true);PawReview.speed(4)})
    for(const id of ['desk','archive','run','edit','forge','kite','rover','rack','screen','report','halo']){
      await page.evaluate(id=>{PawReview.camera('room');PawReview.guide(id)},id)
      await page.waitForFunction(id=>{const s=PawReview.inspect();return s.target===id&&s.landed},id)
      await shot('wide-'+id)
      await page.evaluate(id=>PawReview.camera(id==='report'?'desk':id),id)
      await wait(125)
      await shot('near-'+id)
    }
  }
  await page.evaluate(()=>{PawReview.play('repair',0,true);PawReview.guide('');PawReview.perform('Rover','walk')})
  await wait(300)
  assert.equal((await read()).shot,'rover')
  await page.evaluate(()=>{PawReview.camera('halo');PawReview.play('take','approval',true);PawReview.fold()})
  await page.locator('#lab summary').click()
  await wait(870)
  await page.waitForSelector('#halo.near [data-op=approve]')
  assert.match(await page.locator('#lab-mode').innerText(),/实测回放/)
  assert.match(await page.locator('#halo .top').innerText(),/回放 · 实测/)
  assert(await page.locator('#halo [data-op=approve]').isDisabled())
  await page.locator('#halo [data-op=diff]').focus()
  await page.keyboard.press('h')
  await page.locator('#pip-guide [data-guide=hide]').click({timeout:4000})
  assert(await page.locator('#pip-guide').isHidden())
  await shot('recorded')
  await page.evaluate(()=>{PawReview.fold();PawReview.play('take',30000,true)})
  await wait(400)
  assert.equal(await page.locator('#halo .seat.running').count(),2)
  await shot('real-pair')
  await page.evaluate(()=>PawReview.play('take','question',true))
  assert(await page.locator('#halo :is(input[type=radio],input[type=checkbox])').first().isDisabled())
  await page.evaluate(()=>PawReview.play('take','complete',true))
  assert.match(await page.locator('#halo .title').innerText(),/验证通过/)
  await page.locator('#halo [data-op=results]').click()
  await page.waitForSelector('#kinescope #reader[open]')
  assert.match(await page.locator('#reader footer').innerText(),/回放 · 实测/)
  await page.keyboard.press('Escape')
  await page.waitForSelector('#halo.near')
  // The actual second recording got both a line number and the tick/beat
  // distinction wrong in prose. Retain the answer beside the local evidence.
  await page.evaluate(()=>PawReview.play('audit','approval',true))
  assert(await page.locator('#halo [data-op=approve]').isDisabled())
  await page.locator('#halo [data-op=diff]').click()
  await page.waitForSelector('#reader .source-code')
  await shot('audit-diff')
  assert.match(await page.locator('#reader h2').innerText(),/只读回放/)
  assert.doesNotMatch(await page.locator('#reader').innerText(),/待你确认|返回投影台操作|决定是否写入/)
  assert.match(await page.locator('#reader article').innerText(),/第 3 行/)
  await page.keyboard.press('Escape')
  await page.waitForSelector('#halo.near')
  await page.evaluate(()=>PawReview.play('audit','complete',true))
  await page.locator('#halo [data-op=results]').click()
  await page.waitForSelector('#reader .checked')
  assert.match(await page.locator('#reader .checked').innerText(),/第 3 行.*第 8 拍/)
  assert.match(await page.locator('#reader .answer').innerText(),/第 4 行.*第 7 拍/)
  await shot('audit-facts')
  await page.locator('#reader [data-read=sample]').click()
  await page.waitForSelector('#reader .numbered')
  await shot('audit-file')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#halo.near')
  await page.evaluate(()=>PawReview.fold())
  await page.locator('#lab-interact').click()
  await page.waitForFunction(()=>!document.body.hasAttribute('data-playback')&&document.body.dataset.status==='idle')
  assert.deepEqual(failures,[])
  assert(requests.every(h=>new URL(h).pathname==='/'))
  console.log('Offline lab OK',await page.evaluate(()=>PawReview.meter()))
}finally{
  writeFileSync(new URL('checks.json',dir),JSON.stringify({failures,requests,samples},null,2))
  await browser.close()
  app.close()
}
