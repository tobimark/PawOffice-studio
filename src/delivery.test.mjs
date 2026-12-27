import test from 'node:test'
import assert from 'node:assert/strict'
import {join,resolve} from 'node:path'
import {mkdirSync,mkdtempSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import {workshop} from './workshop.js'
import {deliveryMount} from './delivery.mjs'
import {nativeArgs,permission} from './claude.mjs'
import {isDeliveryTest} from './delivery-check.mjs'

async function desk(t,opts={}){
  const dir=resolve('.cache')
  mkdirSync(dir,{recursive:true})
  const base=mkdtempSync(join(dir,'delivery-')),directory=join(base,'web')
  mkdirSync(directory)
  let attempts=0
  const mount=deliveryMount({base,directory,execute:async({bench})=>{
    attempts++
    writeFileSync(join(bench.cwd,'index.html'),'<h1>试刊 '+attempts+'</h1>')
    return {hash:bench.inspect().hash,summary:'已编辑'}
  },...opts})
  const studio=workshop({open:()=>assert.fail(),backend:'claude',mount})
  t.after(()=>studio.close())
  const state=studio.snapshot
  const send=(action,extra={})=>{
    const {seq,id,gate}=state()
    return studio.dispatch({seq,action,...(['approve','discard'].includes(action)?{id,request:gate.id}:{}),...extra})
  }
  async function until(when){
    for(let i=0;i<300;i++){
      if(when(state()))return state()
      await wait(10)
    }
    assert.fail(state().status+' / '+state().reason)
  }
  assert(send('mount',{kind:'folder'}))
  await until(s=>!!s.delivery)
  const run=async()=>{
    assert(send('start',{brief:'创建网页'}))
    assert(send('approve'))
    await until(s=>s.gate?.kind==='Check')
  }
  return {state,send,until,run,directory,attempts:()=>attempts}
}

test('工程 · 取消续单保留可交付成果，拒绝旧授权，提交前原件为空',async t=>{
  const {state,send,run,until,directory}=await desk(t)
  const path=join(directory,'index.html')
  await run()
  assert(send('approve'))
  const ok=await until(s=>s.status==='complete')
  assert.ok(ok.project.test.ok)
  assert.equal(ok.project.files[0].created,true)
  assert(!existsSync(path))
  assert(send('start',{brief:'再看看'}))
  assert(send('discard'))
  assert.equal(state().status,'complete')
  assert.equal(state().id,ok.id)
  assert(send('deliver'))
  const old=state().gate.id
  assert(send('discard'))
  assert(!existsSync(path))
  assert(send('deliver'))
  assert(!send('approve',{request:old}))
  assert(send('approve'))
  assert(state().project.applied)
  assert.equal(readFileSync(path,'utf8'),'<h1>试刊 1</h1>')
  assert(!send('deliver'))
  assert(send('eject'))
  assert(!state().delivery)
})

test('工程 · 跳过后可单独复验，不调用模型、不篡改轮次，外部修改阻止覆盖',async t=>{
  const {state,send,until,run,directory,attempts}=await desk(t)
  await run()
  assert(send('discard'))
  await until(s=>s.status==='failed')
  assert(!send('deliver'))
  assert(send('verify'))
  assert(state().gate.manual)
  assert(send('discard'))
  assert.equal(state().status,'failed')
  assert(send('verify'))
  assert(send('approve'))
  const done=await until(s=>s.status==='complete')
  assert.equal(done.turn,1)
  assert.equal(attempts(),1)
  assert(send('deliver'))
  const path=join(directory,'index.html')
  writeFileSync(path,'原目录外部变更')
  assert(send('approve'))
  assert(state().mountError)
  assert(!state().project.applied)
  assert.equal(readFileSync(path,'utf8'),'原目录外部变更')
})

test('工程 · 仅允许一次修复，复测另批，失败不可交付',async t=>{
  const {state,send,until,run,attempts}=await desk(t,{verify:async()=>({ok:false,checks:[{name:'HTML',ok:false}],log:'失败'})})
  await run()
  assert(state().gate.repair)
  assert(send('approve'))
  await until(s=>s.gate?.repair===false)
  assert.equal(attempts(),2)
  assert(send('approve'))
  await until(s=>s.status==='failed')
  assert.equal(state().issue,'verification')
  assert.equal(state().calls.filter(c=>c.kind==='Test').length,2)
  assert(!send('deliver'))
})

test('工程 · 挂载时排他，拒绝 HTTP 传入路径，离线拒绝全部工程命令',async()=>{
  const app=workshop()
  for(const action of ['verify','deliver','eject','reveal'])assert(!app.dispatch({seq:0,action}))
  assert(!app.dispatch({seq:0,action:'mount',kind:'demo'}))
  assert.throws(()=>app.dispatch({seq:0,action:'mount',kind:'folder',directory:'C:/'}))
  const host=workshop({backend:'claude',open:()=>assert.fail(),mount:async()=>null})
  assert(host.dispatch({action:'mount',kind:'folder',seq:0}))
  assert(!host.dispatch({action:'start',brief:'禁止',seq:1}))
  await wait(0)
  assert(!host.snapshot().mounting)
  host.close()
})

test('工程 · 无命令行或信标工具，保留只读协作与现有测试边界',async t=>{
  const args=nativeArgs({session:'stub',delivery:true})
  assert(!args.includes('Bash'))
  assert.equal(args[args.indexOf('--mcp-config')+1],'{"mcpServers":{}}')
  for(const name of ['test/clock.js','clock_test.js','sub/a.spec.cjs','test.mjs'])assert(isDeliveryTest(name))
  for(const tool_name of ['Bash','mcp__harbor__test_signal','Write']){
    const answer=await permission({item:{parent:'child'},raw:{tool_name,input:{}},bench:{delivery:true},signal:new AbortController().signal})
    assert.equal(answer.behavior,'deny')
  }
  const base=resolve('.cache')
  mkdirSync(base,{recursive:true})
  const project=await deliveryMount({base:mkdtempSync(join(base,'protected-')),execute:async({bench})=>{
    assert.equal(bench.checkTool('Write',{file_path:'clock.test.cjs',content:'// removed'}).ok,false)
    return {hash:bench.inspect().hash,summary:'只读'}
  }})({kind:'demo'})
  t.after(()=>project.close())
  const result=await project.turn({brief:'保护测试',signal:new AbortController().signal,report(){},ask:()=>assert.fail()})
  assert.equal(result.summary,'只读')
})
