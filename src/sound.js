import {changes,seatState} from './signals.js'
import {soundscape} from './soundscape.js'
import {tracks} from './songbook.js'

// Short, mostly percussive signatures: tape, finder, cutting head, printer,
// command relay, test pulse and the two directions of the dispatch radio.
// [start Hz, end Hz, level, seconds, delay]
const tools={
  read:[[213,537,.081,.17],[422,197,.052,.11,.08]],
  find:[[738,784,.043,.115],[987,1046,.044,.086,.095]],
  edit:[[663,176,.105,.065],[318,107,.067,.082,.041]],
  print:[[172,276,.071,.103],[188,297,.057,.091,.069],[163,97,.083,.086,.127]],
  shell:[[166,83,.094,.27],[332,164,.038,.186]],
  test:[[440,440,.056,.127],[440,440,.047,.124,.116]],
  verify:[[440,440,.052,.19],[659,659,.05,.273,.087]],
  send:[[330,440,.068,.15],[498,662,.045,.19,.076]],
  report:[[662,498,.048,.15],[440,330,.058,.227,.08]],
  denied:[[223,122,.083,.13],[175,111,.062,.105,.088]],
  fault:[[293,227,.082,.239],[247,185,.072,.227,.132]]
}

export function preferences(storage){
  const mix={cast:75,port:75,music:50}
  let mode=2,track=0
  try{
    const pref=JSON.parse(storage.getItem('paw.sound'))
    if([0,1,2].includes(pref?.mode))mode=pref.mode
    if(Number.isInteger(pref?.track)&&pref.track>=0&&pref.track<=tracks.length)track=pref.track
    for(const k of Object.keys(mix))if([0,25,50,75,100].includes(pref?.mix?.[k]))mix[k]=pref.mix[k]
  }catch{}
  return {mode,mix,track}
}
export function quietRoom(storage){
  const diff=changes(),prefs=preferences(storage),mix=prefs.mix
  let ac,out,fx,field,mode=prefs.mode,prior=mode||2,hidden=false,last=-1,lastTool=-1,lastIssue=-1,notice='',lock=-1
  let climate=[485,1],occupied=[],track=prefs.track
  function weather(hz,wet,weights){
    climate=[hz,wet,weights]
    field?.climate(...climate)
  }
  const setLevel=()=>{
    if(!out)return
    out.gain.setTargetAtTime(hidden||!mode?0:.43,ac.currentTime,.027)
    field?.levels(mode,mix)
  }
  function save(){
    try{storage?.setItem('paw.sound',JSON.stringify({mode,mix,track}))}catch{}
    unlock();setLevel();event('switch');return mode
  }
  // Open before submitting the room shaders. In cold Chrome the synchronous
  // constructor can otherwise block input for the whole compilation.
  // No output is connected until an actual gesture.
  function prepare(){
    if(ac||!globalThis.AudioContext)return
    try{
      ac=new AudioContext()
      if(ac.state==='running'&&ac.suspend)ac.suspend().catch(()=>{})
    }catch{ac=null}
  }
  function unlock(){
    if(!mode)return
    if(!ac){
      try{ac=new AudioContext()}catch{return}
    }
    if(!out){
      out=ac.createGain()
      out.gain.value=0
      out.connect(ac.destination)
      fx=ac.createGain()
      fx.connect(out)
      if(ac.createStereoPanner){
        field=soundscape(ac,out,fx)
        field.climate(...climate)
      }
      setLevel()
    }
    if(ac.state==='suspended')ac.resume().catch(()=>{})
  }
  function note(f,hz,vol,duration,offset=0,urgent=false){
    const t=ac.currentTime+offset
    const osc=ac.createOscillator(),amp=ac.createGain()
    osc.frequency.setValueAtTime(f,t)
    osc.frequency.exponentialRampToValueAtTime(hz,t+duration)
    amp.gain.setValueAtTime(.00001,t)
    amp.gain.linearRampToValueAtTime(vol,t+Math.min(.016,.14*duration))
    amp.gain.exponentialRampToValueAtTime(.00001,t+duration)
    osc.connect(amp).connect(urgent?out:fx)
    osc.onended=()=>{osc.disconnect();amp.disconnect()}
    osc.start(t);osc.stop(t+duration)
  }
  function event(k,id){
    if(!out||!mode||hidden)return
    const now=ac.currentTime
    if(['ask','error','success'].includes(k)){
      if(notice===k&&now<lock-.42)return
      // An immediate permission request must still be audible after the
      // desk switch. Also duck sounds already scheduled, e.g. Pip's cue.
      notice=k;lock=now+1
      field?.protect(1)
      fx.gain.cancelScheduledValues(now)
      fx.gain.setTargetAtTime(.05,now,.017)
      fx.gain.setTargetAtTime(1,lock,.078)
      if(k==='ask'){note(392,392,.16,.53,0,true);note(587,587,.1,.58,.135,true)}
      if(k==='error'){note(294,220,.146,.5,0,true);note(220,165,.082,.38,.16,true)}
      if(k==='success'){note(330,330,.102,.41,0,true);note(494,494,.083,.49,.107,true);note(659,659,.072,.57,.204,true)}
      return
    }
    if(field&&mode===2){
      if(k==='hero')return field.speak(typeof id==='string'?id:['Mica','Relay','Wisp','Skiff'][id],'touch')
      if(k==='pip'||k==='guide')return field.speak('pip','touch')
      if(k==='song'||k==='rook'||k==='bell')return field.speak({song:'Swell',rook:'Rivet',bell:'Bell'}[k],'touch')
      if(k==='crtOn'||k==='crtOff')return field.prop('screen')
      if(k==='clack')return field.prop('desk')
    }
    // A fast test can fail within a few milliseconds of a tool tick. Let
    // one fault through, but never stack repeated alerts over a decision.
    const issue=k==='fault'||k==='denied'
    if(now<lock||(issue?now-lastIssue<.8:now-last<.15))return
    if(Object.hasOwn(tools,k)){
      if(issue)lastIssue=now
      else if(now-lastTool<.38)return
      for(const row of tools[k])note(...row)
      lastTool=now
    }
    else if(k==='lock'){note(294,294,.16,.4);note(440,440,.145,.69,.1)}
    else if(k==='clack'||k==='switch'||k==='lamp'){note(395,124,.21,.076);note(189,88,.13,.06,.058)}
    else if(k==='hero'||k==='pip')note(493,538,.107,.316)
    else if(k==='guide'){note(493,586,.058,.197);note(736,784,.034,.22,.102)}
    else if(k==='tap')note(289,67,.144,.101)
    else if(k==='drum'){note(449,245,.1,.132,.52);note(396,202,.084,.144,.79)}
    else return
    last=now
  }
  function update(job,restore=false){
    const delta=diff(job,restore)
    if(!delta)return
    occupied=job.children?.filter(c=>c.role&&seatState(job,c.role)==='running').map(c=>c.role)||[]
    if(['planning','working','merging'].includes(job.status)){
      if(delta.cue)event(delta.cue)
      if(!restore&&!hidden)field?.crew(delta.children)
    }
  }
  return {prepare,unlock,event,update,weather,pause(v){hidden=v;setLevel()},
    tick(s,shot,status,flying,locate){
      if(!field||mode!==2||hidden||ac.state==='suspended')return
      s.occupied=occupied
      field.tick(s,shot,status,flying,locate,track)
    },
    speak(id,what){if(!hidden)field?.speak(id,what)},
    prop(k){if(!hidden)field?.prop(k)},
    get mode(){return mode},mix,
    get title(){return track?tracks[track-1].name:'自动轮播'},
    next(){track=(track+1)%(tracks.length+1);save()},
    adjust(k){
      if(!Object.hasOwn(mix,k))return
      mix[k]=(mix[k]+25)%125
      save()
      if(k==='cast')field?.speak('Mica','touch')
    },
    cycle(){mode=(mode+2)%3;if(mode)prior=mode;return save()},
    mute(){mode=mode?0:prior;return save()}}
}
