// Real Chrome boot, with no provider calls. The worker clock is measured in
// a separate run so screenshots do not contaminate the frame intervals.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {listen} from '../src/server.mjs'
import {file} from '../src/page.mjs'

const out=resolve('src/evidence/first-shift')
mkdirSync(out,{recursive:true})
const app=await listen({models:{models:[],defaultModel:''},dir:file('../.cache/first-shift/')})
const browser=await chromium.launch({channel:'chrome'})
const report={browser:browser.version(),viewport:{width:1920,height:1080},errors:[],posts:[],visits:[]}
async function visit(name,options={}){
  const p=await browser.newPage({viewport:report.viewport,...options})
  p.setDefaultTimeout(30000)
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
  p.on('request',r=>{if(r.method()==='POST')report.posts.push(new URL(r.url()).pathname)})
  let workers=0,writing
  p.on('worker',w=>{
    workers++
    if(name==='clock')writing=w.evaluate(()=>new Promise(resolve=>{
      // Only the moving pen. The medals deliberately hold their pose while
      // the room compiles. Include that wait in the reported boot time.
      self.addEventListener('message',({data})=>{
        if(!data.sign)return
        const samples=[]
        let start,last
        requestAnimationFrame(function tick(t){
          start??=t
          if(last)samples.push(t-last)
          last=t
          if(t-start<5650)requestAnimationFrame(tick)
          else resolve(samples)
        })
      })
    }))
  })
  if(name==='unsupported')await p.addInitScript(()=>{delete HTMLCanvasElement.prototype.transferControlToOffscreen})
  await p.goto(app.origin+'/#project',{waitUntil:'commit'})
  const shot=async key=>p.screenshot({path:join(out,key+'.png')})
  const skip=p.locator('#skip-signature')
  const peer=name==='peer'
  const desk=p.locator('#desk.near [data-op='+(peer?'verify':'lesson')+']')
  const omit=name==='reduce'||name==='unsupported'
  if(!omit)await skip.waitFor()
  if(peer){
    // A different tab selects the local lesson before the room is ready.
    // The old idle state must never displace it or play the greeting.
    const res=await fetch(app.origin+'/command',{method:'POST',headers:{origin:app.origin,'Content-Type':'application/json'},
      body:JSON.stringify({action:'mount',kind:'lesson',seq:0})})
    assert.equal(res.status,204)
  }
  if(name==='clock'){
    if(!writing)await p.waitForEvent('worker')
    const intervals=await writing
    const sorted=intervals.toSorted((a,b)=>a-b)
    const pct=q=>+sorted[Math.ceil(q*sorted.length)-1].toFixed(2)
    report.signature={frames:sorted.length,p50:pct(.5),p95:pct(.95),max:pct(1),intervals}
    console.log('worker clock',sorted.length,pct(.5),pct(.95),pct(1))
  }
  if(name==='look'){
    await p.locator('#load canvas.ink').waitFor()
    await p.waitForTimeout(880)
    await shot('badges')
    await p.waitForFunction(()=>document.querySelector('#bootStep').textContent==='工坊就绪')
    await p.waitForTimeout(2390)
    await shot('signature')
    await p.waitForTimeout(2280)
    await shot('stamp')
  }
  if(name==='skip')await p.keyboard.press('Escape')
  if(name==='hold'){
    await p.waitForFunction(()=>['准备光影','校准玻璃反射','校准线路','工坊就绪'].includes(document.querySelector('#bootStep').textContent))
    await p.keyboard.press('Space')
    await skip.waitFor({state:'hidden'})
    assert.equal(await p.evaluate(()=>document.querySelector('#load').classList.contains('signing')),false)
  }
  if(name==='click')await skip.click()
  if(['look','clock','early','help'].includes(name)){
    await p.locator('#voice:visible').filter({hasText:'欢迎'}).waitFor()
    assert.equal(await p.locator('body').getAttribute('data-weather'),'sun')
    if(name==='look'){await p.waitForTimeout(560);await shot('welcome')}
    if(name==='help'){
      await p.keyboard.press('h')
      await p.locator('#pip-guide:visible').waitFor()
      await p.waitForTimeout(2200)
      assert.equal(await p.locator('body').getAttribute('data-shot'),'room')
      await p.keyboard.press('Escape')
    }
    if(name==='early'||name==='help')await p.keyboard.press('2')
  }
  await desk.waitFor()
  if(peer)assert.equal(await p.locator('body').getAttribute('data-source'),'lesson')
  assert.equal(workers,omit?0:1)
  assert.equal(p.workers().length,0)
  assert(await p.locator('#load').isHidden())
  assert.equal(await p.locator('body').getAttribute('data-status'),'idle')
  report.visits.push({name,ms:Math.round(await p.evaluate(()=>performance.now()))})
  if(name==='look'){
    await shot('desk')
    await p.reload()
    await desk.waitFor()
    assert.equal(workers,1)
    report.visits.push({name:'reload',ms:Math.round(await p.evaluate(()=>performance.now()))})
  }
  await p.close()
}
try{
  await visit('look')
  await visit('skip')
  await visit('hold')
  await visit('click',{viewport:{width:960,height:600}})
  await visit('reduce',{reducedMotion:'reduce'})
  await visit('unsupported')
  await visit('early')
  await visit('help')
  await visit('clock')
  await visit('peer')
  assert.deepEqual(report.posts,[])
  assert.deepEqual(report.errors,[])
  console.log(report.visits)
}finally{
  console.log(report.errors)
  writeFileSync(join(out,'opening.json'),JSON.stringify(report,null,2))
  await browser.close()
  app.close()
}
