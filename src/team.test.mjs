import test from 'node:test'
import assert from 'node:assert/strict'
import {setImmediate as settle} from 'node:timers/promises'
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {team,artwork,rehearsal,roster} from './team.mjs'
import {projectModels,claudeArgs,trace} from './host.mjs'
import {project} from './server.mjs'
import patterns from './fixture.json' with {type:'json'}

const model='provider/demo-A[1m]'
const brief='雾港七号台。设计两帧潮青色脉动心形灯，中心明暗交替。'
const design={title:'潮汐心动',palette:'lagoon',frames:patterns[0].frames.slice(0,2)}
const raw={...design,frames:design.frames.map(frame=>frame.match(/.{6}/g))}
const previous={...design,title:'旧灯阵',palette:'amber'}
const vote={pass:true,reason:'图案与明暗符合委托'}
const summary={note:'灯谱可用'}
const action=(action,{seq,id})=>({action,seq,id})
function child(role,id,reply){
  const ref={type:'system',tool_use_id:id,task_id:'task-'+id}
  return [
    {type:'assistant',message:{content:[{type:'tool_use',name:'Agent',id,input:{subagent_type:role}}]}},
    {...ref,subtype:'task_started',task_type:'local_agent',subagent_type:role},
    {...ref,subtype:'task_notification',status:'completed',summary:JSON.stringify(reply)}
  ]
}
const [request,start,done]=child('relay','call-relay',raw)
const verify=child('kite','call-kite',vote)
const quick=[request,start,done,...verify]
function pair(a,b){
  const v=child(a,'call-'+a,summary),w=child(b,'call-'+b,summary)
  return [v[0],w[0],v[1],w[1],w[2],v[2]]
}
const six=[...pair('wisp','rover'),request,start,done,...pair('forge','skiff'),...verify]
function replay(sequence=quick,answer=vote){
  return observe=>{
    for(const event of sequence)observe(event)
    return JSON.stringify(answer)
  }
}
// Inject at the native stream boundary. No Claude binary or network is used.
function fixture(scripts=[],storage={}){
  const roots=[],inputs=[],updates=[],saved=[]
  const api=team({
    defaultModel:model,models:[model,'provider/second'],
    read:()=>saved.at(-1)??previous,
    save:d=>saved.push(d),
    ...storage,
    push:s=>updates.push(s),
    open({ended,model}){
      const session='local-'+roots.length
      const root={session,model,closed:false,close(){this.closed=true;ended()},
        async turn(input,notify){
          inputs.push(input)
          const run=trace(input.full,notify)
          return run.finish(await scripts.shift()(run.observe))
        }}
      roots.push(root)
      return root
    }
  })
  const start=(full=false)=>api.dispatch({action:'start',seq:api.snapshot().seq,brief,full})
  const fresh=()=>api.dispatch({action:'new',seq:api.snapshot().seq})
  const configure=(backend,model='')=>api.dispatch({action:'configure',seq:api.snapshot().seq,backend,model})
  const send=(name,s=api.snapshot())=>api.dispatch(action(name,s))
  const run=async(full=false)=>{
    assert(start(full))
    assert(send('approve'))
    await settle()
    return api.snapshot()
  }
  return {...api,roots,inputs,updates,saved,start,fresh,configure,send,run}
}

