// Diagnostic lab pass only. Do not use the instrumented rate as a score.
import {chromium} from 'playwright'
import {file,page} from '../src/page.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'

const tmp=file('../.cache/frame-profile.html')
mkdirSync(file('../.cache/'),{recursive:true})
mkdirSync(file('evidence/p1/'),{recursive:true})
writeFileSync(tmp,await page(true,{lab:true}))
const chrome=await chromium.launch({channel:'chrome',headless:true})
const viewport={width:1920,height:1080}
const p=await chrome.newPage({offline:true,viewport})
const summary={viewport,browser:chrome.version(),errors:[],phases:[],
  method:'Lab only. Durations in ms. CPU preparation includes textures and query polling. Draw covers Three.js GL submission. GPU elapsed sampled every fifth frame where available. Overlapping times, not additive. No screenshots.'}
p.on('pageerror',e=>summary.errors.push(e.message))
const wait=ms=>p.waitForTimeout(ms)
const flush=()=>p.evaluate(()=>PawReview.profile())
const stats=values=>{
  if(!values.length)return null
  assert(values.every(Number.isFinite))
  const sorted=values.toSorted((a,b)=>a-b)
  const pct=p=>+sorted[Math.ceil(p*values.length)-1].toFixed(2)
  return {n:values.length,p50:pct(.50),p95:pct(.95),p99:pct(.99),max:pct(1)}
}
try{
  await p.goto(tmp.href+'#profile&shot=room&fold&seed=75')
  await p.waitForFunction(()=>window.PawReview?.ready&&PawReview.inspect(),null,{timeout:45000})
  const sample=async name=>{
    await wait(3000)
    await flush()
    await wait(8100)
    const {rows,gpu,lost,supported,buffer}=await flush()
    assert(rows.length>60)
    const row={name,buffer,supported,lost,gpu:stats(gpu)}
    for(const k of Object.keys(rows[0]))row[k]=stats(rows.map(s=>s[k]))
    summary.phases.push(row)
    console.log(name,buffer,'CPU p95',row.total.p95,'draw p95',row.draw.p95,'GPU p95',row.gpu?.p95??'N/A','calls',row.calls.p50)
  }
  await sample('room')
  await p.evaluate(()=>PawReview.play('burst',5200,false))
  await sample('burst')
  await p.evaluate(()=>{PawReview.camera('halo');PawReview.jump('approval')})
  await sample('halo')
  await p.evaluate(()=>{PawReview.camera('room');PawReview.play('repair',0,true)})
  await p.keyboard.press('p')
  await p.keyboard.press('p')
  await p.waitForFunction(()=>PawReview.inspect().pixel===1&&document.body.dataset.shot==='room')
  await sample('room-1x')
  assert.deepEqual(summary.phases[0].buffer,[960,540])
  assert.deepEqual(summary.phases.at(-1).buffer,[1920,1080])
  assert.deepEqual(summary.errors,[])
}finally{
  writeFileSync(file('evidence/p1/frame-profile.json'),JSON.stringify(summary,null,2))
  await chrome.close()
}
