// No fixture model. The guided lesson uses the shipped local repair,
// a real Node verifier and real Chrome. Exercise the same physical buttons
// with separate passes for screenshots, frame intervals and recording.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {listen} from '../src/server.mjs'
import {deliveryMount} from '../src/delivery.mjs'
import {recorder} from './capture.mjs'

const film=process.argv.includes('--film'),measure=process.argv.includes('--measure')
const snaps=!measure&&!film,compact=process.argv.includes('--compact')
const out=resolve('src/evidence/first-shift')
mkdirSync(out,{recursive:true})
const viewport=compact?{width:960,height:600}:{width:1920,height:1080}
const base=resolve('.cache/first-shift')
const mount=deliveryMount({base,execute:()=>assert.fail('No CLI'),select:()=>assert.fail('No picker')})
let job
const app=await listen({models:{models:[],defaultModel:''},mount,observe:next=>{job=next}})
const browser=await chromium.launch({channel:'chrome'})
const p=await browser.newPage({viewport})
p.setDefaultTimeout(18000)
const video=film?await recorder(p,join(out,'PawOffice-First-Shift.mp4'),{gainDb:12}):null
// CDP omits the OS cursor. Paint a pointer at real mouse coordinates only
// while recording. The page and the independent measurements ship without it.
if(film)await p.addInitScript(()=>{
  let cursor,hide
  window.addEventListener('pointermove',e=>{
    if(!cursor){
      cursor=document.createElement('div')
      cursor.style.cssText='pointer-events:none;position:fixed;top:0;left:0;z-index:2147483647;transition:opacity .2s;filter:drop-shadow(1px 2px 0 #10253780)'
      cursor.innerHTML='<svg width="30" height="36" viewBox="0 0 15 18" shape-rendering="crispEdges">'+
        '<path fill="#ffe7ad" stroke="#0b2636" stroke-width="1.5" d="M1 1L13 10H8L11 16L8 17L5 11L1 15Z"/></svg>'
      document.body.append(cursor)
    }
    cursor.style.transform='translate('+(e.clientX-2)+'px,'+(e.clientY-2)+'px)'
    cursor.style.opacity=1
    clearTimeout(hide)
    hide=setTimeout(()=>{cursor.style.opacity=0},720)
  },true)
  window.addEventListener('pointerdown',e=>{
    const ring=document.createElement('div')
    ring.style.cssText='position:fixed;z-index:2147483646;pointer-events:none;border:3px solid #7affe5;border-radius:50%;width:46px;height:46px;box-sizing:border-box;box-shadow:0 0 0 2px #0c263680'
    ring.style.left=(e.clientX-23)+'px'
    ring.style.top=(e.clientY-23)+'px'
    document.body.append(ring)
    ring.animate([{transform:'scale(.25)',opacity:1},{transform:'scale(1.3)',opacity:0}],{duration:470,easing:'ease-out'}).onfinish=()=>ring.remove()
  },true)
})
const report={viewport,browser:browser.version(),errors:[],posts:[],panels:{},timing:{}}
if(video)report.cues={}
let finished=false
const wait=ms=>p.waitForTimeout(ms)
const hold=ms=>wait(film?ms:200)
const watch=async name=>{
  const elapsed=await p.evaluate(()=>performance.now())
  report.timing[name]=Math.round(elapsed)
  if(measure)await p.evaluate(name=>{window.phase=name},name)
  console.log(name,Math.round(elapsed),job?.status,job?.gate?.kind??'')
}
const shot=async name=>{
  if(video)report.cues[name]=video.elapsed()
  if(snaps)await p.screenshot({path:join(out,(compact?'small-':'')+name+'.png')})
}
const check=async name=>{
  const panel=await p.locator('.near main:visible,#reader[open]').first().evaluate(el=>{
    const dims=e=>[e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight]
    return Object.fromEntries([':scope','.top','.content','.controls','.proof-screen','.pictures','aside','nav','footer']
      .map(key=>[key,key===':scope'?el:el.querySelector(key)]).filter(([,e])=>e&&e.clientHeight).map(([key,e])=>[key,dims(e)]))
  })
  report.panels[name]=panel
  for(const [key,[w,sw,h,sh]] of Object.entries(panel))if(sw>w+2||sh>h+2)report.errors.push(name+' '+key+' 溢出 '+[w,sw,h,sh])
  await shot(name)
}
const desk=()=>p.locator('#desk.near').waitFor()
const gate=async kind=>{
  await p.locator(':is(#halo,#orderHost).near [data-ready]').waitFor()
  assert.equal(job.gate?.kind,kind)
  await hold(1600)
}
const state=key=>p.locator('body[data-status="'+key+'"]').waitFor()
const click=async button=>{
  if(film){
    await button.waitFor()
    const r=await button.boundingBox()
    await p.mouse.move(r.x+r.width*.5,r.y+r.height*.5,{steps:13})
    await wait(260)
  }
  await button.click()
}
const pick=async key=>{
  await click(p.locator('.near [data-op="'+key+'"]:visible').first())
  await wait(140)
}
const close=async()=>{
  await click(p.locator('#reader[open] [data-read=close]'))
  await p.locator('body.reading').waitFor({state:'hidden'})
  await wait(250)
}
const canvases='#reader[open] .picture canvas[data-ready]'
const canvas=side=>p.locator(canvases+'[data-side='+side+']')
const point=async(x,y)=>{
  const rect=await canvas('after').boundingBox()
  await p.mouse.move(rect.x+rect.width*x,rect.y+rect.height*y,{steps:film?10:2})
  await wait(film?160:60)
  await p.mouse.down()
  await p.mouse.up()
}
// Avoid synchronously reading two 2D canvases during rAF measurements.
const different=async truth=>measure?p.waitForResponse(async response=>{
  if(response.url()!==app.origin+'/preview'||!response.ok())return false
  const {frames}=await response.json()
  return frames?.length===2&&(frames[0].image!==frames[1].image)===truth
},{timeout:4500}):p.waitForFunction(({sel,truth})=>{
  const pair=document.querySelectorAll(sel)
  return pair.length===2&&(pair[0].toDataURL()!==pair[1].toDataURL())===truth
},{sel:canvases,truth},{timeout:4500,polling:150})
p.on('pageerror',e=>report.errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,180))})
await p.route('**/command',route=>{
  const data=route.request().postDataJSON()
  report.posts.push(data.action)
  if(data.action==='mount'?data.kind!=='lesson':!job?.delivery?.lesson)return route.abort()
  return route.continue()
})
if(measure)await p.addInitScript(()=>{
  window.phase='boot'
  window.samples={}
  let last
  requestAnimationFrame(function step(now){
    if(last)(samples[phase]??=[]).push(+(now-last).toFixed(2))
    last=now
    requestAnimationFrame(step)
  })
})
try{
  await p.goto(app.origin+'/#project',{waitUntil:'commit'})
  if(video){
    await video.start()
    await p.locator('body[data-status=idle]').waitFor({timeout:40000})
    await shot('welcome')
    await p.keyboard.press('Shift') // unlock the workshop audio on arrival
  }
  if(compact)await p.locator('#skip-signature').click()
  await p.locator('#desk.near [data-op=lesson]').waitFor({timeout:40000})
  await watch('desk')
  await hold(2000)
  await check('entry')
  await pick('lesson')
  await p.locator('#desk.near [data-op=verify]').waitFor()
  assert(job.delivery.lesson)
  const source=job.delivery.location
  const original=()=>readFileSync(join(source,'clock.js'),'utf8')
  await hold(1450)
  await check('lesson')
  if(!film&&!measure){
    await p.keyboard.press('h')
    await p.locator('#pip-guide:visible').waitFor()
    assert.match(await p.locator('#pip-guide').innerText(),/单独试机/)
    await shot('help')
    await p.keyboard.press('Escape')
  }
  await watch('test')
  await pick('verify')
  await gate('Check')
  assert(job.gate.manual)
  await check('verify')
  await pick('approve')
  await state('failed')
  assert.equal(job.turn,0)
  assert.match(job.project.test.log,/暂停后可以继续/)
  await hold(1300)
  await check('fault')
  await pick('tests')
  await p.locator('#reader[open] article').waitFor()
  assert.match(await p.locator('#reader article').innerText(),/2\/4 用例通过/)
  await hold(2200)
  await shot('red')
  await close()
  await pick('desk')
  await desk()
  await watch('repair')
  await hold(1600)
  await check('fix')
  await pick('start')
  await gate('send')
  await check('permission')
  await pick('approve')
  await state('approval')
  await gate('Check')
  assert(!job.gate.repair)
  assert.match(original(),/<= 2/)
  await check('recheck')
  await pick('diff')
  await click(p.locator('#reader[open] article summary').last())
  const patch=p.locator('#reader[open] .source-sheet[open] .source-code')
  await patch.locator('.plus').first().waitFor()
  assert(await patch.evaluate(pre=>{
    const view=pre.closest('article').getBoundingClientRect()
    return ['.minus','.plus'].every(key=>{
      const line=pre.querySelector(key).getBoundingClientRect()
      return line.top>=view.top&&line.bottom<=view.bottom
    })
  }),'Both sides of the first change should be visible on opening clock.js')
  await hold(2000)
  await shot('diff')
  await close()
  await gate('Check')
  await pick('approve')
  await state('complete')
  assert(job.project.test.ok)
  await hold(1300)
  await check('green')
  await pick('desk')
  await desk()
  await hold(1600)
  await check('receipt')
  await watch('startPreview')
  await pick('preview')
  await gate('Preview')
  assert(job.gate.compare)
  await check('preview-gate')
  await pick('approve')
  await canvas('after').waitFor()
  await canvas('before').waitFor()
  await different(false)
  await watch('compare')
  await hold(1400)
  await check('preview')
  await point(.746,.82)
  await wait(620)
  await point(.29,.695)
  await wait(1260)
  await point(.29,.695)
  await different(true)
  await wait(420)
  await shot('paused')
  await hold(1600)
  await point(.29,.695)
  await different(false)
  await wait(2940)
  await different(true)
  await shot('final-second')
  await different(false)
  await hold(1200)
  await shot('finished')
  if(snaps){
    await p.locator('#reader button[data-side=after]').click()
    await p.locator('#reader .size').click()
    await p.locator('#reader canvas[data-ready][width="1024"]').waitFor()
    await wait(320)
    await check('wide')
    await p.locator('#reader button[data-side=both]').click()
    await canvas('before').waitFor()
  }
  await watch('writeback')
  await click(p.locator('#reader [data-read=tests]'))
  assert.match(await p.locator('#reader article').innerText(),/Node 测试通过/)
  assert.match(await p.locator('#reader article').innerText(),/4\/4 用例通过/)
  await hold(1350)
  await shot('tests')
  await close()
  await desk()
  assert.match(original(),/<= 2/)
  await hold(950)
  await pick('deliver')
  await gate('Apply')
  await check('apply')
  await pick('approve')
  await state('complete')
  assert(job.project.applied)
  assert.match(original(),/<= 0/)
  await hold(1200)
  await pick('desk')
  await desk()
  await hold(1700)
  await check('delivered')
  await watch('delivered')
  if(snaps&&!compact){
    // Export only the four runnable files of this newly delivered fixture.
    // No project path, test log, original or backup goes in the example.
    const dir=join(out,'focus')
    mkdirSync(dir,{recursive:true})
    for(const name of ['index.html','clock.css','clock.js','app.js']){
      const text=readFileSync(join(source,name),'utf8')
      assert.equal(text,job.project.files.find(f=>f.name===name).after)
      writeFileSync(join(dir,name),text)
    }
    const page=await browser.newPage({viewport:{width:480,height:544},offline:true})
    try{
      await page.goto(pathToFileURL(join(dir,'index.html')).href)
      await page.locator('[data-seconds="5"]').click()
      await page.keyboard.press('Space')
      await page.keyboard.press('Space')
      assert.equal(await page.locator('#start').innerText(),'继续')
      await page.keyboard.press('Space')
      await page.getByText('00:01',{exact:true}).waitFor({timeout:6500})
      await page.screenshot({path:join(out,'clock.png')})
      await page.getByText('本轮完成',{exact:true}).waitFor({timeout:2300})
      assert.equal(await page.locator('#dial').innerText(),'00:00')
    }finally{await page.close()}
  }
  if(film){
    await p.keyboard.press('1')
    await wait(2200)
    await shot('home')
    await p.keyboard.press('w')
    await wait(2400)
  }else{
    await pick('eject')
    await pick('yes')
    await p.locator('[data-op=mount]').first().waitFor()
    assert(!job.delivery)
  }
  if(measure){
    report.intervals=await p.evaluate(()=>samples)
    report.stats={}
    for(const [name,frames] of Object.entries(report.intervals)){
      const sorted=frames.toSorted((a,b)=>a-b)
      const pct=q=>sorted[Math.ceil(q*frames.length)-1]
      report.stats[name]={n:frames.length,p50:pct(.5),p95:pct(.95),max:pct(1)}
    }
    console.table(report.stats)
  }
  assert.deepEqual(report.errors,[])
  assert(report.timing.delivered<300000)
  finished=true
}catch(e){
  console.log(report.errors,await p.locator('.near,#reader[open]').allInnerTexts().catch(()=>[]))
  await p.screenshot({path:join(out,'problem.png')}).catch(()=>{})
  throw e
}finally{
  writeFileSync(join(out,(film?'film':measure?'measure':compact?'compact':'play')+'.json'),JSON.stringify(report,null,2))
  try{if(video)await video.close(finished)}finally{await browser.close();app.close()}
}
