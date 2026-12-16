import {MathUtils} from 'three'
import {rise,span} from './projection.js'
import {align,advance,contact} from './transport.js'
import {inspect,fit,ready} from './proof.js'

export const colours=['潮青','日珀','霞红']
export const stations=['room','archive','edit','home','print','run','cafe','sky']
export const labels={
  home:'光场台',room:'工作室全景',cafe:'休息角',archive:'资料库',edit:'绘图桌',run:'试机台',
  print:'制版间',sky:'港城',inside:'光场内部',operator:'投影手柄',screen:'墙上监视器',lens:'光鲸',team:'左侧工位',cast:'雾港上空',window:'投影窗',proof:'验收样片',cookie:'休息角',gauge:'试机台'
}
const hands=['Mica','Relay','Wisp','Skiff','pip','rook']
const cabinets=['home','edit','archive','run','home','cafe']
const fresh={
  pixel:2,muted:false,hud:true,paused:false,t:0,hover:'',since:0,phase:'idle',shot:'home',
  q:-1,engineQ:-1,read:0,tint:0,wire:0,dive:0,shore:0,load:.233,spin:0,
  screen:0,lit:true,armRun:true,motor:true,power:1,belt:0,arm:4.65,city:0,scan:0,crumb:-8,rook:-10,taste:0,watch:false,
  lastRead:-10,lastEdit:-10,lastPress:-10,lastSpin:-10,lastPump:-10,lastTest:-10,lastHop:-10,lastBurst:-12,
  kept:false,checked:null,heldCopy:null,version:0,tail:0,verdict:0,takes:0,end:-20,i:0,hold:false,note:'',until:-1,slate:0
}

