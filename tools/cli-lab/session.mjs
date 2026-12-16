// Real CLI integration probe. Each trial owns its process, configuration,
// project and loopback endpoint. No direct or fallback route to a paid model.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join,relative,resolve} from 'node:path'
import {strict as assert} from 'node:assert'
import {seed,fixed} from '../../src/beacon.js'
import {createBench} from '../../src/bench.mjs'
import {call,cliPath,fixture,reply,sandbox} from './fixture.mjs'
import {signalFixture} from './signal.mjs'

const testName='mcp__harbor__test_signal'
const port=fileURLToPath(new URL('../../src/test-port.mjs',import.meta.url))
const mcp={mcpServers:{harbor:{command:process.execPath,args:[port]}}}
const tools=['Read','Glob','Grep','Edit','Write','Agent','AskUserQuestion']
const workers=Object.fromEntries(['scout','reviewer'].map(name=>[name,{
  description:'Review signal program',prompt:'Read only',tools:['Read','Glob','Grep'],model:'inherit'}]))
const toolID=id=>'toolu_lab_'+id
const has=(event,kind)=>event.type==='system'&&event.subtype===kind
const blocks=events=>events.flatMap(e=>Array.isArray(e.message?.content)?e.message.content:[])
const findResult=(events,id)=>blocks(events).find(b=>b.type==='tool_result'&&b.tool_use_id===toolID(id))

// This negative case has its own one-tool process. The host unconditionally
// rejects the request. Regular signal trials don't expose a shell tool at all.
async function deniedShellFixture(){
  const lab=sandbox(),bin=cliPath()
  const stub=await fixture(lab,({index})=>[index===0
    ?call('shell','Bash',{command:'node --version'}):reply('Local rejection trial complete')])
  return {...stub,lab,bin}
}

function argsFor(id,{testTool,resume,custom,shell},resuming){
  const builtins=shell?['Bash']:tools
  const ask=testTool?[...builtins,testName]:builtins
  return ['--print','--restricted','--strict-mcp-config','--permission-mode','manual',
    '--permission-prompt-tool','stdio','--settings',JSON.stringify({disableAllHooks:true,permissions:{ask}}),
    ...(testTool?['--mcp-config',JSON.stringify(mcp)]:[]),
    '--system-prompt','PawOffice isolated offline test lab','--agents',JSON.stringify(workers),
    '--disable-slash-commands','--no-chrome','--input-format','stream-json','--output-format','stream-json',
    '--verbose','--prompt-suggestions','false','--model',custom?'auto/workshop-test[1m]':'claude-sonnet-4-6',
    '--tools',builtins.join(','),...(!resume?['--no-session-persistence']:[]),resuming?'--resume':'--session-id',id]
}

function authorize(bench,{shell,deny,testTool,forceForeground},{tool_name:name,input,subtype,mcp_server:server}){
  const reject={behavior:'deny',message:'Not an approved sample operation'}
  if(shell||subtype!=='can_use_tool'||!input||name==='Bash')return reject
  if(name==='AskUserQuestion'){
    return {behavior:'allow',updatedInput:{...input,answers:{'如何修复灯塔周期？':'按数组长度取模'}}}
  }
  if(name==='Agent'){
    if(!Object.hasOwn(workers,input.subagent_type)||input.isolation||input.mode||input.model)return reject
    if(forceForeground)return {behavior:'allow',updatedInput:{...input,run_in_background:false}}
  }else if(name===testName){
    if(!testTool||Object.keys(input).length||server?.name!=='harbor'||server.source!=='dynamic')return reject
  }else{
    if(deny&&['Edit','Write'].includes(name))return reject
    const grant=bench.checkTool(name,input)
    if(!grant.ok||grant.preview&&grant.preview.after!==fixed)return reject
  }
  return {behavior:'allow',updatedInput:input}
}

