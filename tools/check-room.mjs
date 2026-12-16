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
const expiresAt=new Date(2026,11,17,14,2,7).getTime()
const edit={kind:'Edit',call:'e',actor:'Mica',file:'signal.js',preview:describeFile('signal.js',seed,fixed),expiresAt}
const question={kind:'AskUserQuestion',call:'q',actor:'Mica',questions:[
  {question:'需要调整信标吗？',multiSelect:false,options:[{label:'修复',description:'稍后核准'},{label:'不改'}]}
],expiresAt}
// Actual question returned to the third desktop example. Its first option
// originally pushed the read-only alternative below the fold at 1080p.
const modelQuestion={...question,questions:[{multiSelect:false,
  question:'两位只读子代理已完成检查：规则与实现仅有一处不符——signal.js 第 3 行使用 tick % 7，而 README 要求 8 拍循环（应为 tick % 8 或 tick % cycle.length），其余结构与亮度表均符合。接下来你需要我只出报告，还是直接修复并运行测试验证？',
  options:[{label:'修复并验证（推荐）',description:'将 signal.js 第 3 行改为 tick % 8（或 cycle.length），随后运行 mcp__harbor__test_signal 验证并汇报实际结果。'},
    {label:'只要报告',description:'不改动任何文件，仅保留以上检查结论。'}]}]}
