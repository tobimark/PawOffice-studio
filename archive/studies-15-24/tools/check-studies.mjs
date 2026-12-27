// Inspect the actual offline bench. Measure before taking any pictures or sound.
import {chromium} from 'playwright'
import {file,hash} from '../src/page.mjs'
import {studies} from '../src/studies.js'
import {fileURLToPath} from 'node:url'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const dest=file('evidence/studies/'),html=file('../Character-Atlas.html')
mkdirSync(dest,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
const viewport={width:1920,height:1080}
const page=await browser.newPage({offline:true,viewport})
const report={sha256:hash(readFileSync(html)),viewport,browser:browser.version(),timing:{},shots:{},errors:[],passed:false}
page.on('pageerror',e=>report.errors.push(e.message))
page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url())})
page.on('console',e=>{if(e.type()==='error')report.errors.push(e.text().slice(-500))})
const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
const wait=()=>page.waitForSelector('#wait',{state:'hidden',timeout:55000})
const rows=page.locator('#roster button:visible')
const name=()=>page.locator('body').getAttribute('data-name')
const active=k=>page.locator('#'+k).getAttribute('aria-pressed')
const shot=async (id,clip)=>{
  await page.mouse.move(1,1);await settle()
  return hash(await page.screenshot({clip,path:id?fileURLToPath(new URL(id+'.png',dest)):undefined}))
}
const seek=async n=>page.locator('#position').fill(String(n))
const samples={Brine:145,Poppy:39,Wick:115,Koi:71,Manta:0,Nautilus:125,Sprocket:150,Iris:196,Bud:139,Orrery:139}
try{
  await page.goto(html.href+'#Brine');await wait()
  assert.equal(await rows.count(),10)
  assert.equal(await name(),'Brine')
  const box=await page.locator('#turntable').boundingBox()
  report.canvas=box
  const crop={x:Math.round(box.x+box.width/2)-570,y:68,width:1140,height:Math.floor(box.height)-72}
  for(const [i,{id}] of studies.entries()){
    await rows.nth(i).click()
    await page.waitForTimeout(650)
    const times=await page.evaluate(()=>new Promise((resolve,reject)=>{
      const samples=[]
      requestAnimationFrame(function tick(time){
        if(document.hidden||document.body.dataset.playing!=='true')return reject(Error('Playback stopped'))
        samples.push(time)
        if(time-samples[0]>=4600)resolve(samples)
        else requestAnimationFrame(tick)
      })
    }))
    const intervals=times.slice(1).map((x,i)=>+(x-times[i]).toFixed(3)),sorted=intervals.toSorted((a,b)=>a-b)
    const pct=q=>sorted[Math.ceil(q*sorted.length)-1]
    const stats={frames:intervals.length,p50:pct(.5),p95:pct(.95),p99:pct(.99),max:pct(1)}
    console.log(id,stats)
    report.timing[id]={...stats,intervals}
  }
  for(const [i,{id}] of studies.entries()){
    await rows.nth(i).click();assert.equal(await name(),id)
    const n=samples[id]
    await seek(n)
    report.shots[id]={frame:n,hash:await shot(id,crop)}
    await seek(269);await seek(n)
    assert.equal(await shot(null,crop),report.shots[id].hash,id+' rewind')
    if(id==='Wick')await shot('bench')
    for(const view of ['side','rear','closeup']){
      await page.click('#'+view)
      await shot(id+'-'+view,crop)
    }
  }
  await page.click('#keep')
  assert.equal(await active('keep'),'true')
  await page.keyboard.press('Space')
  assert.equal(await active('keep'),'true','Space after a mouse click cleared the mark')
  assert.equal(await page.locator('body').getAttribute('data-playing'),'true')
  await page.locator('#archive').focus()
  await page.keyboard.press('Space')
  assert.equal(await active('archive'),'true')
  await page.click('#keep')
  await rows.nth(0).click()
  await page.click('#archive')
  await page.reload();await wait()
  assert.equal(await active('archive'),'true')
  await page.click('#keep')
  assert.equal(await active('archive'),'false')
  await page.click('#keep')
  assert.equal(await active('keep'),'false')
  await rows.nth(9).click()
  assert.equal(await active('keep'),'true')
  await page.click('#keep')
  await page.click('#tour')
  await seek(269)
  await page.click('#play')
  await page.waitForFunction(()=>document.body.dataset.name==='Brine')
  assert.equal(await active('tour'),'true')
  await page.click('#clips [data-clip=idle]')
  assert.equal(await active('tour'),'false')
  await rows.nth(6).click()
  await page.click('#regular')
  assert.equal(await rows.count(),14)
  assert.equal(await name(),'Mica')
  await rows.nth(12).click();await page.click('#styleSwitch')
  await page.click('#studies')
  assert.equal(await name(),'Sprocket')
  assert(await page.locator('#styleSwitch').isHidden())
  await page.setViewportSize({width:960,height:600})
  await seek(150);await shot('compact')
  await page.setViewportSize({width:1366,height:768})
  await rows.nth(9).click();await seek(139);await shot('laptop')
  assert.deepEqual(report.errors,[])
  report.passed=true
  console.log('Checked 10 studies, local marks, tour, shelves and three window sizes.')
}finally{
  writeFileSync(new URL('checks.json',dest),JSON.stringify(report,null,2)+'\n')
  await browser.close()
}