// This is one local, deterministic take. No backend or filesystem is connected.
export function station(s,play,aim){
  Object.assign(s,fresh,{wave:[-20,-20,-20,-20]})
  function notice(msg,sec=2.14){
    s.note=msg
    s.until=s.t+sec
  }
  function phase(p){
    // Fast input can arrive while the assistant is still rising off the tablet.
    if(s.phase==='edit'&&s.elapsed<1.209&&s.pipPosition&&!s.flyReset){
      s.flyReset=s.pipPosition.clone();s.flyResetAt=s.t
    }
    if(s.phase==='collect'&&p==='review')s.received=s.t
    s.phase=p;s.since=s.t
    s.elapsed=0
  }
  function shot(name,duration=1.046){
    s.shot=name
    aim(name,duration)
  }
  function restart(finished=false,keep=false){
    s.hold=false
    if(!finished&&!keep&&s.pipPosition){s.flyReset=s.pipPosition.clone();s.flyResetAt=s.t}
    s.q=s.engineQ=-1
    s.read=s.spin=s.shore=s.wire=s.press=0
    s.load=.233
    s.stalled=false
    s.kept=keep
    s.heldCopy=keep?s.checked:null
    if(!finished&&!keep){
      s.checked=null
      s.version=0
      s.tail=0
      s.verdict=0
    }
    if(s.saved)Object.assign(s,s.saved)
    s.saved=null
    s.until=-1
    s.lastRead=s.lastTest=s.lastPump=-12
    s.lastSpin=-8
    phase('idle')
    shot('home',finished?1.471:.932)
    if(finished){
      s.takes++;s.end=s.t
      play('arrive')
    }else s.end=-20
    if(keep)notice("样片已保留，可随时回来试映。",3)
  }
  function begin(){
    s.saved={screen:s.screen}
    s.stalled=false
    s.until=-1
    s.end=-20
    s.lastRead=s.lastTest=-20
    s.lastPress=s.t
    if(s.kept&&s.heldCopy){
      const {tint,tail,version}=s.heldCopy
      Object.assign(s,{tint,tail,version,checked:s.heldCopy,verdict:1,heldCopy:null,kept:false})
      phase('review')
      shot('home')
      return
    }
    s.version=0;s.tail=0;s.verdict=0;s.checked=null;s.heldCopy=null
    phase('brief')
    shot('room',1.398)
    play('slate')
  }
  function release(){
    if(!s.hold)return false
    s.hold=false
    if(s.phase==='idle'){
      s.lastPump=s.t
      s.lastValue=s.load
      if(s.load>.826){s.lastBurst=s.t;play('steam')}
      else play('clack')
      return true
    }
    return false
  }
  function pump(){
    if(s.hold||s.paused||s.dive>.1||s.phase!=='idle')return false
    if(s.shot!=='run')shot('run')
    s.until=-1
    s.hold=true
    s.hand=s.t
    s.load=.145
    play('clack')
    return true
  }
  function choose(n){
    if(n!==s.tint&&s.phase==='idle'){
      s.version=0;s.verdict=0;s.tail=0;s.checked=null
    }
    s.tint=n
    s.lastEdit=s.t
    play('pigment',n)
    return true
  }
  function writeTake(){
    phase('write')
    s.pass=align(s.belt)
    s.lastPress=s.t
    s.screen=2
    s.rook=s.t
    play('clack')
  }
  function clutch(){
    if(s.phase==='blocked'){
      if(s.elapsed<1.95)return false
      phase('recover')
      shot('edit',2.219)
    }else if(!['idle','brief','parallel','edit'].includes(s.phase)
      &&!(s.phase==='write'&&(s.stalled||s.elapsed>=contact.drop&&s.elapsed<contact.lift-.099)))return false
    s.motor=!s.motor
    play('motor')
    return true
  }
  function act(k,n){
    if(k==='release')return release()
    if(k==='cancel'){
      if(s.phase==='review')restart(false,true)
      else if(s.phase!=='idle')restart()
      else if(s.shot!=='home')shot('home',.977)
      else shot('home',.827)
      return true
    }
    if(s.paused)return false
    if(k==='belt')return clutch()
    if(k==='pump')return pump()
    if(k==='keep'&&s.phase==='review'){restart(false,true);return true}
    if(k==='again'&&s.phase==='idle'){s.kept=false;begin();return true}
    if(k==='next'){
      if(s.phase==='idle'){
        if(s.hold)release()
        if(s.shot==='inside')shot('home')
        else begin()
      }else if(s.phase==='edit'){
        if(s.motor)writeTake()
        else{
          phase('blocked')
          shot('print',2.318)
          play('error')
        }
      }else if(s.phase==='review'&&ready(s)){
        s.q=0
        s.lastPress=s.t
        play('slate')
        phase('show')
        shot('operator',2.052)
      }
      else return false
      return true
    }
    if(k==='dye'&&(s.phase==='idle'||s.phase==='edit'))return choose(n)
    if(k==='screen'){
      s.screen=(s.screen+1)%3
      play(s.screen?'crtOn':'crtOff')
      return true
    }
    const i=hands.indexOf(k)
    if(i>=0){
      if(i<4){s.wave[i]=s.t;play('hero',i)}
      else if(i===4){s.lastSpin=s.t;play('pip')}
      else{s.rook=s.t;play('rook')}
      if(s.phase==='idle'){
        if(s.shot==='room')shot(cabinets[i])
        if(i===2&&s.t-s.lastRead>3.76){
          s.lastRead=s.t+1.191
          play('tape')
        }
        if(i===3&&s.t-s.lastTest>6.56&&!s.hold){
          s.lastTest=s.t+.93
          play('motor')
        }
      }
      return true
    }
    if(s.phase!=='idle')return false
    if(k==='view'){
      shot(n,n==='room'?1.244:1.088)
      play('view')
      return true
    }
    if(k==='inside'){
      s.lastPress=s.t
      shot(s.shot==='inside'?'home':'inside',1.291)
      play('dive')
      return true
    }
    if(k==='read'){
      if(s.t-s.lastRead<.35)return false
      s.lastRead=s.t
      if(s.shot!=='archive')shot('archive')
      play('tape')
      return true
    }
    if(k==='test'){
      if(s.t-s.lastTest<6.537)return false
      s.lastTest=s.t
      if(s.shot!=='run')shot('run')
      play('motor')
      return true
    }
    if(k==='cookie'&&s.t-s.crumb>.58){
      s.crumb=s.t;s.taste=(s.taste+1)%3
      play('cookie');return true
    }
    const toggle=(prop,cue)=>{s[prop]=!s[prop];play(cue);return true}
    if(k==='lamp')return toggle('lit','lamp')
    if(k==='arm')return toggle('armRun','motor')
    if(k==='watch')return toggle('watch','switch')
    if(k==='whale'){s.lastPress=s.t;s.lastHop=s.t;play('song');return true}
    return false
  }
  function tick(dt){
    if(s.paused)return
    const t=s.t
    const idle=s.phase==='idle'
    const onPress=s.phase==='write'
    s.stalled=s.phase==='blocked'||onPress&&!s.motor
    s.power=MathUtils.damp(s.power,s.motor?1:0,onPress?21:6,dt)
    if(s.power<.002)s.power=0
    if(s.power>.998)s.power=1
    const elapsed=onPress?dt*s.power:dt
    if(onPress)s.since+=dt-elapsed
    const e=s.elapsed=t-s.since
    const crossed=a=>e>=a&&e-elapsed<a
    s.belt=onPress?advance(s.pass,e):s.belt+dt*s.power
    if(s.armRun)s.arm+=dt
    s.city=MathUtils.damp(s.city,s.shot==='sky'?1:s.shot==='cast'?.82:0,3.8,dt)
    if(s.hold)s.load=Math.min(.99,.145+(t-s.hand)*.322)
    else if(idle){
      const cool=rise(t-s.lastPump,0,.561)
      const normal=.213+.019*Math.sin(1.3*t)
      s.load=MathUtils.lerp(s.lastValue??.213,normal,cool)
    }
    s.read=idle?span(t-s.lastRead,.16,.993,3.49,4.629):0
    s.wire=0
    s.shore=0
    if(idle){
      const f=t-s.lastTest
      s.engineQ=f<2.416?Math.min(7.7,f*3.23):7.7+3.355*(f-2.416)
      if(s.engineQ>25.934||f<0)s.engineQ=-1
      s.load+=.485*span(f,2.386,3.17,3.335,4.051)
    }
    // The operator calls both sides. One reads while the other sketches.
    if(s.phase==='brief'){
      if(crossed(.357))play('hero',0)
      if(crossed(.848)){s.wave[2]=t;play('hero',2)}
      if(crossed(1.576))shot('team',1.656)
      if(crossed(1.865))play('hero',1)
      if(e>=2.2)phase('parallel')
    }else if(s.phase==='parallel'){
      s.read=span(e,.214,1.475,5.046,6.12)
      s.wire=.66*s.read
      if(crossed(.796))play('tape')
      if(crossed(2.07))shot('archive',1.492)
      if(crossed(4.024))play('pip')
      if(crossed(4.97))shot('edit',2.036)
      if(e>=7.098){play('ask');phase('edit')}
    }else if(s.phase==='blocked'){
      if(crossed(2.162))play('pip')
    }else if(s.phase==='recover'){
      if(e>=2.272)writeTake()
    }else if(s.phase==='write'||s.phase==='return'){
      const second=s.phase==='return'
      s.wire=span(e,.412,1.639,3.737,4.802)
      if(crossed(.392))play('etch')
      if(crossed(1.31)){
        s.version++;s.verdict=0;s.checked=null;s.testCopy=null
        play('lock');shot('room',1.48)
      }
      if(crossed(2.982))shot(second?'run':'print',second?2.301:1.757)
      if(!second){
        if(crossed(contact.drop))play('clack')
        if(crossed(contact.scan))play('etch')
        if(crossed(contact.lift))play('lock')
        if(crossed(7.792))shot('run',1.826)
      }
      const reach=second?3.987:contact.dock
      if(crossed(reach))play('motor')
      s.engineQ=e>reach?Math.min(7.7,(e-reach)*2.885):-1
      if(e>=reach+2.768){s.engineQ=7.7;phase('proof')}
    }else if(s.phase==='proof'){
      const pass=fit(s.tail)
      s.load=.209+(pass?.468:.711)*rise(e,.129,2.218)
      s.engineQ=7.7+1.566*rise(e,.116,2.12)
      if(crossed(2.219)){
        s.checked=s.testCopy=inspect(s)
        s.verdict=s.checked.valid?1:-1
        if(!pass)s.lastBurst=t
        play(pass?'success':'error')
      }
      if(crossed(2.733)){s.wave[3]=t;play('hero',3)}
      if(e>4.04){
        if(ready(s)){phase('collect');shot('home',2.445);play('pip')}
        else{phase('revise');shot('room',1.438);play('pip')}
      }
    }else if(s.phase==='revise'||s.phase==='collect'){
      const back=s.phase==='revise'
      s.engineQ=Math.min(25.95,9.266+e*5.91)
      s.load=MathUtils.lerp(back?.92:.677,.219,rise(e,0,1.35))
      if(back){
        if(crossed(1.438))shot('edit',1.818)
        if(crossed(3.25))play('pigment',s.tint)
        s.tail=rise(e,3.515,5.868)
        s.wire=span(e,3.136,4.235,5.631,6.374)
        if(e>=6.415){phase('return');s.verdict=0;s.checked=null}
      }else if(e>=3.106){phase('review');play('ask')}
    }else if(s.phase==='show'){
      const before=s.q
      s.q+=dt*(s.q<7.7?2.09:s.q>21.3?1.588:1.124)
      const cue=(q,fn)=>{if(before<q&&s.q>=q)fn()}
      cue(9.392,()=>{shot('window',2.046);s.lastPress=t;play('ignite')})
      cue(11.538,()=>shot('cast',1.224))
      cue(13.104,()=>play('song'))
      cue(20.252,()=>shot('home',1.917))
      s.wire=span(s.q,9.414,10.631,19.564,22.764)
      s.shore=MathUtils.clamp((s.q-11.813)/8.879,0,1)
      s.load=.69-.461*rise(s.q,20.44,23.01)
      if(s.q>=25.973)restart(true)
    }
    // Close the writing switch only after the wrist has arrived. A jam
    // refuses the operation, so the operator must press again on recovery.
    const writing=['write','return','blocked'].includes(s.phase)
    s.handToKey=writing?span(s.elapsed,.014,.361,.678,1.049):0
    s.pressKey=writing?span(s.elapsed,.362,.466,.547,.677):0
    s.press=span(s.q,7.9,9.35,20.56,22.72)
    s.charge=span(s.q,8.48,11.353,19.883,22.693)
    s.spin=rise(t-s.lastSpin,.01,1.411)
    s.ring=span(t-s.lastSpin,0,.24,.403,1.528)
    s.call=s.reply=0
    s.depress=span(t-s.lastPress,0,.097,.192,.427)
    s.kick=rise(t-s.lastHop,0,1.647)
    s.burst=rise(t-s.lastPress,0,1.664)*Math.PI*2
    s.slate=idle?.79:s.phase==='parallel'?.16:s.phase==='edit'?.37:s.phase==='write'?.46+rise(e,0,8.332)*.23:.689+rise(s.q,0,12)*.311
  }
  return {act,tick,notice,shot}
}
