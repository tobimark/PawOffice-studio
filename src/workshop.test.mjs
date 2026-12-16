import test from 'node:test'
import assert from 'node:assert/strict'
import {setImmediate as flush} from 'node:timers/promises'
import {workshop} from './workshop.js'
import {busy,needsDecision} from './roles.js'
import {seed,fixed,testSignal,describeFile} from './beacon.js'
import {codeDesk,codeHalo,readout} from './terminal.js'
import {clip,titles,recordedTakes} from '../tools/rehearsals.mjs'
import {checkedChange,firstEdit,guidance} from './directions.js'

const terminal=new Set(['failed','complete','cancelled'])
const sending={action:'start',brief:'检查信标'}

test('实测和演练回放逐帧只引导查看。皮普与工作台不要求人答复、重试或继续委托',async()=>{
  const tracks=[...recordedTakes(),...await Promise.all(Object.keys(titles).map(name=>clip(name)))]
  const phases=new Set()
  for(const track of tracks)for(const {state} of track.frames){
    const s={...state,config:{backend:'archive',model:''},source:'rehearsal',replay:track.source==='claude'?'实测':'演练'}
    phases.add(s.status)
    const desk=codeDesk(s,{},true),halo=codeHalo(s,{},true)
    assert.match(desk,/只读回放/)
    assert.doesNotMatch(desk+halo,/data-op="(?:compose|start|new|example)"/)
    for(const place of ['room','desk','rack','halo','run'])for(const manual of [true,false]){
      const card=guidance(s,{place,manual,slow:true})
      assert(!card.actions.some(([key])=>key==='compose'))
      assert.doesNotMatch(card.text,/再决定|需要你来选|停止本轮|下一轮还能|点「新会话」|确认演练|重试/)
      if(needsDecision(s)){
        assert.match(card.text,/只读回放/)
        assert.equal(card.target,'halo')
        assert.equal(card.actions[0][0],place==='halo'&&manual?
          ({approval:'diff',permission:'sample',question:'question'})[s.status]:'halo')
      }
    }
  }
  for(const phase of ['permission','question','approval','complete','failed','cancelled','stopping'])assert(phases.has(phase))
})
const toolGate={kind:'AskUserQuestion',questions:[{question:'如何处理？',multiSelect:false,options:[{label:'修复'},{label:'不改'}]}]}
const make=app=>(action,extra={})=>{
  const {id,gate,seq}=app.snapshot()
  const selectors=action==='cancel'?{id}:['approve','discard'].includes(action)?{id,request:gate?.id}:{}
  return app.dispatch({seq,action,...selectors,...extra})
}
function project(turn,inspect=()=>({files:[{name:'signal.js',after:seed}]})){
  return {session:'unit',inspect,turn,close(){}}
}
function host(turn,inspect,other={}){
  return workshop({backend:'claude',source:'fixture',open:()=>project(turn,inspect),...other})
}
function invariant(s){
  assert(Number.isSafeInteger(s.seq)&&s.seq>=0)
  assert.equal(!!s.gate,needsDecision(s))
  assert.equal(!!s.gate,s.queued>0)
  assert(s.queued<=8)
  if(terminal.has(s.status)){
    for(const entry of [...s.children,...s.calls])assert(!['requested','pending','running'].includes(entry.status))
  }
  if(s.status==='cancelled')assert.equal(s.summary,'')
  if(s.status==='idle')assert.equal(s.turn,0)
  if(s.source==='rehearsal')assert.equal(s.config.backend,'archive')
  if(s.history.length)assert.equal(s.history.at(-1).turn,s.turn-Number(s.started&&busy(s)))
  assert.equal(s.history.length,new Set(s.history.map(h=>h.turn)).size)
}
test('离线演练不能构造在线线路，在线服务不接受指定演练和未发现的型号',()=>{
  let ran=0
  const local=workshop()
  assert(!local.dispatch({action:'configure',seq:0,backend:'claude',model:''}))
  assert.throws(()=>local.dispatch({action:'start',seq:0,brief:'test',cwd:'other'}))
  assert.throws(()=>local.dispatch({action:'start',seq:0,brief:'\u200B'}))
  assert.throws(()=>local.dispatch({action:'start',seq:0,brief:'行\n\u0000尾'}))
  assert.throws(()=>local.dispatch({action:'start',seq:0,brief:'前缀\u202E后缀'}))
  assert.throws(()=>workshop({backend:'claude'}))
  const app=host(()=>{ran++},undefined,{models:['known']})
  const act=make(app)
  assert(!act('configure',{backend:'claude',model:'other'}))
  assert(!act('start',{brief:'样例',scenario:'repair'}))
  assert(act('configure',{backend:'claude',model:'known'}))
  assert(act('start',{brief:'  样例\n\treturn  7\n  '}))
  const s=app.snapshot()
  assert.equal(s.brief,'样例\n\treturn  7')
  assert.equal(s.status,'permission')
  assert(!act('new'))
  assert(!act('configure',{backend:'archive',model:''}))
  assert(!act('cancel'))
  assert(!act('approve',{answers:[['no']]}))
  assert(!act('approve',{id:crypto.randomUUID()}))
  assert(!act('approve',{request:crypto.randomUUID()}))
  assert(act('discard'))
  assert(!app.dispatch({seq:s.seq,id:s.id,request:s.gate.id,action:'approve'}))
  assert.equal(ran,0)
  assert.equal(app.snapshot().turn,0)
  app.close()
})
test('同文并发提问保持顺序和请求身份，旧回答或多选不会落到下一题',async()=>{
  const answers=[]
  const app=host(async({ask})=>{
    const a=ask(toolGate),b=ask(toolGate)
    answers.push(await a,await b)
    return {summary:'已回答'}
  })
  const act=make(app)
  assert(act('start',sending));assert(act('approve'))
  const a=app.snapshot()
  assert.equal(a.queued,2)
  assert(!act('approve'))
  assert(!act('approve',{answers:[['a','b']]}))
  assert(act('approve',{answers:[['自填']]}))
  const b=app.snapshot()
  assert.notEqual(a.gate.id,b.gate.id)
  assert.notEqual(codeHalo(a,{},true),codeHalo(b,{},true))
  assert(!act('approve',{request:a.gate.id,answers:[['上次']]}))
  assert(act('discard'))
  await flush()
  assert.deepEqual(answers,[{allow:true,answers:[['自填']]},{allow:false,answers:undefined}])
  assert.equal(app.snapshot().summary,'已回答')
  app.close()
})
test('取消时撤销所有待批操作，迟到进度与最终答复不能改变结果',async()=>{
  const {promise,resolve}=Promise.withResolvers()
  let reportLate
  const app=host(async({ask,report})=>{
    reportLate=report
    report({calls:[{id:'one',status:'running'}],children:[{id:'child',status:'running'}]})
    const replies=await Promise.all(Array.from({length:10},()=>ask(toolGate)))
    assert(replies.every(x=>!x.allow))
    await promise
    report({status:'merging'})
    return {summary:'late answer'}
  })
  const act=make(app)
  act('start',sending);act('approve')
  assert.equal(app.snapshot().queued,8)
  act('cancel')
  const s=app.snapshot()
  assert.equal(s.status,'stopping')
  assert(!act('start',sending))
  assert(!act('cancel'))
  resolve();await flush()
  const end=app.snapshot()
  invariant(end)
  assert.equal(end.status,'cancelled')
  assert(!end.history[0].summary.includes('late answer'))
  assert.equal(end.children[0].status,'cancelled')
  assert(act('new'))
  reportLate({status:'working'})
  assert.equal(app.snapshot().status,'idle')
  app.close()
})
test('预检前后更换文件不发送、不新增历史，进程退出后更换文件不能成功',async()=>{
  let value='before',count=0
  const inspect=()=>({files:[{name:'signal.js',hash:value,after:seed}],test:{hash:value,ok:true}})
  const app=host(async()=>{
    count++
    if(count===2)value='substituted'
    return {summary:'答复 '+count,hash:'before'}
  },inspect)
  const act=make(app)
  act('start',sending);act('approve');await flush()
  assert.equal(app.snapshot().turn,1)
  act('start',sending)
  assert.match(codeHalo(app.snapshot(),{},true),/待发第 2 轮/)
  value='changed'
  act('approve')
  assert.equal(count,1)
  const a=app.snapshot()
  assert.equal(a.status,'failed')
  invariant(a)
  assert.match(readout(a,'record'),/答复 1/)
  assert.equal(a.turn,1)
  act('start',sending);act('discard')
  assert.match(readout(app.snapshot(),'record'),/答复 1/)
  value='before'
  act('start',sending);act('approve');await flush()
  assert.equal(app.snapshot().status,'failed')
  assert.equal(app.snapshot().summary,'')
  assert.match(app.snapshot().reason,/试机版本/)
  assert.equal(app.snapshot().turn,2)
  app.close()
})
test('发生目录错误时仍有新会话入口，输出页不以初始程序替代损坏的副本',()=>{
  const app=host(()=>{},()=>{throw Error('private path')})
  const act=make(app)
  act('start',sending)
  const state=app.snapshot()
  assert.equal(state.status,'failed')
  assert.doesNotMatch(JSON.stringify(state),/private path/)
  assert.match(codeDesk(state,{exercise:0,draft:''},true),/新会话/)
  assert.doesNotMatch(readout(state,'sample'),/tick % 7/)
  assert(act('new'))
  app.close()
})
test('仍有未答请求时的成功结果不得计为完成，后续迟到回答也无效',async()=>{
  let decision
  const app=host(async({ask})=>{
    decision=ask(toolGate)
    return {summary:'unconfirmed'}
  })
  const act=make(app)
  act('start',sending);act('approve')
  const old=app.snapshot().gate.id
  await flush()
  const s=app.snapshot()
  assert.equal(s.status,'failed')
  assert.equal(s.summary,'')
  assert(!(await decision).allow)
  assert(!act('approve',{request:old,answers:[['试试']]}))
  app.close()
})
test('超时报告撤销队列并保留原始原因。前一版试机不改变本轮中断结论',async()=>{
  let answer
  const app=host(async({ask})=>{
    answer=ask(toolGate)
    throw Object.assign(new Error('private'),{issue:'timeout',safeMessage:'超出等待时限。'})
  },()=>({files:[{name:'signal.js',after:seed}],test:testSignal(seed)}))
  const act=make(app)
  act('start',sending);act('approve')
  const id=app.snapshot().gate.id
  await flush()
  const s=app.snapshot()
  invariant(s)
  assert.equal(s.issue,'timeout')
  assert.equal(s.status,'failed')
  assert.equal(s.reason,'超出等待时限。')
  assert(!(await answer).allow)
  assert(!act('approve',{request:id,answers:[['无效']]}))
  assert(!JSON.stringify(s).includes('private'))
  assert(act('start',sending))
  assert.equal(app.snapshot().issue,'')
  app.close()
})
test('预置片段走同一工作室状态机，可重现、可标定且不把模拟标成实测',async()=>{
  for(const name of Object.keys(titles)){
    const c=await clip(name)
    assert.deepEqual(c,await clip(name))
    for(const [i,{at,state}] of c.frames.entries()){
      invariant(state)
      assert.equal(state.source,'rehearsal')
      assert.equal(state.seq,i)
      assert(!i||at>=c.frames[i-1].at)
    }
    const s=c.frames.at(-1).state
    assert.equal(s.status,name==='fault'?'failed':['stop','cancel','discard'].includes(name)?'cancelled':'complete')
    if(name==='fault')assert.equal(s.issue,'verification')
    if(name==='deny'||name==='readonly')assert.equal(s.project.files[0].after,seed)
    if(['repair','burst','question'].includes(name)){
      assert.equal(s.project.files[0].after,fixed)
      assert.equal(s.project.test.ok,true)
    }
  }
})
test('多轮故障再问答呈现实测周期，重试基于尚未修复的版本',async()=>{
  let wait
  const clock={setTimeout(fn){return wait=fn},clearTimeout(){wait=undefined}}
  const app=workshop({clock})
  const act=make(app)
  async function run(scenario,answer){
    assert(act('start',{brief:'test',scenario}));assert(act('approve'))
    for(let i=0;i<80;i++){
      await flush()
      const s=app.snapshot()
      if(terminal.has(s.status))return s
      if(s.status==='question')act('approve',{answers:[[answer]]})
      else if(s.status==='approval'){
        if(s.turn===3)assert.match(s.gate.preview.before,/tick % 6/)
        act('approve')
      }else if(wait){const step=wait;wait=null;step()}
      else assert.fail(s.status)
    }
  }
  const a=await run('fault')
  assert.equal(a.status,'failed')
  assert.match(readout(a,'tests'),/第 7 拍/)
  const b=await run('question','只查原因')
  assert.match(b.summary,/六拍/)
  assert.equal(b.project.files[0].after,a.project.files[0].after)
  const c=await run('repair')
  assert(c.project.test.ok)
  assert.equal(c.turn,3)
  const d=await run('question','只看结果')
  assert(d.calls.some(c=>c.kind==='AskUserQuestion'))
  assert(!d.calls.some(c=>c.kind==='Edit'))
  assert.match(d.summary,/4 \/ 4/)
})
test('显示文本安全转义，仅读结果与失败的信标保持可区分',async()=>{
  const c=await clip('readonly'),s=c.frames.at(-1).state
  s.summary='<img src=x onerror="bad">';s.brief='</textarea><hr>'
  assert.doesNotMatch(readout(s,'results'),/<img|<hr|<\/textarea>/)
  assert.match(readout(s,'results'),/信标未通过/)
  assert.match(codeDesk(s,{exercise:0,draft:s.brief},true),/查看成果/)
  const before=describeFile('signal.js',seed,fixed)
  assert.equal(before.status,'modified')
  assert(!testSignal(seed).ok)
})