// Only fixed event and tool names are retained. The private config directory
// may contain synthetic Claude transcripts and remains under ignored .cache.
function marker(e){
  const block=e.message?.content?.[0]
  if(e.type==='control_request')return 'ask '+e.request.tool_name
  if(e.type==='system')return e.subtype
  if(e.type==='result')return 'result '+(e.is_error?'error':e.result?'success':'empty')
  if(block?.type==='tool_use')return (e.parent_tool_use_id?'worker ':'main ')+block.name
  if(block?.type==='tool_result')return block.is_error?'tool error':'tool result'
  return e.type
}

async function run(stub,bench,id,options,resuming=false){
  const child=spawn(stub.bin,argsFor(id,options,resuming),
    {cwd:bench.cwd,env:stub.env,stdio:['pipe','pipe','ignore'],shell:false,windowsHide:true})
  const timeout=setTimeout(()=>child.kill(),45000)
  const pending=new Set(),events=[]
  const interruptID=randomUUID()
  let buffer='',error
  function send(data){child.stdin.write(JSON.stringify(data)+'\n')}
  child.stdin.on('error',()=>{error=Error('CLI input closed unexpectedly')})
  child.stdout.setEncoding('utf8').on('data',d=>{
    buffer+=d
    for(let i;(i=buffer.indexOf('\n'))>=0;){
      const line=buffer.slice(0,i).trim()
      buffer=buffer.slice(i+1)
      if(!line)continue
      let e
      try{e=JSON.parse(line)}catch{error=Error('Invalid CLI response');child.kill();return}
      events.push(e)
      if(has(e,'task_started'))pending.add(e.task_id)
      if(has(e,'task_notification'))pending.delete(e.task_id)
      if(e.type==='control_request'){
        if(options.interrupt&&['Edit','Write'].includes(e.request.tool_name)){
          send({type:'control_request',request_id:interruptID,request:{subtype:'interrupt'}})
          continue
        }
        const response=authorize(bench,options,e.request)
        send({type:'control_response',response:{subtype:'success',request_id:e.request_id,response}})
      }
      // Background workers can emit an early success, followed by another
      // empty result and then the main agent's actual consolidation response.
      if(e.type==='result'&&!pending.size&&(e.result||e.is_error))child.stdin.end()
    }
  })
  try{
    send({type:'user',session_id:id,parent_tool_use_id:null,message:{role:'user',content:resuming?'Resume fixture':'Exercise the local fixture only'}})
    const [exit]=await once(child,'close')
    if(error)throw error
    if(!stub.requests.length)throw Error('CLI did not reach the isolated test endpoint. Check local loopback access.')
    assert.equal(exit,options.interrupt?1:0)
    assert.equal(events.at(-1)?.type,'result')
    assert.equal(events.at(-1)?.is_error,!!options.interrupt)
    assert.equal(events.at(-1)?.session_id,id)
    if(options.interrupt)assert.ok(events.some(e=>e.type==='control_response'&&
      e.response.request_id===interruptID&&e.response.subtype==='success'))
    return events
  }finally{clearTimeout(timeout)}
}

