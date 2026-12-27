// Authoritative turn state. No scene clock, character, or completed animation
// can resolve an approval, complete a task, or produce a tool observation.
import {z} from 'zod'
import {busy} from './roles.js'
import {practice} from './practice.js'
import {previewEntry,clockFault,canDeliver} from './delivery-state.js'

const seq=z.int().nonnegative()
const id=z.uuid()
const clean=z.string().trim().min(1).max(2000).regex(/^[^\p{Cc}\p{Cf}]*$/u)
// A multi-line brief may contain code. Keep tabs, newlines and indentation.
const brief=z.string().trim().min(1).max(2000).regex(/^(?:[^\p{Cc}\p{Cf}\p{Cs}]|[\n\r\t])+$/u)
const command=z.discriminatedUnion('action',[
  z.object({action:z.literal('mount'),kind:z.enum(['demo','lesson','folder']),seq}).strict(),
  z.object({action:z.literal('preview'),seq}).strict(),
  z.object({action:z.literal('eject'),seq}).strict(),
  z.object({action:z.literal('deliver'),seq}).strict(),
  z.object({action:z.literal('reveal'),seq}).strict(),
  z.object({action:z.literal('verify'),seq}).strict(),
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
export function workshop({open,mount,grantPreview,backend='archive',push=()=>{},models=[],defaultModel='',source='claude',clock,now=Date.now}={}){
  if(backend==='claude'&&!open)throw Error('缺少主会话适配器。')
  const from=b=>b==='archive'?'rehearsal':source
  let state={...empty(),kind:'code',source:from(backend),seq:0,config:{backend,model:''},models:[...models],defaultModel}
  if(mount)state.canMount=true
  let project,owner,prior,closed=false,scenario='repair'
  const queue=[]
  const snapshot=()=>structuredClone(state)
  function change(delta){
    if(closed)return
    state={...state,...structuredClone(delta),seq:state.seq+1}
    push(snapshot())
  }
  function forget(){
    prior=null
    owner?.abort()
    owner=null
    for(const entry of queue.splice(0))entry.resolve({allow:false})
    project?.close()
    project=null
  }
  function inspect(){
    try{return project?.inspect()??null}
    catch{return {error:state.delivery?'工程副本异常，请重新接入。':'样例目录已更改，无法读取。',files:[],test:null}}
  }
  function invalidPreview(restore){
    const reason='副本已变化，预览已取消。请重新接入工程。'
    change({...restore,project:{id:restore.project.id,error:reason,files:[],test:null},status:'failed',issue:'project',mountError:reason,reason})
    return false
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
    const sample=files?.files.find(f=>f.name==='signal.js')
    const current=state.delivery?files?.hash:sample?.hash
    const changed=(state.delivery?current:sample?.after)!==token.original
    const mismatch=result?.hash&&(result.hash!==current||(!state.delivery||files?.test)&&result.hash!==files?.test?.hash)
    const invalid=files?.error||(mismatch?'文件与试机版本不一致，请检查当前副本。':
      state.delivery?result?.reason||'':!files?.test?.ok&&changed&&!error&&!cancelled?'当前文件没有通过本地验证，请看试机记录。':'')
    const reason=cancelled?'已停止。'+(files?.error?'无法核对副本，请检查文件。':changed?'本轮已完成的修改保留在'+(state.source==='rehearsal'?'演练':'隔离')+'副本中。':'本轮文件没有变化。'):
      error?.safeMessage||(unhandled?'还有未处理的请求，会话已终止。':'')||
      (error?state.manualTest||state.delivery?.lesson?'本机操作未完成。请核对工程副本和运行环境。':'本轮未完成。请检查 Claude Code 连接和模型。':'')||
      (unfinished?'仍有操作没有收到结束凭据。':'')||invalid||result?.reason||''
    const status=cancelled?'cancelled':reason?'failed':'complete'
    // An earlier red instrument can still be visible when the provider
    // stops. Keep that reading, but guide the user to the actual interruption.
    const issue=status!=='failed'?'':files?.error||mismatch?'project':
      ['timeout','budget','login','quota'].includes(error?.issue)?error.issue:
      !error&&!unhandled&&!unfinished&&(result?.issue==='verification'||files?.test?.ok===false&&changed)?'verification':'runtime'
    const summary=cancelled||unhandled||unfinished||mismatch||files?.error?'':result?.summary||''
    const history=state.manualTest?state.history:state.history.concat({turn:state.turn,brief:state.brief,status,summary:summary||reason,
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
      return change({status:'failed',gate:null,queued:0,project:next,reason:next?.error||'副本文件已改变，未发送。请检查当前内容，重新提交。'})
    }
    token.original=state.delivery?next.hash:next.files.find(f=>f.name==='signal.js')?.after
    change({status:'planning',turn:state.turn+(state.manualTest?0:1),started:true,gate:null,queued:0,open:true,reason:'',elapsedMs:0})
    try{
      const options={brief:state.brief,scenario,signal:token.signal,
        report:delta=>progress(token,delta),ask:info=>ask(token,info)}
      const result=state.manualTest?await project.manual(options):await project.turn(options)
      finish(token,result)
    }catch(error){finish(token,null,error)}
  }
  async function connect(kind){
    change({mounting:true,mountError:''})
    try{
      const next=await mount({kind,model:state.config.model||defaultModel})
      if(!next)return change({mounting:false})
      if(closed){next.close();return}
      const files=next.inspect()
      forget()
      project=next
      change({...empty(),mounting:false,manualTest:false,delivery:next.delivery,project:files,
        source:next.delivery.lesson?'lesson':source})
    }catch(e){
      change({mounting:false,mountError:e.safeMessage||'无法读取工程，请选择可信的小型本地源码目录。'})
    }
  }
  function dispatch(input){
    const c=command.parse(input)
    if(closed||state.mounting||c.seq!==state.seq||(c.id&&c.id!==state.id))return false
    const ready=!busy(state)&&!owner
    if(c.action==='mount'){
      if(!ready||!mount||state.delivery||state.config.backend!=='claude')return false
      void connect(c.kind)
    }else if(c.action==='reveal'){
      if(!ready||!state.delivery?.reveal)return false
      try{project.reveal();change({mountError:''})}
      catch{change({mountError:'无法打开原目录，请检查路径。'})}
    }else if(c.action==='preview'){
      const entry=previewEntry(state.project)
      if(!ready||!grantPreview||!state.delivery||!entry)return false
      try{project.describe(state.project.hash)}catch{return invalidPreview(state)}
      prior=state
      change({id:crypto.randomUUID(),status:'approval',queued:1,
        gate:{kind:'Preview',...entry,hash:state.project.hash,id:crypto.randomUUID()}})
    }else if(c.action==='verify'){
      if(!ready||!state.delivery)return false
      try{
        const detail=project.describe(state.project.hash)
        prior=state
        change({...empty(),turn:state.turn,history:state.history,session:project.session,project:state.project,
          id:crypto.randomUUID(),manualTest:true,status:'approval',mountError:'',queued:1,
          gate:{kind:'Check',manual:true,repair:false,detail,id:crypto.randomUUID()}})
      }catch(e){change({mountError:e.safeMessage||'无法试机，请重新接入。'})}
    }else if(c.action==='deliver'){
      const p=state.project
      if(!ready||!canDeliver(state))return false
      change({status:'approval',mountError:'',gate:{kind:'Apply',id:crypto.randomUUID(),hash:p.hash},queued:1})
    }else if(c.action==='new'||c.action==='configure'||c.action==='eject'){
      if(c.action==='eject'&&!state.delivery||state.delivery?.lesson&&c.action!=='eject')return false
      if(!ready)return false
      let config=state.config
      if(c.action==='configure'){
        if(c.backend==='claude'&&!open||c.model&&(c.backend!=='claude'||!models.includes(c.model)))return false
        config={backend:c.backend,model:c.model}
      }
      forget()
      change({...empty(),config,source:from(config.backend),...(mount?{delivery:null,mountError:'',manualTest:false}:{})})
    }else if(c.action==='start'){
      if(!ready||state.config.backend==='claude'&&c.scenario)return false
      if(state.delivery?.lesson&&(state.turn||!clockFault(state.project)||c.brief!==state.delivery.example))return false
      scenario=c.scenario||'repair'
      const fresh={...empty(),turn:state.turn,id:crypto.randomUUID(),brief:c.brief,history:state.history,scenario:state.config.backend==='archive'?scenario:null}
      try{
        project??=state.config.backend==='archive'?practice(clock):open({model:state.config.model||defaultModel})
        const files=inspect()
        if(!files||files.error)throw {safeMessage:'隔离工程异常。请另开一个会话。'}
        if(state.delivery){
          if(files.hash!==state.project?.hash)throw {safeMessage:'副本已被外部修改，请重新接入。'}
          fresh.mountError=''
          fresh.manualTest=false
          prior=state
        }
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
      if(gate.kind==='Preview'&&state.delivery&&prior&&!owner){
        const restore=prior
        prior=null
        if(allow){
          try{project.describe(gate.hash)}catch{return invalidPreview(restore)}
        }
        change(restore)
        if(allow)return {ticket:grantPreview(restore.project)}
      }else if(gate.kind==='Apply'&&state.delivery&&!owner){
        const next={gate:null,queued:0,status:'complete'}
        if(allow){
          try{
            project.apply(gate.hash)
            next.project=inspect()
            next.delivery=project.delivery
          }catch(e){next.mountError=e.safeMessage||'无法写回，请检查原件及备份。'}
        }
        change(next)
      }else if(prior&&state.delivery&&!owner&&(state.status==='permission'||gate.manual)){
        const restore=prior
        prior=null
        if(allow)void run()
        else change(restore)
      }else if(state.status==='permission'){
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
