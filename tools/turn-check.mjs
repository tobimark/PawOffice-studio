// CLI integration regression. No browser endpoint, automatic fallback, or
// permission rule. A live test must explicitly select --live. Only the exact
// example edit is eligible for the human's pre-authorized test decision.
import {signalFixture} from './cli-lab/signal.mjs'
import {workshop} from '../src/workshop.js'
import {codeProject} from '../src/claude.mjs'
import {localModels} from '../src/host.mjs'
import {seed,fixed} from '../src/beacon.js'
import {strict as assert} from 'node:assert'
import {writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

const flag=key=>process.argv.includes('--'+key)
const live=flag('live'),deny=flag('deny'),cancel=flag('cancel')
const stub=live?null:await signalFixture({ask:true,testTool:true,write:flag('write')})
const root=stub?.lab.cwd??fileURLToPath(new URL('../.cache/paid/samples/',import.meta.url))
const model=live?localModels().defaultModel:'claude-sonnet-4-6'
if(live&&!/^auto\/deepseek-v4\.1-flash(?:\[1m\])?$/i.test(model))throw Error('Live test expects the approved default model.')
const evidence=new URL('../src/evidence/p1/',import.meta.url)
mkdirSync(evidence,{recursive:true})
const source=live?'claude':'fixture'
const first='请修复雾港信标提前重启的问题。用一名 scout 原生前台子任务只读查阅 README.md 和 signal.js 并回报，主会话自己也读取 signal.js。只把 tick % 7 改为 tick % cycle.length，其他字节保持不变。修改后请运行 mcp__harbor__test_signal 并简述证据。'
const follow='不要修改任何文件。沿用刚才的会话，复测信标，简述已修复的问题。'
const states=[]
let done
const app=workshop({backend:'claude',source,defaultModel:model,
  open:()=>codeProject({root,model,bin:stub?.bin,env:stub?.env,deadline:live?210000:50000}),
  push(s){
    states.push(s)
    const {seq,status,gate,reason,children,calls}=s
    console.log(seq,status,gate?.kind??'',children.map(c=>c.role+'-'+c.status).join(','),calls.map(c=>c.kind+'-'+c.status).join(','),reason,calls.at(-1)?.note??'')
    if(gate)queueMicrotask(()=>{
      if(app.snapshot().seq!==seq)return
      const choice={seq,id:s.id,request:gate.id,action:'approve'}
      if(gate.kind==='AskUserQuestion'){
        if(live)choice.action='discard'
        else choice.answers=[[gate.questions[0].options[0].label]]
      }else if(gate.kind!=='send'){
        if(cancel)return app.dispatch({seq,id:s.id,action:'cancel'})
        if(deny||gate.file!=='signal.js'||gate.preview?.before!==seed||gate.preview.after!==fixed)choice.action='discard'
      }
      assert(app.dispatch(choice))
    })
    if(['failed','cancelled','complete'].includes(status))done(s)
  }})
async function run(brief){
  const final=new Promise(ok=>{done=ok})
  assert(app.dispatch({action:'start',seq:app.snapshot().seq,brief}))
  const result=await final
  console.log(result.status,result.usage,result.summary,result.project.test?.output)
  const {models,config,defaultModel,...safe}=result
  writeFileSync(new URL(source+'-'+(cancel?'cancel':deny?'deny':'run')+'-'+result.turn+'.json',evidence),JSON.stringify({model,requests:states.filter(e=>e.gate).map(e=>[e.seq,e.gate.kind]),...safe},null,2))
  return result
}
try{
  const result=await run(first)
  assert.equal(result.status,cancel?'cancelled':'complete')
  assert.equal(result.project.files[0].after,deny||cancel?seed:fixed)
  if(!cancel)assert.equal(result.project.test?.ok,!deny)
  if(!live){
    assert.equal(result.children.length,2)
    assert(result.children.every(c=>c.status==='done'))
    assert(result.calls.some(c=>c.kind==='Grep'&&c.actor==='Wisp'&&c.status==='done'))
  }
  if(flag('resume')){
    const next=await run(follow)
    assert.equal(next.session,result.session)
    assert.equal(next.status,'complete')
    assert(next.project.test.ok)
  }
}finally{app.close();stub?.close()}