test('实测中的行号、tick 与第几拍不能依赖代理原话，文件和报告分别保留',()=>{
  const [first,second]=recordedTakes()
  for(const trace of [first,second]){
    const gate=trace.frames.find(f=>f.state.status==='approval').state
    const last=trace.frames.at(-1).state
    assert.match(guidance(gate,{manual:true,place:'halo'}).text,/第 3 行/)
    assert.equal(checkedChange(gate),'')
    assert.equal(checkedChange(last),'对照初始样例，首处差异在第 3 行。第 8 拍（tick=7）由点亮变为熄灭。')
    assert.match(readout(last,'diff'),/data-line=" 3    " class="minus"/)
    assert.match(readout(last,'diff'),/data-line="     3" class="plus"/)
    assert.match(readout(last,'sample'),/data-line="3">  return cycle/)
  }
  const last=structuredClone(second.frames.at(-1).state)
  const view=readout(last,'results')
  assert.match(view,/皮普核对.*第 3 行.*第 8 拍/)
  assert.match(view,/第 4 行.*第 7 拍/)
  last.project.test.hash='newer'
  assert.equal(checkedChange(last),'')
  assert.equal(firstEdit(describeFile('signal.js',seed,seed)),'')
  assert.match(firstEdit(describeFile('signal.js',seed,'//change\n'+seed)),/第 1 行/)
})
test('种子化状态遍历在不同干预点注入过期命令、取消和重复审批',async t=>{
  let rand=71136
  const next=()=>((rand=Math.imul(rand,1664525)+1013904223>>>0)/4294967296)
  const phases=new Set(),results=new Set()
  let transitions=0,rejected=0
  for(let run=0;run<192;run++){
    let timer,clockTime=0,last=-1,previous
    const clock={
      setTimeout(fn,ms){timer={fn,ms};return timer},
      clearTimeout(){timer=null}
    }
    const app=workshop({push(s){
      invariant(s);transitions++
      phases.add(s.status)
      if(terminal.has(s.status))results.add(s.status)
      assert.equal(s.seq,last+1)
      last=s.seq
    },clock,now:()=>clockTime})
    last=0
    const act=make(app)
    for(let i=0;i<3;i++){
      const scenario=['repair','fault','question','burst'][Math.floor(next()*4)]
      assert(act('start',{brief:'种子测试 '+i,scenario}))
      let finished=false
      for(let safety=0;safety<70;safety++){
        await flush()
        const s=app.snapshot()
        invariant(s)
        if(previous){
          assert(!app.dispatch(previous))
          rejected++
          assert.deepEqual(app.snapshot(),s)
        }
        if(terminal.has(s.status)){finished=true;break}
        if(busy(s)){
          assert(!act('new'))
          assert(!act('configure',{backend:'archive',model:''}))
          rejected+=2
        }
        if(s.gate){
          const a={action:next()<.19?'discard':'approve',seq:s.seq,id:s.id,request:s.gate.id}
          if(a.action==='approve'&&s.status==='question')a.answers=[[next()<.5?'修复并验证':'只查原因']]
          assert(!app.dispatch({...a,request:crypto.randomUUID()}))
          assert(!app.dispatch({...a,id:crypto.randomUUID()}))
          rejected+=2
          if(s.status!=='permission'&&next()<.17)assert(act('cancel'))
          else assert(app.dispatch(a))
          previous=a
        }else if(timer){
          if(next()<.068){assert(act('cancel'));continue}
          const {fn,ms}=timer;timer=null
          clockTime+=ms
          fn()
        }else assert.fail('停在 '+s.status)
      }
      assert(finished)
      if(next()<.21)assert(act('new'))
    }
    app.close()
  }
  assert.deepEqual([...results].sort(),['cancelled','complete','failed'])
  for(const name of ['permission','planning','working','question','approval','stopping','merging'])assert(phases.has(name))
  t.diagnostic('576 次委托 · '+transitions+' 次状态转移 · '+rejected+' 次过期、错用或越序操作被拒绝')
})
