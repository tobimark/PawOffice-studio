import {Vector3} from 'three'
import {active,needsDecision,stationFor,seats} from './roles.js'
import {guidance,pointAt,cueFor,workLink} from './directions.js'
export {guidance} from './directions.js'

const logo='<svg viewBox="0 0 32 32"><rect x="1" y="1" width="30" height="30" rx="6" fill="#15242a"/><path fill="currentColor" d="M5 10h4v6H5zm6-5h4v7h-4zm6 0h4v7h-4zm6 5h4v6h-4zm-10 9v-4h6v4h4v7H9v-7z"/></svg>'
const lenses=new Set(['record','tests','results','sample','diff','question'])
const allowed=new Set(['room','desk','compose','halo','rack','screen','forge','archive','edit','rover','run','kite','sky',...lenses])
const navTarget={compose:'desk'}
// A quiet signal for people doing other work in the browser. Update from
// snapshots, even when a background tab is not receiving animation frames.
// Model text, prompts, host names and paths never enter the title or icon.
const tabLabels={permission:'等你确认发送',question:'等你答复',approval:'等你核对写入',
  complete:'查收结果',failed:'本轮未完成',cancelled:'已停止',stopping:'正在停止'}
function tabSignal(){
  const icon=document.createElement('link'),title=document.title
  icon.rel='icon'
  icon.type='image/svg+xml'
  let tone
  return (job,source,lost)=>{
    const status=job.replay?'':lost?'连接中断':job.gate?.kind==='Preview'?'等你确认预览':
      job.delivery?.lesson&&job.status==='permission'?'等你核对修复':job.gate?.kind==='Check'?'等你确认试机':
      job.gate?.kind==='Apply'?'等你核对交付':tabLabels[job.status]||(active(job)?'米卡工作中':'')
    const label=[status,source,title].filter(Boolean).join(' · ')
    if(document.title!==label)document.title=label
    const next=job.replay?'#aabccd':lost||job.status==='failed'?'#ff8b67':needsDecision(job)?'#ffc267':'#7ff6db'
    if(tone===next)return
    tone=next
    icon.href='data:image/svg+xml,'+encodeURIComponent(logo
      .replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')
      .replace('currentColor',tone))
    if(!icon.isConnected)document.head.append(icon)
  }
}
export function guide(stage,pip,{navigate,sound,voice,onPreference}){
  const tab=tabSignal()
  const box=document.createElement('aside')
  const keys=document.createElement('nav')
  keys.id='pip-keys'
  keys.setAttribute('aria-label','工作室导航')
  keys.innerHTML='<button data-go="home" aria-keyshortcuts="Escape">全景 <kbd>Esc</kbd></button>'+
    '<button data-go="pip" aria-keyshortcuts="H">问皮普 <kbd>H</kbd></button>'+
    '<button data-go="work" hidden><span></span></button>'
  const work=keys.lastElementChild
  const label=work.firstElementChild
  keys.addEventListener('click',e=>{
    const go=e.target.closest('button')?.dataset.go
    if(go==='home')navigate('room')
    if(go==='work'&&!lost&&job&&place!==workRoute)navigate(workRoute)
    if(go==='pip'){
      prompt(!manual)
      if(manual&&e.detail===0)footer.querySelector('button')?.focus()
    }
  })
  document.body.append(keys)
  // The field book is opened by the player. It never doubles as a toast.
  box.id='pip-guide'
  box.hidden=true
  box.setAttribute('aria-label','皮普的随身手册')
  box.innerHTML='<header><b></b><button aria-label="合上手册" data-guide="hide">×</button></header>'+
    '<p role="status"></p><footer></footer><small></small>'
  document.body.append(box)
  const tip=document.createElement('div')
  tip.id='pip-tip'
  tip.hidden=true
  tip.innerHTML='<span></span>'
  document.body.append(tip)
  const copy=box.querySelector('p'),footer=box.querySelector('footer'),tag=box.querySelector('small')
  const heading=box.querySelector('b')
  const close=box.querySelector('[data-guide=hide]')
  // Keep the keyboard in the open book. A previously focused signature
  // on the glass must never receive Enter or Space through the guide.
  box.addEventListener('keydown',e=>{
    if(e.key!=='Tab')return
    const last=footer.lastElementChild||close
    if(e.shiftKey?e.target===close:e.target===last){
      e.preventDefault()
      ;(e.shiftKey?last:close).focus()
    }
  })
  let job,lost=false,manual=false,more=false,hidden=false,last='',era=0,clock=0
  let card,route,place='room',once=true,quietMode=false,approach,showAt=0
  let mode='',confirm='',menuTarget='home',workRoute='',spoken='',focus
  let lastEvent=0,slow=false,nudged=false,failedUntil=0,spotlight,visited=false,arrived
  const stationary=()=>place==='room'&&!document.body.classList.contains('reading')
  try{quietMode=localStorage.getItem('paw.guide')==='quiet'}catch{}
  const position=new Vector3()
  function refresh(){
    if(job?.kind!=='code')return
    const next=guidance(job,{lost,manual,more,place,slow,mode,confirm})
    const source=job.replay?'回放 · '+job.replay:job.source==='lesson'?'本机教学':job.source==='controller'?'控制器测试':job.source==='rehearsal'?'本地演练':job.source==='fixture'?'模型桩':'Claude Code'
    tab(job,source,lost)
    const [target,text]=workLink(job,place)
    workRoute=target
    label.textContent=lost?'连接中断 · 重连中':text
    work.disabled=lost
    work.dataset.tone=lost||next.kind==='error'?'fault':needsDecision(job)?'ask':job.status==='complete'?'mail':''
    const key=[next.kind,next.text,source,manual,more,quietMode,...next.actions.flat()].join('/')
    card=next
    if(key===last)return
    last=key
    box.dataset.kind=next.kind
    copy.textContent=next.text
    tag.textContent=source+'　/　H 收起'
    heading.textContent=({hello:'工坊手册',ask:'核对须知',help:'设备索引',crew:'工位名册',error:'故障记录',lost:'线路状态',
      delivery:'本轮回执',notice:'试机记录',work:'协作进度',trouble:'工位记录',slow:'协作进度',wait:'停止中',rest:'委托记录'})[next.kind]||
      ({desk:'米卡的书桌',halo:'中央投影台',rack:'右墙机架',screen:'左墙接收机',body:'机体架'})[place]||
      seats.find(s=>s.shot===place)?.job||'工坊手册'
    const hadFocus=footer.contains(document.activeElement)&&document.activeElement.matches(':focus-visible')
    footer.replaceChildren()
    const actions=next.kind==='help'?[...next.actions,['quiet',quietMode?'恢复常规提示':'只提醒要事']]:next.actions
    for(const [key,text] of actions){
      const b=document.createElement('button')
      b.type='button';b.dataset.guide=key;b.textContent=text
      footer.append(b)
    }
    if(hadFocus&&manual)footer.querySelector('button')?.focus({preventScroll:true})
  }
  function update(next,restore=false){
    const was=job
    job=next
    if(next.kind!=='code'){card=null;box.hidden=true;return}
    const decision=needsDecision(job)
    lastEvent=clock
    slow=false
    if(was?.id!==next.id||was?.turn!==next.turn){
      visited=nudged=false
      failedUntil=0;spotlight=null;arrived=null
    }
    if(active(next)&&!restore){
      // One silent handoff, even during a burst. Only an observed task
      // qualifies. Incidental tool traffic never turns a seat into a worker.
      const child=next.children.find(c=>c.role&&c.status==='running'&&!was?.children.some(o=>o.id===c.id&&o.status==='running'))
      if(child&&!visited&&stationary()&&!manual&&!route&&!quietMode&&stationFor(child.role)){
        visited=true;spotlight={target:stationFor(child.role).shot,id:child.id,until:clock+4.8}
      }
      if(spotlight&&!next.children.some(c=>c.id===spotlight.id&&c.status==='running'))spotlight=null
      if(next.children.some(c=>c.status==='failed'&&!was?.children.some(o=>o.id===c.id&&o.status==='failed')))failedUntil=clock+5
    }
    const shift=!was||was.id!==next.id||was?.gate?.id!==next.gate?.id||
      (was?.status!==next.status&&!(active(was??{})&&active(next)))
    if(shift){
      if(decision||!active(next)){manual=more=false;route=null;spotlight=arrived=null}
      if(next.status!=='idle'||was)once=false
      era++
      spoken='';hidden=false
      showAt=clock+(decision?.31:next.status==='idle'?1.1:1.04)
      if(!was)approach=decision
    }
    refresh()
  }
  function prompt(force=true){
    if(!card)return false
    manual=force;hidden=!force;more=false
    if(!force)box.hidden=true
    route=arrived=spotlight=null
    if(force){
      once=false
      menuTarget=pip.flight.target
      sound.event('guide');voice.hush();box.hidden=false
      close.focus({preventScroll:true})
      showAt=clock
    }
    refresh()
    return true
  }
  function toggleQuiet(){
    quietMode=!quietMode
    try{localStorage.setItem('paw.guide',quietMode?'quiet':'normal')}catch{}
    refresh()
    return quietMode
  }
  function onAction(key){
    if(key==='hide'){prompt(false);return}
    if(key==='more'||key==='crew'||key==='quiet'){
      if(key==='quiet'?card?.kind!=='help':!card?.actions.some(a=>a[0]===key))return
      if(!more)menuTarget=pip.flight.target
      if(key==='quiet'){toggleQuiet();onPreference?.()}
      arrived=route=spotlight=null
      manual=true;hidden=false;more=key==='crew'?'crew':true
      showAt=clock
      refresh()
      return
    }
    if(!allowed.has(key)||!card?.actions.some(a=>a[0]===key))return
    manual=more=once=false
    hidden=true
    box.hidden=true
    sound.event('guide')
    // Expose an escort, never an approval. A fresh gate supersedes the
    // pending journey. Any deliberate camera input cancels this automatic leg.
    if(needsDecision(job)||key==='room'||key==='sky'||lenses.has(key)||place===(navTarget[key]||key)||lost){
      arrived=spotlight=null
      navigate(key);refresh();return
    }
    navigate('room')
    route={key,target:navTarget[key]||key,era,until:clock+2.55,earliest:clock+.77}
    refresh()
  }
  box.addEventListener('click',e=>onAction(e.target.closest('button')?.dataset.guide))
  function view(name){
    route=null
    place=name
    focus=null;tip.hidden=true
    box.hidden=true
    keys.dataset.place=name
    if(manual)manual=more=false
    if(name!=='room'){once=false;spotlight=null}
    if(arrived&&arrived.target!==name)arrived=null
    if(needsDecision(job??{}))hidden=false
    refresh()
  }
  function hover(key,x,y){
    if(!key||!card){tip.hidden=true;focus=null;return}
    if(focus?.key===key){focus.x=x;focus.y=y}
    else {tip.hidden=true;focus={key,x,y,at:clock}}
  }
  function point(ready){
    if(!focus||!ready||!box.hidden||lost||!stationary()||clock-focus.at<.34||clock-focus.at>4.5){
      tip.hidden=true;return
    }
    const words=pointAt(job,focus.key)
    if(!words){tip.hidden=true;return}
    if(tip.lastElementChild.textContent!==words)tip.lastElementChild.textContent=words
    tip.hidden=false
    const x=clamp(focus.x+17,10,innerWidth-tip.offsetWidth-12)
    const y=clamp(focus.y+23,10,innerHeight-tip.offsetHeight-16)
    tip.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)'
  }
  function tick(s,ready,home){
    clock=s.t
    if(!card)return
    const decision=needsDecision(job)
    if(active(job)&&!job.replay&&!nudged&&clock-lastEvent>20&&stationary()&&!manual&&!route&&!quietMode){
      nudged=slow=true;refresh()
    }
    if(once&&clock>=showAt+6.6)once=false
    if(spotlight&&clock>spotlight.until)spotlight=null
    if(arrived&&clock>arrived.until)arrived=null
    const urgent=decision||lost
    const end=job.status==='complete'||job.status==='failed'
    const remind=job.status==='idle'?once:active(job)?stationary()&&
      (card.kind==='slow'&&clock-lastEvent<27||card.kind==='trouble'&&clock<failedUntil):end&&clock-showAt<8
    const nudge=urgent||remind&&!quietMode&&!hidden
    const destination=lost?'home':decision?'halo':manual&&(more||place==='room')?menuTarget:route?.target||
      arrived?.target||spotlight?.target||(nudge&&!manual?card.target:'home')
    const fault=lost||!decision&&nudge&&(card.kind==='error'||card.kind==='trouble')
    s.guide={target:destination,waiting:decision&&!lost,fault,snap:!!approach,kind:card.kind}
    approach=false
    if(route){
      if(route.era!==era||lost)route=null
      else if((clock>route.earliest&&pip.flight.settled&&pip.flight.target===route.target&&ready)||clock>route.until){
        const {key,target}=route;route=null
        arrived={target,until:clock+4}
        navigate(key)
      }
    }
    const settled=pip.flight.settled&&pip.flight.target===destination
    const cue=era+'/'+card.kind
    // Let Mica finish walking around the desk before speaking across it.
    if(spoken!==cue&&clock>=showAt&&!manual&&!route&&nudge&&ready&&(!end||home||clock>showAt+4.5)&&
       (settled||clock>=showAt+3||place!=='room')){
      spoken=cue
      if(stationary()&&!quietMode&&!lost&&!hidden){
        const line=cueFor(job,card.kind)
        if(line)voice.say(...line,clock,card.kind==='hello'?4.8:3.55)
      }
    }
    const reading=document.body.classList.contains('reading')
    box.hidden=!manual||!ready||reading
    point(ready)
    // Only the active destination gets a locator. In the room it is
    // projected onto the front edge of the actual machine, never onto Pip.
    const here=place===workRoute||place==='desk'&&decision
    const nearby=!['room','desk','body','halo','rack','escort'].includes(place)
    const pinned=stationary()&&ready&&!manual&&!route&&!lost&&
      (decision||end&&!hidden&&!quietMode&&clock-showAt<9||once&&!quietMode)
    const edge=!lost&&!here&&place!=='escort'&&(nearby||place==='rack'&&decision)
    work.hidden=manual||!ready||reading||!(pinned||lost&&!['desk','halo','rack'].includes(place)||edge)
    if(pinned&&!work.hidden){
      const spot=workRoute==='halo'?[.39,.55,7.27]:workRoute==='run'?[5.43,.44,7.7]:
        workRoute==='rack'?[6.99,1.08,.64]:[-1.28,.54,11.47]
      position.fromArray(spot).project(stage.camera)
      const off=position.z>1||position.z< -1||Math.abs(position.x)>.86||Math.abs(position.y)>.9
      keys.classList.toggle('pinned',!off)
      if(!off){
        const x=Math.round((1+position.x)*innerWidth/2),y=Math.round((1-position.y)*innerHeight/2)
        keys.style.transform='translate3d('+x+'px,'+y+'px,0)'
      }else keys.style.transform=''
    }else if(keys.style.transform||keys.classList.contains('pinned')){
      keys.classList.remove('pinned')
      keys.style.transform=''
    }
    const target=pip.flight.target
    if(document.body.dataset.pip!==target)document.body.dataset.pip=target
    if(document.body.dataset.pipFlight!==String(!pip.flight.settled))document.body.dataset.pipFlight=String(!pip.flight.settled)
  }
  return {update,view,tick,prompt,hover,toggleQuiet,
    greet(){once=false},
    context(nextMode,nextConfirm){
      if(mode!==nextMode||confirm!==nextConfirm){
        mode=nextMode;confirm=nextConfirm
        refresh()
      }
    },
    focus(){keys.querySelector('[data-go=pip]').focus({preventScroll:true})},
    get talking(){return !box.hidden},get manual(){return manual},
    get touring(){return !!route||!!arrived||manual||once&&!quietMode&&clock<showAt+6.6&&!!card},
    lost(v){if(v===lost)return;lost=v;manual=more=hidden=false;route=arrived=spotlight=null;showAt=clock;refresh()},
    interrupt(){route=null;hover('');if(!needsDecision(job??{}))prompt(false);once=false},
    get quiet(){return quietMode}}
}
function clamp(value,min,max){return Math.max(min,Math.min(value,max))}
