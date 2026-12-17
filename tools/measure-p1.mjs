// Production offline bundle, one Chrome tab. Report every foreground RAF
// interval between phase boundaries, without screencast, screenshots or a
// developer overlay. The optional soak repeats real UI input, never a model.
import {chromium} from 'playwright'
import {file,hash} from '../src/page.mjs'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const html=file('../Workshop.html'),root=file('evidence/p2/')
mkdirSync(root,{recursive:true})
const soak=process.argv.includes('--soak')
const full=process.argv.includes('--native')
const watch=process.argv.includes('--clocks')
const viewport={width:1920,height:1080}
const chrome=await chromium.launch({channel:'chrome',headless:true})
const report={sha256:hash(readFileSync(html)),browser:chrome.version(),viewport,pixel:full?1:2,
  method:'No recording. Real-time Chrome headless, single foreground offline tab, one sample per requestAnimationFrame. No outlier removal. Independent phase windows. JS heap snapshots outside the measured windows.',
  segments:[],memory:[],errors:[]}
const page=await chrome.newPage({offline:true,viewport})
const client=await page.context().newCDPSession(page)
const filename=(soak?(full?'soak-native':'soak'):full?'native':'performance')+(watch?'-clocks':'')
let clocks
const save=()=>writeFileSync(new URL(filename+'.json',root),JSON.stringify(report,null,2)+'\n')
const wait=ms=>page.waitForTimeout(ms)
const key=k=>page.keyboard.press(k)
const hit=k=>page.locator('.near [data-op='+k+']').first().click()
const ready=k=>page.waitForSelector('#'+k+'.near')
const status=v=>page.waitForSelector('body[data-status='+v+']')
const memory=async name=>{
  const heap=await client.send('Runtime.getHeapUsage')
  const dom=await client.send('Memory.getDOMCounters')
  const stats=await client.send('Performance.getMetrics')
  const values=Object.fromEntries(stats.metrics.map(m=>[m.name,m.value]))
  report.memory.push({name,jsMB:+(heap.usedSize/1048576).toFixed(2),externalMB:+(heap.backingStorageSize/1048576).toFixed(2),
    ...dom,bodyNodes:await page.locator('*').count(),layouts:values.LayoutCount,taskSeconds:+values.TaskDuration.toFixed(2)})
}
const capture=async (name,act)=>{
  clocks?.mark(name)
  await page.evaluate(()=>{
    const a=window.rafLog=[]
    requestAnimationFrame(function tick(t){
      if(window.rafLog!==a)return
      a.push(t)
      requestAnimationFrame(tick)
    })
  })
  await act()
  const {a,slow,visible}=await page.evaluate(()=>{
    const a=window.rafLog;window.rafLog=null
    if(document.hidden||window.lostContext)throw Error('Hidden frame or context loss')
    return {a,slow:window.slowFrames?.filter(s=>s.time>=a[0]&&s.time<=a.at(-1)),visible:!window.pageWasHidden}
  })
  assert(visible,'Page left foreground during measurement')
  const frames=a.length-1,elapsedMs=Math.round(a.at(-1)-a[0])
  assert(frames>0)
  const diffs=a.slice(1).map((t,i)=>t-a[i])
  const sorted=diffs.toSorted((a,b)=>a-b)
  const pct=k=>+sorted[Math.ceil(frames*k)-1].toFixed(2)
  const top=diffs.map((d,i)=>[+d.toFixed(2),Math.round(a[i]-a[0])]).sort((a,b)=>b[0]-a[0]).slice(0,5)
  const result={name,frames,elapsedMs,fps:+(1000*frames/elapsedMs).toFixed(2),p50ms:pct(.50),p95ms:pct(.95),p99ms:pct(.99),
    longAnimationFrames:slow?.map(s=>({...s,time:Math.round(s.time-a[0])})),
    maxMs:pct(1),over20ms:diffs.filter(d=>d>20).length,over33ms:diffs.filter(d=>d>33.5).length,over50ms:diffs.filter(d=>d>50).length,top}
  console.log(name,result.fps,result.p95ms,result.p99ms,result.maxMs,result.over33ms)
  report.segments.push(result)
  save()
}
page.on('pageerror',err=>report.errors.push(err.message))
page.setDefaultTimeout(40000)
try{
  await client.send('Performance.enable')
  await capture('blank',()=>wait(3000))
  if(watch){
    clocks=await (await import('./frame-watch.mjs')).watchFrames(page)
    report.clocks=clocks.result
    clocks.mark('loading')
  }
  const start=performance.now()
  await page.goto(html.href,{waitUntil:'domcontentloaded'})
  await status('idle')
  report.bootMs=Math.round(performance.now()-start)
  if(full){await key('p');await key('p')}
  await wait(2500)
  report.display=await page.evaluate(()=>{
    if(window.PawReview)throw Error('Not the production page')
    document.addEventListener('visibilitychange',()=>{if(document.hidden)window.pageWasHidden=true})
    if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
      window.slowFrames=[]
      const observer=new PerformanceObserver(entries=>{
        for(const e of entries.getEntries()){
          window.slowFrames.push({time:e.startTime,duration:e.duration,blocking:e.blockingDuration,
            render:e.renderStart?Math.round(e.startTime+e.duration-e.renderStart):0,
            scripts:e.scripts.map(s=>({invoker:s.invoker,duration:s.duration,layout:s.forcedStyleAndLayoutDuration}))})
        }
      })
      observer.observe({type:'long-animation-frame'})
    }
    const view=document.querySelector('#view')
    view.addEventListener('webglcontextlost',()=>window.lostContext=true)
    const gl=view.getContext('webgl2')
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    return {gpu:gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],
      dom:[view.clientWidth,view.clientHeight],scale:devicePixelRatio}
  })
  assert.deepEqual(report.display.drawingBuffer,[1920,1080])
  console.log(report.display)
  await capture('arrival',()=>wait(8600))
  await capture('room',()=>wait(10000))
  await memory('warm')
  const cycle=async (i,mode)=>{
    await capture('desk-'+i,async()=>{
      await key('2');await ready('desk')
      if(i){
        await hit('new');await ready('desk');await hit('yes')
        await status('idle');await ready('desk')
      }
      for(let j=0;j<mode;j++)await hit('example')
      await wait(660)
      await hit('start');await ready('halo')
      await wait(760)
    })
    await capture('crew-'+i,async()=>{
      await hit('approve');await status('working')
      await page.waitForSelector('body[data-shot=room]')
      if(i%2){await key('6');await wait(3000);await key('1')}
      if(mode===1){
        await status('question');await key('3');await ready('halo')
        await page.locator('#halo input[value="0"]').check()
        await hit('approve')
      }
      await status('approval');await wait(1800)
    })
    await capture('decision-'+i,async()=>{
      await key('3');await ready('halo');clocks?.mark('halo-ready-'+i);await wait(1200)
      await hit('diff');clocks?.mark('diff-ready-'+i);await wait(1200)
      await key('Escape');await wait(300)
      await hit('approve');await key('1');await status(mode===2?'failed':'complete')
      await wait(2000)
    })
    await capture('delivery-'+i,async()=>{
      await key('3');await ready('halo')
      await hit('screen');await wait(4500)
      await key('1');await wait(2200)
    })
    await memory('round-'+i)
    if(report.errors.length)throw Error(report.errors.join(', '))
  }
  for(const [i,mode] of (soak?[0,3,1,2,0,1,3,2,0,3]:[0,3]).entries())await cycle(i,mode)
  if(soak){
    // Detached nodes are retained until GC. Keep this explicit diagnostic
    // outside ALL measured frame windows and include the pre-GC readings.
    await client.send('HeapProfiler.collectGarbage')
    await memory('after-explicit-gc')
  }
  assert.deepEqual(report.errors,[])
  const measured=report.segments.filter(s=>!['blank','arrival'].includes(s.name))
  report.totalSeconds=+(measured.reduce((n,s)=>n+s.elapsedMs,0)/1000).toFixed(2)
  report.weightedFPS=+(measured.reduce((n,s)=>n+s.frames,0)/report.totalSeconds).toFixed(2)
  report.over50ms=measured.reduce((n,s)=>n+s.over50ms,0)
  report.totalFrames=measured.reduce((n,s)=>n+s.frames,0)
  console.log(filename,report.totalSeconds,'measured seconds',report.weightedFPS,'fps')
  save()
}finally{
  await chrome.close()
  if(clocks){
    await clocks.close()
    save()
    assert(!report.clocks.events.some(e=>e.name==='worker-error'),'A diagnostic clock failed')
    console.log('Clock incidents outside loading:',report.clocks.events.filter(e=>e.phase!=='loading').length)
  }
}
