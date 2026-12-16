// Deliberately injected by page(..., {lab:true}) before the offline bundle.
// This file has no way to address a server, open a provider or dispatch a grant.
const REVIEW=(()=>{
  if(!OFFLINE||LEGACY)throw Error('评审室只运行离线版')
  const args=new URLSearchParams(location.hash.slice(1))
  const tracks=new Map(LAB_TRACKS.map(track=>[track.name,track]))
  const timers=new Set()
  const shots={room:'工作室',desk:'米卡主桌',duo:'米卡 / 皮普',halo:'投影台',escort:'带路',archive:'夜频',forge:'坩埚',
    edit:'墨斗',run:'梭蟹',rover:'墨菲',kite:'阿卷',rack:'线路',screen:'接收机',sky:'雾港',body:'机体架',port:'左舷',starboard:'右舷'}
  const toShot={Mica:'duo',pip:'duo',Wisp:'archive',Forge:'forge',Relay:'edit',Skiff:'run',Rover:'rover',Kite:'kite'}
  const ranges={fov:[29,45,.1,36.8],x:[1.9,3.8,.005,2.735],y:[.84,2.75,.01,1.12],light:[.3,1.9,.05,1],travel:[.5,2,.05,1]}
  const seed=Math.max(1,Number(args.get('seed'))>>>0||73)
  let rand=seed,now=0,steps=0,paused=args.has('pause'),fixed=args.has('fixed'),lock=true,speed=1
  let api,rig,lab,track,index=0,playhead=0,hold=false,seeking=false,info,last,paint=0,preview='',ready=false
  const get=id=>lab.querySelector('#lab-'+id)
  const timings=[]
  let probe,iris='amber'
  // Opt-in lab instrumentation. A GPU elapsed query is asynchronous and
  // overlaps CPU submission. Do not add these times to estimate frame rate.
  function costs({stage}){
    const gl=stage.renderer.getContext(),timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
    const draw=stage.draw,pending=[]
    let rows=[],gpu=[],counter=0,lost=0,before,begin,end
    stage.draw=t=>{
      if(!ready)return draw(t)
      if(timer&&pending.length){
        if(gl.getParameter(timer.GPU_DISJOINT_EXT)){
          for(const [q] of pending)gl.deleteQuery(q)
          lost+=pending.length
          pending.length=0
        }else while(pending.length&&gl.getQueryParameter(pending[0][0],gl.QUERY_RESULT_AVAILABLE)){
          const [q,list]=pending.shift()
          list.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6)
          gl.deleteQuery(q)
        }
      }
      const q=timer&&counter++%5===0&&pending.length<8?gl.createQuery():null
      if(q)gl.beginQuery(timer.TIME_ELAPSED_EXT,q)
      begin=performance.now()
      draw(t)
      end=performance.now()
      if(q){
        gl.endQuery(timer.TIME_ELAPSED_EXT)
        pending.push([q,gpu])
      }
    }
    return {
      start(){before=performance.now()},
      finish(info){
        if(rows.length<6000)rows.push({prepare:begin-before,draw:end-begin,surfaces:performance.now()-end,
          total:performance.now()-before,calls:info.draws,triangles:info.triangles})
      },
      flush(){
        const out={rows,gpu,lost,supported:!!timer,buffer:[stage.rt.width,stage.rt.height]}
        rows=[];gpu=[];lost=0
        return out
      }
    }
  }
  const controls={fov:36.8,x:2.735,y:1.12,light:1,travel:1}
  const clock={
    setTimeout(fn,ms){const timer={fn,at:now+ms};timers.add(timer);return timer},
    clearTimeout(timer){timers.delete(timer)}
  }
  function frame(n,restore){
    const value=track.frames[n]
    const state=structuredClone(value.state)
    state.replay=track.source==='claude'?'实测':track.source==='fixture'?'模型桩':'演练'
    state.config={backend:'archive',model:''}
    state.source='rehearsal'
    if(!restore&&state.seq<=track.frames[index].state.seq)restore=true
    index=n
    api.apply(state,restore)
  }
  function advance(elapsed){
    if(!ready)return 0
    probe?.start()
    const dt=paused?(steps?1/60:0):speed*(fixed?1/60:elapsed)
    if(paused&&steps)steps--
    now+=dt*1000
    if(track&&!hold&&dt){
      const frames=track.frames
      playhead=Math.min(frames.at(-1).at,playhead+dt*1000)
      while(index+1<frames.length&&frames[index+1].at<=playhead)frame(index+1,false)
    }
    for(const timer of [...timers])if(timer.at<=now){timers.delete(timer);timer.fn()}
    return dt
  }
  function camera(name){
    if(!Object.hasOwn(shots,name))throw Error('未知机位')
    get('shot').value=name
    api.aim(name)
  }
  function play(name,at=0,frozen=false){
    if(!tracks.has(name))throw Error('未知片段')
    track=tracks.get(name)
    preview=''
    get('spot').value=''
    get('track').value=name
    const frames=track.frames
    const pos=typeof at==='string'?frames.findIndex(f=>f.state.status===at):
      frames.findLastIndex(f=>f.at<=at)
    if(pos<0)throw Error('片段没有此状态')
    playhead=typeof at==='string'?frames[pos].at:Math.min(at,frames.at(-1).at)
    hold=frozen
    seeking=true
    try{frame(pos,true)}finally{seeking=false}
    get('scrub').max=frames.at(-1).at||1
    get('scrub').value=playhead
    setLabel()
    return pos
  }
  function jump(key){
    const map={
      permission:['repair','permission'],working:['repair',8250],question:['question','question'],approval:['repair','approval'],
      load:['burst',10300],complete:['repair','complete'],failed:['fault','failed'],cancelled:['cancel','cancelled'],
      denied:['deny','complete'],stop:['stop','stopping']
    }
    if(!Object.hasOwn(map,key))throw Error('未知状态')
    return play(...map[key],true)
  }
  function perform(id,name){
    if(!Object.hasOwn(rig.acts,id)||!rig.acts[id].includes(name))throw Error('未知动作')
    camera(toShot[id])
    rig.perform(id,name)
  }
  function setLabel(){
    get('play').textContent=paused?'继续':'暂停'
    get('hold').textContent=hold?'继续事件':'定格事件'
    get('mode').textContent=track?(track.source==='rehearsal'?'只读演练回放 · ':'只读 · ')+track.label:'本地操作 · 仅内存'
    get('hold').disabled=get('scrub').disabled=!track
    lab.dataset.playback=String(!!track)
    document.body.toggleAttribute('data-playback',!!track)
  }
  function adjust(guide){
    guide.speed=controls.travel
    guide.iris=iris
    if(preview)guide.target=preview
  }
  function tune(delta){
    for(const [k,value] of Object.entries(delta)){
      const range=ranges[k]
      if(!range||!Number.isFinite(value)||value<range[0]||value>range[1])throw Error('超出评审范围')
      controls[k]=value
      get(k).value=value
      get(k+'V').textContent=value.toFixed(2)
    }
    rig.shots.halo[6]=controls.fov
    rig.stops.halo[0]=controls.x
    rig.stops.halo[1]=controls.y
    if(rig.frame.name==='halo'&&delta.fov)rig.frame.aim('halo',0)
    return {...controls}
  }
  function step(n=1){
    if(!Number.isInteger(n)||n<1||n>600)throw Error('请步进 1–600 帧')
    paused=true;steps+=n;setLabel()
  }
  function meter(){
    const a=timings.toSorted((a,b)=>a-b)
    const p=f=>a[Math.ceil(f*a.length)-1]||0
    return {n:a.length,fps:1000*a.length/(a.reduce((a,b)=>a+b,0)||1),p95:p(.95),p99:p(.99),worst:p(1)}
  }
  function sample({time,sceneTime,camera,frame,stage,clock,flight,gl}){
    if(!ready)return
    if(last!=null&&time>last&&time-last<2000){
      timings.push(time-last)
      if(timings.length>600)timings.shift()
    }
    last=time
    const pip=stage.pip
    info={t:sceneTime,shot:frame.name,eye:camera.position.toArray(),aim:frame.orbit.target.toArray(),fov:camera.fov,
      pip:pip.position.toArray(),yaw:pip.rotation.y,target:flight.target,landed:flight.settled,
      belt:clock.freight,screen:clock.screen,pixel:clock.pixel,draws:gl.calls,triangles:gl.triangles,
      paused,playhead,hold,steps,seed,speed,lock,fixed,track:track?.name,index}
    probe?.finish(info)
    if(time-paint<230)return
    paint=time
    const m=meter()
    get('scrub').value=playhead
    get('shot').value=frame.name
    get('stats').textContent=m.fps.toFixed(1)+' fps   p95 '+m.p95.toFixed(1)+' ms\n'+
      sceneTime.toFixed(2)+' s  /  '+document.body.dataset.status+'  #'+document.body.dataset.seq+'\n'+
      'Pip  '+flight.target+'   '+info.pip.map(v=>v.toFixed(2)).join('  ')
  }
  function connect(client){
    api=client
    lab=document.createElement('aside')
    lab.id='lab'
    lab.innerHTML='<header><b>DEV　/　07</b><span id="lab-mode"></span><button id="lab-fold" title="反引号键收起">−</button></header>'+
      '<div class="lab-content"><div><select id="lab-shot" aria-label="机位"></select><label><input id="lab-lock" type="checkbox" checked> 锁定</label>'+
      '<label><input id="lab-fixed" type="checkbox"> 定步</label></div>'+
      '<div><select id="lab-track" aria-label="回放片段"></select><button id="lab-restart">重播</button><button id="lab-hold">定格事件</button></div>'+
      '<input type="range" id="lab-scrub" min="0" max="1" value="0" aria-label="回放位置">'+
      '<div><select id="lab-mark" aria-label="跳到状态"></select><button id="lab-play"></button><button id="lab-step">+1 帧</button>'+
      '<select id="lab-speed" aria-label="播放速度"></select></div>'+
      '<div><select id="lab-actor" aria-label="角色"></select><select id="lab-pose" aria-label="动作"></select><button id="lab-act">做动作</button></div>'+
      '<div><select id="lab-spot" aria-label="皮普泊位"></select><button id="lab-interact">回到手动演练</button></div>'+
      '<details><summary>构图与节奏 · 三种试拍</summary><div id="lab-angles"></div><section id="lab-tune"></section>'+
      '<label>等候眼灯 <select id="lab-iris"></select></label></details>'+
      '<div><label>种子 <input id="lab-seed" type="number" min="1"></label><button id="lab-reseed">从零重载</button></div>'+
      '<pre id="lab-stats"></pre></div>'
    document.body.append(lab)
    const options=(id,map)=>get(id).replaceChildren(...Object.entries(map).map(([v,label])=>new Option(label,v)))
    options('shot',shots)
    options('iris',{amber:'琥珀 · 当前',original:'原青',copper:'浓橙'})
    options('track',Object.fromEntries(LAB_TRACKS.map(t=>[t.name,t.label])))
    options('mark',{'':'定位状态',permission:'发送前',working:'子任务',question:'追问',approval:'等写入',load:'高负荷',failed:'试机失败',complete:'成果',cancelled:'中止',denied:'拒绝',stop:'停止中'})
    options('speed',{'0.25':'¼ ×','0.5':'½ ×','1':'1 ×','2':'2 ×','4':'4 ×'})
    options('actor',{Mica:'米卡',pip:'皮普',Wisp:'夜频',Forge:'坩埚',Relay:'墨斗',Skiff:'梭蟹',Rover:'墨菲',Kite:'阿卷'})
    options('spot',Object.fromEntries(['','home',...Object.keys(rig.stops)].map(k=>[k,k?(shots[k]||k):'皮普自动带路'])))
    const poses=()=>options('pose',Object.fromEntries(rig.acts[get('actor').value].map(k=>[k,k])))
    poses()
    const change=(id,fn)=>get(id).addEventListener('change',()=>fn(get(id).value))
    const click=(id,fn)=>get(id).addEventListener('click',fn)
    change('actor',poses)
    change('iris',v=>{iris=v})
    change('spot',v=>{preview=v})
    change('shot',camera)
    change('track',v=>play(v))
    change('mark',v=>{if(v)jump(v);get('mark').value=''})
    change('speed',v=>{speed=Number(v)})
    change('lock',()=>{lock=get('lock').checked})
    change('fixed',()=>{fixed=get('fixed').checked})
    get('scrub').addEventListener('input',()=>play(track.name,+get('scrub').value,true))
    click('hold',()=>{hold=!hold;setLabel()})
    click('restart',()=>{play(get('track').value);paused=false;setLabel()})
    click('play',()=>{paused=!paused;setLabel()})
    click('act',()=>perform(get('actor').value,get('pose').value))
    click('step',()=>step())
    click('interact',()=>{
      track=null;hold=false;playhead=index=0;preview=''
      get('spot').value=''
      api.apply(api.snapshot(),true)
      setLabel()
    })
    const fold=()=>{lab.toggleAttribute('data-fold');get('fold').textContent=lab.hasAttribute('data-fold')?'+':'−'}
    click('fold',fold)
    window.addEventListener('keydown',e=>{if(e.code==='Backquote'&&!e.repeat&&!e.target.matches('input,textarea'))fold()})
    get('seed').value=seed
    click('reseed',()=>{
      args.set('seed',String(Math.max(1,+get('seed').value>>>0)))
      args.set('shot',get('shot').value)
      if(fixed)args.set('fixed','1');else args.delete('fixed')
      if(paused)args.set('pause','1');else args.delete('pause')
      if(track)args.set('track',track.name);else args.delete('track')
      args.delete('mark')
      args.delete('at');args.delete('hold')
      location.hash=args.toString();location.reload()
    })
    for(const [k,label] of Object.entries({fov:'镜头',x:'横移',y:'高度',light:'台灯',travel:'飞速'})){
      const [min,max,step,value]=ranges[k]
      get('tune').insertAdjacentHTML('beforeend','<label>'+label+' <input id="lab-'+k+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"><output id="lab-'+k+'V">'+value.toFixed(2)+'</output></label>')
      get(k).oninput=()=>tune({[k]:+get(k).value})
    }
    for(const [label,fov,x,y,light,travel] of [['近景',32.6,2.57,1.17,.8,1.3],['双人',36.8,2.735,1.12,1,1],['全台',42,2.84,1.26,1.35,.8]]){
      const b=document.createElement('button')
      b.textContent=label
      b.onclick=()=>{jump('approval');tune({fov,x,y,light,travel});camera('halo')}
      get('angles').append(b)
    }
    get('fixed').checked=fixed
    // A link from the film gallery can open a recorded moment. Resolve
    // only a packaged track, then a state it contains or a numeric offset.
    // Holding the event leaves camera controls and character motion active.
    const selected=tracks.get(args.get('track'))??tracks.get('take')
    if(selected){
      const at=args.get('at')
      const when=selected.frames.some(f=>f.state.status===at)?at:/^\d{1,8}$/.test(at)?Number(at):0
      play(selected.name,when,args.has('hold'))
    }
    if([...get('mark').options].some(o=>o.value&&o.value===args.get('mark')))jump(args.get('mark'))
    if(Object.hasOwn(shots,args.get('shot')))camera(args.get('shot'))
    if(args.has('fold'))fold()
    setLabel()
    ready=true
  }
  return {connect,advance,adjust,sample,setup(o){rig=o;if(args.has('profile'))probe=costs(o)},now:()=>now,clock,
    profile:()=>probe?.flush(),get profileStage(){return probe?rig.stage:undefined},
    get iris(){return rig.stage.obj('PipOptics').children.find(m=>m.material?.name==='Aqua').material.emissive.getHexString()},
    random(){rand=(Math.imul(rand,1664525)+1013904223)>>>0;return rand/4294967296},
    get ready(){return ready},get light(){return controls.light},get locked(){return lock},get seeking(){return seeking},
    get playback(){return !!track},camera,play,jump,perform,step,tune,meter,
    inspect:()=>structuredClone(info),pause(v=true){paused=!!v;setLabel()},
    get points(){return structuredClone(rig.stops)},
    speed(value){if([.25,.5,1,2,4].includes(value)){get('speed').value=speed=value}},
    guide(value=''){if(!value||value==='home'||Object.hasOwn(rig.stops,value))get('spot').value=preview=value},
    fold(){get('fold').click()}}
})()
window.PawReview=REVIEW;
