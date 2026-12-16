import * as T from 'three'
import {labels,stations,colours} from './game.js'
import {crewIds} from './crew.js'
import {contact} from './transport.js'
const feeding=s=>s.phase==='write'&&(s.stalled||s.elapsed>=contact.drop&&s.elapsed<contact.lift-.099)
const needsPower=s=>s.phase==='blocked'&&s.elapsed>=1.95||feeding(s)&&!s.motor

const by=id=>document.getElementById(id)
const titles={
  Mica:'米卡 · 主理人',Relay:'巡线型 · 绘图师',Wisp:'夜频 · 资料员',Skiff:'梭蟹 · 试机员',
  pip:'Pip · 翻个身',rook:'铆钉 · 打个招呼',lamp:'开关台灯',cookie:'蘸块饼干',arm:'机械臂',belt:'传送带',
  screen:'切换监视器',edit:'绘图桌',run:'试机台',read:'读带机',wheel:'按住手轮加压',lever:'操作手柄',next:'一起开工',
  enter:'写入样片',table:'潜入光场',whale:'听鲸歌',sky:'窗外的雾港',inside:'返回工作室',dye0:'潮青',dye1:'日珀',dye2:'霞红'
}

export function hotspots(stage,plant,actors,panels,swell,lattice){
  const roots=new Map()
  function pick(id,...nodes){
    for(let n of nodes){
      if(typeof n==='string')n=stage.obj(n)
      if(!n)throw Error('Missing hotspot '+id)
      roots.set(n,id)
    }
  }
  actors.roots.forEach((root,i)=>pick(crewIds[i],root))
  pick('pip',stage.pip)
  pick('read','SpoolBase','Spool0','Spool1','LibraryDrawer')
  pick('edit','InkDesk',panels.sketch,panels.tablet)
  pick('enter',panels.enter)
  panels.keys.forEach((n,i)=>pick('dye'+i,n))
  pick('run','Compute','Needle','EngineBay','Rotor',panels.render)
  pick('wheel','Handwheel')
  pick('lever','Lever','Socket')
  pick('next','ProjectKey')
  pick('table','LightField','IndexRing',lattice.geo)
  pick('whale',swell.local)
  pick('sky','Port glass')
  const targets=[...roots.keys(),...plant.targets]
  const ray=new T.Raycaster(),pointer=new T.Vector2(),hits=[]
  function name(obj){
    if(plant.identify(obj))return plant.identify(obj)
    for(let p=obj;p;p=p.parent)if(roots.has(p))return roots.get(p)
  }
  function test(x,y){
    pointer.set(x/innerWidth*2-1,1-y/innerHeight*2)
    ray.setFromCamera(pointer,stage.camera)
    hits.length=0
    ray.intersectObjects(targets,true,hits)
    for(const {object} of hits){
      if(object.isSprite&&!roots.has(object))continue
      let visible=true
      for(let p=object;p;p=p.parent)if(!p.visible){visible=false;break}
      if(!visible)continue
      const k=name(object)
      if(k)return k
    }
    return ''
  }
  return {test,targets,roots}
}

