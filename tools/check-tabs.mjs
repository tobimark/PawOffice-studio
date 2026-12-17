// Concurrent-tab attention and cross-window, late approval test.
// Controlled in-memory provider. No CLI, no file writes to a project, no network
// other than the ephemeral HTTP service. Never connect to the user's service.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {listen} from '../src/server.mjs'
import {describeFile,seed,fixed,testSignal} from '../src/beacon.js'

const dir=new URL('../src/evidence/p2/two-tabs/',import.meta.url)
mkdirSync(dir,{recursive:true})
const dest=s=>fileURLToPath(new URL(s,dir))
const data={source:'In-memory controller test. Two local tabs sharing the same session, no CLI or model.',sequence:[],navigation:[],responses:[],errors:[]}
const start=performance.now()
const ms=()=>Math.round(performance.now()-start)
const initial={id:'fixture',files:[describeFile('signal.js',seed,seed)],test:null,error:''}
const edit={kind:'Edit',call:'e',actor:'Mica',file:'signal.js',preview:describeFile('signal.js',seed,fixed)}
const question={kind:'AskUserQuestion',call:'q',actor:'Mica',questions:[
  {question:'需要调整信标吗？',multiSelect:false,options:[{label:'修复',description:'稍后核准'},{label:'不改'}]}
]}
let run,turns=0
const app=await listen({models:{models:['local/base'],defaultModel:'local/base'},
  observe:s=>data.sequence.push({ms:ms(),seq:s.seq,state:s.status,queue:s.queued,request:s.gate?.kind}),
  fixture:()=>({
    session:'TABS',limits:{timeoutMs:360000,budget:'0.60'},get resumable(){return turns>0},
    inspect(){return structuredClone(initial)},close(){},
    async turn(ctx){
      turns++
      const plan=Promise.withResolvers()
      run={...ctx,...plan}
      ctx.signal.addEventListener('abort',()=>plan.resolve({summary:'晚到'}),{once:true})
      ctx.report({status:'working',calls:[{id:'a',kind:'Agent',status:'running',origin:'demo',label:'看规则',actor:'Mica'}],
        children:[{id:'a',role:'Wisp',description:'看规则',status:'running'}]})
      return plan.promise
    }
  })})
