import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {fileURLToPath} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {file} from '../src/page.mjs'
import {climates} from '../src/climate.js'
import {recorder} from './capture.mjs'

const root=file('evidence/sky/')
mkdirSync(root,{recursive:true})
const dest=name=>fileURLToPath(new URL(name,root))
const film=process.argv.includes('--film')
const check=process.argv.includes('--photos')
const browser=await chromium.launch({channel:'chrome',headless:true})
const p=await browser.newPage({offline:true,viewport:{width:1920,height:1080}})
const errors=[],requests=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(-300))})
p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
p.setDefaultTimeout(18000)
const movie=film?await recorder(p,dest('Studio.mp4')):null
const key=k=>p.keyboard.press(k),hit=k=>p.locator('.near [data-op='+k+']').first().click()
const wait=k=>p.waitForSelector(k),delay=ms=>p.waitForTimeout(ms)
const aim=async(x,y)=>{await p.mouse.move(x*1920,y*1080,{steps:6});await p.mouse.down();await p.mouse.up()}
const shot=async n=>{
  console.log(n,await p.locator('body').evaluate(b=>[b.dataset.shot,b.dataset.status,b.dataset.crew]))
  if(check)await p.screenshot({path:dest(n+'.png')})
}
const weather=async id=>{
  await wait('body[data-weather='+id+']')
  await delay(240);await wait('body:not([data-changing])')
  await delay(film?920:220)
  await shot(id)
}
let success=false
try{
  await p.goto(file('../Workshop.html').href,{waitUntil:'domcontentloaded'})
  await p.waitForSelector('body[data-status=idle]',{timeout:55000})
  await delay(1350)
  if(!film&&!check)await p.evaluate(()=>{
    const frames=window.studioFrames=[]
    let last
    requestAnimationFrame(function tick(t){
      if(last)frames.push([document.body.dataset.shot,document.body.dataset.status,t-last])
      last=t;requestAnimationFrame(tick)
    })
  })
  await movie?.start()
  await delay(700)
  await aim(.497,.18)
  await wait('body[data-shot=sky]');await delay(1550)
  await weather('rain')
  await aim(.883,.906)
  await weather('mist')
  await p.mouse.wheel(0,100)
  await weather('sun')
  await key('v');await wait('body[data-shot=room]');await delay(1880)
  await shot('room-sun')
  await key('v');await wait('body[data-shot=sky]');await delay(1460)
  for(const c of climates.slice(3)){
    await key('l');await weather(c.id)
  }
  await aim(.747,.93)
  await wait('body[data-automatic=true]')
  await delay(680)
  await key('a');await wait('body[data-automatic=false]')
  await aim(.816,.798);await wait('body[data-folded]');await delay(1040);await shot('folded')
  await key('z');await wait('body:not([data-folded])');await delay(810)
  await key('l');await weather('rain')
  await key('v');await delay(1410)
  await key('2')
  for(let i=0;i<3;i++){await hit('example');await delay(290)}
  await delay(510)
  await hit('start');await wait('#halo.near');await delay(850);await hit('approve')
  await wait('body[data-shot=room][data-status=working]')
  await wait('body[data-crew="Wisp Kite"]');await delay(150);await shot('out')
  await wait('body[data-crew="Wisp Forge Relay Skiff Rover Kite"]');await delay(400);await shot('crew')
  await delay(1970);await shot('in')
  await wait('body[data-status=approval]');await delay(2260);await shot('approval')
  await key('3');await hit('diff');await wait('#kinescope #reader[open]');await delay(1110);await shot('diff')
  await key('Escape');await hit('approve')
  await wait('body[data-status=complete]');await delay(1900)
  await key('2');await hit('results');await wait('#kinescope #reader[open]');await delay(1020)
  await p.locator('#reader [data-read=tests]').click()
  await wait('#reader .pulses svg')
  await delay(1780);await shot('tests')
  await key('Escape');await wait('#desk.near');await key('1');await wait('body[data-shot=room]');await delay(1610)
  assert.deepEqual(errors,[])
  assert.deepEqual(requests,[])
  if(!check&&!film){
    const traces=await p.evaluate(()=>window.studioFrames)
    const stats=data=>{
      const list=data.map(r=>r[2]).sort((a,b)=>a-b)
      assert(list.length>30)
      const q=p=>+list[Math.floor(list.length*p)].toFixed(2)
      return {frames:list.length,p50:q(.5),p95:q(.95),p99:q(.99),max:list.at(-1),over50:list.filter(d=>d>50.01).length}
    }
    const result={version:browser.version(),viewport:p.viewportSize(),all:stats(traces),window:stats(traces.filter(r=>r[0]==='sky')),
      working:stats(traces.filter(r=>r[0]==='room'&&r[1]==='working')),requests,errors}
    writeFileSync(dest('performance.json'),JSON.stringify(result,null,2))
    console.log(result)
  }
  success=true
}finally{
  if(!success){
    console.log(errors,await p.locator('body').evaluate(b=>({...b.dataset})))
    await p.screenshot({path:dest('last-failure.png')})
  }
  try{await movie?.close(success)}finally{await browser.close()}
}
