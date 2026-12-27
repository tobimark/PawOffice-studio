// One offline Chrome tab. Measure each style before taking pictures or recording sound.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'
import {file,hash} from '../src/page.mjs'

const html=file('../Character-Atlas.html'),dir=file('evidence/pico/')
mkdirSync(dir,{recursive:true})
const save=(name,data)=>writeFileSync(new URL(name+'.json',dir),JSON.stringify(data,null,2)+'\n')
const viewport={width:1920,height:1080},styles=['jelly','matrix','sticker']
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({offline:true,viewport})
const report={sha256:hash(readFileSync(html)),browser:browser.version(),viewport,raf:{},poses:{},errors:[],passed:false}
page.on('pageerror',e=>report.errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(-900))})
page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url())})
const el=id=>page.locator('#'+id)
const state=name=>page.locator('body').getAttribute('data-'+name)
const frame=async()=>Number(await el('position').inputValue())
const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
const seek=async n=>{
  await el('position').fill(String(n))
  assert.equal(await frame(),n)
  assert.equal(await state('playing'),'false')
}
async function photo(name,clip){
  await page.mouse.move(1,1)
  await settle()
  const path=name?fileURLToPath(new URL(name+'.png',dir)):undefined
  return hash(await page.screenshot({path,clip}))
}

async function checkSelector(marker,crop){
  // Sample the key on the actual 1080p cabinet. No scene or test API.
  const {mouse}=page,x=1264,y=644
  await mouse.move(x,y)
  await mouse.down()
  await settle()
  assert.equal(await state('style'),'jelly','Switched before release')
  await page.screenshot({path:fileURLToPath(new URL('pressed.png',dir)),clip:crop})
  await mouse.move(x+110,y,{steps:6})
  await mouse.move(x,y,{steps:6})
  await mouse.up()
  assert.equal(await state('style'),'jelly','Dragging out and back triggered the key')
  for(const style of ['matrix','sticker','jelly']){
    await mouse.click(x,y)
    assert.equal(await state('style'),style)
    assert.equal(await state('playing'),'false')
    assert.equal(await frame(),marker)
    assert.equal(await photo(null,crop),report.poses[style],'Cabinet and keyboard disagree')
  }
  await mouse.move(960,540)
  await mouse.down()
  await mouse.move(x,y,{steps:10})
  await mouse.up()
  assert.equal(await state('style'),'jelly','Orbit drag triggered the key')
  assert.notEqual(await photo('drag',crop),report.poses.jelly,'Orbit did not turn')
  await el('rear').click()
  await settle()
  await mouse.click(x,y)
  await mouse.click(875,505) // Through the case towards the hidden button.
  assert.equal(await state('style'),'jelly','Key activated through the back')
}

async function measure(){
  const intervals={}
  await page.waitForTimeout(1200)
  for(const style of styles){
    assert.equal(await state('style'),style)
    const times=await page.evaluate(()=>new Promise((resolve,reject)=>{
      const samples=[]
      requestAnimationFrame(function tick(t){
        if(document.hidden||document.body.dataset.playing!=='true')return reject(Error('Playback interrupted'))
        samples.push(t)
        if(t-samples[0]>=10000)resolve(samples)
        else requestAnimationFrame(tick)
      })
    }))
    intervals[style]=times.slice(1).map((t,i)=>t-times[i])
    const sorted=intervals[style].toSorted((a,b)=>a-b)
    const pct=q=>+sorted[Math.ceil(q*sorted.length)-1].toFixed(2)
    report.raf[style]={frames:sorted.length,elapsedMs:times.at(-1)-times[0],
      p50ms:pct(.5),p95ms:pct(.95),p99ms:pct(.99),maxMs:pct(1)}
    console.log('Pico rAF',style,report.raf[style])
    await el('styleSwitch').click()
    await settle()
  }
  save('frames',{...report.raf,intervals})
}

