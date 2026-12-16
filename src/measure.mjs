import {chromium} from 'playwright'
import {file,hash} from './page.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'

const viewport={width:1920,height:1080}
const chrome=await chromium.launch({channel:'chrome',headless:true})
const html=file('../Workshop.html')
const data={sha256:hash(readFileSync(html)),browser:chrome.version(),viewport,pixel:2,
  method:'Chrome headless, offline, one foreground tab. requestAnimationFrame intervals, no recording, no frame filtering. Warmup after loading. Real-time local six-seat rehearsal with camera cuts and sound.'}
try{
  const p=await chrome.newPage({offline:true,viewport})
  const key=k=>p.keyboard.press(k)
  const wait=ms=>p.waitForTimeout(ms)
  async function begin(){
    await p.evaluate(()=>{const own=window.ticks=[]
      requestAnimationFrame(function tick(t){
        if(window.ticks!==own)return
        own.push(t)
        requestAnimationFrame(tick)
      })
    })
  }
  async function end(){
    const a=await p.evaluate(()=>{const a=window.ticks;window.ticks=null;return a})
    const frames=a.length-1,elapsedMs=Math.round(a.at(-1)-a[0])
    const diffs=a.slice(1).map((t,i)=>t-a[i]).sort((a,b)=>a-b)
    const pct=k=>+diffs[Math.ceil(frames*k)-1].toFixed(2)
    return {frames,elapsedMs,fps:+(1000*frames/elapsedMs).toFixed(2),p50ms:pct(.50),p95ms:pct(.95),p99ms:pct(.99),maxMs:pct(1),over33ms:diffs.filter(d=>d>33.5).length}
  }
  await begin()
  await wait(3000)
  data.blank=await end()
  await p.goto(html.href+'#lamp',{waitUntil:'domcontentloaded'})
  await p.waitForSelector('body[data-status=idle]',{timeout:50000})
  await wait(2500)
  data.gpu=await p.evaluate(()=>{
    const gl=document.querySelector('#view').getContext('webgl2')
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    return gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
  })
  await begin()
  await wait(8500)
  data.room=await end()
  await key('j')
  await p.waitForFunction(()=>document.body.dataset.visit!=='')
  await begin()
  await wait(9200)
  data.visits=await end()
  await begin()
  await key('4')
  await p.waitForSelector('#rack.near')
  await wait(1200)
  await key('2')
  await p.waitForSelector('#desk.near')
  await wait(1400)
  await p.locator('#desk [data-op=start]').click()
  await p.waitForSelector('#halo.near')
  await p.locator('#halo [data-op=approve]').click()
  await p.waitForSelector('body[data-status=review]')
  await key('3')
  await p.waitForSelector('#halo.near')
  await p.locator('#halo [data-op=approve]').click()
  await p.waitForSelector('body[data-status=approved]')
  await p.waitForSelector('#kinescope[data-mode="programme"]')
  await wait(1200)
  await key('0')
  await wait(2700)
  await key('1')
  await wait(2400)
  data.playback=await end()
  assert(data.playback.elapsedMs>20000)
  await p.waitForTimeout(7400)
  await key('6')
  await wait(1640)
  await p.mouse.click(1274,752)
  await p.waitForSelector('#halo.near')
  await p.locator('#halo [data-op=approve]').click()
  await p.waitForSelector('body[data-shot=forge][data-belt=slow]')
  await begin()
  await p.waitForSelector('body[data-belt=fast]')
  await p.waitForSelector('body[data-belt=stop][data-status=review]')
  data.line=await end()
  console.log(data)
  writeFileSync(file('evidence/performance.json'),JSON.stringify(data,null,2)+'\n')
}finally{await chrome.close()}
