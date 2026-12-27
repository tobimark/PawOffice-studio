// Exercise the release atlas, with the performance run isolated from screenshots and audio.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'
import {file,hash} from '../src/page.mjs'

const html=file('../Character-Atlas.html'),dir=file('evidence/rotor/')
mkdirSync(dir,{recursive:true})
const save=(name,data)=>writeFileSync(new URL(name+'.json',dir),JSON.stringify(data,null,2)+'\n')
const viewport={width:1920,height:1080}
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({offline:true,viewport})
const report={sha256:hash(readFileSync(html)),browser:browser.version(),viewport,poses:{},clips:{},errors:[],passed:false}
page.on('pageerror',e=>report.errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(-900))})
page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url())})
const el=id=>page.locator('#'+id)
const state=name=>page.locator('body').getAttribute('data-'+name)
const rows=page.locator('#roster button')
const frame=async()=>Number(await el('position').inputValue())
const total=async()=>Number(await el('position').getAttribute('max'))
const seek=async n=>{
  await el('position').fill(String(n))
  assert.equal(await frame(),n)
  assert.equal(await state('playing'),'false')
}
async function photo(name,clip){
  await page.mouse.move(1,1)
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  const path=name?fileURLToPath(new URL(name+'.png',dir)):undefined
  return hash(await page.screenshot({path,clip}))
}

async function measure(){
  await page.waitForTimeout(1200)
  const times=await page.evaluate(()=>new Promise((resolve,reject)=>{
    const samples=[]
    requestAnimationFrame(function tick(t){
      if(document.hidden||document.body.dataset.playing!=='true')return reject(Error('Playback interrupted'))
      samples.push(t)
      if(t-samples[0]>=10000)resolve(samples)
      else requestAnimationFrame(tick)
    })
  }))
  const intervals=times.slice(1).map((t,i)=>t-times[i])
  const sorted=intervals.toSorted((a,b)=>a-b)
  const pct=q=>+sorted[Math.ceil(q*sorted.length)-1].toFixed(2)
  report.raf={frames:intervals.length,elapsedMs:times.at(-1)-times[0],
    p50ms:pct(.5),p95ms:pct(.95),p99ms:pct(.99),maxMs:pct(1)}
  save('frames',{...report.raf,intervals})
  console.log('Rotor rAF',report.raf)
}

async function audition(){
  // Record just the browser preview on a parallel branch of the Web Audio graph.
  await page.evaluate(()=>{
    const connect=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(dest,...args){
      if(dest===this.context.destination){
        AudioNode.prototype.connect=connect
        const meter=this.context.createAnalyser(),copy=this.context.createMediaStreamDestination()
        this.connect(meter)
        meter.connect(copy)
        const recorder=new MediaRecorder(copy.stream,{mimeType:'audio/webm;codecs=opus'})
        const chunks=[],data=new Float32Array(meter.fftSize)
        recorder.ondataavailable=e=>chunks.push(e.data)
        let peak=0
        const timer=setInterval(()=>{
          meter.getFloatTimeDomainData(data)
          for(const v of data)peak=Math.max(peak,Math.abs(v))
        },20)
        recorder.start()
        window.finishPreview=()=>new Promise(resolve=>{
          clearInterval(timer)
          recorder.onstop=()=>{
            const reader=new FileReader()
            reader.onload=()=>resolve({peak,base64:reader.result.split(',')[1]})
            reader.readAsDataURL(new Blob(chunks))
          }
          recorder.stop()
        })
      }
      return connect.call(this,dest,...args)
    }
  })
  await el('listen').click()
  assert.equal(await el('listen').getAttribute('aria-pressed'),'true')
  await page.waitForTimeout(1600)
  const {peak,base64}=await page.evaluate(()=>window.finishPreview())
  assert(base64.length>0,'Missing preview recording')
  writeFileSync(new URL('preview.webm',dir),Buffer.from(base64,'base64'))
  report.peak=peak
  assert(peak>.00015&&peak<.95,'Preview silent or clipping')
  await el('listen').click()
  assert.equal(await el('listen').getAttribute('aria-pressed'),'false')
}

async function checkDemo(){
  assert.equal(await rows.nth(13).getAttribute('aria-pressed'),'true')
  assert.equal(await state('name'),'Rotor')
  assert.equal(await state('clip'),'demo')
  assert.equal(await state('playing'),'true')
  assert.equal(await total(),270)
  assert(await el('closeup').isVisible())
  assert(await el('styleSwitch').isHidden())
  assert.equal(await state('style'),null)
}

try{
  await page.goto(html.href+'#Rotor')
  await page.waitForSelector('#wait',{state:'hidden',timeout:55000})
  await checkDemo()
  const box=report.canvas=await el('turntable').boundingBox()
  const crop={x:Math.round(box.x+box.width/2)-540,y:80,width:1080,height:Math.floor(box.height)-100}
  await measure()
  await page.keyboard.press('Space')
  const paused=await frame()
  assert.equal(await state('playing'),'false')
  await page.waitForTimeout(190)
  assert.equal(await frame(),paused)
  const marker=195
  for(const [name,n] of Object.entries({model:24,glance:77,grin:124,reach:161,bolt:marker,turn:243})){
    await seek(n)
    if(name==='model')await photo('view')
    report.poses[name]={frame:n,hash:await photo(name,crop)}
  }
  assert.equal(new Set(Object.values(report.poses).map(p=>p.hash)).size,6,'Repeated demo pose')
  await seek(marker)
  const bolt=report.poses.bolt.hash
  assert.equal(await photo('rewound',crop),bolt,'Bolt changed after rewind from spin')
  await page.keyboard.press('ArrowRight')
  assert.equal(await frame(),marker+1)
  assert.notEqual(await photo(null,crop),bolt,'No motion after a single step')
  await page.keyboard.press('ArrowLeft')
  assert.equal(await frame(),marker)
  assert.equal(await photo(null,crop),bolt,'Frame changed on backstep')
  for(const view of ['front','side','rear','closeup']){
    await el(view).click()
    await photo(view)
  }
  await el('reset').click()
  for(const key of ['idle','look','smile','catch','spin']){
    const button=page.locator('#clips button[data-clip="'+key+'"]')
    await button.click()
    assert.equal(await state('clip'),key)
    assert.equal(await button.getAttribute('aria-pressed'),'true')
    const max=await total(),n=Math.floor(max*(key==='catch'?.62:.5))
    await seek(n)
    const pose=await photo(key,crop)
    await seek(max)
    await seek(n)
    assert.equal(await photo(null,crop),pose,key+' changed after backwards seek')
    report.clips[key]={max,frame:n,hash:pose}
  }
  for(const [i,name] of [[12,'Pico'],[0,'Mica']]){
    await rows.nth(i).click()
    assert.equal(await state('name'),name)
    assert.equal(await el('styleSwitch').isVisible(),name==='Pico')
    if(name==='Pico')await el('styleSwitch').click()
    await rows.nth(13).click()
    await checkDemo()
    await seek(marker)
    assert.equal(await photo(null,crop),bolt,'Pose changed after returning from '+name)
  }
  await audition()
  await page.setViewportSize({width:960,height:600})
  await photo('compact')
  await el('closeup').click()
  await photo('compact-detail')
  assert(await el('turntable').evaluate(node=>!node.getContext('webgl2').isContextLost()))
  assert.deepEqual(report.errors,[])
  report.passed=true
  console.log('Rotor checked, audio peak',report.peak)
}catch(err){
  report.errors.push(err.message)
  throw err
}finally{
  save('checks',report)
  await browser.close()
}
