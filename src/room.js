import {createStage,skipDarkLights} from './engine/studio.js'
import {lights} from './engine/deck.js'
import {makeSwell} from './engine/swell.js'
import * as T from 'three'
import {fittings} from './glass.js'
import {speech} from './speech.js'
import {equipment} from './engine/floor.js'
import {instruments} from './engine/instruments.js'
import {walkway} from './walkway.js'
import {projection,rise} from './engine/projection.js'
import {crew,crewIds} from './cast.js'
import {wardrobe} from './shells.js'
import {framing,shots} from './engine/camera.js'
import {views} from './views.js'
import {station} from './engine/game.js'
import {hotspots} from './engine/controls.js'
import {quietRoom} from './sound.js'
import {barometer} from './barometer.js'
import {medusa} from './medusa.js'
import {switchboard} from './switchboard.js'
import {assistant,stops} from './pip.js'
import {courier} from './post.js'
import {guide} from './guide.js'
import {seatState} from './signals.js'
import {instrumentsFeed} from './programme.js'
import {receiver} from './harbour.js'
import {receiverView} from './receiver-view.js'
import {extensions,extendFloor} from './staff.js'
import {active,busy,needsDecision,stationFor,seats} from './roles.js'
import {rounds,idleWait,acts} from './rounds.js'
import {cabling} from './cabling.js'
import {freight} from './freight.js'

