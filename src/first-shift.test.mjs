import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {deliveryMount} from './delivery.mjs'
import {workshop} from './workshop.js'
import {previewEntry,clockFault} from './delivery-state.js'
import {previewChannel} from './web-preview.mjs'
import {demoBrief} from './delivery-demo.mjs'

async function lesson(t){
  const root=resolve('.cache')
  mkdirSync(root,{recursive:true})
  const base=mkdtempSync(join(root,'lesson-'))
  const unexpected=()=>assert.fail('No model or directory chooser in the lesson')
  const tickets=[]
  const app=workshop({backend:'claude',open:unexpected,grantPreview:project=>{tickets.push(project);return 'only-in-response'},
    mount:deliveryMount({base,execute:unexpected,select:unexpected})})
  t.after(app.close)
  const state=app.snapshot
  const send=(action,fields={})=>{
    const {seq,id,gate}=state()
    return app.dispatch({action,seq,...(['approve','discard'].includes(action)?{id,request:gate.id}:{}),...fields})
  }
  const until=async when=>{
    for(let i=0;i<500;i++){
      if(when(state()))return state()
      await wait(10)
    }
    assert.fail(state().status+' '+state().reason)
  }
  assert(send('mount',{kind:'lesson'}))
  const mounted=await until(s=>!s.mounting)
  assert.equal(mounted.source,'lesson')
  assert(mounted.delivery.demo&&mounted.delivery.lesson)
  return {app,state,send,until,tickets,source:mounted.delivery.location,copy:join(base,'staged',mounted.project.id)}
}

test('教学工程只修复内置专注钟，真实检查、预览和交付各自授权',async t=>{
  const {send,state,until,tickets,source}=await lesson(t)
  const original=()=>readFileSync(join(source,'clock.js'),'utf8')
  assert(!send('start',{brief:demoBrief}))
  assert(!send('start',{brief:'切到真实模型'}))
  assert(send('verify'))
  assert(send('approve'))
  const red=await until(s=>s.status==='failed')
  assert.match(red.project.test.log,/暂停后可以继续/)
  assert.match(red.project.test.log,/最后两秒逐秒递减/)
  assert.equal(red.turn,0)
  assert(send('start',{brief:demoBrief}))
  assert(send('discard'))
  assert.deepEqual(state().project,red.project)
  assert(send('start',{brief:demoBrief}))
  assert(send('approve'))
  const patch=await until(s=>s.gate?.kind==='Check'||s.status==='failed')
  assert.equal(patch.gate?.kind,'Check',patch.reason)
  assert.equal(patch.gate.repair,false)
  assert.deepEqual(patch.project.files.filter(f=>f.changed).map(f=>f.name),['app.js','clock.js'])
  assert.equal(patch.project.test,null)
  assert(!send('preview'))
  assert(send('discard'))
  await until(s=>s.status==='failed')
  assert(!send('deliver'))
  assert(!send('start',{brief:demoBrief}))
  assert(send('verify'))
  assert(send('approve'))
  const ok=await until(s=>s.status==='complete')
  assert.equal(ok.project.test.ok,true)
  assert(send('preview'))
  const pending=state()
  assert.equal(pending.gate.kind,'Preview')
  assert(pending.gate.compare)
  assert(!send('verify'))
  assert(send('discard'))
  assert.equal(tickets.length,0)
  assert(send('preview'))
  assert(!send('approve',{request:pending.gate.id}))
  assert.deepEqual(send('approve'),{ticket:'only-in-response'})
  assert.equal(tickets.length,1)
  assert.deepEqual({...state(),seq:ok.seq},ok)
  assert.doesNotMatch(JSON.stringify(state()),/only-in-response/)
  assert.match(original(),/<= 2/)
  assert(send('deliver'))
  assert.equal(state().gate.kind,'Apply')
  assert(send('approve'))
  assert(state().project.applied)
  assert.match(original(),/<= 0/)
  assert.match(readFileSync(join(state().delivery.backup,'clock.js'),'utf8'),/<= 2/)
  assert(send('eject'))
  assert.equal(state().source,'claude')
  assert(!state().delivery)
})

test('预览审批绑定文件版本，不允许向离线工坊发送网页或命令',async t=>{
  const {send,copy,tickets,state}=await lesson(t)
  assert(send('preview'))
  writeFileSync(join(copy,'clock.js'),'// changed')
  assert(!send('approve'))
  assert.match(state().mountError,/副本已变化/)
  assert(!send('deliver'))
  assert.equal(tickets.length,0)
  assert(!send('preview'))
  assert.throws(()=>send('preview',{path:'other'}))
  const archive=workshop()
  assert(!archive.dispatch({action:'preview',seq:0}))
  assert(!archive.dispatch({action:'mount',kind:'lesson',seq:0}))
  archive.close()
})

test('测试进程未启动、过期报告和部分失败不可冒充已复现专注钟两处故障',()=>{
  const cases={total:4,passed:2,failed:2,failures:['最后两秒逐秒递减','暂停后可以继续']}
  const check={name:'node:test · clock.test.cjs',ok:false,cases}
  const project={hash:'a',test:{hash:'a',checks:[check],ok:false}}
  assert(clockFault(project))
  for(const fields of [{hash:'b'},{checks:undefined},{checks:[]},{checks:[{...check,cases:null}]},{checks:[{...check,cases:{...cases,failures:['暂停后可以继续']}}]}])
    assert(!clockFault({...project,test:{...project.test,...fields}}))
})

test('预览入口限定到单页或根目录 index，新增页不伪造旧版',()=>{
  const check=(names,created=false)=>previewEntry({hash:'a',files:names.map(name=>({name,changed:true,created}))})
  assert.equal(check(['app.js']),undefined)
  assert.equal(check(['a.htm','b.html']),undefined)
  assert.equal(check(['index.htm','index.html']),undefined)
  assert.deepEqual(check(['sub/例子.html']),{name:'sub/例子.html',compare:true})
  assert.deepEqual(check(['a.htm','index.html'],true),{name:'index.html',compare:false})
})

test('临时浏览器只接受有效的查看票，过期、并发和撤销时不遗留进程',async()=>{
  const launched=Promise.withResolvers()
  let closed=0,runs=0
  const channel=previewChannel({start:()=>{runs++;return launched.promise},idleMs:80})
  const ticket=channel.grant({hash:'x',files:[{name:'index.html',created:true}]})
  const body={ticket,side:'after',wide:true}
  assert.equal(await channel.request({...body,ticket:crypto.randomUUID()}),undefined)
  assert.equal(await channel.request({...body,side:'both',wide:false}),undefined)
  for(const extra of [{url:'file:///x'},{input:{type:'key',key:'Control+A'}},{input:{type:'click',x:2,y:0}}])
    await assert.rejects(channel.request({...body,...extra}))
  assert.equal(runs,0)
  const pending=channel.request(body)
  assert.equal(await channel.request(body),undefined)
  channel.close()
  launched.resolve({async close(){closed++}})
  assert.equal(await pending,undefined)
  assert.equal(closed,1)
  const expired=channel.grant({hash:'y',files:[{name:'index.html'}]})
  await wait(115)
  assert.equal(await channel.request({...body,ticket:expired}),undefined)
  assert.equal(runs,1)
})
