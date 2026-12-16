// Shared by the HTTP service and the standalone page. All external authority
// (host startup, project reads and saves) is explicitly injected by the server.
import {z} from 'zod'
import patterns from './fixture.json' with {type:'json'}

export const artwork=z.object({
  title:z.string().trim().min(2).max(8).regex(/^[\p{Script=Han}A-Za-z0-9· ]+$/u),
  palette:z.enum(['lagoon','amber','rose']),
  frames:z.array(z.string().regex(/^[012]{36}$/)).min(2).max(6)
}).strict().refine(d=>new Set(d.frames).size>=2,'至少两帧有变化')
const seq=z.int().nonnegative()
const command=z.discriminatedUnion('action',[
  z.object({action:z.literal('configure'),backend:z.enum(['claude','archive']),model:z.string().max(144),seq}).strict(),
  z.object({action:z.literal('start'),brief:z.string().trim().min(2).max(120).regex(/^[^\p{C}]+$/u),full:z.boolean().default(true),seq}).strict(),
  z.object({action:z.literal('new'),seq}).strict(),
  ...['cancel','approve','discard'].map(action=>z.object({action:z.literal(action),id:z.uuid(),seq}).strict())
])
const blank=()=>({id:null,session:null,open:false,turn:0,children:[],calls:[],status:'idle',elapsedMs:0,reason:'',design:null,brief:null,attempt:0,full:true,stamp:null})
export const roster=['Wisp','Rover','Relay','Forge','Skiff','Kite']
const quick=['Relay','Kite']
const busy=status=>['planning','working','merging'].includes(status)
const pending=status=>['permission','review'].includes(status)

// Only the rehearsal uses a timeline. Its tasks are visibly identified as demo
// entries and never enter the provider event parser or the filesystem adapter.
function simulate({brief,full},alive,report){
  const timers=[]
  const later=(ms,fn)=>timers.push(setTimeout(()=>{if(alive())fn()},ms))
  const {title,frames,palette}=patterns.find(p=>new RegExp(p.choice).test(brief))
  const tone=/红|粉|玫瑰|霞/.test(brief)?'rose':/金|琥珀|橙|暖|黄/.test(brief)?'amber':/青|蓝|碧/.test(brief)?'lagoon':palette
  const design=artwork.parse({title,frames:frames.slice(0,/两帧|2帧/.test(brief)?2:6),palette:tone})
  const notes={Wisp:'核对灯阵规格',Rover:'拆解明暗节奏',Relay:'编排'+design.frames.length+'帧灯光',Forge:'组装灯阵序列',Skiff:'校验像素取值',Kite:'复核播放节奏'}
  const children=[]
  function announce(){
    const working=children.some(c=>c.status==='running')
    report({status:working?'working':'merging',children:structuredClone(children)})
  }
  const slots=full?[
    ['Wisp',1000,3750],['Rover',1380,4050],['Relay',4150,7100],
    ['Forge',7300,10200],['Skiff',7640,10420],['Kite',10600,13500]
  ]:[['Relay',1000,3670],['Kite',3900,6700]]
  for(const [role,on,off] of slots){
    const c={id:'DEMO-'+role,task:null,role,status:'running',ms:null,note:''}
    later(on,()=>{children.push(c);announce()})
    later(off,()=>{Object.assign(c,{status:'done',ms:off-on,note:notes[role]});announce()})
  }
  // The workshop can rehearse file and shell requests without granting
  // access to either. These cues never enter a real session or grant approval.
  const calls=[]
  const schedule=full?[
    [1000,'Read'],[4000,'Glob'],[5000,'Grep'],[5500,'Read'],
    [6200,'Edit'],[7200,'Bash'],[7900,'Write'],[8300,'Agent']
  ]:[[1000,'Read'],[2200,'Edit'],[3950,'Grep']]
  for(const [ms,kind] of schedule)later(ms,()=>{
    calls.push({id:'DEMO-'+ms,kind,demo:true})
    report({calls:calls.slice()})
  })
  later(full?14100:7150,()=>report({status:'review',design,reason:'本地演练，预览只保留在内存中。'}))
  return ()=>timers.forEach(clearTimeout)
}

export function rehearsal(push){
  return team({backend:'archive',push})
}

