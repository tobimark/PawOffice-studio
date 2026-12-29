// Offline UI regression: the injected adapter deliberately misses one bug,
// then consumes the real check output. Never call a model from this script.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {listen} from '../src/server.mjs'
import {deliveryMount} from '../src/delivery.mjs'

const base=resolve('.cache/delivery-browser'),out=resolve('src/evidence/delivery')
mkdirSync(out,{recursive:true})
const errors=[]
let job,attempt=0
const mount=deliveryMount({base,async execute({bench,resume},{report,brief}){
  const retry=!!attempt++
  assert.equal(retry,resume)
  if(retry)assert.match(brief,/暂停后可以继续/)
  const file=retry?'app.js':'clock.js'
  const entry=bench.inspect().files.find(f=>f.name===file)
  const text=retry?entry.after.replace("timer ? '暂停' : '开始'","timer ? '暂停' : paused ? '继续' : '开始'"):entry.after.replace('seconds <= 2','seconds <= 0')
  const proof=bench.checkTool('Write',{file_path:file,content:text})
  assert(proof.ok,proof.reason)
  const call={kind:'Edit',actor:'Mica',id:'edit-'+attempt,status:'running',label:file,origin:'host'}
  report({status:'working',children:[],calls:[call]})
  await new Promise(ok=>setTimeout(ok,1250))
  writeFileSync(join(bench.cwd,file),text)
  const project=bench.inspect()
  assert.equal(project.hash,proof.nextTreeHash)
  report({children:[],calls:[{...call,status:'done'}],project,status:'working'})
  return {hash:project.hash,summary:'已在工作副本中修改 '+file+'。'}
}})
const app=await listen({models:{models:[],defaultModel:''},mount,fixture(){throw Error('no CLI')},observe(s){job=s}})
const browser=await chromium.launch({channel:'chrome',headless:true})
const p=await browser.newPage({viewport:{width:1920,height:1080}})
p.setDefaultTimeout(12500)
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
const wait=ms=>p.waitForTimeout(ms)
const shot=async name=>{await wait(350);await p.screenshot({path:join(out,name+'.png')});console.log(name,job?.status,job?.gate?.kind)}
const pick=async key=>{await p.locator('.near [data-op="'+key+'"]').first().click();await wait(220)}
const status=key=>p.locator('body[data-status="'+key+'"]').waitFor({timeout:45000})
const gate=async()=>{await p.locator(':is(#halo,#orderHost).near [data-ready]').waitFor()}
const focus=async (k,id)=>{await p.keyboard.press(k);await p.locator('#'+id+'.near').waitFor();await wait(400)}
const read=async(key,pattern)=>{
  await pick(key)
  const page=p.locator('#reader[open] article')
  await page.waitFor()
  await wait(500)
  assert.match(await page.innerText(),pattern)
  if(key==='diff'){
    await page.locator('summary').first().click()
    await page.locator('.source-sheet[open] small').first().waitFor()
  }
  await shot(key)
  await p.keyboard.press('Escape')
  await p.locator('#reader[open]').waitFor({state:'hidden'})
  await wait(450)
}
try{
  await p.goto(app.origin+'/#project')
  await status('idle')
  await p.locator('#desk.near [data-op=demo]').waitFor()
  await wait(400)
  await p.evaluate(()=>{window.intervals=[];let prev;requestAnimationFrame(function step(t){if(prev)intervals.push(t-prev);prev=t;requestAnimationFrame(step)})})
  await shot('load')
  await pick('demo')
  await p.waitForFunction(()=>document.querySelector('#brief')?.value.includes('专注钟'))
  await shot('project')
  const source=job.delivery.location
  await pick('verify')
  await gate()
  assert(job.gate.manual)
  await shot('preflight')
  await pick('approve')
  await status('failed')
  assert.equal(job.turn,0)
  assert.equal(attempt,0)
  assert.match(job.project.test.log,/暂停后可以继续/)
  await focus('2','desk')
  assert.match(await p.locator('#brief').inputValue(),/专注钟/)
  await pick('start')
  await gate()
  await shot('send')
  await pick('approve')
  await status('approval')
  await focus('3','halo')
  await gate()
  assert.equal(job.gate.kind,'Check')
  await shot('check')
  await pick('approve')
  await p.waitForFunction(()=>document.querySelector('#halo')?.textContent.includes('完成后回桌'))
  await gate()
  assert.equal(job.gate.repair,false)
  assert.equal(job.project.test,null)
  await read('diff',/2 份改动/)
  await gate()
  await pick('approve')
  await status('complete')
  assert(job.project.test.ok)
  assert.match(readFileSync(join(source,'clock.js'),'utf8'),/<= 2/)
  await focus('2','desk')
  await shot('receipt')
  await pick('deliver')
  await gate()
  assert.equal(job.gate.kind,'Apply')
  await shot('writeback')
  await read('tests',/4\/4/)
  await gate()
  await pick('approve')
  await status('complete')
  assert(job.project.applied)
  assert.match(readFileSync(join(source,'clock.js'),'utf8'),/<= 0/)
  await focus('2','desk')
  await shot('delivered')
  const timings=await p.evaluate(()=>intervals)
  timings.sort((a,b)=>a-b)
  const stats={frames:timings.length,median:timings[Math.floor(timings.length*.5)],p95:timings[Math.floor(timings.length*.95)],max:timings.at(-1)}
  console.log('1080p rAF with screenshots',stats)
  writeFileSync(join(out,'frames.json'),JSON.stringify(stats,null,2))
  await pick('eject')
  await pick('yes')
  await p.locator('[data-op="mount"]').first().waitFor()
  assert(!job.delivery)
  await p.goto(pathToFileURL(join(source,'index.html')).href)
  // A pause before the first tick is still a pause.
  await p.keyboard.press('Space')
  await p.keyboard.press('Space')
  assert.equal(await p.locator('#start').textContent(),'继续')
  assert.equal(await p.locator('#dial').textContent(),'25:00')
  await p.locator('[data-seconds="5"]').click()
  assert.equal(await p.locator('#start').textContent(),'开始')
  await p.locator('#start').click()
  await p.waitForFunction(()=>document.querySelector('#dial').textContent==='00:04')
  await p.locator('#start').click()
  assert.equal(await p.locator('#start').textContent(),'继续')
  await shot('clock')
  await p.locator('#start').click()
  await p.waitForFunction(()=>document.querySelector('#dial').textContent==='00:01')
  await p.waitForFunction(()=>document.querySelector('#label').textContent==='本轮完成')
  assert.deepEqual(errors,[])
  console.log('delivery OK, no model, real verifier, 2 attempts')
}catch(e){
  console.log(job?.status,job?.reason,job?.mountError,await p.locator('.near').allInnerTexts().catch(()=>[]))
  await shot('problem').catch(()=>{})
  throw e
}finally{await browser.close();app.close()}
