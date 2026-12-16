import {Vector3} from 'three'
import {active,needsDecision,stationFor} from './roles.js'
import {guidance,pointAt} from './directions.js'
export {guidance} from './directions.js'

const logo='<svg class="eye" aria-hidden="true" viewBox="0 0 34 24"><path d="M1 3h4v2h4V3h5V1h6v2h5v2h4V3h4v7h-4v7h-3v4h-5v2h-8v-2H8v-4H5v-7H1z" fill="#f3d9a8"/><path d="M12 5h10v2h4v10h-4v3H12v-3H8V7h4z" fill="#172533"/><path d="M14 7h6v2h2v6h-2v2h-6v-2h-2V9h2z" fill="currentColor"/><path d="M15 9h4v5h-4z" fill="#fffadc"/></svg>'
const lenses=new Set(['record','tests','results','sample','diff','question'])
const allowed=new Set(['room','desk','compose','halo','rack','screen','forge','archive','edit','rover','run','kite',...lenses])
const navTarget={compose:'desk'}
const explainOnArrival=new Set(['archive','forge','run','edit','rover','kite','screen','rack'])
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
    const status=job.replay?'':lost?'连接中断':tabLabels[job.status]||(active(job)?'米卡工作中':'')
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
export function guide(stage,pip,{navigate,sound,quiet,onPreference}){
  const tab=tabSignal()
  const box=document.createElement('aside')
  const keys=document.createElement('nav')
  keys.id='pip-keys'
  keys.setAttribute('aria-label','工作室导航')
  keys.innerHTML='<button data-go="home" aria-keyshortcuts="Escape">‹ 全景　<kbd>Esc</kbd></button>'+
    '<button data-go="pip" aria-keyshortcuts="H">'+logo+'问皮普　<kbd>H</kbd></button>'
  keys.addEventListener('click',e=>{
    const go=e.target.closest('button')?.dataset.go
    if(go==='home')navigate('room')
    if(go==='pip'){
      prompt(!manual)
      if(manual&&e.detail===0)requestAnimationFrame(()=>footer.querySelector('button')?.focus())
    }
  })
  document.body.append(keys)
  box.id='pip-guide'
  box.hidden=true
  box.setAttribute('aria-label','皮普带路')
  box.innerHTML='<header>'+logo+'<b>皮普</b><small></small><button aria-label="收起皮普提示" data-guide="hide">×</button></header>'+
    '<p role="status"></p><footer></footer>'
  document.body.append(box)
  const tip=document.createElement('div')
  tip.id='pip-tip'
  tip.hidden=true
  tip.innerHTML=logo+'<span></span>'
  document.body.append(tip)
  const copy=box.querySelector('p'),footer=box.querySelector('footer'),tag=box.querySelector('small')
  let job,lost=false,manual=false,more=false,hidden=false,armed=false,last='',when=0,era=0,clock=0
  let card,route,place='room',once=true,quietMode=false,approach,showAt=0
  let mode='',confirm='',menuTarget='home'
  let lastEvent=0,slow=false,nudged=false,failedUntil=0,spotlight,visited=false,arrived,focus
  const stationary=()=>place==='room'&&!document.body.classList.contains('reading')
  try{quietMode=localStorage.getItem('paw.guide')==='quiet'}catch{}
  const position=new Vector3()
  function refresh(){
    if(job?.kind!=='code')return
    const next=guidance(job,{lost,manual:manual||!!arrived?.explain&&arrived.target===place,more,place,slow,mode,confirm})
    const source=job.replay?'回放 · '+job.replay:job.source==='controller'?'控制器测试':job.source==='rehearsal'?'本地演练':job.source==='fixture'?'模型桩':'Claude Code'
    tab(job,source,lost)
    const key=[next.kind,next.text,source,manual,more,quietMode,...next.actions.flat()].join('/')
    card=next
    if(key===last)return
    last=key
    box.dataset.kind=next.kind
    copy.textContent=next.text
    tag.textContent=source
    footer.replaceChildren()
    const actions=next.kind==='help'?[...next.actions,['quiet',quietMode?'恢复常规提示':'只提醒要事']]:next.actions
    for(const [key,text] of actions){
      const b=document.createElement('button')
      b.type='button';b.dataset.guide=key;b.textContent=text
      footer.append(b)
    }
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
      if(decision||!active(next)){manual=more=hidden=false;route=null;spotlight=arrived=null}
      if(!decision&&was?.gate)hidden=false
      if(next.status!=='idle')once=false
      else if(was)once=false
      when=clock;era++
      armed=false
      showAt=when+(decision?.31:next.status==='idle'?1.1:1.04)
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
      sound.event('guide');quiet()
      showAt=when=clock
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
      boxX=-1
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
    if(needsDecision(job)||key==='room'||lenses.has(key)||place===(navTarget[key]||key)||lost){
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
    boxX=-1
    focus=null;tip.hidden=true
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
  function tick(s,ready){
    clock=s.t
    if(!card)return
    const decision=needsDecision(job)
    if(active(job)&&!job.replay&&!nudged&&clock-lastEvent>20&&stationary()&&!manual&&!route&&!quietMode){
      nudged=slow=true;refresh()
    }
    if(once&&clock>=showAt+9.2&&!box.matches(':hover,:focus-within'))once=false
    if(spotlight&&clock>spotlight.until)spotlight=null
    if(arrived&&clock>arrived.until&&(box.hidden||!box.matches(':hover,:focus-within'))){
      arrived=null;refresh()
    }
    const reached=place==='halo'&&decision&&!manual
    const urgent=decision||lost
    const duration=card.kind==='hello'?9.2:card.kind==='rest'?5:13
    const notice=clock>=showAt&&(clock-showAt<duration||!box.hidden&&box.matches(':hover,:focus-within'))
    const remind=job.status==='idle'?once&&notice&&!quietMode:
      active(job)?stationary()&&!quietMode&&(card.kind==='slow'&&clock-lastEvent<27||card.kind==='trouble'&&clock<failedUntil):
      job.status!=='stopping'&&notice&&(!quietMode||job.status==='failed'||job.status==='complete')
    const guided=!!arrived?.explain&&place===arrived.target
    const showing=(!hidden||guided)&&!reached&&!route&&place!=='escort'&&(manual||guided||urgent&&clock>=showAt||remind)
    const departing=!hidden&&clock<showAt&&['failed','complete'].includes(job.status)
    const destination=lost?'home':decision?'halo':manual&&(more||place==='room')?menuTarget:route?.target||
      arrived?.target||spotlight?.target||((showing||departing||once&&!quietMode&&job.status==='idle')?card.target:'home')
    const fault=lost||!decision&&(showing||departing)&&(card.kind==='error'||card.kind==='trouble')
    s.guide={target:destination,waiting:decision&&!lost,fault,snap:!!approach,kind:card.kind}
    approach=false
    if(route){
      if(route.era!==era||lost)route=null
      else if((clock>route.earliest&&pip.flight.settled&&pip.flight.target===route.target&&ready)||clock>route.until){
        const {key,target}=route;route=null
        const explain=explainOnArrival.has(target)&&!quietMode
        arrived={target,explain,until:clock+(explain?7.2:3.4)}
        navigate(key)
      }
    }
    // Let Pip make the cross-room flight in view before anchoring a speech
    // bubble. Otherwise a parked pointer may "catch" it halfway across.
    // Close-ups keep an immediate fixed edge cue, including during a flight.
    const airborne=place==='room'&&!manual&&!lost&&destination!=='home'&&
      (pip.flight.target!==destination||!pip.flight.settled)&&clock<showAt+3
    if(showing&&!armed&&ready&&!airborne){
      armed=true
      if(!urgent&&!manual&&!['hello','rest'].includes(card.kind))sound.event('guide')
    }
    box.hidden=!showing||!ready||airborne||document.body.classList.contains('reading')
    point(ready)
    const target=pip.flight.target
    if(document.body.dataset.pip!==target)document.body.dataset.pip=target
    if(document.body.dataset.pipFlight!==String(!pip.flight.settled))document.body.dataset.pipFlight=String(!pip.flight.settled)
  }
  let boxX=-1,boxY=-1
  window.addEventListener('resize',()=>{boxX=-1})
  const lowerCorner=new Set(['run','edit','kite','rover','screen','rack'])
  function draw(){
    if(box.hidden){boxX=-1;return}
    stage.pip.getWorldPosition(position)
    position.y+=.74
    position.project(stage.camera)
    const anchored=place==='room'&&position.z<1&&position.z>-1&&Math.abs(position.x)<.96&&Math.abs(position.y)<.94
    const x=(position.x+1)*innerWidth/2,y=(1-position.y)*innerHeight/2
    const side=anchored&&y>box.offsetHeight+23
    if(box.dataset.anchored!==String(side)){
      box.dataset.anchored=String(side)
      boxX=-1
    }
    const w=box.offsetWidth,h=box.offsetHeight
    const left=side?Math.max(12,Math.min(innerWidth-w-12,x-w*(position.x>.15?.76:.33))):innerWidth-w-18
    const top=side?y-h-14:lowerCorner.has(place)?innerHeight-h-18:18
    // Keep targets still while the eye is bobbing, or the cursor enters a
    // button. The tail can track Pip independently of the button hit area.
    if((!side||!box.matches(':hover'))&&(Math.abs(boxX-left)>9||Math.abs(boxY-top)>10)||boxX<0){
      boxX=Math.round(Math.max(8,left));boxY=Math.round(top)
    }
    box.style.setProperty('--pin',clamp(Math.round(x-boxX),16,w-16)+'px')
    box.style.transform='translate3d('+boxX+'px,'+boxY+'px,0)'
  }
  return {update,view,tick,draw,prompt,hover,toggleQuiet,
    context(nextMode,nextConfirm){
      if(mode!==nextMode||confirm!==nextConfirm){
        mode=nextMode;confirm=nextConfirm
        refresh()
      }
    },
    focus(){keys.querySelector('[data-go=pip]').focus({preventScroll:true})},
    get talking(){return !box.hidden},get manual(){return manual},
    get touring(){return !!route||!!arrived||manual||once&&!quietMode&&clock<showAt+9.2&&!!card},
    lost(v){if(v===lost)return;lost=v;manual=more=hidden=false;route=arrived=spotlight=null;showAt=clock;refresh()},
    interrupt(){route=null;hover('');if(!needsDecision(job??{}))prompt(false);once=false},
    get quiet(){return quietMode}}
}
function clamp(value,min,max){return Math.max(min,Math.min(value,max))}
