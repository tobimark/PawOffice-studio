import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'
import {file,hash,models} from '../src/page.mjs'
import {gunzipSync} from 'node:zlib'

const html = file('../PawOffice-Intro.html')
const dest = file('evidence/intro/')
mkdirSync(dest,{recursive:true})
const release = readFileSync(html)
const asset = release.toString().match(/const PIP_ASSET="([^"]+)"/)[1]
assert.equal(hash(gunzipSync(Buffer.from(asset,'base64'))),hash(readFileSync(file(models.Pip+'.glb'))))

const viewport = {width:1920,height:1080}
const browser = await chromium.launch({channel:'chrome',headless:true})
const page = await browser.newPage({viewport,offline:true})
const report = {viewport,browser:browser.version(),sha256:hash(release),errors:[]}
page.on('pageerror',e=>report.errors.push(e.message))
page.on('console',m=>{if(m.type()==='error') report.errors.push(m.text())})
page.on('request',r=>{if(/^https?:/.test(r.url())) report.errors.push(r.url())})
const replay = page.getByRole('button',{name:'重播皮普的签名'})
const shot = name => page.screenshot({path:fileURLToPath(new URL(name+'.png',dest))})
try {
  await page.goto(html.href)
  await replay.waitFor()
  await page.mouse.move(60,60)
  await page.waitForTimeout(400)
  const left = await replay.screenshot()
  await page.mouse.move(1840,840)
  await page.waitForTimeout(400)
  const right = await replay.screenshot()
  assert.notEqual(hash(left),hash(right))
  // At 1080p the pen tip reaches below the old circular hit area.
  await page.mouse.click(1450,540)
  await replay.waitFor({state:'hidden'})
  // Sample one replay in real time, without a recorder or screenshots.
  const intervals = await page.evaluate(()=>new Promise(resolve=>{
    const samples = []
    let prior
    requestAnimationFrame(function tick(now){
      if (prior!==undefined) samples.push(now-prior)
      prior = now
      if (document.querySelector('button').hidden) requestAnimationFrame(tick)
      else resolve(samples)
    })
  }))
  const sorted = intervals.toSorted((a,b)=>a-b)
  const pct = q => +sorted[Math.ceil(q*sorted.length)-1].toFixed(2)
  report.raf = {frames:intervals.length,p50ms:pct(.5),p95ms:pct(.95),maxMs:pct(1),intervals}
  console.log('Chrome 1080p',intervals.length,pct(.5),pct(.95),pct(1))
  await page.mouse.move(960,540)
  await page.waitForTimeout(400)
  await shot('final')
  await page.keyboard.press('Space')
  await replay.waitFor({state:'hidden'})
  await page.waitForTimeout(1120)
  await shot('badges')
  // The title must stay hidden during the throw, including its left outline.
  const firstColumn = await page.screenshot({clip:{x:295,y:510,width:22,height:200}})
  const blankPaper = await page.screenshot({clip:{x:100,y:510,width:22,height:200}})
  assert.equal(hash(firstColumn),hash(blankPaper))
  await page.emulateMedia({reducedMotion:'reduce'})
  await replay.waitFor()
  await page.setViewportSize({width:974,height:734})
  await page.reload()
  await replay.waitFor({timeout:4000})
  await shot('window')
  await page.setViewportSize({width:390,height:844})
  await page.reload()
  await replay.waitFor({timeout:4000})
  await shot('portrait')
  const rect = await replay.boundingBox()
  assert(rect.x>0 && rect.x+rect.width<=390 && rect.y>0 && rect.y+rect.height<=844)
  assert.deepEqual(report.errors,[])
  report.passed = true
} finally {
  await browser.close()
  writeFileSync(new URL('report.json',dest),JSON.stringify(report,null,2)+'\n')
}