test('屏幕只获取去重且安全的模型名称',()=>{
  const settings={model,env:{TOKEN:'ignore'},modelPicker:{options:[
    {label:'ignore',model:'other/fast'},{model},{model:'provider/second'},
    null,{},...[0,'','--debug','x/../path','sk-example','x/ghp_example','a\nb','x b','https://invalid.dev','a'.repeat(95)].map(model=>({model}))
  ]}}
  assert.deepEqual(projectModels(settings),{defaultModel:model,models:[model,'provider/second','other/fast']})
  settings.modelPicker.options.push(...Array.from({length:90},(_,i)=>({model:'other/demo-'+i})))
  assert.equal(projectModels(settings).models.length,80)
})
test('主会话仅允许六名原生代理，无其他工具，子代理继承模型',()=>{
  const args=claudeArgs('abc',model)
  const field=s=>args[args.indexOf(s)+1]
  assert.equal(field('--model'),model)
  assert.equal(field('--tools'),'Agent')
  assert.equal(field('--max-budget-usd'),'0.60')
  assert.equal(field('--permission-mode'),'dontAsk')
  assert.equal(field('--agent'),'mica')
  assert.throws(()=>claudeArgs('abc','--help'))
  const names=roster.map(r=>r.toLowerCase()),agents=JSON.parse(field('--agents'))
  assert.deepEqual(Object.keys(agents),['mica',...names])
  assert.deepEqual(args.slice(args.indexOf('--allowedTools')+1,args.indexOf('--agents')),names.map(n=>'Agent('+n+')'))
  for(const name of names){
    assert.deepEqual(agents[name].tools,[])
    assert.equal(agents[name].model,'inherit')
  }
})
test('首次请求不会发起调用或写盘，拒绝、过期确认和重复请求均无副作用',()=>{
  const f=fixture()
  assert(f.start())
  const pending=f.snapshot()
  assert.equal(pending.status,'permission')
  assert(!f.configure('archive'))
  assert(!f.fresh())
  assert(!f.start())
  assert(f.send('discard'))
  assert(!f.send('approve',pending))
  assert.equal(f.snapshot().status,'cancelled')
  assert.deepEqual(f.snapshot().published,previous)
  assert.equal(f.roots.length,0)
  assert.equal(f.saved.length,0)
  assert(f.start())
  assert(!f.send('approve',{...pending,seq:f.snapshot().seq}))
  assert.equal(f.roots.length,0)
})
test('两次授权分别绑定当前状态，只派出指定两人，拒绝写入保留旧版',async()=>{
  const f=fixture([replay()])
  assert(f.start())
  const first=f.snapshot()
  assert(f.send('approve'))
  assert(!f.send('approve',first))
  await settle()
  const s=f.snapshot()
  assert.equal(s.status,'review')
  assert.deepEqual(f.inputs,[{brief,previous,full:false}])
  assert.deepEqual(s.design,design)
  assert.deepEqual(s.children.map(c=>[c.role,c.status]),[['Relay','done'],['Kite','done']])
  assert(!f.configure('archive'))
  assert(!f.fresh())
  assert(!f.send('approve',first))
  assert(!f.saved.length)
  assert(f.send('discard'))
  assert.deepEqual(f.snapshot().published,previous)
  assert(!f.send('approve',s))
  assert(!f.saved.length)
})
test('全队协作会话中六个唯一任务及并行阶段均有对应的原生事件',async()=>{
  const f=fixture([replay(six)])
  const s=await f.run(true)
  assert.equal(s.status,'review')
  assert.equal(f.roots.length,1)
  assert.deepEqual(s.children.map(c=>c.role),roster)
  assert.equal(new Set(s.children.map(c=>c.task)).size,6)
  assert.equal(new Set(s.children.map(c=>c.id)).size,6)
  assert(s.children.every(c=>c.note&&c.status==='done'))
  assert(f.updates.some(s=>s.children.filter(c=>c.status==='running').length===2))
  assert(f.updates.every((s,i)=>s.seq===i+1))
  assert(f.send('approve',s))
  assert(!f.send('approve',s))
  assert.deepEqual(f.saved,[design])
  assert.equal(f.snapshot().status,'approved')
})
test('换线及重开会话仅在任务结束后可用，当前轮拒绝后可沿用同一主会话',async()=>{
  const f=fixture([replay(),replay(),replay(six)])
  assert(!f.configure('claude','other/not-in-settings'))
  assert(!f.configure('archive',model))
  assert(f.configure('claude',model))
  assert.equal(f.roots.length,0)
  const a=await f.run()
  assert.equal(f.roots[0].model,model)
  assert(f.send('approve'))
  assert(f.start())
  assert(f.send('discard'))
  const b=await f.run()
  assert.equal(a.session,b.session)
  assert.equal(f.inputs[1].previous.title,design.title)
  assert.deepEqual([a.turn,b.turn],[1,2])
  assert.notEqual(a.id,b.id)
  assert(!f.send('approve',{...a,seq:b.seq}))
  assert(f.send('discard'))
  assert.equal(f.roots.length,1)
  assert(f.configure('claude'))
  assert.equal(f.roots[0].closed,true)
  const c=await f.run(true)
  assert.equal(c.turn,1)
  assert.notEqual(a.session,c.session)
  assert.deepEqual(c.published,design)
  assert(f.send('discard'))
  assert(f.fresh())
  assert(!f.snapshot().open)
})
test('后台启动时不会提前完成，撤回关闭主会话，忽略延迟事件',async()=>{
  const gate=Promise.withResolvers()
  let early
  const f=fixture([async observe=>{
    observe(request)
    observe({...start,is_backgrounded:true})
    observe({type:'user',message:{content:[{type:'tool_result',tool_use_id:'call-relay',content:'Async agent launched'}]}})
    early=observe({type:'result',subtype:'success',result:'正在等待子任务'})
    await gate.promise
    return replay([done,...verify])(observe)
  },replay()])
  const active=await f.run()
  assert.equal(early,false)
  assert.equal(active.status,'working')
  assert.equal(active.children[0].status,'running')
  assert(!f.send('approve'))
  assert(!f.configure('archive'))
  assert(f.send('cancel'))
  assert.equal(f.roots[0].closed,true)
  assert.equal(f.snapshot().children[0].status,'cancelled')
  const s=await f.run()
  gate.resolve()
  await settle()
  assert.deepEqual(f.snapshot(),s)
  assert.equal(s.status,'review')
  assert.equal(f.roots.length,2)
})
test('重复投递、无关任务和嵌套代理的事件不会制造额外角色',async()=>{
  const f=fixture([replay([request,request,start,start,{...done,task_id:'another-task'},
    {...verify[0],parent_tool_use_id:'call-relay'}, {...done,tool_use_id:'unknown'},done,done,...verify])])
  const s=await f.run()
  assert.equal(s.status,'review')
  assert.equal(s.children.length,2)
  assert.equal(f.updates.filter(s=>s.children[0]?.status==='running').length,1)
})
test('每次主代理派遣只送一件 Agent 货，重开同一会话也从空带开始',async()=>{
  const task=structuredClone(request)
  task.message.content[0].name='Task'
  const f=fixture([replay([task,...quick]),replay(six)])
  const a=await f.run()
  assert.deepEqual(a.calls,a.children.map(({id})=>({id,kind:'Agent'})))
  assert(f.send('approve'))
  assert(f.start(true))
  assert.deepEqual(f.snapshot().calls,[])
  assert(f.send('approve'))
  await settle()
  const b=f.snapshot()
  assert.equal(a.session,b.session)
  assert.deepEqual(b.calls,b.children.map(({id})=>({id,kind:'Agent'})))
  assert.equal(b.calls.length,6)
  assert(f.send('discard'))
  assert.deepEqual(f.snapshot().calls,[])
})
test('只识别活动子任务内的工具请求，重发、回执和参数不会上带',async()=>{
  const names=['Read','Write','Edit','MultiEdit','Grep','Glob','Bash','private-tool']
  const nested={...request,parent_tool_use_id:'call-relay',message:{content:names.map((name,i)=>({
    type:'tool_use',id:'private-id-'+i,name,input:{command:'private-command',path:'private-path'}
  }))}}
  const result={type:'user',parent_tool_use_id:'call-relay',message:{content:[
    {type:'tool_result',tool_use_id:'private-id-1',content:'private-result'}
  ]}}
  const f=fixture([replay([request,nested,start,{...nested,parent_tool_use_id:'unrelated'},
    nested,result,nested,done,nested,...verify])])
  const s=await f.run()
  assert.equal(s.status,'review')
  assert.deepEqual(s.children.map(c=>c.role),['Relay','Kite'])
  assert.deepEqual(s.calls.map(c=>c.kind),['Agent','Read','Write','Edit','Edit','Grep','Glob','Bash','Other','Agent'])
  assert.equal(new Set(s.calls.map(c=>c.id)).size,s.calls.length)
  for(const c of s.calls){
    assert.match(c.id,/^[a-f0-9]{12}$/)
    assert.deepEqual(Object.keys(c).sort(),['id','kind'])
  }
  assert(!JSON.stringify(f.updates).includes('private-'))
})
test('工具观察窗口保留最近 64 条，移出窗口的请求重发也不会再次入列',()=>{
  const updates=[]
  const {observe}=trace(false,e=>updates.push(e))
  observe(request)
  observe(start)
  const packet={...request,parent_tool_use_id:'call-relay',message:{content:
    Array.from({length:80},(_,i)=>({type:'tool_use',id:'r-'+i,name:'Read'}))}}
  observe(packet)
  observe(packet)
  assert.equal(updates.length,82)
  assert.equal(updates[0].calls.length,1)
  assert.equal(updates.at(-1).calls.length,64)
  assert(updates.at(-1).calls.every(c=>c.kind==='Read'))
})
test('演练经授权才发送示例工具请求，撤回能停止出货并清空旧轮次',t=>{
  t.mock.timers.enable({apis:['Date','setTimeout']})
  const f=fixture()
  assert(f.configure('archive'))
  assert(f.start(true))
  t.mock.timers.tick(10000)
  assert.deepEqual(f.snapshot().calls,[])
  assert(f.send('approve'))
  t.mock.timers.tick(3900)
  assert.equal(f.snapshot().calls.length,1)
  t.mock.timers.tick(4600)
  const calls=f.snapshot().calls
  assert.deepEqual(calls.map(c=>c.kind),['Read','Glob','Grep','Read','Edit','Bash','Write','Agent'])
  assert(calls.every(c=>c.demo&&c.id.startsWith('DEMO-')))
  assert(f.send('cancel'))
  assert.deepEqual(f.snapshot().calls,[])
  assert(f.start(false))
  assert(f.send('approve'))
  t.mock.timers.tick(8000)
  assert.deepEqual(f.snapshot().calls.map(c=>c.kind),['Read','Edit','Grep'])
  assert.equal(f.roots.length,0)
  assert.equal(f.saved.length,0)
})
for(const [name,sequence,answer,full=false] of [
  ['缺少全部子任务',[]],
  ['六人任务仅返回两人',quick,vote,true],
  ['两人任务混入未选席位',six],
  ['复核提前启动',[...verify,request,start,done]],
  ['完成通知与任务编号不符',[request,start,{...done,task_id:'unrelated'},...verify]],
  ['启动角色和派发角色不符',[request,{...start,subagent_type:'kite'},done,...verify]],
  ['子任务执行失败',[request,start,{...done,status:'failed'},...verify]],
  ['同一个角色被重复派发',[...quick,...child('relay','second',design)]],
  ['两个代理使用同一任务标识',[request,start,done,verify[0],{...verify[1],task_id:start.task_id},verify[2]]],
  ['主代理擅自改变稿件',quick,{...vote,design:previous}],
  ['复核对象与原稿不一致',[request,start,done,...child('kite','kite',{...vote,design:previous})]],
  ['主代理将未通过的复核改为通过',[request,start,done,...child('kite','kite',{...vote,pass:false})]],
  ['复核未通过',[request,start,done,...child('kite','kite',{...vote,pass:false})],{...vote,pass:false}],
  ['子代理返回无效稿件',[request,start,{...done,summary:'{}'},...verify]],
  ['未授权工具',[...quick,{type:'assistant',message:{content:[{type:'tool_use',name:'Edit',id:'evil'}]}}]]
]){
  test(name+'时没有写入权限',async()=>{
    const f=fixture([replay(sequence,answer)])
    const s=await f.run(full)
    assert.equal(s.status,'failed')
    assert(!f.send('approve'))
    assert.deepEqual(f.saved,[])
    assert.deepEqual(s.published,previous)
  })
}
test('演练走两次授权，演练数据与线上作品隔离',t=>{
  t.mock.timers.enable({apis:['Date','setTimeout']})
  const f=fixture()
  assert(f.configure('archive'))
  assert(f.start(true))
  t.mock.timers.tick(20000)
  assert.equal(f.snapshot().status,'permission')
  assert(f.send('approve'))
  t.mock.timers.tick(1550)
  assert.equal(f.snapshot().children.filter(c=>c.status==='running').length,2)
  t.mock.timers.tick(14500)
  assert.equal(f.snapshot().status,'review')
  assert.deepEqual(f.snapshot().children.map(c=>c.role),roster)
  assert(!f.snapshot().published)
  assert(f.send('approve'))
  assert.equal(f.snapshot().published.frames.length,2)
  assert.equal(f.snapshot().published.title,'雨夜心跳')
  assert.equal(f.roots.length,0)
  assert.equal(f.saved.length,0)
  assert(f.configure('claude'))
  assert.deepEqual(f.snapshot().published,previous)
})
test('离线演练不能切入在线模式，撤回和关闭后清除全部演练计时器',t=>{
  t.mock.timers.enable({apis:['Date','setTimeout']})
  const f=rehearsal(()=>{})
  assert(!f.dispatch({action:'configure',seq:0,backend:'claude',model:''}))
  for(const op of ['cancel','close']){
    assert(f.dispatch({action:'start',brief,seq:f.snapshot().seq}))
    assert(f.dispatch(action('approve',f.snapshot())))
    t.mock.timers.tick(1600)
    if(op==='cancel')assert(f.dispatch(action('cancel',f.snapshot())))
    else f.close()
    const before=f.snapshot()
    t.mock.timers.tick(20000)
    assert.deepEqual(f.snapshot(),before)
  }
})
test('灯谱严格限定为 6×6、2–6 帧及三档亮度，不允许任意路径或代码',()=>{
  for(const {choice,...d} of patterns)assert.deepEqual(artwork.parse(d),d)
  for(const bad of [{path:'evil'},{title:'<foo>'},{palette:'green'},{frames:['0'.repeat(36),'3'.repeat(36)]},
    {frames:['0'.repeat(36),'0'.repeat(36)]},{frames:['111','222']},
    {frames:['0'.repeat(36)]},{frames:Array(7).fill('0'.repeat(36))}]){
    assert(!artwork.safeParse({...design,...bad}).success)
  }
  const f=fixture()
  assert.throws(()=>f.dispatch({action:'start',seq:0,brief,path:'C:/bogus'}))
  assert.throws(()=>f.dispatch({action:'start',seq:0,brief:'bad\ninput'}))
})
function directory(){
  const root=new URL('../.cache/session/',import.meta.url)
  mkdirSync(root,{recursive:true})
  return pathToFileURL(mkdtempSync(fileURLToPath(root)+'test-')+'/')
}
test('一次真实文件写入仅在第二次批准之后进行，重启可恢复',async()=>{
  const dir=directory(),file=new URL('lights.json',dir)
  const f=fixture([replay(six)],project(dir))
  const pending=await f.run(true)
  assert.equal(pending.status,'review')
  assert.deepEqual(readdirSync(dir),[])
  assert(f.send('approve'))
  assert.deepEqual(readdirSync(dir),['lights.json'])
  assert.deepEqual(JSON.parse(readFileSync(file,'utf8')),design)
  const fresh=fixture([],project(dir))
  assert.deepEqual(fresh.snapshot().published,design)
})
test('已有文件损坏时仍可进入工作室，不发送给模型，也不会自动覆盖',async()=>{
  const dir=directory(),file=new URL('lights.json',dir)
  writeFileSync(file,'incomplete')
  const f=fixture([],project(dir))
  assert.equal(f.snapshot().status,'failed')
  assert.equal((await f.run()).status,'failed')
  assert(!f.roots.length)
  assert.equal(readFileSync(file,'utf8'),'incomplete')
  assert(f.configure('archive'))
})
test('项目在授权等待期间变更，不外发新内容，也不覆盖更新的灯谱',async()=>{
  const dir=directory(),file=new URL('lights.json',dir)
  const f=fixture([replay()],project(dir))
  assert(f.start(true))
  writeFileSync(file,JSON.stringify(previous))
  assert(f.send('approve'))
  assert.equal(f.snapshot().status,'failed')
  assert.equal(f.roots.length,0)
  const pending=await f.run()
  assert.equal(pending.status,'review')
  writeFileSync(file,JSON.stringify({...previous,title:'最新灯阵'}))
  assert(f.send('approve'))
  assert.equal(f.snapshot().status,'failed')
  assert.equal(JSON.parse(readFileSync(file,'utf8')).title,'最新灯阵')
})
