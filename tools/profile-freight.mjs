// First use in a fresh Chrome context. Count program links and synchronous
// lookups; no GPU trace or private material sources are saved.
import {chromium} from 'playwright'
import {file,hash} from '../src/page.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const html=file('../Workshop.html')
const browser=await chromium.launch({channel:'chrome',headless:true})
const viewport={width:1920,height:1080}
const p=await browser.newPage({offline:true,viewport})
const before=process.argv.includes('--before')
const report={viewport,release:hash(readFileSync(html)),version:browser.version(),errors:[]}
p.on('pageerror',e=>report.errors.push(e.message))
const status=s=>p.waitForSelector('body[data-status='+s+']')
p.setDefaultTimeout(45000)
try{
  await p.addInitScript(()=>{
    const api=WebGL2RenderingContext.prototype
    const events=[],raf=[],seen=[]
    for(const k of ['linkProgram','getProgramParameter','useProgram','getUniformLocation','getActiveUniform','getAttribLocation','getProgramInfoLog']){
      const call=api[k]
      api[k]=function(...args){
        const t=performance.now(),out=call.apply(this,args),ms=performance.now()-t
        if(k==='linkProgram'||ms>8)events.push({k,t,ms})
        return out
      }
    }
    requestAnimationFrame(function tick(t){
      raf.push(t)
      const belt=document.body?.dataset.belt
      if(belt&&seen.at(-1)?.belt!==belt)seen.push({t,belt})
      requestAnimationFrame(tick)
    })
    let start
    window.go=()=>{start=performance.now()}
    window.getResult=()=>{
      const frames=raf.slice(1).map((t,i)=>[+(t-raf[i]).toFixed(2),Math.round(raf[i]-start)])
        .filter(([,at])=>at>=0).sort((a,b)=>b[0]-a[0])
      return {firstLinkCount:events.filter(e=>e.k==='linkProgram'&&e.t<start).length,
        after:events.filter(e=>e.t>=start).map(e=>[e.k,Math.round(e.t-start),+e.ms.toFixed(2)]),
        belt:seen.map(e=>[e.belt,Math.round(e.t-start)]),frames:frames.length,top:frames.slice(0,6)}
    }
  })
  await p.goto(html.href)
  await status('idle')
  await p.keyboard.press('p');await p.keyboard.press('p')
  await p.waitForTimeout(1400)
  await p.keyboard.press('2')
  await p.locator('#desk.near [data-op=start]').click()
  await p.locator('#halo.near [data-ready]').waitFor()
  await p.evaluate(()=>go())
  await p.locator('#halo.near [data-op=approve]').click()
  await status('approval')
  Object.assign(report,await p.evaluate(()=>getResult()))
  console.log(report)
  mkdirSync(file('evidence/p1/'),{recursive:true})
  writeFileSync(file('evidence/p1/freight'+(before?'-before':'')+'.json'),JSON.stringify(report,null,2))
  assert.deepEqual(report.errors,[])
  assert(report.belt.some(([k,at])=>k!=='stop'&&at>=0))
  if(!before)assert(!report.after.some(([k])=>k==='linkProgram'),'New material variant during the first job')
}finally{await browser.close()}
