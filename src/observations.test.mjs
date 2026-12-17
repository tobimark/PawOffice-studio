import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {observations,testTool,visible} from './observations.mjs'
import {nativeArgs,permission} from './claude.mjs'
import {testSignal,seed,fixed} from './beacon.js'
import {stationFor} from './roles.js'
import {guidance,pointAt,workLink,cueFor} from './directions.js'

const init={type:'system',subtype:'init',model:'test/model'}
const done={type:'result',is_error:false,subtype:'success',result:'完成'}
const call=(id,name,input={},extra={})=>({tool_use_id:id,tool_name:name,input,...extra})
const start=(id,subagent_type='scout',extra={})=>({type:'system',subtype:'task_started',subagent_type,
  task_type:'local_agent',task_id:'task-'+id,tool_use_id:id,is_backgrounded:false,...extra})
const end=id=>({type:'system',subtype:'task_notification',task_id:'task-'+id,tool_use_id:id,status:'completed',summary:'已交付'})
const message=(block,parent=null,extra={})=>({type:'user',parent_tool_use_id:parent,message:{content:[block]},...extra})
const result=(tool_use_id,parent=null,extra={})=>message({type:'tool_result',tool_use_id,...extra},parent)
const hash=v=>createHash('sha256').update(v).digest('hex')
const file='signal.js'
const edit={file_path:file,old_string:'tick % 7',new_string:'tick % cycle.length'}
function sample(ready=true){
  let code=seed
  const states=[]
  const bench={
    change(text=fixed){code=text},
    inspect:()=>({files:[{name:file,hash:hash(code)}]}),
    runTests:()=>({...testSignal(code),hash:hash(code)}),
    checkTool:()=>({ok:true,file,hash:hash(code),nextHash:hash(fixed)})
  }
  const trace=observations({report:s=>states.push(structuredClone(s)),bench})
  if(ready)trace.observe(init)
  return {...trace,bench,states}
}
function agent(t,id,type='scout'){
  const c=t.request(call(id,'Agent',{subagent_type:type,description:'只读复核'}))
  assert(t.decide(c,true))
  return c
}
test('主会话工具边界与只读子任务使用同一模型，禁用后台和任意脚本',async()=>{
  const flags=nativeArgs({session:crypto.randomUUID(),model:'test/model'})
  const values=key=>flags[flags.indexOf(key)+1]
  assert.equal(values('--permission-prompt-tool'),'stdio')
  assert.equal(values('--permission-mode'),'manual')
  for(const key of ['--restricted','--strict-mcp-config','--disable-slash-commands'])assert(flags.includes(key))
  assert(!flags.includes('--dangerously-skip-permissions'))
  assert(!values('--tools').includes('Bash'))
  const ask=JSON.parse(values('--settings')).permissions.ask
  assert(values('--tools').split(',').every(t=>ask.includes(t)))
  assert(ask.includes(testTool))
  for(const a of Object.values(JSON.parse(values('--agents')))){
    assert.equal(a.model,'inherit')
    assert.deepEqual(a.tools,['Read','Glob','Grep'])
  }
  const signal=new AbortController().signal
  const p=(name,input,other={},extra={})=>permission({raw:call('x',name,input,other),item:{id:'x',...extra},signal})
  for(const name of ['Bash','WebFetch','NotebookEdit','Unknown','mcp__other__test_signal']){
    assert.equal((await p(name,{})).behavior,'deny')
  }
  const args={subagent_type:'scout',description:'查阅',prompt:'read'}
  for(const add of [{isolation:'worktree'},{model:'other'},{run_in_background:true},{subagent_type:'general-purpose'}]){
    assert.equal((await p('Agent',{...args,...add})).behavior,'deny')
  }
  assert.equal((await p('Agent',args)).updatedInput.run_in_background,false)
  const mcp={mcp_server:{name:'harbor',source:'dynamic'}}
  assert.equal((await p(testTool,{},mcp)).behavior,'allow')
  assert.equal((await p(testTool,{path:'.'},mcp)).behavior,'deny')
  for(const name of [testTool,'Agent','Edit','Write','AskUserQuestion']){
    assert.equal((await p(name,{},mcp,{parent:'child'})).behavior,'deny')
  }
})
test('主工具与不同子任务复用原始标识时按父请求区分，控制请求可先到',()=>{
  const t=sample()
  for(const id of ['one','two']){
    const type=id==='one'?'scout':'reviewer'
    agent(t,id,type)
    t.observe(start(id,type))
    const entry=t.request(call('same','Read',{file_path:file},{agent_id:'task-'+id}))
    assert(t.decide(entry,true))
    t.observe(message({type:'tool_use',id:'same',name:'Read',input:{file_path:file}},id,{type:'assistant'}))
    assert(!t.request(call('same','Read',{file_path:file},{agent_id:'task-'+id})))
  }
  const a=t.request(call('same','Read',{file_path:file}))
  assert(t.decide(a,true))
  assert(!t.request(call('bogus','Read',{}, {agent_type:'scout'})))
  assert(!t.request(call('bogus','Read',{}, {agent_id:'task-one',parent_tool_use_id:'two'})))
  assert(!t.observe(done))
  t.observe(result('same','two'))
  t.observe(end('two'));t.observe(end('two'))
  t.observe(result('same'))
  t.observe(result('same','one'))
  t.observe(end('one'))
  const summary=t.observe(done)
  assert.equal(summary.hash,hash(seed))
  const {children,calls}=t.state()
  assert.deepEqual(children.map(c=>c.role),['Wisp','Kite'])
  const reads=calls.filter(c=>c.kind==='Read')
  assert.deepEqual(reads.map(c=>c.actor),['Wisp','Kite','Mica'])
  assert.equal(new Set(reads.map(c=>c.id)).size,3)
  assert(reads.every(c=>c.status==='done'))
  assert(!JSON.stringify(t.states).includes('task-one'))
  assert.equal(calls.filter(c=>c.origin==='host').length,1)
  assert.equal(calls.at(-1).status,'failed')
  assert(!t.request(call('late','Read',{},{agent_id:'task-one'})))
})
test('第七个并行任务留在投影台记录，不能抢占六个工位或皮普，释放后可复用',()=>{
  const t=sample()
  for(let i=0;i<8;i++){const id='s'+i;agent(t,id);t.observe(start(id))}
  const roles=t.state().children.map(c=>c.role)
  assert.equal(new Set(roles.slice(0,6)).size,6)
  assert(roles.slice(0,6).every(stationFor))
  assert.deepEqual(roles.slice(6),[null,null])
  t.observe(end('s3'))
  agent(t,'reuse')
  assert.equal(t.state().children.at(-1).role,roles[3])
  assert(!roles.includes('pip'))
})
test('无法归属的任务、后台任务和提前返回均不会得到成功凭据',()=>{
  assert.throws(()=>sample(false).request(call('t','Read')),/初始化/)
  for(const extra of [{is_backgrounded:true},{subagent_type:'reviewer'},{task_type:'local_bash'}]){
    const t=sample()
    agent(t,'x')
    assert.throws(()=>t.observe(start('x','scout',extra)),/前台/)
  }
  const t=sample()
  agent(t,'one')
  t.observe(start('one'))
  const c=t.request(call('read','Read',{file_path:file},{agent_id:'task-one'}))
  assert.throws(()=>t.observe(end('one')),/未完成/)
  assert.throws(()=>t.observe(result('read','one')),/提前/)
  t.decide(c,true)
  assert.throws(()=>t.observe(result('read','one',{is_error:'false'})),/无法确认/)
  t.observe(result('read','one',{is_error:true}))
  assert.equal(c.status,'failed')
  assert(!t.decide(c,true))
  const b=t.request(call('bash','Bash'))
  t.decide(b,false,'拒绝')
  assert.throws(()=>t.observe(result('bash')),/被拒绝/)
})
test('拒绝一次后不能通过另一工具重复申请，等待时文件变化也不放行',async()=>{
  const {bench}=sample()
  const controller=new AbortController()
  let calls=0
  const shared={bench,signal:controller.signal,writes:new Set(),denied:new Set(),ask:async()=>{calls++;return {allow:false}}}
  const submit=(name,input,opts={})=>permission({...shared,raw:call(name,name,input),item:{id:name},...opts})
  assert.equal((await submit('Edit',edit)).behavior,'deny')
  assert.equal((await submit('Write',{file_path:file,content:fixed})).behavior,'deny')
  assert.equal(calls,1)
  await assert.rejects(submit('Edit',edit,{denied:new Set(),ask:async()=>{bench.change();return {allow:true}}}),/文件改变/)
})
test('写入、试机和进程答复绑定同一个版本，结果文本无法伪造写入',()=>{
  function proposed(){
    const t=sample()
    const c=t.request(call('edit','Edit',edit))
    t.decide(c,true,'',{nextHash:hash(fixed)})
    return t
  }
  const a=proposed()
  assert.throws(()=>a.observe(result('edit')),/磁盘/)
  const b=proposed()
  b.bench.change()
  b.observe(result('edit'))
  const m=b.request(call('test',testTool))
  b.decide(m,true)
  assert.throws(()=>b.observe(result('test',null,{content:'4/4'})),/试机读到/)
  const c=proposed()
  c.bench.change()
  c.observe(result('edit'))
  c.decide(c.request(call('test',testTool)),true)
  c.observe(result('test',null,{content:[{type:'text',text:'sha256 '+hash(fixed)}]}))
  assert.equal(c.observe(done).hash,hash(fixed))
  assert.deepEqual(c.state().calls.map(c=>c.kind),['Edit','Test'])
  c.bench.change(seed)
  assert.throws(()=>c.observe(done),/核对过的版本/)
})
test('提问去重，内部思考、路径和原始工具数据不进入可见轨迹',async()=>{
  const q={question:'怎么做？',options:[{label:'A'},{label:'A'}]}
  const p=await permission({raw:call('q','AskUserQuestion',{questions:[q]}),item:{id:'q'},signal:new AbortController().signal})
  assert.equal(p.behavior,'deny')
  const t=sample()
  t.observe(message({type:'thinking',thinking:'PRIVATE'},null,{type:'assistant'}))
  const entry=t.request(call('read','Read',{file_path:'C:\\private\\test\\signal.js'}))
  t.decide(entry,true)
  t.observe(result('read',null,{content:'PRIVATE'}))
  assert(!/private|PRIVATE|C:\\/.test(JSON.stringify(t.states)))
  assert.equal(visible('可读 <thinking>PRIVATE</thinking> sk-fakevalue'),'可读  [已隐去]')
  assert.equal(t.observe({...done,result:'<think>PRIVATE</think>答复'}).summary,'答复')
  assert.throws(()=>t.observe({...done,is_error:true,result:'401 PRIVATE'}),/检查 Claude Code/)
  for(const [subtype,result,issue] of [['error','401','login'],['error','429','quota'],['error_max_budget_usd','','budget']]){
    assert.throws(()=>t.observe({...done,is_error:true,subtype,result}),error=>error.issue===issue)
  }
})
test('断线、超时、线路故障及验证失败要有不同的返程，旧的错拍不能遮盖真实原因',()=>{
  const task={kind:'code',status:'failed',children:[],calls:[],source:'claude',
    project:{test:{ok:false,actual:[2],expected:[0]}}}
  for(const [issue,where,words] of [['timeout','desk',/超时/],['budget','desk',/费用/],['quota','rack',/额度/],
    ['login','rack',/未获授权/],['verification','run',/第 1 拍/],['runtime','halo',/中央台/]]){
    const state={...task,issue}
    const card=guidance(state)
    assert.equal(card.target,where)
    assert.equal(workLink(state)[0],where)
    const [speaker,line]=cueFor(state,card.kind)
    assert.equal(speaker,'Mica')
    assert.match(line,({desk:/桌边/,run:/错拍/,rack:/机架/,halo:/投影台/})[where])
    assert.match(card.text,words)
    assert.equal(guidance(state,{lost:true}).kind,'lost')
  }
})
test('导航状态优先级高于浏览偏好，逐个工位都可问询且没有执行动作',()=>{
  const job={kind:'code',status:'idle',children:[],calls:[],source:'rehearsal'}
  const all=[]
  for(const status of ['permission','approval','question','working','complete','failed','idle','stopping','cancelled']){
    for(const place of ['room','halo','desk','screen','rack','sky','edit','archive','run','rover','forge','kite']){
      for(const more of [false,true,'crew'])for(const lost of [false,true]){
        const card=guidance({...job,status},{manual:true,lost,more,place})
        all.push(card)
        if(lost)assert.equal(card.kind,'lost')
        else if(['permission','approval','question'].includes(status))assert.equal(card.target,'halo')
        else if(status==='idle'&&!more&&place!=='room')assert.equal(card.kind,'place')
      }
    }
  }
  const routes=new Set(['room','desk','halo','rack','screen','sky','forge','archive','edit','rover','run','kite','record','tests','results','compose','sample','diff','question','more','crew'])
  assert(all.every(card=>card.actions.every(([verb])=>routes.has(verb))))
  assert.match(pointAt(job,'pip'),/H/)
  assert.match(pointAt(job,'belt'),/坩埚/)
  const task={...job,status:'working',children:[{role:'Rover',status:'running'}]}
  assert.equal(guidance(task,{manual:true}).target,'rover')
  assert.match(pointAt(task,'Rover'),/执行中/)
  assert.match(guidance(task,{manual:true,place:'rover'}).text,/墨菲/)
  assert.equal(guidance(task,{slow:true}).kind,'slow')
})