function line(s){
  const e=s.elapsed
  switch(s.phase){
    case 'brief':return ['米卡','夜频查旧样，巡线画新稿。']
    case 'parallel':return e<3.41?['夜频','我找底片，你先起稿。']:['夜频','找到了。Pip，给绘图桌。']
    case 'edit':return ['巡线型','这条鲸，用什么颜色？']
    case 'blocked':return ['巡线型','制版机停了，稿子先留在这儿。']
    case 'recover':return ['Pip','传送带动了，我来取稿。']
    case 'write':return !s.motor?['Pip','样片还在传送带上。']:e<2.663?['巡线型','第一版，写进样片。']:e<7.59?['Pip','样片上带，过制版机。']:['梭蟹','收到，检查投影范围。']
    case 'proof':return s.verdict===0?['梭蟹','比对边界……']:s.verdict<0?['梭蟹','尾巴出框了。退回去改一下。']:['梭蟹','第二版通过。米卡，交给你。']
    case 'revise':return e<3.32?['Pip','样片退回绘图桌。']:['巡线型','我收一下尾鳍，别的保留。']
    case 'return':return ['巡线型','第二版写好了。再试一次。']
    case 'collect':return ['米卡','收到，我来核对。']
    case 'review':return ['米卡','第二版通过了。投到港城吗？']
    case 'show':return s.q<3.35?['米卡','准备。看窗外。']:null
    default:return null
  }
}
function options(s){
  if(needsPower(s))return ['重启传送带',null,null,'belt']
  if(s.phase==='review')return ['确认试映','保留样片','keep']
  if(s.phase==='edit')return ['写入样片']
  if(s.phase!=='idle')return []
  const open=s.kept?'查看样片':s.takes?'再来一次':'一起开工'
  switch(s.shot){
    case 'archive':return ['读取底片','开工','next','read']
    case 'edit':return [open,'看光鲸','tohome']
    case 'cafe':return ['切换屏幕','蘸饼干','cookie','screen']
    case 'screen':return [['显示彩条','预览作品','回到待机'][s.screen],'去休息角','cafe','screen']
    case 'cookie':return [s.taste===2?'收好饼干':'蘸块饼干','开关台灯','lamp','cookie']
    case 'print':return [s.motor?'暂停传送带':'启动传送带',s.armRun?'停机械臂':'开机械臂','arm','belt']
    case 'run':return ['单机试跑','按住加压','pump','test']
    case 'sky':return ['返回工作室',null,null,'tohome']
    case 'inside':return ['离开光场','听鲸歌','whale','inside']
    default:return [open,s.kept?'重新制作':'潜入光场',s.kept?'again':'inside']
  }
}