function verifyDispatch(events,{background,write,deny,interrupt,shell}){
  const requests=events.filter(e=>e.type==='control_request')
  const lookup=id=>requests.find(e=>e.request.tool_use_id===toolID(id))
  const id=shell?'shell':write?'write':'edit'
  const gate=lookup(id)
  assert.ok(gate,'Expected a native permission gate')
  const result=findResult(events,id)
  assert.ok(result)
  assert.equal(!!result.is_error,!!(shell||deny||interrupt))
  if(interrupt){
    assert.ok(events.some(e=>e.type==='control_cancel_request'&&e.request_id===gate.request_id))
    assert.equal(events.at(-1).terminal_reason,'aborted_tools')
  }
  if(shell)return
  assert.ok(lookup('ask').request.requires_user_interaction)
  assert.match(findResult(events,'ask').content,/按数组长度取模/)
  const starts=events.filter(e=>has(e,'task_started')&&e.task_type==='local_agent')
  assert.equal(starts.length,2)
  const notifications=events.filter(e=>has(e,'task_notification')&&e.status==='completed')
  assert.equal(notifications.length,2)
  for(const [name,read] of [['scout','search'],['reviewer','review']]){
    const task=starts.find(e=>e.tool_use_id===toolID(name))
    assert.equal(task.subagent_type,name)
    assert.equal(task.is_backgrounded,!!background)
    assert.equal(lookup(read).request.agent_id,task.task_id)
    assert.ok(notifications.some(e=>e.task_id===task.task_id&&e.tool_use_id===task.tool_use_id))
    assert.ok(events.some(e=>e.parent_tool_use_id===task.tool_use_id&&findResult([e],read)))
  }
  const firstResult=events.findIndex(e=>e.type==='result')
  const firstNotification=events.indexOf(notifications[0])
  assert.equal(firstResult<firstNotification,!!background)
}

export async function exercise(options={}){
  const {write,deny,interrupt,shell,testTool,retryOnce,resume,implicit,forceForeground}=options
  const background=!forceForeground&&!!(options.background||implicit)
  const stub=shell?await deniedShellFixture():await signalFixture({background,ask:true,write,testTool,retryOnce,implicit})
  try{
    const bench=createBench(stub.lab.cwd)
    assert.equal(bench.runTests().ok,false)
    const id=randomUUID()
    const events=await run(stub,bench,id,options)
    if(implicit)assert.ok(events.filter(e=>e.request?.tool_name==='Agent').every(e=>!Object.hasOwn(e.request.input,'run_in_background')))
    verifyDispatch(events,{...options,background})
    if(retryOnce)assert.ok(events.some(e=>has(e,'api_retry')&&e.error_status===429))
    const after=bench.inspect()
    assert.equal(after.error,'')
    assert.equal(after.files.length,2)
    const changed=!(deny||interrupt||shell)
    assert.equal(after.files.find(f=>f.name==='signal.js').after,changed?fixed:seed)
    const tested=bench.runTests()
    assert.equal(tested.ok,changed)
    if(testTool&&changed){
      const result=findResult(events,'test')
      assert.ok(result&&!result.is_error)
      assert.ok(result.content.some(b=>b.type==='text'&&b.text.includes('4/4')&&b.text.includes(tested.hash)))
    }
    const beforeResume=stub.requests.length
    if(resume){
      await run(stub,bench,id,options,true)
      const history=stub.requests.slice(beforeResume)
      assert.ok(history.some(r=>r.history.includes(toolID(write?'write':'edit'))),'Native resume lost the original file operation')
    }
    const report={
      source:'simulated Messages API, real Claude CLI and isolated files',cli:events.find(e=>has(e,'init'))?.claude_code_version,
      options,permissions:events.filter(e=>e.type==='control_request').map(e=>e.request.tool_name),
      background:events.filter(e=>has(e,'task_started')).map(e=>e.is_backgrounded),
      events:events.map(marker),requests:stub.requests.length,changed,
      tested:{sha256:tested.hash,passed:tested.passed,total:tested.total},resumed:!!resume
    }
    const path=join(stub.lab.root,'report.json')
    writeFileSync(path,JSON.stringify(report,null,2)+'\n',{flag:'wx'})
    console.log('PASS · 模拟模型 / 真实 CLI '+report.cli+' · '+relative(process.cwd(),path))
    return report
  }finally{stub.close()}
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const flags=process.argv.slice(2)
  const options=Object.fromEntries(['background','write','deny','interrupt','resume','custom','implicit'].map(k=>[k,flags.includes('--'+k)]))
  await exercise({...options,testTool:flags.includes('--test-tool'),retryOnce:flags.includes('--retry'),forceForeground:flags.includes('--foreground')})
}
