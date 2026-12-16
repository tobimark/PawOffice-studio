import {changes} from './signals.js'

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

// No recurring score or machinery loops. The only continuous sound is
// filtered harbour air. Its level is below the fingertip and decision cues.
export function quietRoom(){
  const diff=changes()
  let ac,out,air,fx,mode=1,hidden=false,last=-1,lastTool=-1,lastIssue=-1,notice='',lock=-1
  const setLevel=()=>{
    if(!out)return
    out.gain.setTargetAtTime(hidden||!mode?0:.32,ac.currentTime,.055)
    air.gain.setTargetAtTime(mode===2?.036:0,ac.currentTime,.34)
  }
  // Opening the OS device can take hundreds of milliseconds. Do it while
  // the shaders compile, leaving audio disconnected until an actual gesture.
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
      air=ac.createGain()
      air.gain.value=0
      air.connect(out)
      const noise=ac.createBuffer(1,ac.sampleRate*6,ac.sampleRate),data=noise.getChannelData(0)
      let sample=0
      for(let i=0;i<data.length;i++){
        sample=.983*sample+.119*(Math.random()-.5)
        data[i]=sample*Math.min(1,i/300,(data.length-i)/300)
      }
      const src=ac.createBufferSource(),lp=ac.createBiquadFilter()
      src.buffer=noise;src.loop=true
      lp.frequency.value=485
      src.connect(lp).connect(air)
      src.start()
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
  function event(k){
    if(!out||!mode||hidden)return
    const now=ac.currentTime
    if(['ask','error','success'].includes(k)){
      if(notice===k&&now<lock-.42)return
      // An immediate permission request must still be audible after the
      // desk switch. Also duck sounds already scheduled, e.g. Pip's cue.
      notice=k;lock=now+1
      fx.gain.cancelScheduledValues(now)
      fx.gain.setTargetAtTime(.05,now,.017)
      fx.gain.setTargetAtTime(1,lock,.078)
      if(k==='ask'){note(392,392,.16,.53,0,true);note(587,587,.1,.58,.135,true)}
      if(k==='error'){note(294,220,.146,.5,0,true);note(220,165,.082,.38,.16,true)}
      if(k==='success'){note(330,330,.102,.41,0,true);note(494,494,.083,.49,.107,true);note(659,659,.072,.57,.204,true)}
      return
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
    const cue=diff(job,restore)?.cue
    if(cue&&['planning','working','merging'].includes(job.status))event(cue)
  }
  return {prepare,unlock,event,update,pause(v){hidden=v;setLevel()},
    cycle(){mode=(mode+1)%3;unlock();setLevel();event('switch');return mode},
    mute(){mode=mode?0:1;unlock();setLevel();return mode}}
}
