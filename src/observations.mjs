import {short,modelId} from './host.mjs'
import {seats} from './roles.js'
import {basename} from 'node:path'

export const testTool='mcp__harbor__test_signal'
export function fail(message,issue='runtime'){return Object.assign(new Error(message),{safeMessage:message,issue})}
const isId=x=>typeof x==='string'&&x.length>0&&x.length<=512&&!/[\p{C}\s]/u.test(x)
export function visible(value,limit=220){
  if(typeof value!=='string')return ''
  return value.slice(0,20000)
    .replace(/<think(?:ing)?>[\s\S]*?(?:<\/think(?:ing)?>|$)/gi,'')
    .replace(/[\p{Cf}\p{Cs}\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/gu,'')
    .replace(/(?:sk-|gh[oprsu]_|xox[bp]-|Bearer |ANTHROPIC_(?:AUTH_TOKEN|API_KEY)\s*[:=]\s*)[\w\-./=+]+/gi,'[已隐去]')
    .replace(/(?:[a-z]:[\\/]|\/(?:home|Users|tmp)\/)[^"'<> \n\r]+[\\/]/gi,'…/')
    .trim().slice(0,limit)
}
function category(name){
  if(name===testTool)return 'Test'
  if(name==='Task')return 'Agent'
  return ['Read','Edit','Write','Grep','Glob','Agent','AskUserQuestion','Bash'].includes(name)?name:'Other'
}
function label(kind,input){
  if(kind==='Agent')return visible(input.description,80)||'原生子任务'
  if(kind==='Test')return 'signal.js'
  if(kind==='AskUserQuestion')return '等待回答'
  if(kind==='Grep'||kind==='Glob')return visible(input.pattern,80)
  if(['Edit','Write','Read'].includes(kind))return basename(visible(input.file_path,128))||'样例文件'
  return '未开放的工具'
}
function seatFor(sender,children){
  // Roles are a projection of this instance on a vacant physical seat. Never
  // reuse a character whose native task is still alive, or invent an agent.
  const text=sender.subagent_type+' '+sender.description
  const standard=new Map([['scout','Wisp'],['reviewer','Kite'],['planner','Rover'],['tester','Skiff'],['builder','Forge'],['editor','Relay']])
  const wish=standard.get(sender.subagent_type)??(/review|验证|审查|复核/i.test(text)?'Kite':/test|测试|试机/i.test(text)?'Skiff':
    /plan|规划|设计/i.test(text)?'Rover':/edit|编辑|修复/i.test(text)?'Relay':
    /build|构建/i.test(text)?'Forge':'Wisp')
  const used=new Set(children.filter(live).map(c=>c.role))
  return [wish,...seats.map(s=>s.id)].find(id=>!used.has(id))??null
}
const live=c=>['requested','running','pending'].includes(c.status)
function statusOf(e){return e.status==='completed'?'done':e.status==='stopped'?'cancelled':'failed'}
const goodNumber=x=>Number.isFinite(x)&&x>=0?x:null
export function cost(e){
  return {usd:goodNumber(e.total_cost_usd),input:goodNumber(e.usage?.input_tokens),
    output:goodNumber(e.usage?.output_tokens),cacheRead:goodNumber(e.usage?.cache_read_input_tokens)}
}

// Only top-level output, explicit task lifecycle and allowlisted tool facts cross
// this boundary. In particular, never send assistant thinking, raw tool_result,
// native IDs, project paths, command arguments, or init metadata to the browser.
export function observations({report,bench,now=Date.now}){
  const events=new Set(),tasks=new Map(),agents=new Map(),ids=new Map()
  const children=[],calls=[],approved=new Map(),types=new Map()
  let observedModel='',lastTest=null,initialized=false
  const fileHash=()=>{
    const current=bench.inspect()
    return bench.delivery?current.hash:current.files.find(f=>f.name==='signal.js')?.hash
  }
  let expectedHash=fileHash()
  function confirmFile(){
    if(!expectedHash||fileHash()!==expectedHash)throw fail('文件与本轮核对过的版本不同。请检查隔离副本后重新提交。')
  }
  const state=()=>({children,calls,observedModel})
  function emit(extra){
    const working=children.some(live)||calls.some(live)
    report({...state(),status:!working&&children.length?'merging':calls.length?'working':'planning',...extra})
  }
  function lookup(rawParent,agentId){
    if(rawParent!=null){
      const child=agents.get(rawParent)
      if(!child||!live(child))return null
      if(agentId&&child.task&&short(agentId)!==child.task)return null
      return child
    }
    if(agentId!=null){
      const child=tasks.get(agentId)
      return child&&live(child)?child:null
    }
    return {role:'Mica',id:''}
  }
  function remember(parent,rawId,name,input={}){
    if(!parent||!isId(rawId)||typeof name!=='string'||!input||typeof input!=='object')return
    const id=short(parent.id+'\0'+rawId),kind=category(name)
    const previous=ids.get(id)
    if(previous){
      if(previous.kind!==kind)throw fail('工具标识冲突，本轮已停止。')
      return previous
    }
    if(calls.length>=256)throw fail('单轮请求过多，请拆分委托。')
    const entry={id,kind,actor:parent.role,parent:parent.id||null,status:'requested',label:label(kind,input),origin:'cli'}
    calls.push(entry)
    ids.set(id,entry)
    if(kind==='Agent'&&!parent.id){
      const child={id,role:seatFor(input,children),description:entry.label,status:'requested',note:'',task:null,ms:null}
      children.push(child)
      agents.set(rawId,child)
      types.set(id,input.subagent_type)
    }
    return entry
  }
  function request(raw){
    if(!initialized)throw fail('Claude Code 尚未完成初始化，未允许工具请求。')
    const parent=lookup(raw.parent_tool_use_id,raw.agent_id)
    if(!parent)return null
    if(raw.agent_id==null&&raw.parent_tool_use_id==null&&raw.agent_type&&raw.agent_type!=='main'&&raw.agent_type!=='mainAgent')return null
    const item=remember(parent,raw.tool_use_id,raw.tool_name,raw.input)
    if(!item||item.status!=='requested')return null
    if(item.kind==='Agent'&&!item.parent&&types.get(item.id)!==raw.input?.subagent_type)throw fail('子任务的类型已变化，未派遣。')
    if(!calls.some(c=>c.status==='running'&&approved.has(c.id)))confirmFile()
    item.status='pending'
    emit()
    return item
  }
  function decide(item,allowed,reason,write){
    if(!item||item.status!=='pending'||ids.get(item.id)!==item)return false
    if(item.parent&&!children.some(c=>c.id===item.parent&&c.status==='running'))return false
    item.status=allowed?'running':'denied'
    if(reason&&!allowed)item.note=visible(reason)
    if(allowed&&write)approved.set(item.id,bench.delivery?write.nextTreeHash:write.nextHash)
    if(item.kind==='Agent'&&!allowed){
      const child=children.find(c=>c.id===item.id)
      if(child)Object.assign(child,{status:'cancelled',note:'派遣被拒绝'})
    }
    emit()
    return true
  }
  function verify(){
    confirmFile()
    const t=bench.runTests()
    if(!t.hash||t.hash!==expectedHash)throw fail('无法确认测试对应的文件。')
    if(t.hash!==lastTest){
      calls.push({id:'local-'+calls.length,kind:'Test',label:'signal.js',actor:'Mica',
        origin:'host',status:t.ok?'done':'failed',note:t.passed+' / '+t.total,hash:t.hash})
      lastTest=t.hash
    }
    emit({project:bench.inspect()})
    return t
  }
  function toolResult(parent,block){
    if(!isId(block.tool_use_id)||!parent)return
    const item=ids.get(short(parent.id+'\0'+block.tool_use_id))
    if(!item)return
    if(block.is_error!==undefined&&typeof block.is_error!=='boolean')throw fail('无法确认工具执行结果。')
    const error=block.is_error===true
    if(item.status==='denied'&&!error)throw fail('被拒绝的操作却返回了成功，已终止本轮。')
    if(!live(item))return
    if(item.status==='pending'||item.status==='requested'&&!error)throw fail('操作尚未获准，收到提前返回的结果。')
    if(item.kind==='Agent'){
      const c=agents.get(block.tool_use_id)
      if(!c||!live(c))return
      if(!error&&c.task)return // can be an async launch acknowledgement
      if(!error&&!c.task)throw fail('子任务缺少原生启动凭据。')
      c.status='failed'
    }
    if(!error&&['Edit','Write'].includes(item.kind)){
      const expected=approved.get(item.id)
      // The CLI supplied output isn't a substitute for re-reading the file.
      if(!expected||expected!==fileHash())throw fail('磁盘内容与授权的改动不一致，已停止后续操作。')
      item.hash=expectedHash=expected
    }
    item.status=error?'failed':'done'
    if(error)item.note='Claude Code 报告工具执行失败'
    if(!error&&item.kind==='Test'){
      confirmFile()
      const current=bench.runTests()
      const text=Array.isArray(block.content)?block.content.find(b=>b.type==='text')?.text:block.content
      if(current.hash!==expectedHash||!text?.includes('sha256 '+expectedHash))throw fail('试机读到的文件版本已改变，请重新验证。')
      item.status=current.ok?'done':'failed'
      item.hash=current.hash
      item.note=current.passed+' / '+current.total
      lastTest=current.hash
      emit({project:bench.inspect()})
    }else if(!error&&approved.has(item.id)){
      emit({project:bench.inspect()})
    }else emit()
  }
  function observe(e){
    if(e.uuid&&events.has(e.uuid))return
    if(e.uuid&&events.size<4096)events.add(e.uuid)
    if(e.type==='system'){
      if(e.subtype==='init'){
        initialized=true
        if(modelId(e.model))observedModel=e.model
        emit()
        return
      }
      if(!['task_started','task_notification'].includes(e.subtype))return
      const child=agents.get(e.tool_use_id)
      if(!child||!live(child)||!isId(e.task_id))return
      const call=ids.get(child.id)
      if(e.subtype==='task_started'){
        if(e.task_type!=='local_agent'||e.subagent_type!==types.get(child.id)||e.is_backgrounded!==false)throw fail('无法确认前台原生任务类型。')
        if(tasks.get(e.task_id)===child)return
        if(child.status!=='requested'||call.status!=='running'||tasks.has(e.task_id))throw fail('无法确认前台原生任务归属。')
        tasks.set(e.task_id,child)
        Object.assign(child,{status:'running',task:short(e.task_id),background:e.is_backgrounded===true})
        call.status='running'
        call.startMs=now()
      }else{
        if(child.status!=='running'||tasks.get(e.task_id)!==child)return
        if(e.status==='completed'&&calls.some(entry=>entry.parent===child.id&&live(entry)))throw fail('子任务仍有未完成的工具请求，不能确认已结束。')
        child.status=call.status=statusOf(e)
        child.note=visible(e.summary,340)||({done:'子任务已返回',failed:'子任务未完成',cancelled:'子任务已停止'})[child.status]
        child.ms=Math.max(0,now()-call.startMs)
        delete call.startMs
        for(const entry of calls)if(entry.parent===child.id&&live(entry))entry.status='failed'
      }
      emit()
      return
    }
    if(e.type==='result'&&e.parent_tool_use_id==null){
      if(e.is_error!==false||e.subtype!=='success'){
        const detail=String(e.result)
        if(/budget/i.test(e.subtype))throw fail('本轮达到 CLI 费用上限。','budget')
        if(/401|403|unauthorized|authentication|login/i.test(detail))throw fail('模型连接未获授权。请检查 Claude Code 登录或默认线路。','login')
        if(/429|rate_limit|quota|余额|额度/i.test(detail))throw fail('模型当前限流或额度不足。','quota')
        throw fail('Claude Code 本轮中断，请检查模型和本机连接。')
      }
      if(!initialized||children.some(live)||calls.some(live)||!visible(e.result))return
      if(bench.delivery)confirmFile()
      else if(!verify().hash)throw fail('无法核对当前磁盘文件。')
      return {summary:visible(e.result,6000),usage:cost(e),hash:expectedHash}
    }
    if(!['assistant','user'].includes(e.type)||!Array.isArray(e.message?.content))return
    const parent=lookup(e.parent_tool_use_id,e.agent_id)
    if(!parent)return
    for(const block of e.message.content){
      if(e.type==='assistant'&&block?.type==='tool_use'){
        const count=calls.length
        remember(parent,block.id,block.name,block.input)
        if(calls.length!==count)emit()
      }
      if(e.type==='user'&&block?.type==='tool_result')toolResult(parent,block)
    }
  }
  return {observe,request,decide,verify,state}
}
