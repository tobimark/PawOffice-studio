import {createRoom} from './room.js'
import {bodyView,deskView,rackView,haloView,listModels} from './displays.js'
import {active,busy,needsDecision,seats,stationFor} from './roles.js'
import {lampDisplay} from './programme.js'
import {rehearsal} from './team.mjs'
import {workshop} from './workshop.js'
import {exercises} from './practice.js'
import {codeDesk,codeHalo,reader,requests,readAnswers} from './terminal.js'
import {currentChild} from './signals.js'
import {mountChassis} from './order-chassis.js'
import {opening} from './opening.js'
import {releasePreview} from './preview-panel.js'

const examples=['雾港七号台。设计两帧潮青色脉动心形灯，中心明暗交替。','金色的末班车穿过雾港，车灯一盏接一盏点亮。','让玫瑰红的星星在夜空中闪动。']
const review=OFFLINE&&typeof REVIEW!=='undefined'?REVIEW:null
const old=LEGACY||!review&&OFFLINE&&['#lamp','#line'].includes(location.hash)
const ui={draft:old?examples[0]:OFFLINE?exercises[0][2]:requests[0],exercise:0,full:true,mode:'main',ledger:false,detail:null,audio:2,pixel:2,index:0}
let state,where='room',room,desk,rack,halo,order,local,msg='',disconnected=false,pending=false,preview,example=0,follow
let pages,inflight,replyDraft,submission,modelDraft,deliveryRequest,granted
let unsent=false
function unlockRequest(){
  inflight?.abort()
  if(granted)releasePreview(granted.ticket)
  granted=null
  inflight=null
  submission=null
  deliveryRequest=null
  pending=false
}
// A projection may change between pointerdown and click. Require a fresh,
// settled panel, not just whatever gate happens to exist on click.
function arm(node){
  if(!node||node.dataset.arming||node.dataset.ready)return
  node.dataset.arming='true'
  const keys=node.querySelectorAll('.gate-pair button')
  for(const key of keys)key.disabled=true
  let since
  function check(time){
    // CSS3DRenderer attaches the whole projection to the document only
    // when it is visible. Its current panel is already a child of halo.
    if(!halo.contains(node)&&!order.contains(node))return
    if(!room.settled||!halo.classList.contains('near')||disconnected||pending||pages.visible)since=undefined
    else since??=time
    if(since==null||time-since<550)return requestAnimationFrame(check)
    if(state.gate?.id!==node.dataset.request)return
    node.dataset.ready='true'
    for(const key of keys)key.disabled=false
  }
  requestAnimationFrame(check)
}
const book=new Set(['record','diff','sample','tests','results','question'])
// CSS3D attaches the projection only when the camera settles. Measure the
// actual surface there so pagination never relies on an estimated line count.
function bindScroll(container){
  const list=container.querySelector('.questions,.brief'),button=container.querySelector('[data-op=pageQ],[data-op=original]')
  if(!list||!button)return
  const paged=button.dataset.op==='pageQ'
  const atBottom=()=>list.scrollTop+list.clientHeight>=list.scrollHeight-2
  const update=()=>{
    if(!container.contains(list))return
    if(!list.isConnected||!list.clientHeight)return requestAnimationFrame(update)
    button.hidden=list.scrollHeight<=list.clientHeight+1
    if(paged)button.textContent=atBottom()?'回顶 ↑':'下翻 ↓'
  }
  if(paged){
    list.addEventListener('scroll',update,{passive:true})
    button.addEventListener('click',()=>{list.scrollTop=atBottom()?0:list.scrollTop+Math.max(1,list.clientHeight-50)})
  }
  requestAnimationFrame(update)
}
const code=()=>state?.kind==='code'
let firstView=location.hash.slice(1)
let welcome=false,arrival
let inspectBelt=false,trialId=null
function reset(){
  ui.detail=ui.confirm=null
  ui.ledger=ui.connected=false
  ui.mode='main'
  ui.patch={...state.config}
  msg=''
}
function render(){
  if(!state)return
  ui.audio=room.sound.mode;ui.mix=room.sound.mix;ui.song=room.sound.title
  ui.shell=room.body.index
  ui.quiet=room.helper.quiet
  desk.toggleAttribute('data-post',code()&&where!=='body')
  rack.toggleAttribute('data-lines',code())
  halo.toggleAttribute('data-projector',code())
  const put=(node,html)=>{
    if(node.stored!==html||msg||node.dataset.obscured){
      const request=state.gate?.id
      if(node===halo&&request&&node.querySelector('.questions')&&node.firstElementChild?.dataset.request===request){
        replyDraft={request,fields:[...node.querySelectorAll('input')].map(e=>e.type==='text'?e.value:e.checked),
          scroll:node.querySelector('.questions').scrollTop}
      }
      node.stored=html;node.innerHTML=html
      if(node===halo&&request)bindScroll(node)
      if(node===halo&&request&&replyDraft?.request===request&&node.querySelector('.questions')){
        node.querySelectorAll('input').forEach((e,i)=>{
          if(e.type==='text')e.value=replyDraft.fields[i]
          else e.checked=replyDraft.fields[i]
        })
        node.querySelector('.questions').scrollTop=replyDraft.scroll
      }
      delete node.dataset.obscured
    }
    for(const button of node.querySelectorAll('[data-wait]')){
      button.disabled=false
      delete button.dataset.wait
    }
  }
  put(desk,where==='body'?bodyView(ui,code()&&busy(state)):(code()?codeDesk:deskView)(state,ui,where==='desk'))
  put(rack,rackView(state,ui,where==='rack'))
  const panel=(code()?codeHalo:haloView)(state,ui,where==='halo')
  const ticket=panel.startsWith('<main id="order"')
  halo.hidden=ticket
  put(halo,ticket?'':panel)
  put(order,ticket?panel:'')
  if(ticket)mountChassis(order.firstElementChild)
  if(code()&&!review?.playback)arm((ticket?order:halo).querySelector('main[data-request]'))
  if(rack.querySelector('.choices'))listModels(rack,state,ui)
  preview=halo.querySelector('canvas')?.getContext('2d')
  if(preview)lampDisplay(preview,state.design,performance.now()/1000)
  for(const node of [desk,rack,halo,order]){
    node.toggleAttribute('data-lost',disconnected)
    if(msg&&node===order&&ticket){
      node.querySelector('.slot').textContent=msg
      node.querySelector('.gate-pair').innerHTML='<button class="key ok" data-op="main">返回</button>'
      node.dataset.obscured='yes'
    }else if(msg){
      const area=node.querySelector('.content')
      if(area){
        node.dataset.obscured='yes'
        area.textContent=msg
        const actions=node.querySelector('.controls')
        actions.innerHTML='<button data-op="main">返回</button>'
      }
    }
    if(disconnected||pending||state.mounting)for(const btn of node.querySelectorAll('button:not(:disabled)')){
      btn.dataset.wait='';btn.disabled=true
    }
    if(review?.playback)for(const btn of node.querySelectorAll('[data-op=approve],[data-op=discard],[data-op=cancel],[data-op=yes],[data-op=start],[data-op=new],[data-op=configure],.questions input')){
      btn.dataset.wait='';btn.disabled=true
    }
  }
  if(code()){room.helper.context(ui.mode,ui.confirm);pages.update(state,disconnected)}
  Object.assign(document.body.dataset,{shot:where,status:state.status,path:state.config.backend,source:state.source??'legacy',seq:state.seq,shell:ui.shell})
}
function aim(name,keep=false){
  if(!state)return
  clearTimeout(follow)
  const returning=code()&&where==='rack'&&name==='desk'&&ui.fromDesk?.id===state.id
  if(code()&&where==='desk'&&name==='rack')ui.fromDesk={mode:ui.mode,id:state.id}
  if(!keep)reset()
  // Choosing the laptop during the greeting should land on the same
  // project selector as waiting for Mica to lead the way.
  if(arrival===state&&name==='desk')ui.mode='mount'
  arrival=null
  if(returning&&!keep)ui.mode=ui.fromDesk.mode
  if(name!=='rack')ui.fromDesk=null
  if(name!=='desk')submission=null
  if(where==='body'&&name!=='body')room.body.inspect(ui.inspect=false)
  const speed=review?.locked||keep&&ui.mode==='mount'&&matchMedia('(prefers-reduced-motion: reduce)').matches?0:where==='room'||name==='room'?1.21:1.04
  if(where!==name||review?.locked)room.aim(name,speed)
  else if(name==='room')room.aim(name,.7)
  where=name
  render()
}
function apply(next,restore=false){
  if(!restore&&state&&next.seq<=state.seq)return
  const old=state
  if(restore)unlockRequest()
  // Only the tab which placed this brief on the desk follows it. A permission
  // in another tab, a reconnection or a request for a later step must not pan.
  const ownBrief=submission&&next.seq===submission.seq+1&&next.brief===submission.brief
  const ownDelivery=deliveryRequest&&next.seq===deliveryRequest.seq+1&&(
    deliveryRequest.action==='preview'?next.gate?.kind==='Preview':
    deliveryRequest.action==='verify'?next.gate?.manual:next.id===deliveryRequest.turn&&next.gate?.kind==='Apply')
  deliveryRequest=null
  if(ownBrief&&next.status==='permission'&&next.source!=='rehearsal'&&ui.draft.trim()===next.brief)unsent=false
  submission=null
  state=next
  disconnected=false
  room.helper.lost(false)
  const change=old?.status!==next.status
  const newIdentity=!old||next.id!==old.id||next.config.backend!==old.config.backend||next.config.model!==old.config.model
  const gateChanged=next.gate?.id!==old?.gate?.id
  if(gateChanged)replyDraft=null
  const picking=ui.mode==='mount'&&where==='desk'&&!next.delivery&&(old?.mounting||next.mounting)
  if(newIdentity||gateChanged||!restore&&next.status==='idle'||change&&!(active(old)&&active(next)))reset()
  if(picking)ui.mode='mount'
  const newCartridge=code()&&next.delivery&&(!old?.delivery||next.project?.id&&next.project.id!==old?.project?.id)
  if(newCartridge){
    // Never carry a task or confidential draft from one project to another.
    if(old&&!old.delivery&&old.source!=='rehearsal')modelDraft=ui.draft
    ui.draft=next.turn?'':next.delivery.example||''
    unsent=false
  }else if(code()&&(!old||next.config.backend!==old.config.backend||old.delivery&&!next.delivery)){
    // The local preset is read-only. Keep typed work separate so a trip
    // through the rehearsal circuit cannot overwrite a real draft.
    if(old&&!old.delivery&&old.source!=='rehearsal')modelDraft=ui.draft
    ui.draft=next.source==='rehearsal'?exercises[ui.exercise][2]:modelDraft??requests[0]
    if(old?.delivery)unsent=false
  }
  // Only a completed model turn consumes a project draft. Local checks and
  // delivery are independent, and declining a send restores the prior job.
  const returningFromPreview=old?.gate?.kind==='Preview'
  const preserve=next.delivery&&(next.manualTest||old?.gate?.manual||old?.gate?.kind==='Apply'||returningFromPreview||old?.status==='permission')
  if(code()&&next.status==='complete'&&change&&!preserve&&(next.source==='rehearsal'||!unsent)){
    ui.draft=next.source==='rehearsal'?exercises[ui.exercise][2]:''
  }
  if(code()&&newIdentity&&next.scenario){
    ui.exercise=Math.max(0,exercises.findIndex(e=>e[0]===next.scenario))
    ui.draft=exercises[ui.exercise][2]
  }
  if(code()&&next.status==='failed'&&next.source==='rehearsal'&&(newIdentity||change)){
    ui.exercise=0;ui.draft=exercises[0][2]
  }
  if(code()&&restore&&newIdentity&&!unsent&&!next.manualTest&&next.source!=='rehearsal'&&next.brief&&!['idle','complete'].includes(next.status))ui.draft=next.brief
  if(!restore&&state.status==='idle'&&where==='rack')ui.connected=true
  if(!restore&&next.status==='approved'&&next.id!==trialId)ui.draft=''
  room.update(state,restore||returningFromPreview)
  if(granted)openGranted()
  if(firstView){
    const start=firstView
    firstView=''
    if(!busy(state)){
      if(start==='project'&&code()&&state.canMount&&state.config.backend==='claude'){
        const toDesk=()=>{
          if(!state.delivery)ui.mode='mount'
          aim('desk',true)
        }
        if(!welcome||state.delivery||state.mounting||state.status!=='idle')return toDesk()
        room.helper.greet()
        room.wave()
        if(!room.helper.quiet)room.say('Mica','欢迎来工坊！到这边接单吧。')
        // A deliberate change of view, a peer's action, or opening the
        // field guide takes priority over the first trip to the laptop.
        arrival=state
        follow=setTimeout(()=>{
          if(state===arrival&&where==='room'&&!pages.visible&&!room.helper.manual&&!disconnected)toDesk()
        },1900)
        return render()
      }
      if(start==='sky')return aim('sky')
      if(start==='visits')room.visit()
      if(start==='line')return aim('forge')
      if(start==='octo')return aim('kite')
      if(start==='morph')return aim('rover')
    }
  }
  if(code()){
    if(ownDelivery&&where==='desk'&&!pages.visible)return aim('halo')
    if(!review&&ownBrief&&state.status==='permission'&&where==='desk'){
      // Only a deliberate hand-off at the desk starts a short escort.
      // Subsequent permission requests never steal the current camera.
      aim('escort')
      follow=setTimeout(()=>{if(where==='escort')aim('halo')},1950)
      return
    }
    return render()
  }
  if(where==='body'&&busy(state))return aim('halo')
  if(!restore&&change){
    if(state.status==='permission'&&inspectBelt)trialId=state.id
    if(state.status==='permission'&&['desk','body','forge'].includes(where))return aim('halo')
    if(inspectBelt&&state.status!=='permission'){
      inspectBelt=false
      if(where==='halo'&&state.status==='planning'&&state.config.backend==='archive')return aim('forge')
    }
    if(where==='halo'&&['planning','approved'].includes(state.status))return aim('room')
    if(['review','failed'].includes(state.status)&&where!=='halo'&&!(where==='forge'&&state.status==='review'))return aim('room')
  }
  render()
}
const error=text=>{msg=text;render()}
// The POST response and the restored SSE snapshot can arrive in either
// order. Only the approving tab may open the viewer for this exact revision.
function openGranted(){
  if(!granted||state.seq<granted.seq)return
  const {seq,ticket}=granted
  granted=null
  if(disconnected||state.seq!==seq||where!=='halo'||pages.visible||room.helper.manual||!state.delivery||busy(state)){
    releasePreview(ticket)
    return
  }
  aim('desk')
  pages.show(state,'web','desk',ticket)
}
async function send(action,kind){
  if(pending||disconnected||review?.playback||state.mounting)return
  const body={action,seq:state.seq}
  if(action==='start'){
    if(code()){
      body.brief=state.delivery?.lesson?state.delivery.example:ui.draft.trim()
      if(state.source==='rehearsal')body.scenario=exercises[ui.exercise][0]
    }else{
      const demo=inspectBelt&&state.config.backend==='archive'
      body.full=demo||ui.full
      body.brief=demo?examples[1]:ui.draft.replace(/\s+/g,' ').trim()
    }
    if(body.brief.length<2)return error('请先写下委托。')
    if(code())submission=body
  }else if(action==='configure')Object.assign(body,ui.patch)
  else if(action==='mount')body.kind=kind
  else if(['deliver','verify','preview'].includes(action))deliveryRequest={seq:body.seq,turn:state.id,action}
  else if(!['new','eject','reveal'].includes(action))body.id=state.id
  if(code()&&['approve','discard'].includes(action)){
    if(!state.gate||(halo.hidden?order:halo).querySelector('[data-ready]')?.dataset.request!==state.gate.id||pages.visible)return
    body.request=state.gate.id
    if(state.status==='question'&&action==='approve'){
      body.answers=readAnswers(halo,state.gate)
      if(body.answers.some(a=>a.length===0)){
        const field=halo.querySelectorAll('fieldset')[body.answers.findIndex(a=>a.length===0)]
        field?.querySelector('input')?.focus()
        field?.classList.add('required')
        return
      }
    }
  }
  // Acknowledgement belongs to the tab that actually sent the brief.
  // Never steal the camera on a peer's SSE, a rejected POST, or an answer.
  const dispatched=code()&&action==='approve'&&state.status==='permission'&&where==='halo'&&!state.delivery?.lesson
  const openingPage=action==='approve'&&state.gate?.kind==='Preview'
  const pullBack=()=>{
    if(dispatched&&state.id===body.id&&where==='halo'&&!pages.visible&&!room.helper.manual)aim('room')
  }
  if(OFFLINE){
    try{
      if(!local.dispatch(body))error('状态发生变化，请重新确认。')
      else pullBack()
    }
    catch{error('请检查委托内容。')}
    submission=null
    return
  }
  pending=true
  const turn=inflight=new AbortController()
  const timer=setTimeout(()=>turn.abort(),8000)
  render()
  let reason
  try{
    const reply=await fetch('/command',{method:'POST',signal:turn.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    if(!reply.ok)reason=reply.status===409?'状态已经变化，请重新核对。':'操作未完成，请检查输入与线路。'
    else if(openingPage){
      const {ticket}=await reply.json()
      if(turn===inflight)granted={seq:body.seq+1,ticket}
      else releasePreview(ticket)
    }
  }catch{reason='未收到回应。请核对当前状态，再决定是否重试。'}
  finally{clearTimeout(timer)}
  if(turn!==inflight)return
  inflight=null
  pending=false
  if(!reason)pullBack()
  if(granted)openGranted()
  if(reason&&submission===body)submission=null
  if(reason&&deliveryRequest?.seq===body.seq)deliveryRequest=null
  if(reason&&(body.seq===state.seq||body.request&&body.request===state.gate?.id))return error(reason)
  render()
}
function op(key){
  if(!key||!state||pending||disconnected||state.mounting||!room.settled)return
  clearTimeout(follow)
  if(key==='back')return aim('room')
  if(code()&&ui.confirm&&!['yes','no','main'].includes(key))return
  if(key==='pageQ')return
  if(code()&&key==='pip')return room.helper.prompt(!room.helper.manual)
  if(code()&&key==='compose'&&!busy(state)){
    reset()
    ui.mode='compose'
    return aim('desk',true)
  }
  if(code()&&key==='original')return pages.show(state,'results',where)
  if(code()&&book.has(key))return pages.show(state,key,where)
  if(code()&&!OFFLINE&&where==='desk'&&!busy(state)&&state.config.backend==='claude'){
    if(key==='mount'&&state.canMount&&!state.delivery){
      ui.mode='mount'
      return render()
    }
    if(['demo','lesson','folder'].includes(key)&&ui.mode==='mount'&&state.canMount&&!state.delivery){
      room.tap('SendKey')
      return send('mount',key)
    }
    if(key==='eject'&&state.delivery){
      ui.confirm='eject'
      return render()
    }
    if(['deliver','verify','preview'].includes(key)&&state.delivery)return send(key)
    if(key==='reveal'&&state.delivery?.reveal)return send('reveal')
  }
  if(key==='lamp'&&!busy(state)){
    if(OFFLINE){location.hash='lamp';location.reload()}
    else window.open('/rehearsal#lamp','_blank','noopener')
    return
  }
  if(key==='code'&&OFFLINE&&!busy(state)){location.hash='';location.reload();return}
  if(key==='visits'&&!busy(state)){
    aim('room')
    return room.visit()
  }
  if(['desk','rack','screen','halo'].includes(key))return aim(key)
  if(key==='body'&&!busy(state)){
    if(!room.available){
      if(where==='desk')return error('米卡还在回来的路上，等她回到桌边再换机体。')
      return aim('desk')
    }
    return aim('body')
  }
  if(where==='body'&&!busy(state)){
    if(key==='wave')return room.wave()
    if(key.startsWith('shell')){
      ui.inspect=false
      room.body.choose(Number(key.slice(5)))
      room.tap('SendKey')
    }
    if(key==='inspect')room.body.inspect(ui.inspect=!ui.inspect)
    return render()
  }
  if(key==='main'){
    if(where==='body')return aim('desk')
    msg='';ui.mode='main';ui.detail=null;ui.ledger=false;ui.confirm=null
  }else if(key==='no'){
    if(!code())return aim(ui.confirm==='configure'?'rack':ui.confirm==='new'?'desk':'halo')
    ui.confirm=null
    return render()
  }else if(key==='yes'&&ui.confirm){
    const c=ui.confirm
    ui.confirm=null
    if(!code()&&(c==='configure'||c==='new')){
      const change=send(c)
      change.then(()=>{if(!msg&&state.status==='idle')aim(c==='configure'?'rack':'desk')})
      return
    }
    return send(c)
  }else if(key==='start'&&where==='desk'&&!busy(state)){
    room.tap('SendKey');return send('start')
  }else if(['discard','approve'].includes(key)&&where==='halo'&&needsDecision(state))return send(key)
  else if(key==='ledger'){ui.detail=null;ui.ledger=true}
  else if(key.startsWith('seat'))ui.detail=Number(key.slice(4))
  else if(key==='visit')return aim(seats[ui.detail].shot)
  else if(key==='cancel'||key==='new'){ui.confirm=key;return code()?render():aim('halo',true)}
  else if(key==='example'){
    if(!code())ui.draft=examples[++example%examples.length]
    else if(state.source==='rehearsal'){
      ui.exercise=(ui.exercise+1)%exercises.length
      ui.draft=exercises[ui.exercise][2]
    }else{ui.draft=requests[++example%requests.length];unsent=true}
  }
  else if(key==='team')ui.full=!ui.full
  else if(key==='cal')ui.mode='cal'
  else if(key==='pixel')ui.pixel=room.pixel()
  else if(key==='mute')ui.audio=room.audio()
  else if(key==='mix')ui.mode='mix'
  else if(key==='tune')room.sound.next()
  else if(key.startsWith('level-'))room.sound.adjust(key.slice(6))
  else if(code()&&key==='quiet')room.helper.toggleQuiet()
  else if(key==='bars'){room.cycle();return aim('screen')}
  else if(busy(state))return
  else if(key==='host'||key==='model'){
    if(!code()&&key==='model'&&ui.patch.backend==='archive')return error('演练不调用模型。')
    msg=''
    ui.index=0;ui.mode=key;ui.connected=false;ui.confirm=null
    room.tap(key==='host'?'KeyHost':'KeyModel')
  }else if(key==='claude'||key==='archive'){
    if(key!==ui.patch.backend)ui.patch={backend:key,model:''}
    ui.mode='main'
  }else if(key.startsWith('choose')){
    ui.patch.model=['',...state.models][Number(key.slice(6))]
    ui.mode='main'
  }else if(key==='prev'||key==='next'){
    ui.index+=key==='next'?1:-1
    return listModels(rack,state,ui)
  }else if(key==='reset')reset()
  else if(key==='configure'){
    room.tap('KeyPatch')
    if(ui.patch.backend===state.config.backend&&ui.patch.model===state.config.model)return aim('desk')
    if(state.open||state.delivery){ui.confirm=key;return code()?render():aim('halo',true)}
    return send(key)
  }
  render()
}
function pick(key){
  if(!state||pending||pages?.visible)return
  clearTimeout(follow)
  if(code()&&key==='compose')return op('compose')
  if(code()&&book.has(key))return pages.show(state,key,where)
  if(code()&&key==='rehearse')return aim('desk')
  if(key==='rehearse'&&where==='forge'&&state.config.backend==='archive'&&!busy(state)){
    inspectBelt=true
    return send('start')
  }
  if(key.startsWith('Key')){
    if(where!=='rack')return aim('rack')
    if(code()&&(busy(state)||ui.confirm||state.replay||['cal','mix'].includes(ui.mode)||key==='KeyPatch'&&ui.mode!=='main'))return
    return op(({KeyHost:'host',KeyModel:'model',KeyPatch:'configure'})[key])
  }
  if(key==='SendKey'){
    if(where!=='desk')return aim('desk')
    desk.querySelector(code()?'[data-op=start]:enabled':'.primary')?.click()
    return
  }
  if(where==='body'&&key==='Mica')return
  const station=stationFor(key)
  if(key==='Mica'||station){
    const task=currentChild(state,key)
    const target=station?.shot||(busy(state)?'halo':'desk')
    if(key==='Mica')room.say(key,busy(state)?'去看中央投影台吧。':'来，在我的桌上写下来。')
    else if(task?.status==='running')room.say(key,code()?task.description.slice(0,30):station.line)
    else if(task?.note)room.say(key,task.note.length>22?task.note.slice(0,21)+'…':task.note)
    if(where!==target)follow=setTimeout(()=>aim(target),1400)
    return
  }
  if(key==='screen'&&where==='screen')return room.cycle()
  const target={room:'room',read:'archive',archive:'archive',edit:'edit',run:'run',screen:'screen',sky:'sky',desk:'desk',rack:'rack',halo:'halo',kite:'kite',rover:'rover',forge:'forge'}[key]
  if(target&&(where!==target||target==='room'))aim(target)
  else if(!target&&where!=='room')aim('room')
}
const signature=opening(!review&&!old&&(OFFLINE?!firstView:firstView==='project'),PACK.assets.Pip)
async function start(){
  room=await createRoom({pack:PACK,onPick:pick,review,onPreference:render,opening:signature,sunrise:!!signature&&firstView==='project'})
  const loading=document.getElementById('load')
  const line=document.getElementById('bootStep')
  async function ready(){
    loading.style.setProperty('--progress',1)
    line.textContent='工坊就绪'
    welcome=await signature?.finish()
  }
  function enter(snapshot){
    room.enter()
    loading.hidden=true
    apply(snapshot,true)
  }
  pages=reader(room.tube,()=>{render()},aim)
  ;({desk,rack,halo,order}=room.glass)
  for(const node of [desk,rack,halo,order]){
    node.addEventListener('click',e=>{
      const button=e.target.closest('button')
      if(room.helper.manual){
        room.helper.prompt(false)
        if(button?.closest('.gate-pair')||button?.dataset.op==='yes')return
      }
      if(button?.isConnected&&!button.disabled)op(button.dataset.op)
    })
    node.addEventListener('input',e=>{
      if(e.target.id==='brief'){ui.draft=e.target.value;unsent=true}
      e.target.closest('fieldset')?.classList.remove('required')
      if(e.target.matches('#halo .other')&&e.target.value.trim()){
        const radio=e.target.closest('fieldset').querySelector('[type=radio]:checked')
        if(radio)radio.checked=false
      }
      if(e.target.matches('#halo [type=radio]'))e.target.closest('fieldset').querySelector('.other').value=''
      if(e.target.id==='filter'){ui.index=0;listModels(rack,state,ui)}
    })
  }
  setInterval(()=>{if(preview&&!document.hidden)lampDisplay(preview,state.design,performance.now()/1000)},100)
  window.addEventListener('keydown',e=>{
    if(e.isComposing||e.repeat||!state||e.target.closest('#lab'))return
    if(pages.visible){
      if(e.key==='Escape'){e.preventDefault();pages.close()}
      return
    }
    if(code()&&where==='room'&&e.key==='Tab'&&!e.shiftKey&&e.target.matches('body,#view')){
      e.preventDefault()
      return room.helper.focus()
    }
    if(e.key==='Escape'){
      if(room.helper.manual)return room.helper.prompt(false)
      if(ui.confirm)return op('no')
      if(ui.mode!=='main'||ui.ledger||ui.detail!=null||msg)return op('main')
      if(where==='rack'&&ui.fromDesk)return aim('desk')
      return aim('room')
    }
    if(where==='desk'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&desk.querySelector('[data-op=start]:enabled')){
      e.preventDefault()
      return op('start')
    }
    if(e.target.matches('textarea,input')){
      if(code()&&e.target.id==='brief'&&e.target.readOnly&&e.key==='Enter'&&!e.altKey&&desk.querySelector('[data-op=start]:enabled')){
        e.preventDefault()
        op('start')
      }
      // Radio and checkbox focus should still allow H. Never swallow text
      // meant for a draft, a custom answer or the model filter.
      if(!e.target.readOnly&&!e.target.matches('[type=radio],[type=checkbox]'))return
    }
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(code()&&(e.code==='KeyH'||e.key==='?')){
      if(where==='escort')aim('halo')
      else clearTimeout(follow)
      room.helper.prompt(!room.helper.manual)
      return
    }
    const name=['kite','room','desk','halo','rack','archive','forge','edit','run','rover'][Number(e.key)]
    if(/^\d$/.test(e.key)&&name)aim(name)
    if(e.code==='KeyC')op('body')
    if(e.code==='KeyV')return aim(where==='sky'?'room':'sky')
    if(!room.helper.manual&&code()){
      if(e.code==='KeyL')room.weather.turn('weather',e.shiftKey?-1:1)
      if(where==='sky'&&e.code==='KeyA')room.weather.turn('auto')
      if(where==='sky'&&e.code==='KeyZ')room.weather.turn('fold')
    }
    if(e.code==='KeyW')room.wave()
    if(e.code==='KeyB')room.gesture()
    if(e.code==='KeyJ'){
      if(where!=='room'&&!busy(state))aim('room')
      room.visit()
    }
    if(e.code==='BracketLeft')aim('port')
    if(e.code==='BracketRight')aim('starboard')
    if(e.code==='KeyG')room.step()
    if(e.code==='KeyF'&&!busy(state)&&room.available)aim('duo')
    if(e.code==='KeyT')room.cycle()
    if(e.code==='KeyP'){ui.pixel=room.pixel();render()}
    if(e.code==='KeyM'){ui.audio=room.audio(true);render()}
  })
  if(OFFLINE){
    local=old?rehearsal(next=>apply(next)):workshop({push:next=>{if(!review?.playback)apply(next)},clock:review?.clock,now:review?.now})
    await ready()
    enter(local.snapshot())
    review?.connect({room,aim,op,apply,ui,exercises,snapshot:()=>local.snapshot(),dispatch:body=>local.dispatch(body)})
  }
  else{
    const stream=new EventSource('/events')
    let first,starting
    line.textContent='同步工作室'
    function receive(e,restore=false){
      const next=JSON.parse(e.data)
      if(state)return apply(next,restore)
      first=next
      if(next.status!=='idle'||next.delivery||next.mounting)signature?.skip()
      if(!starting)starting=ready().then(()=>{
        starting=null
        if(first)enter(first)
      })
    }
    stream.addEventListener('restore',e=>receive(e,true))
    stream.onmessage=e=>receive(e)
    stream.onerror=()=>{
      if(!state){
        first=null
        signature?.skip()
        loading.hidden=false
        line.textContent=stream.readyState===EventSource.CLOSED?'未接通 · 请重新启动工坊':'线路中断 · 正在重连'
        return
      }
      unlockRequest();disconnected=true;room.helper.lost(true);render()
    }
    return
  }
}
start().catch(e=>{signature?.skip();console.error(e);document.getElementById('bootStep').textContent='场景初始化失败 · '+e.message})