export function team({open,read,save,push,backend='claude',models=[],defaultModel=''}){
  const saved={archive:null,claude:null}
  const available=!!(open&&read&&save)
  if(backend==='claude'&&!available)throw Error('缺少主会话适配器。')
  // Load the last program locally for display. It never leaves this process
  // for a model until an explicit, current permission has been accepted.
  let state={...blank(),seq:0,published:saved[backend],config:{backend,model:''},models:[...models],defaultModel}
  if(available){
    try{
      saved.claude=read()
      state.published=saved[backend]
    }catch{
      if(backend==='claude'){
        state.status='failed'
        state.reason='灯阵文件无法读取或内容不合法。'
      }
    }
  }
  let host,owner,stopDemo,closed=false
  const snapshot=()=>structuredClone(state)
  function change(delta){
    state={...state,...delta,seq:state.seq+1}
    push(snapshot())
  }
  function disconnect(){
    stopDemo?.()
    stopDemo=null
    const previous=host
    host=owner=null
    previous?.close()
  }
  function connect(){
    let instance
    instance=open({model:state.config.model,ended(){
      if(host!==instance)return
      host=null
      if(!owner)change({open:false})
    }})
    return instance
  }
  function stopped(status){
    return state.children.map(c=>['running','requested'].includes(c.status)?{...c,status}:c)
  }
  function fail(reason,elapsedMs=state.elapsedMs){
    disconnect()
    change({status:'failed',design:null,open:false,reason,elapsedMs,children:stopped('failed'),calls:[]})
  }
  function run(){
    const key=owner={},started=Date.now(),elapsed=()=>Date.now()-started
    const {brief,full}=state
    const alive=()=>owner===key
    const report=event=>{
      if(!alive())return
      if(event.status==='review'){owner=null;stopDemo=null}
      change({...event,elapsedMs:elapsed()})
    }
    if(state.config.backend==='archive'){
      change({status:'planning',session:'DEMO',turn:state.turn+1,open:false,reason:''})
      stopDemo=simulate({brief,full},alive,report)
      return
    }
    // A changed project must be reviewed again before its contents can be sent.
    let previous
    try{previous=read()}catch{return fail('灯阵文件无法读取或内容不合法。')}
    if(JSON.stringify(previous)!==JSON.stringify(saved.claude)){
      saved.claude=previous
      change({published:previous})
      return fail('灯阵文件已变更，请重新提交委托。')
    }
    async function delegate(){
      try{
        host??=connect()
        const current=host
        change({status:'planning',session:current.session,turn:state.session===current.session?state.turn+1:1,open:true,reason:''})
        const result=await current.turn({brief,full,previous},report)
        if(!alive())return
        const {design,pass,reason,stamp}=result
        const expected=full?roster:quick
        if(state.children.length!==expected.length||!expected.every(role=>state.children.some(c=>c.role===role&&c.status==='done'))){
          return fail('子任务执行记录不完整，不能写入。',elapsed())
        }
        if(pass!==true||!artwork.safeParse(design).success)return fail(reason||'复核未通过。',elapsed())
        report({status:'review',design,reason,stamp,open:!!host})
      }catch(error){
        if(!alive())return
        fail(error?.safeMessage||'主会话未完成，请检查模型和本机连接。',elapsed())
      }
    }
    void delegate()
  }
  function dispatch(input){
    const c=command.parse(input)
    if(closed||c.seq!==state.seq||(c.id&&c.id!==state.id))return false
    const {status,config:{backend}}=state
    const ready=!busy(status)&&!pending(status)
    if(c.action==='configure'&&ready){
      if(c.backend==='claude'&&!available)return false
      if(c.model&&(c.backend!=='claude'||!models.includes(c.model)))return false
      disconnect()
      change({...blank(),config:{backend:c.backend,model:c.model},published:saved[c.backend]})
    }else if(c.action==='new'&&ready){
      disconnect()
      change({...blank(),published:saved[backend]})
    }else if(c.action==='start'&&ready){
      change({status:'permission',id:crypto.randomUUID(),brief:c.brief,full:c.full,attempt:1,
        children:[],calls:[],design:null,stamp:null,reason:'',elapsedMs:0})
    }else if(c.action==='approve'&&status==='permission'){
      run()
    }else if(c.action==='cancel'&&busy(status)){
      disconnect()
      change({status:'cancelled',open:false,reason:backend==='archive'?'演练已停止。':'已撤回，当前会话结束。',design:null,children:stopped('cancelled'),calls:[]})
    }else if((c.action==='discard'||c.action==='cancel')&&pending(status)){
      const reason=status==='permission'?'本轮未获授权，未发送。':'未写入，保留原灯阵。'
      change({status:'cancelled',reason,design:null,stamp:null,calls:[]})
    }else if(c.action==='approve'&&status==='review'){
      if(backend==='claude'){
        try{save(state.design,saved.claude)}
        catch{
          fail('写入失败或灯阵已更改，未覆盖原文件。')
          return true
        }
      }
      saved[backend]=state.design
      change({status:'approved',published:state.design})
    }else return false
    return true
  }
  return {dispatch,snapshot,close(){closed=true;disconnect()}}
}