test('已在投影台就解释后果，台外才带路，临时回放不能冒充在线请求',()=>{
  const job={kind:'code',source:'claude',children:[],calls:[]}
  const here={place:'halo',manual:true}
  for(const [status,check] of [['permission',/计费/],['question',/不会授权写入/],['approval',/允许一次/]]){
    const state={...job,status}
    const card=guidance(state,here)
    assert.match(card.text,check)
    assert(!card.actions.some(([key])=>key==='halo'))
    assert.equal(guidance(state,{manual:true,place:'desk'}).actions[0][0],'halo')
    assert.match(guidance({...state,replay:'实测'},here).text,/回放/)
  }
  const off={...job,status:'permission',source:'rehearsal'}
  assert.match(guidance(off,here).text,/只在内存运行/)
  assert.match(guidance({...job,status:'question'},{...here,confirm:'cancel'}).text,/撤销/)
})
test('设备导航可找到全部伙伴，设备上的调用和执行子任务分别说明',()=>{
  const job={kind:'code',source:'claude',status:'working',children:[],calls:[{actor:'Mica',kind:'Read',status:'done'}]}
  const places=guidance(job,{manual:true,more:'crew'}).actions.map(([key])=>key)
  for(const shot of ['archive','edit','run','rover','forge','kite']){
    assert(places.includes(shot))
    assert(!guidance(job,{manual:true,place:shot,more:'crew'}).actions.some(a=>a[0]===shot))
  }
  const reader=guidance(job,{manual:true,place:'archive'})
  assert.match(reader.text,/夜频没有接到子任务/)
  assert.match(reader.text,/米卡读取文件/)
  assert.match(guidance(job,{manual:true,place:'rack',mode:'cal'}).text,/声场/)
})