const app=await listen({models:{models:['local/base','local/second'],defaultModel:'local/base'},
  observe:s=>history.push(s),fixture:()=>({
    session:'BROWSER',limits:{timeoutMs:360000,budget:'0.60'},get resumable(){return turns>0},inspect(){return structuredClone(initial)},close(){},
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
// Don't overwrite the machine's clipboard while exercising pasteable code.
await page.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{
    if(window.noCopy)throw Error('disabled')
    window.copied=text
  }}})
})
const wait=ms=>page.waitForTimeout(ms)
const key=k=>page.keyboard.press(k)
const hit=async action=>page.locator('.near [data-op="'+action+'"]').first().click()
const guide=async action=>page.locator('#pip-guide [data-guide="'+action+'"]').click()
const see=sel=>page.locator(sel).first().waitFor({state:'visible'})
const visit=place=>see('#'+place+'.near')
const status=name=>see('body[data-status='+name+']')
const ready=()=>see('#halo.near [data-ready]')
const shot=async label=>{await page.screenshot({path:dest(label+'.png')});console.log(label,history.at(-1)?.status)}
async function checkCorners(id,formats){
  for(const [width,height] of [...formats,[1280,720]]){
    await page.setViewportSize({width,height})
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
    const [a,b]=await Promise.all([page.locator('#'+id+'.near').boundingBox(),page.locator('#pip-guide').boundingBox()])
    for(const box of [a,b])assert(box&&box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height,
      'Outside '+width+'×'+height+' '+id+' '+JSON.stringify(box))
    assert(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y,
      'Pip covered '+id+' '+width+'×'+height)
    if(width!==1280)await shot('fit-'+id+'-'+width)
  }
}
const latest=()=>history.at(-1)
async function tabSignal(label,hex){
  assert.equal(await page.title(),label+' · 控制器测试 · PawOffice · 潮汐工坊')
  const icon=page.locator('head link[rel="icon"]')
  assert.equal(await icon.count(),1)
  const url=await icon.getAttribute('href')
  assert(url.startsWith('data:image/svg+xml,')&&decodeURIComponent(url).includes(hex))
  assert(await page.evaluate(async src=>{
    const img=new Image()
    img.src=src
    await img.decode()
    return img.naturalWidth>0
  },url))
}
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
  await key('h');await see('#pip-guide[data-kind=place]')
  await checkCorners('desk',[[800,600],[1366,768]])
  await key('h')
  const prompt='请查阅信标\n  第 8 拍\n\t不自动修复'
  await page.locator('#brief').fill(prompt)
  await hit('start')
  await status('permission')
  assert.equal(turns,0)
  await visit('halo')
  // Deliberately hang the response after the server received the POST. On
  // reconnect there must be exactly one start and the gate must be usable.
  await reconnect()
  await ready()
  assert.equal(latest().brief,prompt)
  assert.equal(await page.locator('#halo .brief').textContent(),prompt)
  assert.match(await page.locator('#halo .content').innerText(),/6 分钟含等候/)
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
  assert.equal(live.brief,prompt)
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
  await tabSignal('等你核对写入','#ffc267')
  assert.match(await page.locator('#halo .top').innerText(),/14:02:07/)
  await key('h')
  await see('#pip-guide[data-kind=ask] [data-guide=diff]')
  assert.match(await page.locator('#pip-guide p').innerText(),/14:02:07/)
  await shot('03-here')
  await guide('diff')
  await see('#reader')
  assert.equal(await page.locator('#reader [data-op=approve]').count(),0)
  assert.match(await page.locator('#reader header small').innerText(),/14:02:07/)
  await page.locator('#reader [data-read=sample]').click()
  await page.locator('#reader [data-read=copy]').click()
  await see('#reader button:text("已复制")')
  assert.equal(await page.evaluate(()=>window.copied),seed)
  assert.match(await page.locator('#reader article').innerText(),/尚未批准/)
  await page.evaluate(()=>{window.noCopy=true})
  await page.locator('#reader [data-read=copy]').click()
  await see('#reader button:text("已选中")')
  assert.equal((await page.evaluate(()=>getSelection().toString())).trim(),seed.trim())
  assert.equal(latest().status,'approval')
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
  await tabSignal('米卡工作中','#7ff6db')
  const first=live.ask(question),second=live.ask({...question,call:'q2'})
  await status('question')
  await see('#pip-guide[data-kind=ask]')
  await wait(2200)
  assert.equal(await page.locator('body').getAttribute('data-shot'),'run')
  await shot('05-no-camera-steal')
  await tabSignal('等你答复','#ffc267')
  await guide('halo');await visit('halo');await ready()
  await key('h')
  await see('#pip-guide[data-kind=ask]')
  assert.match(await page.locator('#pip-guide p').innerText(),/不会授权写入/)
  assert(await page.locator('#halo .top').evaluate(e=>{
    const round=e.querySelector('.tap')
    return e.scrollWidth<=e.clientWidth+1&&round.scrollWidth<=round.clientWidth+1&&e.clientHeight<45
  }),'Clipped header with a pending decision and a time limit')
  await checkCorners('halo',[[1024,576],[1152,648],[1440,900]])
  await key('Escape')
  await hit('approve')
  await see('#halo .required legend small')
  assert.equal(latest().queued,2)
  await page.locator('#halo .other').fill('仅核对节拍')
  await key('h')
  assert.equal(await page.locator('#halo .other').inputValue(),'仅核对节拍h')
  assert(await page.locator('#pip-guide').isHidden())
  await key('Backspace')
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
  await status('working')
  const long=live.ask(modelQuestion)
  await status('question');await key('3');await visit('halo');await ready()
  await shot('08-long')
  assert(await page.locator('#halo .questions').evaluate(e=>e.scrollHeight<=e.clientHeight+1))
  assert(await page.locator('#halo [data-op=pageQ]').isHidden())
  await page.locator('#halo input[value="1"]').check()
  await key('h')
  await guide('question')
  await see('#reader .full-question')
  assert.match(await page.locator('#reader article').innerText(),/不改动任何文件/)
  assert.match(await page.locator('#reader article').innerText(),/mcp__harbor__test_signal/)
  await shot('08-full')
  await key('Escape')
  assert(await page.locator('#halo input[value="1"]').isChecked())
  await hit('approve')
  assert.deepEqual((await long).answers,[['只要报告']])
  await status('working')
  const many=live.ask({...question,questions:Array.from({length:4},(_,i)=>({
    question:'请选出第 '+(i+1)+' 组需要核对的节拍。',multiSelect:true,
    options:Array.from({length:8},(_,j)=>({label:'第 '+(j+1)+' 拍'}))
  }))})
  await status('question');await key('3');await visit('halo');await ready()
  await see('#halo [data-op=pageQ]')
  await hit('pageQ')
  await page.waitForFunction(()=>document.querySelector('#halo .questions').scrollTop>0)
  await shot('08-multi')
  await hit('question')
  await see('#reader .full-question')
  assert.equal(await page.locator('#reader .report').count(),32)
  await key('Escape')
  for(let i=0;i<4;i++){
    await page.locator('#halo input[name=q'+i+'][value="0"]').check()
    await page.locator('#halo input[name=other'+i+']').fill('备注'+i)
  }
  await hit('approve')
  assert.deepEqual((await many).answers,Array.from({length:4},(_,i)=>['第 1 拍','备注'+i]))
  await status('working')
  const last=latest()
  live.report({status:'merging',children:last.children.map(c=>({...c,status:'done',note:'已回报'})),
    calls:last.calls.map(c=>({...c,status:'done'}))})
  initial.test=testSignal(seed)
  live.resolve({summary:'没有修改。\n\n- **规则**　`cycle[tick % 7]`\n- **原样显示**　`<img src=x>` <button data-read="halo">文字</button>\n```js\n**保留标记**\n```'})
  await status('complete')
  await wait(1400)
  await key('2');await visit('desk')
  assert.match(await page.locator('#desk .title').innerText(),/未通过/)
  await shot('09-delivery')
  await hit('results')
  await see('#reader .answer')
  assert.equal(await page.locator('#reader .answer img,#reader .answer button').count(),0)
  assert.equal(await page.locator('#reader .answer strong').count(),2)
  assert.equal(await page.locator('#reader .answer code').last().innerText(),'<img src=x>')
  assert.match(await page.locator('#reader .answer').innerText(),/\*\*保留标记\*\*/)
  await shot('09-text')
  await key('Escape')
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
  await hit('start');await visit('halo');await ready();await hit('approve');await status('working')
  const expired=live.ask(modelQuestion)
  await key('3');await visit('halo');await ready()
  await hit('question');await see('#reader .full-question')
  live.reject(Object.assign(new Error('internal'),{issue:'timeout',safeMessage:'超过等待时限，待办已撤销。'}))
  await status('failed')
  assert(!(await expired).allow)
  assert.match(await page.locator('#reader header small').innerText(),/已超时/)
  assert.equal(await page.locator('#reader [data-read=halo]').count(),0)
  assert.equal(await page.locator('#reader .full-question').count(),0)
  await shot('11-timeout')
  await tabSignal('本轮未完成','#ff8b67')
  await key('Escape');await key('1')
  await see('#pip-guide[data-kind=error]')
  assert.match(await page.locator('#pip-guide p').innerText(),/超时/)
  await shot('12-timeout')
  await key('2');await visit('desk')
  await hit('new');await visit('halo');await hit('yes');await status('idle')
  assert.equal(latest().turn,0)
  assert.equal(turns,3)
  await key('4');await visit('rack')
  await key('h');await see('#pip-guide[data-kind=place]')
  await checkCorners('rack',[[1600,660],[1024,768]])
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
