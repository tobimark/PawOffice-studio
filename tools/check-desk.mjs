// Walk the three physical devices using real Chrome hit testing and the
// product camera, event stream, reader and controller. The adapter below
// lives in memory and never opens a CLI, external service or project folder.
import {strict as assert} from 'node:assert'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'
import {listen} from '../src/server.mjs'
import {describeFile,seed,fixed,testSignal} from '../src/beacon.js'

const dir=new URL('../src/evidence/p2/desk/',import.meta.url)
mkdirSync(dir,{recursive:true})
const dest=name=>fileURLToPath(new URL(name,dir))
const report={source:'In-memory controller and sample, no CLI or model',states:[],posts:[],photos:[],errors:[]}
const draft='先查阅规则，再问我一次。\n  请核对第 8 拍，不要自行改动。'
const next='继续上次委托。\n  修好信标，然后验证。'
const note='已按要求保留样例。第 8 拍应该熄灭，程序却提前回到了第一拍。\n\n'+
  '信标有八个亮度值，取余时却只用了七个。循环长度改成亮度表的长度后，末尾两拍才能保持熄灭。'+
  '这次未写入修改，当前试机只通过了 1 项。请查收完整记录。'
const prefix=Array.from({length:48},(_,i)=>'// 信标记录 '+(i+1)+'\n').join('')
const before=prefix+seed,after=prefix+fixed
const sample={id:'desk',files:[describeFile('signal.js',before,before)],test:null,error:''}
const edit={kind:'Edit',call:'edit',actor:'Mica',file:'signal.js',preview:describeFile('signal.js',before,after)}
const question={kind:'AskUserQuestion',call:'q',actor:'Mica',questions:[
  {multiSelect:false,question:'第 8 拍信标提前亮起。请确认接下来要做什么。',options:[
    {label:'修复',description:'稍后核对写入。'},{label:'不改',description:'保留样例文件。'}]}
]}
const models=['local/base','local/two','local/three','local/four','local/five','local/six','local/harbor-flash[1m]']
const opened=[],requests=[]
let run,current,turns=0
const app=await listen({models:{models,defaultModel:models[0]},
  observe:s=>{
    current=s
    report.states.push([s.seq,s.status,s.turn,s.gate?.kind])
  },
  fixture:({model})=>{
    opened.push(model)
    return {
      session:'DESK',limits:{timeoutMs:360000,budget:'0.60'},get resumable(){return turns>0},
      inspect(){return structuredClone(sample)},close(){},
      async turn(ctx){
        turns++
        const plan=Promise.withResolvers()
        run={...ctx,...plan}
        ctx.signal.addEventListener('abort',()=>plan.resolve({summary:'已停止'}),{once:true})
        ctx.report({status:'working',
          calls:[{id:'a',kind:'Agent',status:'running',origin:'demo',label:'查阅规则',actor:'Mica'}],
          children:[{id:'a',role:'Wisp',description:'核对信标规则',status:'running'}]})
        return plan.promise
      }
    }
  }
})
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({viewport:{width:1280,height:720}})
page.setDefaultTimeout(20000)
page.on('pageerror',e=>report.errors.push(e.message))
await page.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url())
  if(url.origin!==app.origin&&!['data:','blob:'].includes(url.protocol)){
    report.errors.push('External request')
    return route.abort()
  }
  if(url.pathname==='/command'){
    const body=req.postDataJSON()
    report.posts.push(body.action)
    if(['approve','discard'].includes(body.action))requests.push(body.request)
  }
  await route.continue()
})
const key=k=>page.keyboard.press(k)
const read=k=>page.locator('#reader [data-read='+k+']').click()
const see=s=>page.locator(s).first().waitFor({state:'visible'})
const status=k=>see('body[data-status='+k+']')
const near=id=>see('#'+id+'.near')
const op=k=>page.locator('.near [data-op='+k+']').first()
const hit=k=>op(k).click()
const shot=async label=>{
  const info=await page.evaluate(()=>({place:document.body.dataset.shot,status:document.body.dataset.status,
    viewport:[innerWidth,innerHeight],reading:!!document.querySelector('#reader[open]')}))
  report.photos.push({label,...info})
  await page.screenshot({path:dest(label+'.png')})
  console.log(label,info.place,info.status)
}
async function size(width,height){
  await page.setViewportSize({width,height})
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
}
// Check the projected surface and the actual button hit points after resizing.
// The scrollable article, long prose and clipped model names can be wider.
async function fit(label,id,width,height){
  await size(width,height)
  const selector=id==='reader'?'#reader[open]':'#'+id+'.near'
  const bad=await page.locator(selector).evaluate(panel=>{
    const errors=[]
    const box=panel.getBoundingClientRect()
    if(box.left<0||box.top<0||box.right>innerWidth||box.bottom>innerHeight)errors.push('panel')
    if(panel.id!=='reader'&&Math.abs((box.left+box.right-innerWidth)/2)>8){
      errors.push('misaligned panel at '+Math.round((box.left+box.right)/2))
      for(let el=panel;el;el=el.parentNode){
        if(el.scrollLeft||el.scrollTop)errors.push((el.id||el.tagName)+' scrolled '+el.scrollLeft+'/'+el.scrollTop)
      }
    }
    for(const node of panel.querySelectorAll('button:not(article *),#brief,#filter')){
      const {x,y,width,height}=node.getBoundingClientRect()
      if(!width||!height)continue
      const center=document.elementFromPoint(x+width/2,y+height/2)
      if((!node.disabled&&!node.contains(center))||x<box.left-1||x+width>box.right+1||y<box.top-1||y+height>box.bottom+1)
        errors.push(node.dataset.op||node.dataset.read||node.id)
    }
    return errors
  })
  await shot(label)
  assert.deepEqual(bad,[],label+' clipped or covered controls '+bad.join(', '))
}
async function gate(name){
  await status(name)
  await see('#halo.near main[data-request="'+current.gate.id+'"][data-ready]')
  assert.equal(await page.locator('#desk [data-op=approve], #rack [data-op=approve], #reader [data-op=approve]').count(),0)
}
async function finish(accepted){
  sample.files[0]=describeFile('signal.js',before,accepted?after:before)
  sample.test=testSignal(sample.files[0].after)
  run.report({status:'merging',children:current.children.map(c=>({...c,status:'done',note:'已核对'})),
    calls:[...current.calls.map(c=>({...c,status:'done'})),{id:'edit',kind:'Edit',status:accepted?'done':'denied',origin:'demo',label:'signal.js',actor:'Mica'}]})
  run.resolve({summary:accepted?'已修复并核对 4 项测试。':note})
  await status('complete')
  await near('halo')
  assert.doesNotMatch(await page.locator('#halo').innerText(),/请查收完整记录/)
  assert.match(await op('desk').innerText(),/收件|回执/)
  await shot(accepted?'14-handoff':'10-handoff')
  await hit('desk')
  await near('desk')
  assert.match(await page.locator('#desk .byline').innerText(),/收件/)
  await hit('tests')
  await see('#reader .pulses')
  assert.match(await page.locator('#reader h2').innerText(),accepted?/4\s*\/\s*4/:/1\s*\/\s*4/)
  await key('Escape')
  await near('desk')
  await hit('results')
  await see('#reader .answer')
  assert.match(await page.locator('#reader article').innerText(),accepted?/4\s*\/\s*4/:/1\s*\/\s*4/)
  assert.match(await page.locator('#reader .answer').innerText(),accepted?/已修复/:/请查收完整记录/)
  await shot(accepted?'15-verified':'11-declined')
  await read('close')
  await near('desk')
}
try{
  await page.goto(app.origin)
  await see('body[data-source=controller][data-status=idle]')
  await key('2')
  await near('desk')
  await page.evaluate(()=>{
    const body=document.body
    window.path=[body.dataset.shot]
    new MutationObserver(()=>{
      if(window.path.at(-1)!==body.dataset.shot)window.path.push(body.dataset.shot)
    }).observe(body,{attributes:true,attributeFilter:['data-shot']})
  })
  const brief=page.locator('#brief')
  assert.match(await op('start').innerText(),/投影台/)
  assert.match(await op('rack').innerText(),/模型/)
  await brief.fill(draft)
  await fit('01-draft','desk',800,600)
  await hit('rack')
  await near('rack')
  await fit('02-switchboard','rack',1024,768)
  // The three keys are meshes in the room. A DOM click would bypass picking.
  await page.mouse.click(324,575)
  await hit('archive')
  assert(await op('model').isDisabled())
  await hit('reset')
  await page.mouse.click(515,574)
  await hit('next')
  await see('#rack [data-op=choose7]')
  await hit('prev')
  await page.locator('#filter').fill('harbor')
  assert.equal(await page.locator('#rack .choices button').count(),1)
  await fit('03-model','rack',1600,660)
  await hit('choose7')
  await size(1024,768)
  assert.deepEqual(report.posts,[])
  await page.mouse.click(702,570)
  await see('body[data-seq="1"]')
  assert.equal(current.config.model,models[6])
  await near('rack')
  await hit('desk')
  await near('desk')
  assert.equal(await brief.inputValue(),draft)
  await fit('04-ready','desk',1280,720)
  await page.mouse.click(950,613) // raised return key on the laptop
  await gate('permission')
  assert.deepEqual(opened,[models[6]])
  assert.equal(turns,0)
  assert.equal(current.brief,draft)
  await fit('05-preflight','halo',1024,576)
  await hit('sample')
  await see('#reader[open]')
  await key('Control+Enter')
  assert.equal(turns,0)
  assert.equal(await page.locator('#reader pre.numbered').textContent(),before)
  await key('Escape')
  await gate('permission')
  await hit('approve')
  await status('working')
  await see('body[data-shot=room]')
  await key('3');await near('halo')
  assert.equal(run.brief,draft)
  assert.equal(await page.locator('#halo .seat').count(),6)
  await fit('06-roster','halo',1920,1080)
  report.frameMs=await page.evaluate(()=>new Promise(resolve=>{
    const samples=[]
    let start,previous
    function tick(time){
      start??=time
      if(previous!=null)samples.push(+(time-previous).toFixed(2))
      previous=time
      if(time-start<2000)return requestAnimationFrame(tick)
      samples.sort((a,b)=>a-b)
      resolve({width:innerWidth,height:innerHeight,n:samples.length,median:samples[Math.floor(samples.length/2)],
        p95:samples[Math.floor(samples.length*.95)],max:samples.at(-1)})
    }
    requestAnimationFrame(tick)
  }))
  await hit('seat0')
  assert.match(await page.locator('#halo').innerText(),/核对信标规则/)
  await hit('ledger')
  await hit('record')
  await see('#reader[open]')
  const reply=run.ask(question)
  await status('question')
  await read('halo')
  await gate('question')
  await page.locator('#halo .other').fill('先给我看差异')
  await hit('question')
  await see('#reader .full-question')
  await read('close')
  await gate('question')
  assert.equal(await page.locator('#halo .other').inputValue(),'先给我看差异')
  await fit('07-answer','halo',800,600)
  await hit('approve')
  assert.deepEqual((await reply).answers,[['先给我看差异']])
  await status('working')
  const proposal=run.ask(edit)
  await gate('approval')
  await hit('diff')
  await see('#reader .source-code')
  await fit('08-long-file','reader',800,600)
  await page.locator('#reader .source-code .plus').scrollIntoViewIfNeeded()
  assert.match(await page.locator('#reader .source-code .plus').innerText(),/cycle.length/)
  await shot('09-delta')
  await read('sample')
  assert.equal(await page.locator('#reader pre.numbered').textContent(),before)
  await read('close')
  await gate('approval')
  await fit('10-review','halo',1280,720)
  await hit('discard')
  assert.equal((await proposal).allow,false)
  await status('working')
  await finish(false)
  assert.equal(current.project.test.passed,1)
  assert.equal(current.project.files[0].after,before)
  await fit('12-receipt','desk',1024,576)
  await hit('compose')
  await brief.fill(next)
  await hit('new')
  await near('desk')
  await hit('no')
  assert.equal(await brief.inputValue(),next)
  await hit('rack')
  await near('rack')
  await hit('model')
  await hit('choose1')
  await hit('configure')
  await fit('13-keep-session','rack',1024,768)
  await page.mouse.click(702,570) // repeating the physical key cannot confirm a session change
  assert.equal(current.turn,1)
  await hit('no')
  await key('Escape')
  await near('desk')
  assert.equal(await brief.inputValue(),next)
  assert.equal(current.config.model,models[6])
  await brief.focus()
  await key('Control+Enter')
  await gate('permission')
  assert.equal(turns,1)
  await hit('approve')
  await status('working')
  await see('body[data-shot=room]')
  await key('3');await near('halo')
  assert.equal(run.brief,next)
  assert.equal(turns,2)
  assert.equal(opened.length,1)
  const retry=run.ask(edit)
  await gate('approval')
  await fit('14-confirm','halo',1366,768)
  await hit('approve')
  assert.equal((await retry).allow,true)
  await status('working')
  await finish(true)
  assert.equal(current.project.test.passed,4)
  assert.equal(current.project.files[0].after,after)
  await hit('new')
  await near('desk')
  await size(1280,720)
  await page.mouse.click(950,613)
  assert.equal(current.turn,2)
  await hit('yes')
  await status('idle')
  assert.equal(current.turn,0)
  // An editable draft and a read-only rehearsal have separate buffers.
  await brief.fill(draft)
  await hit('rack')
  await near('rack')
  await hit('host')
  await hit('archive')
  await hit('configure')
  await see('body[data-source=rehearsal]')
  await hit('desk')
  await near('desk')
  assert(await brief.evaluate(el=>el.readOnly))
  assert.notEqual(await brief.inputValue(),draft)
  await fit('16-local','desk',800,600)
  await hit('rack')
  await near('rack')
  await hit('host')
  await hit('claude')
  await hit('configure')
  await see('body[data-source=controller]')
  await hit('desk')
  await near('desk')
  assert.equal(await brief.inputValue(),draft)
  await fit('17-restored','desk',1366,768)
  report.path=await page.evaluate(()=>window.path)
  assert.deepEqual(report.path,['desk','rack','desk','escort','halo','room','halo','desk','rack','desk','escort','halo','room','halo','desk','rack','desk','rack','desk'])
  assert.deepEqual(report.posts,['configure','start','approve','approve','discard','start','approve','approve','new','configure','configure'])
  assert.equal(new Set(requests).size,5)
  assert.deepEqual(report.errors,[])
  console.log('Desk hand-offs OK',report.path,report.frameMs)
}catch(error){
  console.error(report.states,await page.evaluate(()=>[window.path,document.querySelector('.near')?.innerText]))
  await shot('error')
  throw error
}finally{
  writeFileSync(dest('run.json'),JSON.stringify(report,null,2))
  await browser.close()
  app.close()
}
