// Real browser playthrough with normal buttons, keyboard and world picking.
// Default run is completely offline. --fixture connects only to a fake local model.
// --live sends the isolated task to the operator's configured Claude Code.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {file} from '../src/page.mjs'
import {listen} from '../src/server.mjs'
import {codeProject} from '../src/claude.mjs'
import {localModels} from '../src/host.mjs'
import {seed,fixed} from '../src/beacon.js'
import {signalFixture} from './cli-lab/signal.mjs'
import {recorder} from './capture.mjs'
import {recording} from './rehearsals.mjs'
import {stationFor} from '../src/roles.js'

const option=k=>process.argv.includes('--'+k)
const live=option('live'),fixture=option('fixture'),example=live&&option('example-team')
const tour=option('tour')
if(tour&&!example&&!fixture)throw Error('Use --tour only with --fixture or --live --example-team.')
const consult=live&&(option('consult')||example)
const vanilla=live&&option('default')
if(vanilla&&consult)throw Error('Choose a single prompt.')
if(live&&fixture)throw Error('Choose a single mode.')
const source=live?'claude':fixture?'fixture':'rehearsal'
const target=file('evidence/p2/'+source+(tour?'-tour':example?'-desk':consult?'-team':vanilla?'-default':'')+'/')
mkdirSync(target,{recursive:true})
const dest=name=>fileURLToPath(new URL(name,target))
const model=live?localModels().defaultModel:'claude-sonnet-4-6'
if(live&&!/^auto\/deepseek-v4\.1-flash(?:\[1m\])?$/i.test(model))throw Error('Live test expects the approved default model.')
const states=[],timeline=[]
let accepted=fixed
let epoch
const stub=fixture?await signalFixture({ask:true,testTool:true,delayMs:570}):null
const dir=file('../.cache/paid/browser/')
const app=fixture||live?await listen({dir,models:{models:[model],defaultModel:model},observe:s=>{
  states.push(s)
  epoch??=performance.now()
  timeline.push({at:performance.now()-epoch,state:s})
},
  fixtureCli:fixture,fixture:fixture?()=>codeProject({root:stub.lab.cwd,model,env:stub.env,bin:stub.bin}):undefined}):null