export async function createRoom({pack,onPick,review,onPreference,opening,sunrise}){
  const canvas=document.getElementById('view')
  async function report(fraction,label){
    document.getElementById('load').style.setProperty('--progress',fraction)
    document.getElementById('bootStep').textContent=label
    if(!document.hidden)await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
  }
  await report(.12,'点亮港城')
  const stage=await createStage(canvas,pack,false,report)
  const {renderer,camera,scene}=stage
  extendFloor(stage)
  cabling(stage)
  const fx=lights(stage),swell=makeSwell(stage),project=projection(stage,swell)
  const plant=equipment(stage),panels=instruments(stage),feed=instrumentsFeed(stage,panels),jelly=medusa(stage)
  let prefs
  if(!review)try{prefs=localStorage}catch{}
  const actors=crew(stage),sound=quietRoom(prefs),glass=fittings(stage),broadcast=receiver()
  const weather=barometer(stage,sound,review,sunrise)
  const tube=receiverView(stage,sound)
  const board=switchboard(stage)
  const belt=freight(stage,plant)
  const captain=walkway(stage,actors.roots[0],()=>sound.prop('boot'))
  const staff=extensions(stage),body=wardrobe(stage)
  const pip=assistant(stage,actors.roots[0].getObjectByName('Mica'))
  const post=courier(stage.pip)
  const marks={...staff.marks,Mica:body.marks,pip:[stage.pip],Skiff:[stage.obj('SkiffBody')],Wisp:[stage.obj('Wisp')]}
  const voice=speech(stage,marks,id=>sound.speak(id,'line'))
  const sources=Object.entries(marks),ear=new T.Vector3()
  function locate(pan){
    for(const [id,nodes] of sources){
      if(!nodes[0])continue
      ear.setFromMatrixPosition(nodes[0].matrixWorld).project(camera)
      pan[id]=Number.isFinite(ear.x)&&ear.z<1?T.MathUtils.clamp(ear.x,-.84,.84):0
    }
  }
  const helper=guide(stage,pip,{navigate:onPick,sound,voice,onPreference})
  const bird=stage.resources.Rivet.scene
  bird.scale.setScalar(.32)
  bird.position.set(-5.232,1.23,-.24)
  // Raise the paired cable trays out of the reader clock and line selector.
  stage.obj('Pendulum').position.y+=1.17
  // Keep the old internal animation targets for the inherited instrument clock.
  for(const name of ['EngineBay','Rotor','Compressor'])stage.obj(name).visible=false
  for(const n of scene.children){
    if(n.isSprite&&n.position.distanceTo(new T.Vector3(7.442,2.435,-.477))<.01)n.visible=false
  }
  fx.rotor.color.set(0xa6cbdc)
  fx.rotor.position.set(7.28,2.61,.85)
  fx.table.position.set(.03,1.8,6.12)
  fx.table.color.set(0x43f2fe)
  fx.table.intensity=2.21
  swell.local.visible=false
  Object.assign(shots,structuredClone(views))
  // The old station stays in idle for the machine clock and physical switches.
  // Only actor poses use the named gesture clips. No rehearsal command or timer
  // can advance a job, invent a check result, or trigger a provider call.
  const s={},pose=Object.create(s)
  const game=station(s,sound.event,(k,d)=>frame.aim(k,d))
  const frame=framing(stage,canvas,s)
  s.muted=!sound.mode
  game.shot('room',0)
  let job={status:'idle',children:[]},wall=null,since=0,wheel=-1,last=null
  let performing=false,cued=false
  let welcome=true
  let follow=false,watch='',queued=false
  const idleReady=()=>!busy(job)&&!performing&&wheel<0&&!s.freight&&captain.home&&!helper.touring
  const exchanges={
    proof:[.86,3.04,18.55,-.56,.81,11.38,34],
    rhythm:[4.18,4.15,14.46,4.39,.49,8.51,35.6],
    signal:[-5.39,3.15,9.31,-5.14,1.28,4.54,36],
    mirror:[2.98,2.83,17.95,2.53,.61,10.97,37.5],
    draft:[-4.81,3.77,12.88,-4.17,.76,7.29,37.6],
    radio:[2.74,3.29,7.61,2.55,1.62,1.61,36]
  }
  const friends=rounds({
    random:review?.random,
    say:(id,line,seconds)=>voice.say(id,line,s.t,seconds),
    quiet:voice.hush,
    emote(id,name){
      if(name!=='return')sound.speak(id,name)
      if(name==='wave'&&crewIds.includes(id))s.wave[crewIds.indexOf(id)]=s.t
      if(id==='Mica')body.emote(name)
      else if(id==='pip'&&name==='flip')pip.greet(s)
      else staff.emote(id,name)
    }
  })
  review?.setup({shots,stops,frame,staff,body,stage,sound,acts,perform:friends.manual})
  let reading=0,drawing=false,checking=false,drawAt=0,checkAt=0
  let dispatchAt=-20,dispatchTo,reportAt=-20
  const queue=[]
  function update(snapshot,restore=false){
    const {status,attempt,design,published}=snapshot
    const code=snapshot.kind==='code'
    const first=!job.kind
    const writing=!!snapshot.delivery&&snapshot.gate?.kind==='Apply'
    if(writing!==(!!job.delivery&&job.gate?.kind==='Apply')){
      shots.halo=writing?[-3.66,5.2,12.21,-1.12,.96,5.18,39]:views.halo.slice()
      if(frame.name==='halo'&&!tube.active)frame.aim('halo',.65)
    }
    helper.update(snapshot,restore)
    const newTurn=job.id!==snapshot.id||job.turn!==snapshot.turn
    const change=newTurn||job.status!==status
    if(newTurn)performing=false
    const running=role=>busy(snapshot)&&seatState(snapshot,role)==='running'
    if(newTurn||restore||!active(snapshot)){
      queue.length=0;dispatchAt=reportAt=-20;dispatchTo=null
    }
    const starts=snapshot.children.filter(c=>stationFor(c.role)&&c.status==='running'&&
      (newTurn||!job.children.some(old=>old.id===c.id&&old.status==='running')))
    const [started]=starts
    const reports=code&&!newTurn?snapshot.children.filter(c=>stationFor(c.role)&&c.status==='done'&&job.children.some(old=>old.id===c.id&&old.status==='running')):[]
    const [returned]=reports
    const nextDraw=running('Relay'),nextCheck=running('Skiff')
    const startDraw=nextDraw&&(!drawing||newTurn)
    const startCheck=nextCheck&&(!checking||newTurn)
    if(busy(snapshot)){
      friends.stop()
      queued=follow=false
    }
    belt.update(snapshot,restore)
    staff.update(snapshot,restore)
    sound.update(snapshot,restore)
    jelly.sync(snapshot)
    board.update(snapshot,restore)
    drawing=nextDraw
    checking=nextCheck
    job=snapshot
    // Workbench glass can show a proof. Publish to the receiver at lever contact.
    if(restore||status!=='approved'||!change&&!performing)wall=published
    if(change||restore){
      since=s.t-(restore?8:0)
      if(restore||newTurn||!active(job))s.screen=wall?3:0
      if(code&&['complete','failed'].includes(status)&&snapshot.project?.test?.actual?.length)s.screen=4
    }
    if(startDraw||restore)drawAt=s.t-(restore?8:0)
    if(startCheck||restore)checkAt=s.t-(restore?8:0)
    const ink=design??wall
    s.tint={lagoon:0,amber:1,rose:2}[ink?.palette]??0
    s.checked=status==='approved'||status==='review'
    s.verdict=s.checked?1:0
    s.version=(s.checked||active(job))&&design?attempt:0
    if(restore){
      if(!code||first||review?.seeking)captain.restore(job)
      wheel=checking?7.7:-1
      s.lastRead=-10
      return
    }
    if(code){
      if(change&&status==='planning')voice.say('Mica',snapshot.replay?'这是当时的委托。':snapshot.source==='rehearsal'?'本地演练开始。':'收到。我来接手。',s.t,2.4)
      if(started&&active(job)){
        queue.push(...starts.map(c=>({id:c.id,role:c.role})))
        if(starts.length>1)voice.say('Mica',starts.length===2?starts.map(c=>stationFor(c.role).label).join('、')+'，分头行动。':starts.length+' 个工位接到分工了。',s.t,2.25)
        else voice.say(started.role,'收到，'+started.description.slice(0,19)+(started.description.length>19?'…':'。'),s.t,2.6)
      }
      if(returned){
        reportAt=s.t
        if(reports.length>1)voice.say('Mica','收到 '+reports.length+' 份回报。',s.t,2.2)
        else voice.say(returned.role,'米卡，我把结果传回来了。',s.t,2.2)
      }
      if(needsDecision(job))voice.hush()
      if(change&&status==='complete'){
        const passed=job.project?.test?.ok
        body.emote(passed?'yes':'no')
        voice.hush()
      }
      if(change&&status==='failed'){body.emote('no');voice.hush()}
      if(change&&status==='cancelled')voice.hush()
      const cue={permission:'ask',approval:'ask',question:'ask',complete:job.project?.test?.ok?'success':'switch',failed:'error',cancelled:'switch'}[status]
      if(cue&&change)sound.event(cue)
      return
    }
    if(status==='planning'&&change)voice.say('Mica',snapshot.config.backend==='archive'?'开始演练。看各工位的指示灯。':'收到，我来分工。',s.t,3.8)
    if(started)voice.say(started.role,stationFor(started.role).line,s.t,2.74)
    if(status==='review'&&change)voice.say('Mica','《'+design.title+'》好了。去投影台验收吧。',s.t,5)
    if(status==='approved'&&change){voice.say('Mica','收到。我来开播。',s.t,3.8);staff.emote('Kite','yes');body.emote('yes');pip.greet(s)}
    if(status==='failed'&&change)voice.say('Mica','先停一下。原因在投影台。',s.t,5)
    if(status==='cancelled'&&change){staff.emote('Kite','no');body.emote('no');voice.say('Mica','停下了，旧节目还在。',s.t,3.6)}
    if(!change)return
    if(status==='approved'){
      s.lastPress=s.t
      performing=true;cued=false
    }
    const cue={permission:'ask',planning:'slate',review:'ask',approved:'success',failed:'error',cancelled:'switch'}[status]
    if(cue)sound.event(cue,s.tint)
  }
  function simulate(dt){
    s.t+=dt
    // Let the lid settle onto its rear hinge stops as the room wakes.
    glass.lid.rotation.x=-Math.PI/18+.92*(1-rise(s.t,0,1.22))-.027*Math.sin(13*(s.t-1.22))*Math.exp(-5*Math.abs(s.t-1.22))
    game.tick(dt)
    weather.tick(dt,review?.locked)
    const age=s.t-since,status=job.status
    const ready=s.shot==='room'&&idleReady()&&(frame.settled||follow||!!s.breaks?.visit)
    if(queued&&ready){
      queued=false
      friends.request()
    }
    s.breaks=friends.tick(dt,ready)
    const visit=s.breaks.visit
    if(welcome&&job.kind!=='code'&&s.t>1.55&&ready&&!visit){
      welcome=false
      voice.say('Mica','全景空闲 '+idleWait+' 秒就串门。按 J 跟拍。',s.t,3.41)
    }
    const countdown=s.breaks.remaining==null?'':String(Math.ceil(s.breaks.remaining))
    if(document.body.dataset.countdown!==countdown)document.body.dataset.countdown=countdown
    const travel=s.breaks.returning?s.breaks.paths.Rover?.phase||'home':''
    if(document.body.dataset.returning!==travel)document.body.dataset.returning=travel
    const tapping=s.breaks.actions.Skiff
    if(tapping?.name==='wave'&&visit==='rhythm'&&!s.breaks.returning){
      for(const beat of [1.73,2.14]){
        if(tapping.t>=beat&&tapping.t-dt<beat)sound.event('tap')
      }
    }
    if(follow&&visit&&!s.breaks.returning&&watch!==visit){
      watch=visit
      shots.pair=exchanges[visit]
      frame.aim('pair',1.73)
    }
    if(watch&&s.breaks.returning&&s.breaks.paths.Rover&&frame.name==='pair'&&follow){
      shots.journey=watch==='proof'?[-1.53,3.88,18.89,-1.87,.69,11.41,33.6]:
        [-4.02,4.06,15.78,-3.9,.75,9.44,36]
      frame.aim('journey',1.14)
    }
    if(watch&&(!visit||s.breaks.returning&&!s.breaks.paths.Rover||!follow)){
      watch=''
      if(frame.name==='pair'||frame.name==='journey')frame.aim('room',1.25)
    }
    if(document.body.dataset.visit!==visit)document.body.dataset.visit=visit
    helper.tick(s,frame.settled,captain.home)
    if(review&&s.guide)review.adjust(s.guide)
    pose.elapsed=drawing?s.t-drawAt:age
    pose.phase='rest'
    if(status==='planning'&&age<2.22)pose.phase='brief'
    if(drawing)pose.phase='parallel'
    if(needsDecision(job))pose.phase='review'
    if(!drawing&&!checking&&(status==='idle'||status==='approved')&&!performing){
      pose.phase='rest'
      pose.hover=frame.name==='desk'?'Mica':s.hover
    }else pose.hover=s.hover
    if(status==='merging'&&age<1.38)pose.phase='review'
    if(job.kind==='code'){
      while(queue.length&&s.t-dispatchAt>1.02){
        const {id,role}=queue.shift()
        if(!job.children.some(c=>c.id===id&&c.status==='running'))continue
        dispatchAt=s.t;dispatchTo=role
      }
      const dispatch=s.t-dispatchAt
      pose.phase=needsDecision(job)?'review':active(job)?'work':'rest'
      pose.assignment=dispatch<1.8&&active(job)?dispatchTo:null
      pose.elapsed=dispatch
      pose.heard=s.t-reportAt
    }
    // On adoption Mica walks to the *actual* lever, transmits and steps back.
    // The operator gesture acknowledges the saved state. It cannot grant it.
    s.q=performing?Math.min(26,age*2.35):-1
    if(s.q>=26){performing=false;s.q=-1}
    if(performing&&s.q>=9.36&&!cued){
      sound.event('lock')
      cued=true
      wall=job.published
      s.screen=wall?3:0
      if(wall){
        sound.event('crtOn')
        voice.say('Mica','看左墙，播出来了。',s.t,3.1)
      }
    }
    s.press=performing?rise(s.q,7.9,9.35)*(1-rise(s.q,11.02,12.75)):0
    if(checking){
      // A new child can arrive while the operator is stepping away. Retrace
      // the return clip to regain the handle instead of teleporting to it.
      if(wheel<=7.7)wheel=Math.min(7.7,Math.max(0,wheel)+dt*3.25)
      else wheel=Math.max(7.7,wheel-dt*4.38)
      s.load+=.46*rise(s.t-checkAt,.4,2.4)
    }else if(wheel>=0){
      // Reverse a cancelled approach. Release the handle and walk back after contact.
      if(wheel<7.7)wheel-=dt*3.25
      else wheel+=dt*4.38
      if(wheel>=25.95)wheel=-1
    }
    reading=T.MathUtils.damp(reading,!s.breaks.paths.Wisp&&seatState(job,'Wisp')==='running'?1:0,4,dt)
    s.read=reading
    s.engineQ=wheel
    swell.update(s)
    s.phase=needsDecision(job)?'review':'idle'
    project(s)
    s.phase='idle'
    // At initialization the walking driver is still in the imported rest
    // pose. Wait for its first step, then update before the floor shadows.
    if(dt)pip.tick(s,dt)
    s.pipX=stage.pip.position.x
    plant.tick(s,dt)
    s.freight=belt.tick(dt,s.t,s)
    const level=!s.freight?'stop':s.freight>.8?'fast':'slow'
    if(document.body.dataset.belt!==level)document.body.dataset.belt=level
    if(document.body.dataset.gate!==(belt.kind||''))document.body.dataset.gate=belt.kind||''
    panels.tick(s,dt)
    actors.tick(pose,dt)
    captain.tick(dt,job,performing,s.q)
    if(!dt)pip.tick(s,0)
    if(job.kind==='code')post.tick(s,dt,status,pip.flight.target)
    body.tick(dt,job,s)
    staff.tick(s,dt)
    jelly.tick(s.t,frame.name==='halo',dt)
    board.tick(dt,frame.name==='room'&&!tube.active,frame.settled)
    fx.rotor.intensity=frame.name==='rack'?2.55:1.28+.47*s.load
    fx.table.intensity=(needsDecision(job)||active(job)?3.12:1.13)*(1+.087*Math.sin(s.t*1.8))*(review?.light??1)
    fx.table.color.set(needsDecision(job)?0xffac37:status==='failed'?0xff624c:0x42c9fc)
    frame.tick(dt)
    stage.obj('EntryRail').visible=!['kite','rover','body','duo','port','starboard','pair','journey'].includes(frame.name)
    if(frame.name==='pair'||frame.name==='journey')stage.lens.weight.value=.51
    if(frame.name==='room')stage.lens.weight.value=.14
    if(frame.name==='duo')stage.lens.weight.value=1.65
    if(frame.name==='rover'){
      stage.focus.value-=.35
      stage.lens.weight.value=1.34
    }
    if(frame.name==='kite'){
      stage.focus.value-=.44
      stage.lens.weight.value=1.6
    }
    frame.orbit.enabled=!review?.locked&&!['desk','rack','halo','body'].includes(frame.name)
  }
  function draw(dt=0){
    tube.before(dt)
    // Commit the instrument and receiver frames before WebGL samples the
    // textures. The inherited panels also draw their own test pattern at 9 Hz.
    plant.draw(s)
    feed(s,job,wall)
    if(job.kind==='code')broadcast(s,job)
    stage.draw(s.t)
    sound.tick(s,tube.active?'screen':frame.name,job.status,!pip.flight.settled,locate)
    glass.draw(tube.active?'screen':frame.name,frame.settled&&!tube.active,s.t)
    voice.tick(s,!tube.active&&frame.settled&&!helper.talking)
    tube.after()
  }
  await report(.57,'接通工作台')
  simulate(0)
  skipDarkLights(scene)
  if(opening)await opening.badges()
  sound.prepare()
  renderer.setRenderTarget(stage.rt)
  const compiled=renderer.compileAsync(scene,camera)
  if(opening)await report(.67,'准备光影')
  await compiled
  await report(.76,'校准玻璃反射')
  draw()
  plant.capture()
  await report(.93,'校准线路')
  const hot=hotspots(stage,plant,actors,panels,swell,{geo:new T.Group()})
  hot.targets.splice(0,hot.targets.length,...hot.targets.filter(n=>n!==bird))
  body.attach(hot)
  glass.attach(hot)
  weather.attach(hot)
  post.attach(hot)
  staff.attach(hot)
  hot.targets.push(jelly.hood)
  hot.roots.set(jelly.hood,'halo')
  hot.targets.push(jelly.hit)
  hot.roots.set(jelly.hit,'halo')
  function spin(){
    welcome=false
    friends.stop()
    pip.greet(s)
    voice.say('pip',null,s.t,2.5)
    sound.event('pip')
  }
  function unlock(){if(!s.muted)sound.unlock()}
  function pick(key){
    if(!frame.settled||tube.active)return
    if(helper.manual)helper.prompt(false)
    if(!key)return onPick('back')
    if(['weather','auto','fold'].includes(key)){
      if(frame.name!=='sky')return onPick('sky')
      return weather.turn(key)
    }
    const actor=crewIds.indexOf(key)
    if(actor>=0||stationFor(key)){
      friends.manual(key,'wave')
      voice.say(key,null,s.t)
      sound.event('hero',key)
    }
    if(['arm','belt'].includes(key)&&frame.name!=='forge')return onPick('forge')
    if(key==='belt'){
      if(needsDecision(job))return onPick('halo')
      if(!s.freight&&job.config?.backend==='archive'&&!busy(job))return onPick('rehearse')
      const line=belt.kind?belt.kind+'，过闸。':s.freight?'慢一点，一个个来。':'没新调用。我歇会儿。'
      voice.say('Forge',line,s.t,2.4)
      if(!s.freight)staff.emote('Forge','inspect')
      return
    }
    if(key==='letter')return onPick(needsDecision(job)?'halo':'desk')
    if(key==='pip'){
      if(job.kind==='code'&&frame.name!=='duo'){
        friends.stop()
        if(!needsDecision(job))pip.greet(s)
        helper.prompt()
        return
      }
      return spin()
    }
    if(key==='rover'&&frame.name==='rover'&&!active(job))return staff.emote('Rover','plan')
    if(['rook','lamp','arm','cookie'].includes(key)){
      game.act(key)
      return
    }
    if(key==='whale')game.act('whale')
    if(key==='halo'&&jelly.hood.visible)sound.event('bell')
    const aliases={lever:'halo',next:'halo',table:'halo',enter:'edit',wheel:'run',dye0:'edit',dye1:'edit',dye2:'edit'}
    onPick(aliases[key]||key)
  }
  let press=null,hover=null,hoverTime=-1
  // OrbitControls can abort camera flights on wheel/drag. The two glass
  // surfaces only accept interaction at their calibrated camera endpoints.
  for(const type of ['pointermove','wheel']){
    window.addEventListener(type,e=>{
      if(e.target===canvas&&!frame.settled&&['desk','rack','halo','body'].includes(frame.name))e.stopPropagation()
    },true)
  }
  for(const type of ['pointerdown','pointermove','wheel']){
    canvas.addEventListener(type,ev=>{
      if(['desk','rack','halo','body'].includes(frame.name)){
        ev.stopImmediatePropagation()
        if(type==='pointerdown'&&ev.button===0)press={id:ev.pointerId,x:ev.clientX,y:ev.clientY,key:hot.test(ev.clientX,ev.clientY)}
        if(type==='pointermove')hover=ev
      }
    },{capture:true})
  }
  document.addEventListener('pointerdown',unlock,true)
  document.addEventListener('keydown',unlock,true)
  canvas.addEventListener('pointerdown',e=>{
    press=e.button===0&&e.isPrimary?{id:e.pointerId,x:e.clientX,y:e.clientY,key:hot.test(e.clientX,e.clientY)}:null
  })
  canvas.addEventListener('pointermove',e=>{
    if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>5)press=null
    if(e.buttons&&job.kind==='code')helper.interrupt()
    hover=e.buttons?null:e
  })
  canvas.addEventListener('pointerleave',()=>{hover=null;s.hover='';helper.hover('');canvas.classList.remove('hit')})
  let lastWheel=-1
  canvas.addEventListener('wheel',e=>{
    helper.interrupt()
    if(frame.name!=='sky'||!frame.settled||e.ctrlKey||hot.test(e.clientX,e.clientY)!=='weather')return
    e.preventDefault();e.stopImmediatePropagation()
    if(s.t-lastWheel>.22&&e.deltaY){weather.turn('weather',Math.sign(e.deltaY));lastWheel=s.t}
  },{capture:true,passive:false})
  window.addEventListener('pointerup',e=>{
    const click=press
    press=null
    if(click?.id===e.pointerId&&Math.hypot(e.clientX-click.x,e.clientY-click.y)<6)pick(click.key)
  })
  window.addEventListener('pointercancel',()=>{press=null})
  window.addEventListener('resize',()=>frame.resize())
  document.addEventListener('visibilitychange',()=>{
    last=null
    sound.pause(document.hidden)
  })
  simulate(0)
  draw()
  let waiting=!!opening
  renderer.setAnimationLoop(time=>{
    if(document.hidden||waiting)return
    const elapsed=last===null?0:Math.min(.1,Math.max(0,(time-last)/1000))
    const dt=review?review.advance(elapsed):elapsed
    last=time
    const n=Math.max(1,Math.ceil(dt*30))
    for(let i=0;i<n;i++)simulate(dt/n)
    draw(elapsed)
    review?.sample({time,sceneTime:s.t,camera,frame,stage,clock:s,flight:pip.flight,gl:renderer.info.render})
    if(!tube.active&&hover&&!press&&frame.settled&&s.t-hoverTime>.06){
      s.hover=hot.test(hover.clientX,hover.clientY)
      if(hover.pointerType!=='touch')helper.hover(s.hover,hover.clientX,hover.clientY)
      glass.rack.classList.toggle('approach',['rack','KeyHost','KeyModel','KeyPatch'].includes(s.hover))
      glass.desk.classList.toggle('approach',['desk','Mica','SendKey'].includes(s.hover))
      canvas.classList.toggle('hit',!!s.hover)
      hoverTime=s.t
      hover=null
    }
  })
  return {
    update,
    enter(){waiting=false},
    helper,weather,tube,
    glass, get settled(){return frame.settled&&!tube.active},
    say(id,text){voice.say(id,text,s.t)},
    tap(key){glass.tap(key,s.t);sound.event('clack')},
    aim(name,duration=1.08){
      helper.view(name)
      if(name==='screen'&&job.kind==='code'&&job.project?.test?.actual?.length)s.screen=4
      welcome=follow=queued=false
      watch=''
      friends.stop()
      if(Object.hasOwn(shots,name))game.shot(name,duration)
    },
    visit(){
      helper.interrupt()
      if(busy(job)){
        voice.say('Mica',needsDecision(job)?'先去中央台确认吧。':'等这轮忙完，我们再串门。',s.t,2.4)
        return
      }
      if(s.shot!=='room')return
      welcome=false
      // Join an automatic exchange in progress. A second press goes to
      // the next pair, after everyone has found their way back.
      queued=follow||!s.breaks?.visit||s.breaks.returning
      follow=true
      if(!idleReady())voice.say('Mica','等大家归位，我带你去看看。',s.t,2.4)
      else if(queued)voice.hush()
    },
    gesture(){
      if(busy(job)||performing)return
      const id=seats.find(s=>s.shot===frame.name)?.id||(frame.name==='duo'?'pip':'Mica')
      friends.manual(id)
    },
    pixel(){s.pixel=s.pixel%3+1;frame.resize();return s.pixel},
    sound,
    audio(mute=false){const mode=mute?sound.mute():sound.cycle();s.muted=!mode;return mode},
    body,
    get available(){return !performing&&Math.abs(actors.roots[0].getObjectByName('Mica').position.z-10.32)<.03},
    step(){if(frame.name==='rover')staff.emote('Rover','walk')},
    wave(){
      if(frame.name==='kite')return staff.emote('Kite','wave')
      if(frame.name==='rover'){
        return staff.emote('Rover',active(job)?'wave':'plan')
      }
      if(frame.name==='duo')return spin()
      s.wave[0]=s.t;body.emote('wave')
    },
    cycle(){
      s.screen=s.screen===0?1:s.screen===1&&wall?3:s.screen===1&&job.kind==='code'&&job.project?.test?.actual?.length?4:0
      sound.event(s.screen?'crtOn':'crtOff')
      return s.screen===3?2:s.screen
    }
  }
}
