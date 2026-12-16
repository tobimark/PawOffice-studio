// Compare the cost of the same source viewer on first use and revisits.
// Both arms retain the exact in-game effect. Disable only the small glass
// on the loading screen for the comparison, before its first paint.
import {chromium} from 'playwright'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {file,hash} from '../src/page.mjs'
import assert from 'node:assert/strict'
const html=file('../Workshop.html')
const viewport={width:1920,height:1080}
const report={viewport,release:hash(readFileSync(html)),runs:[],errors:[]}
mkdirSync(file('evidence/p1/'),{recursive:true})
const out=file('evidence/p1/reader-profile.json')
report.method='Fresh Chrome processes, ABBA. All at 1080p. Click window from 22 ms before input until 550 ms after. No recording.'
for(const mode of ['cold','release','release','cold']){
  const browser=await chromium.launch({channel:'chrome',headless:true})
  report.browser=browser.version()
  const p=await browser.newPage({offline:true,viewport})
  p.on('pageerror',e=>report.errors.push(e.message))
  p.setDefaultTimeout(45000)
  try{
    await p.addInitScript(()=>{
      let raf=[],long=[],observed=[],base=0
      window.desk=()=>{
        base=performance.now();raf=[];long=[];observed=[]
        const el=document.querySelector('#reader')
        new MutationObserver(()=>observed.push({name:el.open?'show':'hide',at:performance.now()})).observe(el,{attributes:true,attributeFilter:['open']})
        document.addEventListener('click',()=>observed.push({name:'click',at:performance.now()}),true)
        document.addEventListener('keydown',e=>observed.push({name:e.key,at:performance.now()}),true)
        requestAnimationFrame(function tick(t){raf.push([t,performance.now()]);requestAnimationFrame(tick)})
      }
      new PerformanceObserver(es=>{for(const t of es.getEntries())if(t.startTime>=base)long.push([Math.round(t.startTime-base),Math.round(t.duration)])}).observe({type:'longtask'})
      window.result=()=>{
        const gaps=raf.slice(1).map(([t,u],i)=>({ms:+(t-raf[i][0]).toFixed(1),at:Math.round(raf[i][0]-base),wall:+(u-raf[i][1]).toFixed(1)}))
        const windows=observed.map(e=>{
          const at=Math.round(e.at-base)
          const relevant=gaps.filter(a=>a.at>=at-22&&a.at<at+550)
          const worst=relevant.toSorted((a,b)=>b.ms-a.ms)[0]
          return {name:e.name,at,worst:worst?.ms,delay:worst?worst.at-at:0,sum:relevant.filter(a=>a.ms>25).length}
        })
        return {windows,long,over50:gaps.filter(a=>a.ms>50)}
      }
    })
    if(mode==='cold')await p.addInitScript(()=>{
      // Author stylesheet must not have painted the effect before the test
      // starts. Insert the override as soon as the head is parsed.
      const setup=()=>{
        if(!document.head)return
        observer.disconnect()
        const sheet=document.createElement('style')
        sheet.textContent='#load .opening{backdrop-filter:none!important}'
        document.head.append(sheet)
      }
      const observer=new MutationObserver(setup)
      observer.observe(document,{subtree:true,childList:true})
      setup()
    })
    const start=performance.now()
    await p.goto(html.href)
    await p.waitForSelector('body[data-status=idle]')
    const bootMs=Math.round(performance.now()-start)
    await p.waitForTimeout(1400)
    const css=await p.locator('#load .opening').evaluate(el=>getComputedStyle(el).backdropFilter)
    assert.equal(css,mode==='cold'?'none':'blur(4px)')
    await p.keyboard.press('2')
    const sample=p.locator('#desk.near [data-op=sample]')
    await sample.waitFor()
    await p.waitForTimeout(1450)
    await p.evaluate(()=>desk())
    await p.waitForTimeout(250)
    for(let i=0;i<3;i++){
      await sample.click()
      await p.locator('#reader[open]').waitFor()
      assert.equal(await p.locator('#reader').evaluate(e=>getComputedStyle(e,'::backdrop').backdropFilter),'blur(4px)')
      await p.waitForTimeout(870)
      await p.keyboard.press('Escape')
      await p.locator('#reader').waitFor({state:'hidden'})
      await p.waitForTimeout(840)
    }
    const result={mode,bootMs,...await p.evaluate(()=>result())}
    const clicks=result.windows.filter(e=>e.name==='click')
    assert.equal(clicks.length,3)
    assert(clicks.every(e=>Number.isFinite(e.worst)))
    console.log(mode,'boot',bootMs,'ms. Longest intervals per opening',clicks.map(c=>c.worst))
    report.runs.push(result)
    writeFileSync(out,JSON.stringify(report,null,2))
    assert.deepEqual(report.errors,[])
  }finally{await browser.close()}
}