async function audition(){
  // Mirror the page's preview output. No microphone or system audio.
  await page.evaluate(()=>{
    const connect=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(dest,...args){
      if(dest===this.context.destination){
        const meter=this.context.createAnalyser(),copy=this.context.createMediaStreamDestination()
        connect.call(this,meter)
        meter.connect(copy)
        AudioNode.prototype.connect=connect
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
  writeFileSync(new URL('preview.webm',dir),Buffer.from(base64,'base64'))
  report.peak=peak
  assert(peak>.00015&&peak<.95,'Preview silent or clipping')
  await el('listen').click()
  assert.equal(await el('listen').getAttribute('aria-pressed'),'false')
}

try{
  await page.goto(html.href+'#Pico')
  await page.waitForSelector('#wait',{state:'hidden',timeout:55000})
  assert.equal(await state('name'),'Pico')
  assert.equal(await state('clip'),'demo')
  assert.equal(await el('position').getAttribute('max'),'240')
  assert(await el('styleSwitch').isVisible())
  const rows=page.locator('#roster button')
  assert.equal(await rows.nth(12).getAttribute('aria-pressed'),'true')
  const box=report.canvas=await el('turntable').boundingBox()
  // Exclude the slate, controls and time readout from all frame comparisons.
  const crop={x:Math.round(box.x+box.width/2)-480,y:80,width:960,height:Math.floor(box.height)-100}
  await measure()
  await page.keyboard.press('Space')
  assert.equal(await state('style'),'jelly','Space after pointer switch changed the style')
  assert.equal(await state('playing'),'false')
  const paused=await frame()
  await page.waitForTimeout(180)
  assert.equal(await frame(),paused)
  const marker=75
  await seek(marker)
  await photo('view')
  for(const [i,style] of styles.entries()){
    assert.equal(await state('style'),style)
    assert.equal(await state('clip'),'demo')
    assert.equal(await state('playing'),'false')
    assert.equal(await frame(),marker)
    const pose=report.poses[style]=await photo(style,crop)
    await page.keyboard.press('ArrowRight')
    assert.equal(await frame(),marker+1)
    await page.keyboard.press('ArrowLeft')
    assert.equal(await frame(),marker)
    await seek(145)
    assert.notEqual(await photo(null,crop),pose,style+' appears static')
    await seek(marker)
    assert.equal(await photo(null,crop),pose,style+' changed after backwards seek')
    if(i===0)await el('styleSwitch').press('Enter')
    if(i===1)await el('styleSwitch').press('Space')
    if(i===2)await el('styleSwitch').click()
  }
  assert.equal(new Set(Object.values(report.poses)).size,3,'Styles render identically')
  assert.equal(await photo(null,crop),report.poses.jelly,'Switch did not return to the same frame')
  await checkSelector(marker,crop)
  for(const view of ['front','side','rear','closeup']){
    await el(view).click()
    await photo(view)
  }
  const expressions=new Set()
  for(const style of styles){
    for(const key of ['idle','ponder','wink','notify']){
      await page.locator('#clips button[data-clip="'+key+'"]').click()
      assert.equal(await state('clip'),key)
      assert.equal(await state('style'),style)
      await seek(Math.floor(Number(await el('position').getAttribute('max'))*.5))
      expressions.add(await photo(style+'-'+key,crop))
    }
    await el('styleSwitch').click()
  }
  assert.equal(expressions.size,12,'Repeated pose across styles or actions')
  for(const i of [11,0]){
    await rows.nth(i).click()
    assert.equal(await state('name'),i?'Pearl':'Mica')
    assert(await el('styleSwitch').isHidden())
    assert.equal(await state('style'),null)
    assert.equal(await el('closeup').isVisible(),!!i)
    await rows.nth(12).click()
    assert.equal(await state('clip'),'demo')
    assert.equal(await state('playing'),'true')
    await seek(marker)
    assert.equal(await photo(null,crop),report.poses.jelly,'Pose changed after roster switch')
  }
  await audition()
  await page.setViewportSize({width:960,height:600})
  await el('styleSwitch').click()
  assert.equal(await state('style'),'matrix')
  await photo('compact')
  assert(await el('turntable').evaluate(node=>!node.getContext('webgl2').isContextLost()))
  assert.deepEqual(report.errors,[])
  report.passed=true
  console.log('Pico checked, audio peak',report.peak)
}catch(err){
  report.errors.push(err.message)
  throw err
}finally{
  save('checks',report)
  await browser.close()
}
