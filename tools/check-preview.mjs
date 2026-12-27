// Ordinary HTML project, no model and no edits. Exercise the transient
// browser and its protocol separately from the guided repair.
import {strict as assert} from 'node:assert'
import {mkdirSync,mkdtempSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {chromium} from 'playwright'
import {listen} from '../src/server.mjs'
import {deliveryMount} from '../src/delivery.mjs'
import {previewChannel} from '../src/web-preview.mjs'

const files={
  '计价/index.html':'<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="style.css?v=1"><script type=module src="./app.js"></script><button>+ 1</button><input type=number><output></output>',
  '计价/style.css':'body {margin:0;background:#224466; height:1400px} button, input {display:block; width:180px;height:90px;font-size:32px}',
  '计价/value.mjs':'export const initial=41',
  '计价/app.js':`import {initial} from './value.mjs'
    const output=document.querySelector('output')
    document.title='工程私有标题'
    document.body.dataset.initial=innerWidth
    document.body.dataset.probe='waiting'
    fetch('/unavailable').then(()=>document.body.dataset.probe='loaded',()=>document.body.dataset.probe='blocked')
    output.textContent=initial
    document.querySelector('button').onclick=()=>output.textContent=Number(output.textContent)+1`
}
const project={hash:'v1',files:Object.entries(files).map(([name,after])=>({name,after,created:true,changed:true}))}
const isolated=await chromium.launch({channel:'chrome',chromiumSandbox:true})
const channel=previewChannel({start:async()=>isolated})
try{
  const ticket=channel.grant(project)
  const capture=async(input,wide=true)=>{
    const r=await channel.request({ticket,side:'after',wide,input})
    assert(r?.frames,r?.error)
    assert.equal(r.frames.length,1)
    const jpg=Buffer.from(r.frames[0].image,'base64')
    assert.equal(jpg.readUInt16BE(0),0xffd8)
  }
  await capture()
  const [context]=isolated.contexts()
  const [page]=context.pages()
  const body=page.locator('body')
  assert.equal(await body.getAttribute('data-initial'),'1024')
  assert.equal(await body.getAttribute('data-probe'),'blocked')
  assert.equal(await body.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(34, 68, 102)')
  assert.equal(await page.locator('output').innerText(),'41')
  await capture({type:'click',x:.04,y:.04})
  assert.equal(await page.locator('output').innerText(),'42')
  await capture({type:'click',x:.06,y:.25})
  await capture({type:'key',key:'5'})
  assert.equal(await page.locator('input').inputValue(),'5')
  await capture({type:'wheel',x:.9,y:.6,dy:300},false)
  await page.waitForFunction(()=>scrollY>0)
  assert.equal(page.viewportSize().width,480)
  assert.equal(context.pages().length,1)
  assert.equal(await page.evaluate(()=>opener),null)
  console.log('Rendered nested HTML, ESM and CSS in offline Chrome. Verified initial width, blocked fetch, mouse, keyboard, scroll and resize.')
}finally{await channel.close();await isolated.close()}

const cache=resolve('.cache')
mkdirSync(cache,{recursive:true})
const base=mkdtempSync(join(cache,'preview-')),directory=join(base,'demo')
mkdirSync(join(directory,'计价'),{recursive:true})
for(const [name,content] of Object.entries(files))writeFileSync(join(directory,name),content)
let job
const app=await listen({models:{models:[],defaultModel:''},observe:s=>{job=s},
  fixture:()=>assert.fail('No CLI'),mount:deliveryMount({base,directory,execute:()=>assert.fail('No model')})})
const {origin}=app
const post=(path,data,headers={})=>fetch(origin+'/'+path,{method:'POST',
  headers:{'Content-Type':'application/json',origin,...headers},body:JSON.stringify(data)})
const browser=await chromium.launch({channel:'chrome'})
const errors=[]
try{
  const p=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'})
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(origin+'/#project')
  const pick=action=>p.locator('.near [data-op='+action+']').first().click()
  await pick('folder')
  const brief=p.locator('#brief')
  await brief.fill('保留下次委托。')
  const current=job.project.hash
  const gate=async()=>{
    await pick('preview')
    await p.locator('#halo.near main[data-ready]').waitFor()
    assert.equal(job.gate.kind,'Preview')
    assert.equal(job.gate.name,'计价/index.html')
    assert.equal(job.gate.compare,false)
  }
  await gate()
  const stale={action:'approve',id:job.id,seq:job.seq,request:job.gate.id}
  await pick('discard')
  await p.keyboard.press('2')
  await p.locator('#desk.near').waitFor()
  assert.equal(await brief.inputValue(),'保留下次委托。')
  assert.equal((await post('command',stale)).status,409)
  // Deliver a failure during the camera move. Arrival must not try to
  // focus a canvas which has already been replaced with the error message.
  await p.route('**/preview',r=>r.fulfill({json:{error:'临时浏览器不可用'}}),{times:1})
  await gate()
  await pick('approve')
  await p.locator('#reader[open] .proof-screen.stale').waitFor()
  await p.keyboard.press('Escape')
  await p.locator('#desk.near').waitFor()
  assert.equal(await brief.inputValue(),'保留下次委托。')
  await gate()
  const grant=p.waitForResponse(r=>r.url()===origin+'/command'&&r.status()===200)
  await pick('approve')
  const {ticket}=await (await grant).json()
  assert(ticket)
  const frame={ticket,side:'after',wide:true}
  assert.equal((await post('preview',frame,{origin:'null'})).status,403)
  assert.equal((await post('preview',frame,{'Content-Type':'text/plain'})).status,403)
  assert.equal((await post('preview',{...frame,path:'other.html'})).status,400)
  assert.equal((await post('preview',{...frame,ticket:crypto.randomUUID()})).status,409)
  assert.equal((await fetch(origin+'/计价/index.html')).status,404)
  await p.locator('#reader[open] canvas[data-ready][width="1024"]').waitFor()
  assert(!JSON.stringify(job).includes(ticket))
  assert(!(await p.title()).includes('工程私有标题'))
  assert.equal(job.project.hash,current)
  assert.equal(job.project.test,null)
  assert.equal(job.turn,0)
  // A peer asks for a test, but does not grant it. Never keep showing the
  // old page as live after the workshop has changed.
  assert.equal((await post('command',{action:'verify',seq:job.seq})).status,204)
  await p.locator('#reader[open] .proof-screen.stale').waitFor()
  assert.equal((await post('preview',frame)).status,409)
  assert.equal(job.gate.kind,'Check')
  await wait(280)
  assert.equal(await p.locator('#reader canvas').count(),0)
  assert.equal(await p.locator('#reader[open]').count(),1)
  assert.deepEqual(errors,[])
  console.log('Preview consent, privacy, cancellation, unavailable browser, cross-tab invalidation and unsent draft OK.')
}finally{await browser.close();app.close()}
