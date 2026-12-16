// Optional diagnostics for a long rAF interval without a matching script.
// Run only during a separate local measurement, never inside the product.
// Times in Unix ms let the page, its worker and the host compare overlaps.
// They do not prove which component caused a stall.
import {Worker,isMainThread,parentPort} from 'node:worker_threads'

function pulse(name,emit){
  let t=performance.now(),wall=Date.now()
  return setInterval(()=>{
    const next=performance.now(),w=Date.now()
    if(next-t>=65||w-wall>=65)emit({name,t:Math.round(t+performance.timeOrigin),
      duration:+(next-t).toFixed(2),wallMs:w-wall})
    t=next;wall=w
  },20)
}
if(!isMainThread)pulse('node-worker',event=>parentPort.postMessage(event))

function inPage(){
  const emit=event=>void window.reportFrameWatch(event)
  pulse('page',emit)
  const code='('+pulse.toString()+')("page-worker", e=>postMessage(e))'
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
  const worker=new Worker(url)
  worker.onmessage=e=>emit(e.data)
  worker.onerror=()=>emit({name:'worker-error',t:Date.now()})
  URL.revokeObjectURL(url)
  if(PerformanceObserver.supportedEntryTypes.includes('longtask')){
    new PerformanceObserver(list=>{
      for(const row of list.getEntries())emit({name:'long-task',
        t:Math.round(row.startTime+performance.timeOrigin),duration:row.duration})
    }).observe({type:'longtask'})
  }
  let frame,entered
  requestAnimationFrame(function next(t){
    const now=performance.now()
    if(frame!==undefined&&(t-frame>=65||now-entered>=65)){
      emit({name:'raf',t:Math.round(frame+performance.timeOrigin),duration:+(t-frame).toFixed(2),
        callbackStart:Math.round(entered+performance.timeOrigin),callbackInterval:+(now-entered).toFixed(2)})
    }
    frame=t;entered=now
    requestAnimationFrame(next)
  })
}

export async function watchFrames(page){
  const events=[],marks=[]
  const record=event=>{events.push(event)}
  await page.exposeFunction('reportFrameWatch',record)
  // Inline only these two self-contained probes from this file. No content
  // from an application, a recording or a model enters the script.
  await page.addInitScript({content:'{'+pulse.toString()+'\n('+inPage.toString()+')()}'})
  const worker=new Worker(new URL(import.meta.url))
  worker.on('message',record)
  worker.on('error',()=>record({name:'worker-error',t:Date.now()}))
  const timer=pulse('node',record)
  return {
    result:{method:'20 ms timers, 65 ms gap threshold. Times are Unix ms. Instrumented, not a release score.',events,marks},
    mark(name){marks.push({name,t:Date.now()})},
    async close(){
      clearInterval(timer)
      await worker.terminate()
      events.sort((a,b)=>a.t-b.t)
      for(const e of events)e.phase=marks.findLast(m=>m.t<=e.t)?.name
    }
  }
}