export function controls(s,game,frame,canvas,hot,sound){
  const hud=by('hud'),tip=by('tip'),guide=by('instructions'),next=by('next'),extra=by('extra')
  let pending=null,press=null,pumped=false,lastFind=-1,help=false,lastPaint=''
  const write=(node,value)=>{if(node.textContent!==value)node.textContent=value}
  const keys=['dye0','dye1','dye2'].map(by)
  function paint(){
    hud.hidden=!s.hud
    if(hud.hidden)return
    const standby=s.phase==='idle',home=s.shot==='home',inside=s.shot==='inside'
    if(hud.dataset.phase!==s.phase)hud.dataset.phase=s.phase
    const showHint=standby&&home&&!s.explored&&s.t<8.24
    by('hint').hidden=!showHint
    const msg=by('message')
    msg.hidden=!s.paused&&s.t>s.until
    if(!msg.hidden)write(msg,s.paused?'已暂停　·　空格继续':s.note)
    const words=line(s)
    const [main,side]=options(s)
    const title=[s.shot,s.phase,s.muted,s.paused,s.pixel,s.tint,s.screen,frame.wideView,words?.[1],main,side,s.unlocked].join('/')
    if(lastPaint===title)return
    lastPaint=title
    by('wide').hidden=inside
    hud.querySelector('.brand').style.visibility=standby&&(home||s.shot==='room')?'visible':'hidden'
    write(by('wide').querySelector('span'),standby?s.shot==='room'?'回到圆桌':'工作室全景':frame.wideView?'跟随动作':'看全景')
    by('back').hidden=standby&&(home||inside||s.shot==='room')||!standby&&s.phase==='review'
    write(by('back').querySelector('span'),standby?'回圆桌':'结束排演')
    by('locations').hidden=!standby||home||inside
    write(by('place'),labels[s.shot]||'工作室')
    by('speech').hidden=!words
    by('speech').classList.toggle('center',!main)
    if(words){write(by('speaker'),words[0]);write(by('text'),words[1])}
    by('dyes').hidden=!(s.phase==='edit'||standby&&s.shot==='edit')
    keys.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===s.tint)))
    extra.hidden=!side
    if(side)write(extra,side)
    next.hidden=!main
    if(main)write(next.querySelector('span'),main)
    by('waves').setAttribute('d',s.muted?'M15 8l5 6m-5 0 5-6':'M14 8q3 3 0 6M17 5q6 6 0 12')
    by('bars').setAttribute('d',s.paused?'M5 4l13 7-13 7z':'M5 4h4v14H5zM13 4h4v14h-4z')
    by('pause').setAttribute('aria-pressed',String(s.paused))
    by('sound').setAttribute('aria-pressed',String(!s.muted))
    by('sound').title=s.muted?'M · 打开声音':'M · 静音'
    write(by('pixel').querySelector('span'),s.pixel===1?'原画':s.pixel+'×')
  }
  function unlock(){
    s.unlocked=true
    if(!s.muted)sound.unlock()
  }
  function showGuide(value){
    help=value
    guide.hidden=!value
    by('guide').setAttribute('aria-expanded',String(value))
    if(value)s.hud=true
    paint()
  }
  function reset(){
    s.hover='';pending=null
    tip.hidden=true;canvas.classList.remove('hit')
  }
  function available(k){
    if(s.paused)return ''
    if(s.shot==='inside')return k?'inside':''
    if(s.phase==='idle')return k==='enter'?'edit':k
    if(k==='belt'&&(feeding(s)||needsPower(s)))return k
    if(k==='screen'||k==='rook')return k
    if(k==='pip'&&s.phase==='review')return k
    if(crewIds.includes(k)&&s.phase!=='proof'&&s.phase!=='show')return k
    if(s.phase==='edit'&&(k.startsWith('dye')||k==='edit'||k==='enter'))return k
    if(s.phase==='review'&&['next','lever'].includes(k))return 'next'
    return ''
  }
  function hover(){
    if(!pending||press||!frame.settled||help||s.t-lastFind<.056)return
    const {x,y}=pending
    pending=null;lastFind=s.t
    const k=available(hot.test(x,y))
    s.hover=k
    tip.hidden=!k
    canvas.classList.toggle('hit',!!k)
    if(!k)return
    const title=k==='belt'?s.motor?'暂停传送带':'启动传送带':k==='next'&&s.phase==='review'?'确认试映':k==='lever'?'一起开工':titles[k]
    write(tip,title||'')
    tip.style.left=Math.max(8,Math.min(x+15,innerWidth-tip.offsetWidth-9))+'px'
    tip.style.top=Math.max(8,Math.min(y+19,innerHeight-57))+'px'
  }
  function choose(action,arg){
    reset()
    if(action==='guide'){showGuide(!help);return}
    if(help)showGuide(false)
    s.explored=true
    if(action==='pixel'){s.pixel=s.pixel===3?1:s.pixel+1;frame.resize();s.redraw=true}
    else if(action==='pause'){s.paused=!s.paused;sound.pause(s.paused||document.hidden)}
    else if(action==='sound'){
      s.muted=!s.muted
      sound.mute(s.muted)
      if(!s.muted){unlock();sound.event('switch')}
      game.notice(s.muted?'静音':'声音已开启',1.25)
    }
    else if(action==='hide')s.hud=!s.hud
    else if(action==='cancel'){
      if(s.paused){s.paused=false;sound.pause(document.hidden)}
      else game.act('cancel')
    }
    else if(!s.paused){
      if(action==='wide'){
        if(s.phase==='idle')game.act('view',s.shot==='room'?'home':'room')
        else frame.wide()
      }else if(action==='prev'||action==='after'){
        const i=Math.max(0,stations.indexOf(s.shot))
        game.act('view',stations[(i+(action==='prev'?stations.length-1:1))%stations.length])
      }else if(action==='tohome')game.act('view','home')
      else if(action==='cafe')game.act('view','cafe')
      else if(action==='primary'||action==='secondary'){
        const a=options(s)
        if(a[action==='primary'?0:1])choose(action==='primary'?(a[3]||'next'):a[2])
      }else if(action==='pump')pumped=game.act('pump')
      else if(action?.startsWith('dye'))game.act('dye',Number(action.at(-1)))
      else if(!game.act(action,arg)&&action==='test')game.notice('试机正在进行',1.49)
    }
    paint()
  }
  function activate(k){
    const focus={lamp:'cafe',cookie:'cookie',arm:'print',belt:'print',screen:'screen',run:'run',edit:'edit',sky:'sky'}
    if(s.phase==='idle'&&k in focus&&s.shot!==focus[k]){
      choose('view',focus[k])
      return
    }
    if(k==='table')choose('inside')
    else if(k==='lever'||k==='enter')choose('next')
    else if(k==='edit')choose('dye',(s.tint+1)%3)
    else if(k==='run')choose('test')
    else if(k==='sky')choose('tohome')
    else if(k==='wheel')choose('test')
    else if(k)choose(k)
  }
  function release(){
    if(pumped||s.hold){game.act('release');pumped=false}
    paint()
  }
  const commands={pixel:'pixel',sound:'sound',pause:'pause',guide:'guide',wide:'wide',prev:'prev',after:'after',back:'cancel',next:'primary',extra:'secondary',dye0:'dye0',dye1:'dye1',dye2:'dye2'}
  for(const [id,k] of Object.entries(commands)){
    by(id).addEventListener('click',ev=>{
      ev.currentTarget.blur()
      if(id==='extra'&&options(s)[2]==='pump'){
        if(ev.detail===0)choose('test')
        return
      }
      choose(k)
    })
  }
  extra.addEventListener('pointerdown',ev=>{
    if(options(s)[2]==='pump'){
      extra.setPointerCapture(ev.pointerId)
      choose('pump')
    }
  })
  document.addEventListener('pointerdown',unlock,true)
  canvas.addEventListener('pointerdown',ev=>{
    if(help){showGuide(false);return}
    reset()
    if(ev.button!==0||s.paused)return
    const x=ev.clientX,y=ev.clientY
    const k=available(hot.test(x,y))
    press={k,x,y,phase:s.phase,id:ev.pointerId,moved:false}
    if(k==='wheel'){
      ev.stopImmediatePropagation()
      canvas.setPointerCapture(ev.pointerId)
      choose('pump')
    }
  },true)
  canvas.addEventListener('pointermove',ev=>{
    const x=ev.clientX,y=ev.clientY
    if(press){
      if(Math.hypot(x-press.x,y-press.y)>5){press.moved=true;s.explored=true;reset()}
    }else if(ev.pointerType!=='touch')pending={x,y}
  })
  canvas.addEventListener('pointerleave',reset)
  window.addEventListener('pointerup',ev=>{
    const clicked=press&&ev.pointerId===press.id?press:null
    press=null
    if(!pumped&&clicked&&!clicked.moved&&clicked.phase===s.phase)activate(clicked.k)
    release()
  })
  window.addEventListener('pointercancel',()=>{press=null;release();reset()})
  window.addEventListener('blur',()=>{press=null;release();reset()})
  canvas.addEventListener('dblclick',()=>{if(!s.paused)frame.aim(s.shot,.67)})
  canvas.addEventListener('wheel',reset,{passive:true})
  const map={Space:'pause',Tab:'wide',Escape:'cancel',KeyE:'primary',KeyP:'pixel',KeyM:'sound',KeyH:'hide',KeyX:'inside',
    KeyT:'screen',KeyL:'lamp',KeyA:'arm',KeyO:'cookie',KeyW:'watch',KeyB:'belt',KeyC:'after',ArrowRight:'after',ArrowLeft:'prev',
    KeyR:'cancel',Slash:'guide',KeyQ:'secondary'}
  window.addEventListener('keydown',ev=>{
    if(ev.altKey||ev.ctrlKey||ev.metaKey)return
    let cmd=map[ev.code],arg
    if(guide.hidden===false&&ev.code==='Escape'){showGuide(false);return}
    if(ev.code==='KeyV'){cmd='view';arg=s.shot==='sky'?'home':'sky'}
    if(/^Digit[1-8]$/.test(ev.code)){
      const i=Number(ev.code.slice(5))-1
      if(s.phase==='edit'||s.shot==='edit'&&s.phase==='idle'&&i<3){
        if(i>2)return
        cmd='dye'+i
      }else{cmd='view';arg=stations[i]}
    }
    if(!cmd)return
    ev.preventDefault()
    if(!ev.repeat){unlock();choose(cmd,arg)}
  })
  window.addEventListener('keyup',ev=>{if(ev.code==='KeyQ')release()})
  document.addEventListener('visibilitychange',()=>sound.pause(s.paused||document.hidden))
  return {choose,paint,hover,reset,release}
}
