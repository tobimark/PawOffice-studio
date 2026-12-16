import {createRoom} from './room.js'
import {bodyView,deskView,rackView,haloView,listModels} from './displays.js'
import {active,busy,needsDecision,seats,stationFor} from './roles.js'
import {lampDisplay} from './programme.js'
import {rehearsal} from './team.mjs'

const examples=['雾港七号台。设计两帧潮青色脉动心形灯，中心明暗交替。','金色的末班车穿过雾港，车灯一盏接一盏点亮。','让玫瑰红的星星在夜空中闪动。']
const ui={draft:examples[0],full:true,mode:'main',ledger:false,detail:null,audio:1,pixel:2,index:0}
let state,where='room',room,desk,rack,halo,local,msg='',disconnected=false,pending=false,preview,example=0,follow
let firstView=location.hash.slice(1)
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
  ui.shell=room.body.index
  desk.innerHTML=where==='body'?bodyView(ui):deskView(state,ui,where==='desk')
  rack.innerHTML=rackView(state,ui,where==='rack')
  halo.innerHTML=haloView(state,ui,where==='halo')
  if(rack.querySelector('.choices'))listModels(rack,state,ui)
  preview=halo.querySelector('canvas')?.getContext('2d')
  if(preview)lampDisplay(preview,state.design,performance.now()/1000)
  for(const node of [desk,rack,halo]){
    if(disconnected||msg){
      const area=node.querySelector('.content')
      if(area){
        area.textContent=disconnected?'连接中断，正在重连…':msg
        const actions=node.querySelector('.controls')
        actions.innerHTML='<button data-op="main">返回</button>'
      }
    }
    if(disconnected||pending)for(const btn of node.querySelectorAll('button'))btn.disabled=true
  }
  Object.assign(document.body.dataset,{shot:where,status:state.status,path:state.config.backend,seq:state.seq,shell:ui.shell})
}
function aim(name,keep=false){
  if(!state)return
  clearTimeout(follow)
  if(!keep)reset()
  if(where==='body'&&name!=='body')room.body.inspect(ui.inspect=false)
  const speed=where==='room'||name==='room'?1.21:1.04
  if(where!==name)room.aim(name,speed)
  else if(name==='room')room.aim(name,.7)
  where=name
  render()
}
function apply(next,restore=false){
  if(!restore&&state&&next.seq<=state.seq)return
  const old=state
  state=next
  disconnected=false
  const change=old?.status!==next.status
  if(restore||!old||next.id!==old.id||next.status==='idle'||change&&!(active(old)&&active(next)))reset()
  if(!restore&&state.status==='idle'&&where==='rack')ui.connected=true
  if(!restore&&next.status==='approved'&&next.id!==trialId)ui.draft=''
  room.update(state,restore)
  if(firstView){
    const start=firstView
    firstView=''
    if(!busy(state)){
      if(start==='visits')room.visit()
      if(start==='line')return aim('forge')
      if(start==='octo')return aim('kite')
      if(start==='morph')return aim('rover')
    }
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
async function send(action){
  if(pending||disconnected)return
  const body={action,seq:state.seq}
  if(action==='start'){
    const demo=inspectBelt&&state.config.backend==='archive'
    body.full=demo||ui.full
    body.brief=demo?examples[1]:ui.draft.replace(/\s+/g,' ').trim()
    if(body.brief.length<2)return error('请先写下委托。')
  }else if(action==='configure')Object.assign(body,ui.patch)
  else if(action!=='new')body.id=state.id
  if(OFFLINE){
    try{if(!local.dispatch(body))error('状态发生变化，请重新确认。')}
    catch{error('请检查委托内容。')}
    return
  }
  pending=true
  render()
  let reason
  try{
    const reply=await fetch('/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    if(!reply.ok)reason=reply.status===409?'状态已经变化，请重新核对。':'操作未完成，请检查输入与线路。'
  }catch{reason='没有收到回应，请检查本机连接。'}
  pending=false
  if(reason)return error(reason)
  render()
}
function op(key){
  if(!key||!state||pending||disconnected||!room.settled)return
  clearTimeout(follow)
  if(key==='back')return aim('room')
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
  }else if(key==='no')return aim(ui.confirm==='configure'?'rack':ui.confirm==='new'?'desk':'halo')
  else if(key==='yes'&&ui.confirm){
    const c=ui.confirm
    ui.confirm=null
    if(c==='configure'||c==='new'){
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
  else if(key==='cancel'||key==='new'){ui.confirm=key;return aim('halo',true)}
  else if(key==='example')ui.draft=examples[++example%examples.length]
  else if(key==='team')ui.full=!ui.full
  else if(key==='cal')ui.mode='cal'
  else if(key==='pixel')ui.pixel=room.pixel()
  else if(key==='mute')ui.audio=room.audio()
  else if(key==='bars'){room.cycle();return aim('screen')}
  else if(busy(state))return
  else if(key==='host'||key==='model'){
    if(key==='model'&&ui.patch.backend==='archive')return error('演练不调用模型。')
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
    if(state.open){ui.confirm=key;return aim('halo',true)}
    return send(key)
  }
  render()
}
function pick(key){
  if(!state||pending)return
  clearTimeout(follow)
  if(key==='rehearse'&&where==='forge'&&state.config.backend==='archive'&&!busy(state)){
    inspectBelt=true
    return send('start')
  }
  if(key.startsWith('Key')){
    if(where!=='rack')return aim('rack')
    return op(({KeyHost:'host',KeyModel:'model',KeyPatch:'configure'})[key])
  }
  if(key==='SendKey'){
    if(where!=='desk')return aim('desk')
    desk.querySelector('.primary')?.click()
    return
  }
  if(where==='body'&&key==='Mica')return
  const station=stationFor(key)
  if(key==='Mica'||station){
    const task=state.children.find(c=>c.role===key)
    const target=station?.shot||(busy(state)?'halo':'desk')
    if(key==='Mica')room.say(key,busy(state)?'去看中央投影台吧。':'来，在我的桌上写下来。')
    else if(task?.status==='running')room.say(key,station.line)
    else if(task?.note)room.say(key,task.note.length>22?task.note.slice(0,21)+'…':task.note)
    if(where!==target)follow=setTimeout(()=>aim(target),1400)
    return
  }
  if(key==='screen'&&where==='screen')return room.cycle()
  const target={read:'archive',edit:'edit',run:'run',screen:'screen',sky:'sky',desk:'desk',rack:'rack',halo:'halo',kite:'kite',rover:'rover',forge:'forge'}[key]
  if(target&&where!==target)aim(target)
  else if(!target&&where!=='room')aim('room')
}
async function start(){
  room=await createRoom({pack:PACK,onPick:pick})
  ;({desk,rack,halo}=room.glass)
  for(const node of [desk,rack,halo]){
    node.addEventListener('click',e=>op(e.target.closest('button')?.dataset.op))
    node.addEventListener('input',e=>{
      if(e.target.id==='brief')ui.draft=e.target.value
      if(e.target.id==='filter'){ui.index=0;listModels(rack,state,ui)}
    })
  }
  setInterval(()=>{if(preview&&!document.hidden)lampDisplay(preview,state.design,performance.now()/1000)},100)
  window.addEventListener('keydown',e=>{
    if(e.isComposing||e.repeat||!state)return
    if(e.key==='Escape'){
      if(ui.confirm)return op('no')
      if(ui.mode!=='main'||ui.ledger||ui.detail!=null||msg)return op('main')
      return aim('room')
    }
    if(e.target.matches('textarea,input')){
      if(e.target.id==='brief'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey))op('start')
      return
    }
    if(e.ctrlKey||e.metaKey||e.altKey)return
    const name=['kite','room','desk','halo','rack','archive','forge','edit','run','rover'][Number(e.key)]
    if(/^\d$/.test(e.key)&&name)aim(name)
    if(e.code==='KeyC')op('body')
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
  if(OFFLINE){local=rehearsal(next=>apply(next));apply(local.snapshot(),true)}
  else{
    const stream=new EventSource('/events')
    stream.addEventListener('restore',e=>apply(JSON.parse(e.data),true))
    stream.onmessage=e=>apply(JSON.parse(e.data))
    stream.onerror=()=>{disconnected=true;render()}
  }
  document.getElementById('load').hidden=true
}
start().catch(e=>{console.error(e);document.getElementById('bootStep').textContent='场景初始化失败 · '+e.message})