const browser=await chromium.launch({channel:'chrome',headless:true})
const ctx=await browser.newContext({viewport:{width:1366,height:768}})
const a=await ctx.newPage(),b=await ctx.newPage(),both=[a,b]
const pause=Promise.withResolvers()
let delay=false
for(const [i,p] of both.entries()){
  p.setDefaultTimeout(40000)
  p.on('pageerror',e=>data.errors.push(e.message))
  p.on('response',r=>{
    if(r.url()===app.origin+'/command')data.responses.push({ms:ms(),tab:i+1,action:r.request().postDataJSON().action,code:r.status()})
  })
  await p.route('**/*',async r=>{
    const url=new URL(r.request().url())
    if(url.origin!==app.origin&&!['data:','blob:'].includes(url.protocol)){
      data.errors.push('External request');return r.abort()
    }
    if(i===1&&delay&&url.pathname==='/command'&&r.request().postDataJSON().action==='approve'){
      await pause.promise
    }
    await r.continue()
  })
}
const wait=ms=>a.waitForTimeout(ms)
const see=(p,s)=>p.locator(s).first().waitFor({state:'visible'})
const hit=(p,k)=>p.locator('.near [data-op='+k+']').first().click()
const expect=async s=>Promise.all(both.map(p=>see(p,'body[data-status='+s+']')))
const ready=p=>see(p,'#halo.near [data-ready]')
const cueSelector='#pip-keys [data-go=work]'
const shot=async(p,name)=>{
  const details=await p.evaluate(()=>({title:document.title,status:document.body.dataset.status,place:document.body.dataset.shot,
    pip:document.body.dataset.pip,flight:document.body.dataset.pipFlight,
    voice:document.querySelector('#voice:not([hidden])')?.textContent??'',
    cue:document.querySelector('#pip-keys [data-go=work]:not([hidden])')?.textContent??''}))
  assert(await p.locator('#pip-guide').isHidden(),'Unexpected guide at '+name)
  data.navigation.push({name,ms:ms(),...details})
  await p.screenshot({path:dest(name+'.png')})
  console.log(name,details.title,details.place,details.voice,details.cue)
  return details
}
const checkBoth=async()=>{
  await Promise.all(both.map(p=>p.waitForSelector('body[data-source=controller]')))
  for(const p of both)assert(!await p.evaluate(()=>window.PawReview))
}
try{
  for(const p of both){
    await p.goto(app.origin)
    await see(p,'body[data-status=idle]')
    await see(p,'#voice b:text-is("皮普")')
    assert(await p.locator('#pip-guide').isHidden())
  }
  await checkBoth()
  for(const p of both){
    await p.keyboard.press('2')
    await see(p,'#desk.near')
  }
  const unsent='另一页未寄出的任务\n第 8 拍为什么提前亮了？'
  await b.locator('#brief').fill(unsent)
  await hit(a,'start')
  await expect('permission')
  await ready(a)
  assert.equal(turns,0)
  // Both tabs were writing at the desk. Only the sending tab can launch
  // an escort, even though the preflight arrives over the same event feed.
  const other=await shot(b,'00-other-desk')
  assert.equal(other.place,'desk')
  assert.equal(await b.locator('#desk [data-op=approve]').count(),0)
  await b.keyboard.press('8')
  await b.waitForSelector('body[data-shot=run]')
  await see(b,cueSelector)
  const first=await shot(b,'01-other-seat')
  assert.equal(first.place,'run')
  assert.match(first.title,/等你确认发送/)
  assert.match(first.cue,/确认委托/)
  await hit(a,'approve')
  await expect('working')
  assert.equal(turns,1)
  // Only the dispatching tab follows the confirmed brief.
  await see(a,'body[data-shot=room]')
  await see(b,'body[data-shot=run]')
  await see(a,'#voice:has-text("还没收到新回报")')
  const elapsed=ms()-data.sequence.find(e=>e.state==='working').ms
  assert(elapsed>=19000)
  const prompt=await shot(a,'02-quiet-interval')
  assert.equal(prompt.place,'room')
  assert.match(prompt.voice,/皮普.*还没收到新回报/)
  assert.equal(await b.locator('#pip-guide').isVisible(),false)
  assert.equal(await b.locator('#voice').isVisible(),false)
  const answer=run.ask(question)
  await expect('question')
  for(const p of both)await see(p,cueSelector)
  const cue=await shot(b,'03-question')
  assert.equal(cue.place,'run')
  assert.match(cue.title,/等你答复/)
  assert.match(cue.cue,/答复米卡/)
  for(const p of both)await p.locator(cueSelector).click()
  await Promise.all(both.map(ready))
  await b.locator('#halo .other').fill('保留在第二个标签里的草稿')
  await a.locator('#halo input[value="0"]').check()
  await hit(a,'approve')
  const result=await answer
  assert.deepEqual(result.answers,[['修复']])
  await expect('working')
  await b.locator('#halo .other').waitFor({state:'detached'})
  for(const p of both)await see(p,'#halo.near .seat')
  const decision=run.ask(edit)
  await expect('approval')
  await Promise.all(both.map(ready))
  await shot(b,'04-second-ready')
  delay=true
  await Promise.all([
    b.waitForRequest(r=>r.url()===app.origin+'/command'&&r.postDataJSON().action==='approve'),
    hit(b,'approve')
  ])
  assert.equal(data.sequence.at(-1).state,'approval')
  // The host processes the other tab's refusal first. The outbound grant
  // must compare against its old request and cannot change the decision.
  await hit(a,'discard')
  const settled=await decision
  assert.equal(settled.allow,false)
  await expect('working')
  const stale=b.waitForResponse(r=>r.url()===app.origin+'/command',{timeout:8000})
  pause.resolve()
  assert.equal((await stale).status(),409)
  assert(!data.responses.some(e=>e.tab===2&&e.code===204))
  await wait(1500)
  for(const p of both){
    assert.match(await p.title(),/米卡工作中/)
    assert.equal(await p.locator('#halo [data-op=approve]').count(),0)
    await see(p,'#halo.near .seat')
  }
  await shot(b,'05-stale-ignored')
  await a.keyboard.press('1')
  await see(a,'body[data-shot=room]')
  run.report({status:'merging',
    children:[{id:'a',role:'Wisp',description:'看规则',status:'done',note:'已回报'}],
    calls:[{id:'a',kind:'Agent',status:'done',origin:'demo',label:'看规则',actor:'Mica'},
      {id:'e',kind:'Edit',status:'denied',origin:'demo',label:'signal.js',actor:'Mica'}]})
  initial.test=testSignal(initial.files[0].after)
  run.resolve({summary:'为测试窗口同步，模拟拒绝写入。'})
  await expect('complete')
  await see(a,'#voice b:text-is("米卡")')
  await see(a,cueSelector)
  await see(b,'#halo.near [data-op=desk]')
  for(const [i,p] of both.entries()){
    const receipt=await shot(p,i===0?'06-a-done':'07-b-done')
    assert.equal(receipt.place,i===0?'room':'halo')
    assert.match(receipt.title,/查收结果/)
    if(i===0){
      assert.match(receipt.voice,/^米卡.*写入已(取消|拒绝)/)
      assert.match(receipt.cue,/回执/)
      await p.locator(cueSelector).click()
    }else await hit(p,'desk')
    await see(p,'#desk.near [data-op=results]')
    assert.match(await p.locator('#desk').innerText(),/已拒绝写入/)
    await hit(p,'results')
    await see(p,'#reader .answer')
    const visible=await p.locator('#reader').innerText()
    assert(!visible.includes('保留在第二个标签里的草稿'))
    assert.match(visible,/1\s*\/\s*4/)
  }
  await shot(b,'08-proof')
  for(const p of both){
    await p.keyboard.press('Escape')
    await hit(p,'compose')
    assert.equal(await p.locator('#brief').inputValue(),p===b?unsent:'')
  }
  await shot(b,'09-draft')
  assert.equal(turns,1)
  assert.equal(initial.files[0].after,seed)
  assert.equal(initial.test.passed,1)
  assert.deepEqual(data.errors,[])
  Object.assign(data,{turns,unchanged:true,afterRejection:initial.test.passed,reminderDelayMs:elapsed})
  writeFileSync(dest('run.json'),JSON.stringify(data,null,2))
  console.log('Concurrent windows passed',data.responses,elapsed)
}catch(e){
  console.log(JSON.stringify(data))
  await Promise.allSettled([shot(a,'err-a'),shot(b,'err-b')])
  throw e
}finally{
  pause.resolve()
  await browser.close()
  app.close()
}
