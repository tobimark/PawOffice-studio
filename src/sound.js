// No recurring score or machinery loops. The only continuous sound is
// filtered harbour air. Its level is below the fingertip and decision cues.
export function quietRoom(){
  let ac,out,air,mode=1,hidden=false,last=-1
  const setLevel=()=>{
    if(!ac)return
    out.gain.setTargetAtTime(hidden||!mode?0:.32,ac.currentTime,.055)
    air.gain.setTargetAtTime(mode===2?.036:0,ac.currentTime,.34)
  }
  function unlock(){
    if(!mode)return
    if(!ac){
      ac=new AudioContext()
      out=ac.createGain()
      out.gain.value=0
      out.connect(ac.destination)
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
  function note(f,hz,vol,duration,offset=0){
    const t=ac.currentTime+offset
    const osc=ac.createOscillator(),amp=ac.createGain()
    osc.frequency.setValueAtTime(f,t)
    osc.frequency.exponentialRampToValueAtTime(hz,t+duration)
    amp.gain.setValueAtTime(.00001,t)
    amp.gain.linearRampToValueAtTime(vol,t+Math.min(.016,.14*duration))
    amp.gain.exponentialRampToValueAtTime(.00001,t+duration)
    osc.connect(amp).connect(out)
    osc.onended=()=>{osc.disconnect();amp.disconnect()}
    osc.start(t);osc.stop(t+duration)
  }
  function event(k){
    if(!ac||!mode||hidden||ac.currentTime-last<.15)return
    if(k==='ask'){note(392,392,.16,.53);note(587,587,.1,.58,.135)}
    else if(k==='lock'){note(294,294,.16,.4);note(440,440,.145,.69,.1)}
    else if(k==='clack'||k==='switch'||k==='lamp'){note(395,124,.21,.076);note(189,88,.13,.06,.058)}
    else if(k==='hero'||k==='pip')note(493,538,.107,.316)
    else if(k==='tap')note(289,67,.144,.101)
    else if(k==='drum'){note(449,245,.1,.132,.52);note(396,202,.084,.144,.79)}
    else if(k==='error')note(294,220,.146,.5)
    else return
    last=ac.currentTime
  }
  return {unlock,event,pause(v){hidden=v;setLevel()},
    cycle(){mode=(mode+1)%3;unlock();setLevel();event('switch');return mode},
    mute(){mode=mode?0:1;unlock();setLevel();return mode}}
}
