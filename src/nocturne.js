import {tracks} from './songbook.js'

// Base MIDI pitch, attack, decay, fundamental, octave, third, and hammer.
// The upper partials fall away before the fundamentals, like damped tines.
const palette={
  bass:[36,.091,.79,.88,.26,.12,0],
  felt:[55,.087,.83,.76,.23,.08,.08],
  pad:[55,.39,.45,.69,.22,.07,0],
  tines:[66,.014,1.04,.84,.13,.045,.36],
  reed:[63,.122,.96,.73,.11,.21,.03],
  pluck:[64,.009,1.76,.59,.31,.22,.26],
  wood:[65,.007,2.77,.91,.14,.12,.19],
  glass:[72,.043,.91,.79,.08,.06,.22],
  pulse:[52,.024,4.7,.71,.22,.13,.075]
}
function voice(ac,kind){
  const [base,attack,fade,a,b,c,h]=palette[kind]
  const rate=22050,n=Math.ceil(rate*Math.min(7,6/fade))
  const buffer=ac.createBuffer(1,n,rate),data=buffer.getChannelData(0)
  const w=2*Math.PI*440*2**((base-69)/12)/rate
  const {sin,exp}=Math
  for(let i=0;i<n;i++){
    const t=i/rate,x=i*w+(kind==='reed'?.215*sin(t*31)*Math.min(t*2,1):0)
    const env=(1-exp(-t/attack))*exp(-t*fade)*Math.min(1,(n-i)/rate*4)
    const touch=h*sin(x*(kind==='wood'?4.099:kind==='glass'?2.74:3.022))*exp(-t*5)
    data[i]=env*(a*(sin(x)*.69+sin(x*1.003)*.31)+b*sin(x*2.001)+c*sin(x*3.007)+touch)
  }
  return buffer
}
export function instruments(ac,bus){
  const cache=new Map()
  const send=ac.createGain()
  // Two quiet stereo returns, uncorrelated in time. Keep a clean centre for Pip.
  for(const [t,pos,vol] of [[.341,-.57,.14],[.571,.62,.105]]){
    const echo=ac.createDelay(1),filter=ac.createBiquadFilter(),lr=ac.createStereoPanner(),g=ac.createGain()
    echo.delayTime.value=t;filter.frequency.value=1560;g.gain.value=vol;lr.pan.value=pos
    send.connect(echo).connect(filter).connect(g).connect(lr).connect(bus)
  }
  function note(t,midi,kind,level,pan,hold){
    if(!cache.has(kind))cache.set(kind,voice(ac,kind))
    const src=ac.createBufferSource(),g=ac.createGain(),lr=ac.createStereoPanner()
    src.buffer=cache.get(kind);src.playbackRate.value=2**((midi-palette[kind][0])/12)
    lr.pan.value=pan
    g.gain.setValueAtTime(level,t)
    g.gain.setTargetAtTime(0,t+hold,.24)
    src.connect(g).connect(lr).connect(bus)
    if(kind!=='bass')lr.connect(send)
    src.start(t);src.stop(t+hold+1.6)
    src.onended=()=>{src.disconnect();g.disconnect();lr.disconnect()}
  }
  return note
}
export function playBar(note,song,i,at,working=false){
  const {root,voicing,notes}=song.bars[i]
  const {beats,lead,keys,sway}=song,beat=60/song.bpm
  const end=i===song.bars.length-1,early=i<2,late=i>=song.bars.length-2
  const wooden=lead==='wood',workshop=lead==='pluck',sparse=lead==='reed'
  const time=b=>at+beat*(b+(b%1===.5?sway:0))
  const gain=early?.84:late?.71:1
  note(at,root,'bass',.122*gain,0,beat*(beats-.25))
  for(let k=0;k<4;k++){
    if((k===1||k===3)&&i%3===1||early&&k===1)continue
    const off=wooden?[.12,1,1.1,2][k]:workshop?[.5,.57,2.45,2.5][k]:[.012,.147,.45,.72][k]
    note(time(off),voicing[k],keys,.063*gain,[.19,-.37,.46,-.22][k],beat*(beats-off+.21))
  }
  for(const [offset,midi] of notes){
    note(time(offset),midi,lead,(wooden?.109:sparse?.091:.084)*gain,i%4<2?-.21:.24,beat*Math.min(1.97,beats-offset+.46))
  }
  if(end||late||early)return
  if(workshop||working){
    const hits=workshop?[0,1.5,2.75,3.5]:[.5,beats-1.25]
    for(const [k,b] of hits.entries()){
      note(time(b),voicing[(k+i)%3],'pulse',working?.061:.043,k%2?-.38:.34,beat*.37)
    }
  }
  if(wooden&&i%2===0)note(time(2.5),voicing[0]-12,'bass',.061,.12,.31)
  if(i%4===3&&!notes.length)note(time(beats-1.25),voicing[2]+12,'glass',.032,.49,beat*1.7)
}
export function nocturne(ac,bus){
  let at=0,bar=0,index=-1,choice,channel
  // Limit the scheduling horizon to a single bar. Switching the receiver
  // fades out outstanding sources and starts a fresh phrase.
  let current
  function select(next){
    const now=ac.currentTime
    if(channel){
      const retiring=channel
      retiring.gain.setTargetAtTime(0,now,.185)
      setTimeout(()=>retiring.disconnect(),1600)
    }
    channel=ac.createGain()
    channel.gain.setValueAtTime(0,now)
    channel.gain.setTargetAtTime(1,now,.59)
    channel.connect(bus)
    current=instruments(ac,channel)
    index=next;bar=0;at=now+.06
  }
  return function tick(now,working,weather,manual){
    if(choice!==manual){
      choice=manual
      select(manual?manual-1:Math.max(0,tracks.findIndex(t=>t.weather.includes(weather))))
    }
    if(at>now+.21)return
    if(at<now)at=now+.06
    if(bar===tracks[index].bars.length){
      if(!manual)index=(index+1)%tracks.length
      bar=0
    }
    const song=tracks[index]
    playBar(current,song,bar++,at,working)
    at+=song.beats*60/song.bpm
    if(bar===song.bars.length)at+=2.2
  }
}
