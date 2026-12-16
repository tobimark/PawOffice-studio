// Authoritative turn state. No scene clock, character, or completed animation
// can resolve an approval, complete a task, or produce a tool observation.
import {z} from 'zod'
import {busy} from './roles.js'
import {practice} from './practice.js'

const seq=z.int().nonnegative()
const id=z.uuid()
const clean=z.string().trim().min(1).max(2000).regex(/^[^\p{Cc}\p{Cf}]*$/u)
// A multi-line brief may contain code. Keep tabs, newlines and indentation.
const brief=z.string().trim().min(1).max(2000).regex(/^(?:[^\p{Cc}\p{Cf}\p{Cs}]|[\n\r\t])+$/u)
const command=z.discriminatedUnion('action',[
  z.object({action:z.literal('configure'),backend:z.enum(['archive','claude']),model:z.string().max(144),seq}).strict(),
  z.object({action:z.literal('new'),seq}).strict(),
  z.object({action:z.literal('start'),seq,brief,scenario:z.enum(['repair','question','fault','burst']).optional()}).strict(),
  z.object({action:z.literal('cancel'),id,seq}).strict(),
  z.object({action:z.literal('discard'),id,seq,request:id}).strict(),
  // Up to eight choices and one custom answer per multi-select question.
  z.object({action:z.literal('approve'),id,seq,request:id,answers:z.array(z.array(clean.max(400)).min(1).max(9)).min(1).max(4).optional()}).strict()
])
function empty(){
  return {id:null,session:null,open:false,turn:0,started:false,scenario:null,children:[],calls:[],status:'idle',elapsedMs:0,reason:'',
    summary:'',brief:'',project:null,gate:null,queued:0,usage:null,issue:'',plan:[],observedModel:'',history:[]}
}
const stopped=(items,status)=>items.map(item=>['running','pending','requested'].includes(item.status)?{...item,status}:item)
const isQuestion=g=>g?.kind==='AskUserQuestion'

