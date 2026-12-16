// An adversarial browser walk. The injected turn is a controllable in-memory
// test double, not a model or a CLI. The HTTP server, browser, room, glass,
// SSE, forms, approval controller and reconnect logic are the product code.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {listen} from '../src/server.mjs'
import {file} from '../src/page.mjs'
import {describeFile,seed,fixed,testSignal} from '../src/beacon.js'

const dir=file('evidence/p1/browser/')
mkdirSync(dir,{recursive:true})
const dest=name=>fileURLToPath(new URL(name,dir))
const history=[],answers=[],posts=[],errors=[]
let live,turns=0
const initial={id:'fixture',files:[describeFile('signal.js',seed,seed)],test:null,error:''}
const edit={kind:'Edit',call:'e',actor:'Mica',file:'signal.js',preview:describeFile('signal.js',seed,fixed)}
const question={kind:'AskUserQuestion',call:'q',actor:'Mica',questions:[
  {question:'需要调整信标吗？',multiSelect:false,options:[{label:'修复',description:'稍后核准'},{label:'不改'}]}
]}
const app=await listen({models:{models:['local/base','local/second'],defaultModel:'local/base'},
  observe:s=>history.push(s),fixture:()=>({
    session:'BROWSER',get resumable(){return turns>0},inspect(){return structuredClone(initial)},close(){},
    async turn(ctx){
      turns++
      const plan=Promise.withResolvers()
      live={...ctx,...plan}
      ctx.signal.addEventListener('abort',()=>plan.resolve({summary:'不应出现的迟到答复'}),{once:true})
      ctx.report({status:'working',calls:[{id:'a',kind:'Agent',status:'running',origin:'demo',label:'看规则',actor:'Mica'}],
        children:[{id:'a',role:'Wisp',description:'看规则',status:'running'}]})
      return plan.promise
    }
  })})
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const wait=ms=>page.waitForTimeout(ms)
const key=k=>page.keyboard.press(k)
const hit=async action=>page.locator('.near [data-op="'+action+'"]').first().click()
const guide=async action=>page.locator('#pip-guide [data-guide="'+action+'"]').click()
const see=sel=>page.locator(sel).first().waitFor({state:'visible'})
const visit=place=>see('#'+place+'.near')
const status=name=>see('body[data-status='+name+']')
const ready=()=>see('#halo.near [data-ready]')
const shot=async label=>{await page.screenshot({path:dest(label+'.png')});console.log(label,history.at(-1)?.status)}
const latest=()=>history.at(-1)
const reconnect=async()=>{
  app.disconnect()
  await page.waitForSelector('#desk[data-lost]',{state:'attached'})
  await page.waitForSelector('#desk[data-lost]',{state:'detached'})
}
page.setDefaultTimeout(15500)
page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
const delay=Promise.withResolvers()
let hold=true
await page.route('**/command',async route=>{
  const data=route.request().postDataJSON()
  posts.push(data.action)
  if(hold&&data.action==='start'){
    hold=false
    const response=await route.fetch()
    await delay.promise
    await route.fulfill({response}).catch(()=>{})
  }else await route.continue()
})
try{
  await page.goto(app.origin)
  await status('idle')
  assert(await page.evaluate(()=>!window.PawReview&&!document.querySelector('#lab')))
  await see('#pip-guide')
  await guide('hide')
  await key('Tab')
  await see('#pip-keys :focus-visible')
  await shot('01-tab')
  await key('Enter')
  await see('#pip-guide')
  await guide('desk')
  await visit('desk')
  await page.locator('#brief').fill('browser test')
  await hit('start')
  await status('permission')
  assert.equal(turns,0)
  await visit('halo')
  // Deliberately hang the response after the server received the POST. On
  // reconnect there must be exactly one start and the gate must be usable.
  await reconnect()
  await ready()
  await shot('02-restore')
  await key('h')
  await see('#pip-guide [data-guide=sample]')
  assert.equal(await page.locator('#pip-guide [data-guide=halo]').count(),0)
  await guide('sample')
  await see('#reader')
  assert.equal(turns,0)
  await key('Escape')
  await hit('approve')
  await status('working')
  delay.resolve()
  assert.equal(turns,1)
  assert.deepEqual(posts,['start','approve'])
  await wait(1400)
  await key('3');await visit('halo')
  const primary=await page.locator('#halo button.primary').boundingBox()
  const x=primary.x+primary.width/2,y=primary.y+primary.height/2
  await page.mouse.move(x,y)
  await page.mouse.down()
  const firstWrite=live.ask(edit)
  await status('approval')
  assert(await page.locator('#halo [data-op=approve]').isDisabled())
  await page.mouse.up()
  await ready()
  assert.equal(latest().status,'approval')
  for(const name of ['approve','discard']){
    const b=await page.locator('#halo [data-op='+name+']').boundingBox()
    assert(b.x+b.width<primary.x)
  }
  await shot('03-safe-target')
  await key('h')
  await see('#pip-guide[data-kind=ask] [data-guide=diff]')
  await shot('03-here')
  await guide('diff')
  await see('#reader')
  assert.equal(await page.locator('#reader [data-op=approve]').count(),0)
  await key('Escape')
  await hit('discard')
  answers.push(await firstWrite)
  await status('working')
  await wait(1400)
  await key('8')
  await wait(1550)
  await key('h')
  await see('#pip-guide[data-kind=place]')
  assert.match(await page.locator('#pip-guide p').innerText(),/梭蟹/)
  await shot('04-context')
  const first=live.ask(question),second=live.ask({...question,call:'q2'})
  await status('question')
  await see('#pip-guide[data-kind=ask]')
  await wait(2200)
  assert.equal(await page.locator('body').getAttribute('data-shot'),'run')
  await shot('05-no-camera-steal')
  await guide('halo');await visit('halo');await ready()
  await key('h')
  await see('#pip-guide[data-kind=ask]')
  assert.match(await page.locator('#pip-guide p').innerText(),/不会授权写入/)
  await key('Escape')
  await hit('approve')
  await see('#halo .required legend small')
  assert.equal(latest().queued,2)
  await page.locator('#halo .other').fill('仅核对节拍')
  await hit('back')
  await wait(1450)
  await key('3');await visit('halo');await ready()
  assert.equal(await page.locator('#halo .other').inputValue(),'仅核对节拍')
  await page.locator('#halo input[value="1"]').check()
  assert.equal(await page.locator('#halo .other').inputValue(),'')
  await key('Escape');await wait(1450)
  await key('3');await visit('halo');await ready()
  assert(await page.locator('#halo input[value="1"]').isChecked())
  await shot('06-same-question')
  const firstID=latest().gate.id
  await hit('approve')
  answers.push(await first)
  await page.waitForFunction(id=>{const el=document.querySelector('#halo [data-ready]');return el&&el.dataset.request!==id},firstID)
  assert.equal(await page.locator('#halo input:checked').count(),0)
  assert.equal(await page.locator('#halo .other').inputValue(),'')
  assert.equal(latest().queued,1)
  await shot('07-fresh-question')
  await page.locator('#halo .other').fill('第二个回答')
  await hit('approve')
  answers.push(await second)
  await status('working')
  assert.deepEqual(answers.map(x=>x.answers?.[0]?.[0]),[undefined,'不改','第二个回答'])
  await wait(1400)
  await key('3');await visit('halo')
  await hit('record');await see('#reader')
  const final=live.ask(question)
  await status('question')
  await see('#reader [data-read=halo]')
  assert.equal(await page.locator('#reader [aria-pressed=true]').getAttribute('data-read'),'record')
  await shot('08-reading')
  app.disconnect()
  await page.waitForSelector('#desk[data-lost]',{state:'attached'})
  await page.locator('#reader [data-read=sample]').click()
  assert.match(await page.locator('#reader header small').innerText(),/连接断开/)
  assert.equal(await page.locator('#reader [data-read=halo]').count(),0)
  await page.waitForSelector('#desk[data-lost]',{state:'detached'})
  assert.equal(await page.locator('#reader [aria-pressed=true]').getAttribute('data-read'),'sample')
  await page.locator('#reader [data-read=halo]').click()
  await ready()
  await hit('discard')
  assert.equal((await final).allow,false)
  const last=latest()
  live.report({status:'merging',children:last.children.map(c=>({...c,status:'done',note:'已回报'})),
    calls:last.calls.map(c=>({...c,status:'done'}))})
  initial.test=testSignal(seed)
  live.resolve({summary:'没有修改。'})
  await status('complete')
  await wait(1400)
  await key('2');await visit('desk')
  assert.match(await page.locator('#desk .title').innerText(),/未通过/)
  await shot('09-delivery')
  await hit('compose')
  await page.locator('#brief').fill('接着聊')
  await hit('start');await visit('halo');await ready()
  assert.match(await page.locator('#halo .top').innerText(),/待发第 2 轮/)
  await hit('approve');await status('working')
  await wait(1400)
  await key('3');await visit('halo')
  await hit('cancel')
  await hit('yes')
  await status('cancelled')
  assert.equal(latest().summary,'')
  await key('2');await visit('desk')
  await page.locator('#brief').fill('重新连接后保留的草稿')
  await reconnect()
  assert.equal(await page.locator('#brief').inputValue(),'重新连接后保留的草稿')
  await shot('10-draft')
  await hit('new');await visit('halo');await hit('yes');await status('idle')
  assert.equal(latest().turn,0)
  assert.equal(turns,2)
  assert.deepEqual(errors,[])
  console.log('Room OK',history.length,'states',posts)
}catch(e){
  console.log('focus',await page.evaluate(()=>[document.activeElement?.tagName,document.activeElement?.id,document.activeElement?.parentElement?.id]),posts)
  await shot('error')
  throw e
}finally{
  delay.resolve()
  writeFileSync(dest('run.json'),JSON.stringify({source:'controller fixture · no model',errors,posts,history:history.map(s=>[s.seq,s.status,s.queued])},null,2))
  await browser.close()
  app.close()
}
