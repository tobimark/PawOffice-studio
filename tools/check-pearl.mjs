// Run against the built offline atlas. Measure before any screenshots, zoom or audio.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {file,hash} from '../src/page.mjs'

const html=file('../Character-Atlas.html'),dir=file('evidence/pearl/')
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
const viewport={width:1920,height:1080}
const page=await browser.newPage({offline:true,viewport})
const report={sha256:hash(readFileSync(html)),browser:browser.version(),viewport,errors:[],passed:false}
page.on('pageerror',e=>report.errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(-900))})
page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url())})
const button=id=>page.locator('#'+id)
const frame=async()=>Number(await button('position').inputValue())
const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
const save=(name,data)=>writeFileSync(new URL(name+'.json',dir),JSON.stringify(data,null,2)+'\n')

async function measure(){
  await page.waitForTimeout(1500)
  const times=await page.evaluate(()=>new Promise((resolve,reject)=>{
    const samples=[]
    function tick(t){
      if(document.hidden||document.body.dataset.playing!=='true')return reject(Error('Playback interrupted'))
      samples.push(t)
      if(t-samples[0]>=10000)resolve(samples)
      else requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }))
  const intervals=times.slice(1).map((t,i)=>t-times[i])
  const sorted=intervals.toSorted((a,b)=>a-b)
  const pct=q=>+sorted[Math.ceil(q*sorted.length)-1].toFixed(2)
  report.raf={frames:intervals.length,elapsedMs:times.at(-1)-times[0],p50ms:pct(.5),p95ms:pct(.95),p99ms:pct(.99),maxMs:pct(1)}
  save('frames',{...report.raf,intervals})
  console.log('Pearl rAF',report.raf)
}

try{
  await page.goto(html.href+'#Pearl')
  await page.waitForSelector('#wait',{state:'hidden',timeout:55000})
  const body=page.locator('body')
  assert.equal(await body.getAttribute('data-name'),'Pearl')
  const pearl=await page.locator('#roster button').evaluateAll(rows=>rows.findIndex(el=>el.ariaPressed==='true'))
  assert(pearl>=0)
  const canvas=await button('turntable').boundingBox()
  report.canvas=canvas
  const clip={x:Math.round(canvas.x+canvas.width/2)-360,y:canvas.y,width:720,height:Math.floor(canvas.height)-4}
  const photo=async(name,full=false)=>{
    await settle()
    const path=fileURLToPath(new URL(name+'.png',dir))
    return hash(await page.screenshot({path,clip:full?undefined:clip}))
  }
  await measure()
  await page.keyboard.press('Space')
  assert.equal(await body.getAttribute('data-playing'),'false')
  const paused=await frame()
  await page.waitForTimeout(175)
  assert.equal(await frame(),paused)
  const total=Number(await button('position').getAttribute('max'))
  const marker=Math.floor(total*.3)
  const seek=async n=>{
    await button('position').fill(String(n))
    assert.equal(await frame(),n)
    assert.equal(await body.getAttribute('data-playing'),'false')
  }
  await seek(marker)
  const atMarker=await photo('model')
  await page.keyboard.press('ArrowRight')
  assert.equal(await frame(),marker+1)
  await page.keyboard.press('ArrowLeft')
  assert.equal(await frame(),marker)
  await seek(Math.floor(total*.8))
  assert.notEqual(await photo('later'),atMarker,'No visible animation')
  await seek(marker)
  assert.equal(await photo('rewound'),atMarker,'Pose changed after backwards seek')
  await page.keyboard.press('Space')
  await page.waitForFunction(n=>Number(document.querySelector('#position').value)!==n,marker)
  await photo('view',true)
  await seek(marker)
  for(const view of ['rear','side','front']){
    await button(view).click()
    await photo(view)
  }
  await page.mouse.move(clip.x+clip.width/2,clip.y+clip.height/2)
  await page.mouse.wheel(0,-695)
  await photo('detail')
  await button('closeup').click()
  await seek(Math.floor(total*.095))
  await photo('closeup')
  const rows=page.locator('#roster button')
  await rows.nth(pearl===0?1:0).click()
  assert.notEqual(await body.getAttribute('data-name'),'Pearl')
  assert(await button('closeup').isHidden())
  await rows.nth(pearl).click()
  assert.equal(await body.getAttribute('data-name'),'Pearl')
  assert.equal(await body.getAttribute('data-playing'),'true')
  await seek(marker)
  assert.equal(await photo('returned'),atMarker,'Pose changed after roster switch')
  report.seek={total,marker}

  // Tee the real preview output into a meter, leaving its original route intact.
  await page.evaluate(()=>{
    const connect=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(dest,...args){
      if(dest===this.context.destination){
        const meter=window.pearlMeter=this.context.createAnalyser()
        connect.call(this,meter)
        AudioNode.prototype.connect=connect
      }
      return connect.call(this,dest,...args)
    }
  })
  await button('listen').click()
  assert.equal(await button('listen').getAttribute('aria-pressed'),'true')
  report.peak=await page.evaluate(async()=>{
    const meter=window.pearlMeter,buffer=new Float32Array(meter.fftSize)
    let peak=0
    for(let i=0;i<30;i++){
      meter.getFloatTimeDomainData(buffer)
      for(const v of buffer)peak=Math.max(peak,Math.abs(v))
      await new Promise(r=>setTimeout(r,30))
    }
    return peak
  })
  assert(report.peak>.00015&&report.peak<.95,'Preview silent or clipping')
  await button('listen').click()
  assert.equal(await button('listen').getAttribute('aria-pressed'),'false')
  assert(await button('turntable').evaluate(el=>!el.getContext('webgl2').isContextLost()))
  assert.deepEqual(report.errors,[])
  report.passed=true
  console.log('Pearl checked, audio peak',report.peak)
}catch(err){
  report.errors.push(err.message)
  throw err
}finally{
  save('checks',report)
  await browser.close()
}