// open() is injected only in the local server. Offline builds cannot construct
// a native session, even if an operator forges a backend selection.
export function workshop({open,backend='archive',push=()=>{},models=[],defaultModel='',source='claude',clock,now=Date.now}={}){
  if(backend==='claude'&&!open)throw Error('缺少主会话适配器。')
  const from=b=>b==='archive'?'rehearsal':source
  let state={...empty(),kind:'code',source:from(backend),seq:0,config:{backend,model:''},models:[...models],defaultModel}
  let project,owner,closed=false,scenario='repair'
  const queue=[]
  const snapshot=()=>structuredClone(state)
  function change(delta){
    if(closed)return
    state={...state,...structuredClone(delta),seq:state.seq+1}
    push(snapshot())
  }
  function forget(){
    owner?.abort()
    owner=null
    for(const entry of queue.splice(0))entry.resolve({allow:false})
    project?.close()
    project=null
  }
  function inspect(){
    try{return project?.inspect()??null}
    catch{return {error:'样例目录已更改，无法读取。',files:[],test:null}}
  }
  function progress(token,delta={}){
    if(owner!==token||token.signal.aborted)return
    // An adapter reports observations, never a turn identity, approval or
    // terminal verdict. Those belong to the controller alone.
    const observed={}
    for(const key of ['children','calls','project','observedModel'])if(Object.hasOwn(delta,key))observed[key]=delta[key]
    if(['planning','working','merging'].includes(delta.status))token.phase=delta.status
    const gate=queue[0]?.gate??null
    change({...observed,elapsedMs:Math.max(0,now()-token.started),gate,queued:queue.length,
      status:gate?(isQuestion(gate)?'question':'approval'):token.phase})
  }
  function ask(token,info){
    if(owner!==token||token.signal.aborted||queue.length>=8)return Promise.resolve({allow:false})
    return new Promise(resolve=>{
      queue.push({gate:{...info,id:crypto.randomUUID()},resolve})
      progress(token)
    })
  }
  function finish(token,result,error){
    if(owner!==token||closed)return
    const cancelled=token.signal.aborted
    const unhandled=queue.length>0
    const unfinished=[...state.calls,...state.children].some(item=>['running','pending','requested'].includes(item.status))
    owner=null
    for(const item of queue.splice(0))item.resolve({allow:false})
    const files=inspect()
    const changed=files?.files.find(f=>f.name==='signal.js')?.after!==token.original
    const mismatch=result?.hash&&(result.hash!==files?.files.find(f=>f.name==='signal.js')?.hash||result.hash!==files?.test?.hash)
    const invalid=files?.error||(mismatch?'文件与试机版本不一致，请检查当前副本。':
      !files?.test?.ok&&changed&&!error&&!cancelled?'当前文件没有通过本地验证，请看试机记录。':'')
    const reason=cancelled?'已停止。'+(files?.error?'无法核对副本，请检查文件。':changed?'本轮已完成的修改保留在'+(state.source==='rehearsal'?'演练':'隔离')+'副本中。':'本轮文件没有变化。'):
      error?.safeMessage||(unhandled?'还有未处理的请求，会话已终止。':'')||
      (error?'本轮未完成。请检查 Claude Code 连接和模型。':'')||
      (unfinished?'仍有操作没有收到结束凭据。':'')||invalid||result?.reason||''
    const status=cancelled?'cancelled':reason?'failed':'complete'
    // An earlier red instrument can still be visible when the provider
    // stops. Keep that reading, but guide the user to the actual interruption.
    const issue=status!=='failed'?'':files?.error||mismatch?'project':
      ['timeout','budget','login','quota'].includes(error?.issue)?error.issue:
      !error&&!unhandled&&!unfinished&&files?.test?.ok===false&&(changed||result?.issue==='verification')?'verification':'runtime'
    const summary=cancelled||unhandled||unfinished||mismatch||files?.error?'':result?.summary||''
    const history=state.history.concat({turn:state.turn,brief:state.brief,status,summary:summary||reason,
      calls:state.calls.length,changed:!!changed,test:files?.test?.ok??null}).slice(-8)
    change({status,reason,issue,history,project:files,open:!!project?.resumable&&!mismatch&&!files?.error,elapsedMs:Math.max(0,now()-token.started),
      children:stopped(state.children,cancelled?'cancelled':'failed'),calls:stopped(state.calls,cancelled?'cancelled':'failed'),
      gate:null,queued:0,summary,usage:result?.usage??null})
  }
  async function run(){
    const token=owner=new AbortController()
    token.started=now()
    token.phase='planning'
    const previous=state.project
    const next=inspect()
    if(!next||next.error||JSON.stringify(previous)!==JSON.stringify(next)){
      owner=null
      return change({status:'failed',gate:null,queued:0,project:next,reason:next?.error||'样例文件已改变，未发送。请检查当前内容，重新提交。'})
    }
    token.original=next.files.find(f=>f.name==='signal.js')?.after
    change({status:'planning',turn:state.turn+1,started:true,gate:null,queued:0,open:true,reason:'',elapsedMs:0})
    try{
      const result=await project.turn({brief:state.brief,scenario,signal:token.signal,
        report:delta=>progress(token,delta),ask:info=>ask(token,info)})
      finish(token,result)
    }catch(error){finish(token,null,error)}
  }
  function dispatch(input){
    const c=command.parse(input)
    if(closed||c.seq!==state.seq||(c.id&&c.id!==state.id))return false
    const ready=!busy(state)&&!owner
    if(c.action==='new'||c.action==='configure'){
      if(!ready)return false
      let config=state.config
      if(c.action==='configure'){
        if(c.backend==='claude'&&!open||c.model&&(c.backend!=='claude'||!models.includes(c.model)))return false
        config={backend:c.backend,model:c.model}
      }
      forget()
      change({...empty(),config,source:from(config.backend)})
    }else if(c.action==='start'){
      if(!ready||state.config.backend==='claude'&&c.scenario)return false
      scenario=c.scenario||'repair'
      const fresh={...empty(),turn:state.turn,id:crypto.randomUUID(),brief:c.brief,history:state.history,scenario:state.config.backend==='archive'?scenario:null}
      try{
        project??=state.config.backend==='archive'?practice(clock):open({model:state.config.model||defaultModel})
        const files=inspect()
        if(!files||files.error)throw {safeMessage:'隔离工程异常。请另开一个会话。'}
        change({...fresh,project:files,session:project.session,open:!!project.resumable,
          status:'permission',gate:{kind:'send',id:crypto.randomUUID(),...project.limits},queued:1})
      }catch(error){
        change({...fresh,status:'failed',project:inspect(),reason:error?.safeMessage||'无法准备隔离工程。请检查本地目录。'})
      }
    }else if(c.action==='cancel'){
      if(!owner||owner.signal.aborted)return false
      const token=owner
      change({status:'stopping',gate:null,queued:0})
      token.abort()
      for(const q of queue.splice(0))q.resolve({allow:false})
    }else{
      const gate=state.gate
      if(!gate||gate.id!==c.request)return false
      const allow=c.action==='approve'
      if(c.answers&&!isQuestion(gate))return false
      if(state.status==='permission'){
        if(allow)void run()
        else change({status:'cancelled',reason:'你取消了发送。委托未交给模型。',gate:null,queued:0})
      }else if(owner&&queue[0]?.gate.id===gate.id){
        if(allow&&isQuestion(gate)&&(!c.answers||c.answers.length!==gate.questions.length||
          c.answers.some((a,i)=>!gate.questions[i].multiSelect&&a.length!==1)))return false
        const {resolve}=queue.shift()
        progress(owner)
        resolve({allow,answers:c.answers})
      }else return false
    }
    return true
  }
  return {snapshot,dispatch,close(){closed=true;forget()}}
}
