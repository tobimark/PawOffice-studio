// Compare the exact Git 07 release with this build, using the same browser
// and real 1080p viewport. Instrument first input, not a performance score.
import {chromium} from 'playwright'
import {execFileSync} from 'node:child_process'
import {strict as assert} from 'node:assert'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {file,hash} from '../src/page.mjs'
const prev=file('../.cache/07-release.html'),current=file('../Workshop.html')
const template=execFileSync('git',['show','studio-07:Workshop.html'],{maxBuffer:32*1024*1024})
mkdirSync(file('../.cache/'),{recursive:true})
mkdirSync(file('evidence/p1/'),{recursive:true})
assert.equal(hash(template),'98dc1c43f1c9daa55ce038defe3d371ec1ce2aee24629079ad13b2bfdd7f1445')
writeFileSync(prev,template)
const chrome=await chromium.launch({channel:'chrome',headless:true})
const report={browser:chrome.version(),current:hash(readFileSync(current)),old:hash(template),sessions:[]}
try{
  const releases=[['07',prev],['P1',current]]
  if(process.argv.includes('--p1-first'))releases.reverse()
  for(const [name,source] of releases){
    const p=await chrome.newPage({offline:true,viewport:{width:1920,height:1080}})
    await p.addInitScript(()=>{
      let ticks=[],marks=[],entries=[]
      const mark=(x)=>marks.push([x,performance.now()])
      document.addEventListener('keydown',()=>mark('input'),true)
      window.addEventListener('keydown',()=>queueMicrotask(()=>mark('return')),false)
      window.AudioContext=new Proxy(window.AudioContext,{construct(C,args){
        mark('opening')
        const ctx=new C(...args)
        mark('opened')
        return ctx
      }})
      const observer=new PerformanceObserver(events=>{
        for(const e of events.getEntries())entries.push({
          t:Math.round(e.startTime),ms:Math.round(e.duration),block:Math.round(e.blockingDuration),
          scripts:e.scripts.map(s=>[s.invoker,s.sourceFunctionName,Math.round(s.duration)])})
      })
      observer.observe({type:'long-animation-frame'})
      window.resetFrames=()=>{ticks=[];marks=[];entries=[]}
      requestAnimationFrame(function tick(t){ticks.push(t);requestAnimationFrame(tick)})
      window.readFrames=()=>{
        const fps=1000*(ticks.length-1)/(ticks.at(-1)-ticks[0])
        const frame=ticks.slice(1).map((t,i)=>[+(t-ticks[i]).toFixed(1),Math.round(ticks[i])]).sort((a,b)=>b[0]-a[0])
        return {fps:+fps.toFixed(2),top:frame.slice(0,4),marks,entries:entries.slice(0,12)}
      }
    })
    await p.goto(source.href)
    await p.waitForSelector('body[data-status=idle]',{timeout:50000})
    await p.waitForTimeout(1600)
    await p.evaluate(()=>resetFrames())
    await p.waitForTimeout(5700)
    const idle=await p.evaluate(()=>readFrames())
    await p.evaluate(()=>resetFrames())
    await p.keyboard.press('2')
    await p.waitForSelector('#desk.near')
    await p.waitForTimeout(1550)
    const desk=await p.evaluate(()=>readFrames())
    report.sessions.push({name,idle,desk})
    console.log(JSON.stringify({name,idle:idle.fps,desk},null,1).slice(0,1150))
    await p.close()
  }
  writeFileSync(file('evidence/p1/profile.json'),JSON.stringify(report,null,2))
}finally{await chrome.close()}
