// Concurrent-tab attention and cross-window, late approval test.
// Controlled in-memory provider. No CLI, no file writes to a project, no network
// other than the ephemeral HTTP service. Never connect to the user's service.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {listen} from '../src/server.mjs'
import {describeFile,seed,fixed,testSignal} from '../src/beacon.js'

const dir=new URL('../src/evidence/p1/two-tabs/',import.meta.url)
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
const guide=(p,k)=>p.locator('#pip-guide [data-guide='+k+']').click()
const expect=async s=>Promise.all(both.map(p=>see(p,'body[data-status='+s+']')))
const ready=p=>see(p,'#halo.near [data-ready]')
const shot=async(p,name)=>{
  const details=await p.evaluate(()=>({title:document.title,status:document.body.dataset.status,place:document.body.dataset.shot,
    pip:document.body.dataset.pip,flight:document.body.dataset.pipFlight,helper:document.querySelector('#pip-guide:not([hidden]) p')?.textContent??''}))
  data.navigation.push({name,ms:ms(),...details})
  await p.screenshot({path:dest(name+'.png')})
  console.log(name,details.title,details.place,details.helper)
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
    await see(p,'#pip-guide')
  }
  await checkBoth()
  await b.keyboard.press('8')
  await b.waitForSelector('body[data-shot=run]')
  await a.keyboard.press('2')
  await see(a,'#desk.near')
  await hit(a,'start')
  await expect('permission')
  await ready(a)
  assert.equal(turns,0)
  const first=await shot(b,'01-other-seat')
  assert.equal(first.place,'run')
  assert.match(first.title,/等你确认发送/)
  assert.match(first.helper,/确认发送/)
  await hit(a,'approve')
  await expect('working')
  assert.equal(turns,1)
  await see(a,'#pip-guide[data-kind=slow]')
  const elapsed=ms()-data.sequence.find(e=>e.state==='working').ms
  assert(elapsed>=19000)
  const prompt=await shot(a,'02-quiet-interval')
  assert.match(prompt.helper,/还没收到新回报/)
  assert.equal(await b.locator('#pip-guide').isVisible(),false)
  const answer=run.ask(question)
  await expect('question')
  await see(b,'#pip-guide[data-kind=ask]')
  const cue=await shot(b,'03-question')
  assert.equal(cue.place,'run')
  assert.match(cue.title,/等你答复/)
  assert.match(cue.helper,/需要你来选/)
  await guide(b,'halo')
  await a.keyboard.press('3')
  await Promise.all(both.map(ready))
  await b.locator('#halo .other').fill('保留在第二个标签里的草稿')
  await a.locator('#halo input[value="0"]').check()
  await hit(a,'approve')
  const result=await answer
  assert.deepEqual(result.answers,[['修复']])
  await expect('working')
  await b.locator('#halo .other').waitFor({state:'detached'})
  // Wait for the return camera to settle before the next request.
  await wait(1600)
  const decision=run.ask(edit)
  await expect('approval')
  for(const p of both)await p.keyboard.press('3')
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
  }
  await shot(b,'05-stale-ignored')
  run.report({status:'merging',
    children:[{id:'a',role:'Wisp',description:'看规则',status:'done',note:'已回报'}],
    calls:[{id:'a',kind:'Agent',status:'done',origin:'demo',label:'看规则',actor:'Mica'},
      {id:'e',kind:'Edit',status:'denied',origin:'demo',label:'signal.js',actor:'Mica'}]})
  initial.test=testSignal(initial.files[0].after)
  run.resolve({summary:'为测试窗口同步，模拟拒绝写入。'})
  await expect('complete')
  await Promise.all(both.map(p=>see(p,'#pip-guide[data-kind=notice]')))
  for(const [i,p] of both.entries()){
    const receipt=await shot(p,i===0?'06-a-done':'07-b-done')
    assert.match(receipt.helper,/写入已拒绝/)
    assert.match(receipt.title,/查收结果/)
    await guide(p,'results')
    await see(p,'#reader .answer')
    const visible=await p.locator('#reader').innerText()
    assert(!visible.includes('保留在第二个标签里的草稿'))
    assert.match(visible,/1\s*\/\s*4/)
  }
  await shot(b,'08-proof')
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
