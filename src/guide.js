import {Vector3} from 'three'
import {active,needsDecision,stationFor} from './roles.js'
import {guidance,pointAt} from './directions.js'
export {guidance} from './directions.js'

const logo='<svg class="eye" aria-hidden="true" viewBox="0 0 34 24"><path d="M1 3h4v2h4V3h5V1h6v2h5v2h4V3h4v7h-4v7h-3v4h-5v2h-8v-2H8v-4H5v-7H1z" fill="#f3d9a8"/><path d="M12 5h10v2h4v10h-4v3H12v-3H8V7h4z" fill="#172533"/><path d="M14 7h6v2h2v6h-2v2h-6v-2h-2V9h2z" fill="currentColor"/><path d="M15 9h4v5h-4z" fill="#fffadc"/></svg>'
const lenses=new Set(['record','tests','results','sample'])
const allowed=new Set(['room','desk','compose','halo','rack','screen','forge','archive','edit','rover','run','kite',...lenses])
const navTarget={compose:'desk'}
export function guide(stage,pip,{navigate,sound,quiet}){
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
  let lastEvent=0,slow=false,nudged=false,failedUntil=0,spotlight,visited=false,arrived,focus
  const stationary=()=>place==='room'&&!document.body.classList.contains('reading')
  try{quietMode=localStorage.getItem('paw.guide')==='quiet'}catch{}
  const position=new Vector3()
  function refresh(){
    if(job?.kind!=='code')return
    const next=guidance(job,{lost,manual,more,place,slow})
    const source=job.source==='rehearsal'?'本地演练':job.source==='fixture'?'模型桩':'Claude Code'
    const key=[next.kind,next.text,source,manual,more,quietMode,...next.actions.flat()].join('/')
    card=next
    if(key===last)return
    last=key
    box.dataset.kind=next.kind
    copy.textContent=next.text
    tag.textContent=source+'　/　H'
    footer.replaceChildren()
    const actions=more&&next.kind==='help'?[...next.actions,['quiet',quietMode?'恢复常规提示':'只提醒要事']]:next.actions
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
    route=arrived=spotlight=null
    if(force){
      once=false
      sound.event('guide');quiet()
      showAt=when=clock
    }
    refresh()
    return true
  }
  function onAction(key){
    if(key==='hide'){prompt(false);return}
    if(key==='more'||key==='quiet'){
      if(key==='quiet'){
        quietMode=!quietMode
        try{localStorage.setItem('paw.guide',quietMode?'quiet':'normal')}catch{}
      }
      manual=more=true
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
    if(needsDecision(job)||key==='room'||lenses.has(key)||place===key||lost){
      navigate(key);return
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
    keys.dataset.place=name
    if(manual)manual=more=false
    if(name!=='room'){once=false;spotlight=null}
    if(arrived&&arrived.target!==name)arrived=null
    if(name==='halo'&&needsDecision(job??{}))hidden=false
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
    if(active(job)&&!nudged&&clock-lastEvent>20&&stationary()&&!manual&&!route&&!quietMode){
      nudged=slow=true;refresh()
    }
    if(once&&clock>=showAt+9.2&&!box.matches(':hover,:focus-within'))once=false
    if(spotlight&&clock>spotlight.until)spotlight=null
    if(arrived&&clock>arrived.until)arrived=null
    const reached=place==='halo'&&decision&&!manual
    const urgent=decision||lost
    const duration=card.kind==='hello'?9.2:card.kind==='rest'?5:13
    const notice=clock>=showAt&&(clock-showAt<duration||!box.hidden&&box.matches(':hover,:focus-within'))
    const remind=job.status==='idle'?once&&notice&&!quietMode:
      active(job)?stationary()&&!quietMode&&(card.kind==='slow'&&clock-lastEvent<27||card.kind==='trouble'&&clock<failedUntil):
      job.status!=='stopping'&&notice&&(!quietMode||job.status==='failed'||job.status==='complete')
    const showing=!hidden&&!reached&&!route&&place!=='escort'&&(manual||urgent&&clock>=showAt||remind)
    const destination=lost?'home':decision?'halo':route?.target||
      arrived?.target||spotlight?.target||((showing||once&&!quietMode&&job.status==='idle')?card.target:'home')
    s.guide={target:destination,waiting:decision,snap:!!approach,kind:card.kind}
    approach=false
    if(route){
      if(route.era!==era||lost)route=null
      else if((clock>route.earliest&&pip.flight.settled&&pip.flight.target===route.target&&ready)||clock>route.until){
        const {key,target}=route;route=null
        arrived={target,until:clock+3.4}
        navigate(key)
      }
    }
    if(showing&&!armed&&ready){
      armed=true
      if(!urgent&&!manual&&!['hello','rest'].includes(card.kind))sound.event('guide')
    }
    box.hidden=!showing||!ready||document.body.classList.contains('reading')
    point(ready)
    const target=pip.flight.target
    if(document.body.dataset.pip!==target)document.body.dataset.pip=target
    if(document.body.dataset.pipFlight!==String(!pip.flight.settled))document.body.dataset.pipFlight=String(!pip.flight.settled)
  }
  let boxX=-1,boxY=-1
  function draw(){
    if(box.hidden)return
    stage.pip.getWorldPosition(position)
    position.y+=.74
    position.project(stage.camera)
    const anchored=place==='room'&&position.z<1&&position.z>-1&&Math.abs(position.x)<.96&&Math.abs(position.y)<.94
    const w=box.offsetWidth,h=box.offsetHeight
    const x=(position.x+1)*innerWidth/2,y=(1-position.y)*innerHeight/2
    const side=anchored&&y>h+23
    const left=side?Math.max(12,Math.min(innerWidth-w-12,x-w*(position.x>.15?.76:.33))):innerWidth-w-18
    const top=side?y-h-14:18
    // Keep targets still while the eye is bobbing, or the cursor enters a
    // button. The tail can track Pip independently of the button hit area.
    if(!box.matches(':hover')&&(Math.abs(boxX-left)>9||Math.abs(boxY-top)>10)||boxX<0){
      boxX=Math.round(Math.max(8,left));boxY=Math.round(top)
    }
    box.dataset.anchored=String(side)
    box.style.setProperty('--pin',clamp(Math.round(x-boxX),16,w-16)+'px')
    box.style.transform='translate3d('+boxX+'px,'+boxY+'px,0)'
  }
  return {update,view,tick,draw,prompt,hover,
    get talking(){return !box.hidden},get manual(){return manual},
    get touring(){return !!route||!!arrived||manual||once&&!quietMode&&clock<showAt+9.2&&!!card},
    lost(v){if(v===lost)return;lost=v;manual=more=hidden=false;route=arrived=spotlight=null;showAt=clock;refresh()},
    interrupt(){route=null;hover('');if(!needsDecision(job??{}))prompt(false);once=false},
    get quiet(){return quietMode}}
}
function clamp(value,min,max){return Math.max(min,Math.min(value,max))}