const url=app?.origin||file('../Workshop.html').href
const view=option('full')?{width:1920,height:1080}:{width:1440,height:810}
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({viewport:view,offline:!app})
const errors=[],pictures=[]
const film=option('film')?await recorder(page,dest('PawOffice-'+source+'.mp4')):null
const startTime=performance.now()
let success=false
const linger=ms=>film?wait(ms):null
const wait=ms=>page.waitForTimeout(ms)
const key=k=>page.keyboard.press(k)
const shot=async(name,ms=0)=>{
  await wait(ms)
  await page.screenshot({path:dest(name+'.png')})
  const state=await page.evaluate(()=>({...document.body.dataset}))
  pictures.push({name,state,atMs:Math.round(performance.now()-startTime)})
  console.log(name,state.status,state.shot,state.pip,state.pipFlight)
}
const choose=(sel,timeout=13000)=>page.locator(sel).first().waitFor({state:'visible',timeout})
const hit=action=>page.locator('.near [data-op="'+action+'"]').first().click()
const guide=action=>page.locator('#pip-guide [data-guide="'+action+'"]').click()
const see=where=>choose('#'+where+'.near')
const expectStatus=status=>choose('body[data-status='+status+']',live?165000:32000)
async function milestone(status){
  await page.waitForFunction(status=>[status,'cancelled','failed','complete'].includes(document.body.dataset.status),status,{timeout:live?170000:32000})
  assert.equal(await page.locator('body').getAttribute('data-status'),status,states.at(-1)?.reason||'Unexpected terminal state')
}
const fail=message=>{console.warn(message);errors.push(message)}
page.on('pageerror',err=>fail(err.stack?.slice(0,480)||err.message))
page.on('console',msg=>{if(msg.type()==='error')fail(msg.text().slice(0,180))})
page.setDefaultTimeout(12000)
try{
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await choose('body[data-status=idle]',36000)
  assert.equal(await page.locator('body').getAttribute('data-source'),source)
  await film?.start()
  await shot('01-arrival',550)
  await choose('#voice b:text-is("皮普")')
  assert(await page.locator('#pip-guide').isHidden())
  await shot('02-guide',1480)
  await page.locator('[data-go=work]').click()
  await see('desk')
  assert(await page.locator('#desk .top').evaluate(e=>{
    const name=e.querySelector('.byline')
    return e.scrollWidth<=e.clientWidth+1&&name.offsetHeight<35
  }),'Clipped desk header')
  if(example){
    await hit('example')
    await wait(850)
    await hit('example')
    assert.match(await page.locator('#brief').inputValue(),/两位只读子代理/)
  }else if(live&&!vanilla){
    await page.locator('#brief').fill(consult?
      '雾港信标提前重启。请并行派两个前台子任务，scout 只读查 README.md 的规则，reviewer 只读检索 signal.js 的周期。主会话也读文件。修改前调用 AskUserQuestion 问“要修复信标吗？”，选项为“修复并验证”和“只看原因”。获选修复时只把 tick % 7 改为 tick % cycle.length，然后运行 mcp__harbor__test_signal。请用三句话说明原因、改动和验证。':
      '雾港信标提前重启。请让一位前台 scout 子代理只读复核规则，主会话也读取 signal.js。只把 tick % 7 改为 tick % cycle.length，然后运行 mcp__harbor__test_signal 并说明原因。')
  }
  await shot('03-desk',430)
  await linger(2160)
  await hit('start')
  await shot('04-escort',1170)
  await see('halo')
  await shot('05-send',890)
  assert(!states.some(s=>s.calls.length))
  if(tour){
    await key('h')
    await choose('#pip-guide [data-guide="sample"]')
    await shot('05-scope',500)
    await linger(1600)
    await guide('sample')
    await choose('#reader')
    await shot('05-before',310)
    assert((await page.locator('#reader pre').first().textContent()).includes('tick % 7'))
    await linger(1800)
    await key('Escape')
    await page.locator('#reader').waitFor({state:'hidden'})
    assert.equal(states.at(-1).started,false)
  }
  await linger(2070)
  await hit('approve')
  await milestone('working')
  if(live&&film)for(let i=0;i<32&&!states.at(-1)?.children.length&&states.at(-1)?.status==='working';i++)await wait(250)
  await shot('06-crew',2470)
  if(await page.locator('#halo.near .seat').count())await hit('back')
  await wait(1400)
  const activeSeat=stationFor(states.at(-1)?.children.find(c=>c.status==='running'&&c.role)?.role)
  if(live&&film&&activeSeat){
    await key('h')
    await wait(650)
    if(await page.locator('#pip-guide [data-guide="'+activeSeat.shot+'"]').isVisible())await guide(activeSeat.shot)
    else if(await page.locator('#pip-guide[data-kind=work]').isVisible())await key('h')
    await wait(1730)
    await shot('06-scout',2120)
    await wait(1430)
    await key('1')
    await wait(1480)
  }
  if(fixture||consult){
    await milestone('question')
    await shot('07-question',1800)
    await page.locator('[data-go=work]').click()
    await see('halo')
    await shot('08-answer',320)
    const questions=states.at(-1).gate.questions
    assert.equal(questions.length,1)
    const options=questions[0].options.map(o=>o.label)
    let response=consult?options.indexOf('修复并验证'):0
    if(example){
      console.log('Question:',questions[0].question,options)
      // Only a single unambiguous repair choice may be selected in this
      // opt-in demonstration. It never grants any write.
      const choices=options.filter(t=>/修复|修好/.test(t)&&!/[否不别先仅只拒缓放]/.test(t))
      assert.equal(choices.length,1)
      response=options.indexOf(choices[0])
    }
    assert(response>=0)
    await page.locator('#halo input[value="'+response+'"]').check()
    if(tour){
      await key('h')
      await choose('#pip-guide [data-guide="question"]')
      await shot('08-hint',380)
      await linger(1300)
      await guide('question')
      await choose('#reader .full-question')
      await shot('08-details',320)
      assert.equal(await page.locator('#reader .full-question').textContent(),questions[0].question)
      await linger(2370)
      await key('Escape')
      await page.locator('#reader').waitFor({state:'hidden'})
      assert(await page.locator('#halo input[value="'+response+'"]').isChecked())
    }
    await linger(1250)
    await hit('approve')
    await key('1')
  }
  await milestone('approval')
  await shot('09-summon',430)
  await shot('10-wait',2160)
  if(app){
    const s=states.at(-1)
    assert.equal(s.project.files[0].after,seed)
    assert.equal(s.gate.file,'signal.js')
    if(example&&s.gate.preview.after===seed.replace('tick % 7','tick % 8'))accepted=s.gate.preview.after
    assert.equal(s.gate.preview.after,accepted)
  }
  await page.locator('[data-go=work]').click()
  await see('halo')
  await shot('11-edit',880)
  await linger(2150)
  if(tour){
    await key('h')
    await choose('#pip-guide [data-guide="diff"]')
    await shot('11-hint',300)
    await linger(1800)
    await guide('diff')
  }else await hit('diff')
  await choose('#kinescope #reader[open]')
  await shot('12-diff',430)
  await linger(1800)
  await key('Escape')
  await page.locator('#reader').waitFor({state:'hidden'})
  await hit('approve')
  await key('1')
  await milestone('complete')
  await shot('13-done',2560)
  await page.locator('[data-go=work]').click()
  await see('desk')
  await shot('13-receipt',450)
  await hit('results')
  await choose('#reader')
  await shot('14-summary',430)
  await linger(3300)
  await page.locator('[data-read=tests]').click()
  assert.match(await page.locator('#reader article').innerText(),/4 \/ 4/)
  await shot('15-tests',260)
  await linger(2300)
  await page.locator('[data-read=record]').click()
  await shot('16-record',260)
  await linger(2100)
  if(example){
    await page.locator('[data-read=sample]').click()
    assert.equal((await page.locator('#reader pre').first().textContent()).trim(),accepted.trim())
    await shot('16-files',500)
    await linger(2200)
  }
  await key('Escape')
  await choose('body:not(.reading)')
  await key('8')
  await shot('17-bench',2970)
  await linger(1140)
  await key('3')
  await see('halo')
  await hit('screen')
  await choose('#kinescope[data-mode=beacon]')
  await wait(1730)
  await page.waitForFunction(()=>['0','2','4'].includes(document.querySelector('#kinescope')?.dataset.tick))
  await shot('17-beacon')
  await linger(3700)
  await key('1')
  await shot('18-home',2500)
  if(app){
    const s=states.at(-1)
    assert.equal(s.project.files[0].after,accepted)
    assert.equal(s.project.test.hash,s.project.files[0].hash)
    assert(s.calls.some(c=>['Edit','Write'].includes(c.kind)&&c.status==='done'))
    if(consult)assert(s.children.filter(c=>c.status==='done').length>=2)
    console.log('CLI',s.session,s.usage,s.children.map(c=>[c.role,c.status]))
    const {defaultModel,models,config,...safe}=s
    writeFileSync(dest('replay.json'),JSON.stringify(recording(timeline,source)))
    writeFileSync(dest('run.json'),JSON.stringify({model,transitions:states.map(s=>[s.seq,s.status,s.gate?.kind]),...safe},null,2))
  }
  assert.deepEqual(errors,[])
  success=true
} catch(e){
  await shot('error')
  console.error((await page.locator('#bootStep').textContent()),states.at(-1)?.reason)
  console.log(states.at(-1)?.calls?.map(c=>[c.kind,c.status,c.note]),states.at(-1)?.usage)
  throw e
} finally {
  writeFileSync(dest('pictures.json'),JSON.stringify({source,view,errors,pictures},null,2))
  try{await film?.close(success)}finally{await browser.close()}
  app?.close()
  stub?.close()
}
